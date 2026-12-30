const RECEIVER_PY = String.raw`#!/usr/bin/env python3
"""
DeskPad Desktop Receiver (Python)
---------------------------------
Chạy script này trên máy tính (Windows / macOS / Linux) để nhận tín hiệu
bàn phím & chuột cảm ứng từ điện thoại (Next.js PWA) theo thời gian thực
và mô phỏng thao tác chuột / bàn phím thật trên hệ điều hành.

Cách dùng:
  pip install -r requirements.txt
  python receiver.py --url https://<dia-chi-app> --code 123456
"""

import argparse
import json
import sys
import time
import urllib.error
import urllib.parse
import urllib.request

try:
    import pyautogui
except ImportError:
    print("Thiếu thư viện pyautogui. Hãy cài đặt bằng lệnh:")
    print("  pip install pyautogui")
    sys.exit(1)

# Tắt độ trễ mặc định 100ms của PyAutoGUI để di chuyển chuột mượt ở tần số cao
pyautogui.PAUSE = 0
pyautogui.MINIMUM_DURATION = 0
pyautogui.MINIMUM_SLEEP = 0
# Di chuột nhanh vào góc trên bên trái màn hình để dừng khẩn cấp nếu cần
pyautogui.FAILSAFE = True

# Ánh xạ phím từ Web KeyboardEvent.key -> tên phím của PyAutoGUI
WEB_TO_PYAUTOGUI_KEY = {
    "Enter": "enter",
    "Backspace": "backspace",
    "Tab": "tab",
    "Escape": "escape",
    " ": "space",
    "CapsLock": "capslock",
    "NumLock": "numlock",
    "ArrowLeft": "left",
    "ArrowRight": "right",
    "ArrowUp": "up",
    "ArrowDown": "down",
    "Delete": "delete",
    "Home": "home",
    "End": "end",
    "PageUp": "pageup",
    "PageDown": "pagedown",
}

for i in range(1, 13):
    WEB_TO_PYAUTOGUI_KEY[f"F{i}"] = f"f{i}"

MODIFIER_KEYS_ONLY = {"Shift", "Control", "Alt", "Meta"}


def handle_mouse_move(payload: dict, sensitivity: float) -> None:
    dx = float(payload.get("deltaX", 0)) * sensitivity
    dy = float(payload.get("deltaY", 0)) * sensitivity
    if dx == 0 and dy == 0:
        return
    # Di chuyển chuột tương đối theo deltaX / deltaY từ Trackpad trên điện thoại
    pyautogui.moveRel(dx, dy, duration=0)


def handle_mouse_click(payload: dict) -> None:
    button = payload.get("button", "left")
    if button not in ("left", "right"):
        button = "left"
    pyautogui.click(button=button)


def handle_key_press(payload: dict) -> None:
    key = payload.get("key", "")
    if not key or key in MODIFIER_KEYS_ONLY:
        return

    ctrl = bool(payload.get("ctrlKey", False))
    alt = bool(payload.get("altKey", False))
    meta = bool(payload.get("metaKey", False))
    shift = bool(payload.get("shiftKey", False))

    # Chuẩn hóa tên phím Command/Win theo hệ điều hành
    meta_key = "command" if sys.platform == "darwin" else "win"

    active_mods = []
    if ctrl:
        active_mods.append("ctrl")
    if alt:
        active_mods.append("alt")
    if meta:
        active_mods.append(meta_key)

    mapped = WEB_TO_PYAUTOGUI_KEY.get(key)
    if mapped:
        if shift and mapped in ("tab", "left", "right", "up", "down", "enter", "home", "end"):
            active_mods.append("shift")
        if active_mods:
            pyautogui.hotkey(*active_mods, mapped)
        else:
            pyautogui.press(mapped)
        return

    # Ký tự đơn (ASCII / số / ký hiệu)
    if len(key) == 1:
        if active_mods:
            pyautogui.hotkey(*active_mods, key.lower())
        else:
            # pyautogui.write hỗ trợ gõ ký tự ASCII chuẩn kể cả chữ hoa & ký hiệu (!, @, #, ...)
            pyautogui.write(key, interval=0)


def listen_sse(base_url: str, room_code: str, sensitivity: float) -> None:
    client_id = f"py_receiver_{int(time.time())}"
    params = urllib.parse.urlencode(
        {"room": room_code, "role": "desktop", "clientId": client_id}
    )
    stream_url = f"{base_url.rstrip('/')}/api/realtime?{params}"

    print(f"[DeskPad] Đang kết nối tới {base_url} (mã phòng: {room_code})...")

    while True:
        try:
            req = urllib.request.Request(
                stream_url,
                headers={
                    "Accept": "text/event-stream",
                    "Cache-Control": "no-cache",
                    "User-Agent": "DeskPad-Python-Receiver/1.0",
                },
            )
            with urllib.request.urlopen(req, timeout=60) as resp:
                print("[DeskPad] Đã kết nối thành công! Đang chờ lệnh từ điện thoại...")
                print("[DeskPad] Mẹo: Di chuột vào góc trên bên trái màn hình hoặc nhấn Ctrl+C để thoát.\n")

                for raw_line in resp:
                    line = raw_line.decode("utf-8", errors="ignore").strip()
                    if not line or line.startswith(":"):
                        continue
                    if not line.startswith("data:"):
                        continue

                    data_str = line[5:].strip()
                    try:
                        packet = json.loads(data_str)
                    except json.JSONDecodeError:
                        continue

                    event = packet.get("event")
                    payload = packet.get("payload") or {}

                    if event == "mouse:move":
                        handle_mouse_move(payload, sensitivity)
                    elif event == "mouse:click":
                        handle_mouse_click(payload)
                        print(f"  [Mouse] {payload.get('button', 'left').upper()} CLICK")
                    elif event == "key:press":
                        handle_key_press(payload)
                        label = payload.get("label") or payload.get("key")
                        print(f"  [Key]   {label} (code={payload.get('code')}, keyCode={payload.get('keyCode')})")
                    elif event == "pair:hello":
                        print("  [Pair]  Điện thoại đã ghép nối vào phòng!")
                    elif event == "pair:disconnect":
                        print("  [Pair]  Điện thoại đã ngắt kết nối.")

        except pyautogui.FailSafeException:
            print("\n[DeskPad] Đã kích hoạt Failsafe (chuột ở góc màn hình). Thoát an toàn.")
            break
        except KeyboardInterrupt:
            print("\n[DeskPad] Đã dừng receiver.")
            break
        except (urllib.error.URLError, TimeoutError, ConnectionError) as exc:
            print(f"[DeskPad] Mất kết nối ({exc}). Thử kết nối lại sau 2 giây...")
            time.sleep(2)


def main() -> None:
    parser = argparse.ArgumentParser(
        description="Nhận sự kiện bàn phím và chuột cảm ứng từ DeskPad PWA để điều khiển PC/Mac."
    )
    parser.add_argument(
        "--url",
        required=True,
        help="URL của ứng dụng DeskPad (ví dụ: https://your-app.run.app hoặc http://localhost:3000)",
    )
    parser.add_argument(
        "--code",
        required=True,
        help="Mã ghép nối 6 chữ số đang hiển thị trên màn hình PC",
    )
    parser.add_argument(
        "--sensitivity",
        type=float,
        default=1.4,
        help="Hệ số nhân độ nhạy chuột (mặc định: 1.4)",
    )
    args = parser.parse_args()

    code = args.code.strip()
    if len(code) != 6 or not code.isdigit():
        print("Lỗi: --code phải gồm đúng 6 chữ số (ví dụ: 842915).")
        sys.exit(1)

    listen_sse(args.url, code, args.sensitivity)


if __name__ == "__main__":
    main()
`;

const REQUIREMENTS_TXT = `pyautogui>=0.9.54\n`;

const README_MD = [
  '# DeskPad Desktop Receiver (PC / Mac)',
  '',
  'Script Python độc lập chạy trên máy tính để nhận tín hiệu bàn phím (`key:press`) và chuột (`mouse:move`, `mouse:click`) từ điện thoại (Next.js PWA) và mô phỏng thao tác thật trên hệ điều hành.',
  '',
  '## 1. Cài đặt thư viện',
  '',
  '```bash',
  'pip install -r requirements.txt',
  '```',
  '',
  '> **Lưu ý trên macOS**: Lần đầu chạy, hãy cấp quyền **Accessibility** (Trợ năng) cho Terminal / IDE trong *System Settings → Privacy & Security → Accessibility* để `pyautogui` được phép điều khiển chuột và bàn phím.',
  '>',
  '> **Lưu ý trên Linux**: Nếu gặp lỗi `tkinter` hoặc X11, cài thêm `sudo apt install python3-tk python3-dev`.',
  '',
  '## 2. Chạy script ghép nối',
  '',
  '1. Mở ứng dụng **DeskPad** trên trình duyệt PC để xem **mã 6 chữ số**.',
  '2. Mở ứng dụng **DeskPad** trên điện thoại, cài đặt PWA về màn hình chính, sau đó mở lại và nhập đúng mã 6 chữ số đó.',
  '3. Chạy lệnh trên máy tính:',
  '',
  '```bash',
  'python receiver.py --url http://localhost:3000 --code 123456',
  '```',
  '',
  '(Thay `http://localhost:3000` bằng URL đang chạy ứng dụng và `123456` bằng mã 6 chữ số hiển thị trên màn hình PC. Tùy chọn `--sensitivity 1.8` để chỉnh độ nhạy chuột.)',
  '',
  '## 3. Cơ chế dừng khẩn cấp',
  '',
  '- Nhấn `Ctrl + C` trong Terminal, hoặc',
  '- Di chuột sát vào góc trên cùng bên trái màn hình (Failsafe của `pyautogui`).',
  '',
].join('\n');

export const RECEIVER_FILES: Record<
  string,
  { filename: string; contentType: string; content: string }
> = {
  py: {
    filename: 'receiver.py',
    contentType: 'text/x-python; charset=utf-8',
    content: RECEIVER_PY,
  },
  requirements: {
    filename: 'requirements.txt',
    contentType: 'text/plain; charset=utf-8',
    content: REQUIREMENTS_TXT,
  },
  readme: {
    filename: 'README.md',
    contentType: 'text/markdown; charset=utf-8',
    content: README_MD,
  },
};
