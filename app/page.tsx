'use client';

import React, { useEffect, useRef, useState, useCallback, useSyncExternalStore } from 'react';
import { ArrowLeft, Link2, Unlink } from 'lucide-react';
import DesktopPairingView from '@/components/DesktopPairingView';
import PWAInstallPrompt from '@/components/PWAInstallPrompt';
import Keyboard from '@/components/Keyboard';
import Mousepad, { MousepadEdgeHandle } from '@/components/Mousepad';
import {
  generateSixDigitCode,
  subscribeRoom,
  type KeyPressPayload,
  type MouseClickPayload,
  type MouseMovePayload,
  type RealtimeChannel,
} from '@/lib/socket';

// Thời gian tự động làm mới mã ghép nối: 5 phút (300 giây)
const CODE_REFRESH_SECONDS = 300;

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

type ViewOverride = 'auto' | 'desktop' | 'mobile-install' | 'mobile-standalone';

const emptySubscribe = () => () => {};

function subscribeMobileViewport(callback: () => void) {
  const mq = window.matchMedia('(max-width: 767px)');
  mq.addEventListener('change', callback);
  return () => mq.removeEventListener('change', callback);
}

function getMobileViewportSnapshot() {
  return window.matchMedia('(max-width: 767px)').matches;
}

function subscribeStandalone(callback: () => void) {
  const mq = window.matchMedia('(display-mode: standalone)');
  mq.addEventListener('change', callback);
  window.addEventListener('appinstalled', callback);
  return () => {
    mq.removeEventListener('change', callback);
    window.removeEventListener('appinstalled', callback);
  };
}

function getStandaloneSnapshot() {
  return (
    window.matchMedia('(display-mode: standalone)').matches ||
    (window.navigator as unknown as { standalone?: boolean }).standalone === true
  );
}

function getIsIOSSnapshot() {
  return /iphone|ipad|ipod/.test(window.navigator.userAgent.toLowerCase());
}

export default function HomePage() {
  const hydrated = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );
  const isMobileViewport = useSyncExternalStore(
    subscribeMobileViewport,
    getMobileViewportSnapshot,
    () => false
  );
  const detectedStandalone = useSyncExternalStore(
    subscribeStandalone,
    getStandaloneSnapshot,
    () => false
  );
  const isIOS = useSyncExternalStore(
    emptySubscribe,
    getIsIOSSnapshot,
    () => false
  );

  const [installedOverride, setInstalledOverride] = useState(false);
  const isStandalone = detectedStandalone || installedOverride;
  const [viewOverride, setViewOverride] = useState<ViewOverride>('auto');

  // Sự kiện cài đặt PWA native
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);

  // State cho chế độ PC (Desktop)
  const [pairingCode, setPairingCode] = useState<string>('000000');
  const [secondsLeft, setSecondsLeft] = useState<number>(CODE_REFRESH_SECONDS);
  const [mobileConnected, setMobileConnected] = useState(false);
  const [typedText, setTypedText] = useState('');
  const [lastKey, setLastKey] = useState<string | null>(null);
  const [cursor, setCursor] = useState({ x: 50, y: 50 });
  const [lastClick, setLastClick] = useState<{ button: 'left' | 'right'; seq: number } | null>(null);
  const clickSeqRef = useRef(0);

  // State cho chế độ Điện thoại (Mobile Standalone)
  const [inputCode, setInputCode] = useState('');
  const [joinedRoom, setJoinedRoom] = useState<string | null>(null);
  const [isMousepadOpen, setIsMousepadOpen] = useState(false);
  const mobileChannelRef = useRef<RealtimeChannel | null>(null);
  const edgeSwipeStartYRef = useRef<number | null>(null);

  // 1. Khởi tạo mã 6 số ngẫu nhiên ở client, đăng ký Service Worker và lắng nghe beforeinstallprompt
  useEffect(() => {
    const initTimer = window.setTimeout(() => {
      setPairingCode(generateSixDigitCode());
    }, 0);

    // Đăng ký service worker (không dùng HTTP cache để tránh giữ lại bản sw.js cũ)
    if (typeof window !== 'undefined' && 'serviceWorker' in navigator) {
      navigator.serviceWorker
        .register('/sw.js', { updateViaCache: 'none' })
        .then((reg) => reg.update().catch(() => undefined))
        .catch(() => undefined);
    }

    const handleBeforeInstallPrompt = (e: Event) => {
      // Giữ lại sự kiện cài đặt gốc để gọi prompt() khi người dùng nhấn "Install App"
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };

    const handleAppInstalled = () => {
      setInstalledOverride(true);
      setDeferredPrompt(null);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    window.addEventListener('appinstalled', handleAppInstalled);

    return () => {
      window.clearTimeout(initTimer);
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
      window.removeEventListener('appinstalled', handleAppInstalled);
    };
  }, []);

  // Xác định giao diện đang hiển thị (PC / Mobile Non-PWA / Mobile Standalone)
  const resolvedView: 'desktop' | 'mobile-install' | 'mobile-standalone' =
    viewOverride !== 'auto'
      ? viewOverride
      : isMobileViewport
        ? isStandalone
          ? 'mobile-standalone'
          : 'mobile-install'
        : 'desktop';

  // 2. Vòng lặp tự động làm mới mã ghép nối mỗi 5 phút trên giao diện PC
  const refreshPairingCode = useCallback(() => {
    setPairingCode(generateSixDigitCode());
    setSecondsLeft(CODE_REFRESH_SECONDS);
    setMobileConnected(false);
  }, []);

  useEffect(() => {
    if (!hydrated || resolvedView !== 'desktop') return;

    const refreshInterval = window.setInterval(() => {
      setPairingCode(generateSixDigitCode());
      setSecondsLeft(CODE_REFRESH_SECONDS);
      setMobileConnected(false);
    }, CODE_REFRESH_SECONDS * 1000);

    const tickInterval = window.setInterval(() => {
      setSecondsLeft((prev) => (prev > 1 ? prev - 1 : CODE_REFRESH_SECONDS));
    }, 1000);

    return () => {
      window.clearInterval(refreshInterval);
      window.clearInterval(tickInterval);
    };
  }, [hydrated, resolvedView]);

  // 3. Kết nối kênh thời gian thực cho PC để lắng nghe phím bấm và chuột từ điện thoại
  useEffect(() => {
    if (!hydrated || resolvedView !== 'desktop' || pairingCode === '000000') return;

    const channel = subscribeRoom(pairingCode, 'desktop');

    const unbindPresence = channel.bind('presence:update', (payload) => {
      setMobileConnected(payload.mobileCount > 0);
    });

    const unbindHello = channel.bind('pair:hello', () => {
      setMobileConnected(true);
    });

    const unbindKey = channel.bind('key:press', (payload: KeyPressPayload) => {
      setMobileConnected(true);
      setLastKey(payload.label || payload.key);

      setTypedText((prev) => {
        if (payload.key === 'Backspace') return prev.slice(0, -1);
        if (payload.key === 'Enter') return `${prev}\n`;
        if (payload.key === 'Tab') return `${prev}    `;
        if (payload.key === ' ') return `${prev} `;
        if (payload.key.length === 1) return prev + payload.key;
        return prev;
      });
    });

    const unbindMove = channel.bind('mouse:move', (payload: MouseMovePayload) => {
      setMobileConnected(true);
      setCursor((prev) => ({
        x: Math.max(2, Math.min(98, prev.x + payload.deltaX * 0.14)),
        y: Math.max(4, Math.min(96, prev.y + payload.deltaY * 0.18)),
      }));
    });

    const unbindClick = channel.bind('mouse:click', (payload: MouseClickPayload) => {
      setMobileConnected(true);
      clickSeqRef.current += 1;
      setLastClick({ button: payload.button, seq: clickSeqRef.current });
    });

    return () => {
      unbindPresence();
      unbindHello();
      unbindKey();
      unbindMove();
      unbindClick();
      channel.unsubscribe();
    };
  }, [hydrated, resolvedView, pairingCode]);

  // 4. Kết nối kênh thời gian thực cho Điện thoại khi người dùng nhập đủ mã 6 số
  useEffect(() => {
    if (resolvedView !== 'mobile-standalone' || !joinedRoom) {
      mobileChannelRef.current?.unsubscribe();
      mobileChannelRef.current = null;
      return;
    }

    const channel = subscribeRoom(joinedRoom, 'mobile');
    mobileChannelRef.current = channel;
    channel.trigger('pair:hello', { deviceName: 'Mobile PWA' });

    return () => {
      channel.trigger('pair:disconnect', {});
      channel.unsubscribe();
      mobileChannelRef.current = null;
    };
  }, [resolvedView, joinedRoom]);

  // 5. Nhận diện cử chỉ "Kéo từ cạnh dưới màn hình lên" toàn cục khi Mousepad đang ẩn
  useEffect(() => {
    if (resolvedView !== 'mobile-standalone' || isMousepadOpen) return;

    const handleGlobalTouchStart = (e: TouchEvent) => {
      const touch = e.touches[0];
      if (!touch) return;
      // Chỉ kích hoạt khi người dùng bắt đầu kéo trong vùng 48px sát cạnh dưới màn hình
      if (touch.clientY >= window.innerHeight - 48) {
        edgeSwipeStartYRef.current = touch.clientY;
      } else {
        edgeSwipeStartYRef.current = null;
      }
    };

    const handleGlobalTouchMove = (e: TouchEvent) => {
      if (edgeSwipeStartYRef.current === null) return;
      const touch = e.touches[0];
      if (!touch) return;
      const deltaUp = edgeSwipeStartYRef.current - touch.clientY;
      if (deltaUp >= 36) {
        edgeSwipeStartYRef.current = null;
        setIsMousepadOpen(true);
      }
    };

    const handleGlobalTouchEnd = () => {
      edgeSwipeStartYRef.current = null;
    };

    window.addEventListener('touchstart', handleGlobalTouchStart, { passive: true });
    window.addEventListener('touchmove', handleGlobalTouchMove, { passive: true });
    window.addEventListener('touchend', handleGlobalTouchEnd, { passive: true });

    return () => {
      window.removeEventListener('touchstart', handleGlobalTouchStart);
      window.removeEventListener('touchmove', handleGlobalTouchMove);
      window.removeEventListener('touchend', handleGlobalTouchEnd);
    };
  }, [resolvedView, isMousepadOpen]);

  // Gọi hộp thoại cài đặt PWA gốc
  const handleInstallApp = useCallback(async (): Promise<'accepted' | 'dismissed' | 'unavailable'> => {
    if (!deferredPrompt) return 'unavailable';
    await deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    setDeferredPrompt(null);
    if (outcome === 'accepted') {
      setInstalledOverride(true);
      return 'accepted';
    }
    return 'dismissed';
  }, [deferredPrompt]);

  // Gửi sự kiện phím bấm qua socket
  const handleKeyPress = useCallback((payload: KeyPressPayload) => {
    mobileChannelRef.current?.trigger('key:press', payload);
  }, []);

  // Gửi độ lệch di chuyển chuột deltaX / deltaY qua socket
  const handleMouseMove = useCallback((payload: MouseMovePayload) => {
    mobileChannelRef.current?.trigger('mouse:move', payload);
  }, []);

  // Gửi sự kiện click trái / phải qua socket
  const handleMouseClick = useCallback((payload: MouseClickPayload) => {
    mobileChannelRef.current?.trigger('mouse:click', payload);
  }, []);

  const handlePairSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = inputCode.replace(/\D/g, '').slice(0, 6);
    if (cleaned.length === 6) {
      setJoinedRoom(cleaned);
    }
  };

  if (!hydrated) {
    return <main className="min-h-dvh w-full bg-[#0D0E10]" />;
  }

  // Giao diện 1: PC (Desktop View)
  if (resolvedView === 'desktop') {
    return (
      <DesktopPairingView
        code={pairingCode}
        secondsLeft={secondsLeft}
        mobileConnected={mobileConnected}
        typedText={typedText}
        lastKey={lastKey}
        cursor={cursor}
        lastClick={lastClick}
        onRefreshCode={refreshPairingCode}
        onClearText={() => {
          setTypedText('');
          setLastKey(null);
        }}
        onSwitchPreview={(mode) => {
          if (mode === 'mobile-standalone') {
            setInputCode(pairingCode);
          }
          setViewOverride(mode);
        }}
      />
    );
  }

  // Giao diện 2: Điện thoại CHƯA cài PWA (Non-Standalone)
  if (resolvedView === 'mobile-install') {
    return (
      <div className="relative">
        {viewOverride !== 'auto' && (
          <button
            type="button"
            onClick={() => setViewOverride('auto')}
            className="fixed top-4 left-4 z-50 px-3 py-2 rounded-lg bg-[#1C1F26] border border-[#2B303A] text-xs font-medium text-[#E6E8EC] flex items-center gap-1.5"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Desktop
          </button>
        )}
        <PWAInstallPrompt
          canPromptInstall={Boolean(deferredPrompt)}
          isIOS={isIOS}
          onInstallClick={handleInstallApp}
          onContinueStandalonePreview={
            viewOverride !== 'auto' ? () => setViewOverride('mobile-standalone') : undefined
          }
        />
      </div>
    );
  }

  // Giao diện 3: Điện thoại ĐÃ cài PWA (Standalone) -> Bàn phím + Swipe-up Mousepad
  return (
    <main className="h-dvh w-full bg-[#0D0E10] text-[#F4F5F7] flex flex-col overflow-hidden">
      {/* Thanh ghép nối siêu gọn trên cùng (<= 15% chiều cao màn hình) */}
      <header className="shrink-0 w-full px-3 sm:px-4 pt-safe pb-2 border-b border-[#1E2128] bg-[#111317] flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          {viewOverride !== 'auto' && (
            <button
              type="button"
              onClick={() => {
                setIsMousepadOpen(false);
                setViewOverride('auto');
              }}
              aria-label="Quay lại giao diện Desktop"
              className="min-h-[38px] min-w-[38px] rounded-lg bg-[#1B1E24] text-[#C8CDD6] flex items-center justify-center shrink-0"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
          )}
          <span className="text-sm font-semibold tracking-tight text-white whitespace-nowrap shrink-0">
            DeskPad
          </span>
        </div>

        {joinedRoom ? (
          <div className="flex items-center gap-2 shrink-0">
            <span className="text-xs font-mono text-[#E85D2A] tabular-nums">
              {joinedRoom.slice(0, 3)} {joinedRoom.slice(3)}
            </span>
            <button
              type="button"
              onClick={() => setJoinedRoom(null)}
              className="min-h-[36px] px-2.5 rounded-lg bg-[#1D2026] text-xs font-medium text-[#C8CDD6] inline-flex items-center gap-1 whitespace-nowrap"
            >
              <Unlink className="w-3.5 h-3.5" />
              Ngắt
            </button>
          </div>
        ) : (
          <form onSubmit={handlePairSubmit} className="flex items-center gap-1.5 shrink-0">
            <input
              type="text"
              inputMode="numeric"
              maxLength={6}
              value={inputCode}
              onChange={(e) => setInputCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
              placeholder="6-digit code"
              aria-label="Nhập mã ghép nối 6 chữ số"
              className="w-[108px] min-h-[36px] px-2.5 rounded-lg bg-[#191C22] border border-[#2B303A] font-mono text-xs text-white placeholder:text-[#656B77] tabular-nums focus:outline-none focus:border-[#E85D2A]"
            />
            <button
              type="submit"
              disabled={inputCode.length !== 6}
              className="min-h-[36px] px-3 rounded-lg bg-[#E85D2A] disabled:bg-[#252932] disabled:text-[#6E7480] text-xs font-medium text-white inline-flex items-center gap-1 whitespace-nowrap transition-colors"
            >
              <Link2 className="w-3.5 h-3.5" />
              Pair
            </button>
          </form>
        )}
      </header>

      {/* Màn hình chính: Bàn phím cơ tiêu chuẩn + nút chuyển Numpad */}
      <div className="flex-1 min-h-0">
        <Keyboard onKeyPress={handleKeyPress} connected={Boolean(joinedRoom)} />
      </div>

      {/* Thanh kéo cạnh dưới: Swipe Up để mở Mousepad */}
      <MousepadEdgeHandle onOpen={() => setIsMousepadOpen(true)} />

      {/* Mousepad toàn màn hình (mặc định ẩn, trượt lên bằng Framer Motion) */}
      <Mousepad
        isOpen={isMousepadOpen}
        onOpen={() => setIsMousepadOpen(true)}
        onClose={() => setIsMousepadOpen(false)}
        onMouseMove={handleMouseMove}
        onMouseClick={handleMouseClick}
      />
    </main>
  );
}
