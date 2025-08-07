import { useRef, useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { ArrowLeftRight, Loader2, SkipForward, Flag, VideoOff } from 'lucide-react';

interface VideoChatProps {
  localStream: MediaStream | null;
  remoteStream: MediaStream | null;
  isMatching: boolean;
  isMatched: boolean;
  connectionStatus: 'connected' | 'connecting' | 'disconnected';
  onCancelMatching: () => void;
  onNextUser: () => void;
  onReportUser: () => void;
}

export function VideoChat({
  localStream,
  remoteStream,
  isMatching,
  isMatched,
  connectionStatus,
  onCancelMatching,
  onNextUser,
  onReportUser,
}: VideoChatProps) {
  const localVideoRef = useRef<HTMLVideoElement>(null);
  const localVideoSmallRef = useRef<HTMLVideoElement>(null);
  const remoteVideoRef = useRef<HTMLVideoElement>(null);
  const [isMirrored, setIsMirrored] = useState(true);

  // Enhanced video stream setup with retry mechanism
  useEffect(() => {
    console.log('🔍 [VIDEO-CHAT] Local stream changed:', localStream);
    console.log('🔍 [VIDEO-CHAT] Local stream 존재여부:', !!localStream);
    if (localStream) {
      console.log('🔍 [VIDEO-CHAT] 비디오 트랙 수:', localStream.getVideoTracks().length);
      console.log('🔍 [VIDEO-CHAT] 오디오 트랙 수:', localStream.getAudioTracks().length);
      localStream.getVideoTracks().forEach((track, i) => {
        console.log(`🔍 [VIDEO-CHAT] 비디오 트랙 ${i}:`, {
          label: track.label,
          enabled: track.enabled,
          readyState: track.readyState,
          kind: track.kind
        });
      });
    }
    
    const setupVideoStream = async () => {
      if (localStream) {
        // Setup main video ref with detailed debugging
        if (localVideoRef.current) {
          const videoEl = localVideoRef.current;
          console.log('🎥 [MAIN-VIDEO] 비디오 설정 시작');
          console.log('🎥 [MAIN-VIDEO] 비디오 element:', videoEl);
          console.log('🎥 [MAIN-VIDEO] 스트림 트랙 수:', localStream.getTracks().length);
          
          // 기존 srcObject 정리
          if (videoEl.srcObject) {
            console.log('🎥 [MAIN-VIDEO] 기존 srcObject 정리');
            videoEl.srcObject = null;
          }
          
          // 새 스트림 설정
          videoEl.srcObject = localStream;
          videoEl.muted = true;
          videoEl.playsInline = true;
          videoEl.autoplay = true;
          
          console.log('🎥 [MAIN-VIDEO] srcObject 설정 완료:', !!videoEl.srcObject);
          console.log('🎥 [MAIN-VIDEO] muted:', videoEl.muted);
          console.log('🎥 [MAIN-VIDEO] playsInline:', videoEl.playsInline);
          
          // 비디오 로드 이벤트 감지
          videoEl.onloadedmetadata = () => {
            console.log('🎥 [MAIN-VIDEO] 메타데이터 로드됨');
            console.log('🎥 [MAIN-VIDEO] 비디오 크기:', videoEl.videoWidth, 'x', videoEl.videoHeight);
          };
          
          videoEl.oncanplay = () => {
            console.log('🎥 [MAIN-VIDEO] 재생 준비됨');
          };
          
          videoEl.onplay = () => {
            console.log('🎥 [MAIN-VIDEO] 재생 시작됨');
          };
          
          videoEl.onerror = (e) => {
            console.error('🎥 [MAIN-VIDEO] 비디오 에러:', e);
          };
          
          try {
            const playPromise = videoEl.play();
            await playPromise;
            console.log('🎥 [MAIN-VIDEO] 재생 성공');
          } catch (e) {
            console.error('🎥 [MAIN-VIDEO] 자동 재생 실패:', e);
            // 1초 후 재시도
            setTimeout(() => {
              if (videoEl.srcObject && videoEl.paused) {
                console.log('🎥 [MAIN-VIDEO] 재생 재시도');
                videoEl.play().catch(err => {
                  console.error('🎥 [MAIN-VIDEO] 재시도도 실패:', err);
                });
              }
            }, 1000);
          }
        }
        
        // Setup small video ref with debugging
        if (localVideoSmallRef.current) {
          const smallVideoEl = localVideoSmallRef.current;
          console.log('📱 [SMALL-VIDEO] 작은 비디오 설정 시작');
          
          // 기존 srcObject 정리
          if (smallVideoEl.srcObject) {
            smallVideoEl.srcObject = null;
          }
          
          smallVideoEl.srcObject = localStream;
          smallVideoEl.muted = true;
          smallVideoEl.playsInline = true;
          smallVideoEl.autoplay = true;
          
          console.log('📱 [SMALL-VIDEO] srcObject 설정 완료:', !!smallVideoEl.srcObject);
          
          try {
            await smallVideoEl.play();
            console.log('📱 [SMALL-VIDEO] 재생 성공');
          } catch (e) {
            console.error('📱 [SMALL-VIDEO] 자동 재생 실패:', e);
          }
        }
        
        // Additional retry mechanism with stream validation
        setTimeout(() => {
          const mainVideo = localVideoRef.current;
          const smallVideo = localVideoSmallRef.current;
          
          if (mainVideo && mainVideo.paused) {
            // 비디오 트랙이 살아있는지 확인
            if (localStream.getVideoTracks().length > 0 && localStream.getVideoTracks()[0].readyState === 'live') {
              mainVideo.play().catch(e => console.log('Retry: Auto-play failed for local video:', e));
            } else {
              console.log('비디오 트랙이 종료됨, 스트림 새로고침 필요');
            }
          }
          if (smallVideo && smallVideo.paused) {
            if (localStream.getVideoTracks().length > 0 && localStream.getVideoTracks()[0].readyState === 'live') {
              smallVideo.play().catch(e => console.log('Retry: Auto-play failed for local video small:', e));
            }
          }
        }, 500);
      }
    };
    
    setupVideoStream();
  }, [localStream, isMatched]);

  useEffect(() => {
    const setupRemoteStream = async () => {
      if (remoteStream && remoteVideoRef.current) {
        remoteVideoRef.current.srcObject = remoteStream;
        console.log('Remote video ref set with stream');
        
        try {
          await remoteVideoRef.current.play();
          console.log('Remote video playing successfully');
        } catch (e) {
          console.log('Auto-play failed for remote video:', e);
        }
      }
    };
    
    setupRemoteStream();
  }, [remoteStream]);

  const toggleMirror = () => {
    setIsMirrored(!isMirrored);
  };

  if (!isMatched) {
    return (
      <div className="flex-1 relative flex items-center justify-center p-4">
        {/* Self Video Preview */}
        <div className="relative w-full max-w-2xl aspect-video bg-black/30 backdrop-blur-sm rounded-2xl overflow-hidden border border-white/10">
          <video
            ref={localVideoRef}
            className={`w-full h-full object-cover ${isMirrored ? 'scale-x-[-1]' : ''}`}
            autoPlay
            muted
            playsInline
          />
          
          {/* Mirror Toggle Button */}
          <Button
            onClick={toggleMirror}
            size="sm"
            className="absolute top-4 right-4 w-12 h-12 bg-black/50 backdrop-blur-sm rounded-full hover:bg-black/70 transition-colors p-0"
          >
            <ArrowLeftRight className="text-white" size={20} />
          </Button>
          
          {/* Preview Label */}
          <div className="absolute bottom-4 left-4 bg-black/50 backdrop-blur-sm rounded-lg px-3 py-2">
            <span className="text-white text-sm font-medium">내 화면 미리보기</span>
          </div>
        </div>

        {/* Loading/Matching Overlay */}
        {isMatching && (
          <div className="absolute inset-0 bg-white/95 rounded-2xl flex flex-col items-center justify-center">
            <Loader2 className="animate-spin w-16 h-16 text-black mb-4" />
            <h3 className="text-black text-xl font-semibold mb-2">매칭 중...</h3>
            <p className="text-gray-700 text-sm mb-2">곧 상대방과 연결됩니다</p>
            <p className="text-gray-600 text-xs mb-6">잠시만 기다려주세요</p>
            
            <Button
              onClick={onCancelMatching}
              variant="outline"
              className="bg-white hover:bg-gray-100 text-black border-gray-300 px-6 py-3 rounded-lg font-medium transition-colors"
            >
              매칭 취소
            </Button>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="flex-1 relative flex flex-col p-1 h-full max-h-screen overflow-hidden">
      {/* Matched Video Layout - Compact for Mobile */}
      <div className="flex-1 flex flex-col space-y-1 min-h-0 pb-14">
        {/* Remote User Video - Top Half - Mobile Optimized */}
        <div className="flex-1 relative min-h-0 max-h-[45vh]">
          <Card className="relative w-full h-full bg-gradient-to-br from-black/40 to-black/60 backdrop-blur-lg border border-white/20 overflow-hidden rounded-lg shadow-lg">
            <video
              ref={remoteVideoRef}
              className="w-full h-full object-cover"
              autoPlay
              playsInline
            />
            
            {/* Remote User Info - Micro */}
            <div className="absolute bottom-1 left-1 bg-gradient-to-r from-black/80 to-black/60 backdrop-blur-lg rounded-sm px-1 py-0.5 border border-white/20">
              <span className="text-white text-xs font-bold">상대방</span>
            </div>
            
            {/* Connection Quality Indicator - Micro */}
            <div className="absolute top-1 right-1 flex items-center space-x-0.5 bg-black/60 backdrop-blur-lg rounded-sm px-1 py-0.5 border border-white/20">
              <div className={`w-1 h-1 rounded-full ${connectionStatus === 'connected' ? 'bg-green-400 animate-pulse' : 'bg-red-400'}`}></div>
              <div className={`w-1 h-1 rounded-full ${connectionStatus === 'connected' ? 'bg-green-400' : 'bg-gray-400'}`}></div>
              <div className="w-1 h-1 bg-gray-400 rounded-full"></div>
              <span className="text-white text-xs font-medium ml-0.5">
                {connectionStatus === 'connected' ? '연결' : '연결중'}
              </span>
            </div>
          </Card>
        </div>

        {/* Local User Video - Bottom Half - Mobile Optimized */}
        <div className="flex-1 relative min-h-0 max-h-[40vh]">
          <Card className="relative w-full h-full bg-black/60 backdrop-blur-lg border border-white/30 overflow-hidden rounded-lg shadow-md">
            <video
              ref={localVideoSmallRef}
              className={`w-full h-full object-cover ${isMirrored ? 'scale-x-[-1]' : ''}`}
              autoPlay
              muted
              playsInline
            />
            
            {/* Fallback when no local stream */}
            {!localStream && (
              <div className="absolute inset-0 bg-gray-800 rounded-lg flex items-center justify-center">
                <VideoOff className="text-gray-400" size={20} />
              </div>
            )}
            
            {/* Mirror Toggle Button - Compact */}
            <Button
              onClick={toggleMirror}
              size="sm"
              className="absolute top-1 right-1 w-5 h-5 bg-black/70 backdrop-blur-sm rounded-sm hover:bg-black/90 transition-all p-0 border border-white/20"
            >
              <ArrowLeftRight className="text-white" size={10} />
            </Button>
            
            <div className="absolute bottom-1 left-1 bg-gradient-to-r from-black/80 to-black/60 backdrop-blur-lg rounded-sm px-1 py-0.5 border border-white/20">
              <span className="text-white text-xs font-bold">나</span>
            </div>
          </Card>
        </div>
      </div>
      
      {/* Chat Control Buttons - Fixed at Bottom - Mobile Friendly */}
      <div className="absolute bottom-2 left-1/2 transform -translate-x-1/2 flex items-center justify-center space-x-2 z-10">
        {/* Report User Button - Compact but Visible */}
        <Button
          onClick={onReportUser}
          size="sm"
          className="bg-gradient-to-r from-orange-500 to-red-500 hover:from-orange-600 hover:to-red-600 text-white w-8 h-8 rounded-lg shadow-lg transition-all hover:scale-110 flex-shrink-0 border-2 border-white/20"
        >
          <Flag size={12} />
        </Button>
        
        {/* Next User Button - Compact but Visible */}
        <Button
          onClick={onNextUser}
          size="sm"
          className="bg-gradient-to-r from-blue-500 to-purple-600 hover:from-blue-600 hover:to-purple-700 text-white px-3 py-2 rounded-lg shadow-lg transition-all hover:scale-110 flex items-center border-2 border-white/20"
        >
          <SkipForward size={12} className="mr-1 flex-shrink-0" />
          <span className="font-bold text-xs whitespace-nowrap">다음</span>
        </Button>
      </div>
      
      {/* Connection Status Overlay */}
      {connectionStatus === 'connecting' && (
        <div className="absolute inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-50">
          <div className="text-center bg-black/60 p-4 rounded-lg border border-white/20">
            <Loader2 className="animate-spin w-8 h-8 text-blue-400 mx-auto mb-3" />
            <p className="text-white text-sm font-medium mb-1">연결 중...</p>
            <p className="text-gray-300 text-xs">잠시만 기다려주세요</p>
          </div>
        </div>
      )}
      
      {connectionStatus === 'disconnected' && remoteStream && (
        <div className="absolute inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center">
          <div className="text-center">
            <p className="text-white text-lg font-medium mb-4">연결이 끊어졌습니다</p>
            <Button onClick={onCancelMatching} variant="secondary">
              새로운 매칭 시작
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
