import React, { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiRequest } from '@/lib/queryClient';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Textarea } from './ui/textarea';
import { Label } from './ui/label';
import { Badge } from './ui/badge';
import { Separator } from './ui/separator';
import { User, Edit3, Save, X, MapPin, Calendar, Heart, Settings, Camera, Upload } from 'lucide-react';
import { SimpleImageUploader } from './SimpleImageUploader';
import { useToast } from '@/hooks/use-toast';

interface UserProfile {
  id: number;
  userId: string;
  displayName?: string;
  bio?: string;
  age?: number;
  location?: string;
  interests?: string[];
  profileImageUrl?: string;
  lastActive: string;
  isBlocked: boolean;
  reputation: number;
}

interface UserProfileProps {
  userId: string;
  editable?: boolean;
}

export function UserProfile({ userId, editable = false }: UserProfileProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [formData, setFormData] = useState<Partial<UserProfile>>({});
  const [interestInput, setInterestInput] = useState('');

  const queryClient = useQueryClient();
  const { toast } = useToast();

  const { data: profile, isLoading, error } = useQuery({
    queryKey: ['/api/users', userId, 'profile'],
  });

  const updateProfileMutation = useMutation({
    mutationFn: async (data: Partial<UserProfile>) => {
      const response = await fetch(`/api/users/${userId}/profile`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(data)
      });
      if (!response.ok) {
        throw new Error('Failed to update profile');
      }
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/users', userId, 'profile'] });
      setIsEditing(false);
      toast({
        title: "프로필 업데이트 완료",
        description: "프로필 정보가 성공적으로 업데이트되었습니다.",
      });
    },
    onError: (error) => {
      toast({
        title: "업데이트 실패",
        description: "프로필 업데이트 중 오류가 발생했습니다.",
        variant: "destructive",
      });
    }
  });

  const handleImageUpload = async (file: File) => {
    try {
      // Get upload URL
      const uploadResponse = await fetch('/api/profile/upload-url', {
        method: 'POST',
      });
      const { uploadURL } = await uploadResponse.json();
      
      // Upload file directly
      const uploadResult = await fetch(uploadURL, {
        method: 'PUT',
        body: file,
        headers: {
          'Content-Type': file.type,
        },
      });
      
      if (!uploadResult.ok) {
        throw new Error('파일 업로드 실패');
      }
      
      // Update profile with new image URL
      const updateResponse = await fetch(`/api/users/${userId}/profile-image`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ profileImageURL: uploadURL })
      });
      
      if (updateResponse.ok) {
        queryClient.invalidateQueries({ queryKey: ['/api/users', userId, 'profile'] });
        toast({
          title: "프로필 사진 업데이트 완료",
          description: "프로필 사진이 성공적으로 업데이트되었습니다.",
        });
      } else {
        throw new Error('프로필 업데이트 실패');
      }
    } catch (error) {
      console.error('프로필 사진 업로드 오류:', error);
      toast({
        title: "업데이트 실패",
        description: "프로필 사진 업로드 중 오류가 발생했습니다.",
        variant: "destructive",
      });
      throw error;
    }
  };

  useEffect(() => {
    if (profile) {
      const userProfile = profile as UserProfile;
      setFormData({
        displayName: userProfile.displayName || '',
        bio: userProfile.bio || '',
        age: userProfile.age || undefined,
        location: userProfile.location || '',
        interests: userProfile.interests || []
      });
    }
  }, [profile]);

  const handleSave = () => {
    updateProfileMutation.mutate(formData);
  };

  const handleCancel = () => {
    setIsEditing(false);
    if (profile) {
      const userProfile = profile as UserProfile;
      setFormData({
        displayName: userProfile.displayName || '',
        bio: userProfile.bio || '',
        age: userProfile.age || undefined,
        location: userProfile.location || '',
        interests: userProfile.interests || []
      });
    }
  };

  const addInterest = () => {
    if (interestInput.trim() && (!formData.interests || formData.interests.length < 5)) {
      setFormData(prev => ({
        ...prev,
        interests: [...(prev.interests || []), interestInput.trim()]
      }));
      setInterestInput('');
    }
  };

  const removeInterest = (index: number) => {
    setFormData(prev => ({
      ...prev,
      interests: prev.interests?.filter((_, i) => i !== index)
    }));
  };

  if (isLoading) {
    return (
      <Card className="w-full max-w-md">
        <CardContent className="flex items-center justify-center py-8">
          <div className="text-center">
            <User className="mx-auto mb-2 w-8 h-8 animate-pulse" />
            <p>프로필을 불러오는 중...</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (error && !profile) {
    return (
      <Card className="w-full max-w-md">
        <CardContent className="flex items-center justify-center py-8">
          <div className="text-center text-muted-foreground">
            <User className="mx-auto mb-2 w-8 h-8" />
            <p>프로필 정보가 없습니다</p>
            {editable && (
              <Button 
                size="sm" 
                onClick={() => setIsEditing(true)}
                className="mt-2"
              >
                프로필 만들기
              </Button>
            )}
          </div>
        </CardContent>
      </Card>
    );
  }

  const userProfile = profile as UserProfile;

  return (
    <Card className="w-full max-w-md bg-gradient-to-br from-pink-50 to-purple-50 border-2 border-pink-200">
      <CardHeader className="text-center">
        <div className="relative mx-auto w-20 h-20 mb-4">
          {userProfile.profileImageUrl ? (
            <img
              src={userProfile.profileImageUrl}
              alt="프로필 사진"
              className="w-full h-full rounded-full object-cover border-4 border-white shadow-lg"
            />
          ) : (
            <div className="w-full h-full bg-gradient-to-br from-pink-400 to-purple-500 rounded-full flex items-center justify-center border-4 border-white shadow-lg">
              <User className="w-10 h-10 text-white" />
            </div>
          )}
          
          {editable && (
            <div className="absolute -bottom-1 -right-1">
              <SimpleImageUploader
                onImageUpload={handleImageUpload}
                currentImage={userProfile.profileImageUrl || undefined}
              />
            </div>
          )}
        </div>
        
        {isEditing ? (
          <div className="space-y-2">
            <Input
              value={formData.displayName || ''}
              onChange={(e) => setFormData(prev => ({ ...prev, displayName: e.target.value }))}
              placeholder="표시 이름을 입력하세요"
              className="text-center"
            />
          </div>
        ) : (
          <div>
            <CardTitle className="text-lg">
              {userProfile?.displayName || `사용자 ${userId}`}
            </CardTitle>
            <CardDescription className="flex items-center justify-center gap-1 mt-1">
              <Heart className="w-4 h-4 text-red-500" />
              <span>평점: {userProfile?.reputation || 100}/100</span>
            </CardDescription>
          </div>
        )}

        {editable && (
          <div className="flex justify-center gap-2 mt-2">
            {isEditing ? (
              <>
                <Button size="sm" onClick={handleSave} disabled={updateProfileMutation.isPending}>
                  <Save className="w-4 h-4 mr-1" />
                  저장
                </Button>
                <Button size="sm" variant="outline" onClick={handleCancel}>
                  <X className="w-4 h-4 mr-1" />
                  취소
                </Button>
              </>
            ) : (
              <Button size="sm" variant="outline" onClick={() => setIsEditing(true)}>
                <Edit3 className="w-4 h-4 mr-1" />
                편집
              </Button>
            )}
          </div>
        )}
      </CardHeader>

      <CardContent className="space-y-4">
        {/* 소개 */}
        <div>
          <Label className="text-sm font-medium">소개</Label>
          {isEditing ? (
            <Textarea
              value={formData.bio || ''}
              onChange={(e) => setFormData(prev => ({ ...prev, bio: e.target.value }))}
              placeholder="자신을 소개해보세요..."
              className="mt-1"
              rows={3}
            />
          ) : (
            <p className="text-sm text-muted-foreground mt-1">
              {userProfile?.bio || '소개가 없습니다'}
            </p>
          )}
        </div>

        <Separator />

        {/* 기본 정보 */}
        <div className="grid grid-cols-2 gap-4">
          <div>
            <Label className="text-sm font-medium flex items-center gap-1">
              <Calendar className="w-4 h-4" />
              나이
            </Label>
            {isEditing ? (
              <Input
                type="number"
                value={formData.age || ''}
                onChange={(e) => setFormData(prev => ({ ...prev, age: parseInt(e.target.value) || undefined }))}
                placeholder="나이"
                className="mt-1"
                min="18"
                max="100"
              />
            ) : (
              <p className="text-sm text-muted-foreground mt-1">
                {userProfile?.age ? `${userProfile.age}세` : '비공개'}
              </p>
            )}
          </div>

          <div>
            <Label className="text-sm font-medium flex items-center gap-1">
              <MapPin className="w-4 h-4" />
              위치
            </Label>
            {isEditing ? (
              <Input
                value={formData.location || ''}
                onChange={(e) => setFormData(prev => ({ ...prev, location: e.target.value }))}
                placeholder="지역"
                className="mt-1"
              />
            ) : (
              <p className="text-sm text-muted-foreground mt-1">
                {userProfile?.location || '비공개'}
              </p>
            )}
          </div>
        </div>

        <Separator />

        {/* 관심사 */}
        <div>
          <Label className="text-sm font-medium">관심사 (최대 5개)</Label>
          {isEditing ? (
            <div className="space-y-2 mt-1">
              <div className="flex gap-2">
                <Input
                  value={interestInput}
                  onChange={(e) => setInterestInput(e.target.value)}
                  placeholder="관심사를 입력하세요"
                  onKeyPress={(e) => e.key === 'Enter' && addInterest()}
                  disabled={(formData.interests?.length || 0) >= 5}
                />
                <Button
                  size="sm"
                  onClick={addInterest}
                  disabled={!interestInput.trim() || (formData.interests?.length || 0) >= 5}
                >
                  추가
                </Button>
              </div>
              <div className="flex flex-wrap gap-2">
                {formData.interests?.map((interest, index) => (
                  <Badge
                    key={index}
                    variant="secondary"
                    className="cursor-pointer hover:bg-destructive hover:text-destructive-foreground"
                    onClick={() => removeInterest(index)}
                  >
                    {interest} <X className="w-3 h-3 ml-1" />
                  </Badge>
                ))}
              </div>
            </div>
          ) : (
            <div className="flex flex-wrap gap-2 mt-1">
              {userProfile?.interests && userProfile.interests.length > 0 ? (
                userProfile.interests.map((interest, index) => (
                  <Badge key={index} variant="outline">
                    {interest}
                  </Badge>
                ))
              ) : (
                <p className="text-sm text-muted-foreground">관심사가 없습니다</p>
              )}
            </div>
          )}
        </div>

        <Separator />

        {/* 활동 정보 */}
        <div className="text-xs text-muted-foreground text-center">
          마지막 활동: {userProfile?.lastActive 
            ? new Date(userProfile.lastActive).toLocaleString('ko-KR') 
            : '알 수 없음'
          }
        </div>
      </CardContent>
    </Card>
  );
}