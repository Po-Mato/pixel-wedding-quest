import { AvatarClassId, GardenMapId } from '../data/weddingConfig';
import { SecretRewardId } from '../data/worldExtras';
import { CharacterActionState, SpriteFacing } from '../utils/spriteAnimator';

export type MultiplayerStatus = 'offline' | 'connecting' | 'connected' | 'reconnecting' | 'solo';
export type SocialInteractKind = 'wave' | 'highfive' | 'flower';

export interface RemotePlayerSnapshot {
  id: string;
  nickname: string;
  avatar: AvatarClassId;
  aura: SecretRewardId | null;
  walkMode: 'guest' | 'couple';
  mapId: GardenMapId;
  x: number;
  y: number;
  facing: SpriteFacing;
  moving: boolean;
}

export interface InterpolatedRemotePlayer {
  id: string;
  nickname: string;
  avatar: AvatarClassId;
  aura: SecretRewardId | null;
  walkMode: 'guest' | 'couple';
  mapId: GardenMapId;
  targetX: number;
  targetY: number;
  renderX: number;
  renderY: number;
  facing: SpriteFacing;
  serverMoving: boolean;
  isVisuallyMoving: boolean;
  walkPhase: number;
  chatText: string | null;
  chatExpiresAt: number;
  action: CharacterActionState | null;
  lastUpdateAt: number;
}

export interface RoomRosterEntry {
  id: string;
  nickname: string;
  avatar: AvatarClassId;
  mapId: GardenMapId;
}

export interface RoomCounts {
  total: number;
  publicTotal: number;
  byMap: Partial<Record<GardenMapId, number>>;
}

export interface PlazaDropItem {
  id: string;
  kind: 'bouquet' | 'ring' | 'champagne';
  emoji: string;
  points: number;
  x: number;
  y: number;
}

export interface ActiveDropEvent {
  eventId: string;
  mapId: GardenMapId;
  endsAt: number;
  triggeredBy: string;
  items: PlazaDropItem[];
}

export interface DropRankingEntry {
  id: string;
  nickname: string;
  avatar: AvatarClassId;
  score: number;
}

export interface JoinPayload {
  nickname: string;
  avatar: AvatarClassId;
  aura: SecretRewardId | null;
  walkMode: 'guest' | 'couple';
  mapId: GardenMapId;
  x: number;
  y: number;
  facing: SpriteFacing;
}

export type ServerMessage =
  | {
      type: 'welcome';
      selfId: string;
      channel: string;
      players: RemotePlayerSnapshot[];
      roomCounts: RoomCounts;
      roster: RoomRosterEntry[];
      blessingGauge: number;
      maxGauge: number;
      feverUntil: number;
      activeDropEvent: ActiveDropEvent | null;
    }
  | {
      type: 'room_counts';
      total: number;
      publicTotal: number;
      byMap: Partial<Record<GardenMapId, number>>;
      roster: RoomRosterEntry[];
    }
  | {
      type: 'map_players';
      mapId: GardenMapId;
      players: RemotePlayerSnapshot[];
    }
  | {
      type: 'player_join';
      player: RemotePlayerSnapshot;
    }
  | {
      type: 'player_leave';
      id: string;
    }
  | {
      type: 'player_state';
      id: string;
      x: number;
      y: number;
      facing: SpriteFacing;
      moving: boolean;
    }
  | {
      type: 'player_profile';
      id: string;
      nickname: string;
      avatar: AvatarClassId;
      aura: SecretRewardId | null;
      walkMode: 'guest' | 'couple';
    }
  | {
      type: 'chat';
      id: string;
      nickname: string;
      mapId: GardenMapId;
      text: string;
      ts: number;
    }
  | {
      type: 'react';
      id: string;
      nickname: string;
      emoji: string;
      x: number;
      y: number;
      ts: number;
    }
  | {
      type: 'interact';
      fromId: string;
      fromNickname: string;
      targetId: string;
      targetNickname: string;
      kind: SocialInteractKind;
      ts: number;
    }
  | {
      type: 'blessing_update';
      gauge: number;
      maxGauge: number;
      feverUntil: number;
      feverStarted?: boolean;
      triggeredBy?: string;
    }
  | {
      type: 'drop_spawn';
      eventId: string;
      mapId: GardenMapId;
      endsAt: number;
      triggeredBy: string;
      items: PlazaDropItem[];
    }
  | {
      type: 'drop_claimed';
      eventId: string;
      mapId: GardenMapId;
      dropId: string;
      emoji: string;
      points: number;
      x: number;
      y: number;
      claimedById: string;
      claimedByNickname: string;
      claimerScore: number;
      remainingCount: number;
    }
  | {
      type: 'drop_end';
      eventId: string;
      mapId: GardenMapId;
      rankings: DropRankingEntry[];
    }
  | {
      type: 'pong';
      t: number;
    }
  | {
      type: 'error';
      code: string;
      retryAfterSec?: number;
    };
