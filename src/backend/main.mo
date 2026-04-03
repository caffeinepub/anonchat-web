import Map "mo:core/Map";
import Text "mo:core/Text";
import List "mo:core/List";
import Nat "mo:core/Nat";
import Time "mo:core/Time";
import VarArray "mo:core/VarArray";
import Iter "mo:core/Iter";
import Order "mo:core/Order";
import Int "mo:core/Int";
import Runtime "mo:core/Runtime";

actor {
  type User = {
    userId : Text;
    gender : Text;
    age : Nat;
    blocked : [Text];
    reports : Nat;
  };

  module User {
    public func compare(user1 : User, user2 : User) : Order.Order {
      Text.compare(user1.userId, user2.userId);
    };
  };

  type Message = {
    senderId : Text;
    text : Text;
    timestamp : Int;
  };

  type Session = {
    sessionId : Text;
    user1 : Text;
    user2 : Text;
    messages : [Message];
    active : Bool;
  };

  type QueueEntry = {
    userId : Text;
    timestamp : Int;
  };

  public type Result<Ok, Err> = {
    #ok : Ok;
    #err : Err;
  };

  let users = Map.empty<Text, User>();
  let sessions = Map.empty<Text, Session>();
  let queue = Map.empty<Text, QueueEntry>();

  var nextUserId = 1;
  var nextSessionId = 1;

  func getUserOrTrap(userId : Text) : User {
    switch (users.get(userId)) {
      case (null) { Runtime.trap("User not found") };
      case (?user) { user };
    };
  };

  func getSessionOrTrap(sessionId : Text) : Session {
    switch (sessions.get(sessionId)) {
      case (null) { Runtime.trap("Session not found") };
      case (?session) { session };
    };
  };

  public func registerUser(gender : Text, age : Nat) : async Result<Text, Text> {
    if (age < 18) { return #err("User must be 18 or older") };

    let userId = "user" # nextUserId.toText();
    let user : User = {
      userId;
      gender;
      age;
      blocked = [];
      reports = 0;
    };
    users.add(userId, user);
    nextUserId += 1;
    #ok(userId);
  };

  public query ({ caller }) func getProfile(userId : Text) : async Result<User, Text> {
    switch (users.get(userId)) {
      case (null) { #err("User not found") };
      case (?user) { #ok(user) };
    };
  };

  public func joinQueue(userId : Text) : async Result<{ status : Text; sessionId : Text }, Text> {
    switch (users.get(userId)) {
      case (null) { return #err("User not found") };
      case (?_user) {};
    };

    // Check for match
    var matchedUserId : ?Text = null;

    for ((otherUserId, _entry) in queue.entries()) {
      if (otherUserId != userId) {
        let user = getUserOrTrap(userId);
        let otherUser = getUserOrTrap(otherUserId);
        if (isNotBlocked(user, otherUserId) and isNotBlocked(otherUser, userId)) {
          matchedUserId := ?otherUserId;
        };
      };
    };

    // If match found, create session
    switch (matchedUserId) {
      case (?otherUserId) {
        let sessionId = "session" # nextSessionId.toText();
        let session : Session = {
          sessionId;
          user1 = userId;
          user2 = otherUserId;
          messages = [];
          active = true;
        };
        sessions.add(sessionId, session);
        nextSessionId += 1;
        queue.remove(otherUserId);
        #ok({ status = "matched"; sessionId });
      };
      case (null) {
        // Add to queue if no match found
        let entry : QueueEntry = {
          userId;
          timestamp = Time.now();
        };
        queue.add(userId, entry);
        #ok({ status = "waiting"; sessionId = "" });
      };
    };
  };

  func isNotBlocked(user : User, otherUserId : Text) : Bool {
    not user.blocked.values().contains(otherUserId);
  };

  public func leaveQueue(userId : Text) : async () {
    queue.remove(userId);
  };

  public func sendMessage(sessionId : Text, senderId : Text, text : Text) : async Result<(), Text> {
    switch (users.get(senderId)) {
      case (null) { return #err("Sender not found") };
      case (?_user) {};
    };

    switch (sessions.get(sessionId)) {
      case (null) { return #err("Session not found") };
      case (?session) {
        if (not session.active) { return #err("Session is not active") };
        if (session.user1 != senderId and session.user2 != senderId) {
          return #err("Sender not a participant");
        };
        if (containsBannedWords(text)) { return #err("Message contains banned words") };

        let newMessage = {
          senderId;
          text;
          timestamp = Time.now();
        };
        let updatedMessages = List.fromArray<Message>(session.messages);
        updatedMessages.add(newMessage);
        let updatedSession : Session = {
          session with
          messages = updatedMessages.toArray();
        };

        sessions.add(sessionId, updatedSession);
        #ok(());
      };
    };
  };

  func containsBannedWords(text : Text) : Bool {
    let bannedWords = ["badword1", "badword2", "abuse", "spam"];
    for (word in bannedWords.values()) {
      if (text.toLower().contains(#text word)) { return true };
    };
    false;
  };

  public query ({ caller }) func getMessages(sessionId : Text, userId : Text) : async Result<[Message], Text> {
    switch (sessions.get(sessionId)) {
      case (null) { #err("Session not found") };
      case (?session) {
        if (session.user1 != userId and session.user2 != userId) {
          return #err("User not a participant");
        };
        #ok(session.messages);
      };
    };
  };

  public func reportUser(reporterId : Text, targetId : Text) : async Result<(), Text> {
    switch (users.get(reporterId)) {
      case (null) { return #err("Reporter not found") };
      case (?_user) {};
    };

    switch (users.get(targetId)) {
      case (null) { #err("User not found") };
      case (?targetUser) {
        let updatedUser : User = {
          targetUser with
          reports = targetUser.reports + 1;
        };
        users.add(targetId, updatedUser);
        #ok(());
      };
    };
  };

  public func blockUser(blockerId : Text, targetId : Text) : async Result<(), Text> {
    let blocker = getUserOrTrap(blockerId);
    ignore getUserOrTrap(targetId);

    // Add targetId to blocker's blocked list
    let updatedBlocked = List.fromArray(blocker.blocked);
    updatedBlocked.add(targetId);
    let updatedBlocker : User = {
      blocker with
      blocked = updatedBlocked.toArray();
    };
    users.add(blockerId, updatedBlocker);

    // Mark any shared active session as inactive
    for ((sessionId, session) in sessions.entries()) {
      if ((session.user1 == blockerId and session.user2 == targetId) or (session.user1 == targetId and session.user2 == blockerId)) {
        sessions.add(sessionId, { session with active = false });
      };
    };
    #ok(());
  };

  public func disconnect(sessionId : Text, userId : Text) : async Result<(), Text> {
    let session = getSessionOrTrap(sessionId);

    if (session.user1 != userId and session.user2 != userId) {
      return #err("User not a participant");
    };

    let updatedSession : Session = { session with active = false };
    sessions.add(sessionId, updatedSession);
    #ok(());
  };

  public query ({ caller }) func getSession(sessionId : Text, userId : Text) : async Result<{ user1 : Text; user2 : Text; active : Bool }, Text> {
    switch (sessions.get(sessionId)) {
      case (null) { #err("Session not found") };
      case (?session) {
        if (session.user1 != userId and session.user2 != userId) {
          return #err("User not a participant");
        };
        #ok({ user1 = session.user1; user2 = session.user2; active = session.active });
      };
    };
  };

  // Only for testing purposes. Remove in production.
  public query ({ caller }) func getAllUsers() : async [User] {
    users.values().toArray().sort();
  };

  // Only for testing purposes. Remove in production.
  public query ({ caller }) func getAllSessions() : async [Session] {
    sessions.values().toArray();
  };
};
