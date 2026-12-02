import React, { useState, useRef, useEffect } from 'react';
import { Phone, MessageSquare, Heart, Sparkles, Copy, Check } from 'lucide-react';
import { WeddingConfig } from '../../data/weddingConfig';
import { GroomSprite, BrideSprite, PetCatSprite, PixelHeart } from '../PixelSprites';
import { soundEngine } from '../../utils/soundEngine';
import { fillCoupleText } from '../../utils/coupleText';
import { cleanPhoneForHref } from '../../utils/phone';
import { copyTextToClipboard } from '../../utils/clipboard';
import { showToast } from '../../utils/toast';

interface StorySectionProps {
  config: WeddingConfig;
  initialSide?: 'groom' | 'bride';
}

export const StorySection: React.FC<StorySectionProps> = ({
  config,
  initialSide = 'groom',
}) => {
  const [showContacts, setShowContacts] = useState(false);
  const [copiedPhoneKey, setCopiedPhoneKey] = useState<string | null>(null);
  const copyTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current) window.clearTimeout(copyTimerRef.current);
    };
  }, []);

  const handleCopyPhone = async (label: string, phone: string, key: string) => {
    soundEngine.playCoin();
    await copyTextToClipboard(phone.trim());
    setCopiedPhoneKey(key);
    showToast(`${label} 연락처가 복사되었습니다`);
    if (copyTimerRef.current) window.clearTimeout(copyTimerRef.current);
    copyTimerRef.current = window.setTimeout(() => {
      setCopiedPhoneKey((prev) => (prev === key ? null : prev));
    }, 3000);
  };

  const orderedContactGroups =
    initialSide === 'bride'
      ? (['bride', 'groom'] as const)
      : (['groom', 'bride'] as const);

  return (
    <div className="space-y-6">
      {/* Main Invitation Letter Card */}
      <div className="pixel-card p-6 sm:p-8 text-center bg-[#fffdf9]">
        <div className="text-[11px] tracking-[0.25em] text-[#c59b6d] font-engSerif uppercase mb-2">
          INVITATION
        </div>
        <div className="w-8 h-[1px] bg-[#d4b48c] mx-auto mb-5" />

        <h3 className="text-base sm:text-lg font-bold text-[#3b2f2f] leading-relaxed mb-6 break-keep">
          “{config.invitationMessage.headline}”
        </h3>

        <div className="space-y-4 text-[13px] sm:text-sm leading-7 text-[#5c4d47] font-serif">
          {config.invitationMessage.paragraphs.map((p, idx) => (
            <p key={idx} className="break-keep">
              {p}
            </p>
          ))}
        </div>

        {/* Parents & Couple Names in Authentic Korean Wedding Format */}
        <div className="mt-8 pt-6 border-t border-[#efe6d8] flex flex-col items-center gap-2.5 text-sm text-[#3b2f2f]">
          {orderedContactGroups.map((group) => {
            const person = group === 'groom' ? config.groom : config.bride;
            return (
              <div key={group} className="flex items-center gap-2">
                <span className="font-bold tracking-wide">
                  {person.fatherName} · {person.motherName}
                </span>
                <span className="text-xs text-[#8c7a70]">의 {person.relation}</span>
                <span className="font-bold text-base text-[#3b2f2f] ml-1">
                  {person.name}
                </span>
              </div>
            );
          })}
        </div>

        {/* Contact Accordion Trigger */}
        <div className="mt-6">
          <button
            onClick={() => {
              soundEngine.playSelect();
              setShowContacts(!showContacts);
            }}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full border border-[#d4b48c] bg-[#faf5ec] hover:bg-[#f3e9d8] text-xs font-sans font-medium text-[#5c4d47] transition-colors"
          >
            <Phone className="w-3.5 h-3.5 text-[#c59b6d]" />
            <span>{showContacts ? '혼주 및 신랑·신부 연락처 닫기 ▲' : '신랑·신부 및 혼주에게 연락하기 ▼'}</span>
          </button>
        </div>

        {showContacts && (
          <div className="mt-4 pt-4 border-t border-[#efe6d8] grid grid-cols-1 sm:grid-cols-2 gap-3 text-left font-sans animate-fadeIn">
            {orderedContactGroups.map((group) => {
              const isGroom = group === 'groom';
              const contacts = isGroom
                ? [
                    { label: `신랑 ${config.groom.fullName}`, phone: config.groom.phone },
                    { label: `아버지 ${config.groom.fatherName}`, phone: config.groom.fatherPhone },
                    { label: `어머니 ${config.groom.motherName}`, phone: config.groom.motherPhone },
                  ]
                : [
                    { label: `신부 ${config.bride.fullName}`, phone: config.bride.phone },
                    { label: `아버지 ${config.bride.fatherName}`, phone: config.bride.fatherPhone },
                    { label: `어머니 ${config.bride.motherName}`, phone: config.bride.motherPhone },
                  ];

              return (
                <div
                  key={group}
                  className="bg-[#faf5ec] p-3.5 rounded-lg border border-[#e6d5b8] space-y-2"
                >
                  <div
                    className={`text-xs font-bold mb-1 ${
                      isGroom ? 'text-[#5c4d47]' : 'text-[#b85d67]'
                    }`}
                  >
                    {isGroom ? '신랑측 연락처' : '신부측 연락처'}
                  </div>
                  {contacts.map((c, i) => {
                    const cleanHref = cleanPhoneForHref(c.phone);
                    return (
                      <div
                        key={i}
                        className="flex flex-col gap-2 text-xs bg-[#fffdf9] px-3 py-2.5 rounded-lg border border-[#efe6d8]"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[#3b2f2f] font-bold">
                            {c.label}
                          </span>
                          {!cleanHref && (
                            <span className="text-[10px] text-[#9c897e] shrink-0">
                              연락처 확인 중
                            </span>
                          )}
                        </div>
                        {cleanHref && (
                          <div className="grid grid-cols-3 gap-1.5">
                            <a
                              href={`tel:${cleanHref}`}
                              onClick={() => soundEngine.playBlip()}
                              className="min-h-[36px] px-2 py-1.5 rounded-lg bg-[#edf3ee] text-[#4d6b53] hover:opacity-85 flex items-center justify-center gap-1 text-[11px] font-bold"
                              title="전화 걸기"
                            >
                              <Phone className="w-3 h-3 shrink-0" />
                              <span>전화</span>
                            </a>
                            <a
                              href={`sms:${cleanHref}`}
                              onClick={() => soundEngine.playBlip()}
                              className="min-h-[36px] px-2 py-1.5 rounded-lg bg-[#f9ebea] text-[#b85d67] hover:opacity-85 flex items-center justify-center gap-1 text-[11px] font-bold"
                              title="문자 보내기"
                            >
                              <MessageSquare className="w-3 h-3 shrink-0" />
                              <span>문자</span>
                            </a>
                            <button
                              type="button"
                              onClick={() =>
                                handleCopyPhone(c.label, c.phone, `${group}-${i}`)
                              }
                              className="min-h-[36px] px-2 py-1.5 rounded-lg bg-[#faf5ec] text-[#5c4d47] border border-[#e2d4c0] hover:bg-[#f3e9d8] flex items-center justify-center gap-1 text-[11px] font-bold"
                              title="번호 복사"
                              aria-label={`${c.label} 번호 복사`}
                            >
                              {copiedPhoneKey === `${group}-${i}` ? (
                                <Check className="w-3 h-3 text-[#4d6b53] shrink-0" />
                              ) : (
                                <Copy className="w-3 h-3 text-[#8c7a70] shrink-0" />
                              )}
                              <span>{copiedPhoneKey === `${group}-${i}` ? '복사됨' : '복사'}</span>
                            </button>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Groom & Bride Charming Pixel Portrait Cards */}
      <div className="pixel-card p-5 sm:p-6 bg-[#fffdf9]">
        <div className="text-center mb-5">
          <div className="text-[11px] tracking-[0.2em] text-[#c59b6d] font-engSerif uppercase">
            BRIDE & GROOM
          </div>
          <h4 className="text-base font-bold text-[#3b2f2f] mt-1">
            신랑 · 신부 소개
          </h4>
        </div>

        <div className="grid grid-cols-2 gap-2.5 sm:gap-4">
          {/* Groom Card */}
          <div
            style={{ order: initialSide === 'bride' ? 2 : 1 }}
            className="bg-[#faf5ec] border border-[#e6d5b8] rounded-xl p-3 sm:p-4 flex flex-col items-center text-center"
          >
            <div className="w-24 h-28 sm:w-32 sm:h-36 rounded-t-full rounded-b-2xl bg-gradient-to-b from-[#fffdf9] to-[#f4ece0] border border-[#d4b48c] flex items-end justify-center pt-2 mb-2.5 shadow-sm overflow-hidden">
              <GroomSprite size={108} variant="portrait" bounce className="w-full h-full" />
            </div>
            <span className="text-[10px] sm:text-[11px] text-[#6b9071] font-sans font-semibold leading-tight break-keep">
              GROOM · {config.groom.jobClass}
            </span>
            <div className="text-sm sm:text-base font-bold text-[#3b2f2f] mt-0.5">
              신랑 {config.groom.fullName}
            </div>
            <div className="text-[11px] sm:text-xs text-[#7d6e65] mt-1 font-sans break-keep leading-snug">
              {config.groom.mbti}
            </div>
            <p className="mt-2.5 text-[11px] sm:text-xs text-[#5c4d47] italic bg-[#fffdf9] p-2 sm:p-2.5 rounded-lg border border-[#efe6d8] w-full break-keep leading-relaxed flex-1 flex items-center justify-center">
              {fillCoupleText(config.groom.quote, config)}
            </p>
          </div>

          {/* Bride Card */}
          <div
            style={{ order: initialSide === 'bride' ? 1 : 2 }}
            className="bg-[#fcf5f5] border border-[#ebd2d4] rounded-xl p-3 sm:p-4 flex flex-col items-center text-center"
          >
            <div className="w-24 h-28 sm:w-32 sm:h-36 rounded-t-full rounded-b-2xl bg-gradient-to-b from-[#fffdf9] to-[#fae8eb] border border-[#e2a3a9] flex items-end justify-center pt-2 mb-2.5 shadow-sm overflow-hidden">
              <BrideSprite size={108} variant="portrait" bounce className="w-full h-full" />
            </div>
            <span className="text-[10px] sm:text-[11px] text-[#d97b84] font-sans font-semibold leading-tight break-keep">
              BRIDE · {config.bride.jobClass}
            </span>
            <div className="text-sm sm:text-base font-bold text-[#3b2f2f] mt-0.5">
              신부 {config.bride.fullName}
            </div>
            <div className="text-[11px] sm:text-xs text-[#7d6e65] mt-1 font-sans break-keep leading-snug">
              {config.bride.mbti}
            </div>
            <p className="mt-2.5 text-[11px] sm:text-xs text-[#5c4d47] italic bg-[#fffdf9] p-2 sm:p-2.5 rounded-lg border border-[#f5e1e3] w-full break-keep leading-relaxed flex-1 flex items-center justify-center">
              {fillCoupleText(config.bride.quote, config)}
            </p>
          </div>
        </div>

        {/* Little Pet Companion Note (Cream & Kkomi Bichon Mother & Daughter) */}
        <div className="mt-4 bg-[#faf5ec] border border-[#e6d5b8] rounded-xl p-3.5 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="px-2 py-1 rounded-2xl bg-[#fffdf9] border border-[#d4b48c] flex items-center justify-center shrink-0">
              <PetCatSprite size={44} />
            </div>
            <div className="text-left">
              <div className="text-xs font-bold text-[#3b2f2f]">
                🐶 반려견 {config.pet.name} · {config.pet.title}
              </div>
              <div className="text-[11px] text-[#7d6e65] font-sans mt-0.5">
                복슬복슬 엄마 강아지 ‘크림’이와 애교쟁이 딸 ‘꼬미’가 정원에서 하객분들을 맞이합니다.
              </div>
            </div>
          </div>
          <PixelHeart size={16} />
        </div>
      </div>

      {/* Our Seasons Timeline */}
      <div className="pixel-card p-5 sm:p-6 bg-[#fffdf9]">
        <div className="text-center mb-5">
          <div className="text-[11px] tracking-[0.2em] text-[#c59b6d] font-engSerif uppercase">
            OUR STORY
          </div>
          <h4 className="text-base font-bold text-[#3b2f2f] mt-1 flex items-center justify-center gap-1.5">
            <Sparkles className="w-4 h-4 text-[#c59b6d]" />
            <span>우리가 함께 걸어온 사계절</span>
          </h4>
        </div>

        <div className="space-y-4 relative before:absolute before:top-4 before:bottom-4 before:left-3.5 before:w-[1.5px] before:bg-[#d4b48c]">
          {config.storyLog.map((item, idx) => {
            const seasonEmoji = /여름/.test(item.chapter)
              ? '☀️'
              : /가을/.test(item.chapter)
              ? '🍁'
              : /겨울/.test(item.chapter)
              ? '❄️'
              : idx === config.storyLog.length - 1
              ? '💐'
              : '🌸';
            return (
              <div key={idx} className="relative pl-9">
                <div
                  aria-hidden="true"
                  className="absolute left-0.5 top-2.5 w-6 h-6 rounded-full bg-[#fffdf9] border-2 border-[#d97b84] flex items-center justify-center text-[11px] shadow-sm"
                >
                  {seasonEmoji}
                </div>
                <div className="bg-[#faf5ec] border border-[#e6d5b8] rounded-xl p-3.5">
                  <div className="flex items-center justify-between gap-2 flex-wrap mb-1 font-sans">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="text-[11px] font-bold text-[#d97b84]">
                        {item.chapter}
                      </span>
                      {item.badge && (
                        <span className="text-[9px] font-bold tracking-wider px-1.5 py-0.5 rounded-full bg-[#fffdf9] border border-[#e2d4c0] text-[#9c897e] uppercase">
                          {item.badge}
                        </span>
                      )}
                    </div>
                    <span className="text-xs text-[#8c7a70] font-medium tabular-nums">
                      {item.date}
                    </span>
                  </div>
                  <div className="text-sm font-bold text-[#3b2f2f] mb-1 break-keep">
                    {item.title}
                  </div>
                  <p className="text-xs text-[#5c4d47] leading-relaxed break-keep">
                    {item.desc}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
