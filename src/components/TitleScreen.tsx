import React from 'react';
import { ChevronRight } from 'lucide-react';
import { WeddingConfig } from '../data/weddingConfig';
import {
  GroomSprite,
  BrideSprite,
  PetCatSprite,
  PixelHeart,
  PixelRing,
  PIXEL_ASSETS,
} from './PixelSprites';
import { soundEngine } from '../utils/soundEngine';
import { CoupleSide, useCoupleOrder } from '../utils/coupleOrder';

interface TitleScreenProps {
  config: WeddingConfig;
  onSelectEntry: (mode: 'classic' | 'parents', side: CoupleSide) => void;
  onSecretTap?: () => void;
}

export const TitleScreen: React.FC<TitleScreenProps> = ({
  config,
  onSelectEntry,
  onSecretTap,
}) => {
  const { primary, sides, pair } = useCoupleOrder();
  const [firstName, secondName] = pair(config.groom.fullName, config.bride.fullName);
  const groomOrder = primary === 'bride' ? 3 : 1;
  const brideOrder = primary === 'bride' ? 1 : 3;

  const parentOptions: Record<
    CoupleSide,
    {
      title: string;
      parentsLine: string;
      buttonClass: string;
      pillClass: string;
      subTextClass: string;
      arrowWrapClass: string;
    }
  > = {
    groom: {
      title: '신랑측 어르신용',
      parentsLine: `혼주 ${config.groom.fatherName} · ${config.groom.motherName}님 지인`,
      buttonClass:
        'bg-[#3b2f2f] hover:bg-[#2a2121] text-[#fffdf9] border-[#2a2121]',
      pillClass: 'bg-[#f5e7d0] text-[#2d221e]',
      subTextClass: 'text-[#e8dcd0]',
      arrowWrapClass: 'bg-white/15 text-[#fffdf9]',
    },
    bride: {
      title: '신부측 어르신용',
      parentsLine: `혼주 ${config.bride.fatherName} · ${config.bride.motherName}님 지인`,
      buttonClass:
        'bg-[#b85660] hover:bg-[#a24751] text-white border-[#9e454f]',
      pillClass: 'bg-[#fffdf9] text-[#9e3f49]',
      subTextClass: 'text-[#fde8ea]',
      arrowWrapClass: 'bg-white/20 text-white',
    },
  };

  const friendOptions: Record<
    CoupleSide,
    {
      badge: string;
      title: string;
      subtitle: string;
      buttonClass: string;
      badgeClass: string;
    }
  > = {
    groom: {
      badge: '신랑 지인용',
      title: `${config.groom.fullName} 지인`,
      subtitle: '모바일 청첩장 보기',
      buttonClass:
        'bg-[#faf5ec] hover:bg-[#f2e8d8] text-[#2d221e] border-[#cbb79b]',
      badgeClass: 'bg-[#3b2f2f]/10 text-[#3b2f2f]',
    },
    bride: {
      badge: '신부 지인용',
      title: `${config.bride.fullName} 지인`,
      subtitle: '모바일 청첩장 보기',
      buttonClass:
        'bg-[#fcf4f5] hover:bg-[#f8e6e8] text-[#2d221e] border-[#dfb0b6]',
      badgeClass: 'bg-[#b85660]/15 text-[#a24751]',
    },
  };

  return (
    <div className="pixel-card px-4 py-5 sm:px-6 sm:py-6 bg-[#fffdf9] text-center relative overflow-hidden animate-fadeIn">
      {/* Compact Editorial Header */}
      <div className="space-y-0.5 mb-2.5">
        <div className="text-[11px] tracking-[0.3em] text-[#c59b6d] font-engSerif uppercase">
          WEDDING INVITATION
        </div>
        <div className="text-xs text-[#8c7a70] font-engSerif italic">
          {config.wedding.year}. {String(config.wedding.month).padStart(2, '0')}.{' '}
          {String(config.wedding.day).padStart(2, '0')} · {config.wedding.timeDisplay}
        </div>
      </div>

      {/* Compact Arched Bridal Cover Frame (Tuned so enlarged senior cards + 4 buttons fit above-the-fold) */}
      <div className="relative mx-auto max-w-[156px] sm:max-w-[180px] aspect-[4/3.3] rounded-t-full rounded-b-2xl border-2 border-[#d4b48c] bg-[#faf5ec] p-1 shadow-sm overflow-hidden">
        <div className="relative w-full h-full rounded-t-full rounded-b-xl overflow-hidden bg-[#f3ede2]">
          <img
            src={PIXEL_ASSETS.weddingCover}
            alt={`${firstName} ♥ ${secondName} 웨딩 표지`}
            className="w-full h-full object-cover object-center"
          />
        </div>
      </div>

      {/* Couple Portrait Badge overlapping arch */}
      <div className="relative z-10 -mt-4 flex justify-center">
        <div className="bg-[#fffdf9] border border-[#e6d5b8] rounded-full py-0.5 px-2.5 flex items-center justify-center gap-1.5 shadow-sm">
          <div
            style={{ order: groomOrder }}
            className="w-8 h-8 rounded-full bg-[#faf5ec] border border-[#d4b48c] overflow-hidden flex items-center justify-center shrink-0"
          >
            <GroomSprite size={32} variant="portrait" bounce />
          </div>
          <div style={{ order: 2 }} className="flex flex-col items-center">
            <PixelRing size={14} />
            <PixelHeart size={9} color="#d97b84" className="mt-0.5" />
          </div>
          <div
            style={{ order: brideOrder }}
            className="w-8 h-8 rounded-full bg-[#fcf5f5] border border-[#e2a3a9] overflow-hidden flex items-center justify-center shrink-0"
          >
            <BrideSprite size={32} variant="portrait" bounce />
          </div>
          <div style={{ order: 4 }} className="-ml-0.5">
            <PetCatSprite size={22} />
          </div>
        </div>
      </div>

      {/* Couple Names & Compact Date/Venue */}
      <div
        onClick={onSecretTap}
        className="mt-2.5 space-y-0.5 select-none"
      >
        <h1 className="text-lg sm:text-xl font-bold tracking-[0.16em] text-[#3b2f2f]">
          {firstName}{' '}
          <span className="text-[#d97b84] text-sm align-middle mx-1">♥</span>{' '}
          {secondName}
        </h1>
        <p className="text-xs text-[#6e5d53] font-sans">
          {config.wedding.dateDisplay} {config.wedding.timeDisplay}
        </p>
        <p className="text-[11px] text-[#8c7a70] font-sans">
          {config.wedding.venueName} · {config.wedding.hallName}
        </p>
      </div>

      <div className="my-3.5 border-t border-[#efe6d8]" />

      {/* 4 Tailored Audience Buttons: Parents/Elders First with High-Contrast Primary Emphasis */}
      <div className="space-y-3 font-sans text-left">
        {/* Priority 1: Groom / Bride Parents & Elders (Top, High-Contrast Large Typography Cards) */}
        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2 px-0.5">
            <span className="text-[15px] sm:text-base font-extrabold text-[#3b2f2f]">
              큰글씨 청첩장 · 어르신용
            </span>
            <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-[#fcf0f1] text-[#b85660] border border-[#ebd2d4] shrink-0">
              보기 쉬운 화면
            </span>
          </div>

          {sides.map((side) => {
            const opt = parentOptions[side];
            return (
              <button
                key={`parent-${side}`}
                type="button"
                onClick={() => {
                  soundEngine.playSelect();
                  onSelectEntry('parents', side);
                }}
                className={`w-full min-h-[76px] rounded-2xl border-2 px-4 py-4 flex items-center justify-between gap-2.5 shadow-md transition-all active:scale-[0.99] ${opt.buttonClass}`}
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-[19px] sm:text-[21px] font-extrabold leading-snug tracking-tight">
                      {opt.title}
                    </span>
                    <span
                      className={`text-[13px] font-extrabold px-2.5 py-0.5 rounded-full shrink-0 ${opt.pillClass}`}
                    >
                      큰글씨
                    </span>
                  </div>
                  <div className={`text-[15px] sm:text-base font-semibold mt-1 truncate ${opt.subTextClass}`}>
                    {opt.parentsLine}
                  </div>
                </div>
                <span
                  aria-hidden="true"
                  className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 ${opt.arrowWrapClass}`}
                >
                  <ChevronRight className="w-5 h-5" />
                </span>
              </button>
            );
          })}
        </div>

        {/* Priority 2: Groom / Bride Friends (Clean Secondary 2-Column Grid) */}
        <div className="space-y-1.5 pt-1 border-t border-[#efe6d8]">
          <div className="text-[11px] font-bold text-[#7d6e65] text-center">
            신랑 · 신부 지인용 모바일 청첩장
          </div>
          <div className="grid grid-cols-2 gap-2">
            {sides.map((side) => {
              const opt = friendOptions[side];
              return (
                <button
                  key={`friend-${side}`}
                  type="button"
                  onClick={() => {
                    soundEngine.playSelect();
                    onSelectEntry('classic', side);
                  }}
                  className={`rounded-xl border px-3 py-2.5 text-center flex flex-col items-center justify-center gap-0.5 shadow-sm transition-all active:scale-[0.98] ${opt.buttonClass}`}
                >
                  <span
                    className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${opt.badgeClass}`}
                  >
                    {opt.badge}
                  </span>
                  <span className="text-sm font-bold mt-0.5">
                    {opt.title}
                  </span>
                  <span className="text-[11px] text-[#6e5d53]">{opt.subtitle}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
