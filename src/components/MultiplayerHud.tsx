import React, { useEffect, useState } from 'react';
import {
  Send,
  Sparkles,
  Users,
  Wifi,
  WifiOff,
  X,
  MessageCircle,
  Trophy,
  Navigation,
} from 'lucide-react';
import { GARDEN_MAPS, GardenMapId } from '../data/weddingConfig';
import { GUEST_SPRITES } from './PixelSprites';
import {
  ActiveDropEvent,
  DropRankingEntry,
  MultiplayerStatus,
  RoomCounts,
  RoomRosterEntry,
  SocialInteractKind,
} from '../types/multiplayer';
import { useEscapeKey } from '../utils/useEscapeKey';

export const QUICK_CHAT_PRESETS = [
  '축하해요! 🎉',
  '너무 예뻐요! 💐',
  '행복하세요! ♥',
  '하이파이브! 🙌',
];

interface MultiplayerStatusPillProps {
  status: MultiplayerStatus;
  counts: RoomCounts;
  currentMapId: GardenMapId;
  onClick: () => void;
}

export const MultiplayerStatusPill: React.FC<MultiplayerStatusPillProps> = ({
  status,
  counts,
  currentMapId,
  onClick,
}) => {
  const isConnected = status === 'connected';
  const isSolo = status === 'solo';
  const isHome = currentMapId === 'home';

  return (
    <button
      type="button"
      onClick={onClick}
      title="실시간 광장 접속자 목록 & 멀티플레이 설정"
      className={`pointer-events-auto backdrop-blur-sm border px-2 py-1 rounded-full text-[10px] font-bold flex items-center gap-1 shadow-sm shrink-0 whitespace-nowrap transition-all active:scale-95 ${
        isConnected
          ? 'bg-[#edf7ef]/95 hover:bg-[#e2f2e5] border-[#6b9071] text-[#2f5236]'
          : isSolo
          ? 'bg-[#f5efe6]/95 hover:bg-[#ece3d5] border-[#c59b6d] text-[#6d5d53]'
          : 'bg-[#fffdf9]/90 hover:bg-[#faf5ec] border-[#d4b48c] text-[#7d6e65]'
      }`}
    >
      {isConnected ? (
        <>
          <span className="inline-block w-2 h-2 rounded-full bg-[#2fa84f] animate-pulse shrink-0" />
          <span>LIVE {Math.max(1, counts.total)}</span>
          {isHome && counts.publicTotal > 0 && (
            <span className="text-[9px] text-[#4d6b53] hidden sm:inline">
              · 광장 {counts.publicTotal}
            </span>
          )}
        </>
      ) : isSolo ? (
        <>
          <WifiOff className="w-3 h-3 shrink-0" />
          <span>솔로</span>
        </>
      ) : status === 'connecting' || status === 'reconnecting' ? (
        <>
          <span className="inline-block w-2 h-2 rounded-full bg-[#d4af37] animate-ping shrink-0" />
          <span>연결중</span>
        </>
      ) : (
        <>
          <WifiOff className="w-3 h-3 shrink-0 text-[#b85d67]" />
          <span>오프라인</span>
        </>
      )}
    </button>
  );
};

interface MultiplayerEventStripProps {
  status: MultiplayerStatus;
  currentMapId: GardenMapId;
  blessingGauge: number;
  maxGauge: number;
  feverUntil: number;
  activeDropEvent: ActiveDropEvent | null;
  myDropScore: number;
  onJumpToEventMap: (mapId: GardenMapId) => void;
  onStartDropEvent: () => void;
}

export const MultiplayerEventStrip: React.FC<MultiplayerEventStripProps> = ({
  status,
  currentMapId,
  blessingGauge,
  maxGauge,
  feverUntil,
  activeDropEvent,
  myDropScore,
  onJumpToEventMap,
  onStartDropEvent,
}) => {
  const [nowMs, setNowMs] = useState(() => Date.now());

  const isFever = feverUntil > nowMs;
  const isDropActive = Boolean(activeDropEvent && activeDropEvent.endsAt > nowMs);

  useEffect(() => {
    if (!isFever && !isDropActive) return;
    const id = window.setInterval(() => setNowMs(Date.now()), 500);
    return () => window.clearInterval(id);
  }, [isFever, isDropActive]);

  if (status !== 'connected') return null;

  const feverSec = Math.max(0, Math.ceil((feverUntil - nowMs) / 1000));
  const dropSec = activeDropEvent
    ? Math.max(0, Math.ceil((activeDropEvent.endsAt - nowMs) / 1000))
    : 0;
  const gaugePct = Math.min(100, Math.round((blessingGauge / Math.max(1, maxGauge)) * 100));

  if (isDropActive && activeDropEvent) {
    const onEventMap = activeDropEvent.mapId === currentMapId;
    const eventMapInfo = GARDEN_MAPS[activeDropEvent.mapId];
    return (
      <div className="pointer-events-auto absolute top-11 left-2 right-2 z-10 bg-gradient-to-r from-[#3b2f2f]/95 via-[#5c3a42]/95 to-[#3b2f2f]/95 backdrop-blur-sm border border-[#e6c37a] rounded-xl px-2.5 py-1.5 text-[#fffdf9] shadow-lg flex items-center justify-between gap-2 font-sans animate-fadeIn">
        <div className="min-w-0 flex items-center gap-1.5">
          <span className="text-sm animate-bounce shrink-0">💐</span>
          <div className="min-w-0">
            <div className="text-[10px] font-extrabold text-[#ffe49e] flex items-center gap-1.5 truncate">
              <span>
                {onEventMap
                  ? `부케·반지 줍기 진행중! (${activeDropEvent.items.length}개 남음)`
                  : `${eventMapInfo.icon} ${eventMapInfo.tabLabel}에서 부케 이벤트 진행중!`}
              </span>
              <span className="px-1.5 py-0.2 rounded bg-[#d97b84] text-white text-[9px] shrink-0">
                {dropSec}s
              </span>
            </div>
            <div className="text-[9px] text-[#f3e5d0] truncate">
              {onEventMap
                ? `반짝이는 💐(1점)·🥂(2점)·💍(3점)에 다가가세요 · 내 점수 ${myDropScore}점`
                : `${activeDropEvent.triggeredBy}님이 축복 이벤트를 열었습니다!`}
            </div>
          </div>
        </div>
        {!onEventMap && (
          <button
            type="button"
            onClick={() => onJumpToEventMap(activeDropEvent.mapId)}
            className="px-2 py-1 rounded-lg bg-[#d97b84] hover:bg-[#c56871] text-white text-[10px] font-bold shrink-0 flex items-center gap-0.5 active:scale-95"
          >
            <span>참여</span>
            <span>▶</span>
          </button>
        )}
      </div>
    );
  }

  if (isFever) {
    return (
      <div className="pointer-events-none absolute top-11 left-2 right-2 z-10 bg-[#d97b84]/95 backdrop-blur-sm border border-[#ffe49e] rounded-full px-3 py-1 text-white shadow-md flex items-center justify-center gap-1.5 text-[10px] font-sans font-bold animate-pulse">
        <Sparkles className="w-3 h-3 text-[#ffe49e]" />
        <span>🎉 축복 피버 타임! 광장 전체에 꽃가루가 쏟아집니다 ({feverSec}초)</span>
      </div>
    );
  }

  // Subtle compact cooperative blessing gauge bar (shown on public maps when gauge > 0 or ready)
  if (currentMapId === 'home') return null;

  return (
    <div className="pointer-events-auto absolute top-11 left-2 right-2 z-10 flex items-center justify-between gap-1.5 bg-[#fffdf9]/88 backdrop-blur-sm border border-[#e2d4c0] rounded-full px-2.5 py-1 shadow-sm font-sans">
      <div className="flex items-center gap-1.5 flex-1 min-w-0">
        <span className="text-[10px] font-bold text-[#b85d67] shrink-0">✨ 협동 축복</span>
        <div className="flex-1 h-2 rounded-full bg-[#efe4d4] overflow-hidden border border-[#e2d4c0] min-w-[48px]">
          <div
            className="h-full bg-gradient-to-r from-[#d97b84] via-[#e69ca4] to-[#d4af37] transition-all duration-300"
            style={{ width: `${gaugePct}%` }}
          />
        </div>
        <span className="text-[9px] font-bold text-[#7d6e65] shrink-0">
          {blessingGauge}/{maxGauge}
        </span>
      </div>
      <button
        type="button"
        onClick={onStartDropEvent}
        title="현재 광장에 실시간 부케·반지 줍기 미니게임을 시작합니다"
        className="px-2 py-0.5 rounded-full bg-[#fcf0f1] hover:bg-[#f9dfe2] border border-[#d97b84] text-[#b85d67] text-[9px] font-bold shrink-0 active:scale-95 transition-transform"
      >
        💐 이벤트 열기
      </button>
    </div>
  );
};

interface RemotePlayerActionCardProps {
  target: {
    id: string;
    nickname: string;
    avatar: keyof typeof GUEST_SPRITES;
  };
  onInteract: (targetId: string, kind: SocialInteractKind) => void;
  onClose: () => void;
}

export const RemotePlayerActionCard: React.FC<RemotePlayerActionCardProps> = ({
  target,
  onInteract,
  onClose,
}) => {
  const spriteMeta = GUEST_SPRITES[target.avatar] || GUEST_SPRITES.mage;
  return (
    <div
      onClick={(e) => e.stopPropagation()}
      className="absolute inset-x-2.5 bottom-2.5 z-20 bg-[#fffdf9]/96 backdrop-blur-sm border-2 border-[#6b9071] rounded-2xl p-2.5 shadow-xl space-y-2 animate-fadeIn font-sans"
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <img
            src={spriteMeta.portrait}
            alt={target.nickname}
            className="w-9 h-9 rounded-full object-cover border-2 border-[#6b9071] bg-[#edf7ef] shrink-0"
          />
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <span className="inline-block w-2 h-2 rounded-full bg-[#2fa84f] shrink-0" />
              <span className="text-xs font-bold text-[#3b2f2f] truncate">{target.nickname}</span>
              <span className="text-[9px] px-1.5 py-0.5 rounded-full bg-[#edf7ef] text-[#2f5236] font-bold shrink-0">
                LIVE 하객
              </span>
            </div>
            <div className="text-[10px] text-[#7d6e65]">
              지금 함께 웨딩 빌리지를 산책 중이에요!
            </div>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="p-1 rounded-full bg-[#faf5ec] hover:bg-[#f3e9d8] text-[#7d6e65]"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>

      <div className="grid grid-cols-3 gap-1.5">
        <button
          type="button"
          onClick={() => onInteract(target.id, 'wave')}
          className="py-1.5 px-2 rounded-lg bg-[#fffdf9] hover:bg-[#edf7ef] border border-[#a3bfa8] text-[11px] font-bold text-[#3b2f2f] active:scale-95 transition-all"
        >
          👋 인사하기
        </button>
        <button
          type="button"
          onClick={() => onInteract(target.id, 'highfive')}
          className="py-1.5 px-2 rounded-lg bg-[#fcf0f1] hover:bg-[#f9dfe2] border border-[#d97b84] text-[11px] font-bold text-[#b85d67] active:scale-95 transition-all"
        >
          🙌 하이파이브
        </button>
        <button
          type="button"
          onClick={() => onInteract(target.id, 'flower')}
          className="py-1.5 px-2 rounded-lg bg-[#fff8e7] hover:bg-[#faefd4] border border-[#d4af37] text-[11px] font-bold text-[#8a6220] active:scale-95 transition-all"
        >
          💐 꽃 선물
        </button>
      </div>
    </div>
  );
};

interface DropEventResultBannerProps {
  mapId: GardenMapId;
  rankings: DropRankingEntry[];
  onClose: () => void;
}

export const DropEventResultBanner: React.FC<DropEventResultBannerProps> = ({
  mapId,
  rankings,
  onClose,
}) => {
  const mapInfo = GARDEN_MAPS[mapId];
  return (
    <div className="pointer-events-auto absolute top-14 inset-x-3 z-20 bg-[#fffdf9]/96 backdrop-blur-sm border-2 border-[#d4af37] rounded-2xl p-3 shadow-xl font-sans animate-fadeIn">
      <div className="flex items-center justify-between gap-2 mb-1.5">
        <div className="flex items-center gap-1.5 text-xs font-bold text-[#3b2f2f]">
          <Trophy className="w-4 h-4 text-[#d4af37]" />
          <span>{mapInfo.icon} 광장 부케·반지 이벤트 결과</span>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="p-0.5 rounded-full text-[#8c7a70] hover:text-[#3b2f2f]"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>
      {rankings.length === 0 ? (
        <div className="text-[11px] text-[#7d6e65] py-1">
          아쉽게도 획득한 하객이 없었어요. 다음 이벤트에 도전해 보세요!
        </div>
      ) : (
        <div className="space-y-1">
          {rankings.slice(0, 3).map((r, idx) => (
            <div
              key={r.id}
              className="flex items-center justify-between bg-[#faf5ec] border border-[#e6d5b8] rounded-lg px-2.5 py-1 text-[11px]"
            >
              <span className="font-bold text-[#3b2f2f] truncate">
                {idx === 0 ? '🥇' : idx === 1 ? '🥈' : '🥉'} {r.nickname}
              </span>
              <span className="font-extrabold text-[#b85d67] shrink-0">{r.score}점</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

interface QuickChatBarProps {
  disabled: boolean;
  onSendChat: (text: string) => void;
}

export const QuickChatBar: React.FC<QuickChatBarProps> = ({ disabled, onSendChat }) => {
  const [openInput, setOpenInput] = useState(false);
  const [draft, setDraft] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = draft.trim();
    if (!trimmed) return;
    onSendChat(trimmed);
    setDraft('');
    setOpenInput(false);
  };

  if (openInput) {
    return (
      <form
        onSubmit={handleSubmit}
        className="flex items-center gap-1.5 pt-1 border-t border-[#efe6d8]"
      >
        <input
          type="text"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          maxLength={40}
          autoFocus
          placeholder="광장 말풍선 메시지 입력 (최대 40자)..."
          className="flex-1 min-w-0 px-2.5 py-1 rounded-full bg-[#faf5ec] border border-[#d4b48c] focus:border-[#d97b84] focus:outline-none text-xs text-[#3b2f2f]"
        />
        <button
          type="submit"
          disabled={!draft.trim()}
          className="px-2.5 py-1 rounded-full bg-[#d97b84] disabled:opacity-40 text-white text-[11px] font-bold flex items-center gap-1 shrink-0"
        >
          <Send className="w-3 h-3" />
          <span>전송</span>
        </button>
        <button
          type="button"
          onClick={() => setOpenInput(false)}
          className="p-1 rounded-full bg-[#faf5ec] text-[#7d6e65] shrink-0"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </form>
    );
  }

  return (
    <div className="pt-1 border-t border-[#efe6d8] flex items-center gap-1 overflow-x-auto no-scrollbar">
      <button
        type="button"
        onClick={() => setOpenInput(true)}
        disabled={disabled}
        className="px-2 py-0.5 rounded-full bg-[#edf7ef] hover:bg-[#dff1e3] disabled:opacity-50 border border-[#6b9071] text-[#2f5236] text-[10px] font-bold shrink-0 flex items-center gap-1 active:scale-95"
      >
        <MessageCircle className="w-3 h-3 shrink-0" />
        <span>말풍선 채팅</span>
      </button>
      {QUICK_CHAT_PRESETS.map((preset) => (
        <button
          key={preset}
          type="button"
          disabled={disabled}
          onClick={() => onSendChat(preset)}
          className="px-2 py-0.5 rounded-full bg-[#faf5ec] hover:bg-[#fcf0f1] disabled:opacity-50 border border-[#e2d4c0] hover:border-[#d97b84] text-[#4a3b32] text-[10px] font-medium shrink-0 active:scale-95 transition-colors"
        >
          {preset}
        </button>
      ))}
    </div>
  );
};

interface OnlineRosterModalProps {
  status: MultiplayerStatus;
  enabled: boolean;
  selfId: string | null;
  currentMapId: GardenMapId;
  counts: RoomCounts;
  roster: RoomRosterEntry[];
  onToggleEnabled: () => void;
  onJumpToMap: (mapId: GardenMapId) => void;
  onStartDropEvent: () => void;
  onClose: () => void;
}

export const OnlineRosterModal: React.FC<OnlineRosterModalProps> = ({
  status,
  enabled,
  selfId,
  currentMapId,
  counts,
  roster,
  onToggleEnabled,
  onJumpToMap,
  onStartDropEvent,
  onClose,
}) => {
  useEscapeKey(true, onClose);

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 bg-black/45 backdrop-blur-xs flex items-end sm:items-center justify-center p-2 sm:p-4 font-sans"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md bg-[#fffdf9] border-2 border-[#c59b6d] rounded-2xl shadow-2xl overflow-hidden animate-fadeIn"
      >
        <div className="px-4 py-3 bg-[#faf5ec] border-b border-[#e6d5b8] flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Users className="w-4 h-4 text-[#6b9071]" />
            <div>
              <div className="text-sm font-bold text-[#3b2f2f]">실시간 웨딩 광장 (LIVE)</div>
              <div className="text-[11px] text-[#7d6e65]">
                {status === 'connected'
                  ? `전체 ${Math.max(1, counts.total)}명 접속 중 · 공용 광장 ${counts.publicTotal}명`
                  : status === 'solo'
                  ? '솔로 모드(혼자 산책하기) 활성화됨'
                  : '실시간 서버 연결 대기 중 (싱글플레이 정상 작동)'}
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-full bg-[#fffdf9] hover:bg-[#f3e9d8] text-[#7d6e65]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-3.5 space-y-3 max-h-[65vh] overflow-y-auto">
          {/* Multiplayer ON/OFF Toggle */}
          <div className="flex items-center justify-between gap-2 bg-[#faf5ec] border border-[#e6d5b8] rounded-xl px-3 py-2">
            <div className="flex items-center gap-2 min-w-0">
              {enabled ? (
                <Wifi className="w-4 h-4 text-[#2fa84f] shrink-0" />
              ) : (
                <WifiOff className="w-4 h-4 text-[#8c7a70] shrink-0" />
              )}
              <div className="min-w-0">
                <div className="text-xs font-bold text-[#3b2f2f]">
                  {enabled ? '실시간 멀티플레이 ON' : '솔로 산책 모드 ON'}
                </div>
                <div className="text-[10px] text-[#7d6e65]">
                  {enabled
                    ? '같은 공용 구역의 하객들과 실시간으로 만납니다'
                    : '다른 접속자를 숨기고 조용히 청첩장을 둘러봅니다'}
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={onToggleEnabled}
              className={`px-2.5 py-1 rounded-full text-[11px] font-bold shrink-0 border transition-colors ${
                enabled
                  ? 'bg-[#edf7ef] border-[#6b9071] text-[#2f5236]'
                  : 'bg-[#fffdf9] border-[#c59b6d] text-[#5c4d47]'
              }`}
            >
              {enabled ? '솔로로 전환' : 'LIVE 켜기'}
            </button>
          </div>

          {/* Home private notice & quick jump */}
          {currentMapId === 'home' && enabled && (
            <div className="bg-[#fcf0f1] border border-[#e2a3a9] rounded-xl p-2.5 flex items-center justify-between gap-2">
              <div className="text-[11px] text-[#5c3a42] leading-snug">
                🏠 <strong>우리 집</strong>은 나만의 출발 공간이에요. <strong>웨딩 가든</strong>으로 이동하면 다른 하객들과 실시간으로 만날 수 있어요!
              </div>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onJumpToMap('garden');
                }}
                className="px-2.5 py-1.5 rounded-lg bg-[#d97b84] hover:bg-[#c56871] text-white text-[11px] font-bold shrink-0"
              >
                가든 가기 ▶
              </button>
            </div>
          )}

          {/* Quick Bouquet Drop Trigger */}
          {status === 'connected' && (
            <button
              type="button"
              onClick={() => {
                onStartDropEvent();
                onClose();
              }}
              className="w-full py-2 px-3 rounded-xl bg-gradient-to-r from-[#d97b84] to-[#c98b5b] hover:opacity-95 text-white text-xs font-bold flex items-center justify-center gap-1.5 shadow-sm active:scale-98"
            >
              <span>💐</span>
              <span>지금 광장에 부케·반지 줍기 이벤트 열기!</span>
            </button>
          )}

          {/* Active Roster */}
          <div className="space-y-1.5">
            <div className="text-[11px] font-bold text-[#7d6e65]">
              공용 광장 접속 하객 ({roster.length}명)
            </div>
            {roster.length === 0 ? (
              <div className="text-center py-5 bg-[#faf5ec] rounded-xl border border-dashed border-[#d4b48c] text-xs text-[#8c7a70]">
                아직 공용 구역에 접속한 다른 하객이 없어요.
                <br />
                웨딩 가든이나 채플에서 먼저 하객들을 맞이해 보세요! 🌸
              </div>
            ) : (
              <div className="space-y-1.5">
                {roster.map((entry) => {
                  const mapInfo = GARDEN_MAPS[entry.mapId];
                  const spriteMeta = GUEST_SPRITES[entry.avatar] || GUEST_SPRITES.mage;
                  const isMe = entry.id === selfId;
                  return (
                    <div
                      key={entry.id}
                      className="flex items-center justify-between gap-2 bg-[#faf5ec] border border-[#e6d5b8] rounded-xl px-2.5 py-1.5"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <img
                          src={spriteMeta.portrait}
                          alt={entry.nickname}
                          className="w-7 h-7 rounded-full object-cover border border-[#6b9071] bg-white shrink-0"
                        />
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-[#3b2f2f] truncate flex items-center gap-1">
                            <span className="inline-block w-1.5 h-1.5 rounded-full bg-[#2fa84f]" />
                            <span>{entry.nickname}</span>
                            {isMe && (
                              <span className="text-[9px] px-1 rounded bg-[#d97b84] text-white">
                                나
                              </span>
                            )}
                          </div>
                          <div className="text-[10px] text-[#7d6e65] truncate">
                            {mapInfo.icon} {mapInfo.tabLabel}
                          </div>
                        </div>
                      </div>
                      {!isMe && entry.mapId !== currentMapId && (
                        <button
                          type="button"
                          onClick={() => {
                            onClose();
                            onJumpToMap(entry.mapId);
                          }}
                          className="px-2 py-1 rounded-lg bg-[#fffdf9] hover:bg-[#edf7ef] border border-[#6b9071] text-[#2f5236] text-[10px] font-bold flex items-center gap-0.5 shrink-0"
                        >
                          <Navigation className="w-2.5 h-2.5" />
                          <span>따라가기</span>
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
