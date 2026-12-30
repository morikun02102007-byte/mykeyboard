'use client';

import React, { useEffect, useRef, useState, useCallback } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ChevronDown, ChevronUp, MousePointerClick, Keyboard as KeyboardIcon } from 'lucide-react';
import type { MouseClickPayload, MouseMovePayload } from '@/lib/socket';

interface MousepadProps {
  isOpen: boolean;
  onOpen: () => void;
  onClose: () => void;
  onMouseMove: (payload: MouseMovePayload) => void;
  onMouseClick: (payload: MouseClickPayload) => void;
}

type TapRipple = {
  id: number;
  x: number;
  y: number;
  button: 'left' | 'right';
};

/**
 * Thanh kéo ở cạnh dưới màn hình để vuốt lên (Swipe Up) mở Mousepad.
 * Được đặt độc lập để luôn nhận diện cử chỉ kéo từ mép dưới trên thiết bị cảm ứng.
 */
export function MousepadEdgeHandle({ onOpen }: { onOpen: () => void }) {
  const startYRef = useRef<number | null>(null);

  const handleTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    // Lưu tọa độ Y ban đầu khi ngón tay chạm vào mép dưới màn hình
    if (e.touches.length === 1) {
      startYRef.current = e.touches[0].clientY;
    }
  };

  const handleTouchMove = (e: React.TouchEvent<HTMLDivElement>) => {
    if (startYRef.current === null || e.touches.length !== 1) return;
    const currentY = e.touches[0].clientY;
    const swipeDistance = startYRef.current - currentY;

    // Nếu người dùng kéo ngược lên trên >= 28px thì kích hoạt mở Mousepad
    if (swipeDistance >= 28) {
      startYRef.current = null;
      onOpen();
    }
  };

  const handleTouchEnd = () => {
    startYRef.current = null;
  };

  return (
    <div
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
      className="shrink-0 w-full px-4 pt-1 pb-safe bg-[#0D0E10] select-none"
    >
      <button
        type="button"
        onClick={onOpen}
        aria-label="Kéo lên hoặc chạm để mở Mousepad"
        className="w-full min-h-[44px] flex flex-col items-center justify-center gap-1 rounded-xl hover:bg-[#16181C] active:bg-[#1C1F25] transition-colors cursor-pointer"
      >
        <span className="w-11 h-1 rounded-full bg-[#3A404B]" aria-hidden="true" />
        <span className="flex items-center gap-1 text-[11px] font-medium text-[#8C929D]">
          <ChevronUp className="w-3.5 h-3.5" />
          Vuốt lên mở Trackpad
        </span>
      </button>
    </div>
  );
}

/**
 * Mousepad toàn màn hình trượt lên bằng Framer Motion.
 * Xử lý trực tiếp các sự kiện cảm ứng gốc (native Touch Events) với { passive: false }
 * để gọi e.preventDefault() triệt để, ngăn trình duyệt cuộn trang hay pull-to-refresh.
 */
export default function Mousepad({
  isOpen,
  onClose,
  onMouseMove,
  onMouseClick,
}: MousepadProps) {
  const padRef = useRef<HTMLDivElement | null>(null);
  const [sensitivity, setSensitivity] = useState<number>(1.6);
  const [lastGesture, setLastGesture] = useState<string>('Chạm 1 ngón: Left Click · 2 ngón: Right Click');
  const [ripples, setRipples] = useState<TapRipple[]>([]);
  const rippleIdRef = useRef(0);

  // Refs lưu trữ trạng thái cảm ứng tức thời mà không gây re-render liên tục ở 60–120Hz
  const startCoordRef = useRef<{ x: number; y: number } | null>(null);
  const lastCoordRef = useRef<{ x: number; y: number } | null>(null);
  const touchStartTimeRef = useRef<number>(0);
  const maxTouchesRef = useRef<number>(0);
  const totalMovedRef = useRef<number>(0);

  // Ref lưu trạng thái vuốt đóng từ thanh handle phía trên
  const closeSwipeStartRef = useRef<number | null>(null);

  // Ref cho thao tác kéo chuột trên desktop khi test preview
  const isPointerDownRef = useRef(false);
  const lastPointerRef = useRef<{ x: number; y: number } | null>(null);
  const pointerMovedRef = useRef(0);

  const sensitivityRef = useRef(sensitivity);
  useEffect(() => {
    sensitivityRef.current = sensitivity;
  }, [sensitivity]);

  const onMouseMoveRef = useRef(onMouseMove);
  const onMouseClickRef = useRef(onMouseClick);
  useEffect(() => {
    onMouseMoveRef.current = onMouseMove;
    onMouseClickRef.current = onMouseClick;
  }, [onMouseMove, onMouseClick]);

  const pushRipple = useCallback((clientX: number, clientY: number, button: 'left' | 'right') => {
    const pad = padRef.current;
    if (!pad) return;
    const rect = pad.getBoundingClientRect();
    const id = ++rippleIdRef.current;
    setRipples((prev) => [
      ...prev.slice(-4),
      { id, x: clientX - rect.left, y: clientY - rect.top, button },
    ]);
    window.setTimeout(() => {
      setRipples((prev) => prev.filter((item) => item.id !== id));
    }, 360);
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    const el = padRef.current;
    if (!el) return;

    // 1. touchstart: Lưu tọa độ gốc X, Y ban đầu và ghi nhận số ngón tay tối đa chạm xuống
    const handleTouchStart = (e: TouchEvent) => {
      // Ngăn trình duyệt tự động phóng to, chọn chữ hoặc tạo sự kiện click ảo
      e.preventDefault();

      const touchCount = e.touches.length;
      if (touchCount > maxTouchesRef.current) {
        maxTouchesRef.current = touchCount;
      }

      // Khi ngón tay đầu tiên chạm vào màn hình -> khởi tạo tọa độ gốc và thời điểm bắt đầu
      if (touchCount === 1) {
        const t = e.touches[0];
        startCoordRef.current = { x: t.clientX, y: t.clientY };
        lastCoordRef.current = { x: t.clientX, y: t.clientY };
        touchStartTimeRef.current = Date.now();
        totalMovedRef.current = 0;
      } else if (touchCount >= 2) {
        // Nếu ngón tay thứ 2 chạm vào ngay sau ngón 1 (cử chỉ 2 ngón Right Click),
        // giữ nguyên maxTouchesRef >= 2 để lúc nhả tay sẽ nhận diện là Right Click
        const t = e.touches[0];
        lastCoordRef.current = { x: t.clientX, y: t.clientY };
      }
    };

    // 2. touchmove: Tính toán delta X / delta Y so với khung hình trước và gửi qua socket
    const handleTouchMove = (e: TouchEvent) => {
      // QUAN TRỌNG: Bắt buộc e.preventDefault() với { passive: false }
      // để trình duyệt di động KHÔNG bị cuộn trang khi người dùng rê chuột
      e.preventDefault();

      if (e.touches.length === 0 || !lastCoordRef.current) return;
      const t = e.touches[0];

      // Tính độ lệch (delta) giữa tọa độ hiện tại và tọa độ liền trước
      const rawDeltaX = t.clientX - lastCoordRef.current.x;
      const rawDeltaY = t.clientY - lastCoordRef.current.y;

      // Cập nhật lại tọa độ mốc cho frame tiếp theo
      lastCoordRef.current = { x: t.clientX, y: t.clientY };

      // Cộng dồn quãng đường để phân biệt giữa hành động "rê chuột" và "chạm nhanh (tap)"
      totalMovedRef.current += Math.hypot(rawDeltaX, rawDeltaY);

      const scale = sensitivityRef.current;
      const deltaX = Math.round(rawDeltaX * scale * 10) / 10;
      const deltaY = Math.round(rawDeltaY * scale * 10) / 10;

      // Chỉ gửi lên socket khi con trỏ thực sự dịch chuyển
      if (Math.abs(deltaX) > 0 || Math.abs(deltaY) > 0) {
        onMouseMoveRef.current({ deltaX, deltaY });
      }
    };

    // 3. touchend: Kiểm tra cử chỉ Tap (1 ngón = Left Click, 2 ngón = Right Click) rồi reset tọa độ
    const handleTouchEnd = (e: TouchEvent) => {
      e.preventDefault();

      // Chỉ đánh giá cử chỉ khi tất cả ngón tay đã nhấc khỏi bề mặt cảm ứng
      if (e.touches.length > 0) return;

      const elapsedMs = Date.now() - touchStartTimeRef.current;
      const movedPx = totalMovedRef.current;
      const peakTouches = maxTouchesRef.current;
      const endTouch = e.changedTouches[0];

      // Ngưỡng nhận diện Tap: chạm nhanh (< 280ms) và gần như không rê ngón tay (< 14px)
      if (elapsedMs < 280 && movedPx < 14 && startCoordRef.current) {
        const button: 'left' | 'right' = peakTouches >= 2 ? 'right' : 'left';
        onMouseClickRef.current({
          button,
          x: endTouch?.clientX,
          y: endTouch?.clientY,
        });
        setLastGesture(button === 'right' ? 'Right Click (2 ngón)' : 'Left Click (1 ngón)');

        if (endTouch) {
          pushRipple(endTouch.clientX, endTouch.clientY, button);
        }

        if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
          try {
            navigator.vibrate(button === 'right' ? [10, 24, 10] : 10);
          } catch {
            // ignore
          }
        }
      }

      // Reset toàn bộ tọa độ và bộ đếm cho lần chạm tiếp theo
      startCoordRef.current = null;
      lastCoordRef.current = null;
      maxTouchesRef.current = 0;
      totalMovedRef.current = 0;
      touchStartTimeRef.current = 0;
    };

    // 4. touchcancel: Reset an toàn khi hệ điều hành ngắt sự kiện cảm ứng (ví dụ có cuộc gọi / gesture hệ thống)
    const handleTouchCancel = () => {
      startCoordRef.current = null;
      lastCoordRef.current = null;
      maxTouchesRef.current = 0;
      totalMovedRef.current = 0;
      touchStartTimeRef.current = 0;
    };

    // Bắt buộc đăng ký passive: false để trình duyệt cho phép gọi e.preventDefault() bên trong touchmove
    el.addEventListener('touchstart', handleTouchStart, { passive: false });
    el.addEventListener('touchmove', handleTouchMove, { passive: false });
    el.addEventListener('touchend', handleTouchEnd, { passive: false });
    el.addEventListener('touchcancel', handleTouchCancel, { passive: false });

    return () => {
      el.removeEventListener('touchstart', handleTouchStart);
      el.removeEventListener('touchmove', handleTouchMove);
      el.removeEventListener('touchend', handleTouchEnd);
      el.removeEventListener('touchcancel', handleTouchCancel);
    };
  }, [isOpen, pushRipple]);

  // Hỗ trợ kéo chuột khi xem trước Mobile Standalone trên trình duyệt máy tính
  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === 'touch') return;
    isPointerDownRef.current = true;
    lastPointerRef.current = { x: e.clientX, y: e.clientY };
    pointerMovedRef.current = 0;
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === 'touch' || !isPointerDownRef.current || !lastPointerRef.current) return;
    const rawDeltaX = e.clientX - lastPointerRef.current.x;
    const rawDeltaY = e.clientY - lastPointerRef.current.y;
    lastPointerRef.current = { x: e.clientX, y: e.clientY };
    pointerMovedRef.current += Math.hypot(rawDeltaX, rawDeltaY);
    onMouseMove({
      deltaX: Math.round(rawDeltaX * sensitivity * 10) / 10,
      deltaY: Math.round(rawDeltaY * sensitivity * 10) / 10,
    });
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === 'touch') return;
    if (isPointerDownRef.current && pointerMovedRef.current < 8) {
      const button = e.button === 2 ? 'right' : 'left';
      onMouseClick({ button, x: e.clientX, y: e.clientY });
      setLastGesture(button === 'right' ? 'Right Click' : 'Left Click');
      pushRipple(e.clientX, e.clientY, button);
    }
    isPointerDownRef.current = false;
    lastPointerRef.current = null;
    pointerMovedRef.current = 0;
  };

  const triggerManualClick = (button: 'left' | 'right') => {
    onMouseClick({ button });
    setLastGesture(button === 'right' ? 'Right Click' : 'Left Click');
    if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
      try {
        navigator.vibrate(10);
      } catch {
        // ignore
      }
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.section
          key="mousepad-sheet"
          aria-label="Trackpad toàn màn hình"
          initial={{ y: '100%' }}
          animate={{ y: 0 }}
          exit={{ y: '100%' }}
          transition={{ type: 'spring', stiffness: 360, damping: 36, mass: 0.9 }}
          className="fixed inset-0 z-50 flex flex-col bg-[#0D0E10] text-[#F4F5F7] select-none overflow-hidden"
        >
          {/* Thanh trên cùng: kéo xuống để đóng hoặc bấm nút quay về bàn phím */}
          <div
            onTouchStart={(e) => {
              closeSwipeStartRef.current = e.touches[0]?.clientY ?? null;
            }}
            onTouchMove={(e) => {
              if (closeSwipeStartRef.current === null) return;
              const delta = (e.touches[0]?.clientY ?? 0) - closeSwipeStartRef.current;
              if (delta > 36) {
                closeSwipeStartRef.current = null;
                onClose();
              }
            }}
            onTouchEnd={() => {
              closeSwipeStartRef.current = null;
            }}
            className="flex items-center justify-between gap-3 px-4 pt-safe pb-2.5 border-b border-[#1E2128] bg-[#121418] shrink-0"
          >
            <button
              type="button"
              onClick={onClose}
              className="min-h-[44px] px-3 rounded-xl bg-[#1D2026] hover:bg-[#252931] text-xs font-medium text-[#E6E8EC] flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors"
            >
              <KeyboardIcon className="w-3.5 h-3.5" />
              Bàn phím
            </button>

            <div className="flex flex-col items-center gap-1 min-w-0">
              <span className="w-9 h-1 rounded-full bg-[#3A404B]" aria-hidden="true" />
              <span className="text-xs font-medium text-[#8C929D] truncate">Trackpad</span>
            </div>

            <div className="inline-flex items-center p-1 rounded-lg bg-[#1A1D23] border border-[#262A31] shrink-0">
              {[1, 1.6, 2.4].map((val) => (
                <button
                  key={val}
                  type="button"
                  onClick={() => setSensitivity(val)}
                  className={`min-h-[34px] px-2 rounded-md font-mono text-[11px] font-medium tabular-nums transition-colors ${
                    sensitivity === val
                      ? 'bg-[#E85D2A] text-white'
                      : 'text-[#8C929D] hover:text-[#E6E8EC]'
                  }`}
                >
                  {val}x
                </button>
              ))}
            </div>
          </div>

          {/* Vùng bề mặt cảm ứng toàn màn hình */}
          <div
            ref={padRef}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onContextMenu={(e) => e.preventDefault()}
            className="relative flex-1 w-full bg-[#101216] trackpad-grid touch-none overflow-hidden flex flex-col items-center justify-center"
          >
            <div className="pointer-events-none flex flex-col items-center gap-2 text-center px-6">
              <MousePointerClick className="w-7 h-7 text-[#3B404A]" strokeWidth={1.5} />
              <p className="text-sm font-medium text-[#6F7582]">{lastGesture}</p>
            </div>

            {/* Hiệu ứng gợn sóng phản hồi khi người dùng Tap Left / Right Click */}
            {ripples.map((ripple) => (
              <motion.span
                key={ripple.id}
                initial={{ opacity: 0.7, scale: 0.35 }}
                animate={{ opacity: 0, scale: 1.9 }}
                transition={{ duration: 0.34, ease: [0.16, 1, 0.3, 1] }}
                style={{ left: ripple.x - 28, top: ripple.y - 28 }}
                className={`pointer-events-none absolute w-14 h-14 rounded-full border-2 ${
                  ripple.button === 'right'
                    ? 'border-[#F59E0B] bg-[#F59E0B]/15'
                    : 'border-[#E85D2A] bg-[#E85D2A]/15'
                }`}
              />
            ))}
          </div>

          {/* Hàng nút chuột trái / phải vật lý bên dưới + đóng */}
          <div className="grid grid-cols-[1fr_1fr_auto] gap-2 px-3 pt-2.5 pb-safe bg-[#121418] border-t border-[#1E2128] shrink-0">
            <button
              type="button"
              onClick={() => triggerManualClick('left')}
              className="min-h-[54px] rounded-xl bg-[#1C1F26] active:bg-[#272B35] border border-[#282C34] text-sm font-medium text-[#E8EAEE] transition-colors"
            >
              Left Click
            </button>
            <button
              type="button"
              onClick={() => triggerManualClick('right')}
              className="min-h-[54px] rounded-xl bg-[#1C1F26] active:bg-[#272B35] border border-[#282C34] text-sm font-medium text-[#E8EAEE] transition-colors"
            >
              Right Click
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Đóng Trackpad"
              className="min-h-[54px] min-w-[54px] rounded-xl bg-[#181A20] active:bg-[#252932] border border-[#282C34] text-[#9EA4B0] flex items-center justify-center transition-colors"
            >
              <ChevronDown className="w-5 h-5" />
            </button>
          </div>
        </motion.section>
      )}
    </AnimatePresence>
  );
}
