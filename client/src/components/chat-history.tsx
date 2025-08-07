import React, { useState, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card';
import { Button } from './ui/button';
import { ScrollArea } from './ui/scroll-area';
import { MessageCircle, Clock, Filter, Shield } from 'lucide-react';

interface ChatMessage {
  id: number;
  sessionId: number;
  senderId: string;
  receiverId: string;
  message: string;
  timestamp: string;
  isFiltered: boolean;
  filterReason?: string;
}

interface ChatHistoryProps {
  sessionId: number | null;
  userId: string;
}

export function ChatHistory({ sessionId, userId }: ChatHistoryProps) {
  const { data: messages, isLoading, error, refetch } = useQuery({
    queryKey: ['/api/chat', sessionId, 'history'],
    enabled: !!sessionId,
    refetchInterval: 5000, // 5초마다 새 메시지 확인
  });

  const formatTime = (timestamp: string) => {
    return new Date(timestamp).toLocaleTimeString('ko-KR', {
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  if (!sessionId) {
    return (
      <Card className="h-64">
        <CardContent className="flex items-center justify-center h-full">
          <div className="text-center text-muted-foreground">
            <MessageCircle className="mx-auto mb-2 w-8 h-8" />
            <p>채팅 세션을 시작하면 메시지 히스토리가 표시됩니다</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (isLoading) {
    return (
      <Card className="h-64">
        <CardContent className="flex items-center justify-center h-full">
          <div className="text-center">
            <Clock className="mx-auto mb-2 w-6 h-6 animate-spin" />
            <p>채팅 히스토리를 불러오는 중...</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (error) {
    return (
      <Card className="h-64">
        <CardContent className="flex items-center justify-center h-full">
          <div className="text-center text-red-500">
            <p>채팅 히스토리를 불러올 수 없습니다</p>
            <Button variant="outline" size="sm" onClick={() => refetch()}>
              다시 시도
            </Button>
          </div>
        </CardContent>
      </Card>
    );
  }

  const chatMessages = messages as ChatMessage[] || [];

  return (
    <Card className="h-64">
      <CardHeader className="pb-2">
        <CardTitle className="text-sm flex items-center gap-2">
          <MessageCircle className="w-4 h-4" />
          채팅 히스토리 ({chatMessages.length}개 메시지)
        </CardTitle>
        <CardDescription className="text-xs">
          이번 세션의 모든 대화 내용
        </CardDescription>
      </CardHeader>
      <CardContent>
        <ScrollArea className="h-40 pr-4">
          {chatMessages.length === 0 ? (
            <div className="text-center text-muted-foreground py-8">
              <p>아직 주고받은 메시지가 없습니다</p>
            </div>
          ) : (
            <div className="space-y-2">
              {chatMessages.map((msg) => (
                <div
                  key={msg.id}
                  className={`flex ${
                    msg.senderId === userId ? 'justify-end' : 'justify-start'
                  }`}
                >
                  <div
                    className={`max-w-[80%] rounded-lg px-3 py-2 text-sm ${
                      msg.senderId === userId
                        ? 'bg-blue-500 text-white'
                        : 'bg-gray-100 dark:bg-gray-800 text-foreground'
                    }`}
                  >
                    <div className="flex items-start gap-2">
                      <span className="flex-1">{msg.message}</span>
                      {msg.isFiltered && (
                        <div className="flex items-center gap-1 text-xs opacity-70">
                          <Shield className="w-3 h-3" />
                          <Filter className="w-3 h-3" />
                        </div>
                      )}
                    </div>
                    <div className="text-xs opacity-70 mt-1">
                      {formatTime(msg.timestamp)}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </ScrollArea>
      </CardContent>
    </Card>
  );
}