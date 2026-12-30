'use client';

/**
 * Lớp giao tiếp thời gian thực theo phong cách Pusher / Ably.
 * Sử dụng kết hợp:
 * 1. Server-Sent Events (/api/realtime) để đồng bộ giữa ĐIỆN THOẠI và PC khác thiết bị.
 * 2. BroadcastChannel để đồng bộ tức thì (0ms) giữa 2 tab trên cùng trình duyệt khi test nhanh.
 */

export type KeyPressPayload = {
  key: string;
  code: string;
  keyCode: number;
  label?: string;
  shiftKey?: boolean;
  ctrlKey?: boolean;
  altKey?: boolean;
  metaKey?: boolean;
  source?: 'standard' | 'numpad';
};

export type MouseMovePayload = {
  deltaX: number;
  deltaY: number;
};

export type MouseClickPayload = {
  button: 'left' | 'right';
  x?: number;
  y?: number;
};

export type PresencePayload = {
  desktopCount: number;
  mobileCount: number;
};

export type SocketEventMap = {
  'key:press': KeyPressPayload;
  'mouse:move': MouseMovePayload;
  'mouse:click': MouseClickPayload;
  'presence:update': PresencePayload;
  'pair:hello': { deviceName: string };
  'pair:disconnect': { reason?: string };
};

export type SocketEventName = keyof SocketEventMap;

type Listener<T> = (payload: T) => void;

export interface RealtimeChannel {
  room: string;
  clientId: string;
  bind: <K extends SocketEventName>(event: K, handler: Listener<SocketEventMap[K]>) => () => void;
  trigger: <K extends SocketEventName>(event: K, payload: SocketEventMap[K]) => Promise<void>;
  unsubscribe: () => void;
}

export function createClientId(prefix: 'pc' | 'mob'): string {
  const rand = Math.random().toString(36).slice(2, 9);
  return `${prefix}_${rand}_${Date.now().toString(36)}`;
}

export function subscribeRoom(room: string, role: 'desktop' | 'mobile'): RealtimeChannel {
  const clientId = createClientId(role === 'desktop' ? 'pc' : 'mob');
  const listeners = new Map<string, Set<Listener<unknown>>>();
  let isClosed = false;

  const emitLocal = (event: string, payload: unknown) => {
    const set = listeners.get(event);
    if (!set) return;
    set.forEach((fn) => fn(payload));
  };

  // Kênh SSE thực tế kết nối tới Next.js API Route
  const es = new EventSource(
    `/api/realtime?room=${encodeURIComponent(room)}&role=${role}&clientId=${encodeURIComponent(clientId)}`
  );

  es.onmessage = (e) => {
    if (isClosed) return;
    try {
      const msg = JSON.parse(e.data) as {
        event: string;
        payload: unknown;
        senderId?: string;
      };
      if (msg.senderId === clientId) return;
      emitLocal(msg.event, msg.payload);
    } catch {
      // ignore malformed packet
    }
  };

  // Kênh BroadcastChannel bổ trợ cho chế độ mở 2 tab cùng máy (độ trễ gần như 0)
  const bc =
    typeof window !== 'undefined' && 'BroadcastChannel' in window
      ? new BroadcastChannel(`deskpad-room-${room}`)
      : null;

  if (bc) {
    bc.onmessage = (e) => {
      if (isClosed) return;
      const msg = e.data as { event?: string; payload?: unknown; senderId?: string };
      if (!msg?.event || msg.senderId === clientId) return;
      emitLocal(msg.event, msg.payload);
    };
  }

  return {
    room,
    clientId,
    bind<K extends SocketEventName>(event: K, handler: Listener<SocketEventMap[K]>) {
      let set = listeners.get(event);
      if (!set) {
        set = new Set();
        listeners.set(event, set);
      }
      set.add(handler as Listener<unknown>);
      return () => {
        set?.delete(handler as Listener<unknown>);
      };
    },
    async trigger<K extends SocketEventName>(event: K, payload: SocketEventMap[K]) {
      if (isClosed) return;

      // Phát qua BroadcastChannel nội bộ trình duyệt (nếu cùng máy)
      if (bc) {
        try {
          bc.postMessage({ event, payload, senderId: clientId });
        } catch {
          // ignore
        }
      }

      // Gửi lên server relay để thiết bị khác trong phòng nhận được
      try {
        await fetch('/api/realtime', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ room, clientId, event, payload }),
          keepalive: true,
        });
      } catch {
        // Bỏ qua lỗi mạng tạm thời; EventSource sẽ tự động kết nối lại
      }
    },
    unsubscribe() {
      isClosed = true;
      es.close();
      bc?.close();
      listeners.clear();
    },
  };
}

export function generateSixDigitCode(): string {
  // Dùng crypto an toàn trên trình duyệt nếu có
  if (typeof window !== 'undefined' && window.crypto?.getRandomValues) {
    const arr = new Uint32Array(1);
    window.crypto.getRandomValues(arr);
    return String(arr[0] % 1000000).padStart(6, '0');
  }
  return String(Math.floor(100000 + Math.random() * 900000));
}
