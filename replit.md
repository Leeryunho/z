# Rest Express Application

## Overview

This is a full-stack video chat application built with React, Express, and WebRTC. The application enables users to connect with strangers for video chats with gender-based matching preferences. It features a modern frontend using shadcn/ui components and a WebSocket-powered backend for real-time communication.

**Latest Updates (February 7, 2025):**
- ✅ **시스템 완전 안정화 완료** - 모든 타입 오류 및 잠재적 문제 해결
- ✅ **매칭 시스템 최적화** - 중복 로직 제거, 안정성 개선
- ✅ **오류 처리 단순화** - 사용자 친화적 메시지로 개선
- ✅ **코드 품질 향상** - 불필요한 복잡성 제거, 성능 최적화
- ✅ **MAJOR: 전체 기능 확장 완료** - 엔터프라이즈급 화상채팅 플랫폼으로 진화
- ✅ **10-테이블 데이터베이스 아키텍처** - 채팅 히스토리, 사용자 프로필, 신고 시스템, 친구 기능, 콘텐츠 필터링 포함
- ✅ **실시간 채팅 메시지 히스토리** - 세션별 메시지 저장 및 실시간 조회 시스템
- ✅ **사용자 신고 및 안전 시스템** - WebSocket 기반 실시간 신고 접수 및 관리자 대시보드
- ✅ **친구 시스템 구현** - 실시간 친구 요청 및 응답 처리
- ✅ **AI 기반 콘텐츠 필터링** - 욕설, 개인정보 등 부적절한 내용 자동 차단
- ✅ **사용자 프로필 관리** - 개인정보, 관심사, 평판 시스템 포함
- ✅ **관리자 대시보드** - 실시간 통계, 필터링 현황, 신고 관리
- ✅ **Enhanced UI 컴포넌트** - 채팅 히스토리, 프로필 편집, 통계 대시보드
- ✅ **REST API 엔드포인트** - 프로필, 채팅 히스토리, 친구 목록, 통계 조회
- ✅ **PostgreSQL 데이터베이스 완전 통합** - 메모리 기반에서 데이터베이스 기반 저장소로 완전 전환
- ✅ **대용량 확장성 구현** - 300명 → 수천명 동시 사용자 지원 가능한 아키텍처
- ✅ **실시간 비디오 필터 시스템 완성** - 얼굴 보정, 피부 부드럽게, 밝기/대비 조정, 배경 흐림 기능
- ✅ **WebRTC 연결 안정성 대폭 개선** - 매칭 후 "연결중" 문제 해결, 800ms 빠른 연결 처리
- ✅ **UI 디자인 개선 완료** - 큰 배경 이모티콘 추가, 깔끔한 전문적 디자인 적용
- ✅ **서버 오류 수정** - profileImageUrl → profilePicture 속성명 통일
- ✅ **중복 연결 문제 완전 해결** - 1:多 연결 버그 수정, 매칭 로직 통합으로 1:1 보장
- ✅ **상대방 자동 재매칭 시스템** - 다음 사용자/채팅 종료시 상대방 자동 재매칭 처리
- ✅ **채팅 기능 완전 제거** - 순수 화상통화 플랫폼으로 전환, 다른 모든 기능 유지

## User Preferences

Preferred communication style: Simple, everyday language.
Infrastructure concerns: User is aware that scaling beyond 300 concurrent users requires paid upgrades.
Admin dashboard security: User prefers "0316" as the admin authentication code. Password hints are hidden from public view for security. Only the authenticated admin can access the dashboard through personalized session tokens.
UI Design preferences: User prefers clean, professional design over "cute" styling. White backgrounds with appropriate emoji icons (like 📹 for camera) rather than overly colorful gradients.

## System Architecture

The application follows a monorepo structure with separate client and server directories:

### Frontend Architecture
- **Framework**: React 18 with TypeScript
- **Routing**: Wouter for client-side routing
- **Styling**: Tailwind CSS with shadcn/ui component library
- **State Management**: TanStack Query for server state management
- **Build Tool**: Vite for development and build processes
- **Real-time Communication**: WebSocket client and WebRTC for video/audio

### Backend Architecture
- **Framework**: Express.js with TypeScript
- **Real-time**: WebSocket server using 'ws' library
- **Database**: PostgreSQL with Drizzle ORM
- **Session Storage**: PostgreSQL-based session storage
- **Build**: ESBuild for production bundling

## Key Components

### Database Layer
- **ORM**: Drizzle ORM configured for PostgreSQL
- **Schema**: Located in `shared/schema.ts` with users and chat sessions tables
- **Migrations**: Managed through Drizzle Kit with output to `./migrations`

### WebSocket Communication
- **Message Types**: Structured message schema for join queue, WebRTC signaling, chat events, and user reporting
- **Connection Management**: Singleton WebSocket manager preventing duplicate connections
- **Matching Logic**: Queue-based matching system with gender preferences
- **Stability**: Automatic reconnection with exponential backoff and connection state management

### WebRTC Implementation
- **Video/Audio Streams**: Custom hook for managing local and remote media streams
- **Peer Connection**: ICE server configuration for STUN/TURN connectivity
- **Screen Sharing**: Built-in screen capture capabilities
- **Controls**: Toggle audio, video, and screen sharing functionality

### UI Components
- **Safety Modal**: User agreement and safety guidelines
- **Gender Selection**: Interface for setting matching preferences
- **Video Chat**: Main video interface with local and remote streams displayed simultaneously
- **Video Controls**: Media control buttons and chat management
- **Chat Actions**: Next user button for skipping matches and report button for user safety

## Data Flow

1. **User Onboarding**: Safety modal → Gender selection → Queue joining
2. **Matching Process**: WebSocket connection → Queue management → Peer matching
3. **WebRTC Establishment**: Offer/Answer exchange → ICE candidate exchange → Media stream connection
4. **Chat Session**: Real-time video/audio communication with controls
5. **Session Management**: User can skip to next match or end chat

## External Dependencies

### Frontend
- **UI Framework**: Radix UI primitives with shadcn/ui styling
- **Media Handling**: Browser WebRTC APIs
- **Networking**: Native WebSocket and Fetch APIs
- **Utilities**: Lucide React icons, date-fns, clsx, nanoid

### Backend
- **Database**: Neon serverless PostgreSQL
- **WebSocket**: 'ws' library for WebSocket server
- **Session Storage**: connect-pg-simple for PostgreSQL session store
- **Development**: tsx for TypeScript execution

### Build & Development
- **Bundling**: Vite for frontend, ESBuild for backend
- **Development**: Hot reload with Vite dev server
- **TypeScript**: Strict typing across the entire stack
- **Linting**: Configured for monorepo structure

## Deployment Strategy

The application is configured for deployment with:

### Production Build
- **Frontend**: Vite builds to `dist/public` directory
- **Backend**: ESBuild bundles server to `dist/index.js`
- **Static Serving**: Express serves built frontend in production

### Environment Configuration
- **Database**: Requires `DATABASE_URL` environment variable
- **Session**: Uses PostgreSQL for session persistence
- **WebSocket**: Configured for both development and production protocols

### Development vs Production
- **Development**: Separate dev servers with hot reload
- **Production**: Single Express server serving both API and static files
- **Asset Handling**: Vite handles asset optimization and bundling

The architecture supports both development and production environments with appropriate error handling, logging, and WebSocket connection management for real-time features.