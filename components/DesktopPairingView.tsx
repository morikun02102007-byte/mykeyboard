'use client';

import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  RefreshCw,
  Copy,
  Check,
  Monitor,
  Smartphone,
  MousePointer2,
  Trash2,
  Code2,
  Terminal,
  X,
} from 'lucide-react';
import { RECEIVER_FILES } from '@/lib/receiver-files';

interface DesktopPairingViewProps {
  code: string;
  secondsLeft: number;
  mobileConnected: boolean;
  typedText: string;
  lastKey: string | null;
  cursor: { x: number; y: number };
  lastClick: { button: 'left' | 'right'; seq: number } | null;
  onRefreshCode: () => void;
  onClearText: () => void;
  onSwitchPreview: (mode: 'mobile-install' | 'mobile-standalone') => void;
}

function formatCountdown(totalSeconds: number): string {
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export default function DesktopPairingView({
  code,
  secondsLeft,
  mobileConnected,
  typedText,
  lastKey,
  cursor,
  lastClick,
  onRefreshCode,
  onClearText,
  onSwitchPreview,
}: DesktopPairingViewProps) {
  const [copied, setCopied] = React.useState(false);
  const [copiedCmd, setCopiedCmd] = React.useState(false);
  const [showCodeModal, setShowCodeModal] = React.useState(false);
  const [activeFile, setActiveFile] = React.useState<'py' | 'requirements' | 'readme'>('py');
  const [copiedCode, setCopiedCode] = React.useState(false);

  const origin = typeof window !== 'undefined' ? window.location.origin : 'http://localhost:3000';
  const receiverCmd = `python receiver.py --url ${origin} --code ${code}`;
  const currentFile = RECEIVER_FILES[activeFile];

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      // clipboard unavailable
    }
  };

  const handleCopyCmd = async () => {
    try {
      await navigator.clipboard.writeText(receiverCmd);
      setCopiedCmd(true);
      window.setTimeout(() => setCopiedCmd(false), 1600);
    } catch {
      // clipboard unavailable
    }
  };

  const handleCopyFileCode = async () => {
    try {
      await navigator.clipboard.writeText(currentFile.content);
      setCopiedCode(true);
      window.setTimeout(() => setCopiedCode(false), 1800);
    } catch {
      // clipboard unavailable
    }
  };

  const digits = code.split('');

  return (
    <div className="min-h-dvh w-full bg-[#0D0E10] text-[#F4F5F7] flex flex-col">
      {/* Header theo 3-zone contract tối giản */}
      <header className="w-full border-b border-[#1E2128] px-6 lg:px-10 py-4 flex items-center justify-between gap-8">
        <span className="text-lg font-semibold tracking-tight text-white whitespace-nowrap shrink-0">
          DeskPad
        </span>

        <nav className="hidden md:flex items-center gap-6 text-sm text-[#8C929D]">
          <button
            type="button"
            onClick={() => onSwitchPreview('mobile-install')}
            className="hover:text-white transition-colors whitespace-nowrap shrink-0"
          >
            Mobile Install View
          </button>
          <button
            type="button"
            onClick={() => onSwitchPreview('mobile-standalone')}
            className="hover:text-white transition-colors whitespace-nowrap shrink-0"
          >
            Mobile Standalone View
          </button>
        </nav>

        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={onRefreshCode}
            className="px-4 py-2 rounded-lg bg-[#1C1F26] hover:bg-[#252933] text-xs font-medium text-[#E8EAEE] flex items-center gap-2 transition-colors whitespace-nowrap shrink-0"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Refresh code
          </button>
        </div>
      </header>

      {/* Main 2-column desktop canvas: Left Pairing Code · Right Live Receiver Pad */}
      <main className="flex-1 w-full max-w-[1280px] mx-auto px-6 lg:px-10 py-10 lg:py-14 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
        {/* Cột trái: Màn hình chờ ghép nối + mã 6 số */}
        <section className="lg:col-span-6 flex flex-col justify-between gap-10">
          <div className="space-y-8">
            <div className="space-y-3">
              <div className="flex items-center gap-2 text-xs text-[#8C929D]">
                <Monitor className="w-3.5 h-3.5" />
                <span>Desktop Receiver</span>
                <span aria-hidden="true">·</span>
                <span>{mobileConnected ? 'Phone paired' : 'Waiting for phone'}</span>
              </div>

              <h1 className="text-[clamp(1.85rem,3.2vw,2.75rem)] font-semibold tracking-tight leading-[1.15] text-white text-balance">
                Peer your phone to use with this 6 digit code:
              </h1>
            </div>

            {/* 6 chữ số ngẫu nhiên style monospace to rõ */}
            <div className="space-y-4">
              <div
                className="flex items-center gap-2.5 sm:gap-3.5"
                aria-label={`Mã ghép nối ${code.split('').join(' ')}`}
              >
                {digits.map((digit, idx) => (
                  <motion.div
                    key={`${code}-${idx}`}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.2, delay: idx * 0.03, ease: [0.16, 1, 0.3, 1] }}
                    className="flex-1 max-w-[78px] aspect-[3/3.6] rounded-2xl bg-[#16181D] border border-[#262A33] flex items-center justify-center font-mono text-[clamp(2rem,4.5vw,3.5rem)] font-semibold text-white tabular-nums keycap-surface"
                  >
                    {digit}
                  </motion.div>
                ))}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-4 pt-1 text-xs text-[#8C929D]">
                <span className="font-mono tabular-nums">
                  Auto-refresh in {formatCountdown(secondsLeft)}
                </span>

                <button
                  type="button"
                  onClick={handleCopy}
                  className="inline-flex items-center gap-1.5 text-[#C8CDD6] hover:text-white transition-colors whitespace-nowrap shrink-0"
                >
                  {copied ? <Check className="w-3.5 h-3.5 text-[#E85D2A]" /> : <Copy className="w-3.5 h-3.5" />}
                  {copied ? 'Copied code' : 'Copy code'}
                </button>
              </div>
            </div>

            {/* Hướng dẫn ngắn */}
            <div className="pt-6 border-t border-[#1E2128] space-y-4 text-sm text-[#989EA9] leading-relaxed">
              <p>
                Mở trang này trên điện thoại của bạn, cài đặt ứng dụng PWA để vào chế độ toàn màn hình, sau đó nhập 6 chữ số phía trên để ghép nối.
              </p>

              {/* Xem & copy code script điều khiển hệ điều hành thật (Python + PyAutoGUI) */}
              <div className="pt-3 border-t border-[#181A20] space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2 text-xs text-[#C8CDD6] font-medium">
                    <Terminal className="w-3.5 h-3.5 text-[#E85D2A]" />
                    <span>Điều khiển chuột & phím thật (PC / Mac)</span>
                  </div>
                  <div className="flex items-center gap-3 text-xs">
                    <button
                      type="button"
                      onClick={() => {
                        setActiveFile('py');
                        setShowCodeModal(true);
                      }}
                      className="inline-flex items-center gap-1.5 text-[#E85D2A] hover:text-[#FF7847] font-medium transition-colors whitespace-nowrap"
                    >
                      <Code2 className="w-3.5 h-3.5" />
                      Xem & copy code receiver.py
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setActiveFile('readme');
                        setShowCodeModal(true);
                      }}
                      className="text-[#7D8491] hover:text-[#D5D8DE] transition-colors whitespace-nowrap"
                    >
                      Hướng dẫn
                    </button>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl bg-[#121418] border border-[#22262E]">
                  <code className="font-mono text-[11px] text-[#B8BEC9] truncate">
                    {receiverCmd}
                  </code>
                  <button
                    type="button"
                    onClick={handleCopyCmd}
                    aria-label="Sao chép lệnh chạy receiver"
                    className="shrink-0 px-2 py-1 rounded-md text-[11px] font-medium text-[#C8CDD6] hover:text-white inline-flex items-center gap-1 transition-colors"
                  >
                    {copiedCmd ? <Check className="w-3 h-3 text-[#E85D2A]" /> : <Copy className="w-3 h-3" />}
                    {copiedCmd ? 'Copied' : 'Copy'}
                  </button>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-4 pt-1">
                <button
                  type="button"
                  onClick={() => onSwitchPreview('mobile-standalone')}
                  className="inline-flex items-center gap-2 text-xs font-medium text-[#C8CDD6] hover:text-white transition-colors whitespace-nowrap shrink-0"
                >
                  <Smartphone className="w-3.5 h-3.5" />
                  Thử bàn phím & trackpad ngay trên trình duyệt này
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* Cột phải: Bề mặt nhận tín hiệu trực tiếp (Live Input & Cursor Canvas) */}
        <section className="lg:col-span-6 flex flex-col gap-6 min-h-[420px]">
          {/* Live Trackpad Surface */}
          <div className="relative flex-1 min-h-[260px] rounded-2xl bg-[#121418] border border-[#22262E] trackpad-grid overflow-hidden">
            <div className="absolute top-4 left-5 right-5 flex items-center justify-between text-xs text-[#7D8491] pointer-events-none">
              <span>Live Cursor Surface</span>
              <span className="font-mono tabular-nums">
                {Math.round(cursor.x)}%, {Math.round(cursor.y)}%
              </span>
            </div>

            {/* Con trỏ ảo nhận deltaX / deltaY từ điện thoại */}
            <motion.div
              animate={{
                left: `${cursor.x}%`,
                top: `${cursor.y}%`,
              }}
              transition={{ type: 'spring', stiffness: 450, damping: 32, mass: 0.2 }}
              className="pointer-events-none absolute -translate-x-1 -translate-y-1 z-10"
            >
              <MousePointer2
                className="w-6 h-6 text-[#E85D2A] drop-shadow-[0_2px_6px_rgba(232,93,42,0.45)]"
                fill="#E85D2A"
                strokeWidth={1.5}
              />
              {lastClick && (
                <motion.span
                  key={lastClick.seq}
                  initial={{ opacity: 0.9, scale: 0.3 }}
                  animate={{ opacity: 0, scale: 2.2 }}
                  transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
                  className={`absolute -left-2 -top-2 w-8 h-8 rounded-full border-2 ${
                    lastClick.button === 'right' ? 'border-[#F59E0B]' : 'border-[#E85D2A]'
                  }`}
                />
              )}
            </motion.div>

            {lastClick && (
              <div className="absolute bottom-4 left-5 text-xs text-[#A8AEB8] font-mono pointer-events-none">
                {lastClick.button === 'right' ? 'Right Click received' : 'Left Click received'}
              </div>
            )}
          </div>

          {/* Live Keyboard Output */}
          <div className="rounded-2xl bg-[#121418] border border-[#22262E] p-5 flex flex-col gap-3 min-h-[140px]">
            <div className="flex items-center justify-between gap-4">
              <div className="flex items-center gap-2 text-xs text-[#7D8491]">
                <span>Keystroke Receiver</span>
                {lastKey && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono text-[#E85D2A]">{lastKey}</span>
                  </>
                )}
              </div>
              <button
                type="button"
                onClick={onClearText}
                className="text-xs text-[#7D8491] hover:text-white inline-flex items-center gap-1 transition-colors"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Clear
              </button>
            </div>
            <div className="flex-1 font-mono text-sm leading-relaxed text-[#E8EAEE] whitespace-pre-wrap break-words max-h-[120px] overflow-y-auto">
              {typedText || (
                <span className="text-[#565C68]">
                  Phím bấm từ điện thoại sẽ hiển thị trực tiếp tại đây...
                </span>
              )}
            </div>
          </div>
        </section>
      </main>

      {/* Modal hiển thị code để người dùng tự tạo file & copy trực tiếp */}
      <AnimatePresence>
        {showCodeModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16 }}
            className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4 sm:p-6"
            onClick={() => setShowCodeModal(false)}
          >
            <motion.div
              initial={{ opacity: 0, y: 12, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 12, scale: 0.98 }}
              transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
              onClick={(e) => e.stopPropagation()}
              role="dialog"
              aria-modal="true"
              aria-label="Mã nguồn Desktop Receiver"
              className="w-full max-w-3xl max-h-[85vh] rounded-2xl bg-[#111317] border border-[#262A33] flex flex-col overflow-hidden"
            >
              {/* Thanh tiêu đề & chọn file */}
              <div className="flex items-center justify-between gap-4 px-5 py-3.5 border-b border-[#1E2128] shrink-0">
                <div className="flex items-center gap-1 p-1 rounded-lg bg-[#181B21] border border-[#262A31]">
                  {(
                    [
                      { key: 'py', label: 'receiver.py' },
                      { key: 'requirements', label: 'requirements.txt' },
                      { key: 'readme', label: 'README.md' },
                    ] as const
                  ).map((tab) => (
                    <button
                      key={tab.key}
                      type="button"
                      onClick={() => {
                        setActiveFile(tab.key);
                        setCopiedCode(false);
                      }}
                      className={`px-3 py-1.5 rounded-md font-mono text-xs whitespace-nowrap transition-colors ${
                        activeFile === tab.key
                          ? 'bg-[#282C34] text-white'
                          : 'text-[#8C929D] hover:text-[#D5D8DE]'
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={handleCopyFileCode}
                    className="px-3.5 py-2 rounded-lg bg-[#E85D2A] hover:bg-[#F06835] text-xs font-medium text-white inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
                  >
                    {copiedCode ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                    {copiedCode ? 'Copied' : 'Copy code'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowCodeModal(false)}
                    aria-label="Đóng"
                    className="p-2 rounded-lg bg-[#1C1F26] hover:bg-[#252933] text-[#A8AEB8] hover:text-white transition-colors"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Hướng dẫn tạo file nhanh */}
              <div className="px-5 py-2.5 bg-[#15181D] border-b border-[#1E2128] text-xs text-[#989EA9] flex flex-wrap items-center justify-between gap-2 shrink-0">
                <span>
                  Tạo file <code className="font-mono text-[#E8EAEE]">{currentFile.filename}</code> trên máy tính rồi dán nội dung bên dưới vào.
                </span>
                {activeFile === 'py' && (
                  <span className="font-mono text-[#7D8491]">pip install pyautogui</span>
                )}
              </div>

              {/* Nội dung code đầy đủ */}
              <div className="flex-1 min-h-0 overflow-auto p-5 bg-[#0D0E10]">
                <pre className="font-mono text-xs leading-relaxed text-[#E2E6EC] whitespace-pre select-all">
                  <code>{currentFile.content}</code>
                </pre>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
