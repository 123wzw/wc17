import { useEffect, useRef, useCallback } from 'react';
import { useOrderBookStore } from '../store/useOrderBookStore';
import type { 
  OrderBookData, 
  RatioHistoryItem, 
  StatusData, 
  WebSocketMessage,
  SnapshotData,
  LargeOrderAlert,
  WebSocketMessageBatch,
} from '../../shared/types';

const RECONNECT_DELAY = 3000;
const MAX_RECONNECT_ATTEMPTS = 10;
const HEARTBEAT_INTERVAL = 10000;

export function useWebSocket() {
  const wsRef = useRef<WebSocket | null>(null);
  const reconnectAttemptsRef = useRef(0);
  const shouldReconnectRef = useRef(true);
  const heartbeatTimerRef = useRef<number | null>(null);
  
  const { setOrderBook, setRatioHistory, setStatus, setConnected, addAlert, alertEnabled, watchSymbols } = useOrderBookStore();

  const processMessage = useCallback((message: WebSocketMessage) => {
    switch (message.type) {
      case 'snapshot': {
        const data = message.data as SnapshotData;
        setOrderBook(data.orderBook);
        setRatioHistory(data.ratioHistory);
        break;
      }
      case 'orderbook':
        setOrderBook(message.data as OrderBookData);
        break;
      case 'ratio_history':
        setRatioHistory(message.data as RatioHistoryItem[]);
        break;
      case 'status':
        setStatus(message.data as StatusData);
        break;
      case 'large_order_alert': {
        const alert = message.data as LargeOrderAlert;
        if (alertEnabled && watchSymbols.includes(alert.symbol)) {
          addAlert(alert);
        }
        break;
      }
      case 'pong':
        break;
    }
  }, [setOrderBook, setRatioHistory, setStatus, addAlert, alertEnabled, watchSymbols]);

  const handleMessage = useCallback((event: MessageEvent) => {
    try {
      const data = event.data;
      
      if (typeof data !== 'string') {
        console.warn('Received non-string WebSocket data, skipping');
        return;
      }

      if (data.startsWith('[')) {
        const batch: WebSocketMessageBatch = JSON.parse(data);
        if (Array.isArray(batch)) {
          batch.forEach(msg => processMessage(msg));
        }
      } else {
        const message: WebSocketMessage = JSON.parse(data);
        processMessage(message);
      }
    } catch (error) {
      console.error('Error parsing WebSocket message:', error, 'Raw data:', event.data?.slice?.(0, 200));
    }
  }, [processMessage]);

  const startHeartbeat = useCallback(() => {
    if (heartbeatTimerRef.current) {
      clearInterval(heartbeatTimerRef.current);
    }
    
    heartbeatTimerRef.current = window.setInterval(() => {
      if (wsRef.current?.readyState === WebSocket.OPEN) {
        try {
          wsRef.current.send(JSON.stringify({ type: 'ping' }));
        } catch (e) {
          console.warn('Failed to send heartbeat ping');
        }
      }
    }, HEARTBEAT_INTERVAL);
  }, []);

  const stopHeartbeat = useCallback(() => {
    if (heartbeatTimerRef.current) {
      clearInterval(heartbeatTimerRef.current);
      heartbeatTimerRef.current = null;
    }
  }, []);

  const connect = useCallback(() => {
    if (wsRef.current?.readyState === WebSocket.OPEN || 
        wsRef.current?.readyState === WebSocket.CONNECTING) {
      return;
    }

    try {
      const isDev = import.meta.env.DEV;
      const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const host = isDev ? 'localhost:3001' : window.location.host;
      const wsUrl = `${protocol}//${host}/ws`;
      
      console.log('Connecting to WebSocket:', wsUrl);
      const ws = new WebSocket(wsUrl);
      wsRef.current = ws;

      ws.onopen = () => {
        console.log('WebSocket connected');
        reconnectAttemptsRef.current = 0;
        setConnected(true);
        startHeartbeat();
      };

      ws.onmessage = handleMessage;

      ws.onerror = (event) => {
        console.error('WebSocket error:', event);
      };

      ws.onclose = (event) => {
        console.log(`WebSocket disconnected. Code: ${event.code}, Reason: ${event.reason || 'unknown'}, Clean: ${event.wasClean}`);
        setConnected(false);
        stopHeartbeat();
        
        if (shouldReconnectRef.current && reconnectAttemptsRef.current < MAX_RECONNECT_ATTEMPTS) {
          reconnectAttemptsRef.current++;
          const delay = RECONNECT_DELAY * Math.min(reconnectAttemptsRef.current, 5);
          console.log(`Reconnecting attempt ${reconnectAttemptsRef.current}/${MAX_RECONNECT_ATTEMPTS} in ${delay}ms...`);
          setTimeout(connect, delay);
        }
      };
    } catch (error) {
      console.error('Error creating WebSocket:', error);
    }
  }, [handleMessage, setConnected, startHeartbeat, stopHeartbeat]);

  const disconnect = useCallback(() => {
    shouldReconnectRef.current = false;
    stopHeartbeat();
    if (wsRef.current) {
      wsRef.current.close(1000, 'Client disconnecting');
      wsRef.current = null;
    }
  }, [stopHeartbeat]);

  useEffect(() => {
    shouldReconnectRef.current = true;
    connect();
    
    return () => {
      disconnect();
    };
  }, [connect, disconnect]);

  return { connect, disconnect };
}
