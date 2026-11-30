# ⚡ Ôn Thi Cuối Kỳ Triết Học Mác - Lênin — PTIT (511 Câu)

Ứng dụng web ôn thi cuối kỳ môn **Triết học Mác - Lênin** dành cho **sinh viên PTIT**. Bộ câu hỏi được tổng hợp từ **ngân hàng đề PTIT gồm 511 câu hỏi** chia theo 3 chương (**Chương 1: 168 câu**, **Chương 2: 155 câu**, **Chương 3: 188 câu**), chạy thuần trên trình duyệt — không cần cài đặt hay build tool.

> **⚠️ Lưu ý quan trọng:** Phần **gợi ý & giải thích** cho từng câu được phân tích, đối chiếu lại từ giáo trình Triết học Mác - Lênin và **chỉ mang tính chất tham khảo**. Sinh viên nên tự kiểm duyệt kỹ lại với giáo trình chính thức và tài liệu giảng viên (đặc biệt ở các câu có gắn cờ `⚠️ Lưu ý / Bẫy`).

## ✨ Tính năng nổi bật

- **🎯 Ôn tập kèm Lưới câu hỏi kiểu GPLX:**
  - Hiển thị trực quan 3 màu **Xám (chưa làm) / Xanh (đúng) / Đỏ (sai)** + thống kê tức thì `Đã làm X/Y • Đúng A • Sai B`, bấm vào số để nhảy câu ngay lập tức.
  - Bộ lọc theo **Phạm vi** (Tất cả / Chương 1 / 2 / 3) & **Trạng thái** (Tất cả / Chưa làm & Sai / Chỉ câu sai / Đã đúng), hỗ trợ xáo trộn câu hỏi & đáp án.
  - **Tự động lưu vị trí đang học** cho từng chương — tải lại trang hoặc tắt Xáo trộn sẽ quay đúng câu đang làm dở.
- **💡 Gợi ý tư duy & Giải thích sát từng câu (511/511 câu):**
  - Bấm `Gợi ý (H)` trước khi chọn để xem gợi ý ngắn **không lộ đáp án**.
  - Chọn xong tự động hiện giải thích sát giáo trình, cụm **Chốt nhanh** và cảnh báo **⚠️ Lưu ý / Bẫy** cho các câu dễ nhầm.
- **⚡ Chế độ Nhồi nhanh (Speed Read):** Ẩn 3 đáp án nhiễu, chỉ hiện Câu hỏi + Đáp án đúng + Mẹo nhớ, kèm thanh tìm kiếm nhanh theo từ khóa.
- **⏱️ Thi thử 50 câu / 40 phút (2 chế độ):**
  - **Full 3 chương** chuẩn tỉ lệ `16 C1 + 15 C2 + 19 C3` hoặc **Thi riêng 1 chương** (50 câu random).
  - Bảng mini-map 50 câu, đồng hồ đếm ngược, nộp bài chấm điểm thang 10 và lọc xem lại chi tiết câu sai.
- **💾 Lưu tiến độ an toàn:** Tự động lưu trên `localStorage`, hỗ trợ **Export / Import JSON** trong menu `Dữ liệu`, có chế độ **Dark / Light Mode**.

## ⌨️ Phím tắt điều khiển nhanh

| Phím | Chức năng |
| --- | --- |
| `1`–`4` hoặc `A`–`D` | Chọn đáp án theo thứ tự đang hiển thị |
| `Enter` / `Space` / `→` | Chuyển sang câu tiếp theo |
| `←` | Quay lại câu trước |
| `H` | Bật / tắt Gợi ý (trước khi chọn) hoặc Giải thích (sau khi chọn) |
| `Esc` | Đóng menu Dữ liệu hoặc Lưới câu hỏi trên mobile |

## 🚀 Chạy Local trên máy tính

Chỉ cần Python (không cần Node.js / npm):

```bash
git clone https://github.com/hth-88/triet-quiz-app.git
cd triet-quiz-app
python -m http.server 8000
```

Sau đó mở trình duyệt tại: **http://localhost:8000**

## 🌐 Deploy miễn phí lên Vercel / Netlify

Vì dự án thuần **HTML5 + CSS3 + Vanilla JS** (Zero-Build):

- **Vercel:** Import repo GitHub → **Framework Preset:** `Other` → **Build Command:** để trống → **Output Directory:** `.` → bấm **Deploy**.
- **Netlify:** Add new site → Import from Git → **Build command:** để trống → **Publish directory:** `.` → bấm **Deploy site**.
