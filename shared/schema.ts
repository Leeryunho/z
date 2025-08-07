import { pgTable, text, serial, integer, boolean, timestamp, jsonb, uuid } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  username: text("username").notNull().unique(),
  password: text("password").notNull(),
});

export const chatSessions = pgTable("chat_sessions", {
  id: serial("id").primaryKey(),
  user1Id: text("user1_id").notNull(),
  user2Id: text("user2_id").notNull(),
  status: text("status").notNull().default("active"), // active, ended
  startedAt: timestamp("started_at").defaultNow(),
  endedAt: timestamp("ended_at"),
});

// 확장성을 위한 큐 관리 테이블
export const matchingQueue = pgTable("matching_queue", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: text("user_id").notNull(),
  socketId: text("socket_id").notNull(),
  myGender: text("my_gender").notNull(), // male, female
  targetGender: text("target_gender").notNull(), // male, female, any
  joinedAt: timestamp("joined_at").defaultNow(),
  priority: integer("priority").default(0), // 매칭 우선순위
});

// 활성 연결 관리 테이블
export const activeConnections = pgTable("active_connections", {
  id: uuid("id").primaryKey().defaultRandom(),
  user1Id: text("user1_id").notNull(),
  user2Id: text("user2_id").notNull(),
  startedAt: timestamp("started_at").defaultNow(),
  lastActivity: timestamp("last_activity").defaultNow(),
  connectionData: jsonb("connection_data"), // WebRTC 관련 메타데이터
});

// 서버 상태 및 통계 테이블
export const serverStats = pgTable("server_stats", {
  id: serial("id").primaryKey(),
  timestamp: timestamp("timestamp").defaultNow(),
  onlineUsers: integer("online_users").default(0),
  queueSize: integer("queue_size").default(0),
  activeConnections: integer("active_connections").default(0),
  serverLoad: integer("server_load").default(0), // CPU 사용률 (%)
});

// 채팅 메시지 히스토리 테이블
export const chatMessages = pgTable("chat_messages", {
  id: serial("id").primaryKey(),
  sessionId: integer("session_id").references(() => chatSessions.id),
  senderId: text("sender_id").notNull(),
  receiverId: text("receiver_id").notNull(),
  message: text("message").notNull(),
  timestamp: timestamp("timestamp").defaultNow().notNull(),
  isFiltered: boolean("is_filtered").default(false),
  filterReason: text("filter_reason"),
});

// 사용자 신고 시스템 테이블
export const userReports = pgTable("user_reports", {
  id: serial("id").primaryKey(),
  reporterId: text("reporter_id").notNull(),
  reportedUserId: text("reported_user_id").notNull(),
  reason: text("reason").notNull(),
  description: text("description"),
  timestamp: timestamp("timestamp").defaultNow().notNull(),
  status: text("status").default("pending"), // pending, reviewed, resolved
  reviewedBy: text("reviewed_by"),
  reviewedAt: timestamp("reviewed_at"),
});

// 사용자 프로필 확장
export const userProfiles = pgTable("user_profiles", {
  id: serial("id").primaryKey(),
  userId: text("user_id").notNull().unique(),
  displayName: text("display_name"),
  bio: text("bio"),
  age: integer("age"),
  location: text("location"),
  interests: text("interests").array(),
  profilePicture: text("profile_picture"),
  lastActive: timestamp("last_active").defaultNow(),
  isBlocked: boolean("is_blocked").default(false),
  reputation: integer("reputation").default(100),
});

// 친구 시스템 테이블
export const friendships = pgTable("friendships", {
  id: serial("id").primaryKey(),
  requesterId: text("requester_id").notNull(),
  receiverId: text("receiver_id").notNull(),
  status: text("status").default("pending"), // pending, accepted, rejected, blocked
  requestedAt: timestamp("requested_at").defaultNow().notNull(),
  respondedAt: timestamp("responded_at"),
});

// 콘텐츠 필터링 로그
export const contentFilterLogs = pgTable("content_filter_logs", {
  id: serial("id").primaryKey(),
  userId: text("user_id").notNull(),
  contentType: text("content_type").notNull(), // text, video, audio
  content: text("content"),
  filterType: text("filter_type").notNull(), // profanity, spam, personal_info, etc
  riskScore: text("risk_score"),
  action: text("action").notNull(), // blocked, warned, allowed
  timestamp: timestamp("timestamp").defaultNow().notNull(),
});

export const insertUserSchema = createInsertSchema(users).pick({
  username: true,
  password: true,
});

export const insertChatSessionSchema = createInsertSchema(chatSessions).pick({
  user1Id: true,
  user2Id: true,
  status: true,
});

export const insertMatchingQueueSchema = createInsertSchema(matchingQueue).pick({
  userId: true,
  socketId: true,
  myGender: true,
  targetGender: true,
  priority: true,
});

export const insertActiveConnectionSchema = createInsertSchema(activeConnections).pick({
  user1Id: true,
  user2Id: true,
  connectionData: true,
});

export const insertChatMessageSchema = createInsertSchema(chatMessages).pick({
  sessionId: true,
  senderId: true,
  receiverId: true,
  message: true,
  isFiltered: true,
  filterReason: true,
});

export const insertUserReportSchema = createInsertSchema(userReports).pick({
  reporterId: true,
  reportedUserId: true,
  reason: true,
  description: true,
});

export const insertUserProfileSchema = createInsertSchema(userProfiles).pick({
  userId: true,
  displayName: true,
  bio: true,
  age: true,
  location: true,
  interests: true,
  profilePicture: true,
});

export const insertFriendshipSchema = createInsertSchema(friendships).pick({
  requesterId: true,
  receiverId: true,
  status: true,
});

export const insertContentFilterLogSchema = createInsertSchema(contentFilterLogs).pick({
  userId: true,
  contentType: true,
  content: true,
  filterType: true,
  riskScore: true,
  action: true,
});

export type InsertUser = z.infer<typeof insertUserSchema>;
export type User = typeof users.$inferSelect;
export type InsertChatSession = z.infer<typeof insertChatSessionSchema>;
export type ChatSession = typeof chatSessions.$inferSelect;
export type MatchingQueueEntry = typeof matchingQueue.$inferSelect;
export type InsertMatchingQueueEntry = z.infer<typeof insertMatchingQueueSchema>;
export type DatabaseActiveConnection = typeof activeConnections.$inferSelect;
export type InsertActiveConnection = z.infer<typeof insertActiveConnectionSchema>;
export type ServerStats = typeof serverStats.$inferSelect;
export type ChatMessage = typeof chatMessages.$inferSelect;
export type InsertChatMessage = z.infer<typeof insertChatMessageSchema>;
export type UserReport = typeof userReports.$inferSelect;
export type InsertUserReport = z.infer<typeof insertUserReportSchema>;
export type UserProfile = typeof userProfiles.$inferSelect;
export type InsertUserProfile = z.infer<typeof insertUserProfileSchema>;
export type Friendship = typeof friendships.$inferSelect;
export type InsertFriendship = z.infer<typeof insertFriendshipSchema>;
export type ContentFilterLog = typeof contentFilterLogs.$inferSelect;
export type InsertContentFilterLog = z.infer<typeof insertContentFilterLogSchema>;

// WebSocket message types
export const wsMessageSchema = z.discriminatedUnion("type", [
  z.object({
    type: z.literal("join_queue"),
    data: z.object({
      myGender: z.enum(["male", "female"]),
      targetGender: z.enum(["male", "female", "any"]),
      userId: z.string(),
    }),
  }),
  z.object({
    type: z.literal("leave_queue"),
    data: z.object({
      userId: z.string(),
    }),
  }),
  z.object({
    type: z.literal("webrtc_offer"),
    data: z.object({
      offer: z.any(),
      targetUserId: z.string(),
    }),
  }),
  z.object({
    type: z.literal("webrtc_answer"),
    data: z.object({
      answer: z.any(),
      targetUserId: z.string(),
    }),
  }),
  z.object({
    type: z.literal("webrtc_ice_candidate"),
    data: z.object({
      candidate: z.any(),
      targetUserId: z.string(),
    }),
  }),
  z.object({
    type: z.literal("disconnect_peer"),
    data: z.object({
      targetUserId: z.string(),
    }),
  }),
  z.object({
    type: z.literal("report_user"),
    data: z.object({
      reportedUserId: z.string(),
      reporterUserId: z.string(),
      reason: z.string().optional(),
    }),
  }),

  z.object({
    type: z.literal("send_friend_request"),
    data: z.object({
      targetUserId: z.string(),
    }),
  }),
  z.object({
    type: z.literal("respond_friend_request"),
    data: z.object({
      requestId: z.number(),
      response: z.enum(["accepted", "rejected"]),
    }),
  }),
  z.object({
    type: z.literal("next_user"),
    data: z.object({
      targetUserId: z.string(),
    }),
  }),
  z.object({
    type: z.literal("end_chat"),
    data: z.object({
      targetUserId: z.string(),
    }),
  }),
]);

export type WSMessage = z.infer<typeof wsMessageSchema>;

export interface QueueUser {
  userId: string;
  socketId: string;
  myGender: "male" | "female";
  targetGender: "male" | "female" | "any";
  joinedAt: Date;
}

export interface ActiveConnection {
  user1: string;
  user2: string;
  startedAt: Date;
}
