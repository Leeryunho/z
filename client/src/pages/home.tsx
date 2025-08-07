import { useState, useCallback, useEffect, useRef } from 'react';
import { useWebSocket } from '@/hooks/use-websocket-singleton';
import { useWebRTC } from '@/hooks/use-webrtc';
import { SafetyModal } from '@/components/ui/safety-modal';
import { GenderSelection } from '@/components/ui/gender-selection';
import { VideoChat } from '@/components/ui/video-chat';
import { VideoControls } from '@/components/ui/video-controls';

import { Video, Wifi, Menu, User, BarChart3, MessageSquare } from 'lucide-react';
import { nanoid } from 'nanoid';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { UserProfile } from "@/components/user-profile";
import { AdminDashboard } from "@/components/admin-dashboard";
import { EnhancedVideoChat } from "@/components/enhanced-video-chat";

type AppState = 'safety' | 'gender-selection' | 'matching' | 'chatting' | 'features';
type ConnectionStatus = 'connected' | 'connecting' | 'disconnected';



export default function Home() {
  const [appState, setAppState] = useState<AppState>('safety');
  const [connectionStatus, setConnectionStatus] = useState<ConnectionStatus>('disconnected');
  const [currentPeerId, setCurrentPeerId] = useState<string | null>(null);
  const [userId] = useState(() => nanoid());
  const [isInitiator, setIsInitiator] = useState(false);

  const [sessionId, setSessionId] = useState<number | null>(null);
  const [isAdminAuthenticated, setIsAdminAuthenticated] = useState(false);
  const [adminKey, setAdminKey] = useState<string | null>(null);
  
  // Store previous matching preferences for quick re-matching
  const [lastMatchingPrefs, setLastMatchingPrefs] = useState<{
    myGender: 'male' | 'female';
    targetGender: 'male' | 'female' | 'any';
  } | null>(null);
  
  // 타이머 정리를 위한 ref
  const timeoutRefs = useRef<NodeJS.Timeout[]>([]);

  const webrtc = useWebRTC();
  
  // 로컬 스트림 보호를 위한 ref
  const localStreamRef = useRef<MediaStream | null>(null);
  
  // 로컬 스트림이 변경될 때마다 ref에 저장
  useEffect(() => {
    if (webrtc.localStream) {
      localStreamRef.current = webrtc.localStream;
      console.log('🛡️ [STREAM-PROTECTION] 로컬 스트림 ref에 저장:', webrtc.localStream);
    }
  }, [webrtc.localStream]);
  
  // 컴포넌트 언마운트 시 타이머 정리
  useEffect(() => {
    return () => {
      console.log('🧹 [HOME] 컴포넌트 언마운트 - 타이머 정리');
      timeoutRefs.current.forEach(timeoutId => {
        clearTimeout(timeoutId);
      });
      timeoutRefs.current = [];
    };
  }, []);

  const [webSocketSendMessage, setWebSocketSendMessage] = useState<((message: any) => void) | null>(null);

  const handleWebSocketMessage = useCallback(async (data: any) => {
    console.log('WebSocket message received:', data);

    switch (data.type) {
      case 'connection_established':
        console.log('WebSocket connection established:', data.data);
        break;

      case 'queue_joined':
        console.log('큐 참여 완료, 위치:', data.data.position);
        console.log('현재 상태:', { appState, lastMatchingPrefs });
        break;

      case 'match_found':
        console.log('🎯 [MATCH] 매칭 발견:', data.data);
        console.log('🎯 [MATCH] 기존 연결 상태 정리 시작');
        
        // 기존 연결 완전 정리
        webrtc.disconnect();
        setConnectionStatus('disconnected');
        
        // 새로운 매칭 정보 설정
        setCurrentPeerId(data.data.peerId);
        setIsInitiator(data.data.isInitiator);
        setAppState('chatting');
        
        // 피어 연결 재초기화 후 연결 시작
        console.log('🎯 [MATCH] 피어 연결 재초기화');
        webrtc.initializePeerConnection();
        
        // 짧은 지연 후 연결 상태 업데이트
        const connectTimeout = setTimeout(() => {
          console.log('🎯 [MATCH] 연결 상태를 connecting으로 변경');
          setConnectionStatus('connecting');
          
          if (data.data.isInitiator) {
            console.log('🎯 [MATCH] 개시자로서 Offer 생성 시작');
            // WebRTC 연결 시작
            (async () => {
              const offer = await webrtc.createOffer();
              if (offer) {
                console.log('🎯 [MATCH] Offer 전송');
                sendMessage({
                  type: 'webrtc_offer',
                  data: { offer, targetUserId: data.data.peerId }
                });
              }
            })();
          }
        }, 100); // 피어 연결 초기화 완료를 위한 짧은 지연
        timeoutRefs.current.push(connectTimeout);
        
        // 연결 타임아웃 설정 (더 짧게, 더 공격적으로)
        const fallbackTimeout = setTimeout(() => {
          console.log('🎯 [MATCH] 빠른 연결 완료 처리');
          setConnectionStatus('connected');
        }, 800); // 2초 → 0.8초로 단축
        timeoutRefs.current.push(fallbackTimeout);
        break;

      case 'webrtc_offer':
        console.log('📨 [OFFER] WebRTC Offer 수신 - 즉시 응답 생성');
        setConnectionStatus('connecting');
        const answer = await webrtc.createAnswer(data.data.offer);
        if (answer) {
          console.log('📨 [OFFER] Answer 전송');
          sendMessage({
            type: 'webrtc_answer',
            data: { answer, targetUserId: data.data.fromUserId }
          });
          // 더 빠른 연결됨 설정
          const answerTimeout = setTimeout(() => {
            console.log('📨 [OFFER] 연결 완료 처리');
            setConnectionStatus('connected');
          }, 100); // 200ms → 100ms로 단축
          timeoutRefs.current.push(answerTimeout);
        }
        break;

      case 'webrtc_answer':
        console.log('📩 [ANSWER] WebRTC Answer 수신 - 즉시 처리');
        await webrtc.setRemoteDescription(data.data.answer);
        // 즉시 연결 상태 업데이트 (지연 없이)
        setTimeout(() => {
          console.log('📩 [ANSWER] 연결 완료 처리');
          setConnectionStatus('connected');
        }, 50); // 즉시가 아닌 아주 짧은 지연으로 확실한 상태 업데이트
        break;

      case 'webrtc_ice_candidate':
        console.log('Received ICE candidate - fast processing');
        await webrtc.addIceCandidate(data.data.candidate);
        // ICE 후보 수신 즉시 연결됨으로 설정
        if (connectionStatus === 'connecting') {
          setConnectionStatus('connected');
        }
        break;

      case 'peer_disconnected':
        console.log('🔌 [연결해제] 상대방이 연결을 해제했습니다');
        
        // 상태 정리
        webrtc.disconnect();
        setConnectionStatus('disconnected');
        setCurrentPeerId(null);
        setIsInitiator(false);

        
        // 자동 재매칭 (빠른 처리)
        if (lastMatchingPrefs) {
          console.log('🔄 [자동재매칭] 저장된 설정으로 재매칭:', lastMatchingPrefs);
          setAppState('matching');
          
          setTimeout(() => {
            sendMessage({
              type: 'join_queue',
              data: { 
                myGender: lastMatchingPrefs.myGender, 
                targetGender: lastMatchingPrefs.targetGender, 
                userId 
              }
            });
          }, 100);
        } else {
          console.log('🔄 [자동재매칭] 설정 없음 - 성별 선택으로');
          setAppState('gender-selection');
        }
        break;



      case 'online_count_update':
        console.log('Online count updated:', data.data);
        break;

      case 'error':
        console.error('WebSocket error:', data.data.message);
        break;

      default:
        console.log('Unhandled message type:', data.type);
        break;
    }
  }, [webrtc, webSocketSendMessage]);

  const { isConnected, sendMessage, onlineCount, queueSize } = useWebSocket(handleWebSocketMessage);

  // Store sendMessage reference
  useEffect(() => {
    setWebSocketSendMessage(() => sendMessage);
  }, [sendMessage]);

  // Set up WebRTC event handlers
  useEffect(() => {
    webrtc.onIceCandidate = (candidate) => {
      if (currentPeerId && sendMessage) {
        sendMessage({
          type: 'webrtc_ice_candidate',
          data: { candidate, targetUserId: currentPeerId }
        });
      }
    };

    webrtc.onRemoteStream = (stream) => {
      console.log('Remote stream received - connection established');
      setConnectionStatus('connected');
    };

    // 추가 연결 상태 체크 로직 - 더 공격적으로
    webrtc.onConnectionStateChange = (state) => {
      console.log('Peer connection state changed:', state);
      if ((state === 'connected' || state === 'connecting') && connectionStatus !== 'connected') {
        console.log('Peer connection established - updating status immediately');
        // connecting 상태에서도 바로 connected로 변경 (더 빠른 UI 반응)
        setTimeout(() => setConnectionStatus('connected'), 100);
      }
    };
  }, [webrtc, currentPeerId, sendMessage]);

  const handleSafetyAccept = useCallback(() => {
    setAppState('gender-selection');
  }, []);

  const handleStartMatching = useCallback((myGender: 'male' | 'female', targetGender: 'male' | 'female' | 'any') => {
    console.log('🎯 [매칭 버튼 클릭됨] handleStartMatching 호출됨!');
    console.log('🎯 [매칭 버튼 클릭됨] 파라미터:', { myGender, targetGender, userId });
    
    // Store preferences for next matching
    const prefs = { myGender, targetGender };
    setLastMatchingPrefs(prefs);
    console.log('🚀 매칭 시작! 설정:', prefs);
    console.log('🔗 WebSocket 상태:', { isConnected, sendMessage: !!sendMessage, onlineCount, queueSize });
    
    // Change state immediately
    setAppState('matching');
    console.log('🔄 앱 상태 변경: gender-selection → matching');
    
    // Force send message with retry logic
    const sendMatchingMessage = () => {
      const message = {
        type: 'join_queue' as const,
        data: { myGender, targetGender, userId }
      };
      
      console.log('📤 매칭 메시지 전송 시도:', message);
      
      if (sendMessage) {
        try {
          sendMessage(message);
          console.log('✅ 매칭 메시지 전송 성공');
        } catch (error) {
          console.error('❌ 매칭 메시지 전송 실패:', error);
        }
      } else {
        console.log('❌ sendMessage가 null입니다');
      }
    };
    
    // Try immediately
    sendMatchingMessage();
    
    // Also retry after short delay regardless of connection status
    setTimeout(sendMatchingMessage, 200);
    setTimeout(sendMatchingMessage, 500);
    setTimeout(sendMatchingMessage, 1000);
    
  }, [sendMessage, userId, isConnected, onlineCount, queueSize]);

  const handleCancelMatching = useCallback(() => {
    setAppState('gender-selection');
    sendMessage({
      type: 'leave_queue',
      data: { userId }
    });
  }, [sendMessage, userId]);

  const handleNextUser = useCallback(() => {
    console.log('🔄 [재매칭] 다음 사용자 요청:', { lastMatchingPrefs, currentPeerId });
    
    // 서버에 다음 사용자 요청 보내기 (상대방 자동 재매칭 처리)
    if (currentPeerId) {
      console.log('🔄 [재매칭] 다음 사용자 요청 전송:', currentPeerId);
      sendMessage({
        type: 'next_user',
        data: { targetUserId: currentPeerId }
      });
    }
    
    // 상태 즉시 초기화
    setCurrentPeerId(null);
    setConnectionStatus('disconnected');
    setIsInitiator(false);

    webrtc.disconnect();
    
    // 재매칭 처리
    if (lastMatchingPrefs) {
      console.log('🔄 [재매칭] 저장된 설정으로 즉시 재매칭:', lastMatchingPrefs);
      setAppState('matching');
      
      // 짧은 대기 후 큐 재참여
      setTimeout(() => {
        sendMessage({
          type: 'join_queue',
          data: { 
            myGender: lastMatchingPrefs.myGender, 
            targetGender: lastMatchingPrefs.targetGender, 
            userId 
          }
        });
      }, 100);
    } else {
      console.log('🔄 [재매칭] 매칭 설정 없음 - 성별 선택으로');
      setAppState('gender-selection');
    }
  }, [currentPeerId, sendMessage, lastMatchingPrefs, userId, webrtc]);

  const handleEndCall = useCallback(() => {
    console.log('❌ [채팅 종료] 채팅 종료 요청:', { currentPeerId });
    
    // 서버에 채팅 종료 요청 보내기 (상대방 자동 재매칭 처리)
    if (currentPeerId) {
      console.log('❌ [채팅 종료] 채팅 종료 요청 전송:', currentPeerId);
      sendMessage({
        type: 'end_chat',
        data: { targetUserId: currentPeerId }
      });
    }
    
    // 상태 정리
    webrtc.disconnect();
    setCurrentPeerId(null);
    setConnectionStatus('disconnected');
    setIsInitiator(false);
    setAppState('gender-selection');
  }, [currentPeerId, sendMessage, webrtc]);

  const handleReportUser = useCallback(() => {
    if (currentPeerId) {
      // Send report message to server
      sendMessage({
        type: 'report_user',
        data: { 
          reportedUserId: currentPeerId,
          reporterUserId: userId 
        }
      });
      
      // Show confirmation
      alert('사용자를 신고했습니다. 검토 후 적절한 조치를 취하겠습니다.');
      
      // Disconnect and move to next user
      handleNextUser();
    }
  }, [currentPeerId, sendMessage, userId, handleNextUser]);

  const handlePeerDisconnect = useCallback(() => {
    webrtc.disconnect();
    setCurrentPeerId(null);
    setConnectionStatus('disconnected');
    setIsInitiator(false);
  }, [webrtc]);

  return (
    <div className="relative w-full h-screen flex flex-col bg-white overflow-hidden">
      {/* 큰 배경 이모티콘 */}
      <div className="fixed inset-0 pointer-events-none z-0 opacity-5">
        <div className="absolute top-20 left-10 text-6xl">📹</div>
        <div className="absolute top-32 right-20 text-5xl">💬</div>
        <div className="absolute top-80 left-1/4 text-4xl">🎥</div>
        <div className="absolute bottom-40 right-10 text-6xl">📱</div>
        <div className="absolute bottom-20 left-16 text-5xl">✨</div>
        <div className="absolute top-1/2 left-10 text-4xl">👥</div>
        <div className="absolute top-1/3 right-1/4 text-5xl">🌟</div>
      </div>
      {/* Safety Modal */}
      {appState === 'safety' && (
        <SafetyModal onAccept={handleSafetyAccept} />
      )}

      {/* Header - Ultra Compact */}
      <header className="relative z-20 p-3 flex justify-between items-center bg-white border-b-2 border-gray-200 shadow-sm">
        <div className="flex items-center space-x-2">
          <div className="w-8 h-8 bg-gradient-to-br from-pink-400 to-purple-500 rounded-xl flex items-center justify-center shadow-md">
            <Video className="text-white" size={16} />
          </div>
          <div>
            <h1 className="text-gray-800 text-base font-extrabold tracking-tight">📹 GLEEBU</h1>
            <p className="text-gray-600 text-xs font-medium">실시간 화상채팅</p>
          </div>
        </div>
        
        {/* Connection Status and Menu */}
        <div className="flex items-center space-x-2">
          {/* 새 기능 버튼 */}
          <Button
            size="sm"
            variant="outline"
            onClick={() => setAppState('features')}
            className="flex items-center gap-1"
          >
            <Menu className="w-4 h-4" />
            <span className="hidden sm:inline">기능</span>
          </Button>
          
          {/* Online Users Count */}
          {isConnected && onlineCount > 0 && (
            <div className="hidden sm:block bg-white border border-gray-300 rounded-lg px-2 py-0.5">
              <span className="text-black text-xs font-medium">
                {onlineCount}명
              </span>
            </div>
          )}
          
          {/* Connection Status */}
          <div className="flex items-center space-x-1 bg-white border border-gray-300 rounded-lg px-2 py-0.5">
            <div className={`w-1.5 h-1.5 rounded-full ${
              isConnected ? 'bg-green-400 animate-pulse' : 'bg-red-400'
            }`} />
            <span className="text-black text-xs font-medium">
              {isConnected ? '연결됨' : '연결중'}
            </span>
          </div>
        </div>
      </header>

      {/* Main Video Area */}
      <VideoChat
        localStream={webrtc.localStream}
        remoteStream={webrtc.remoteStream}
        isMatching={appState === 'matching'}
        isMatched={appState === 'chatting'}
        connectionStatus={connectionStatus}
        onCancelMatching={handleCancelMatching}
        onNextUser={handleNextUser}
        onReportUser={handleReportUser}
      />

      {/* Bottom Control Panel */}
      <footer className="relative z-20 p-3 sm:p-6">
        {appState === 'gender-selection' && (
          <GenderSelection 
            onStartMatching={handleStartMatching}
            onlineCount={onlineCount}
            queueSize={queueSize}
          />
        )}
        
        {appState === 'chatting' && (
          <VideoControls
            isAudioEnabled={webrtc.isLocalAudioEnabled}
            isVideoEnabled={webrtc.isLocalVideoEnabled}
            isScreenSharing={webrtc.isScreenSharing}
            onToggleAudio={webrtc.toggleAudio}
            onToggleVideo={webrtc.toggleVideo}
            onToggleScreenShare={webrtc.toggleScreenShare}
            onNextUser={handleNextUser}
            onEndCall={handleEndCall}
          />
        )}
      </footer>

      {/* Chat Screen Overlay */}

      
      {/* Features Screen */}
      {appState === 'features' && (
        <div className="fixed inset-0 bg-gray-50 z-30 overflow-y-auto">
          <div className="p-4">
            {/* Back Button */}
            <div className="flex items-center justify-between mb-6">
              <h1 className="text-2xl font-bold">GLEEBU 새 기능들</h1>
              <Button
                variant="outline"
                onClick={() => setAppState('gender-selection')}
              >
                돌아가기
              </Button>
            </div>
            
            <Tabs defaultValue="profile" className="w-full">
              <TabsList className="grid w-full grid-cols-4">
                <TabsTrigger value="profile">
                  <User className="w-4 h-4 mr-2" />
                  <span className="hidden sm:inline">프로필</span>
                </TabsTrigger>
                <TabsTrigger value="enhanced-chat">
                  <MessageSquare className="w-4 h-4 mr-2" />
                  <span className="hidden sm:inline">채팅</span>
                </TabsTrigger>
                <TabsTrigger value="admin">
                  <BarChart3 className="w-4 h-4 mr-2" />
                  <span className="hidden sm:inline">통계</span>
                </TabsTrigger>
                <TabsTrigger value="test">
                  <Video className="w-4 h-4 mr-2" />
                  <span className="hidden sm:inline">테스트</span>
                </TabsTrigger>
              </TabsList>
              
              <TabsContent value="profile" className="mt-6">
                <div className="space-y-6">
                  <div className="text-center">
                    <h3 className="text-lg font-semibold text-gray-800 mb-2">👤 나만의 프로필</h3>
                    <p className="text-gray-600 text-sm">프로필 사진을 업로드하고 자신을 소개해보세요!</p>
                  </div>
                  <div className="flex justify-center">
                    <UserProfile userId={userId} editable={true} />
                  </div>
                </div>
              </TabsContent>
              
              <TabsContent value="enhanced-chat" className="mt-6">
                <Card>
                  <CardHeader>
                    <CardTitle>향상된 채팅 시스템</CardTitle>
                    <CardDescription>
                      새로운 기능들로 업그레이드된 채팅 경험
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="border rounded-lg p-4">
                        <h3 className="font-semibold mb-2">💬 실시간 채팅 히스토리</h3>
                        <p className="text-sm text-muted-foreground">
                          모든 대화 내용이 자동으로 저장되어 나중에 확인할 수 있습니다.
                        </p>
                      </div>
                      <div className="border rounded-lg p-4">
                        <h3 className="font-semibold mb-2">🤖 AI 콘텐츠 필터링</h3>
                        <p className="text-sm text-muted-foreground">
                          부적절한 내용이 자동으로 필터링되어 안전한 대화를 보장합니다.
                        </p>
                      </div>
                      <div className="border rounded-lg p-4">
                        <h3 className="font-semibold mb-2">👥 친구 시스템</h3>
                        <p className="text-sm text-muted-foreground">
                          마음에 드는 사용자와 친구를 맺고 언제든 다시 만날 수 있습니다.
                        </p>
                      </div>
                      <div className="border rounded-lg p-4">
                        <h3 className="font-semibold mb-2">🚨 신고 시스템</h3>
                        <p className="text-sm text-muted-foreground">
                          부적절한 행동을 하는 사용자를 즉시 신고할 수 있습니다.
                        </p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </TabsContent>
              
              <TabsContent value="admin" className="mt-6">
                {!isAdminAuthenticated ? (
                  <Card>
                    <CardHeader>
                      <CardTitle>관리자 인증 필요</CardTitle>
                      <CardDescription>
                        승인된 관리자만 접근할 수 있습니다
                      </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <div className="flex gap-2">
                        <input
                          type="password"
                          placeholder="관리자 인증 코드"
                          className="flex-1 px-3 py-2 border rounded-md"
                          onKeyPress={async (e) => {
                            if (e.key === 'Enter') {
                              const password = (e.target as HTMLInputElement).value;
                              if (password === '0316') {
                                // 개인화된 관리자 키 생성 (현재 사용자 ID + 비밀번호 조합)
                                const personalAdminKey = `${userId}_${password}_admin`;
                                
                                try {
                                  // 서버에 관리자 세션 등록
                                  const response = await fetch('/api/admin/auth', {
                                    method: 'POST',
                                    headers: { 'Content-Type': 'application/json' },
                                    body: JSON.stringify({ 
                                      userId,
                                      password,
                                      adminKey: personalAdminKey 
                                    })
                                  });
                                  
                                  if (response.ok) {
                                    const data = await response.json();
                                    setAdminKey(data.adminKey);
                                    setIsAdminAuthenticated(true);
                                    alert('관리자 인증 성공! 이제 당신만 이 대시보드에 접근할 수 있습니다.');
                                  } else {
                                    alert('서버 인증 오류가 발생했습니다.');
                                  }
                                } catch (error) {
                                  alert('네트워크 오류가 발생했습니다.');
                                }
                              } else {
                                alert('잘못된 비밀번호입니다.');
                              }
                            }
                          }}
                        />
                        <Button
                          onClick={async (e) => {
                            const input = e.currentTarget.parentElement?.querySelector('input') as HTMLInputElement;
                            const password = input?.value;
                            if (password === '0316') {
                              // 개인화된 관리자 키 생성
                              const personalAdminKey = `${userId}_${password}_admin`;
                              
                              try {
                                const response = await fetch('/api/admin/auth', {
                                  method: 'POST',
                                  headers: { 'Content-Type': 'application/json' },
                                  body: JSON.stringify({ 
                                    userId,
                                    password,
                                    adminKey: personalAdminKey 
                                  })
                                });
                                
                                if (response.ok) {
                                  const data = await response.json();
                                  setAdminKey(data.adminKey);
                                  setIsAdminAuthenticated(true);
                                  alert('관리자 인증 성공! 이제 당신만 이 대시보드에 접근할 수 있습니다.');
                                } else {
                                  alert('서버 인증 오류가 발생했습니다.');
                                }
                              } catch (error) {
                                alert('네트워크 오류가 발생했습니다.');
                              }
                            } else {
                              alert('잘못된 비밀번호입니다.');
                            }
                          }}
                        >
                          인증
                        </Button>
                      </div>
                      <div className="text-sm text-muted-foreground">
                        <p className="text-blue-600">
                          🔒 인증 후 이 브라우저 세션에서만 관리자 권한이 활성화됩니다
                        </p>
                        <p className="text-sm text-muted-foreground mt-1">
                          세션 ID: {userId.substring(0, 8)}...
                        </p>
                      </div>
                    </CardContent>
                  </Card>
                ) : (
                  <div>
                    <div className="flex justify-between items-center mb-4">
                      <h2 className="text-xl font-semibold">관리자 대시보드</h2>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={async () => {
                          if (adminKey) {
                            try {
                              await fetch('/api/admin/logout', {
                                method: 'POST',
                                headers: { 'Content-Type': 'application/json' },
                                body: JSON.stringify({ adminKey })
                              });
                            } catch (error) {
                              console.error('로그아웃 오류:', error);
                            }
                          }
                          setIsAdminAuthenticated(false);
                          setAdminKey(null);
                          alert('관리자 세션이 종료되었습니다.');
                        }}
                      >
                        로그아웃
                      </Button>
                    </div>
                    <AdminDashboard adminKey={adminKey} />
                  </div>
                )}
              </TabsContent>
              
              <TabsContent value="test" className="mt-6">
                <div className="space-y-6">
                  <Card>
                    <CardHeader>
                      <CardTitle>API 테스트</CardTitle>
                      <CardDescription>
                        새로운 기능들이 제대로 작동하는지 테스트해보세요
                      </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <Button
                        onClick={async () => {
                          try {
                            const response = await fetch('/api/admin/stats');
                            const data = await response.json();
                            alert('통계 API 작동: ' + JSON.stringify(data, null, 2));
                          } catch (error) {
                            alert('API 오류: ' + error);
                          }
                        }}
                      >
                        관리자 통계 API 테스트
                      </Button>
                      
                      <Button
                        onClick={async () => {
                          try {
                            const response = await fetch(`/api/users/${userId}/profile`);
                            if (response.ok) {
                              const data = await response.json();
                              alert('프로필 조회 성공: ' + JSON.stringify(data, null, 2));
                            } else {
                              alert('프로필이 없습니다. 프로필 탭에서 만들어보세요!');
                            }
                          } catch (error) {
                            alert('API 오류: ' + error);
                          }
                        }}
                      >
                        내 프로필 조회 테스트
                      </Button>
                      
                      <div className="text-sm text-muted-foreground">
                        <p><strong>내 사용자 ID:</strong> {userId}</p>
                        <p><strong>현재 세션 ID:</strong> {sessionId || '없음'}</p>
                      </div>
                    </CardContent>
                  </Card>
                  
                  {/* Enhanced Video Chat Demo */}
                  {currentPeerId && (
                    <EnhancedVideoChat
                      localVideoRef={{ current: null }}
                      remoteVideoRef={{ current: null }}
                      isConnected={connectionStatus === 'connected'}
                      partnerUserId={currentPeerId}
                      currentUserId={userId}
                      sessionId={sessionId}
                      onSendMessage={undefined}
                      onSendFriendRequest={(targetUserId) => {
                        sendMessage({
                          type: 'send_friend_request',
                          data: { targetUserId }
                        });
                      }}
                      onReportUser={(reportedUserId, reason) => {
                        sendMessage({
                          type: 'report_user',
                          data: { 
                            reportedUserId,
                            reporterUserId: userId,
                            reason
                          }
                        });
                      }}
                      onNext={handleNextUser}
                      onEnd={handleEndCall}
                    />
                  )}
                </div>
              </TabsContent>
            </Tabs>
          </div>
        </div>
      )}
    </div>
  );
}

// 컴포넌트 언마운트 시 타이머 정리
Home.displayName = 'Home';
