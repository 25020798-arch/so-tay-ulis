# Sổ tay sinh viên ULIS 2026 (không chính thức)

Trang tổng hợp thông tin cho sinh viên Trường Đại học Ngoại ngữ – ĐHQGHN: Portal, học phí, học bổng, quy chế, bản đồ khuôn viên, trợ lý hỏi đáp (hỏi tiếng Việt hoặc tiếng Anh) và tìm kiếm có lọc theo năm học.

Đây là dự án của sinh viên, không phải ấn phẩm chính thức của Nhà trường. Thông tin quan trọng cần xác nhận lại qua kênh chính thức của Trường.

Trang tĩnh (HTML/CSS/JS, không cần build). Mở `index.html` hoặc bật GitHub Pages (Settings → Pages → Deploy from branch → `main` / root).
Trên GitHub Pages trợ lý dùng bộ tìm từ khóa có sẵn, không gọi AI.

## Bật trợ lý AI (tùy chọn)
Trợ lý AI cần một máy chủ nhỏ (Netlify Function `netlify/functions/hoi.mjs`) và một khóa API (`GEMINI_API_KEY` của Google, có gói miễn phí, hoặc `ANTHROPIC_API_KEY`). Khóa chỉ đặt trong Netlify → Site settings → Environment variables, không đưa vào repo.
Nếu trang chạy ở chỗ khác (GitHub Pages), thêm vào `index.html` trong `<head>`: `<meta name="ulis-api" content="https://TEN-SITE.netlify.app/api/hoi">`.
