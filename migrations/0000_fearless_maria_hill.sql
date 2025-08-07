CREATE TABLE "active_connections" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user1_id" text NOT NULL,
	"user2_id" text NOT NULL,
	"started_at" timestamp DEFAULT now(),
	"last_activity" timestamp DEFAULT now(),
	"connection_data" jsonb
);
--> statement-breakpoint
CREATE TABLE "chat_sessions" (
	"id" serial PRIMARY KEY NOT NULL,
	"user1_id" text NOT NULL,
	"user2_id" text NOT NULL,
	"status" text DEFAULT 'active' NOT NULL,
	"started_at" timestamp DEFAULT now(),
	"ended_at" timestamp
);
--> statement-breakpoint
CREATE TABLE "matching_queue" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" text NOT NULL,
	"socket_id" text NOT NULL,
	"my_gender" text NOT NULL,
	"target_gender" text NOT NULL,
	"joined_at" timestamp DEFAULT now(),
	"priority" integer DEFAULT 0
);
--> statement-breakpoint
CREATE TABLE "server_stats" (
	"id" serial PRIMARY KEY NOT NULL,
	"timestamp" timestamp DEFAULT now(),
	"online_users" integer DEFAULT 0,
	"queue_size" integer DEFAULT 0,
	"active_connections" integer DEFAULT 0,
	"server_load" integer DEFAULT 0
);
--> statement-breakpoint
CREATE TABLE "users" (
	"id" serial PRIMARY KEY NOT NULL,
	"username" text NOT NULL,
	"password" text NOT NULL,
	CONSTRAINT "users_username_unique" UNIQUE("username")
);
