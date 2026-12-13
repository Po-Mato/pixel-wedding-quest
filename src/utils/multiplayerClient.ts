import { AvatarClassId, GardenMapId } from '../data/weddingConfig';
import { SecretRewardId } from '../data/worldExtras';
import { SpriteFacing } from './spriteAnimator';
import { getConfiguredApiBase } from './weddingCloudSync';
import {
  JoinPayload,
  MultiplayerStatus,
  ServerMessage,
  SocialInteractKind,
} from '../types/multiplayer';

const HEARTBEAT_INTERVAL_MS = 24_000;
const MOVE_THROTTLE_MS = 95;
const MAX_RECONNECT_DELAY_MS = 15_000;

export interface MultiplayerClientOptions {
  invitationId?: string;
  channel?: string;
  getJoinPayload: () => JoinPayload;
  onStatusChange: (status: MultiplayerStatus) => void;
  onMessage: (msg: ServerMessage) => void;
}

export function resolveRealtimeWsUrl(invitationId = 'default', channel = 'main'): string {
  let base = getConfiguredApiBase();
  try {
    const envObj = (
      import.meta as unknown as { env?: { VITE_REALTIME_URL?: string } }
    ).env;
    if (envObj?.VITE_REALTIME_URL) {
      base = envObj.VITE_REALTIME_URL.replace(/\/+$/, '');
    }
    const params = new URLSearchParams(window.location.search);
    const queryWs = params.get('ws');
    if (queryWs && /^wss?:\/\//i.test(queryWs)) {
      return queryWs;
    }
    const queryApi = params.get('api');
    if (queryApi && /^https?:\/\//i.test(queryApi)) {
      base = queryApi.replace(/\/+$/, '');
    }
  } catch {
    // ignore
  }

  const wsBase = base.replace(/^https:\/\//i, 'wss://').replace(/^http:\/\//i, 'ws://');
  const qs = new URLSearchParams({
    invitationId,
    channel,
  });
  return `${wsBase}/api/realtime?${qs.toString()}`;
}

export class MultiplayerClient {
  private opts: MultiplayerClientOptions;
  private ws: WebSocket | null = null;
  private enabled = false;
  private reconnectAttempts = 0;
  private reconnectTimer: number | null = null;
  private heartbeatTimer: number | null = null;
  private lastMoveSentAt = 0;
  private lastSentMove: { x: number; y: number; facing: SpriteFacing; moving: boolean } | null =
    null;
  private visibilityHandler: (() => void) | null = null;
  private onlineHandler: (() => void) | null = null;

  constructor(opts: MultiplayerClientOptions) {
    this.opts = opts;
  }

  public start(): void {
    if (this.enabled) return;
    this.enabled = true;
    this.reconnectAttempts = 0;
    this.attachLifecycleListeners();
    this.openSocket(false);
  }

  public stop(nextStatus: MultiplayerStatus = 'solo'): void {
    this.enabled = false;
    this.detachLifecycleListeners();
    this.clearTimers();
    this.closeSocket();
    this.opts.onStatusChange(nextStatus);
  }

  public isConnected(): boolean {
    return Boolean(this.ws && this.ws.readyState === WebSocket.OPEN);
  }

  private attachLifecycleListeners(): void {
    if (typeof document === 'undefined' || typeof window === 'undefined') return;
    this.visibilityHandler = () => {
      if (!this.enabled) return;
      if (document.visibilityState === 'visible') {
        if (!this.ws || this.ws.readyState === WebSocket.CLOSED) {
          this.reconnectAttempts = 0;
          this.openSocket(true);
        } else if (this.ws.readyState === WebSocket.OPEN) {
          this.sendRaw({ type: 'ping' });
        }
      }
    };
    this.onlineHandler = () => {
      if (!this.enabled) return;
      if (!this.ws || this.ws.readyState === WebSocket.CLOSED) {
        this.reconnectAttempts = 0;
        this.openSocket(true);
      }
    };
    document.addEventListener('visibilitychange', this.visibilityHandler);
    window.addEventListener('online', this.onlineHandler);
  }

  private detachLifecycleListeners(): void {
    if (this.visibilityHandler && typeof document !== 'undefined') {
      document.removeEventListener('visibilitychange', this.visibilityHandler);
      this.visibilityHandler = null;
    }
    if (this.onlineHandler && typeof window !== 'undefined') {
      window.removeEventListener('online', this.onlineHandler);
      this.onlineHandler = null;
    }
  }

  private clearTimers(): void {
    if (this.reconnectTimer !== null) {
      window.clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
    if (this.heartbeatTimer !== null) {
      window.clearInterval(this.heartbeatTimer);
      this.heartbeatTimer = null;
    }
  }

  private closeSocket(): void {
    if (!this.ws) return;
    const sock = this.ws;
    this.ws = null;
    sock.onopen = null;
    sock.onmessage = null;
    sock.onclose = null;
    sock.onerror = null;
    try {
      sock.close(1000, 'client_closed');
    } catch {
      // ignore
    }
  }

  private openSocket(isReconnect: boolean): void {
    if (!this.enabled || typeof WebSocket === 'undefined') return;
    this.clearTimers();
    this.closeSocket();

    this.opts.onStatusChange(isReconnect ? 'reconnecting' : 'connecting');

    let wsUrl: string;
    try {
      wsUrl = resolveRealtimeWsUrl(
        this.opts.invitationId || 'default',
        this.opts.channel || 'main'
      );
    } catch {
      this.opts.onStatusChange('offline');
      return;
    }

    let socket: WebSocket;
    try {
      socket = new WebSocket(wsUrl);
    } catch {
      this.scheduleReconnect();
      return;
    }

    this.ws = socket;

    socket.onopen = () => {
      if (!this.enabled || this.ws !== socket) return;
      this.reconnectAttempts = 0;
      this.lastSentMove = null;
      this.opts.onStatusChange('connected');

      const join = this.opts.getJoinPayload();
      this.sendRaw({
        type: 'join',
        ...join,
      });

      this.heartbeatTimer = window.setInterval(() => {
        if (this.ws && this.ws.readyState === WebSocket.OPEN) {
          this.sendRaw({ type: 'ping' });
        }
      }, HEARTBEAT_INTERVAL_MS);
    };

    socket.onmessage = (event) => {
      if (!this.enabled || this.ws !== socket || typeof event.data !== 'string') return;
      try {
        const parsed = JSON.parse(event.data) as ServerMessage;
        if (parsed && typeof parsed.type === 'string') {
          this.opts.onMessage(parsed);
        }
      } catch {
        // ignore malformed packets
      }
    };

    socket.onerror = () => {
      // onclose handles reconnect
    };

    socket.onclose = () => {
      if (this.ws === socket) {
        this.ws = null;
      }
      if (!this.enabled) return;
      this.clearTimers();
      this.scheduleReconnect();
    };
  }

  private scheduleReconnect(): void {
    if (!this.enabled) return;
    this.reconnectAttempts += 1;
    const delay = Math.min(
      MAX_RECONNECT_DELAY_MS,
      Math.round(1200 * Math.pow(1.7, Math.min(this.reconnectAttempts - 1, 5)))
    );
    this.opts.onStatusChange(this.reconnectAttempts >= 3 ? 'offline' : 'reconnecting');
    this.reconnectTimer = window.setTimeout(() => {
      this.reconnectTimer = null;
      if (this.enabled) {
        this.openSocket(true);
      }
    }, delay);
  }

  private sendRaw(payload: Record<string, unknown>): boolean {
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN) return false;
    try {
      this.ws.send(JSON.stringify(payload));
      return true;
    } catch {
      return false;
    }
  }

  public sendMove(x: number, y: number, facing: SpriteFacing, moving: boolean, force = false): void {
    if (!this.isConnected()) return;
    const now = performance.now();
    const prev = this.lastSentMove;
    const stopTransition = Boolean(prev && prev.moving && !moving);
    const facingChanged = Boolean(prev && prev.facing !== facing);
    const dist = prev ? Math.hypot(x - prev.x, y - prev.y) : 999;

    if (!force && !stopTransition) {
      if (now - this.lastMoveSentAt < MOVE_THROTTLE_MS) return;
      if (dist < 0.35 && !facingChanged) return;
    }

    const roundedX = Math.round(x * 100) / 100;
    const roundedY = Math.round(y * 100) / 100;
    if (
      this.sendRaw({
        type: 'move',
        x: roundedX,
        y: roundedY,
        facing,
        moving,
      })
    ) {
      this.lastMoveSentAt = now;
      this.lastSentMove = { x: roundedX, y: roundedY, facing, moving };
    }
  }

  public sendMapChange(mapId: GardenMapId, x: number, y: number, facing: SpriteFacing): void {
    this.lastSentMove = null;
    this.sendRaw({
      type: 'map_change',
      mapId,
      x: Math.round(x * 100) / 100,
      y: Math.round(y * 100) / 100,
      facing,
    });
  }

  public sendProfile(profile: {
    nickname?: string;
    avatar?: AvatarClassId;
    aura?: SecretRewardId | null;
    walkMode?: 'guest' | 'couple';
  }): void {
    this.sendRaw({
      type: 'profile',
      ...profile,
    });
  }

  public sendChat(text: string): boolean {
    const trimmed = text.trim().slice(0, 40);
    if (!trimmed) return false;
    return this.sendRaw({ type: 'chat', text: trimmed });
  }

  public sendReact(emoji: string): boolean {
    return this.sendRaw({ type: 'react', emoji });
  }

  public sendInteract(targetId: string, kind: SocialInteractKind): boolean {
    return this.sendRaw({ type: 'interact', targetId, kind });
  }

  public sendStartDropEvent(): boolean {
    return this.sendRaw({ type: 'start_drop_event' });
  }

  public sendCollectDrop(dropId: string): boolean {
    return this.sendRaw({ type: 'collect_drop', dropId });
  }
}
