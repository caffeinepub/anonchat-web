import type { Principal } from "@icp-sdk/core/principal";
export interface Some<T> {
    __kind__: "Some";
    value: T;
}
export interface None {
    __kind__: "None";
}
export type Option<T> = Some<T> | None;
export type Result_4 = {
    __kind__: "ok";
    ok: User;
} | {
    __kind__: "err";
    err: string;
};
export interface Session {
    active: boolean;
    messages: Array<Message>;
    user1: string;
    user2: string;
    sessionId: string;
}
export type Result_2 = {
    __kind__: "ok";
    ok: {
        status: string;
        sessionId: string;
    };
} | {
    __kind__: "err";
    err: string;
};
export type Result_3 = {
    __kind__: "ok";
    ok: {
        active: boolean;
        user1: string;
        user2: string;
    };
} | {
    __kind__: "err";
    err: string;
};
export type Result = {
    __kind__: "ok";
    ok: null;
} | {
    __kind__: "err";
    err: string;
};
export interface User {
    age: bigint;
    userId: string;
    blocked: Array<string>;
    gender: string;
    reports: bigint;
}
export interface Message {
    text: string;
    timestamp: bigint;
    senderId: string;
}
export type Result_5 = {
    __kind__: "ok";
    ok: Array<Message>;
} | {
    __kind__: "err";
    err: string;
};
export type Result_1 = {
    __kind__: "ok";
    ok: string;
} | {
    __kind__: "err";
    err: string;
};
export interface backendInterface {
    blockUser(blockerId: string, targetId: string): Promise<Result>;
    disconnect(sessionId: string, userId: string): Promise<Result>;
    getAllSessions(): Promise<Array<Session>>;
    getAllUsers(): Promise<Array<User>>;
    getMessages(sessionId: string, userId: string): Promise<Result_5>;
    getProfile(userId: string): Promise<Result_4>;
    getSession(sessionId: string, userId: string): Promise<Result_3>;
    joinQueue(userId: string): Promise<Result_2>;
    leaveQueue(userId: string): Promise<void>;
    registerUser(gender: string, age: bigint): Promise<Result_1>;
    reportUser(reporterId: string, targetId: string): Promise<Result>;
    sendMessage(sessionId: string, senderId: string, text: string): Promise<Result>;
}
