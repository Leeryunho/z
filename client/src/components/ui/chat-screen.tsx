import { useState, useRef, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { ArrowLeft, Send, MessageCircle } from 'lucide-react';

interface ChatMessage {
  id: string;
  message: string;
  timestamp: Date;
  isOwn: boolean;
  sender: 'me' | 'peer';
}

interface ChatScreenProps {
  onBack: () => void;
  onSendMessage?: (message: string) => void;
  messages?: ChatMessage[];
  isConnected: boolean;
}

export function ChatScreen({ onBack, onSendMessage, messages = [], isConnected }: ChatScreenProps) {
  const [newMessage, setNewMessage] = useState('');
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  useEffect(() => {
    // Auto-focus input when chat opens
    inputRef.current?.focus();
  }, []);

  const handleSend = () => {
    if (newMessage.trim() && onSendMessage) {
      onSendMessage(newMessage.trim());
      setNewMessage('');
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  return (
    <div className="fixed inset-0 bg-white flex flex-col z-50">
      {/* Header */}
      <header className="bg-white border-b border-gray-300 p-3 flex items-center space-x-3">
        <Button
          onClick={onBack}
          variant="ghost"
          size="sm"
          className="text-black hover:bg-gray-100 p-2"
        >
          <ArrowLeft size={18} />
        </Button>
        
        <div className="flex items-center space-x-2">
          <MessageCircle size={20} className="text-black" />
          <div>
            <h2 className="text-black font-semibold text-sm">채팅</h2>
            <p className="text-gray-600 text-xs">
              {isConnected ? '연결됨' : '연결 끊김'}
            </p>
          </div>
        </div>
      </header>

      {/* Messages Area */}
      <div className="flex-1 overflow-y-auto p-4 space-y-3">
        {messages.length === 0 ? (
          <div className="flex-1 flex items-center justify-center">
            <div className="text-center">
              <MessageCircle size={48} className="text-gray-600 mx-auto mb-3" />
              <p className="text-gray-600 text-sm">아직 메시지가 없습니다</p>
              <p className="text-gray-500 text-xs">상대방과 대화를 시작해보세요!</p>
            </div>
          </div>
        ) : (
          messages.map((message) => (
            <div
              key={message.id}
              className={`flex ${message.isOwn ? 'justify-end' : 'justify-start'}`}
            >
              <div
                className={`max-w-[75%] px-3 py-2 rounded-lg ${
                  message.isOwn
                    ? 'bg-black text-white rounded-br-none'
                    : 'bg-gray-200 text-black rounded-bl-none border border-gray-300'
                }`}
              >
                <p className="text-sm break-words">{message.message}</p>
                <p className={`text-xs mt-1 ${
                  message.isOwn ? 'text-gray-300' : 'text-gray-600'
                }`}>
                  {message.timestamp.toLocaleTimeString('ko-KR', {
                    hour: '2-digit',
                    minute: '2-digit'
                  })}
                </p>
              </div>
            </div>
          ))
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Input Area */}
      <div className="bg-white border-t border-gray-300 p-3">
        <div className="flex space-x-2">
          <input
            ref={inputRef}
            type="text"
            value={newMessage}
            onChange={(e) => setNewMessage(e.target.value)}
            onKeyPress={handleKeyPress}
            placeholder={isConnected ? "메시지를 입력하세요..." : "연결이 끊어졌습니다"}
            disabled={!isConnected}
            className="flex-1 bg-white border border-gray-300 rounded-lg px-3 py-2 text-black placeholder-gray-500 text-sm focus:outline-none focus:ring-2 focus:ring-black focus:border-transparent disabled:opacity-50"
            maxLength={500}
          />
          <Button
            onClick={handleSend}
            disabled={!newMessage.trim() || !isConnected}
            size="sm"
            className="bg-black hover:bg-gray-800 text-white px-3 py-2 disabled:opacity-50"
          >
            <Send size={16} />
          </Button>
        </div>
        <p className="text-gray-600 text-xs mt-1 text-center">
          Enter로 전송 • 최대 500자
        </p>
      </div>
    </div>
  );
}