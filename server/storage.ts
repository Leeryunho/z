import { users, chatSessions, type User, type InsertUser, type ChatSession, type InsertChatSession, type QueueUser, type ActiveConnection } from "@shared/schema";

export interface IStorage {
  getUser(id: string): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  createChatSession(session: InsertChatSession): Promise<ChatSession>;
  endChatSession(sessionId: number): Promise<void>;
  
  // Queue management
  addToQueue(user: QueueUser): void;
  removeFromQueue(userId: string): void;
  findMatch(user: QueueUser): QueueUser | null;
  getQueueSize(): number;
  
  // Active connections
  addActiveConnection(connection: ActiveConnection): void;
  removeActiveConnection(userId: string): void;
  getActiveConnection(userId: string): ActiveConnection | null;
}

export class MemStorage implements IStorage {
  private users: Map<number, User>;
  private chatSessions: Map<number, ChatSession>;
  private queue: QueueUser[];
  private matchingQueue: Map<string, QueueUser>;
  private activeConnections: Map<string, ActiveConnection>;
  currentUserId: number;
  currentSessionId: number;

  constructor() {
    this.users = new Map();
    this.chatSessions = new Map();
    this.queue = [];
    this.matchingQueue = new Map();
    this.activeConnections = new Map();
    this.currentUserId = 1;
    this.currentSessionId = 1;
  }

  async getUser(id: string): Promise<User | undefined> {
    const numId = parseInt(id);
    return this.users.get(numId);
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    return Array.from(this.users.values()).find(
      (user) => user.username === username,
    );
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const id = this.currentUserId++;
    const user: User = { ...insertUser, id };
    this.users.set(id, user);
    return user;
  }

  async createChatSession(insertSession: InsertChatSession): Promise<ChatSession> {
    const id = this.currentSessionId++;
    const session: ChatSession = {
      ...insertSession,
      id,
      status: insertSession.status || "active",
      startedAt: new Date(),
      endedAt: null,
    };
    this.chatSessions.set(id, session);
    return session;
  }

  async endChatSession(sessionId: number): Promise<void> {
    const session = this.chatSessions.get(sessionId);
    if (session) {
      session.status = "ended";
      session.endedAt = new Date();
    }
  }

  addToQueue(user: QueueUser): void {
    // Remove user if already in queue to avoid duplicates
    this.removeFromQueue(user.userId);
    
    console.log(`큐에 사용자 추가: ${user.userId} (${user.myGender} -> ${user.targetGender})`);
    this.queue.push(user);
    this.matchingQueue.set(user.userId, user);
    console.log(`현재 큐 크기: ${this.queue.length}`);
  }

  removeFromQueue(userId: string): void {
    this.queue = this.queue.filter(user => user.userId !== userId);
    this.matchingQueue.delete(userId);
  }

  findMatch(user: QueueUser): QueueUser | null {
    console.log(`매칭 찾기: 사용자 ${user.userId}, 큐 크기: ${this.queue.length}`);
    
    // 1. 완벽한 성별 매치 우선
    for (const queueUser of this.queue) {
      if (queueUser.userId === user.userId) continue;
      
      const perfectMatch = (user.targetGender === queueUser.myGender && 
                           queueUser.targetGender === user.myGender);
      
      if (perfectMatch) {
        console.log(`완벽한 매치 발견: ${user.userId} <-> ${queueUser.userId}`);
        this.removeFromQueue(queueUser.userId);
        return queueUser;
      }
    }
    
    // 2. 'any' 포함 매치
    for (const queueUser of this.queue) {
      if (queueUser.userId === user.userId) continue;
      
      const userAccepts = user.targetGender === "any" || user.targetGender === queueUser.myGender;
      const queueAccepts = queueUser.targetGender === "any" || queueUser.targetGender === user.myGender;
      
      if (userAccepts && queueAccepts) {
        console.log(`호환 매치 발견: ${user.userId} <-> ${queueUser.userId}`);
        this.removeFromQueue(queueUser.userId);
        return queueUser;
      }
    }
    
    console.log(`매치 없음, 큐에 대기: ${user.userId}`);
    return null;
  }

  getQueueSize(): number {
    return this.matchingQueue.size;
  }

  addActiveConnection(connection: ActiveConnection): void {
    this.activeConnections.set(connection.user1, connection);
    this.activeConnections.set(connection.user2, connection);
  }

  removeActiveConnection(userId: string): void {
    const connection = this.activeConnections.get(userId);
    if (connection) {
      this.activeConnections.delete(connection.user1);
      this.activeConnections.delete(connection.user2);
    }
  }

  getActiveConnection(userId: string): ActiveConnection | null {
    return this.activeConnections.get(userId) || null;
  }
}

// Import database storage for scalability
import { DatabaseStorage } from './database-storage';

// Choose storage implementation based on environment  
export const storage: IStorage = process.env.DATABASE_URL 
  ? new DatabaseStorage() 
  : new MemStorage();

console.log(`🚀 Using ${process.env.DATABASE_URL ? 'Database' : 'Memory'} storage for scalability`);
