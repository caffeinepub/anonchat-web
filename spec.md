# AnonChat Web

## Current State
New project. No existing application files.

## Requested Changes (Diff)

### Add
- Session-based authentication: generate a unique user ID on first visit, stored in backend
- User profile setup: gender (male/female) and age fields, with 18+ age gate (block underage users)
- Waiting queue system in backend: users enter queue when looking for a match
- Random matching logic: pair two users from the queue into a unique chat session
- One-to-one chat system: real-time polling-based messaging, text only, stored in-memory per session
- Report user functionality: flag a user by session/user ID
- Block user functionality: prevent matched users from being re-matched
- Basic abuse word filter: hardcoded array of banned words, messages containing them are rejected or masked
- Disconnect button: end the current chat session and return to home
- UI screens: Home (Find Stranger), Profile Setup, Chat

### Modify
- N/A (new project)

### Remove
- N/A (new project)

## Implementation Plan

### Backend (Motoko)
1. User store: map of userId -> { gender, age, blocked: [userId], reported: [userId] }
2. Session management: generate unique session ID per pair, store session -> { user1, user2, messages: [] }
3. Queue: list of { userId, gender, timestamp }; match first two available users
4. APIs:
   - registerUser(gender, age) -> userId (or error if under 18)
   - getProfile(userId) -> profile
   - joinQueue(userId) -> { status: waiting | matched, sessionId? }
   - sendMessage(sessionId, userId, text) -> ok | error (if banned word)
   - getMessages(sessionId, userId) -> [Message]
   - reportUser(reporterId, targetId) -> ok
   - blockUser(blockerId, targetId) -> ok
   - disconnect(sessionId, userId) -> ok
5. Abuse word filter: hardcoded list checked in sendMessage
6. Auto-remove users from queue after match

### Frontend (React + TypeScript)
1. Session: generate/store userId in localStorage on first visit; call registerUser if new
2. ProfileSetupPage: form for gender + age, validate 18+, call registerUser
3. HomePage: "Find Stranger" button, calls joinQueue in a polling loop until matched
4. ChatPage: shows messages, polls getMessages every 2s, send message input, Report/Block/Disconnect buttons
5. Routing: React Router between pages
6. Basic mobile-responsive layout
