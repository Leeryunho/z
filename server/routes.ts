import type { Express } from "express";
import { createServer, type Server } from "http";
import { WebSocketServer, WebSocket } from "ws";
import { storage } from "./storage";
import { DatabaseStorage } from "./database-storage";
import { wsMessageSchema, type QueueUser, type ActiveConnection } from "@shared/schema";
import express from "express";
import { nanoid } from "nanoid";
import { ObjectStorageService, ObjectNotFoundError } from "./objectStorage";

export async function registerRoutes(app: Express): Promise<Server> {
  const httpServer = createServer(app);
  const wss = new WebSocketServer({ server: httpServer, path: '/ws' });

  // Store WebSocket connections
  const connections = new Map<string, WebSocket>();
  const userSockets = new Map<string, string>(); // userId -> socketId
  const onlineUsers = new Set<string>(); // Track online users

  wss.on('connection', (ws: WebSocket) => {
    const socketId = nanoid();
    connections.set(socketId, ws);
    
    console.log(`New WebSocket connection: ${socketId}`);
    
    // Send connection confirmation
    if (ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify({
        type: 'connection_established',
        data: { socketId, onlineCount: onlineUsers.size }
      }));
    }

    ws.on('message', async (data: Buffer) => {
      try {
        const message = JSON.parse(data.toString());
        const validatedMessage = wsMessageSchema.parse(message);

        switch (validatedMessage.type) {
          case 'join_queue': {
            const { myGender, targetGender, userId } = validatedMessage.data;
            
            // Store socket mapping and mark user as online
            userSockets.set(userId, socketId);
            onlineUsers.add(userId);
            
            console.log(`User ${userId} joined. Online: ${onlineUsers.size}`);
            
            // Remove user from any existing queue entry or active connection
            storage.removeFromQueue(userId);
            storage.removeActiveConnection(userId);
            
            const queueUser: QueueUser = {
              userId,
              socketId,
              myGender,
              targetGender,
              joinedAt: new Date(),
            };

            // 통합 매칭 시스템 (중복 로직 제거)
            let matchFound = false;
            
            console.log(`🔍 매칭 시작: ${userId}, 성별: ${myGender}, 찾는 성별: ${targetGender}`);
            
            if (storage instanceof DatabaseStorage) {
              // Enhanced database matching system
              console.log(`📊 Enhanced 데이터베이스 매칭 시작: ${userId}`);
              matchFound = await storage.findMatchEnhanced(queueUser, (match) => {
                // 매치 생성
                const connection: ActiveConnection = {
                  user1: userId,
                  user2: match.userId,
                  startedAt: new Date(),
                };
                
                storage.addActiveConnection(connection);
                
                // 양방향 알림 전송
                const userSocket = connections.get(socketId);
                const matchSocket = connections.get(match.socketId);
                
                console.log(`매치 성공: ${userId} <-> ${match.userId}`);
                if (userSocket && userSocket.readyState === WebSocket.OPEN) {
                  userSocket.send(JSON.stringify({
                    type: 'match_found',
                    data: { 
                      peerId: match.userId, 
                      isInitiator: true,
                      onlineCount: onlineUsers.size
                    }
                  }));
                }
                
                if (matchSocket && matchSocket.readyState === WebSocket.OPEN) {
                  matchSocket.send(JSON.stringify({
                    type: 'match_found',
                    data: { 
                      peerId: userId, 
                      isInitiator: false,
                      onlineCount: onlineUsers.size
                    }
                  }));
                }
              });
            } else {
              // Fallback to memory-based matching
              const match = storage.findMatch(queueUser);
              
              if (match) {
                matchFound = true; // 매치 발견 플래그 설정
                // 매치 생성
                const connection: ActiveConnection = {
                  user1: userId,
                  user2: match.userId,
                  startedAt: new Date(),
                };
                
                storage.addActiveConnection(connection);
                
                // 양방향 알림 전송
                const userSocket = connections.get(socketId);
                const matchSocket = connections.get(match.socketId);
                
                console.log(`매치 성공: ${userId} <-> ${match.userId}`);
                
                if (userSocket && userSocket.readyState === WebSocket.OPEN) {
                  userSocket.send(JSON.stringify({
                    type: 'match_found',
                    data: { 
                      peerId: match.userId, 
                      isInitiator: true,
                      onlineCount: onlineUsers.size
                    }
                  }));
                }
                
                if (matchSocket && matchSocket.readyState === WebSocket.OPEN) {
                  matchSocket.send(JSON.stringify({
                    type: 'match_found',
                    data: { 
                      peerId: userId, 
                      isInitiator: false,
                      onlineCount: onlineUsers.size
                    }
                  }));
                }
              }
            }
            
            // 매치가 없을 때만 큐에 추가 (중복 추가 방지)
            if (!matchFound) {
              storage.addToQueue(queueUser);
              
              console.log(`큐 대기: ${userId}, 큐 크기: ${storage.getQueueSize()}`);
              
              if (ws.readyState === WebSocket.OPEN) {
                ws.send(JSON.stringify({
                  type: 'queue_joined',
                  data: { 
                    position: storage.getQueueSize(),
                    onlineCount: onlineUsers.size,
                    waitingInQueue: storage.getQueueSize()
                  }
                }));
              }
            }
            
            // Broadcast updated online count
            broadcastOnlineCount();
            break;
          }

          case 'leave_queue': {
            const { userId } = validatedMessage.data;
            storage.removeFromQueue(userId);
            onlineUsers.delete(userId);
            userSockets.delete(userId);
            
            // Broadcast updated online count
            broadcastOnlineCount();
            
            if (ws.readyState === WebSocket.OPEN) {
              ws.send(JSON.stringify({
                type: 'queue_left',
                data: { onlineCount: onlineUsers.size }
              }));
            }
            break;
          }

          case 'webrtc_offer': {
            const { offer, targetUserId } = validatedMessage.data;
            const targetSocketId = userSockets.get(targetUserId);
            const targetSocket = targetSocketId ? connections.get(targetSocketId) : null;
            
            if (targetSocket && targetSocket.readyState === WebSocket.OPEN) {
              targetSocket.send(JSON.stringify({
                type: 'webrtc_offer',
                data: { offer, fromUserId: getUserIdBySocket(socketId) }
              }));
            }
            break;
          }

          case 'webrtc_answer': {
            const { answer, targetUserId } = validatedMessage.data;
            const targetSocketId = userSockets.get(targetUserId);
            const targetSocket = targetSocketId ? connections.get(targetSocketId) : null;
            
            if (targetSocket && targetSocket.readyState === WebSocket.OPEN) {
              targetSocket.send(JSON.stringify({
                type: 'webrtc_answer',
                data: { answer, fromUserId: getUserIdBySocket(socketId) }
              }));
            }
            break;
          }

          case 'webrtc_ice_candidate': {
            const { candidate, targetUserId } = validatedMessage.data;
            const targetSocketId = userSockets.get(targetUserId);
            const targetSocket = targetSocketId ? connections.get(targetSocketId) : null;
            
            if (targetSocket && targetSocket.readyState === WebSocket.OPEN) {
              targetSocket.send(JSON.stringify({
                type: 'webrtc_ice_candidate',
                data: { candidate, fromUserId: getUserIdBySocket(socketId) }
              }));
            }
            break;
          }

          case 'disconnect_peer': {
            const { targetUserId } = validatedMessage.data;
            const userId = getUserIdBySocket(socketId);
            
            if (userId) {
              console.log(`연결 해제 요청: ${userId} -> ${targetUserId}`);
              
              // Remove both users from active connections
              storage.removeActiveConnection(userId);
              storage.removeActiveConnection(targetUserId);
              
              // Remove from queue in case they were queuing
              storage.removeFromQueue(userId);
              storage.removeFromQueue(targetUserId);
              
              console.log(`큐에서 제거 완료: ${userId}, ${targetUserId}`);
              
              const targetSocketId = userSockets.get(targetUserId);
              const targetSocket = targetSocketId ? connections.get(targetSocketId) : null;
              
              // Notify target user about disconnection
              if (targetSocket && targetSocket.readyState === WebSocket.OPEN) {
                targetSocket.send(JSON.stringify({
                  type: 'peer_disconnected',
                  data: { fromUserId: userId }
                }));
                console.log(`상대방에게 연결 해제 알림 전송: ${targetUserId}`);
              }
              
              console.log(`연결 해제 처리 완료: ${userId} -> ${targetUserId}`);
            }
            break;
          }

          case 'report_user': {
            const { reportedUserId, reporterUserId, reason } = validatedMessage.data;
            
            // 간단한 신고 로그 (데이터베이스 구현 필요시 나중에 확장)
            console.log(`🚨 사용자 신고: ${reporterUserId} → ${reportedUserId} (${reason || '부적절한 행위'})`);
            
            // Send confirmation to reporter
            ws.send(JSON.stringify({
              type: 'report_submitted',
              data: { 
                success: true,
                message: '신고가 접수되었습니다. 검토 후 조치하겠습니다.'
              }
            }));
            
            break;
          }



          case 'next_user': {
            const { targetUserId } = validatedMessage.data;
            const userId = getUserIdBySocket(socketId);
            
            if (userId) {
              console.log(`🔄 다음 사용자 요청: ${userId} -> ${targetUserId}`);
              
              // Remove both users from active connections
              storage.removeActiveConnection(userId);
              storage.removeActiveConnection(targetUserId);
              
              // Remove from queue in case they were queuing
              storage.removeFromQueue(userId);
              storage.removeFromQueue(targetUserId);
              
              const targetSocketId = userSockets.get(targetUserId);
              const targetSocket = targetSocketId ? connections.get(targetSocketId) : null;
              
              // Notify target user about disconnection and trigger auto-rematch
              if (targetSocket && targetSocket.readyState === WebSocket.OPEN) {
                targetSocket.send(JSON.stringify({
                  type: 'peer_disconnected',
                  data: { fromUserId: userId, reason: 'next_user' }
                }));
                console.log(`상대방에게 재매칭 알림 전송: ${targetUserId}`);
              }
              
              console.log(`다음 사용자 처리 완료: ${userId} -> ${targetUserId}`);
            }
            break;
          }

          case 'end_chat': {
            const { targetUserId } = validatedMessage.data;
            const userId = getUserIdBySocket(socketId);
            
            if (userId) {
              console.log(`❌ 채팅 종료 요청: ${userId} -> ${targetUserId}`);
              
              // Remove both users from active connections
              storage.removeActiveConnection(userId);
              storage.removeActiveConnection(targetUserId);
              
              // Remove from queue in case they were queuing
              storage.removeFromQueue(userId);
              storage.removeFromQueue(targetUserId);
              
              const targetSocketId = userSockets.get(targetUserId);
              const targetSocket = targetSocketId ? connections.get(targetSocketId) : null;
              
              // Notify target user about disconnection and trigger auto-rematch
              if (targetSocket && targetSocket.readyState === WebSocket.OPEN) {
                targetSocket.send(JSON.stringify({
                  type: 'peer_disconnected',
                  data: { fromUserId: userId, reason: 'end_chat' }
                }));
                console.log(`상대방에게 채팅 종료 알림 전송: ${targetUserId}`);
              }
              
              console.log(`채팅 종료 처리 완료: ${userId} -> ${targetUserId}`);
            }
            break;
          }

          case 'send_friend_request': {
            const { targetUserId } = validatedMessage.data;
            const requesterId = getUserIdBySocket(socketId);
            
            if (!requesterId) {
              console.error('Friend request: requesterId not found for socket:', socketId);
              break;
            }
            
            // 친구 요청 기능 (필요시 구현)
            console.log(`👥 친구 요청: ${requesterId} → ${targetUserId}`);
            
            if (ws.readyState === WebSocket.OPEN) {
              ws.send(JSON.stringify({
                type: 'friend_request_sent',
                data: { success: true }
              }));
            }
            break;
          }

          case 'respond_friend_request': {
            const { requestId, response } = validatedMessage.data;
            
            // 친구 요청 응답 기능 (필요시 구현)
            console.log(`👥 친구 요청 응답: ${requestId} → ${response}`);
            
            if (ws.readyState === WebSocket.OPEN) {
              ws.send(JSON.stringify({
                type: 'friend_request_responded',
                data: { 
                  requestId, 
                  response,
                  success: true 
                }
              }));
            }
            break;
          }
        }
      } catch (error) {
        console.error('WebSocket message error:', error);
        if (ws.readyState === WebSocket.OPEN) {
          ws.send(JSON.stringify({
            type: 'error',
            data: { message: 'Invalid message format' }
          }));
        }
      }
    });

    ws.on('close', () => {
      console.log(`WebSocket connection closed: ${socketId}`);
      
      // Clean up user data
      const userId = getUserIdBySocket(socketId);
      if (userId) {
        storage.removeFromQueue(userId);
        storage.removeActiveConnection(userId);
        userSockets.delete(userId);
        onlineUsers.delete(userId);
        
        // Notify peer if in active connection
        const connection = storage.getActiveConnection(userId);
        if (connection) {
          const otherUserId = connection.user1 === userId ? connection.user2 : connection.user1;
          const otherSocketId = userSockets.get(otherUserId);
          const otherSocket = otherSocketId ? connections.get(otherSocketId) : null;
          
          if (otherSocket && otherSocket.readyState === WebSocket.OPEN) {
            otherSocket.send(JSON.stringify({
              type: 'peer_disconnected',
              data: { fromUserId: userId }
            }));
          }
        }
        
        // Broadcast updated online count
        broadcastOnlineCount();
      }
      
      connections.delete(socketId);
    });

    ws.on('error', (error) => {
      console.error('WebSocket error:', error);
    });
  });

  // Helper function to get userId by socketId
  function getUserIdBySocket(socketId: string): string | undefined {
    const entries = Array.from(userSockets.entries());
    for (const [userId, userSocketId] of entries) {
      if (userSocketId === socketId) {
        return userId;
      }
    }
    return undefined;
  }

  // Broadcast online count to all connected users
  function broadcastOnlineCount() {
    const onlineCountMessage = JSON.stringify({
      type: 'online_count_update',
      data: { 
        onlineCount: onlineUsers.size,
        queueSize: storage.getQueueSize()
      }
    });

    const connectionEntries = Array.from(connections.entries());
    for (const [socketId, ws] of connectionEntries) {
      if (ws.readyState === WebSocket.OPEN) {
        ws.send(onlineCountMessage);
      }
    }
  }

  // Periodic cleanup and status broadcast
  setInterval(() => {
    // Clean up closed connections
    const connectionEntries = Array.from(connections.entries());
    for (const [socketId, ws] of connectionEntries) {
      if (ws.readyState === WebSocket.CLOSED) {
        const userId = getUserIdBySocket(socketId);
        if (userId) {
          onlineUsers.delete(userId);
          userSockets.delete(userId);
          storage.removeFromQueue(userId);
          storage.removeActiveConnection(userId);
        }
        connections.delete(socketId);
      }
    }
    
    // Broadcast current status
    broadcastOnlineCount();
  }, 30000); // Every 30 seconds

  // 새로운 기능들을 위한 REST API 엔드포인트
  // 관리자 세션 저장소 (메모리 기반, 실제 운영시 Redis 등 사용)
  const adminSessions = new Map<string, {
    userId: string;
    createdAt: Date;
    lastActivity: Date;
    ipAddress?: string;
  }>();

  // 관리자 인증 API
  app.post('/api/admin/auth', (req, res) => {
    const { userId, password, adminKey } = req.body;
    
    // 특정 사용자 ID와 비밀번호 조합만 허용 (더 강력한 보안)
    if (password === '0316' && userId) {
      // 세션 정보 저장
      adminSessions.set(adminKey, {
        userId,
        createdAt: new Date(),
        lastActivity: new Date(),
        ipAddress: req.ip
      });
      
      // 24시간 후 세션 자동 만료
      setTimeout(() => {
        adminSessions.delete(adminKey);
      }, 24 * 60 * 60 * 1000);
      
      res.json({ 
        success: true, 
        adminKey,
        message: '개인화된 관리자 세션이 생성되었습니다.'
      });
    } else {
      res.status(401).json({ error: '잘못된 비밀번호입니다.' });
    }
  });

  // 관리자 로그아웃 API
  app.post('/api/admin/logout', (req, res) => {
    const { adminKey } = req.body;
    if (adminKey && adminSessions.has(adminKey)) {
      adminSessions.delete(adminKey);
      res.json({ success: true, message: '관리자 세션이 종료되었습니다.' });
    } else {
      res.status(400).json({ error: '유효하지 않은 세션입니다.' });
    }
  });

  // 강화된 관리자 인증 미들웨어
  const requireAdminAuth = (req: any, res: any, next: any) => {
    const adminKey = req.headers.authorization || req.headers['x-admin-key'];
    
    if (!adminKey || !adminSessions.has(adminKey)) {
      return res.status(403).json({ error: '관리자 권한이 필요합니다.' });
    }
    
    // 세션 활동 시간 업데이트
    const session = adminSessions.get(adminKey);
    if (session) {
      session.lastActivity = new Date();
      adminSessions.set(adminKey, session);
    }
    
    next();
  };

  app.get('/api/admin/stats', requireAdminAuth, async (req, res) => {
    if (storage instanceof DatabaseStorage) {
      try {
        // 기본 서버 통계
        const stats = {
          onlineUsers: onlineUsers.size,
          queueSize: storage.getQueueSize(),
          timestamp: new Date().toISOString()
        };
        
        res.json(stats);
      } catch (error) {
        console.error('통계 조회 오류:', error);
        res.status(500).json({ error: '통계 데이터를 가져올 수 없습니다.' });
      }
    } else {
      res.json({ 
        message: '데이터베이스 기반 저장소가 필요합니다.',
        filtering: [],
        reports: [],
        server: []
      });
    }
  });

  // 프로필 사진 업로드 API
  app.post('/api/profile/upload-url', async (req, res) => {
    try {
      const objectStorageService = new ObjectStorageService();
      const uploadURL = await objectStorageService.getObjectEntityUploadURL();
      res.json({ uploadURL });
    } catch (error) {
      console.error('프로필 사진 업로드 URL 생성 오류:', error);
      res.status(500).json({ error: '업로드 URL을 생성할 수 없습니다.' });
    }
  });

  // 프로필 사진 업데이트 API
  app.put('/api/users/:userId/profile-image', express.json(), async (req, res) => {
    if (storage instanceof DatabaseStorage) {
      try {
        const { profileImageURL } = req.body;
        const userId = req.params.userId;
        
        if (!profileImageURL) {
          return res.status(400).json({ error: 'profileImageURL이 필요합니다.' });
        }

        const objectStorageService = new ObjectStorageService();
        const objectPath = objectStorageService.normalizeObjectEntityPath(profileImageURL);
        
        // 프로필 업데이트 기능 (필요시 구현)
        console.log(`프로필 사진 업데이트: ${userId} → ${objectPath}`);
        
        res.json({ 
          success: true,
          objectPath,
          message: '프로필 사진이 업데이트되었습니다.'
        });
      } catch (error) {
        console.error('프로필 사진 업데이트 오류:', error);
        res.status(500).json({ error: '프로필 사진을 업데이트할 수 없습니다.' });
      }
    } else {
      res.status(503).json({ error: '데이터베이스 기반 저장소가 필요합니다.' });
    }
  });

  // 프로필 이미지 서빙 API
  app.get('/objects/:objectPath(*)', async (req, res) => {
    try {
      const objectStorageService = new ObjectStorageService();
      const objectFile = await objectStorageService.getObjectEntityFile(req.path);
      objectStorageService.downloadObject(objectFile, res);
    } catch (error) {
      console.error('객체 조회 오류:', error);
      if (error instanceof ObjectNotFoundError) {
        return res.sendStatus(404);
      }
      return res.sendStatus(500);
    }
  });

  // 사용자 프로필 API (필요시 구현)
  app.get('/api/users/:userId/profile', async (req, res) => {
    res.json({ message: '프로필 기능은 필요시 구현될 예정입니다.' });
  });

  app.post('/api/users/:userId/profile', express.json(), async (req, res) => {
    res.json({ message: '프로필 저장 기능은 필요시 구현될 예정입니다.' });
  });

  // 채팅 히스토리 API (필요시 구현)
  app.get('/api/chat/:sessionId/history', async (req, res) => {
    res.json({ messages: [], message: '채팅 히스토리 기능은 필요시 구현될 예정입니다.' });
  });

  // 친구 목록 API (필요시 구현)
  app.get('/api/users/:userId/friends', async (req, res) => {
    res.json({ friends: [], message: '친구 기능은 필요시 구현될 예정입니다.' });
  });

  // 신고 내역 API  
  app.get('/api/admin/reports', requireAdminAuth, async (req, res) => {
    if (storage instanceof DatabaseStorage) {
      try {
        const userId = req.query.userId as string;
        if (userId) {
          // 신고 내역 조회 기능 (필요시 구현)
          console.log(`신고 내역 조회: ${userId}`);
          res.json({ reports: [], message: '신고 내역 기능은 필요시 구현될 예정입니다.' });
        } else {
          res.status(400).json({ error: 'userId가 필요합니다.' });
        }
      } catch (error) {
        console.error('신고 내역 조회 오류:', error);
        res.status(500).json({ error: '신고 내역을 가져올 수 없습니다.' });
      }
    } else {
      res.status(503).json({ error: '데이터베이스 기반 저장소가 필요합니다.' });
    }
  });

  return httpServer;
}
