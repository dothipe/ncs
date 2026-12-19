# Cài phần mềm tổ chức giải trên Google Sheet

Cài một lần, mất khoảng 5 phút. Cần 2 file: **Code.gs** (phần mềm) và **DuLieuMau.gs** (dữ liệu VSC 2025 để chạy thử, không bắt buộc).

## 1. Tạo file Google Sheet và dán mã

1. Mở **sheets.new** trên trình duyệt máy tính để tạo một Google Sheet trống. Đặt tên, ví dụ "VSC 2025 chạy thử".
2. Vào menu **Tiện ích mở rộng → Apps Script**. Một tab mới mở ra, có sẵn file `Code.gs` với vài dòng mẫu.
3. Xóa hết nội dung có sẵn trong `Code.gs`, rồi dán **toàn bộ** nội dung file **Code.gs**.
4. Bấm dấu **+** cạnh chữ "Tệp" → **Tập lệnh**, đặt tên `DuLieuMau`, rồi dán toàn bộ file **DuLieuMau.gs** vào.
5. Bấm biểu tượng 💾 (hoặc Ctrl+S) để lưu.

## 2. Cấp quyền lần đầu

1. Quay lại tab Google Sheet, bấm **F5** để tải lại. Trên thanh menu sẽ có thêm **🎯 Tổ chức giải** (đợi vài giây).
2. Bấm vào một mục bất kỳ trong menu. Google sẽ hỏi cấp quyền:
   - Bấm **Tiếp tục**, chọn tài khoản Google của bạn.
   - Nếu hiện "Google chưa xác minh ứng dụng này": bấm **Nâng cao** → **Đi tới ... (không an toàn)**. Đây là mã do chính bạn dán vào nên an toàn, Google chỉ cảnh báo vì mã chưa đăng ký với họ.
   - Bấm **Cho phép**.
3. Bấm lại mục menu lúc nãy.

## 3. Chạy thử với dữ liệu VSC 2025

Bấm **🎯 Tổ chức giải → Nạp dữ liệu chạy thử VSC 2025**. Đợi khoảng 1 phút. Sau đó:

- Mở sheet **BIA ĐỔ**, sửa thử một điểm. Cột ĐIỂM XÉT, KẾT QUẢ và HẠNG tự đổi sau 1–2 giây.
- Thử xóa số SOLO của SBD 9 ở vòng VÒNG II 15M: cả nhóm 190 điểm chuyển sang **CẦN SOLO**.
- Mở **IN DANH SÁCH**, chọn nội dung và vòng số ở ô vàng: danh sách loạt/lane hiện ra, bấm Ctrl+P để in.
- Mở **BẢNG XẾP HẠNG**, chọn nội dung để xem hạng và giải.

## 4. Dùng cho giải thật

Tạo một file Google Sheet mới cho mỗi giải, dán lại **Code.gs** (không cần DuLieuMau), rồi làm theo menu:

1. **1. Tạo cấu trúc file**: tạo các sheet HƯỚNG DẪN, CÀI ĐẶT, ĐĂNG KÝ...
2. Sửa sheet **CÀI ĐẶT**: tên giải, các nội dung, các vòng (cộng dồn từ vòng nào, số người đi tiếp, bằng điểm thì SOLO hay LẤY HẾT), các mức giải.
3. **2. Cập nhật cột nội dung ở sheet đăng ký**, rồi nhập danh sách VĐV vào **ĐĂNG KÝ** (và **ĐĂNG KÝ TEAM** nếu có đồng đội).
4. **3. Bốc thăm SBD**: máy chia số và tách người cùng team ra xa nhau. Người đã tự ghi số được giữ nguyên.
5. **5. Tạo / cập nhật sheet nội dung**: mỗi nội dung một sheet, xếp theo SBD.
6. Trọng tài Điểm gõ điểm từ tờ A5 (đã nhân hệ số) vào cột **ĐIỂM** của từng vòng. Máy tự tính ngay.

Có VĐV đăng ký muộn thì thêm vào ĐĂNG KÝ, bấm lại menu 3 rồi menu 5. Điểm đã nhập được giữ nguyên.

## 5. Chia sẻ

- Trọng tài Điểm là người duy nhất cần quyền **Chỉnh sửa**.
- BTC và người khác chỉ cần quyền **Xem**.
- **Bảng điểm trực tiếp** cho khán giả (không bắt buộc): bấm menu **Link bảng điểm trực tiếp** và làm theo 5 bước hiện ra. Khán giả mở link trên điện thoại, trang tự làm mới mỗi 20 giây và không sửa được gì.

## Lưu ý

- Nhập nhầm thì gõ lại số đúng hoặc bấm Ctrl+Z. Mọi thay đổi đều xem lại được ở **Tệp → Nhật ký phiên bản**.
- Nếu dán cả cột điểm một lúc mà máy chưa tính, bấm **Tính lại tất cả**.
- Không xóa dòng VĐV trong sheet nội dung. Ai bỏ thi thì đánh **x** ở cột BỎ THI.
