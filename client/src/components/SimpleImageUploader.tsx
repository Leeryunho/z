import { useState, useRef } from 'react';
import { Button } from '@/components/ui/button';
import { Camera, Upload, Loader2 } from 'lucide-react';

interface SimpleImageUploaderProps {
  onImageUpload: (file: File) => Promise<void>;
  currentImage?: string;
  disabled?: boolean;
}

export function SimpleImageUploader({
  onImageUpload,
  currentImage,
  disabled = false
}: SimpleImageUploaderProps) {
  const [isUploading, setIsUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileSelect = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    // Check file type
    if (!file.type.startsWith('image/')) {
      alert('이미지 파일만 업로드할 수 있습니다.');
      return;
    }

    // Check file size (10MB max)
    if (file.size > 10 * 1024 * 1024) {
      alert('파일 크기는 10MB 이하로 제한됩니다.');
      return;
    }

    setIsUploading(true);
    try {
      await onImageUpload(file);
    } catch (error) {
      console.error('이미지 업로드 오류:', error);
      alert('이미지 업로드 중 오류가 발생했습니다.');
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <div className="relative">
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        onChange={handleFileSelect}
        className="hidden"
        disabled={disabled || isUploading}
      />
      
      <Button
        onClick={() => fileInputRef.current?.click()}
        disabled={disabled || isUploading}
        size="sm"
        className="w-8 h-8 rounded-full bg-pink-500 hover:bg-pink-600 text-white p-0 shadow-lg"
      >
        {isUploading ? (
          <Loader2 className="w-4 h-4 animate-spin" />
        ) : (
          <Camera className="w-4 h-4" />
        )}
      </Button>
    </div>
  );
}