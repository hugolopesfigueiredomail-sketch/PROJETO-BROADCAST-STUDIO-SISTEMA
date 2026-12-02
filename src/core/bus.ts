import type { ProgramGraphic, Settings } from './types';
import { uid } from './registry';

export type BusRole = 'control' | 'output';

export type BusMessage =
  | { type: 'hello'; role: BusRole }
  | { type: 'ping'; at: number }
  | { type: 'pong'; at: number }
  | { type: 'program'; program: ProgramGraphic | null; seq: number; cut?: boolean }
  | { type: 'settings'; settings: Settings }
  | { type: 'sync'; program: ProgramGraphic | null; settings: Settings; seq: number }
  | { type: 'request-sync' };

const CHANNEL_NAME = 'broadcast-studio-bus';
const LS_KEY = 'bs:bus';
const instanceId = uid();
let counter = 0;

export interface Channel {
  role: BusRole;
  post: (msg: BusMessage) => void;
  close: () => void;
  broadcastChannel: boolean;
}

export function createChannel(role: BusRole, onMessage: (msg: BusMessage) => void): Channel {
  const seen = new Set<string>();
  let bc: BroadcastChannel | null = null;
  let closed = false;

  const deliver = (peer: string, envelope: { id: string; from: string; msg: BusMessage }) => {
    if (!envelope || typeof envelope !== 'object') return;
    if (!envelope.from || envelope.from === instanceId) return;
    if (seen.has(envelope.id)) return;
    seen.add(envelope.id);
    if (seen.size > 400) {
      const first = seen.values().next();
      if (!first.done) seen.delete(first.value);
    }
    if (peer !== 'bc' || !bc) {
      // messages from the localStorage fallback are always accepted
    }
    try {
      onMessage(envelope.msg);
    } catch (err) {
      console.error('[bus] handler error', err);
    }
  };

  try {
    if (typeof BroadcastChannel !== 'undefined') {
      bc = new BroadcastChannel(CHANNEL_NAME);
      bc.onmessage = (ev: MessageEvent) =>
        deliver('bc', ev.data as { id: string; from: string; msg: BusMessage });
    }
  } catch {
    bc = null;
  }

  const onStorage = (ev: StorageEvent) => {
    if (ev.key !== LS_KEY || !ev.newValue) return;
    try {
      deliver('ls', JSON.parse(ev.newValue));
    } catch {
      // ignore malformed payloads
    }
  };
  window.addEventListener('storage', onStorage);

  return {
    role,
    broadcastChannel: !!bc,
    post(msg: BusMessage) {
      if (closed) return;
      const envelope = { id: `${instanceId}-${++counter}`, from: instanceId, msg };
      if (bc) {
        try {
          bc.postMessage(envelope);
        } catch (err) {
          console.error('[bus] post failed', err);
        }
      }
      // localStorage fallback covers browsers/tabs where BroadcastChannel is unavailable.
      try {
        localStorage.setItem(LS_KEY, JSON.stringify(envelope));
      } catch {
        // ignore quota errors: the channel above is the primary transport
      }
    },
    close() {
      closed = true;
      window.removeEventListener('storage', onStorage);
      try {
        bc?.close();
      } catch {
        // ignore
      }
    },
  };
}
