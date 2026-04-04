import { useState, useEffect, useRef, useCallback } from 'react';

const RECONNECT_DELAY = 3000;

export default function useDisasterSocket(url = 'ws://localhost:8000/ws/disaster') {
  const [alerts, setAlerts] = useState([]);
  const [isConnected, setIsConnected] = useState(false);
  const wsRef = useRef(null);
  const reconnectTimer = useRef(null);

  const connect = useCallback(() => {
    if (wsRef.current?.readyState === WebSocket.OPEN) return;

    const ws = new WebSocket(url);
    wsRef.current = ws;

    ws.onopen = () => {
      console.log('[WS] Connected to disaster feed');
      setIsConnected(true);
    };

    ws.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);
        // Expect: { severity: 'orange'|'red', coordinates: { lat, lng } }
        if (data.severity && data.coordinates) {
          setAlerts((prev) => [
            ...prev,
            { ...data, id: Date.now(), timestamp: new Date().toISOString() },
          ]);
        }
      } catch (err) {
        console.warn('[WS] Non-JSON message:', event.data);
      }
    };

    ws.onclose = () => {
      console.log('[WS] Disconnected — retrying in', RECONNECT_DELAY, 'ms');
      setIsConnected(false);
      reconnectTimer.current = setTimeout(connect, RECONNECT_DELAY);
    };

    ws.onerror = (err) => {
      console.error('[WS] Error:', err);
      ws.close();
    };
  }, [url]);

  useEffect(() => {
    connect();
    return () => {
      clearTimeout(reconnectTimer.current);
      wsRef.current?.close();
    };
  }, [connect]);

  const clearAlerts = useCallback(() => setAlerts([]), []);

  return { alerts, isConnected, clearAlerts };
}
