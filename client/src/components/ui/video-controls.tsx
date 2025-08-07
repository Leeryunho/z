import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { 
  Mic, 
  MicOff, 
  Video, 
  VideoOff, 
  Monitor, 
  SkipForward, 
  PhoneOff,
  Sparkles
} from 'lucide-react';

interface VideoControlsProps {
  isAudioEnabled: boolean;
  isVideoEnabled: boolean;
  isScreenSharing: boolean;
  onToggleAudio: () => void;
  onToggleVideo: () => void;
  onToggleScreenShare: () => void;
  onNextUser: () => void;
  onEndCall: () => void;

  onOpenFilters?: () => void;
}

export function VideoControls({
  isAudioEnabled,
  isVideoEnabled,
  isScreenSharing,
  onToggleAudio,
  onToggleVideo,
  onToggleScreenShare,
  onNextUser,
  onEndCall,
  onOpenFilters,
}: VideoControlsProps) {
  return (
    <div className="max-w-lg mx-auto">
      <Card className="bg-white border border-gray-300 p-2">
        <div className="flex items-center justify-center space-x-1">
          {/* Audio Toggle */}
          <Button
            onClick={onToggleAudio}
            size="sm"
            className={`w-7 h-7 rounded-lg transition-colors ${
              isAudioEnabled 
                ? 'bg-gray-700 hover:bg-gray-800' 
                : 'bg-red-600 hover:bg-red-700'
            }`}
          >
            {isAudioEnabled ? (
              <Mic className="text-white" size={12} />
            ) : (
              <MicOff className="text-white" size={12} />
            )}
          </Button>
          
          {/* Video Toggle */}
          <Button
            onClick={onToggleVideo}
            size="sm"
            className={`w-7 h-7 rounded-lg transition-colors ${
              isVideoEnabled 
                ? 'bg-gray-700 hover:bg-gray-800' 
                : 'bg-red-600 hover:bg-red-700'
            }`}
          >
            {isVideoEnabled ? (
              <Video className="text-white" size={12} />
            ) : (
              <VideoOff className="text-white" size={12} />
            )}
          </Button>
          
          {/* Screen Share */}
          <Button
            onClick={onToggleScreenShare}
            size="sm"
            className={`w-7 h-7 rounded-lg transition-colors ${
              isScreenSharing 
                ? 'bg-black hover:bg-gray-900' 
                : 'bg-gray-700 hover:bg-gray-800'
            }`}
          >
            <Monitor className="text-white" size={12} />
          </Button>

          {/* Beauty Filter Button */}
          {onOpenFilters && (
            <Button
              onClick={onOpenFilters}
              size="sm"
              className="w-7 h-7 rounded-lg bg-pink-600 hover:bg-pink-700 transition-colors"
            >
              <Sparkles className="text-white" size={12} />
            </Button>
          )}


          
          {/* Next User */}
          <Button
            onClick={onNextUser}
            size="lg"
            className="w-14 h-14 bg-black hover:bg-gray-900 rounded-full transition-colors"
          >
            <SkipForward className="text-white" size={20} />
          </Button>
          
          {/* End Call */}
          <Button
            onClick={onEndCall}
            size="lg"
            className="w-14 h-14 bg-red-600 hover:bg-red-700 rounded-full transition-colors"
          >
            <PhoneOff className="text-white" size={20} />
          </Button>
        </div>
        
        {/* Control Labels */}
        <div className="flex items-center justify-center space-x-4 mt-3">
          <span className="text-xs text-gray-600 w-14 text-center">음소거</span>
          <span className="text-xs text-gray-600 w-14 text-center">화면</span>
          <span className="text-xs text-gray-600 w-14 text-center">공유</span>
          {onOpenFilters && <span className="text-xs text-gray-600 w-14 text-center">보정</span>}
          <span className="text-xs text-gray-600 w-14 text-center">다음</span>
          <span className="text-xs text-gray-600 w-14 text-center">종료</span>
        </div>
      </Card>
    </div>
  );
}
