import { AvatarClassId } from '../data/weddingConfig';
import { SecretRewardId } from '../data/worldExtras';
import {
  InterpolatedRemotePlayer,
  RemotePlayerSnapshot,
} from '../types/multiplayer';
import {
  CharacterActionKind,
  createCharacterAction,
  resolveFacingFromDelta,
  SpriteFacing,
} from './spriteAnimator';

const CHAT_DURATION_MS = 5200;

export class RemotePlayerStore {
  private players = new Map<string, InterpolatedRemotePlayer>();

  public clear(): void {
    this.players.clear();
  }

  public setPlayers(list: RemotePlayerSnapshot[], nowMs: number): void {
    const nextIds = new Set(list.map((p) => p.id));
    for (const existingId of this.players.keys()) {
      if (!nextIds.has(existingId)) {
        this.players.delete(existingId);
      }
    }
    for (const snap of list) {
      this.upsertPlayer(snap, nowMs);
    }
  }

  public upsertPlayer(snap: RemotePlayerSnapshot, nowMs: number): void {
    const existing = this.players.get(snap.id);
    if (existing) {
      existing.nickname = snap.nickname;
      existing.avatar = snap.avatar;
      existing.aura = snap.aura;
      existing.walkMode = snap.walkMode;
      existing.mapId = snap.mapId;
      existing.targetX = snap.x;
      existing.targetY = snap.y;
      existing.facing = snap.facing;
      existing.serverMoving = snap.moving;
      existing.lastUpdateAt = nowMs;
      return;
    }
    this.players.set(snap.id, {
      id: snap.id,
      nickname: snap.nickname,
      avatar: snap.avatar,
      aura: snap.aura,
      walkMode: snap.walkMode,
      mapId: snap.mapId,
      targetX: snap.x,
      targetY: snap.y,
      renderX: snap.x,
      renderY: snap.y,
      facing: snap.facing,
      serverMoving: snap.moving,
      isVisuallyMoving: false,
      walkPhase: 0,
      chatText: null,
      chatExpiresAt: 0,
      action: null,
      lastUpdateAt: nowMs,
    });
  }

  public removePlayer(id: string): void {
    this.players.delete(id);
  }

  public applyMove(
    id: string,
    x: number,
    y: number,
    facing: SpriteFacing,
    moving: boolean,
    nowMs: number
  ): void {
    const p = this.players.get(id);
    if (!p) return;
    p.targetX = x;
    p.targetY = y;
    p.facing = facing;
    p.serverMoving = moving;
    p.lastUpdateAt = nowMs;
  }

  public applyProfile(
    id: string,
    profile: {
      nickname: string;
      avatar: AvatarClassId;
      aura: SecretRewardId | null;
      walkMode: 'guest' | 'couple';
    }
  ): void {
    const p = this.players.get(id);
    if (!p) return;
    p.nickname = profile.nickname;
    p.avatar = profile.avatar;
    p.aura = profile.aura;
    p.walkMode = profile.walkMode;
  }

  public applyChat(id: string, text: string, nowMs: number): void {
    const p = this.players.get(id);
    if (!p) return;
    p.chatText = text;
    p.chatExpiresAt = nowMs + CHAT_DURATION_MS;
    p.action = createCharacterAction('wave', nowMs);
  }

  public applyAction(id: string, kind: CharacterActionKind, nowMs: number): void {
    const p = this.players.get(id);
    if (!p) return;
    p.action = createCharacterAction(kind, nowMs);
  }

  public get(id: string): InterpolatedRemotePlayer | undefined {
    return this.players.get(id);
  }

  public values(): IterableIterator<InterpolatedRemotePlayer> {
    return this.players.values();
  }

  public size(): number {
    return this.players.size;
  }

  public step(dtSec: number, nowMs: number): void {
    const clampedDt = Math.min(0.1, Math.max(0.001, dtSec));
    const smooth = 1 - Math.exp(-12 * clampedDt);

    for (const p of this.players.values()) {
      const dx = p.targetX - p.renderX;
      const dy = p.targetY - p.renderY;
      const dist = Math.hypot(dx, dy);

      if (dist > 28) {
        // Snap on large teleport
        p.renderX = p.targetX;
        p.renderY = p.targetY;
        p.isVisuallyMoving = false;
      } else if (dist > 0.08) {
        const stepX = dx * smooth;
        const stepY = dy * smooth;
        p.renderX += stepX;
        p.renderY += stepY;
        const moved = Math.hypot(stepX, stepY);
        p.isVisuallyMoving = moved > 0.03 || p.serverMoving;
        if (p.isVisuallyMoving) {
          p.walkPhase += Math.max(0.12, moved * 0.45);
          if (dist > 0.5) {
            p.facing = resolveFacingFromDelta(dx, dy, p.facing, 0.08);
          }
        }
      } else {
        p.renderX = p.targetX;
        p.renderY = p.targetY;
        p.isVisuallyMoving = false;
      }

      if (p.chatText && nowMs > p.chatExpiresAt) {
        p.chatText = null;
        p.chatExpiresAt = 0;
      }

      if (p.action && nowMs > p.action.startedAt + p.action.durationMs) {
        p.action = null;
      }
    }
  }
}
