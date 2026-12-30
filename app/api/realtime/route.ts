import { NextRequest, NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

type ClientRole = 'desktop' | 'mobile';

interface RoomClient {
  id: string;
  role: ClientRole;
  send: (chunk: string) => void;
}

interface RoomState {
  clients: Map<string, RoomClient>;
  updatedAt: number;
}

const globalForRealtime = globalThis as unknown as {
  __deskpadRooms?: Map<string, RoomState>;
};

const rooms = globalForRealtime.__deskpadRooms ?? new Map<string, RoomState>();
globalForRealtime.__deskpadRooms = rooms;

const ROOM_PATTERN = /^\d{6}$/;

function getOrCreateRoom(room: string): RoomState {
  let state = rooms.get(room);
  if (!state) {
    state = { clients: new Map(), updatedAt: Date.now() };
    rooms.set(room, state);
  }
  state.updatedAt = Date.now();
  return state;
}

function broadcast(room: string, event: string, payload: unknown, senderId?: string) {
  const state = rooms.get(room);
  if (!state) return;

  const message = `event: message\ndata: ${JSON.stringify({
    event,
    payload,
    senderId,
    timestamp: Date.now(),
  })}\n\n`;

  for (const [id, client] of state.clients.entries()) {
    if (senderId && id === senderId) continue;
    try {
      client.send(message);
    } catch {
      state.clients.delete(id);
    }
  }
}

function broadcastPresence(room: string) {
  const state = rooms.get(room);
  if (!state) return;

  const desktopCount = Array.from(state.clients.values()).filter((c) => c.role === 'desktop').length;
  const mobileCount = Array.from(state.clients.values()).filter((c) => c.role === 'mobile').length;

  broadcast(room, 'presence:update', { desktopCount, mobileCount });
}

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const room = searchParams.get('room') ?? '';
  const clientId = searchParams.get('clientId') ?? '';
  const roleParam = searchParams.get('role');
  const role: ClientRole = roleParam === 'mobile' ? 'mobile' : 'desktop';

  if (!ROOM_PATTERN.test(room) || !clientId || clientId.length > 64) {
    return NextResponse.json({ error: 'Invalid room code or clientId.' }, { status: 400 });
  }

  const encoder = new TextEncoder();
  let heartbeat: ReturnType<typeof setInterval> | undefined;

  const stream = new ReadableStream({
    start(controller) {
      const state = getOrCreateRoom(room);

      const send = (chunk: string) => {
        controller.enqueue(encoder.encode(chunk));
      };

      state.clients.set(clientId, { id: clientId, role, send });

      // Send initial presence snapshot to the newly connected client
      const desktopCount = Array.from(state.clients.values()).filter((c) => c.role === 'desktop').length;
      const mobileCount = Array.from(state.clients.values()).filter((c) => c.role === 'mobile').length;
      send(
        `event: message\ndata: ${JSON.stringify({
          event: 'presence:update',
          payload: { desktopCount, mobileCount },
          timestamp: Date.now(),
        })}\n\n`
      );

      // Notify peers in the same room
      broadcastPresence(room);

      heartbeat = setInterval(() => {
        try {
          send(': ping\n\n');
        } catch {
          if (heartbeat) clearInterval(heartbeat);
        }
      }, 20000);

      req.signal.addEventListener('abort', () => {
        if (heartbeat) clearInterval(heartbeat);
        const current = rooms.get(room);
        if (current) {
          current.clients.delete(clientId);
          if (current.clients.size === 0) {
            rooms.delete(room);
          } else {
            broadcastPresence(room);
          }
        }
        try {
          controller.close();
        } catch {
          // stream already closed
        }
      });
    },
    cancel() {
      if (heartbeat) clearInterval(heartbeat);
      const current = rooms.get(room);
      if (current) {
        current.clients.delete(clientId);
        if (current.clients.size === 0) {
          rooms.delete(room);
        } else {
          broadcastPresence(room);
        }
      }
    },
  });

  return new NextResponse(stream, {
    headers: {
      'Content-Type': 'text/event-stream; charset=utf-8',
      'Cache-Control': 'no-cache, no-transform',
      Connection: 'keep-alive',
      'X-Accel-Buffering': 'no',
    },
  });
}

const ALLOWED_EVENTS = new Set([
  'key:press',
  'mouse:move',
  'mouse:click',
  'pair:hello',
  'pair:disconnect',
]);

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      room?: string;
      clientId?: string;
      event?: string;
      payload?: unknown;
    };

    const room = body.room ?? '';
    const clientId = body.clientId ?? '';
    const event = body.event ?? '';

    if (!ROOM_PATTERN.test(room) || !clientId || clientId.length > 64) {
      return NextResponse.json({ error: 'Invalid room or clientId.' }, { status: 400 });
    }
    if (!ALLOWED_EVENTS.has(event)) {
      return NextResponse.json({ error: 'Unsupported event type.' }, { status: 400 });
    }

    broadcast(room, event, body.payload ?? {}, clientId);
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: 'Malformed JSON payload.' }, { status: 400 });
  }
}
