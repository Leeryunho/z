import React from 'react';
import { Button } from './button';
import { Card, CardContent, CardHeader, CardTitle } from './card';
import { Slider } from './slider';
import { Switch } from './switch';
import { Label } from './label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from './tabs';
import { 
  Sparkles, 
  Sun, 
  Contrast, 
  Camera,
  RotateCcw,
  Paintbrush2
} from 'lucide-react';
import { VideoFilters, VideoFilter } from '@/hooks/use-video-filters';

interface VideoFilterControlsProps {
  filters: VideoFilters;
  onUpdateFilter: (filterId: keyof VideoFilters, updates: Partial<VideoFilter>) => void;
  onToggleFilter: (filterId: keyof VideoFilters) => void;
  onResetFilters: () => void;
  isVisible: boolean;
  onClose: () => void;
}

export function VideoFilterControls({
  filters,
  onUpdateFilter,
  onToggleFilter,
  onResetFilters,
  isVisible,
  onClose
}: VideoFilterControlsProps) {
  if (!isVisible) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <Card className="w-full max-w-md bg-white">
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-4">
          <CardTitle className="flex items-center gap-2">
            <Camera className="w-5 h-5" />
            얼굴 보정
          </CardTitle>
          <div className="flex gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={onResetFilters}
              className="flex items-center gap-1"
            >
              <RotateCcw className="w-4 h-4" />
              초기화
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={onClose}
            >
              완료
            </Button>
          </div>
        </CardHeader>
        
        <CardContent className="space-y-6">
          <Tabs defaultValue="beauty" className="w-full">
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="beauty">뷰티</TabsTrigger>
              <TabsTrigger value="lighting">조명</TabsTrigger>
            </TabsList>
            
            <TabsContent value="beauty" className="space-y-4 mt-4">
              {/* 뷰티 필터 */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <Label className="flex items-center gap-2">
                    <Sparkles className="w-4 h-4" />
                    피부 보정
                  </Label>
                  <Switch
                    checked={filters.beauty.enabled}
                    onCheckedChange={() => onToggleFilter('beauty')}
                  />
                </div>
                {filters.beauty.enabled && (
                  <div className="space-y-2">
                    <div className="flex justify-between text-sm text-muted-foreground">
                      <span>약함</span>
                      <span>강함</span>
                    </div>
                    <Slider
                      value={[filters.beauty.intensity]}
                      onValueChange={([value]) => onUpdateFilter('beauty', { intensity: value })}
                      max={100}
                      min={0}
                      step={5}
                      className="w-full"
                    />
                    <div className="text-center text-sm text-muted-foreground">
                      {filters.beauty.intensity}%
                    </div>
                  </div>
                )}
              </div>

              {/* 배경 흐림 */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <Label className="flex items-center gap-2">
                    <Paintbrush2 className="w-4 h-4" />
                    배경 흐림
                  </Label>
                  <Switch
                    checked={filters.blur.enabled}
                    onCheckedChange={() => onToggleFilter('blur')}
                  />
                </div>
                {filters.blur.enabled && (
                  <div className="space-y-2">
                    <div className="flex justify-between text-sm text-muted-foreground">
                      <span>약함</span>
                      <span>강함</span>
                    </div>
                    <Slider
                      value={[filters.blur.intensity]}
                      onValueChange={([value]) => onUpdateFilter('blur', { intensity: value })}
                      max={100}
                      min={10}
                      step={5}
                      className="w-full"
                    />
                    <div className="text-center text-sm text-muted-foreground">
                      {filters.blur.intensity}%
                    </div>
                  </div>
                )}
              </div>
            </TabsContent>
            
            <TabsContent value="lighting" className="space-y-4 mt-4">
              {/* 밝기 조정 */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <Label className="flex items-center gap-2">
                    <Sun className="w-4 h-4" />
                    밝기 조정
                  </Label>
                  <Switch
                    checked={filters.brightness.enabled}
                    onCheckedChange={() => onToggleFilter('brightness')}
                  />
                </div>
                {filters.brightness.enabled && (
                  <div className="space-y-2">
                    <div className="flex justify-between text-sm text-muted-foreground">
                      <span>어둡게</span>
                      <span>밝게</span>
                    </div>
                    <Slider
                      value={[filters.brightness.intensity]}
                      onValueChange={([value]) => onUpdateFilter('brightness', { intensity: value })}
                      max={100}
                      min={0}
                      step={5}
                      className="w-full"
                    />
                    <div className="text-center text-sm text-muted-foreground">
                      {filters.brightness.intensity}%
                    </div>
                  </div>
                )}
              </div>

              {/* 대비 조정 */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <Label className="flex items-center gap-2">
                    <Contrast className="w-4 h-4" />
                    대비 조정
                  </Label>
                  <Switch
                    checked={filters.contrast.enabled}
                    onCheckedChange={() => onToggleFilter('contrast')}
                  />
                </div>
                {filters.contrast.enabled && (
                  <div className="space-y-2">
                    <div className="flex justify-between text-sm text-muted-foreground">
                      <span>낮음</span>
                      <span>높음</span>
                    </div>
                    <Slider
                      value={[filters.contrast.intensity]}
                      onValueChange={([value]) => onUpdateFilter('contrast', { intensity: value })}
                      max={100}
                      min={0}
                      step={5}
                      className="w-full"
                    />
                    <div className="text-center text-sm text-muted-foreground">
                      {filters.contrast.intensity}%
                    </div>
                  </div>
                )}
              </div>
            </TabsContent>
          </Tabs>

          {/* 실시간 미리보기 */}
          <div className="text-center text-sm text-muted-foreground">
            <p>변경사항이 실시간으로 적용됩니다</p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}