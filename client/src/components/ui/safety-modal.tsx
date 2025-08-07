import { useState } from 'react';
import { Dialog, DialogContent, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Shield, Check } from 'lucide-react';

interface SafetyModalProps {
  onAccept: () => void;
}

export function SafetyModal({ onAccept }: SafetyModalProps) {
  const [isOpen, setIsOpen] = useState(true);

  const handleAccept = () => {
    setIsOpen(false);
    onAccept();
  };

  return (
    <Dialog open={isOpen} onOpenChange={() => {}}>
      <DialogContent className="sm:max-w-md bg-white border border-gray-300 p-4 rounded-lg shadow-lg">
        <DialogTitle className="sr-only">안전한 채팅을 위한 안내</DialogTitle>
        <DialogDescription className="sr-only">화상 채팅 이용 시 안전 수칙과 주의사항</DialogDescription>
        <div className="text-center mb-4">
          <div className="w-12 h-12 bg-black rounded-lg flex items-center justify-center mx-auto mb-3">
            <Shield className="text-white" size={24} />
          </div>
          <h2 className="text-lg font-bold text-black mb-2">GLEEBU</h2>
          <p className="text-gray-700">안전한 랜덤 화상 채팅</p>
          <p className="text-gray-500 text-xs mt-1">개발자: 이륜호</p>
        </div>
        
        <ul className="text-sm text-gray-700 space-y-2 mb-6">
          <li className="flex items-center">
            <Check className="text-green-500 mr-2" size={16} />
            개인정보를 공유하지 마세요
          </li>
          <li className="flex items-center">
            <Check className="text-green-500 mr-2" size={16} />
            부적절한 행동 시 즉시 신고해주세요
          </li>
          <li className="flex items-center">
            <Check className="text-green-500 mr-2" size={16} />
            서로를 존중하며 대화해주세요
          </li>
        </ul>
        
        <Button 
          onClick={handleAccept}
          className="w-full h-8 bg-black hover:bg-gray-800 text-white py-1 px-3 rounded-lg font-semibold text-xs transition-colors"
        >
          동의하고 시작하기
        </Button>
      </DialogContent>
    </Dialog>
  );
}
