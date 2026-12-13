export type RealtimeMapId =
  | 'home'
  | 'neighborhood'
  | 'station'
  | 'train'
  | 'garden'
  | 'bridal'
  | 'chapel'
  | 'memory'
  | 'reception';

export type RealtimeAvatarId = 'knight' | 'mage' | 'archer' | 'bard' | 'healer' | 'cat';
export type RealtimeFacing = 'down' | 'up' | 'left' | 'right';
export type RealtimeAuraId = 'petal_aura' | 'lantern_aura' | 'wedding_crown' | null;
export type RealtimeInteractKind = 'wave' | 'highfive' | 'flower';

interface PlayerSessionAttachment {
  id: string;
  invitationId: string;
  channel: string;
  nickname: string;
  avatar: RealtimeAvatarId;
  aura: RealtimeAuraId;
  walkMode: 'guest' | 'couple';
  mapId: RealtimeMapId;
  x: number;
  y: number;
  facing: RealtimeFacing;
  moving: boolean;
  joinedAt: number;
  lastMoveAt: number;
  lastChatAt: number;
  lastReactAt: number;
  lastInteractAt: number;
  lastEventTriggerAt: number;
}

export interface PublicPlayerPayload {
  id: string;
  nickname: string;
  avatar: RealtimeAvatarId;
  aura: RealtimeAuraId;
  walkMode: 'guest' | 'couple';
  mapId: RealtimeMapId;
  x: number;
  y: number;
  facing: RealtimeFacing;
  moving: boolean;
}

export interface DropItemPayload {
  id: string;
  kind: 'bouquet' | 'ring' | 'champagne';
  emoji: string;
  points: number;
  x: number;
  y: number;
}

interface ActiveDropEventState {
  eventId: string;
  mapId: RealtimeMapId;
  startedAt: number;
  endsAt: number;
  triggeredBy: string;
  items: DropItemPayload[];
  scores: Record<string, { nickname: string; avatar: RealtimeAvatarId; score: number }>;
}

interface RoomPersistentState {
  invitationId: string;
  blessingGauge: number;
  feverUntil: number;
  lastDropEndedAt: number;
  activeDropEvent: ActiveDropEventState | null;
}

export interface VillageRoomEnv {
  DB?: D1Database;
}

const MAX_PLAYERS_PER_ROOM = 50;
const BLESSING_GAUGE_MAX = 20;
const FEVER_DURATION_MS = 18_000;
const DROP_EVENT_DURATION_MS = 22_000;
const DROP_EVENT_COOLDOWN_MS = 12_000;

const VALID_MAPS = new Set<RealtimeMapId>([
  'home',
  'neighborhood',
  'station',
  'train',
  'garden',
  'bridal',
  'chapel',
  'memory',
  'reception',
]);

const VALID_AVATARS = new Set<RealtimeAvatarId>([
  'knight',
  'mage',
  'archer',
  'bard',
  'healer',
  'cat',
]);

const VALID_FACINGS = new Set<RealtimeFacing>(['down', 'up', 'left', 'right']);
const VALID_AURAS = new Set<string>(['petal_aura', 'lantern_aura', 'wedding_crown']);
const VALID_INTERACTS = new Set<RealtimeInteractKind>(['wave', 'highfive', 'flower']);
const ALLOWED_EMOJIS = new Set<string>(['💐', '👏', '❤️', '🎉', '🥂', '💍', '✨', '☕', '🚇']);

// Safe walkable spawn points for each public map (avoiding MAP_OBSTACLES)
const SAFE_DROP_SPOTS: Record<RealtimeMapId, { x: number; y: number }[]> = {
  home: [
    { x: 30, y: 45 },
    { x: 64, y: 45 },
  ],
  neighborhood: [
    { x: 22, y: 26 },
    { x: 38, y: 28 },
    { x: 52, y: 26 },
    { x: 74, y: 28 },
    { x: 50, y: 48 },
    { x: 38, y: 66 },
    { x: 50, y: 68 },
    { x: 62, y: 66 },
    { x: 42, y: 80 },
    { x: 58, y: 80 },
    { x: 18, y: 66 },
    { x: 82, y: 66 },
  ],
  station: [
    { x: 16, y: 42 },
    { x: 28, y: 44 },
    { x: 42, y: 46 },
    { x: 56, y: 46 },
    { x: 72, y: 44 },
    { x: 84, y: 46 },
    { x: 22, y: 62 },
    { x: 38, y: 64 },
    { x: 54, y: 64 },
    { x: 70, y: 62 },
    { x: 82, y: 62 },
    { x: 48, y: 54 },
  ],
  train: [
    { x: 20, y: 50 },
    { x: 30, y: 54 },
    { x: 40, y: 50 },
    { x: 50, y: 56 },
    { x: 60, y: 50 },
    { x: 70, y: 54 },
    { x: 80, y: 50 },
    { x: 26, y: 64 },
    { x: 46, y: 64 },
    { x: 54, y: 64 },
    { x: 74, y: 64 },
    { x: 50, y: 48 },
  ],
  garden: [
    { x: 32, y: 24 },
    { x: 50, y: 24 },
    { x: 68, y: 24 },
    { x: 24, y: 42 },
    { x: 76, y: 42 },
    { x: 26, y: 60 },
    { x: 74, y: 60 },
    { x: 34, y: 74 },
    { x: 50, y: 76 },
    { x: 66, y: 74 },
    { x: 40, y: 34 },
    { x: 60, y: 34 },
  ],
  bridal: [
    { x: 30, y: 44 },
    { x: 44, y: 42 },
    { x: 56, y: 42 },
    { x: 68, y: 44 },
    { x: 32, y: 58 },
    { x: 48, y: 56 },
    { x: 64, y: 58 },
    { x: 34, y: 74 },
    { x: 50, y: 74 },
    { x: 66, y: 74 },
    { x: 42, y: 66 },
    { x: 58, y: 66 },
  ],
  chapel: [
    { x: 44, y: 30 },
    { x: 56, y: 30 },
    { x: 48, y: 40 },
    { x: 52, y: 48 },
    { x: 48, y: 56 },
    { x: 52, y: 64 },
    { x: 48, y: 72 },
    { x: 52, y: 80 },
    { x: 38, y: 36 },
    { x: 62, y: 36 },
    { x: 44, y: 86 },
    { x: 56, y: 86 },
  ],
  memory: [
    { x: 26, y: 34 },
    { x: 36, y: 46 },
    { x: 22, y: 58 },
    { x: 32, y: 74 },
    { x: 50, y: 50 },
    { x: 64, y: 46 },
    { x: 76, y: 36 },
    { x: 80, y: 56 },
    { x: 68, y: 72 },
    { x: 78, y: 76 },
    { x: 28, y: 82 },
    { x: 62, y: 82 },
  ],
  reception: [
    { x: 32, y: 24 },
    { x: 68, y: 24 },
    { x: 34, y: 44 },
    { x: 66, y: 44 },
    { x: 34, y: 62 },
    { x: 66, y: 62 },
    { x: 42, y: 76 },
    { x: 58, y: 76 },
    { x: 50, y: 34 },
    { x: 50, y: 70 },
    { x: 30, y: 80 },
    { x: 70, y: 80 },
  ],
};

function sanitizeStr(value: unknown, maxLen: number): string {
  if (typeof value !== 'string') return '';
  return value.replace(/[\u0000-\u001f\u007f]/g, '').trim().slice(0, maxLen);
}

function clampCoord(value: unknown, fallback: number): number {
  const n = typeof value === 'number' ? value : Number(value);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(4, Math.min(96, Math.round(n * 100) / 100));
}

function sanitizeMapId(value: unknown, fallback: RealtimeMapId = 'home'): RealtimeMapId {
  if (typeof value === 'string' && VALID_MAPS.has(value as RealtimeMapId)) {
    return value as RealtimeMapId;
  }
  return fallback;
}

function sanitizeAvatar(value: unknown, fallback: RealtimeAvatarId = 'mage'): RealtimeAvatarId {
  if (typeof value === 'string' && VALID_AVATARS.has(value as RealtimeAvatarId)) {
    return value as RealtimeAvatarId;
  }
  return fallback;
}

function sanitizeFacing(value: unknown, fallback: RealtimeFacing = 'down'): RealtimeFacing {
  if (typeof value === 'string' && VALID_FACINGS.has(value as RealtimeFacing)) {
    return value as RealtimeFacing;
  }
  return fallback;
}

function sanitizeAura(value: unknown): RealtimeAuraId {
  if (typeof value === 'string' && VALID_AURAS.has(value)) {
    return value as RealtimeAuraId;
  }
  return null;
}

function isPrivateMap(mapId: RealtimeMapId): boolean {
  return mapId === 'home';
}

function toPublicPlayer(s: PlayerSessionAttachment): PublicPlayerPayload {
  return {
    id: s.id,
    nickname: s.nickname,
    avatar: s.avatar,
    aura: s.aura,
    walkMode: s.walkMode,
    mapId: s.mapId,
    x: s.x,
    y: s.y,
    facing: s.facing,
    moving: s.moving,
  };
}

function buildDropItems(mapId: RealtimeMapId): DropItemPayload[] {
  const pool = [...(SAFE_DROP_SPOTS[mapId] || SAFE_DROP_SPOTS.garden)];
  // Fisher-Yates shuffle
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = pool[i];
    pool[i] = pool[j];
    pool[j] = tmp;
  }
  const selected = pool.slice(0, Math.min(10, pool.length));
  return selected.map((spot, idx) => {
    if (idx === 0 || idx === 1) {
      return {
        id: `drop-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 6)}`,
        kind: 'ring',
        emoji: '💍',
        points: 3,
        x: spot.x,
        y: spot.y,
      };
    }
    if (idx <= 4) {
      return {
        id: `drop-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 6)}`,
        kind: 'champagne',
        emoji: '🥂',
        points: 2,
        x: spot.x,
        y: spot.y,
      };
    }
    return {
      id: `drop-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 6)}`,
      kind: 'bouquet',
      emoji: '💐',
      points: 1,
      x: spot.x,
      y: spot.y,
    };
  });
}

export class WeddingVillageRoom {
  private ctx: DurableObjectState;
  private env: VillageRoomEnv;
  private roomState: RoomPersistentState | null = null;

  constructor(ctx: DurableObjectState, env: VillageRoomEnv) {
    this.ctx = ctx;
    this.env = env;
  }

  private async ensureRoomState(invitationId = 'default'): Promise<RoomPersistentState> {
    if (this.roomState) return this.roomState;
    const saved = await this.ctx.storage.get<RoomPersistentState>('room_state');
    if (saved) {
      this.roomState = saved;
    } else {
      this.roomState = {
        invitationId,
        blessingGauge: 0,
        feverUntil: 0,
        lastDropEndedAt: 0,
        activeDropEvent: null,
      };
    }
    return this.roomState;
  }

  private async saveRoomState(): Promise<void> {
    if (!this.roomState) return;
    await this.ctx.storage.put('room_state', this.roomState);
  }

  private getSession(ws: WebSocket): PlayerSessionAttachment | null {
    try {
      const att = ws.deserializeAttachment() as PlayerSessionAttachment | null;
      if (att && typeof att.id === 'string') return att;
    } catch {
      // ignore
    }
    return null;
  }

  private setSession(ws: WebSocket, session: PlayerSessionAttachment): void {
    try {
      ws.serializeAttachment(session);
    } catch {
      // ignore
    }
  }

  private safeSend(ws: WebSocket, payload: Record<string, unknown>): void {
    try {
      ws.send(JSON.stringify(payload));
    } catch {
      try {
        ws.close(1011, 'send_failed');
      } catch {
        // ignore
      }
    }
  }

  private getAllSessions(): { ws: WebSocket; session: PlayerSessionAttachment }[] {
    const out: { ws: WebSocket; session: PlayerSessionAttachment }[] = [];
    for (const ws of this.ctx.getWebSockets()) {
      const session = this.getSession(ws);
      if (session) out.push({ ws, session });
    }
    return out;
  }

  private computeRoomCounts(): {
    total: number;
    publicTotal: number;
    byMap: Partial<Record<RealtimeMapId, number>>;
  } {
    const byMap: Partial<Record<RealtimeMapId, number>> = {};
    let total = 0;
    let publicTotal = 0;
    for (const { session } of this.getAllSessions()) {
      total += 1;
      byMap[session.mapId] = (byMap[session.mapId] || 0) + 1;
      if (!isPrivateMap(session.mapId)) {
        publicTotal += 1;
      }
    }
    return { total, publicTotal, byMap };
  }

  private broadcastAll(payload: Record<string, unknown>, excludeId?: string): void {
    const encoded = JSON.stringify(payload);
    for (const { ws, session } of this.getAllSessions()) {
      if (excludeId && session.id === excludeId) continue;
      try {
        ws.send(encoded);
      } catch {
        // ignore closed sockets
      }
    }
  }

  private broadcastToMap(
    mapId: RealtimeMapId,
    payload: Record<string, unknown>,
    excludeId?: string
  ): void {
    if (isPrivateMap(mapId)) return;
    const encoded = JSON.stringify(payload);
    for (const { ws, session } of this.getAllSessions()) {
      if (session.mapId !== mapId) continue;
      if (excludeId && session.id === excludeId) continue;
      try {
        ws.send(encoded);
      } catch {
        // ignore closed sockets
      }
    }
  }

  private broadcastRoomCounts(): void {
    const counts = this.computeRoomCounts();
    const roster = this.getAllSessions()
      .filter(({ session }) => !isPrivateMap(session.mapId))
      .slice(0, 40)
      .map(({ session }) => ({
        id: session.id,
        nickname: session.nickname,
        avatar: session.avatar,
        mapId: session.mapId,
      }));
    this.broadcastAll({
      type: 'room_counts',
      ...counts,
      roster,
    });
  }

  private pickDropEventMap(preferredMap: RealtimeMapId): RealtimeMapId {
    if (!isPrivateMap(preferredMap)) return preferredMap;
    // Choose busiest public map, fallback to 'garden'
    const counts = this.computeRoomCounts().byMap;
    let bestMap: RealtimeMapId = 'garden';
    let bestCount = 0;
    for (const [m, c] of Object.entries(counts)) {
      const mapId = m as RealtimeMapId;
      if (isPrivateMap(mapId)) continue;
      if ((c || 0) > bestCount) {
        bestCount = c || 0;
        bestMap = mapId;
      }
    }
    return bestMap;
  }

  private async startDropEvent(
    state: RoomPersistentState,
    preferredMap: RealtimeMapId,
    triggeredBy: string
  ): Promise<boolean> {
    const now = Date.now();
    if (state.activeDropEvent && state.activeDropEvent.endsAt > now) {
      return false;
    }
    const targetMap = this.pickDropEventMap(preferredMap);
    const items = buildDropItems(targetMap);
    const event: ActiveDropEventState = {
      eventId: `ev-${now}-${Math.random().toString(36).slice(2, 6)}`,
      mapId: targetMap,
      startedAt: now,
      endsAt: now + DROP_EVENT_DURATION_MS,
      triggeredBy,
      items,
      scores: {},
    };
    state.activeDropEvent = event;
    await this.saveRoomState();
    await this.ctx.storage.setAlarm(event.endsAt);

    this.broadcastAll({
      type: 'drop_spawn',
      eventId: event.eventId,
      mapId: event.mapId,
      endsAt: event.endsAt,
      triggeredBy: event.triggeredBy,
      items: event.items,
    });
    return true;
  }

  private async finishDropEvent(state: RoomPersistentState): Promise<void> {
    const event = state.activeDropEvent;
    if (!event) return;
    state.activeDropEvent = null;
    state.lastDropEndedAt = Date.now();
    await this.saveRoomState();

    const rankings = Object.entries(event.scores)
      .map(([id, entry]) => ({
        id,
        nickname: entry.nickname,
        avatar: entry.avatar,
        score: entry.score,
      }))
      .sort((a, b) => b.score - a.score)
      .slice(0, 5);

    this.broadcastAll({
      type: 'drop_end',
      eventId: event.eventId,
      mapId: event.mapId,
      rankings,
    });
  }

  private async addBlessingGauge(
    state: RoomPersistentState,
    delta: number,
    actorSession: PlayerSessionAttachment
  ): Promise<void> {
    const now = Date.now();
    if (state.feverUntil > now) {
      // Already in fever time; keep gauge full visually
      return;
    }
    state.blessingGauge = Math.min(BLESSING_GAUGE_MAX, state.blessingGauge + delta);
    let feverStarted = false;
    if (state.blessingGauge >= BLESSING_GAUGE_MAX) {
      state.blessingGauge = 0;
      state.feverUntil = now + FEVER_DURATION_MS;
      feverStarted = true;
    }
    await this.saveRoomState();

    this.broadcastAll({
      type: 'blessing_update',
      gauge: state.blessingGauge,
      maxGauge: BLESSING_GAUGE_MAX,
      feverUntil: state.feverUntil,
      feverStarted,
      triggeredBy: feverStarted ? actorSession.nickname : undefined,
    });

    if (feverStarted) {
      // Increment persistent D1 blessing counter asynchronously
      if (this.env.DB) {
        const invId = state.invitationId || actorSession.invitationId || 'default';
        const nowIso = new Date().toISOString();
        this.ctx.waitUntil(
          this.env.DB.prepare(
            `INSERT INTO reaction_counters (invitation_id, blessing_count, snap_count, updated_at)
             VALUES (?, 133, 12, ?)
             ON CONFLICT(invitation_id) DO UPDATE SET
               blessing_count = reaction_counters.blessing_count + 5,
               updated_at = excluded.updated_at`
          )
            .bind(invId, nowIso)
            .run()
            .catch(() => {})
        );
      }
      // Auto-launch bouquet & ring drop event on fever!
      await this.startDropEvent(state, actorSession.mapId, actorSession.nickname);
    }
  }

  async alarm(): Promise<void> {
    const state = await this.ensureRoomState();
    const now = Date.now();
    if (state.activeDropEvent && state.activeDropEvent.endsAt <= now + 200) {
      await this.finishDropEvent(state);
    }
  }

  async fetch(request: Request): Promise<Response> {
    const url = new URL(request.url);
    const invitationId = sanitizeStr(url.searchParams.get('invitationId'), 32) || 'default';
    const channel = sanitizeStr(url.searchParams.get('channel'), 16) || 'main';
    const state = await this.ensureRoomState(invitationId);

    // Lightweight stats endpoint (REST)
    if (url.pathname.endsWith('/stats')) {
      const counts = this.computeRoomCounts();
      return new Response(
        JSON.stringify({
          ok: true,
          invitationId,
          channel,
          ...counts,
          blessingGauge: state.blessingGauge,
          maxGauge: BLESSING_GAUGE_MAX,
          feverUntil: state.feverUntil,
          hasActiveDrop: Boolean(state.activeDropEvent && state.activeDropEvent.endsAt > Date.now()),
        }),
        {
          status: 200,
          headers: { 'content-type': 'application/json; charset=utf-8' },
        }
      );
    }

    const upgradeHeader = request.headers.get('Upgrade');
    if (!upgradeHeader || upgradeHeader.toLowerCase() !== 'websocket') {
      return new Response(JSON.stringify({ error: 'websocket_upgrade_required' }), {
        status: 426,
        headers: { 'content-type': 'application/json; charset=utf-8' },
      });
    }

    // Room capacity guard
    const activeCount = this.ctx.getWebSockets().length;
    if (activeCount >= MAX_PLAYERS_PER_ROOM) {
      return new Response(JSON.stringify({ error: 'room_full', maxPlayers: MAX_PLAYERS_PER_ROOM }), {
        status: 503,
        headers: { 'content-type': 'application/json; charset=utf-8' },
      });
    }

    const pair = new WebSocketPair();
    const client = pair[0];
    const server = pair[1];

    const sessionId = `p-${crypto.randomUUID().slice(0, 8)}`;
    const initialSession: PlayerSessionAttachment = {
      id: sessionId,
      invitationId,
      channel,
      nickname: '소중한 하객',
      avatar: 'mage',
      aura: null,
      walkMode: 'guest',
      mapId: 'home',
      x: 48,
      y: 70,
      facing: 'down',
      moving: false,
      joinedAt: Date.now(),
      lastMoveAt: 0,
      lastChatAt: 0,
      lastReactAt: 0,
      lastInteractAt: 0,
      lastEventTriggerAt: 0,
    };

    this.ctx.acceptWebSocket(server);
    this.setSession(server, initialSession);

    return new Response(null, {
      status: 101,
      webSocket: client,
    });
  }

  async webSocketMessage(ws: WebSocket, message: string | ArrayBuffer): Promise<void> {
    if (typeof message !== 'string' || message.length > 2048) return;
    const session = this.getSession(ws);
    if (!session) return;

    let data: Record<string, unknown>;
    try {
      data = JSON.parse(message) as Record<string, unknown>;
    } catch {
      return;
    }

    const type = typeof data.type === 'string' ? data.type : '';
    const now = Date.now();
    const state = await this.ensureRoomState(session.invitationId);

    // Expire drop event lazily if alarm slightly lags
    if (state.activeDropEvent && state.activeDropEvent.endsAt <= now) {
      await this.finishDropEvent(state);
    }

    if (type === 'ping') {
      this.safeSend(ws, { type: 'pong', t: now });
      return;
    }

    if (type === 'join') {
      const prevMap = session.mapId;
      session.nickname = sanitizeStr(data.nickname, 12) || '소중한 하객';
      session.avatar = sanitizeAvatar(data.avatar, session.avatar);
      session.aura = sanitizeAura(data.aura);
      session.walkMode = data.walkMode === 'couple' ? 'couple' : 'guest';
      session.mapId = sanitizeMapId(data.mapId, 'home');
      session.x = clampCoord(data.x, 48);
      session.y = clampCoord(data.y, 70);
      session.facing = sanitizeFacing(data.facing, 'down');
      session.moving = false;
      this.setSession(ws, session);

      // Collect existing players on the same public map
      const sameMapPlayers = isPrivateMap(session.mapId)
        ? []
        : this.getAllSessions()
            .filter((item) => item.session.id !== session.id && item.session.mapId === session.mapId)
            .map((item) => toPublicPlayer(item.session));

      const counts = this.computeRoomCounts();
      const roster = this.getAllSessions()
        .filter(({ session: s }) => !isPrivateMap(s.mapId))
        .slice(0, 40)
        .map(({ session: s }) => ({
          id: s.id,
          nickname: s.nickname,
          avatar: s.avatar,
          mapId: s.mapId,
        }));

      this.safeSend(ws, {
        type: 'welcome',
        selfId: session.id,
        channel: session.channel,
        players: sameMapPlayers,
        roomCounts: counts,
        roster,
        blessingGauge: state.blessingGauge,
        maxGauge: BLESSING_GAUGE_MAX,
        feverUntil: state.feverUntil,
        activeDropEvent: state.activeDropEvent
          ? {
              eventId: state.activeDropEvent.eventId,
              mapId: state.activeDropEvent.mapId,
              endsAt: state.activeDropEvent.endsAt,
              triggeredBy: state.activeDropEvent.triggeredBy,
              items: state.activeDropEvent.items,
            }
          : null,
      });

      if (prevMap !== session.mapId && !isPrivateMap(prevMap)) {
        this.broadcastToMap(prevMap, { type: 'player_leave', id: session.id }, session.id);
      }
      if (!isPrivateMap(session.mapId)) {
        this.broadcastToMap(
          session.mapId,
          { type: 'player_join', player: toPublicPlayer(session) },
          session.id
        );
      }
      this.broadcastRoomCounts();
      return;
    }

    if (type === 'move') {
      if (now - session.lastMoveAt < 55) return;
      session.lastMoveAt = now;
      session.x = clampCoord(data.x, session.x);
      session.y = clampCoord(data.y, session.y);
      session.facing = sanitizeFacing(data.facing, session.facing);
      session.moving = Boolean(data.moving);
      this.setSession(ws, session);

      if (!isPrivateMap(session.mapId)) {
        this.broadcastToMap(
          session.mapId,
          {
            type: 'player_state',
            id: session.id,
            x: session.x,
            y: session.y,
            facing: session.facing,
            moving: session.moving,
          },
          session.id
        );
      }
      return;
    }

    if (type === 'map_change') {
      const prevMap = session.mapId;
      const nextMap = sanitizeMapId(data.mapId, prevMap);
      session.mapId = nextMap;
      session.x = clampCoord(data.x, 50);
      session.y = clampCoord(data.y, 70);
      session.facing = sanitizeFacing(data.facing, 'down');
      session.moving = false;
      this.setSession(ws, session);

      if (prevMap !== nextMap && !isPrivateMap(prevMap)) {
        this.broadcastToMap(prevMap, { type: 'player_leave', id: session.id }, session.id);
      }

      const sameMapPlayers = isPrivateMap(nextMap)
        ? []
        : this.getAllSessions()
            .filter((item) => item.session.id !== session.id && item.session.mapId === nextMap)
            .map((item) => toPublicPlayer(item.session));

      this.safeSend(ws, {
        type: 'map_players',
        mapId: nextMap,
        players: sameMapPlayers,
      });

      if (!isPrivateMap(nextMap)) {
        this.broadcastToMap(
          nextMap,
          { type: 'player_join', player: toPublicPlayer(session) },
          session.id
        );
      }
      this.broadcastRoomCounts();
      return;
    }

    if (type === 'profile') {
      const nextNick = sanitizeStr(data.nickname, 12);
      if (nextNick) session.nickname = nextNick;
      if (data.avatar !== undefined) {
        session.avatar = sanitizeAvatar(data.avatar, session.avatar);
      }
      if (data.aura !== undefined) {
        session.aura = sanitizeAura(data.aura);
      }
      if (data.walkMode === 'guest' || data.walkMode === 'couple') {
        session.walkMode = data.walkMode;
      }
      this.setSession(ws, session);

      if (!isPrivateMap(session.mapId)) {
        this.broadcastToMap(
          session.mapId,
          {
            type: 'player_profile',
            id: session.id,
            nickname: session.nickname,
            avatar: session.avatar,
            aura: session.aura,
            walkMode: session.walkMode,
          },
          session.id
        );
      }
      this.broadcastRoomCounts();
      return;
    }

    if (type === 'chat') {
      if (now - session.lastChatAt < 1400) {
        this.safeSend(ws, { type: 'error', code: 'chat_cooldown' });
        return;
      }
      const text = sanitizeStr(data.text, 40);
      if (!text) return;
      session.lastChatAt = now;
      this.setSession(ws, session);

      const chatMsg = {
        type: 'chat',
        id: session.id,
        nickname: session.nickname,
        mapId: session.mapId,
        text,
        ts: now,
      };
      if (isPrivateMap(session.mapId)) {
        this.safeSend(ws, chatMsg);
      } else {
        this.broadcastToMap(session.mapId, chatMsg);
      }
      await this.addBlessingGauge(state, 1, session);
      return;
    }

    if (type === 'react') {
      if (now - session.lastReactAt < 600) return;
      const emoji = typeof data.emoji === 'string' && ALLOWED_EMOJIS.has(data.emoji) ? data.emoji : '';
      if (!emoji) return;
      session.lastReactAt = now;
      this.setSession(ws, session);

      if (!isPrivateMap(session.mapId)) {
        this.broadcastToMap(
          session.mapId,
          {
            type: 'react',
            id: session.id,
            nickname: session.nickname,
            emoji,
            x: session.x,
            y: session.y,
            ts: now,
          },
          session.id
        );
      }
      await this.addBlessingGauge(state, 2, session);
      return;
    }

    if (type === 'interact') {
      if (now - session.lastInteractAt < 1400) return;
      if (isPrivateMap(session.mapId)) return;
      const targetId = sanitizeStr(data.targetId, 32);
      const kind =
        typeof data.kind === 'string' && VALID_INTERACTS.has(data.kind as RealtimeInteractKind)
          ? (data.kind as RealtimeInteractKind)
          : null;
      if (!targetId || !kind || targetId === session.id) return;

      const targetEntry = this.getAllSessions().find(
        (item) => item.session.id === targetId && item.session.mapId === session.mapId
      );
      if (!targetEntry) return;

      const dist = Math.hypot(
        session.x - targetEntry.session.x,
        session.y - targetEntry.session.y
      );
      if (dist > 34) {
        this.safeSend(ws, { type: 'error', code: 'too_far_to_interact' });
        return;
      }

      session.lastInteractAt = now;
      this.setSession(ws, session);

      this.broadcastToMap(session.mapId, {
        type: 'interact',
        fromId: session.id,
        fromNickname: session.nickname,
        targetId: targetEntry.session.id,
        targetNickname: targetEntry.session.nickname,
        kind,
        ts: now,
      });

      await this.addBlessingGauge(state, 3, session);
      return;
    }

    if (type === 'start_drop_event') {
      if (now - session.lastEventTriggerAt < 8000) return;
      if (state.activeDropEvent && state.activeDropEvent.endsAt > now) {
        this.safeSend(ws, { type: 'error', code: 'drop_event_already_running' });
        return;
      }
      if (now - state.lastDropEndedAt < DROP_EVENT_COOLDOWN_MS) {
        this.safeSend(ws, {
          type: 'error',
          code: 'drop_event_cooldown',
          retryAfterSec: Math.ceil((DROP_EVENT_COOLDOWN_MS - (now - state.lastDropEndedAt)) / 1000),
        });
        return;
      }
      session.lastEventTriggerAt = now;
      this.setSession(ws, session);
      await this.startDropEvent(state, session.mapId, session.nickname);
      return;
    }

    if (type === 'collect_drop') {
      const event = state.activeDropEvent;
      if (!event || event.endsAt <= now) return;
      if (session.mapId !== event.mapId) return;

      const dropId = sanitizeStr(data.dropId, 64);
      if (!dropId) return;

      const idx = event.items.findIndex((item) => item.id === dropId);
      if (idx === -1) return;

      const drop = event.items[idx];
      const dist = Math.hypot(session.x - drop.x, session.y - drop.y);
      if (dist > 14) return;

      // Authoritative claim
      event.items.splice(idx, 1);
      const prevScore = event.scores[session.id]?.score || 0;
      const nextScore = prevScore + drop.points;
      event.scores[session.id] = {
        nickname: session.nickname,
        avatar: session.avatar,
        score: nextScore,
      };
      await this.saveRoomState();

      this.broadcastAll({
        type: 'drop_claimed',
        eventId: event.eventId,
        mapId: event.mapId,
        dropId: drop.id,
        emoji: drop.emoji,
        points: drop.points,
        x: drop.x,
        y: drop.y,
        claimedById: session.id,
        claimedByNickname: session.nickname,
        claimerScore: nextScore,
        remainingCount: event.items.length,
      });

      if (event.items.length === 0) {
        await this.finishDropEvent(state);
      }
    }
  }

  async webSocketClose(ws: WebSocket): Promise<void> {
    const session = this.getSession(ws);
    if (!session) return;
    if (!isPrivateMap(session.mapId)) {
      this.broadcastToMap(session.mapId, { type: 'player_leave', id: session.id }, session.id);
    }
    this.broadcastRoomCounts();
  }

  async webSocketError(ws: WebSocket): Promise<void> {
    await this.webSocketClose(ws);
  }
}
