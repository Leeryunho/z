import { useState, useEffect, useRef, useCallback } from "react";
import type { WSMessage } from "@shared/schema";

class WebSocketManager {
  private static instance: WebSocketManager;
  private ws: WebSocket | null = null;
  private listeners: Set<(message: WSMessage) => void> = new Set();
  private statusListeners: Set<(connected: boolean, count: number, queue: number) => void> = new Set();
  private isConnected = false;
  private onlineCount = 0;
  private queueSize = 0;
  private reconnectAttempts = 0;
  private maxReconnectAttempts = 5;
  private isConnecting = false;

  static getInstance(): WebSocketManager {
    if (!WebSocketManager.instance) {
      WebSocketManager.instance = new WebSocketManager();
    }
    return WebSocketManager.instance;
  }

  connect() {
    if (this.isConnecting || (this.ws && this.ws.readyState === WebSocket.OPEN)) {
      return;
    }

    this.isConnecting = true;
    
    try {
      const protocol = window.location.protocol === "https:" ? "wss:" : "ws:";
      const wsUrl = `${protocol}//${window.location.host}/ws`;
      
      console.log('WebSocket manager connecting to:', wsUrl);
      this.ws = new WebSocket(wsUrl);

      this.ws.onopen = () => {
        console.log('WebSocket manager connected');
        this.isConnected = true;
        this.isConnecting = false;
        this.reconnectAttempts = 0;
        this.notifyStatusListeners();
      };

      this.ws.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data);
          console.log('WebSocket manager message received:', data);
          
          // Handle status updates
          if (data.type === 'connection_established' || data.type === 'online_count_update') {
            if (data.data.onlineCount !== undefined) {
              this.onlineCount = data.data.onlineCount;
            }
            if (data.data.queueSize !== undefined) {
              this.queueSize = data.data.queueSize;
            }
            this.notifyStatusListeners();
          }
          
          if (data.type === 'queue_joined') {
            if (data.data.onlineCount !== undefined) {
              this.onlineCount = data.data.onlineCount;
            }
            if (data.data.waitingInQueue !== undefined) {
              this.queueSize = data.data.waitingInQueue;
            }
            this.notifyStatusListeners();
          }
          
          // Notify all listeners
          this.listeners.forEach(listener => listener(data));
        } catch (err) {
          console.error('Failed to parse WebSocket message:', err);
        }
      };

      this.ws.onclose = (event) => {
        console.log('WebSocket manager disconnected', event.code, event.reason);
        this.isConnected = false;
        this.isConnecting = false;
        this.notifyStatusListeners();
        
        // Reconnect logic
        if (event.code !== 1000 && event.code !== 1001 && this.reconnectAttempts < this.maxReconnectAttempts) {
          const delay = Math.min(1000 * Math.pow(2, this.reconnectAttempts), 30000);
          this.reconnectAttempts++;
          
          setTimeout(() => {
            if (!this.isConnected) {
              this.connect();
            }
          }, delay);
        }
      };

      this.ws.onerror = (error) => {
        console.error('WebSocket manager error:', error);
        this.isConnecting = false;
      };
    } catch (err) {
      console.error('Failed to establish WebSocket connection:', err);
      this.isConnecting = false;
    }
  }

  disconnect() {
    if (this.ws) {
      this.ws.close(1000, 'Manual disconnect');
      this.ws = null;
    }
    this.isConnected = false;
    this.isConnecting = false;
  }

  sendMessage(message: WSMessage) {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify(message));
    } else {
      console.error('WebSocket is not connected');
    }
  }

  addListener(listener: (message: WSMessage) => void) {
    this.listeners.add(listener);
  }

  removeListener(listener: (message: WSMessage) => void) {
    this.listeners.delete(listener);
  }

  addStatusListener(listener: (connected: boolean, count: number, queue: number) => void) {
    this.statusListeners.add(listener);
    // Immediately notify with current status
    listener(this.isConnected, this.onlineCount, this.queueSize);
  }

  removeStatusListener(listener: (connected: boolean, count: number, queue: number) => void) {
    this.statusListeners.delete(listener);
  }

  private notifyStatusListeners() {
    this.statusListeners.forEach(listener => 
      listener(this.isConnected, this.onlineCount, this.queueSize)
    );
  }

  getStatus() {
    return {
      isConnected: this.isConnected,
      onlineCount: this.onlineCount,
      queueSize: this.queueSize
    };
  }
}

export function useWebSocket(onMessage?: (message: WSMessage) => void) {
  const [isConnected, setIsConnected] = useState(false);
  const [lastMessage, setLastMessage] = useState<WSMessage | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [onlineCount, setOnlineCount] = useState(0);
  const [queueSize, setQueueSize] = useState(0);
  
  const managerRef = useRef<WebSocketManager>();
  const messageListenerRef = useRef<(message: WSMessage) => void>();
  const statusListenerRef = useRef<(connected: boolean, count: number, queue: number) => void>();

  useEffect(() => {
    managerRef.current = WebSocketManager.getInstance();
    
    // Create message listener
    messageListenerRef.current = (message: WSMessage) => {
      setLastMessage(message);
      onMessage?.(message);
    };
    
    // Create status listener
    statusListenerRef.current = (connected: boolean, count: number, queue: number) => {
      setIsConnected(connected);
      setOnlineCount(count);
      setQueueSize(queue);
      if (!connected && error !== 'Connection lost') {
        setError('Connection lost');
      } else if (connected) {
        setError(null);
      }
    };
    
    // Add listeners
    managerRef.current.addListener(messageListenerRef.current);
    managerRef.current.addStatusListener(statusListenerRef.current);
    
    // Connect if not already connected
    managerRef.current.connect();
    
    return () => {
      if (managerRef.current && messageListenerRef.current) {
        managerRef.current.removeListener(messageListenerRef.current);
      }
      if (managerRef.current && statusListenerRef.current) {
        managerRef.current.removeStatusListener(statusListenerRef.current);
      }
    };
  }, [onMessage]);

  const sendMessage = useCallback((message: WSMessage) => {
    managerRef.current?.sendMessage(message);
  }, []);

  return {
    isConnected,
    sendMessage,
    lastMessage,
    error,
    onlineCount,
    queueSize,
  };
}