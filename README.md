# Ôn thi Triết học Mác - Lênin (PTIT)

App web tĩnh ôn trắc nghiệm cuối kỳ môn Triết học Mác - Lênin (PTIT), tổng hợp 511 câu hỏi (Chương 1: 168, Chương 2: 155, Chương 3: 188) kèm giải thích và mẹo nhớ. Dùng trực tiếp tại https://triethoc-ptit.netlify.app/ (nội dung giải thích chỉ để tham khảo, nên đối chiếu lại giáo trình hoặc slide giảng viên với các câu gắn nhãn lệch giáo trình).

## Chức năng chính

- **Ôn tập theo chương:** Lọc theo chương, trạng thái (chưa làm, sai, đúng, lệch giáo trình), có lưới nhảy nhanh câu hỏi, lặp lại câu vừa sai và ghi chú cá nhân cho từng câu.
- **Đánh dấu câu lệch giáo trình & Liên hệ nhanh:** Các câu có lưu ý riêng (`warn`) được gắn viền + nhãn cảnh báo; khi xem giải thích sẽ tự hiện thẻ tóm tắt nhân vật/trường phái liên quan (nếu câu có nhắc tới).
- **Nhồi nhanh:** Xem danh sách câu hỏi kèm đủ 4 đáp án (tô sẵn đáp án đúng), giải thích, ghi chú và ô tìm kiếm theo từ khóa.
- **Thi thử 50 câu (40 phút):** Tick chọn linh hoạt 1, 2 hoặc cả 3 chương (tự chia tỉ lệ theo số câu từng chương, full 3 chương là 16-15-19), chọn chấm ngay từng câu hoặc nộp bài mới chấm, xem lại đầy đủ 4 phương án sau khi nộp.
- **Phím tắt:** `1`–`4` hoặc `A`–`D` chọn đáp án, `Enter`/`Space`/`→` sang câu tiếp, `←` quay lại, `H` bật/tắt gợi ý hoặc giải thích.

## Chạy local

App viết bằng HTML/CSS/JS thuần nên chỉ cần mở qua HTTP server tĩnh (do `fetch` file JSON trong `data/`):

```bash
git clone https://github.com/hth-88/triet-quiz-app.git
cd triet-quiz-app
python -m http.server 8000
```

Mở trình duyệt vào `http://localhost:8000`.

## Gemini AI & Đồng bộ Cloud (tùy chọn)

- **Gemini AI:** Mở `Dữ liệu -> Cấu hình Gemini AI` để dán API Key (lưu trong `localStorage` của trình duyệt), tự lọc model Free Tier và dùng cho tính năng chẩn đoán điểm yếu / hỏi sâu hơn.
- **Đồng bộ Supabase:** Nếu `sync.js` đã cấu hình sẵn project Supabase, nhập mã phòng học (tối thiểu 6 ký tự) ở thanh trên cùng để đồng bộ tiến độ giữa các thiết bị; ngoài ra vẫn có Export/Import file JSON.
