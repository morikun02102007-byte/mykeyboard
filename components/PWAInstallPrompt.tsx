'use client';

import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Download, Share, PlusSquare, Smartphone } from 'lucide-react';

interface PWAInstallPromptProps {
  canPromptInstall: boolean;
  isIOS: boolean;
  onInstallClick: () => Promise<'accepted' | 'dismissed' | 'unavailable'>;
  onContinueStandalonePreview?: () => void;
}

export default function PWAInstallPrompt({
  canPromptInstall,
  isIOS,
  onInstallClick,
  onContinueStandalonePreview,
}: PWAInstallPromptProps) {
  const [installing, setInstalling] = useState(false);
  const [showGuide, setShowGuide] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  const handleInstall = async () => {
    setInstalling(true);
    setFeedback(null);
    const result = await onInstallClick();
    setInstalling(false);

    if (result === 'accepted') {
      setFeedback('Đang cài đặt ứng dụng lên màn hình chính.');
    } else if (result === 'dismissed') {
      setFeedback('Bạn đã hủy cài đặt. Nhấn lại bất cứ lúc nào.');
    } else {
      setShowGuide(true);
    }
  };

  return (
    <main className="min-h-dvh w-full bg-[#000000] text-[#F4F5F7] flex flex-col items-center justify-center px-6 py-10">
      <motion.div
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
        className="w-full max-w-sm flex flex-col items-center text-center gap-8"
      >
        <div className="w-16 h-16 rounded-2xl bg-[#16181C] border border-[#262A31] flex items-center justify-center">
          <Smartphone className="w-7 h-7 text-[#E85D2A]" strokeWidth={1.75} />
        </div>

        <div className="space-y-2.5">
          <h1 className="text-3xl font-semibold tracking-tight text-white">
            Install PWA to use
          </h1>
          <p className="text-sm text-[#8C929D] leading-relaxed">
            Cài đặt DeskPad về màn hình chính để mở toàn màn hình không thanh địa chỉ và dùng bàn phím, trackpad mượt hơn.
          </p>
        </div>

        <button
          type="button"
          onClick={handleInstall}
          disabled={installing}
          className="w-full min-h-[56px] px-6 rounded-2xl bg-[#E85D2A] hover:bg-[#F06835] active:scale-[0.98] text-white text-base font-semibold flex items-center justify-center gap-2.5 transition-[transform,background-color] disabled:opacity-70"
        >
          <Download className="w-5 h-5" strokeWidth={2.2} />
          {installing ? 'Opening prompt...' : 'Install App'}
        </button>

        {feedback && <p className="text-xs text-[#A8AEB8]">{feedback}</p>}

        {!canPromptInstall && !isIOS && (
          <p className="text-xs text-[#6E7480]">
            Nếu trình duyệt chưa hiển thị hộp thoại tự động, hãy mở menu trình duyệt và chọn Cài đặt ứng dụng.
          </p>
        )}

        <AnimatePresence>
          {(showGuide || isIOS) && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="w-full overflow-hidden"
            >
              <div className="w-full rounded-2xl bg-[#121418] border border-[#23272F] p-5 text-left space-y-3">
                <p className="text-xs font-semibold text-[#E6E8EC]">
                  {isIOS ? 'Hướng dẫn cài trên iPhone / iPad (Safari)' : 'Hướng dẫn cài đặt thủ công'}
                </p>
                <div className="space-y-2.5 text-xs text-[#A8AEB8] leading-relaxed">
                  <div className="flex items-start gap-2.5">
                    <Share className="w-4 h-4 text-[#E85D2A] shrink-0 mt-0.5" />
                    <span>Nhấn biểu tượng Chia sẻ hoặc menu trình duyệt ở cạnh màn hình.</span>
                  </div>
                  <div className="flex items-start gap-2.5">
                    <PlusSquare className="w-4 h-4 text-[#E85D2A] shrink-0 mt-0.5" />
                    <span>Chọn Thêm vào màn hình chính (Add to Home Screen) rồi mở lại từ biểu tượng DeskPad.</span>
                  </div>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {onContinueStandalonePreview && (
          <button
            type="button"
            onClick={onContinueStandalonePreview}
            className="text-xs text-[#6E7480] hover:text-[#D5D8DE] underline underline-offset-4 transition-colors"
          >
            Xem thử giao diện Standalone
          </button>
        )}
      </motion.div>
    </main>
  );
}
