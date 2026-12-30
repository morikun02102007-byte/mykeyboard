'use client';

import React, { useState, useCallback } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  CornerDownLeft,
  Delete,
  ArrowBigUp,
  Keyboard as KeyboardIcon,
  Hash,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  ChevronDown,
} from 'lucide-react';
import type { KeyPressPayload } from '@/lib/socket';

interface KeyboardProps {
  onKeyPress: (payload: KeyPressPayload) => void;
  connected: boolean;
}

type KeyDef = {
  id: string;
  label: string;
  shiftLabel?: string;
  key: string;
  shiftKey?: string;
  code: string;
  keyCode: number;
  flex?: number;
  variant?: 'default' | 'modifier' | 'accent' | 'space';
  icon?: 'backspace' | 'enter' | 'shift' | 'up' | 'down' | 'left' | 'right';
  isModifier?: 'shift' | 'ctrl' | 'alt' | 'meta' | 'caps';
};

// Hàng phím số tiêu chuẩn
const NUMBER_ROW: KeyDef[] = [
  { id: 'grave', label: '`', shiftLabel: '~', key: '`', shiftKey: '~', code: 'Backquote', keyCode: 192, flex: 0.9 },
  { id: '1', label: '1', shiftLabel: '!', key: '1', shiftKey: '!', code: 'Digit1', keyCode: 49 },
  { id: '2', label: '2', shiftLabel: '@', key: '2', shiftKey: '@', code: 'Digit2', keyCode: 50 },
  { id: '3', label: '3', shiftLabel: '#', key: '3', shiftKey: '#', code: 'Digit3', keyCode: 51 },
  { id: '4', label: '4', shiftLabel: '$', key: '4', shiftKey: '$', code: 'Digit4', keyCode: 52 },
  { id: '5', label: '5', shiftLabel: '%', key: '5', shiftKey: '%', code: 'Digit5', keyCode: 53 },
  { id: '6', label: '6', shiftLabel: '^', key: '6', shiftKey: '^', code: 'Digit6', keyCode: 54 },
  { id: '7', label: '7', shiftLabel: '&', key: '7', shiftKey: '&', code: 'Digit7', keyCode: 55 },
  { id: '8', label: '8', shiftLabel: '*', key: '8', shiftKey: '*', code: 'Digit8', keyCode: 56 },
  { id: '9', label: '9', shiftLabel: '(', key: '9', shiftKey: '(', code: 'Digit9', keyCode: 57 },
  { id: '0', label: '0', shiftLabel: ')', key: '0', shiftKey: ')', code: 'Digit0', keyCode: 48 },
  { id: 'minus', label: '-', shiftLabel: '_', key: '-', shiftKey: '_', code: 'Minus', keyCode: 189 },
  { id: 'equal', label: '=', shiftLabel: '+', key: '=', shiftKey: '+', code: 'Equal', keyCode: 187 },
  { id: 'bksp', label: 'Del', key: 'Backspace', code: 'Backspace', keyCode: 8, flex: 1.5, variant: 'modifier', icon: 'backspace' },
];

// Hàng QWERTY
const QWERTY_ROW: KeyDef[] = [
  { id: 'tab', label: 'Tab', key: 'Tab', code: 'Tab', keyCode: 9, flex: 1.35, variant: 'modifier' },
  { id: 'q', label: 'q', key: 'q', shiftKey: 'Q', code: 'KeyQ', keyCode: 81 },
  { id: 'w', label: 'w', key: 'w', shiftKey: 'W', code: 'KeyW', keyCode: 87 },
  { id: 'e', label: 'e', key: 'e', shiftKey: 'E', code: 'KeyE', keyCode: 69 },
  { id: 'r', label: 'r', key: 'r', shiftKey: 'R', code: 'KeyR', keyCode: 82 },
  { id: 't', label: 't', key: 't', shiftKey: 'T', code: 'KeyT', keyCode: 84 },
  { id: 'y', label: 'y', key: 'y', shiftKey: 'Y', code: 'KeyY', keyCode: 89 },
  { id: 'u', label: 'u', key: 'u', shiftKey: 'U', code: 'KeyU', keyCode: 85 },
  { id: 'i', label: 'i', key: 'i', shiftKey: 'I', code: 'KeyI', keyCode: 73 },
  { id: 'o', label: 'o', key: 'o', shiftKey: 'O', code: 'KeyO', keyCode: 79 },
  { id: 'p', label: 'p', key: 'p', shiftKey: 'P', code: 'KeyP', keyCode: 80 },
  { id: 'lb', label: '[', shiftLabel: '{', key: '[', shiftKey: '{', code: 'BracketLeft', keyCode: 219 },
  { id: 'rb', label: ']', shiftLabel: '}', key: ']', shiftKey: '}', code: 'BracketRight', keyCode: 221 },
  { id: 'bslash', label: '\\', shiftLabel: '|', key: '\\', shiftKey: '|', code: 'Backslash', keyCode: 220, flex: 1.15 },
];

// Hàng Home
const HOME_ROW: KeyDef[] = [
  { id: 'caps', label: 'Caps', key: 'CapsLock', code: 'CapsLock', keyCode: 20, flex: 1.55, variant: 'modifier', isModifier: 'caps' },
  { id: 'a', label: 'a', key: 'a', shiftKey: 'A', code: 'KeyA', keyCode: 65 },
  { id: 's', label: 's', key: 's', shiftKey: 'S', code: 'KeyS', keyCode: 83 },
  { id: 'd', label: 'd', key: 'd', shiftKey: 'D', code: 'KeyD', keyCode: 68 },
  { id: 'f', label: 'f', key: 'f', shiftKey: 'F', code: 'KeyF', keyCode: 70 },
  { id: 'g', label: 'g', key: 'g', shiftKey: 'G', code: 'KeyG', keyCode: 71 },
  { id: 'h', label: 'h', key: 'h', shiftKey: 'H', code: 'KeyH', keyCode: 72 },
  { id: 'j', label: 'j', key: 'j', shiftKey: 'J', code: 'KeyJ', keyCode: 74 },
  { id: 'k', label: 'k', key: 'k', shiftKey: 'K', code: 'KeyK', keyCode: 75 },
  { id: 'l', label: 'l', key: 'l', shiftKey: 'L', code: 'KeyL', keyCode: 76 },
  { id: 'semi', label: ';', shiftLabel: ':', key: ';', shiftKey: ':', code: 'Semicolon', keyCode: 186 },
  { id: 'quote', label: "'", shiftLabel: '"', key: "'", shiftKey: '"', code: 'Quote', keyCode: 222 },
  { id: 'enter', label: 'Enter', key: 'Enter', code: 'Enter', keyCode: 13, flex: 1.95, variant: 'accent', icon: 'enter' },
];

// Hàng Z–M
const BOTTOM_ALPHA_ROW: KeyDef[] = [
  { id: 'lshift', label: 'Shift', key: 'Shift', code: 'ShiftLeft', keyCode: 16, flex: 1.9, variant: 'modifier', icon: 'shift', isModifier: 'shift' },
  { id: 'z', label: 'z', key: 'z', shiftKey: 'Z', code: 'KeyZ', keyCode: 90 },
  { id: 'x', label: 'x', key: 'x', shiftKey: 'X', code: 'KeyX', keyCode: 88 },
  { id: 'c', label: 'c', key: 'c', shiftKey: 'C', code: 'KeyC', keyCode: 67 },
  { id: 'v', label: 'v', key: 'v', shiftKey: 'V', code: 'KeyV', keyCode: 86 },
  { id: 'b', label: 'b', key: 'b', shiftKey: 'B', code: 'KeyB', keyCode: 66 },
  { id: 'n', label: 'n', key: 'n', shiftKey: 'N', code: 'KeyN', keyCode: 78 },
  { id: 'm', label: 'm', key: 'm', shiftKey: 'M', code: 'KeyM', keyCode: 77 },
  { id: 'comma', label: ',', shiftLabel: '<', key: ',', shiftKey: '<', code: 'Comma', keyCode: 188 },
  { id: 'dot', label: '.', shiftLabel: '>', key: '.', shiftKey: '>', code: 'Period', keyCode: 190 },
  { id: 'slash', label: '/', shiftLabel: '?', key: '/', shiftKey: '?', code: 'Slash', keyCode: 191 },
  { id: 'rshift', label: 'Shift', key: 'Shift', code: 'ShiftRight', keyCode: 16, flex: 1.9, variant: 'modifier', icon: 'shift', isModifier: 'shift' },
];

// Hàng điều khiển & phím Space
const MODIFIER_ROW: KeyDef[] = [
  { id: 'lctrl', label: 'Ctrl', key: 'Control', code: 'ControlLeft', keyCode: 17, flex: 1.25, variant: 'modifier', isModifier: 'ctrl' },
  { id: 'meta', label: 'Win', key: 'Meta', code: 'MetaLeft', keyCode: 91, flex: 1.15, variant: 'modifier', isModifier: 'meta' },
  { id: 'lalt', label: 'Alt', key: 'Alt', code: 'AltLeft', keyCode: 18, flex: 1.15, variant: 'modifier', isModifier: 'alt' },
  { id: 'space', label: 'Space', key: ' ', code: 'Space', keyCode: 32, flex: 4.9, variant: 'space' },
  { id: 'ralt', label: 'Alt', key: 'Alt', code: 'AltRight', keyCode: 18, flex: 1.1, variant: 'modifier', isModifier: 'alt' },
  { id: 'rctrl', label: 'Ctrl', key: 'Control', code: 'ControlRight', keyCode: 17, flex: 1.15, variant: 'modifier', isModifier: 'ctrl' },
  { id: 'left', label: 'Left', key: 'ArrowLeft', code: 'ArrowLeft', keyCode: 37, flex: 0.9, variant: 'modifier', icon: 'left' },
  { id: 'up', label: 'Up', key: 'ArrowUp', code: 'ArrowUp', keyCode: 38, flex: 0.9, variant: 'modifier', icon: 'up' },
  { id: 'down', label: 'Down', key: 'ArrowDown', code: 'ArrowDown', keyCode: 40, flex: 0.9, variant: 'modifier', icon: 'down' },
  { id: 'right', label: 'Right', key: 'ArrowRight', code: 'ArrowRight', keyCode: 39, flex: 0.9, variant: 'modifier', icon: 'right' },
];

// Hàng phím phụ bên trên (Esc + nhanh)
const TOP_UTILITY_ROW: KeyDef[] = [
  { id: 'esc', label: 'Esc', key: 'Escape', code: 'Escape', keyCode: 27, flex: 1.1, variant: 'modifier' },
  { id: 'f1', label: 'F1', key: 'F1', code: 'F1', keyCode: 112, variant: 'modifier' },
  { id: 'f2', label: 'F2', key: 'F2', code: 'F2', keyCode: 113, variant: 'modifier' },
  { id: 'f3', label: 'F3', key: 'F3', code: 'F3', keyCode: 114, variant: 'modifier' },
  { id: 'f4', label: 'F4', key: 'F4', code: 'F4', keyCode: 115, variant: 'modifier' },
  { id: 'f5', label: 'F5', key: 'F5', code: 'F5', keyCode: 116, variant: 'modifier' },
  { id: 'f6', label: 'F6', key: 'F6', code: 'F6', keyCode: 117, variant: 'modifier' },
  { id: 'f7', label: 'F7', key: 'F7', code: 'F7', keyCode: 118, variant: 'modifier' },
  { id: 'f8', label: 'F8', key: 'F8', code: 'F8', keyCode: 119, variant: 'modifier' },
  { id: 'f9', label: 'F9', key: 'F9', code: 'F9', keyCode: 120, variant: 'modifier' },
  { id: 'f10', label: 'F10', key: 'F10', code: 'F10', keyCode: 121, variant: 'modifier' },
  { id: 'f11', label: 'F11', key: 'F11', code: 'F11', keyCode: 122, variant: 'modifier' },
  { id: 'f12', label: 'F12', key: 'F12', code: 'F12', keyCode: 123, variant: 'modifier' },
];

const STANDARD_ROWS = [
  TOP_UTILITY_ROW,
  NUMBER_ROW,
  QWERTY_ROW,
  HOME_ROW,
  BOTTOM_ALPHA_ROW,
  MODIFIER_ROW,
];

// Layout Numpad đầy đủ: 0-9, ., Enter, +, -, *, /, Num, Clear, Backspace
const NUMPAD_KEYS: Array<KeyDef & { colSpan?: number; rowSpan?: number }> = [
  { id: 'numlock', label: 'Num', key: 'NumLock', code: 'NumLock', keyCode: 144, variant: 'modifier' },
  { id: 'np-div', label: '/', key: '/', code: 'NumpadDivide', keyCode: 111, variant: 'modifier' },
  { id: 'np-mul', label: '*', key: '*', code: 'NumpadMultiply', keyCode: 106, variant: 'modifier' },
  { id: 'np-sub', label: '-', key: '-', code: 'NumpadSubtract', keyCode: 109, variant: 'modifier' },

  { id: 'np-7', label: '7', key: '7', code: 'Numpad7', keyCode: 103 },
  { id: 'np-8', label: '8', key: '8', code: 'Numpad8', keyCode: 104 },
  { id: 'np-9', label: '9', key: '9', code: 'Numpad9', keyCode: 105 },
  { id: 'np-add', label: '+', key: '+', code: 'NumpadAdd', keyCode: 107, variant: 'modifier', rowSpan: 2 },

  { id: 'np-4', label: '4', key: '4', code: 'Numpad4', keyCode: 100 },
  { id: 'np-5', label: '5', key: '5', code: 'Numpad5', keyCode: 101 },
  { id: 'np-6', label: '6', key: '6', code: 'Numpad6', keyCode: 102 },

  { id: 'np-1', label: '1', key: '1', code: 'Numpad1', keyCode: 97 },
  { id: 'np-2', label: '2', key: '2', code: 'Numpad2', keyCode: 98 },
  { id: 'np-3', label: '3', key: '3', code: 'Numpad3', keyCode: 99 },
  { id: 'np-enter', label: 'Enter', key: 'Enter', code: 'NumpadEnter', keyCode: 13, variant: 'accent', icon: 'enter', rowSpan: 2 },

  { id: 'np-0', label: '0', key: '0', code: 'Numpad0', keyCode: 96, colSpan: 2 },
  { id: 'np-dot', label: '.', key: '.', code: 'NumpadDecimal', keyCode: 110 },
];

export default function Keyboard({ onKeyPress, connected }: KeyboardProps) {
  const [layoutMode, setLayoutMode] = useState<'standard' | 'numpad'>('standard');
  const [activeKeyId, setActiveKeyId] = useState<string | null>(null);
  const [lastSentLabel, setLastSentLabel] = useState<string>('Sẵn sàng');

  // Trạng thái giữ các phím bổ trợ (Shift, Ctrl, Alt, Meta, CapsLock)
  const [shiftActive, setShiftActive] = useState(false);
  const [capsActive, setCapsActive] = useState(false);
  const [ctrlActive, setCtrlActive] = useState(false);
  const [altActive, setAltActive] = useState(false);
  const [metaActive, setMetaActive] = useState(false);

  const isUpperCase = shiftActive !== capsActive;

  const triggerHaptic = () => {
    if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
      try {
        navigator.vibrate(8);
      } catch {
        // ignore if unsupported
      }
    }
  };

  const handlePress = useCallback(
    (def: KeyDef, source: 'standard' | 'numpad') => {
      triggerHaptic();
      setActiveKeyId(def.id);
      window.setTimeout(() => {
        setActiveKeyId((curr) => (curr === def.id ? null : curr));
      }, 110);

      // Xử lý bật/tắt phím bổ trợ cục bộ trước khi gửi sự kiện lên máy tính
      if (def.isModifier === 'shift') {
        setShiftActive((v) => !v);
        setLastSentLabel('Shift');
        onKeyPress({
          key: 'Shift',
          code: def.code,
          keyCode: def.keyCode,
          label: 'Shift',
          shiftKey: !shiftActive,
          ctrlKey: ctrlActive,
          altKey: altActive,
          metaKey: metaActive,
          source,
        });
        return;
      }
      if (def.isModifier === 'caps') {
        setCapsActive((v) => !v);
        setLastSentLabel('CapsLock');
        onKeyPress({
          key: 'CapsLock',
          code: def.code,
          keyCode: def.keyCode,
          label: 'CapsLock',
          source,
        });
        return;
      }
      if (def.isModifier === 'ctrl') {
        setCtrlActive((v) => !v);
        setLastSentLabel('Ctrl');
        onKeyPress({ key: 'Control', code: def.code, keyCode: def.keyCode, label: 'Ctrl', ctrlKey: !ctrlActive, source });
        return;
      }
      if (def.isModifier === 'alt') {
        setAltActive((v) => !v);
        setLastSentLabel('Alt');
        onKeyPress({ key: 'Alt', code: def.code, keyCode: def.keyCode, label: 'Alt', altKey: !altActive, source });
        return;
      }
      if (def.isModifier === 'meta') {
        setMetaActive((v) => !v);
        setLastSentLabel('Win');
        onKeyPress({ key: 'Meta', code: def.code, keyCode: def.keyCode, label: 'Win', metaKey: !metaActive, source });
        return;
      }

      const isAlpha = def.key.length === 1 && /[a-z]/i.test(def.key);
      const outputKey = isAlpha
        ? isUpperCase
          ? def.shiftKey ?? def.key.toUpperCase()
          : def.key.toLowerCase()
        : shiftActive && def.shiftKey
          ? def.shiftKey
          : def.key;

      const displayLabel =
        outputKey === ' ' ? 'Space' : def.icon === 'enter' ? 'Enter' : def.icon === 'backspace' ? 'Backspace' : outputKey;

      setLastSentLabel(displayLabel);

      onKeyPress({
        key: outputKey,
        code: def.code,
        keyCode: def.keyCode,
        label: displayLabel,
        shiftKey: shiftActive,
        ctrlKey: ctrlActive,
        altKey: altActive,
        metaKey: metaActive,
        source,
      });

      // Tự động nhả các phím bổ trợ không khóa sau 1 ký tự thường
      if (shiftActive) setShiftActive(false);
      if (ctrlActive) setCtrlActive(false);
      if (altActive) setAltActive(false);
      if (metaActive) setMetaActive(false);
    },
    [altActive, ctrlActive, isUpperCase, metaActive, onKeyPress, shiftActive]
  );

  const isModifierLit = (def: KeyDef) => {
    if (def.isModifier === 'shift') return shiftActive;
    if (def.isModifier === 'caps') return capsActive;
    if (def.isModifier === 'ctrl') return ctrlActive;
    if (def.isModifier === 'alt') return altActive;
    if (def.isModifier === 'meta') return metaActive;
    return false;
  };

  const renderKeyContent = (def: KeyDef) => {
    if (def.icon === 'backspace') return <Delete className="w-4 h-4" strokeWidth={1.9} />;
    if (def.icon === 'enter') {
      return (
        <span className="flex items-center justify-center gap-1">
          <CornerDownLeft className="w-3.5 h-3.5" strokeWidth={2.2} />
          <span className="hidden sm:inline text-[11px] font-semibold">Enter</span>
        </span>
      );
    }
    if (def.icon === 'shift') return <ArrowBigUp className="w-4 h-4" strokeWidth={1.9} />;
    if (def.icon === 'left') return <ChevronLeft className="w-4 h-4" strokeWidth={2} />;
    if (def.icon === 'right') return <ChevronRight className="w-4 h-4" strokeWidth={2} />;
    if (def.icon === 'up') return <ChevronUp className="w-4 h-4" strokeWidth={2} />;
    if (def.icon === 'down') return <ChevronDown className="w-4 h-4" strokeWidth={2} />;

    const isAlpha = def.key.length === 1 && /[a-z]/i.test(def.key);
    if (isAlpha) {
      return isUpperCase ? def.label.toUpperCase() : def.label.toLowerCase();
    }
    if (def.shiftLabel) {
      return shiftActive ? def.shiftLabel : def.label;
    }
    return def.label;
  };

  return (
    <div className="flex flex-col h-full w-full select-none">
      {/* Thanh chuyển đổi Standard Keyboard / Numpad & phím vừa bấm */}
      <div className="flex items-center justify-between gap-3 px-3 sm:px-4 py-2.5 shrink-0">
        <div
          className="inline-flex items-center p-1 rounded-xl bg-[#16181C] border border-[#262A31]"
          role="tablist"
          aria-label="Chế độ bàn phím"
        >
          <button
            type="button"
            role="tab"
            aria-selected={layoutMode === 'standard'}
            onClick={() => setLayoutMode('standard')}
            className={`min-h-[38px] px-3.5 py-1.5 rounded-lg text-xs font-medium flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors ${
              layoutMode === 'standard'
                ? 'bg-[#282C34] text-[#F4F5F7] shadow-sm'
                : 'text-[#8C929D] hover:text-[#D5D8DE]'
            }`}
          >
            <KeyboardIcon className="w-3.5 h-3.5" />
            Standard Keyboard
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={layoutMode === 'numpad'}
            onClick={() => setLayoutMode('numpad')}
            className={`min-h-[38px] px-3.5 py-1.5 rounded-lg text-xs font-medium flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors ${
              layoutMode === 'numpad'
                ? 'bg-[#282C34] text-[#F4F5F7] shadow-sm'
                : 'text-[#8C929D] hover:text-[#D5D8DE]'
            }`}
          >
            <Hash className="w-3.5 h-3.5" />
            Numpad
          </button>
        </div>

        <div className="flex items-center gap-2 text-xs text-[#8C929D] min-w-0">
          <span className="font-mono text-[#E85D2A] truncate max-w-[110px] tabular-nums">
            {lastSentLabel}
          </span>
          {!connected && <span className="hidden sm:inline text-[#6E7480]">· Offline</span>}
        </div>
      </div>

      {/* Khung bàn phím cơ */}
      <div className="flex-1 min-h-0 px-1.5 sm:px-3 pb-1.5 flex flex-col justify-end">
        <AnimatePresence mode="wait" initial={false}>
          {layoutMode === 'standard' ? (
            <motion.div
              key="standard"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
              className="w-full h-full max-h-[460px] bg-[#14161A] border border-[#23272F] rounded-2xl p-1 sm:p-2.5 flex flex-col gap-1.5 sm:gap-2"
            >
              {STANDARD_ROWS.map((row, rowIndex) => (
                <div
                  key={rowIndex}
                  className={`flex w-full gap-[3px] sm:gap-1.5 ${rowIndex === 0 ? 'flex-[0.68]' : 'flex-1'}`}
                >
                  {row.map((def) => {
                    const pressed = activeKeyId === def.id;
                    const lit = isModifierLit(def);
                    const isAccent = def.variant === 'accent';
                    const isMod = def.variant === 'modifier';
                    const isSpace = def.variant === 'space';

                    return (
                      <button
                        key={def.id}
                        type="button"
                        onPointerDown={(e) => {
                          e.preventDefault();
                          handlePress(def, 'standard');
                        }}
                        style={{ flex: def.flex ?? 1 }}
                        aria-label={def.label}
                        className={`relative min-w-0 min-h-[36px] rounded-[6px] sm:rounded-[10px] font-mono font-medium transition-[transform,background-color,color] duration-75 flex items-center justify-center overflow-hidden ${
                          isAccent
                            ? `bg-[#E85D2A] text-white keycap-accent ${pressed ? 'keycap-accent-pressed bg-[#D45020]' : ''}`
                            : lit
                              ? 'bg-[#E85D2A]/20 text-[#FF8B5E] border border-[#E85D2A]/60 keycap-surface'
                              : isMod
                                ? `bg-[#1D2026] text-[#A8AEB8] keycap-surface hover:bg-[#23272F] ${pressed ? 'keycap-pressed bg-[#282D37] text-white' : ''}`
                                : isSpace
                                  ? `bg-[#242830] text-[#7D8491] keycap-surface hover:bg-[#2A2F38] ${pressed ? 'keycap-pressed bg-[#2E343E]' : ''}`
                                  : `bg-[#262A33] text-[#F2F3F5] keycap-surface hover:bg-[#2E333E] ${pressed ? 'keycap-pressed bg-[#343A46]' : ''}`
                        }`}
                      >
                        <span
                          className={`truncate px-[1px] leading-none ${
                            rowIndex === 0
                              ? 'text-[9px] sm:text-[11px]'
                              : isMod
                                ? 'text-[9px] sm:text-xs'
                                : 'text-[12px] sm:text-[15px]'
                          }`}
                        >
                          {renderKeyContent(def)}
                        </span>
                        {/* Vạch đèn chỉ báo siêu mảnh trên phím Caps / Shift khi bật */}
                        {lit && (
                          <span
                            aria-hidden="true"
                            className="absolute top-1 right-1 w-1.5 h-1.5 rounded-full bg-[#E85D2A]"
                          />
                        )}
                      </button>
                    );
                  })}
                </div>
              ))}
            </motion.div>
          ) : (
            <motion.div
              key="numpad"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
              className="w-full h-full max-h-[460px] bg-[#14161A] border border-[#23272F] rounded-2xl p-2 sm:p-3 flex flex-col gap-2"
            >
              {/* Hàng phụ nhanh trên Numpad */}
              <div className="grid grid-cols-4 gap-2 shrink-0">
                <button
                  type="button"
                  onPointerDown={(e) => {
                    e.preventDefault();
                    handlePress({ id: 'np-esc', label: 'Esc', key: 'Escape', code: 'Escape', keyCode: 27, variant: 'modifier' }, 'numpad');
                  }}
                  className="min-h-[44px] rounded-xl bg-[#1D2026] text-[#A8AEB8] font-mono text-xs font-medium keycap-surface"
                >
                  Esc
                </button>
                <button
                  type="button"
                  onPointerDown={(e) => {
                    e.preventDefault();
                    handlePress({ id: 'np-tab', label: 'Tab', key: 'Tab', code: 'Tab', keyCode: 9, variant: 'modifier' }, 'numpad');
                  }}
                  className="min-h-[44px] rounded-xl bg-[#1D2026] text-[#A8AEB8] font-mono text-xs font-medium keycap-surface"
                >
                  Tab
                </button>
                <button
                  type="button"
                  onPointerDown={(e) => {
                    e.preventDefault();
                    handlePress({ id: 'np-eq', label: '=', key: '=', code: 'NumpadEqual', keyCode: 187, variant: 'modifier' }, 'numpad');
                  }}
                  className="min-h-[44px] rounded-xl bg-[#1D2026] text-[#A8AEB8] font-mono text-base font-medium keycap-surface"
                >
                  =
                </button>
                <button
                  type="button"
                  onPointerDown={(e) => {
                    e.preventDefault();
                    handlePress({ id: 'np-bksp', label: 'Del', key: 'Backspace', code: 'Backspace', keyCode: 8, variant: 'modifier', icon: 'backspace' }, 'numpad');
                  }}
                  aria-label="Backspace"
                  className="min-h-[44px] rounded-xl bg-[#1D2026] text-[#A8AEB8] flex items-center justify-center keycap-surface"
                >
                  <Delete className="w-4 h-4" strokeWidth={1.9} />
                </button>
              </div>

              {/* Lưới Numpad chính 4x5 */}
              <div className="flex-1 grid grid-cols-4 grid-rows-5 gap-2">
                {NUMPAD_KEYS.map((def) => {
                  const pressed = activeKeyId === def.id;
                  const isAccent = def.variant === 'accent';
                  const isMod = def.variant === 'modifier';

                  return (
                    <button
                      key={def.id}
                      type="button"
                      onPointerDown={(e) => {
                        e.preventDefault();
                        handlePress(def, 'numpad');
                      }}
                      style={{
                        gridColumn: def.colSpan ? `span ${def.colSpan}` : undefined,
                        gridRow: def.rowSpan ? `span ${def.rowSpan}` : undefined,
                      }}
                      aria-label={def.label}
                      className={`min-h-[48px] rounded-xl font-mono font-semibold flex items-center justify-center transition-[transform,background-color] duration-75 tabular-nums ${
                        isAccent
                          ? `bg-[#E85D2A] text-white keycap-accent ${pressed ? 'keycap-accent-pressed bg-[#D45020]' : ''}`
                          : isMod
                            ? `bg-[#1D2026] text-[#C8CDD6] keycap-surface ${pressed ? 'keycap-pressed bg-[#282D37]' : ''}`
                            : `bg-[#262A33] text-[#F4F5F7] text-xl keycap-surface ${pressed ? 'keycap-pressed bg-[#343A46]' : ''}`
                      }`}
                    >
                      {def.icon === 'enter' ? (
                        <span className="flex flex-col items-center gap-1 text-xs">
                          <CornerDownLeft className="w-5 h-5" strokeWidth={2.2} />
                          Enter
                        </span>
                      ) : (
                        def.label
                      )}
                    </button>
                  );
                })}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
