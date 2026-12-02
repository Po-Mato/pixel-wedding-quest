import React, { useState, useEffect, useRef } from 'react';
import {
  Copy,
  Check,
  Heart,
  Sparkles,
  ExternalLink,
  Send,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import { WeddingConfig, BankAccount } from '../../data/weddingConfig';
import { soundEngine } from '../../utils/soundEngine';
import { copyTextToClipboard } from '../../utils/clipboard';
import { fireCelebrationConfetti } from '../../utils/motion';
import { showToast } from '../../utils/toast';
import { openTossTransfer } from '../../utils/navigation';

interface GiftSectionProps {
  config: WeddingConfig;
  initialSide?: 'groom' | 'bride';
}

export const GiftSection: React.FC<GiftSectionProps> = ({
  config,
  initialSide = 'groom',
}) => {
  const [openSides, setOpenSides] = useState<{ groom: boolean; bride: boolean }>({
    groom: false,
    bride: false,
  });
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [copiedSummary, setCopiedSummary] = useState<string | null>(null);
  const copyTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current) window.clearTimeout(copyTimerRef.current);
    };
  }, []);

  const toggleSide = (side: 'groom' | 'bride') => {
    soundEngine.playBlip(side === 'groom' ? 580 : 680);
    setOpenSides((prev) => ({ ...prev, [side]: !prev[side] }));
  };

  const scheduleClearCopied = (key: string) => {
    if (copyTimerRef.current) window.clearTimeout(copyTimerRef.current);
    copyTimerRef.current = window.setTimeout(() => {
      setCopiedKey((prev) => (prev === key ? null : prev));
    }, 6000);
  };

  const handleCopyAccount = async (acc: BankAccount, key: string) => {
    const cleanAccountNumber =
      acc.accountNumber.replace(/[^0-9-]/g, '').trim() || acc.accountNumber.trim();
    if (!cleanAccountNumber) return;

    soundEngine.playCoin();
    await copyTextToClipboard(cleanAccountNumber);
    setCopiedKey(key);
    setCopiedSummary(`${acc.bank} ${cleanAccountNumber} (예금주: ${acc.name})`);
    showToast(`${acc.bank} 계좌번호(${acc.name})가 복사되었습니다`);

    fireCelebrationConfetti({
      particleCount: 28,
      spread: 55,
      origin: { y: 0.75 },
    });

    scheduleClearCopied(key);
  };

  const handleOpenToss = async (acc: BankAccount, key: string) => {
    soundEngine.playCoin();
    const res = await openTossTransfer(acc);
    if (!res) return;
    setCopiedKey(key);
    setCopiedSummary(`${acc.bank} ${res.cleanAccountNumber} (예금주: ${acc.name})`);
    scheduleClearCopied(key);
  };

  const orderedSides: ('groom' | 'bride')[] =
    initialSide === 'bride' ? ['bride', 'groom'] : ['groom', 'bride'];

  return (
    <div className="pixel-card p-5 sm:p-6 bg-[#fffdf9] space-y-4">
      {/* Header */}
      <div className="text-center border-b border-[#efe6d8] pb-4">
        <div className="text-[11px] tracking-[0.25em] text-[#c59b6d] font-engSerif uppercase">
          BLESSING
        </div>
        <h3 className="text-base sm:text-lg font-bold text-[#3b2f2f] mt-1 flex items-center justify-center gap-1.5">
          <Heart className="w-4 h-4 text-[#d97b84]" />
          <span>마음 전하실 곳</span>
        </h3>
        <p className="text-xs text-[#7d6e65] mt-2 leading-relaxed break-keep">
          참석이 어려우신 분들을 위해 감사히 계좌번호를 함께 안내해 드립니다.
          보내주시는 따뜻한 축복의 마음, 평생 소중히 간직하겠습니다.
        </p>
      </div>

      {/* Collapsible Groom / Bride Accordions (Default Closed for Etiquette, Ordered by initialSide) */}
      <div className="space-y-3 font-sans">
        {orderedSides.map((side) => {
          const isGroom = side === 'groom';
          const isOpen = openSides[side];
          const accounts = isGroom
            ? config.accounts.groomSide
            : config.accounts.brideSide;

          return (
            <div
              key={side}
              className={`rounded-xl border overflow-hidden transition-colors ${
                isGroom
                  ? 'border-[#e6d5b8] bg-[#faf5ec]'
                  : 'border-[#ebd2d4] bg-[#fcf5f5]'
              }`}
            >
              <button
                type="button"
                aria-expanded={isOpen}
                onClick={() => toggleSide(side)}
                className="w-full px-4 py-3.5 flex items-center justify-between gap-2 text-left transition-colors hover:opacity-90"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <span
                    className={`w-2 h-2 rounded-full shrink-0 ${
                      isGroom ? 'bg-[#3b2f2f]' : 'bg-[#d97b84]'
                    }`}
                  />
                  <span className="text-xs sm:text-sm font-bold text-[#3b2f2f]">
                    {isGroom ? '신랑측 계좌번호' : '신부측 계좌번호'}
                  </span>
                  <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-[#fffdf9] border border-[#e2d4c0] text-[#7d6e65]">
                    {accounts.length}개
                  </span>
                </div>
                <span
                  className={`text-[11px] font-bold flex items-center gap-1 shrink-0 ${
                    isGroom ? 'text-[#5c4d47]' : 'text-[#b85d67]'
                  }`}
                >
                  <span>{isOpen ? '접기' : '펼쳐보기'}</span>
                  {isOpen ? (
                    <ChevronUp className="w-4 h-4" />
                  ) : (
                    <ChevronDown className="w-4 h-4" />
                  )}
                </span>
              </button>

              {isOpen && (
                <div className="px-3 pb-3 pt-1 space-y-2.5 border-t border-[#efe6d8] animate-fadeIn">
                  {accounts.map((acc, idx) => {
                    const key = `${side}-${idx}`;
                    const isCopied = copiedKey === key;
                    const hasNumber = Boolean(acc.accountNumber?.trim());

                    return (
                      <div
                        key={key}
                        className="bg-[#fffdf9] border border-[#e6d5b8] rounded-xl p-3.5 flex flex-col gap-3"
                      >
                        <div>
                          <div className="flex items-center gap-2 flex-wrap">
                            <span
                              className={`text-[11px] font-bold px-2 py-0.5 rounded-full ${
                                isGroom
                                  ? 'bg-[#e6ebe8] text-[#3b5249]'
                                  : 'bg-[#f9ebea] text-[#b85d67]'
                              }`}
                            >
                              {acc.role}
                            </span>
                            <span className="text-sm font-bold text-[#3b2f2f]">
                              예금주 : {acc.name}
                            </span>
                          </div>

                          {hasNumber ? (
                            <button
                              type="button"
                              onClick={() => handleCopyAccount(acc, key)}
                              title="계좌번호 탭하여 바로 복사"
                              className="mt-2 w-full text-left px-2.5 py-2 rounded-lg bg-[#faf5ec] hover:bg-[#f2e8d8] border border-dashed border-[#d4b48c] flex items-center justify-between gap-2 transition-colors"
                            >
                              <span className="text-xs sm:text-sm text-[#5c4d47] font-medium tracking-wide break-all">
                                {acc.bank} ·{' '}
                                <strong className="text-[#3b2f2f] tabular-nums">
                                  {acc.accountNumber}
                                </strong>
                              </span>
                              <span className="text-[10px] font-bold text-[#8c7a70] shrink-0">
                                {isCopied ? '복사됨 ✓' : '탭 복사'}
                              </span>
                            </button>
                          ) : (
                            <div className="mt-1.5 text-xs text-[#8c7a70]">
                              {acc.bank} · 계좌 정보 불러오는 중
                            </div>
                          )}
                        </div>

                        {hasNumber && (
                          <div
                            className={`grid gap-1.5 w-full ${
                              acc.kakaoPayUrl ? 'grid-cols-3' : 'grid-cols-2'
                            }`}
                          >
                            {acc.kakaoPayUrl && (
                              <a
                                href={acc.kakaoPayUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                onClick={() => soundEngine.playCoin()}
                                className="min-h-[40px] px-2.5 py-2 rounded-lg text-xs font-bold border bg-[#fee500] hover:bg-[#f5dc00] text-[#191919] border-[#dfca00] flex items-center justify-center gap-1 whitespace-nowrap transition-all"
                              >
                                <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                                <span>카카오페이</span>
                              </a>
                            )}

                            <button
                              type="button"
                              onClick={() => handleOpenToss(acc, key)}
                              title="계좌번호 복사 후 토스 앱 송금 화면 열기"
                              className="min-h-[40px] px-2.5 py-2 rounded-lg text-xs font-bold border bg-[#eef4ff] hover:bg-[#dfeaff] text-[#1b64da] border-[#bdd4ff] flex items-center justify-center gap-1 whitespace-nowrap transition-all"
                            >
                              <Send className="w-3 h-3 shrink-0" />
                              <span>토스 송금</span>
                            </button>

                            <button
                              type="button"
                              onClick={() => handleCopyAccount(acc, key)}
                              className={`min-h-[40px] px-2.5 py-2 rounded-lg text-xs font-bold border flex items-center justify-center gap-1 whitespace-nowrap transition-all ${
                                isCopied
                                  ? 'bg-[#6b9071] text-white border-[#587a5e]'
                                  : 'bg-[#fffdf9] hover:bg-[#f3e9d8] text-[#5c4d47] border-[#d4b48c]'
                              }`}
                            >
                              {isCopied ? (
                                <>
                                  <Check className="w-3.5 h-3.5 shrink-0" />
                                  <span>복사됨</span>
                                </>
                              ) : (
                                <>
                                  <Copy className="w-3.5 h-3.5 text-[#c59b6d] shrink-0" />
                                  <span>계좌 복사</span>
                                </>
                              )}
                            </button>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {copiedKey && (
        <div className="bg-[#edf3ee] border border-[#a3bfa8] rounded-lg p-3.5 text-center text-xs font-sans font-medium text-[#3b5249] flex flex-col items-center justify-center gap-1 animate-fadeIn">
          <div className="flex items-center gap-1.5 font-bold">
            <Sparkles className="w-3.5 h-3.5 text-[#6b9071] shrink-0" />
            <span>계좌번호 복사 완료! 은행 앱에서 바로 붙여넣기 하세요.</span>
          </div>
          {copiedSummary && (
            <span className="text-[11px] font-semibold text-[#4d6b53]">{copiedSummary}</span>
          )}
        </div>
      )}
    </div>
  );
};
