# Ôn Thi Cuối Kỳ Triết Học Mác - Lênin (PTIT)

Web ôn trắc nghiệm cuối kỳ môn Triết học Mác - Lênin cho sinh viên PTIT, tổng hợp từ ngân hàng đề 511 câu hỏi (Chương 1: 168 câu, Chương 2: 155 câu, Chương 3: 188 câu).

🔗 **Dùng trực tiếp trên web:** https://triethoc-ptit.netlify.app/

> **Lưu ý:** Phần gợi ý và giải thích trong web được tổng hợp, đối chiếu lại từ giáo trình nên chỉ mang tính chất tham khảo. Mọi người nhớ kiểm tra lại với giáo trình chính thức hoặc slide của giảng viên cho chắc ăn nhé (nhất là mấy câu có gắn cảnh báo dễ nhầm).

## Có gì trong web này?

- **Ôn tập theo chương:** Có bảng chọn số câu để nhảy nhanh, tô màu rõ câu chưa làm / đúng / sai, lọc riêng câu sai để làm lại, và tự lưu vị trí câu đang học dở.
- **Gợi ý & Giải thích:** Bấm `Gợi ý (H)` nếu muốn xem gợi ý trước mà không lộ đáp án; chọn xong sẽ hiện giải thích ngắn kèm từ khóa chốt nhanh.
- **Chế độ Nhồi nhanh:** Ẩn 3 đáp án nhiễu, chỉ hiện câu hỏi + đáp án đúng + mẹo nhớ, có ô tìm kiếm nhanh theo từ khóa.
- **Thi thử 50 câu (40 phút):** Chọn thi full 3 chương (tỉ lệ 16 - 15 - 19) hoặc thi riêng từng chương, nộp bài chấm điểm thang 10 và xem lại chi tiết câu sai.
- **Trợ lý AI Gemini (tùy chọn, chạy theo yêu cầu):** Vào `💾 Dữ liệu → 🤖 Cấu hình Gemini AI` để nhập API Key (lưu cục bộ trên trình duyệt), tự động lọc danh sách model **Free Tier** kèm nhãn hạn mức RPM/ngày (ưu tiên `gemini-3.5-flash-lite` làm model chính, `gemini-3.1-flash-lite` làm dự phòng chống lỗi 503/429) và theo dõi bộ đếm lượt gọi trong ngày. Dùng nút **📊 AI Chẩn đoán điểm yếu** (ở Tab Ôn tập hoặc sau khi nộp Thi thử) để tổng hợp lỗ hổng kiến thức, và nút **🤖 Hỏi sâu hơn** trong hộp giải thích để xem ví dụ đời thường + phân tích đáp án nhiễu.
- **Lưu tiến độ:** Tự lưu trên trình duyệt, có Dark/Light mode và xuất/nhập file JSON nếu muốn chuyển máy.

## Phím tắt

- `1`–`4` hoặc `A`–`D`: Chọn đáp án
- `Enter` / `Space` / `→`: Câu tiếp theo
- `←`: Câu trước
- `H`: Bật / tắt Gợi ý hoặc Giải thích
- `Esc`: Đóng bảng chọn câu / menu

## Chạy trên máy (nếu muốn dùng offline)

Nếu không muốn dùng bản web tại https://triethoc-ptit.netlify.app/, bạn có thể tải về chạy local bằng Python:

```bash
git clone https://github.com/hth-88/triet-quiz-app.git
cd triet-quiz-app
python -m http.server 8000
```

Xong mở trình duyệt vào `http://localhost:8000`.
