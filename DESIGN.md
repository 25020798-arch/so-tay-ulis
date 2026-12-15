# Sổ Tay ULISER 2026: ghi chú thiết kế

Trang tra cứu độc lập của sinh viên (không phải trang chính thức của Trường). HTML/CSS/JS thuần, không build, ưu tiên máy tính.

## Hướng thiết kế (cập nhật theo feedback 11/2026)
Bố cục theo web chính thức của Trường (ulis.vnu.edu.vn): thanh xám trên cùng, banner trắng, thanh menu xanh #004780 có menu thả, nền trắng, tiêu đề xanh viết hoa, chân trang xanh đậm #001F38, nhấn vàng #F5B800.
Mỗi bài là một trang riêng (đường dẫn dạng `#portal-guide`), chỉ hiện một trang một lúc. Trang chủ chỉ có tìm kiếm, thẻ tra nhanh, tình huống thường gặp, chọn năm học.
Các lớp ghi đè nằm ở `v2.css` (nạp sau cùng); `v2.js` lo chuyển trang, thu gọn mục (details), đường dẫn "Trang chủ ›", nút lên đầu trang, đổi ngôn ngữ VI/EN (menu và tiêu đề; nội dung giữ tiếng Việt, kèm liên kết Google Translate), máy tính GPA.

## Màu và chủ đề
- Token ở `:root` trong `style.css`, được `v2.css` đổi sang xanh Trường + vàng; chế độ tối vẫn ở `ui.css` qua `data-theme="dark"`.

## Chữ
Bricolage Grotesque (tiêu đề), Be Vietnam Pro (nội dung), Noto Sans SC/JP/KR/Arabic/Cyrillic chỉ các ký tự đang dùng. Font tự host trong `assets/fonts`.

## Thành phần
- `style.css`: bố cục, Unit, bảng, thẻ tóm tắt, tab dọc (thanh dưới trên điện thoại).
- `ui.css`: chế độ tối, công tắc sáng/tối, chatbot, accordion `.acc`, danh sách tick.
- `content.css`: ảnh minh họa `.shot`, timeline `.tl`, bước `.flow`, danh bạ `.dir`, số liệu `.stats`, hai giai đoạn `.stages`.
- `map.css` + `map.js`: bản đồ SVG, chọn điểm A/B, đường đi ngắn nhất (Dijkstra), `window.ulisMap`.
- `brain.js` + `chat.js`: trợ lý tra cứu theo luật (không máy chủ), gợi ý từ, sửa lỗi gõ; hỏi "từ X đến Y" thì mở bản đồ.
- `dir.js`: lọc danh bạ, nút "Xem trên bản đồ".
- `assets/img`: ảnh cắt từ Sổ tay sinh viên 2026 để minh họa hướng dẫn.

## Quy tắc khi sửa
Không dùng phát biểu là trang chính thức; giữ nhãn "ước lượng" của bản đồ; cạnh tranh nội dung thì ưu tiên sổ tay chính thức 2026. Cần chạy lại kiểm tra tràn ngang ở 375px sau mỗi lần thêm khối nội dung.
