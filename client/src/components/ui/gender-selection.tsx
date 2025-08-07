import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Users, Heart, Search } from 'lucide-react';

interface GenderSelectionProps {
  onStartMatching: (myGender: 'male' | 'female', targetGender: 'male' | 'female' | 'any') => void;
  onlineCount?: number;
  queueSize?: number;
}

export function GenderSelection({ onStartMatching, onlineCount = 0, queueSize = 0 }: GenderSelectionProps) {
  const [myGender, setMyGender] = useState<'male' | 'female' | null>(null);
  const [targetGender, setTargetGender] = useState<'male' | 'female' | 'any' | null>(null);

  const handleStartMatching = () => {
    console.log('🔘 [GenderSelection] 매칭 버튼 클릭됨');
    console.log('🔘 [GenderSelection] 선택된 성별:', { myGender, targetGender });
    console.log('🔘 [GenderSelection] onStartMatching 함수 존재:', !!onStartMatching);
    
    if (myGender && targetGender) {
      console.log('🔘 [GenderSelection] 조건 만족 - onStartMatching 호출');
      onStartMatching(myGender, targetGender);
      console.log('🔘 [GenderSelection] onStartMatching 호출 완료');
    } else {
      console.log('❌ [GenderSelection] 조건 불만족 - 매칭 불가:', { myGender, targetGender });
    }
  };

  const isStartEnabled = myGender && targetGender;

  return (
    <div className="max-w-4xl mx-auto">
      {/* Stats Display */}
      {onlineCount > 0 && (
        <div className="mb-4 text-center">
          <div className="inline-flex items-center space-x-4 bg-white border border-gray-300 rounded-full px-6 py-3">
            <div className="flex items-center space-x-2">
              <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
              <span className="text-black text-sm">
                현재 온라인: <span className="font-semibold">{onlineCount}명</span>
              </span>
            </div>
            {queueSize > 0 && (
              <div className="flex items-center space-x-2">
                <div className="w-2 h-2 bg-yellow-500 rounded-full"></div>
                <span className="text-black text-sm">
                  대기 중: <span className="font-semibold">{queueSize}명</span>
                </span>
              </div>
            )}
          </div>
        </div>
      )}
      
      <Card className="bg-white border border-gray-300 p-3 rounded-lg shadow-lg">
        {/* My Gender Selection */}
        <div className="mb-3">
          <h3 className="text-black text-sm font-bold mb-2 text-center">내 성별</h3>
          <div className="grid grid-cols-2 gap-1">
            <Button
              onClick={() => setMyGender('male')}
              variant={myGender === 'male' ? 'default' : 'outline'}
              className={`h-8 px-2 rounded-lg font-medium text-xs transition-colors ${
                myGender === 'male'
                  ? 'bg-black hover:bg-gray-800 text-white'
                  : 'bg-white hover:bg-gray-100 text-black border-gray-300'
              }`}
            >
              <Users className="mr-1" size={12} />
              남성
            </Button>
            <Button
              onClick={() => setMyGender('female')}
              variant={myGender === 'female' ? 'default' : 'outline'}
              className={`h-8 px-2 rounded-lg font-medium text-xs transition-colors ${
                myGender === 'female'
                  ? 'bg-black hover:bg-gray-800 text-white'
                  : 'bg-white hover:bg-gray-100 text-black border-gray-300'
              }`}
            >
              <Users className="mr-1" size={12} />
              여성
            </Button>
          </div>
        </div>
        
        {/* Target Gender Selection */}
        <div className="mb-3">
          <h3 className="text-black text-sm font-bold mb-2 text-center">만나고 싶은 상대</h3>
          <div className="grid grid-cols-3 gap-1">
            <Button
              onClick={() => setTargetGender('male')}
              variant={targetGender === 'male' ? 'default' : 'outline'}
              className={`h-7 px-2 rounded-lg font-medium text-xs transition-colors ${
                targetGender === 'male'
                  ? 'bg-black hover:bg-gray-800 text-white'
                  : 'bg-white hover:bg-gray-100 text-black border-gray-300'
              }`}
            >
              <Users className="mr-0.5" size={10} />
              남성
            </Button>
            <Button
              onClick={() => setTargetGender('female')}
              variant={targetGender === 'female' ? 'default' : 'outline'}
              className={`h-7 px-2 rounded-lg font-medium text-xs transition-colors ${
                targetGender === 'female'
                  ? 'bg-black hover:bg-gray-800 text-white'
                  : 'bg-white hover:bg-gray-100 text-black border-gray-300'
              }`}
            >
              <Users className="mr-0.5" size={10} />
              여성
            </Button>
            <Button
              onClick={() => setTargetGender('any')}
              variant={targetGender === 'any' ? 'default' : 'outline'}
              className={`h-7 px-2 rounded-lg font-medium text-xs transition-colors ${
                targetGender === 'any'
                  ? 'bg-black hover:bg-gray-800 text-white'
                  : 'bg-white hover:bg-gray-100 text-black border-gray-300'
              }`}
            >
              <Heart className="mr-0.5" size={10} />
              상관없음
            </Button>
          </div>
        </div>
        
        {/* Start Matching Button */}
        <Button
          onClick={handleStartMatching}
          disabled={!isStartEnabled}
          className={`w-full h-8 px-3 rounded-lg font-semibold text-xs transition-colors ${
            isStartEnabled
              ? 'bg-black hover:bg-gray-800 text-white'
              : 'bg-gray-300 text-gray-500 cursor-not-allowed'
          }`}
        >
          <Search className="mr-1" size={12} />
          {isStartEnabled ? '매칭 시작' : '성별 선택'}
        </Button>
      </Card>
    </div>
  );
}
