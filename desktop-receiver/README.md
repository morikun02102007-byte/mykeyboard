# DeskPad Desktop Receiver (PC / Mac)

Script Python độc lập chạy trên máy tính để nhận tín hiệu bàn phím (`key:press`) và chuột (`mouse:move`, `mouse:click`) từ điện thoại (Next.js PWA) và mô phỏng thao tác thật trên hệ điều hành.

## 1. Cài đặt thư viện

```bash
pip install -r requirements.txt
```

> **Lưu ý trên macOS**: Lần đầu chạy, hãy cấp quyền **Accessibility** (Trợ năng) cho Terminal / IDE trong *System Settings → Privacy & Security → Accessibility* để `pyautogui` được phép điều khiển chuột và bàn phím.
>
> **Lưu ý trên Linux**: Nếu gặp lỗi `tkinter` hoặc X11, cài thêm `sudo apt install python3-tk python3-dev`.

## 2. Chạy script ghép nối

1. Mở ứng dụng **DeskPad** trên trình duyệt PC để xem **mã 6 chữ số**.
2. Mở ứng dụng **DeskPad** trên điện thoại, cài đặt PWA về màn hình chính, sau đó mở lại và nhập đúng mã 6 chữ số đó.
3. Chạy lệnh trên máy tính:

```bash
python receiver.py --url http://localhost:3000 --code 123456
```

(Thay `http://localhost:3000` bằng URL đang chạy ứng dụng và `123456` bằng mã 6 chữ số hiển thị trên màn hình PC. Tùy chọn `--sensitivity 1.8` để chỉnh độ nhạy chuột.)

## 3. Cơ chế dừng khẩn cấp

- Nhấn `Ctrl + C` trong Terminal, hoặc
- Di chuột sát vào góc trên cùng bên trái màn hình (Failsafe của `pyautogui`).
