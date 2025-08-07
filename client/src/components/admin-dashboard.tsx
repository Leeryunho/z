import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card';
import { Button } from './ui/button';
import { Badge } from './ui/badge';
import { Separator } from './ui/separator';
import { ScrollArea } from './ui/scroll-area';
import { 
  BarChart3, 
  Shield, 
  AlertTriangle, 
  TrendingUp, 
  Users, 
  MessageSquare,
  Filter,
  Clock,
  CheckCircle,
  XCircle
} from 'lucide-react';

interface AdminStats {
  filtering: Array<{
    filterType: string;
    count: number;
  }>;
  reports: Array<{
    reason: string;
    status: string;
    count: number;
  }>;
  server: Array<{
    timestamp: string;
    onlineUsers: number;
    queueSize: number;
    activeConnections: number;
    serverLoad: number;
  }>;
}

interface AdminDashboardProps {
  adminKey?: string | null;
}

export function AdminDashboard({ adminKey }: AdminDashboardProps) {
  const { data: stats, isLoading, error, refetch } = useQuery<AdminStats>({
    queryKey: ['/api/admin/stats'],
    refetchInterval: 30000, // 30초마다 갱신
    queryFn: async () => {
      const response = await fetch('/api/admin/stats', {
        headers: adminKey ? { 'Authorization': adminKey } : {}
      });
      if (!response.ok) {
        throw new Error('관리자 권한이 필요합니다');
      }
      return response.json();
    },
  });

  if (isLoading) {
    return (
      <div className="container mx-auto p-6 space-y-6">
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-bold">관리자 대시보드</h1>
          <div className="animate-spin">
            <BarChart3 className="w-6 h-6" />
          </div>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[...Array(6)].map((_, i) => (
            <Card key={i}>
              <CardContent className="flex items-center justify-center py-8">
                <div className="animate-pulse bg-gray-200 dark:bg-gray-700 h-16 w-full rounded" />
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="container mx-auto p-6">
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-8">
            <AlertTriangle className="w-12 h-12 text-red-500 mb-4" />
            <p className="text-lg font-medium mb-2">통계 데이터를 불러올 수 없습니다</p>
            <p className="text-muted-foreground mb-4">서버 연결을 확인해주세요</p>
            <Button onClick={() => refetch()}>다시 시도</Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  const adminStats = stats!;
  
  // 통계 계산
  const totalFiltered = adminStats.filtering.reduce((sum, item) => sum + item.count, 0);
  const totalReports = adminStats.reports.reduce((sum, item) => sum + item.count, 0);
  const pendingReports = adminStats.reports
    .filter(item => item.status === 'pending')
    .reduce((sum, item) => sum + item.count, 0);
  
  const latestServerStats = adminStats.server[0];
  const currentOnlineUsers = latestServerStats?.onlineUsers || 0;
  const currentQueueSize = latestServerStats?.queueSize || 0;
  const currentActiveConnections = latestServerStats?.activeConnections || 0;
  const currentServerLoad = latestServerStats?.serverLoad || 0;

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'pending': return 'bg-yellow-500';
      case 'reviewed': return 'bg-blue-500';
      case 'resolved': return 'bg-green-500';
      default: return 'bg-gray-500';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'pending': return <Clock className="w-4 h-4" />;
      case 'reviewed': return <Shield className="w-4 h-4" />;
      case 'resolved': return <CheckCircle className="w-4 h-4" />;
      default: return <XCircle className="w-4 h-4" />;
    }
  };

  return (
    <div className="container mx-auto p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">관리자 대시보드</h1>
          <p className="text-muted-foreground">GLEEBU 플랫폼 모니터링 및 관리</p>
        </div>
        <Button onClick={() => refetch()} variant="outline" size="sm">
          <TrendingUp className="w-4 h-4 mr-2" />
          새로고침
        </Button>
      </div>

      {/* 실시간 현황 */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">온라인 사용자</CardTitle>
            <Users className="h-4 w-4 text-green-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">{currentOnlineUsers}</div>
            <p className="text-xs text-muted-foreground">현재 접속자 수</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">대기열</CardTitle>
            <Clock className="h-4 w-4 text-blue-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-blue-600">{currentQueueSize}</div>
            <p className="text-xs text-muted-foreground">매칭 대기 중</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">활성 연결</CardTitle>
            <MessageSquare className="h-4 w-4 text-purple-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-purple-600">{currentActiveConnections}</div>
            <p className="text-xs text-muted-foreground">진행 중인 채팅</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">서버 부하</CardTitle>
            <BarChart3 className="h-4 w-4 text-orange-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-orange-600">{currentServerLoad}%</div>
            <p className="text-xs text-muted-foreground">CPU 사용률</p>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* 콘텐츠 필터링 통계 */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Shield className="w-5 h-5 text-blue-600" />
              콘텐츠 필터링 통계 (최근 7일)
            </CardTitle>
            <CardDescription>
              자동 필터링된 콘텐츠 현황
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium">전체 필터링</span>
                <Badge variant="secondary">{totalFiltered}건</Badge>
              </div>
              <Separator />
              <ScrollArea className="h-40">
                <div className="space-y-3">
                  {adminStats.filtering.map((item, index) => (
                    <div key={index} className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <Filter className="w-4 h-4 text-red-500" />
                        <span className="text-sm capitalize">{item.filterType}</span>
                      </div>
                      <Badge variant="outline">{item.count}건</Badge>
                    </div>
                  ))}
                  {adminStats.filtering.length === 0 && (
                    <div className="text-center text-muted-foreground py-8">
                      <Shield className="w-8 h-8 mx-auto mb-2 opacity-50" />
                      <p>필터링된 콘텐츠가 없습니다</p>
                    </div>
                  )}
                </div>
              </ScrollArea>
            </div>
          </CardContent>
        </Card>

        {/* 사용자 신고 통계 */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <AlertTriangle className="w-5 h-5 text-red-600" />
              사용자 신고 통계 (최근 7일)
            </CardTitle>
            <CardDescription>
              신고 접수 및 처리 현황
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium">전체 신고</span>
                <Badge variant="secondary">{totalReports}건</Badge>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium text-yellow-600">처리 대기</span>
                <Badge variant="destructive">{pendingReports}건</Badge>
              </div>
              <Separator />
              <ScrollArea className="h-32">
                <div className="space-y-3">
                  {adminStats.reports.map((item, index) => (
                    <div key={index} className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <div className={`w-2 h-2 rounded-full ${getStatusColor(item.status)}`} />
                        <span className="text-sm">{item.reason}</span>
                        <span className="text-xs text-muted-foreground">({item.status})</span>
                      </div>
                      <Badge variant="outline">{item.count}건</Badge>
                    </div>
                  ))}
                  {adminStats.reports.length === 0 && (
                    <div className="text-center text-muted-foreground py-8">
                      <CheckCircle className="w-8 h-8 mx-auto mb-2 opacity-50" />
                      <p>신고 접수가 없습니다</p>
                    </div>
                  )}
                </div>
              </ScrollArea>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* 서버 성능 히스토리 */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <TrendingUp className="w-5 h-5 text-green-600" />
            서버 성능 히스토리
          </CardTitle>
          <CardDescription>
            최근 서버 상태 변화 (최근 100개 기록)
          </CardDescription>
        </CardHeader>
        <CardContent>
          <ScrollArea className="h-60">
            <div className="space-y-2">
              {adminStats.server.map((record, index) => (
                <div key={index} className="flex items-center justify-between p-2 border rounded-lg">
                  <div className="flex items-center gap-4">
                    <span className="text-sm font-mono">
                      {new Date(record.timestamp).toLocaleString('ko-KR')}
                    </span>
                    <div className="flex gap-4 text-sm">
                      <span className="flex items-center gap-1">
                        <Users className="w-3 h-3" />
                        {record.onlineUsers}
                      </span>
                      <span className="flex items-center gap-1">
                        <Clock className="w-3 h-3" />
                        {record.queueSize}
                      </span>
                      <span className="flex items-center gap-1">
                        <MessageSquare className="w-3 h-3" />
                        {record.activeConnections}
                      </span>
                    </div>
                  </div>
                  <Badge 
                    variant={record.serverLoad > 80 ? 'destructive' : record.serverLoad > 50 ? 'default' : 'secondary'}
                  >
                    CPU {record.serverLoad}%
                  </Badge>
                </div>
              ))}
              {adminStats.server.length === 0 && (
                <div className="text-center text-muted-foreground py-8">
                  <BarChart3 className="w-8 h-8 mx-auto mb-2 opacity-50" />
                  <p>서버 통계가 없습니다</p>
                </div>
              )}
            </div>
          </ScrollArea>
        </CardContent>
      </Card>
    </div>
  );
}