import { drizzle } from 'drizzle-orm/neon-http';
import { neon } from '@neondatabase/serverless';
import { eq, and, sql, desc, asc, not } from 'drizzle-orm';
import type { IStorage } from './storage';
import { 
  users, 
  chatSessions, 
  matchingQueue, 
  activeConnections,
  serverStats,
  chatMessages,
  userReports,
  userProfiles,
  friendships,
  contentFilterLogs
} from '@shared/schema';

// Import types carefully
import type { 
  User, 
  InsertUser, 
  ChatSession, 
  InsertChatSession,
  MatchingQueueEntry,
  InsertMatchingQueueEntry,
  DatabaseActiveConnection,
  InsertActiveConnection,
  ChatMessage,
  InsertChatMessage,
  UserReport,
  InsertUserReport,
  UserProfile,
  InsertUserProfile,
  Friendship,
  InsertFriendship,
  ContentFilterLog,
  InsertContentFilterLog,
  QueueUser,
  ActiveConnection
} from '@shared/schema';

if (!process.env.DATABASE_URL) {
  throw new Error('DATABASE_URL environment variable is required');
}

const connection = neon(process.env.DATABASE_URL);
const db = drizzle(connection);

export class DatabaseStorage implements IStorage {
  // User operations
  async getUser(id: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, parseInt(id)));
    return user;
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.username, username));
    return user;
  }

  async createUser(user: InsertUser): Promise<User> {
    const [newUser] = await db.insert(users).values(user).returning();
    return newUser;
  }

  async updateUser(id: string, updates: Partial<InsertUser>): Promise<User> {
    const [updatedUser] = await db.update(users)
      .set(updates)
      .where(eq(users.id, parseInt(id)))
      .returning();
    return updatedUser;
  }

  async deleteUser(id: string): Promise<void> {
    await db.delete(users).where(eq(users.id, parseInt(id)));
  }

  async getAllUsers(): Promise<User[]> {
    return await db.select().from(users);
  }

  // Chat session operations
  async createChatSession(session: InsertChatSession): Promise<ChatSession> {
    const [newSession] = await db.insert(chatSessions).values(session).returning();
    return newSession;
  }

  async getChatSession(id: string): Promise<ChatSession | undefined> {
    const [session] = await db.select().from(chatSessions).where(eq(chatSessions.id, parseInt(id)));
    return session;
  }

  async getAllChatSessions(): Promise<ChatSession[]> {
    return await db.select().from(chatSessions);
  }

  async endChatSession(sessionId: number): Promise<void> {
    await db.update(chatSessions)
      .set({ 
        status: 'ended', 
        endedAt: new Date() 
      })
      .where(eq(chatSessions.id, sessionId));
  }

  // Queue management
  addToQueue(user: QueueUser): void {
    this.addToQueueAsync(user).catch(console.error);
  }

  private async addToQueueAsync(user: QueueUser): Promise<void> {
    const queueEntry: InsertMatchingQueueEntry = {
      userId: user.userId,
      socketId: user.socketId,
      myGender: user.myGender,
      targetGender: user.targetGender,
      // joinedAt은 데이터베이스에서 자동으로 설정됨 (defaultNow)
    };
    
    await db.insert(matchingQueue).values(queueEntry);
    console.log(`사용자를 큐에 추가 (DB): ${user.userId}`);
  }

  removeFromQueue(userId: string): void {
    this.removeFromQueueAsync(userId).catch(console.error);
  }

  private async removeFromQueueAsync(userId: string): Promise<void> {
    await db.delete(matchingQueue).where(eq(matchingQueue.userId, userId));
  }

  findMatch(user: QueueUser): QueueUser | null {
    return null; // Enhanced matching system will handle this
  }

  // Simplified real-time matching system
  async findMatchEnhanced(user: QueueUser, onMatchFound: (match: QueueUser) => void): Promise<boolean> {
    console.log(`🎯 [매칭 시작] ${user.userId} (${user.myGender} 찾는성별: ${user.targetGender})`);
    
    // 간단한 매칭 로직: 기존 큐에서 호환 가능한 사용자 찾기
    const allQueueUsers = await db.select().from(matchingQueue)
      .where(not(eq(matchingQueue.userId, user.userId)))
      .orderBy(asc(matchingQueue.joinedAt));
    
    console.log(`🔍 큐에 있는 다른 사용자: ${allQueueUsers.length}명`);
    
    for (const queueUser of allQueueUsers) {
      const isMatch = this.isCompatibleMatch(user, queueUser);
      
      if (isMatch) {
        console.log(`✅ 매치 발견: ${user.userId} <-> ${queueUser.userId}`);
        
        // 매치된 사용자를 큐에서 제거
        await db.delete(matchingQueue).where(eq(matchingQueue.userId, queueUser.userId));
        
        const match: QueueUser = {
          userId: queueUser.userId,
          socketId: queueUser.socketId,
          myGender: queueUser.myGender as 'male' | 'female',
          targetGender: queueUser.targetGender as 'male' | 'female' | 'any',
          joinedAt: queueUser.joinedAt || new Date()
        };
        
        onMatchFound(match);
        return true;
      }
    }
    
    console.log(`❌ ${user.userId} 매치 없음 - 큐에서 대기`);
    return false;
  }

  // 호환성 검사 함수
  private isCompatibleMatch(user1: QueueUser, user2: any): boolean {
    // 1. 정확한 매치: user1이 찾는 성별 = user2 성별, user2가 찾는 성별 = user1 성별
    if (user1.targetGender === user2.myGender && user2.targetGender === user1.myGender) {
      console.log(`정확한 매치: ${user1.userId}(${user1.myGender}→${user1.targetGender}) ↔ ${user2.userId}(${user2.myGender}→${user2.targetGender})`);
      return true;
    }
    
    // 2. "any" 매치: 한쪽이라도 "any"를 선택한 경우
    if (user1.targetGender === 'any' && user2.targetGender === user1.myGender) {
      console.log(`Any 매치 1: ${user1.userId}(any) ↔ ${user2.userId}(찾는성별:${user2.targetGender})`);
      return true;
    }
    
    if (user2.targetGender === 'any' && user1.targetGender === user2.myGender) {
      console.log(`Any 매치 2: ${user1.userId}(찾는성별:${user1.targetGender}) ↔ ${user2.userId}(any)`);
      return true;
    }
    
    // 3. 둘 다 "any"인 경우: 성별만 다르면 매치
    if (user1.targetGender === 'any' && user2.targetGender === 'any' && user1.myGender !== user2.myGender) {
      console.log(`양쪽 Any 매치: ${user1.userId}(${user1.myGender},any) ↔ ${user2.userId}(${user2.myGender},any)`);
      return true;
    }
    
    return false;
  }

  // 이 함수는 더 이상 사용하지 않음 (단순화된 매칭 시스템으로 대체)
  private async findMatchAsync(user: QueueUser): Promise<MatchingQueueEntry | null> {
    return null;
  }

  getQueueSize(): number {
    this.getQueueSizeAsync().catch(console.error);
    return 0;
  }

  private async getQueueSizeAsync(): Promise<number> {
    const result = await db.select({ count: sql<number>`count(*)` }).from(matchingQueue);
    return result[0]?.count || 0;
  }

  // Active connection management
  addActiveConnection(connection: ActiveConnection): void {
    this.addActiveConnectionAsync(connection).catch(console.error);
  }

  private async addActiveConnectionAsync(connection: ActiveConnection): Promise<void> {
    const dbConnection: InsertActiveConnection = {
      user1Id: connection.user1,
      user2Id: connection.user2,
      connectionData: {
        startedAt: connection.startedAt.toISOString(),
        status: 'active'
      }
    };
    
    await db.insert(activeConnections).values(dbConnection);
  }

  removeActiveConnection(userId: string): void {
    this.removeActiveConnectionAsync(userId).catch(console.error);
  }

  private async removeActiveConnectionAsync(userId: string): Promise<void> {
    await db.delete(activeConnections)
      .where(
        sql`${activeConnections.user1Id} = ${userId} OR ${activeConnections.user2Id} = ${userId}`
      );
  }

  getActiveConnection(userId: string): ActiveConnection | null {
    return null;
  }

  // Additional enhanced methods for completeness
  async filterTextContent(content: string, userId: string): Promise<{
    content: string;
    isFiltered: boolean;
    reason?: string;
  }> {
    const badWords = ['욕설', '비속어'];
    let filteredContent = content;
    let isFiltered = false;

    for (const word of badWords) {
      if (content.includes(word)) {
        filteredContent = content.replace(new RegExp(word, 'g'), '*'.repeat(word.length));
        isFiltered = true;
      }
    }

    return { content: filteredContent, isFiltered };
  }
}