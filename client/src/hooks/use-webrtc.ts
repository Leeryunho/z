import { useRef, useCallback, useState, useEffect } from 'react';

export interface UseWebRTCReturn {
  localStream: MediaStream | null;
  remoteStream: MediaStream | null;
  isLocalVideoEnabled: boolean;
  isLocalAudioEnabled: boolean;
  isScreenSharing: boolean;
  createOffer: () => Promise<RTCSessionDescriptionInit | null>;
  createAnswer: (offer: RTCSessionDescriptionInit) => Promise<RTCSessionDescriptionInit | null>;
  setRemoteDescription: (description: RTCSessionDescriptionInit) => Promise<void>;
  addIceCandidate: (candidate: RTCIceCandidateInit) => Promise<void>;
  toggleVideo: () => void;
  toggleAudio: () => void;
  toggleScreenShare: () => Promise<void>;
  disconnect: () => void;
  initializePeerConnection: () => void;
  onIceCandidate?: (candidate: RTCIceCandidate) => void;
  onRemoteStream?: (stream: MediaStream) => void;
  onConnectionStateChange?: (state: string) => void;
}

export function useWebRTC(): UseWebRTCReturn {
  const [localStream, setLocalStream] = useState<MediaStream | null>(null);
  const [remoteStream, setRemoteStream] = useState<MediaStream | null>(null);
  const [isLocalVideoEnabled, setIsLocalVideoEnabled] = useState(true);
  const [isLocalAudioEnabled, setIsLocalAudioEnabled] = useState(true);
  const [isScreenSharing, setIsScreenSharing] = useState(false);
  
  const peerConnection = useRef<RTCPeerConnection | null>(null);
  const onIceCandidateRef = useRef<((candidate: RTCIceCandidate) => void) | undefined>();
  const onRemoteStreamRef = useRef<((stream: MediaStream) => void) | undefined>();
  const onConnectionStateChangeRef = useRef<((state: string) => void) | undefined>();
  
  // 타이머 및 이벤트 정리를 위한 ref들
  const timeoutRefs = useRef<NodeJS.Timeout[]>([]);
  const trackListenersRef = useRef<Map<MediaStreamTrack, {
    onended: () => void;
    onmute: () => void; 
    onunmute: () => void;
  }>>(new Map());

  const initializePeerConnection = useCallback(() => {
    // 기존 연결이 있으면 완전히 정리 후 새로 만들기
    if (peerConnection.current) {
      console.log('기존 피어 연결 정리 후 새로 생성');
      peerConnection.current.close();
      peerConnection.current = null;
    }
    
    console.log('새로운 피어 연결 생성');
    peerConnection.current = new RTCPeerConnection({
      iceServers: [
        { urls: 'stun:stun.l.google.com:19302' },
        { urls: 'stun:stun1.l.google.com:19302' },
        { urls: 'stun:stun2.l.google.com:19302' },
        { urls: 'stun:stun3.l.google.com:19302' },
        { urls: 'stun:stun4.l.google.com:19302' },
      ],
      iceCandidatePoolSize: 30, // 최대 ICE 후보 수집
      iceTransportPolicy: 'all',
      bundlePolicy: 'max-bundle', // 최대 번들링
      rtcpMuxPolicy: 'require',
    });
    
    // 새로운 피어 연결 생성 즉시 로컬 스트림 트랙 추가
    if (localStream) {
      console.log('새 피어 연결에 로컬 스트림 트랙 즉시 추가');
      localStream.getTracks().forEach(track => {
        console.log('피어 연결에 트랙 추가:', track.kind, track.label);
        peerConnection.current!.addTrack(track, localStream);
      });
    }

    peerConnection.current.onicecandidate = (event) => {
      if (event.candidate && onIceCandidateRef.current) {
        console.log('ICE candidate generated:', event.candidate);
        onIceCandidateRef.current(event.candidate);
      }
    };

    peerConnection.current.ontrack = (event) => {
      console.log('Remote track received - immediate setup:', event);
      const [stream] = event.streams;
      setRemoteStream(stream);
      if (onRemoteStreamRef.current) {
        onRemoteStreamRef.current(stream);
      }
      console.log('Remote stream set immediately');
    };

    peerConnection.current.onconnectionstatechange = () => {
      const state = peerConnection.current?.connectionState;
      console.log('Peer connection state:', state);
      if (onConnectionStateChangeRef.current) {
        onConnectionStateChangeRef.current(state || 'unknown');
      }
      if (state === 'connected' && onRemoteStreamRef.current) {
        console.log('Peer connection established - triggering stream callback');
      }
    };

    peerConnection.current.oniceconnectionstatechange = () => {
      const state = peerConnection.current?.iceConnectionState;
      console.log('ICE connection state:', state);
      if (state === 'connected' || state === 'completed') {
        console.log('ICE connection established');
      }
    };

    peerConnection.current.onicegatheringstatechange = () => {
      const state = peerConnection.current?.iceGatheringState;
      console.log('ICE gathering state:', state);
      if (state === 'complete') {
        console.log('ICE gathering completed');
      }
    };
  }, [localStream]);

  const getUserMedia = useCallback(async () => {
    try {
      // Check if we're in a secure context
      if (!window.isSecureContext) {
        console.warn('Not in secure context, media access may be limited');
      }

      // Check if media devices are available
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        throw new Error('미디어 장치가 지원되지 않습니다');
      }

      // Enumerate devices first to check availability
      let videoDevices = [];
      let audioDevices = [];
      try {
        const devices = await navigator.mediaDevices.enumerateDevices();
        videoDevices = devices.filter(device => device.kind === 'videoinput');
        audioDevices = devices.filter(device => device.kind === 'audioinput');
        
        console.log('Available video devices:', videoDevices.length);
        console.log('Available audio devices:', audioDevices.length);
      } catch (enumError) {
        console.warn('Device enumeration failed, proceeding with getUserMedia:', enumError);
      }

      // Start with simplest constraints and fallback if needed
      let constraints: MediaStreamConstraints = {
        video: true,
        audio: true
      };

      console.log('Requesting media with constraints:', constraints);
      let stream: MediaStream;
      
      try {
        stream = await navigator.mediaDevices.getUserMedia(constraints);
      } catch (error) {
        console.warn('First attempt failed, trying with basic constraints:', error);
        // Fallback to most basic constraints
        try {
          stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
        } catch (fallbackError) {
          console.warn('Video + Audio failed, trying video only:', fallbackError);
          try {
            stream = await navigator.mediaDevices.getUserMedia({ video: true });
          } catch (videoOnlyError) {
            console.warn('Video only failed, trying audio only:', videoOnlyError);
            stream = await navigator.mediaDevices.getUserMedia({ audio: true });
          }
        }
      }

      console.log('Enhanced media stream obtained:', stream);
      console.log('Video tracks:', stream.getVideoTracks().map(track => ({
        label: track.label,
        enabled: track.enabled,
        readyState: track.readyState
      })));
      console.log('Audio tracks:', stream.getAudioTracks().map(track => ({
        label: track.label,
        enabled: track.enabled,
        readyState: track.readyState
      })));

      const videoTrack = stream.getVideoTracks()[0];
      if (videoTrack) {
        setIsLocalVideoEnabled(videoTrack.enabled);
        console.log('Video track enabled:', videoTrack.enabled);
      }

      const audioTrack = stream.getAudioTracks()[0];
      if (audioTrack) {
        setIsLocalAudioEnabled(audioTrack.enabled);
        console.log('Audio track enabled:', audioTrack.enabled);
      }

      setLocalStream(stream);
      return stream;
    } catch (error) {
      console.error('Error accessing media devices:', error);
      
      // Simple fallback with clear error
      const errorMessage = '카메라나 마이크 권한이 필요합니다. 브라우저에서 권한을 허용해주세요.';
      throw new Error(errorMessage);
    }
  }, []);

  const createOffer = useCallback(async (): Promise<RTCSessionDescriptionInit | null> => {
    if (!peerConnection.current || !localStream) return null;
    
    try {
      console.log('Creating WebRTC offer...');
      
      // Add local stream tracks to peer connection immediately
      localStream.getTracks().forEach(track => {
        if (!peerConnection.current!.getSenders().find(sender => sender.track === track)) {
          console.log('Adding track to peer connection:', track.kind);
          peerConnection.current!.addTrack(track, localStream);
        }
      });

      // Create offer with aggressive settings for speed
      const offer = await peerConnection.current.createOffer({
        offerToReceiveAudio: true,
        offerToReceiveVideo: true,
        iceRestart: false, // 빠른 연결을 위해 ICE restart 비활성화
      });
      
      await peerConnection.current.setLocalDescription(offer);
      console.log('Offer created successfully');
      return offer;
    } catch (error) {
      console.error('Error creating offer:', error);
      return null;
    }
  }, [localStream]);

  const createAnswer = useCallback(async (offer: RTCSessionDescriptionInit): Promise<RTCSessionDescriptionInit | null> => {
    if (!peerConnection.current || !localStream) return null;
    
    try {
      console.log('Creating WebRTC answer...');
      
      // Add local stream tracks immediately
      localStream.getTracks().forEach(track => {
        if (!peerConnection.current!.getSenders().find(sender => sender.track === track)) {
          console.log('Adding track to peer connection:', track.kind);
          peerConnection.current!.addTrack(track, localStream);
        }
      });

      // Set remote description and create answer immediately
      await peerConnection.current.setRemoteDescription(offer);
      const answer = await peerConnection.current.createAnswer({
        offerToReceiveAudio: true,
        offerToReceiveVideo: true,
      });
      
      await peerConnection.current.setLocalDescription(answer);
      console.log('Answer created successfully');
      return answer;
    } catch (error) {
      console.error('Error creating answer:', error);
      return null;
    }
  }, [localStream]);

  const setRemoteDescription = useCallback(async (description: RTCSessionDescriptionInit) => {
    if (!peerConnection.current) return;
    
    try {
      await peerConnection.current.setRemoteDescription(description);
    } catch (error) {
      console.error('Error setting remote description:', error);
    }
  }, []);

  const addIceCandidate = useCallback(async (candidate: RTCIceCandidateInit) => {
    if (!peerConnection.current) return;
    
    try {
      await peerConnection.current.addIceCandidate(candidate);
    } catch (error) {
      console.error('Error adding ice candidate:', error);
    }
  }, []);

  const toggleVideo = useCallback(() => {
    if (localStream) {
      const videoTrack = localStream.getVideoTracks()[0];
      if (videoTrack) {
        videoTrack.enabled = !videoTrack.enabled;
        setIsLocalVideoEnabled(videoTrack.enabled);
        console.log('Video track toggled:', videoTrack.enabled);
        
        // Force refresh of video elements
        const videoElements = document.querySelectorAll('video');
        videoElements.forEach(video => {
          if (video.srcObject === localStream) {
            video.load();
            video.play().catch(e => console.log('Video reload failed:', e));
          }
        });
      }
    }
  }, [localStream]);

  const toggleAudio = useCallback(() => {
    if (localStream) {
      const audioTrack = localStream.getAudioTracks()[0];
      if (audioTrack) {
        audioTrack.enabled = !audioTrack.enabled;
        setIsLocalAudioEnabled(audioTrack.enabled);
      }
    }
  }, [localStream]);

  const toggleScreenShare = useCallback(async () => {
    if (!peerConnection.current) return;

    try {
      if (!isScreenSharing) {
        // Start screen sharing
        const screenStream = await navigator.mediaDevices.getDisplayMedia({
          video: true,
          audio: true,
        });
        
        // Replace video track
        const videoTrack = screenStream.getVideoTracks()[0];
        const sender = peerConnection.current.getSenders().find(s => 
          s.track && s.track.kind === 'video'
        );
        
        if (sender) {
          await sender.replaceTrack(videoTrack);
        }
        
        setIsScreenSharing(true);
        
        // Handle screen share end
        videoTrack.onended = async () => {
          setIsScreenSharing(false);
          // Restore camera
          if (localStream) {
            const cameraTrack = localStream.getVideoTracks()[0];
            if (sender && cameraTrack) {
              await sender.replaceTrack(cameraTrack);
            }
          }
        };
      } else {
        // Stop screen sharing and restore camera
        if (localStream) {
          const cameraTrack = localStream.getVideoTracks()[0];
          const sender = peerConnection.current.getSenders().find(s => 
            s.track && s.track.kind === 'video'
          );
          
          if (sender && cameraTrack) {
            await sender.replaceTrack(cameraTrack);
          }
        }
        setIsScreenSharing(false);
      }
    } catch (error) {
      console.error('Error toggling screen share:', error);
    }
  }, [isScreenSharing, localStream]);

  const disconnect = useCallback(() => {
    console.log('WebRTC 피어 연결 정리 시작 (로컬 스트림 유지)');
    
    // 피어 연결만 정리 (로컬 스트림은 유지)
    if (peerConnection.current) {
      console.log('피어 연결 상태:', peerConnection.current.connectionState);
      
      // 피어 연결 닫기 (발신 트랙은 제거하지 않음 - 로컬 스트림 유지를 위해)
      peerConnection.current.close();
      peerConnection.current = null;
      console.log('피어 연결 정리 완료 (로컬 스트림 유지됨)');
    }
    
    // 원격 스트림만 정리 (로컬 스트림은 그대로 유지)
    if (remoteStream) {
      remoteStream.getTracks().forEach(track => {
        track.stop();
        console.log('원격 트랙 정지:', track.kind);
      });
    }
    setRemoteStream(null);
    setIsScreenSharing(false);
    
    console.log('원격 연결 정리 완료, 로컬 스트림은 유지됨');
  }, [remoteStream]);

  // Initialize enhanced media stream and peer connection
  useEffect(() => {
    const initializeMedia = async () => {
      try {
        // Enhanced media constraints for better compatibility
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { 
            width: { min: 320, ideal: 640, max: 1280 },
            height: { min: 240, ideal: 480, max: 720 },
            facingMode: 'user',
            frameRate: { ideal: 30, max: 60 }
          },
          audio: {
            echoCancellation: true,
            noiseSuppression: true,
            autoGainControl: true
          },
        });
        setLocalStream(stream);
        console.log('Enhanced media stream obtained:', stream);
        console.log('Video tracks:', stream.getVideoTracks().map(t => ({ label: t.label, enabled: t.enabled, readyState: t.readyState })));
        console.log('Audio tracks:', stream.getAudioTracks().map(t => ({ label: t.label, enabled: t.enabled, readyState: t.readyState })));
        
        // Ensure video track is enabled and monitor for issues
        stream.getVideoTracks().forEach(track => {
          track.enabled = true;
          console.log('Video track enabled:', track.enabled);
          
          // 트랙 상태 모니터링 (메모리 누수 방지)
          const handlers = {
            onended: () => {
              console.log('비디오 트랙이 종료됨! 재시도 중...');
              // 무한 재귀 방지를 위한 조건부 재시도
              if (track.readyState === 'ended') {
                const timeoutId = setTimeout(() => {
                  if (!localStream || localStream.getVideoTracks().length === 0) {
                    console.log('스트림 재초기화 시작');
                    initializeMedia();
                  }
                }, 1000);
                timeoutRefs.current.push(timeoutId);
              }
            },
            onmute: () => {
              console.log('비디오 트랙이 음소거됨');
            },
            onunmute: () => {
              console.log('비디오 트랙 음소거 해제됨');
            }
          };
          
          // 이벤트 리스너 등록 및 추적
          track.onended = handlers.onended;
          track.onmute = handlers.onmute;
          track.onunmute = handlers.onunmute;
          trackListenersRef.current.set(track, handlers);
        });
      } catch (error) {
        console.error('Error accessing media devices:', error);
        // Fallback to basic constraints
        try {
          const fallbackStream = await navigator.mediaDevices.getUserMedia({
            video: true,
            audio: true,
          });
          setLocalStream(fallbackStream);
          console.log('Fallback media stream obtained:', fallbackStream);
          
          // Ensure fallback video track is enabled and monitor
          fallbackStream.getVideoTracks().forEach(track => {
            track.enabled = true;
            console.log('Fallback video track enabled:', track.enabled);
            
            const fallbackHandler = () => {
              console.log('Fallback 비디오 트랙이 종료됨! 재시도 중...');
              if (track.readyState === 'ended') {
                const timeoutId = setTimeout(() => {
                  if (!localStream || localStream.getVideoTracks().length === 0) {
                    initializeMedia();
                  }
                }, 1000);
                timeoutRefs.current.push(timeoutId);
              }
            };
            track.onended = fallbackHandler;
            trackListenersRef.current.set(track, {
              onended: fallbackHandler,
              onmute: () => {},
              onunmute: () => {}
            });
          });
        } catch (fallbackError) {
          console.error('Fallback media access also failed:', fallbackError);
        }
      }
    };

    initializeMedia();
    initializePeerConnection();
    
    return () => {
      console.log('🧹 [WEBRTC] useEffect cleanup 실행됨 - 완전 정리');
      
      // 모든 타이머 정리
      timeoutRefs.current.forEach(timeoutId => {
        clearTimeout(timeoutId);
      });
      timeoutRefs.current = [];
      
      // 모든 트랙 이벤트 리스너 정리
      trackListenersRef.current.forEach((handlers, track) => {
        track.onended = null;
        track.onmute = null; 
        track.onunmute = null;
      });
      trackListenersRef.current.clear();
      
      // 피어 연결 정리
      if (peerConnection.current) {
        peerConnection.current.close();
        console.log('🧹 [WEBRTC] 피어 연결 정리 완료');
      }
      
      console.log('🧹 [WEBRTC] 모든 리소스 정리 완료');
    };
  }, []); // 의존성 배열을 빈 배열로 변경하여 한 번만 실행

  return {
    localStream,
    remoteStream,
    isLocalVideoEnabled,
    isLocalAudioEnabled,
    isScreenSharing,
    createOffer,
    createAnswer,
    setRemoteDescription,
    addIceCandidate,
    toggleVideo,
    toggleAudio,
    toggleScreenShare,
    disconnect,
    initializePeerConnection, // 재매칭을 위한 피어 연결 재초기화 함수 노출
    get onIceCandidate() { return onIceCandidateRef.current; },
    set onIceCandidate(callback) { onIceCandidateRef.current = callback; },
    get onRemoteStream() { return onRemoteStreamRef.current; },
    set onRemoteStream(callback) { onRemoteStreamRef.current = callback; },
    get onConnectionStateChange() { return onConnectionStateChangeRef.current; },
    set onConnectionStateChange(callback) { onConnectionStateChangeRef.current = callback; },
  };
}
