import { useCallback, useRef, useState } from 'react';

export interface VideoFilter {
  id: string;
  name: string;
  enabled: boolean;
  intensity: number; // 0-100
}

export interface VideoFilters {
  beauty: VideoFilter;
  blur: VideoFilter;
  brightness: VideoFilter;
  contrast: VideoFilter;
}

const defaultFilters: VideoFilters = {
  beauty: { id: 'beauty', name: '뷰티', enabled: false, intensity: 50 },
  blur: { id: 'blur', name: '배경 흐림', enabled: false, intensity: 30 },
  brightness: { id: 'brightness', name: '밝기', enabled: false, intensity: 50 },
  contrast: { id: 'contrast', name: '대비', enabled: false, intensity: 50 },
};

export function useVideoFilters() {
  const [filters, setFilters] = useState<VideoFilters>(defaultFilters);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const contextRef = useRef<CanvasRenderingContext2D | null>(null);
  const animationFrameRef = useRef<number>();

  const initializeCanvas = useCallback((video: HTMLVideoElement) => {
    if (!canvasRef.current) {
      canvasRef.current = document.createElement('canvas');
      canvasRef.current.width = video.videoWidth || 640;
      canvasRef.current.height = video.videoHeight || 480;
      contextRef.current = canvasRef.current.getContext('2d');
    }
  }, []);

  const applyFilters = useCallback((
    sourceVideo: HTMLVideoElement,
    targetCanvas: HTMLCanvasElement
  ) => {
    if (!contextRef.current || !canvasRef.current) return;

    const ctx = contextRef.current;
    const canvas = canvasRef.current;
    
    // 비디오 프레임을 캔버스에 그리기
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(sourceVideo, 0, 0, canvas.width, canvas.height);
    
    // 이미지 데이터 가져오기
    const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const data = imageData.data;

    // 뷰티 필터 (피부 부드럽게)
    if (filters.beauty.enabled) {
      applyBeautyFilter(data, canvas.width, canvas.height, filters.beauty.intensity);
    }

    // 밝기 조정
    if (filters.brightness.enabled) {
      applyBrightnessFilter(data, filters.brightness.intensity);
    }

    // 대비 조정
    if (filters.contrast.enabled) {
      applyContrastFilter(data, filters.contrast.intensity);
    }

    // 배경 흐림 (간단한 구현)
    if (filters.blur.enabled) {
      applyBlurFilter(ctx, canvas, filters.blur.intensity);
    }

    // 필터 적용된 이미지를 타겟 캔버스에 그리기
    ctx.putImageData(imageData, 0, 0);
    
    const targetCtx = targetCanvas.getContext('2d');
    if (targetCtx) {
      targetCtx.clearRect(0, 0, targetCanvas.width, targetCanvas.height);
      targetCtx.drawImage(canvas, 0, 0, targetCanvas.width, targetCanvas.height);
    }
  }, [filters]);

  const startProcessing = useCallback((
    sourceVideo: HTMLVideoElement,
    targetCanvas: HTMLCanvasElement
  ) => {
    initializeCanvas(sourceVideo);
    
    const processFrame = () => {
      if (sourceVideo.readyState >= 2) { // HAVE_CURRENT_DATA
        applyFilters(sourceVideo, targetCanvas);
      }
      animationFrameRef.current = requestAnimationFrame(processFrame);
    };
    
    processFrame();
  }, [initializeCanvas, applyFilters]);

  const stopProcessing = useCallback(() => {
    if (animationFrameRef.current) {
      cancelAnimationFrame(animationFrameRef.current);
      animationFrameRef.current = undefined;
    }
  }, []);

  const updateFilter = useCallback((filterId: keyof VideoFilters, updates: Partial<VideoFilter>) => {
    setFilters(prev => ({
      ...prev,
      [filterId]: { ...prev[filterId], ...updates }
    }));
  }, []);

  const toggleFilter = useCallback((filterId: keyof VideoFilters) => {
    setFilters(prev => ({
      ...prev,
      [filterId]: { ...prev[filterId], enabled: !prev[filterId].enabled }
    }));
  }, []);

  const resetFilters = useCallback(() => {
    setFilters(defaultFilters);
  }, []);

  return {
    filters,
    updateFilter,
    toggleFilter,
    resetFilters,
    startProcessing,
    stopProcessing,
    canvasRef,
  };
}

// 뷰티 필터 구현 (피부 부드럽게)
function applyBeautyFilter(data: Uint8ClampedArray, width: number, height: number, intensity: number) {
  const factor = intensity / 100;
  
  for (let i = 0; i < data.length; i += 4) {
    const r = data[i];
    const g = data[i + 1];
    const b = data[i + 2];
    
    // 피부톤 감지 (간단한 휴리스틱)
    if (r > 95 && g > 40 && b > 20 && 
        Math.max(r, g, b) - Math.min(r, g, b) > 15 && 
        Math.abs(r - g) > 15 && r > g && r > b) {
      
      // 피부 부드럽게 (약간의 블러 효과)
      const softness = 0.1 * factor;
      data[i] = Math.min(255, r + (255 - r) * softness);
      data[i + 1] = Math.min(255, g + (255 - g) * softness);
      data[i + 2] = Math.min(255, b + (255 - b) * softness);
    }
  }
}

// 밝기 필터
function applyBrightnessFilter(data: Uint8ClampedArray, intensity: number) {
  const adjustment = (intensity - 50) * 2.55; // -127.5 to +127.5
  
  for (let i = 0; i < data.length; i += 4) {
    data[i] = Math.max(0, Math.min(255, data[i] + adjustment));
    data[i + 1] = Math.max(0, Math.min(255, data[i + 1] + adjustment));
    data[i + 2] = Math.max(0, Math.min(255, data[i + 2] + adjustment));
  }
}

// 대비 필터
function applyContrastFilter(data: Uint8ClampedArray, intensity: number) {
  const factor = (259 * (intensity + 255)) / (255 * (259 - intensity));
  
  for (let i = 0; i < data.length; i += 4) {
    data[i] = Math.max(0, Math.min(255, factor * (data[i] - 128) + 128));
    data[i + 1] = Math.max(0, Math.min(255, factor * (data[i + 1] - 128) + 128));
    data[i + 2] = Math.max(0, Math.min(255, factor * (data[i + 2] - 128) + 128));
  }
}

// 배경 흐림 필터 (간단한 구현)
function applyBlurFilter(ctx: CanvasRenderingContext2D, canvas: HTMLCanvasElement, intensity: number) {
  const blurAmount = intensity / 10;
  ctx.filter = `blur(${blurAmount}px)`;
  const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
  ctx.filter = 'none';
  ctx.putImageData(imageData, 0, 0);
}