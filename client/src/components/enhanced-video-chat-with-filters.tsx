import React, { useState, useEffect, useRef } from 'react';
import { Button } from './ui/button';
import { Card, CardContent } from './ui/card';
import { VideoControls } from './ui/video-controls';
import { VideoFilterControls } from './ui/video-filter-controls';
import { useVideoFilters } from '@/hooks/use-video-filters';
import { useToast } from '@/hooks/use-toast';
import { 
  MessageCircle, 
  UserPlus, 
  Flag, 
  Send,
  Heart,
  AlertTriangle,
  CheckCircle,
  X
} from 'lucide-react';

interface VideoStreamWithFiltersProps {
  localVideoRef: React.RefObject<HTMLVideoElement>;
  remoteVideoRef: React.RefObject<HTMLVideoElement>;
  isConnected: boolean;
  partnerUserId: string | null;
  currentUserId: string;
  sessionId: number | null;
  isAudioEnabled: boolean;
  isVideoEnabled: boolean;
  isScreenSharing: boolean;
  onToggleAudio: () => void;
  onToggleVideo: () => void;
  onToggleScreenShare: () => void;
  onSendMessage: (message: string, sessionId?: number) => void;
  onSendFriendRequest: (targetUserId: string) => void;
  onReportUser: (reportedUserId: string, reason?: string) => void;
  onNext: () => void;
  onEnd: () => void;
}

interface ChatMessage {
  message: string;
  fromUserId: string;
  timestamp: string;
  isFiltered?: boolean;
}

export function VideoStreamWithFilters({
  localVideoRef,
  remoteVideoRef,
  isConnected,
  partnerUserId,
  currentUserId,
  sessionId,
  isAudioEnabled,
  isVideoEnabled,
  isScreenSharing,
  onToggleAudio,
  onToggleVideo,
  onToggleScreenShare,
  onSendMessage,
  onSendFriendRequest,
  onReportUser,
  onNext,
  onEnd
}: VideoStreamWithFiltersProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [currentMessage, setCurrentMessage] = useState('');
  const [showChat, setShowChat] = useState(false);
  const [showFilters, setShowFilters] = useState(false);
  const [friendRequestSent, setFriendRequestSent] = useState(false);
  const [reportSubmitted, setReportSubmitted] = useState(false);
  
  const { toast } = useToast();
  const filteredCanvasRef = useRef<HTMLCanvasElement>(null);
  
  // 비디오 필터 훅
  const {
    filters,
    updateFilter,
    toggleFilter,
    resetFilters,
    startProcessing,
    stopProcessing
  } = useVideoFilters();

  // 필터 적용을 위한 캔버스 설정
  useEffect(() => {
    if (localVideoRef.current && filteredCanvasRef.current) {
      const video = localVideoRef.current;
      const canvas = filteredCanvasRef.current;
      
      // 캔버스 크기 설정
      canvas.width = video.videoWidth || 640;
      canvas.height = video.videoHeight || 480;
      
      // 필터 처리 시작
      startProcessing(video, canvas);
      
      return () => {
        stopProcessing();
      };
    }
  }, [localVideoRef.current?.srcObject, startProcessing, stopProcessing]);

  // WebSocket 메시지 수신
  useEffect(() => {
    const handleWebSocketMessage = (event: MessageEvent) => {
      const message = JSON.parse(event.data);
      
      switch (message.type) {
        case 'chat_message':
          setMessages(prev => [...prev, {
            message: message.data.message,
            fromUserId: message.data.fromUserId,
            timestamp: message.data.timestamp || new Date().toISOString(),
            isFiltered: message.data.isFiltered
          }]);
          break;
          
        case 'friend_request_sent':
          if (message.data.success) {
            setFriendRequestSent(true);
            toast({
              title: "친구 요청 전송됨",
              description: "상대방에게 친구 요청을 보냈습니다."
            });
          }
          break;
          
        case 'report_submitted':
          setReportSubmitted(true);
          toast({
            title: message.data.success ? "신고 완료" : "신고 실패",
            description: message.data.message,
            variant: message.data.success ? "default" : "destructive"
          });
          break;
      }
    };

    // WebSocket 리스너 추가 (실제 구현에서는 context나 props로 전달받아야 함)
    // window.addEventListener('message', handleWebSocketMessage);
    
    return () => {
      // window.removeEventListener('message', handleWebSocketMessage);
    };
  }, [toast]);

  const handleSendMessage = () => {
    if (currentMessage.trim() && sessionId) {
      onSendMessage(currentMessage, sessionId);
      setCurrentMessage('');
    }
  };

  const handleSendFriendRequest = () => {
    if (partnerUserId && !friendRequestSent) {
      onSendFriendRequest(partnerUserId);
    }
  };

  const handleReportUser = (reason?: string) => {
    if (partnerUserId && !reportSubmitted) {
      onReportUser(partnerUserId, reason);
    }
  };

  return (
    <div className="relative w-full h-full bg-black overflow-hidden">
      {/* 비디오 영역 */}
      <div className="relative w-full h-full">
        {/* 원격 비디오 (전체 화면) */}
        {isConnected && partnerUserId ? (
          <video
            ref={remoteVideoRef}
            autoPlay
            playsInline
            className="w-full h-full object-cover"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center bg-gray-800">
            <div className="text-center text-white">
              <div className="text-6xl mb-4">👋</div>
              <p className="text-xl">상대방을 기다리고 있습니다...</p>
            </div>
          </div>
        )}

        {/* 로컬 비디오 (작은 창) */}
        <div className="absolute top-4 right-4 w-32 h-24 rounded-lg overflow-hidden bg-gray-900 border-2 border-white">
          {/* 필터가 적용된 캔버스 표시 */}
          <canvas
            ref={filteredCanvasRef}
            className="w-full h-full object-cover"
            style={{ 
              display: Object.values(filters).some(f => f.enabled) ? 'block' : 'none' 
            }}
          />
          
          {/* 원본 비디오 (필터 없을 때) */}
          <video
            ref={localVideoRef}
            autoPlay
            muted
            playsInline
            className="w-full h-full object-cover"
            style={{ 
              display: Object.values(filters).some(f => f.enabled) ? 'none' : 'block' 
            }}
          />
        </div>
      </div>

      {/* 비디오 컨트롤 */}
      <div className="absolute bottom-4 left-1/2 transform -translate-x-1/2">
        <VideoControls
          isAudioEnabled={isAudioEnabled}
          isVideoEnabled={isVideoEnabled}
          isScreenSharing={isScreenSharing}
          onToggleAudio={onToggleAudio}
          onToggleVideo={onToggleVideo}
          onToggleScreenShare={onToggleScreenShare}
          onNextUser={onNext}
          onEndCall={onEnd}
          onOpenChat={() => setShowChat(true)}
          onOpenFilters={() => setShowFilters(true)}
        />
      </div>

      {/* 상단 액션 버튼들 */}
      <div className="absolute top-4 left-4 flex gap-2">
        {partnerUserId && (
          <>
            {/* 친구 추가 버튼 */}
            <Button
              onClick={handleSendFriendRequest}
              disabled={friendRequestSent}
              size="sm"
              className="bg-blue-600 hover:bg-blue-700 text-white"
            >
              {friendRequestSent ? (
                <CheckCircle className="w-4 h-4" />
              ) : (
                <UserPlus className="w-4 h-4" />
              )}
            </Button>

            {/* 신고 버튼 */}
            <Button
              onClick={() => handleReportUser("부적절한 행동")}
              disabled={reportSubmitted}
              size="sm"
              className="bg-red-600 hover:bg-red-700 text-white"
            >
              {reportSubmitted ? (
                <CheckCircle className="w-4 h-4" />
              ) : (
                <Flag className="w-4 h-4" />
              )}
            </Button>
          </>
        )}
      </div>

      {/* 채팅 패널 */}
      {showChat && (
        <div className="absolute right-4 top-4 bottom-20 w-80">
          <Card className="h-full bg-white/95 backdrop-blur-sm">
            <CardContent className="h-full p-4 flex flex-col">
              <div className="flex justify-between items-center mb-3">
                <h3 className="font-medium">실시간 채팅</h3>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setShowChat(false)}
                >
                  <X className="w-4 h-4" />
                </Button>
              </div>
              
              {/* 메시지 목록 */}
              <div className="flex-1 overflow-y-auto space-y-2 mb-3">
                {messages.map((msg, index) => (
                  <div
                    key={index}
                    className={`p-2 rounded-lg text-sm ${
                      msg.fromUserId === currentUserId
                        ? 'bg-blue-100 ml-8'
                        : 'bg-gray-100 mr-8'
                    }`}
                  >
                    <div className="font-medium text-xs text-gray-500 mb-1">
                      {msg.fromUserId === currentUserId ? '나' : '상대방'}
                    </div>
                    <div className={msg.isFiltered ? 'text-gray-500 italic' : ''}>
                      {msg.message}
                    </div>
                    {msg.isFiltered && (
                      <div className="text-xs text-red-500 mt-1">
                        ⚠️ 부적절한 내용이 필터링됨
                      </div>
                    )}
                  </div>
                ))}
              </div>
              
              {/* 메시지 입력 */}
              <div className="flex gap-2">
                <input
                  type="text"
                  value={currentMessage}
                  onChange={(e) => setCurrentMessage(e.target.value)}
                  onKeyPress={(e) => e.key === 'Enter' && handleSendMessage()}
                  placeholder="메시지 입력..."
                  className="flex-1 px-3 py-2 text-sm border rounded-lg"
                />
                <Button
                  onClick={handleSendMessage}
                  disabled={!currentMessage.trim()}
                  size="sm"
                >
                  <Send className="w-4 h-4" />
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* 비디오 필터 컨트롤 */}
      <VideoFilterControls
        filters={filters}
        onUpdateFilter={updateFilter}
        onToggleFilter={toggleFilter}
        onResetFilters={resetFilters}
        isVisible={showFilters}
        onClose={() => setShowFilters(false)}
      />
    </div>
  );
}