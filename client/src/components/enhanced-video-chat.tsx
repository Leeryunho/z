import React, { useState, useEffect, useRef } from 'react';
import { Button } from './ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card';
import { Badge } from './ui/badge';
import { Input } from './ui/input';
import { Separator } from './ui/separator';
import { ScrollArea } from './ui/scroll-area';
import { 
  MessageCircle, 
  UserPlus, 
  Flag, 
  Shield, 
  Send,
  Heart,
  AlertTriangle,
  CheckCircle,
  X
} from 'lucide-react';
import { ChatHistory } from './chat-history';
import { UserProfile } from './user-profile';
import { useToast } from '@/hooks/use-toast';

interface EnhancedVideoChatProps {
  localVideoRef: React.RefObject<HTMLVideoElement>;
  remoteVideoRef: React.RefObject<HTMLVideoElement>;
  isConnected: boolean;
  partnerUserId: string | null;
  currentUserId: string;
  sessionId: number | null;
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

export function EnhancedVideoChat({
  localVideoRef,
  remoteVideoRef,
  isConnected,
  partnerUserId,
  currentUserId,
  sessionId,
  onSendMessage,
  onSendFriendRequest,
  onReportUser,
  onNext,
  onEnd
}: EnhancedVideoChatProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const [showReport, setShowReport] = useState(false);
  const [reportReason, setReportReason] = useState('');
  const [friendRequestSent, setFriendRequestSent] = useState(false);
  const [reportSubmitted, setReportSubmitted] = useState(false);

  const { toast } = useToast();

  // WebSocket 메시지 수신 처리
  useEffect(() => {
    const handleMessage = (event: MessageEvent) => {
      const data = JSON.parse(event.data);
      
      switch (data.type) {
        case 'chat_message':
          setMessages(prev => [...prev, {
            message: data.data.message,
            fromUserId: data.data.fromUserId,
            timestamp: data.data.timestamp || new Date().toISOString(),
            isFiltered: data.data.isFiltered
          }]);
          
          if (data.data.isFiltered) {
            toast({
              title: "메시지 필터링",
              description: "부적절한 내용이 포함된 메시지가 필터링되었습니다.",
              variant: "default"
            });
          }
          break;
          
        case 'friend_request_sent':
          setFriendRequestSent(true);
          toast({
            title: "친구 요청 전송",
            description: "친구 요청이 성공적으로 전송되었습니다!",
          });
          break;
          
        case 'friend_request_received':
          toast({
            title: "친구 요청 받음",
            description: `${data.data.fromUserId}님으로부터 친구 요청이 왔습니다!`,
          });
          break;
          
        case 'report_submitted':
          setReportSubmitted(true);
          setShowReport(false);
          toast({
            title: data.data.success ? "신고 접수 완료" : "신고 접수 실패",
            description: data.data.message,
            variant: data.data.success ? "default" : "destructive"
          });
          break;
      }
    };

    // WebSocket 이벤트 리스너 추가는 상위 컴포넌트에서 처리
    // 여기서는 메시지 처리 로직만 정의
    return () => {
      // cleanup
    };
  }, [toast]);

  const handleSendMessage = () => {
    if (newMessage.trim() && partnerUserId) {
      onSendMessage(newMessage.trim(), sessionId || undefined);
      
      // 로컬 메시지 즉시 표시 (낙관적 업데이트)
      setMessages(prev => [...prev, {
        message: newMessage.trim(),
        fromUserId: currentUserId,
        timestamp: new Date().toISOString()
      }]);
      
      setNewMessage('');
    }
  };

  const handleSendFriendRequest = () => {
    if (partnerUserId && !friendRequestSent) {
      onSendFriendRequest(partnerUserId);
    }
  };

  const handleReportUser = () => {
    if (partnerUserId && !reportSubmitted) {
      onReportUser(partnerUserId, reportReason.trim() || '부적절한 행위');
    }
  };

  const formatTime = (timestamp: string) => {
    return new Date(timestamp).toLocaleTimeString('ko-KR', {
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 max-w-7xl mx-auto">
      {/* 메인 비디오 영역 */}
      <div className="lg:col-span-2 space-y-4">
        {/* 비디오 피드 */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* 로컬 비디오 */}
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm">나</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="aspect-video bg-gray-900 rounded-lg overflow-hidden">
                <video
                  ref={localVideoRef}
                  autoPlay
                  muted
                  playsInline
                  className="w-full h-full object-cover"
                />
              </div>
            </CardContent>
          </Card>

          {/* 리모트 비디오 */}
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm flex items-center gap-2">
                상대방
                {isConnected && (
                  <Badge variant="secondary" className="text-xs">
                    <div className="w-2 h-2 bg-green-500 rounded-full mr-1" />
                    연결됨
                  </Badge>
                )}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="aspect-video bg-gray-900 rounded-lg overflow-hidden">
                <video
                  ref={remoteVideoRef}
                  autoPlay
                  playsInline
                  className="w-full h-full object-cover"
                />
              </div>
            </CardContent>
          </Card>
        </div>

        {/* 실시간 채팅 */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm flex items-center gap-2">
              <MessageCircle className="w-4 h-4" />
              실시간 채팅
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <ScrollArea className="h-48 border rounded-lg p-3">
              <div className="space-y-2">
                {messages.length === 0 ? (
                  <div className="text-center text-muted-foreground py-8">
                    <MessageCircle className="w-8 h-8 mx-auto mb-2 opacity-50" />
                    <p>대화를 시작해보세요!</p>
                  </div>
                ) : (
                  messages.map((msg, index) => (
                    <div
                      key={index}
                      className={`flex ${
                        msg.fromUserId === currentUserId ? 'justify-end' : 'justify-start'
                      }`}
                    >
                      <div
                        className={`max-w-[80%] rounded-lg px-3 py-2 text-sm ${
                          msg.fromUserId === currentUserId
                            ? 'bg-blue-500 text-white'
                            : 'bg-gray-100 dark:bg-gray-800'
                        }`}
                      >
                        <div className="flex items-start gap-2">
                          <span className="flex-1">{msg.message}</span>
                          {msg.isFiltered && (
                            <Shield className="w-3 h-3 text-yellow-400" />
                          )}
                        </div>
                        <div className="text-xs opacity-70 mt-1">
                          {formatTime(msg.timestamp)}
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </ScrollArea>

            <div className="flex gap-2">
              <Input
                value={newMessage}
                onChange={(e) => setNewMessage(e.target.value)}
                placeholder="메시지를 입력하세요..."
                onKeyPress={(e) => e.key === 'Enter' && handleSendMessage()}
                disabled={!isConnected || !partnerUserId}
              />
              <Button 
                size="sm" 
                onClick={handleSendMessage}
                disabled={!newMessage.trim() || !isConnected || !partnerUserId}
              >
                <Send className="w-4 h-4" />
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* 액션 버튼들 */}
        <div className="flex flex-wrap gap-3">
          <Button onClick={onNext} variant="default">
            다음 사람
          </Button>
          <Button onClick={onEnd} variant="outline">
            채팅 종료
          </Button>
          
          {partnerUserId && isConnected && (
            <>
              <Button
                onClick={handleSendFriendRequest}
                variant="outline"
                disabled={friendRequestSent}
                className="flex items-center gap-2"
              >
                {friendRequestSent ? (
                  <>
                    <CheckCircle className="w-4 h-4 text-green-500" />
                    친구 요청 완료
                  </>
                ) : (
                  <>
                    <UserPlus className="w-4 h-4" />
                    친구 추가
                  </>
                )}
              </Button>

              <Button
                onClick={() => setShowReport(!showReport)}
                variant="outline"
                disabled={reportSubmitted}
                className="flex items-center gap-2 text-red-600 hover:text-red-700"
              >
                {reportSubmitted ? (
                  <>
                    <CheckCircle className="w-4 h-4 text-green-500" />
                    신고 완료
                  </>
                ) : (
                  <>
                    <Flag className="w-4 h-4" />
                    신고하기
                  </>
                )}
              </Button>
            </>
          )}
        </div>

        {/* 신고 패널 */}
        {showReport && !reportSubmitted && (
          <Card className="border-red-200 dark:border-red-800">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm flex items-center gap-2 text-red-600">
                <AlertTriangle className="w-4 h-4" />
                사용자 신고
              </CardTitle>
              <CardDescription>
                부적절한 행동이나 내용을 신고해주세요.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <Input
                value={reportReason}
                onChange={(e) => setReportReason(e.target.value)}
                placeholder="신고 사유를 입력하세요 (선택사항)"
                maxLength={100}
              />
              <div className="flex gap-2">
                <Button
                  onClick={handleReportUser}
                  variant="destructive"
                  size="sm"
                  disabled={!partnerUserId}
                >
                  <Flag className="w-4 h-4 mr-1" />
                  신고 접수
                </Button>
                <Button
                  onClick={() => setShowReport(false)}
                  variant="outline"
                  size="sm"
                >
                  <X className="w-4 h-4 mr-1" />
                  취소
                </Button>
              </div>
            </CardContent>
          </Card>
        )}
      </div>

      {/* 사이드바 */}
      <div className="space-y-4">
        {/* 상대방 프로필 */}
        {partnerUserId && isConnected && (
          <UserProfile userId={partnerUserId} editable={false} />
        )}

        {/* 채팅 히스토리 */}
        <ChatHistory sessionId={sessionId} userId={currentUserId} />

        {/* 안전 가이드 */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm flex items-center gap-2">
              <Shield className="w-4 h-4 text-blue-600" />
              안전 수칙
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-xs text-muted-foreground space-y-2">
              <p>• 개인정보는 공유하지 마세요</p>
              <p>• 불쾌한 행동 시 즉시 신고해주세요</p>
              <p>• 모든 대화는 자동으로 필터링됩니다</p>
              <p>• 부적절한 콘텐츠는 차단됩니다</p>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}