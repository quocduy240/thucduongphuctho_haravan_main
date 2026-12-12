# Rà soát tuân thủ mô tả sản phẩm thực phẩm — Thực Dưỡng Phúc Thọ

> **Mục đích:** Loại bỏ hoàn toàn từ ngữ mang tính khẳng định chữa bệnh/điều trị bệnh lý khỏi mô tả sản phẩm thực phẩm (tuân thủ quy định quảng cáo thực phẩm & Google/Facebook Ads Policy).
> **Lưu ý triển khai D1 production:** Chủ shop vui lòng kiểm tra bảng đối chiếu bên dưới trước khi chạy `migrations/0025_product_copy_compliance.sql` lên Cloudflare D1 remote.

## Danh sách sản phẩm đã chuẩn hóa mô tả

| # | Handle | Sản phẩm | Từ khóa nhạy cảm cũ | Trạng thái duyệt |
|---|--------|----------|---------------------|------------------|
| 1 | `mat-dua-nuoc-co-dac-huu-co-vietnipa-hop-10-goi` | Mật Dừa Nước Cô Đặc Hữu Cơ VIETNIPA - Hộp 10 gói | tiểu đường | [ ] Chủ shop duyệt |
| 2 | `muoi-hong-himalaya-xay-nhuyen-vipep-hu-nhua-500g` | Muối Hồng Himalaya Xay Nhuyễn Vipep Hũ Nhựa 500g | thải độc, giải độc, huyết áp | [ ] Chủ shop duyệt |
| 3 | `muoi-hong-himalaya-nguyen-hat-vipep-hu-nhua-500g` | Muối Hồng Himalaya Nguyên Hạt Vipep Hũ Nhựa 500g | thải độc, giải độc, huyết áp | [ ] Chủ shop duyệt |
| 4 | `bot-san-day-460gr` | Bột Sắn Dây 460gr | giải độc | [ ] Chủ shop duyệt |
| 5 | `nhan-ban-tu-bot-nem-nguu-bang-1kg` | Bột Nêm Ngưu Báng 1kg | ung thư | [ ] Chủ shop duyệt |
| 6 | `gao-lut-nau-2kg` | GẠO LỨT NÂU NGUYÊN CÁM (2KG) | tiểu đường, huyết áp, điều trị | [ ] Chủ shop duyệt |
| 7 | `gao-lut-den-huyen-ngoc-2kg` | Gạo Lứt Đen Huyền Ngọc (2kg) | ung thư, tiểu đường | [ ] Chủ shop duyệt |
| 8 | `chiet-xuat-rau-cu-hon-hop-vegetable-drink-canh-duong-sinh-hoa-tan-h-60-goi` | Chiết xuất rau củ hỗn hợp ( Canh dưỡng sinh hòa tan 60 gói/H ) | giải độc, thải độc, điều trị, gout | [ ] Chủ shop duyệt |
| 9 | `tra-la-sen-20-goi` | Trà Lá Sen (20 gói) | huyết áp | [ ] Chủ shop duyệt |
| 10 | `gao-lut-tim-than-export-1kg` | Gạo lứt tím than Export - 1kg | huyết áp, tiểu đường | [ ] Chủ shop duyệt |
| 11 | `gao-lut-st25-export-tui-2kg` | Gạo Lứt ST25 Export - túi 2kg | đái tháo đường | [ ] Chủ shop duyệt |
| 12 | `dau-lang-do-huu-co-c-lavie-200g` | Đậu Lăng Đỏ Hữu Cơ C’Lavie 200g | tiểu đường | [ ] Chủ shop duyệt |
| 13 | `bot-nem-nguu-bang-450g` | Bột Nêm Ngưu Báng 450g | ung thư | [ ] Chủ shop duyệt |
| 14 | `bot-nem-nguu-bang-200-g` | Bột nêm Ngưu Báng 200 g | ung thư | [ ] Chủ shop duyệt |

## Chi tiết đối chiếu Trước / Sau

### 1. Mật Dừa Nước Cô Đặc Hữu Cơ VIETNIPA - Hộp 10 gói (`mat-dua-nuoc-co-dac-huu-co-vietnipa-hop-10-goi`)
- **Từ khóa cần sửa:** tiểu đường
- **Mô tả cũ (rút gọn):** Thương hiệu: Vietnipa Sản phẩm được chứng nhận hữu cơ USDA, EU, JAS 100% nguyên liệu hữu cơ, không biến đổi gen, không thuốc trừ sâu, không chất bảo quản Chỉ số đường huyết thấp (GI&lt;17), calories thấp Hàm lượng dinh dưỡng cao mang lại nhiều lợi ích cho sức ...
- **Mô tả mới (chuẩn thực phẩm):** Mật Dừa Nước Cô Đặc Hữu Cơ VIETNIPA (Hộp 10 gói) là chất tạo ngọt thực vật tự nhiên thu hoạch từ cuống dừa nước tại vùng ngập mặn Cần Giờ, đạt chứng nhận hữu cơ USDA, EU, JAS. Thành phần: 100% mật dừa nước hữu cơ cô đặc, không biến đổi gen, không thuốc trừ sâu, không chất bảo quản. Đặc điểm: Vị ngọt thanh dịu tự nhiên, chỉ số đường huyết thấp (GI thấp), phù hợp cho người ăn chay, ăn thực dưỡng và người muốn giảm đường tinh luyện trong bữa ăn hằng ngày. Cách dùng: Pha 1 gói với nước ấm, trà thảo mộc, sữa hạt, sinh tố hoặc dùng làm gia vị kho, làm bánh. Bảo quản: Nơi khô ráo, thoáng mát, tránh ánh nắng trực tiếp.

### 2. Muối Hồng Himalaya Xay Nhuyễn Vipep Hũ Nhựa 500g (`muoi-hong-himalaya-xay-nhuyen-vipep-hu-nhua-500g`)
- **Từ khóa cần sửa:** thải độc, giải độc, huyết áp
- **Mô tả cũ (rút gọn):** Muối là một khoáng chất thiết yếu, không chỉ giúp bảo quản thực phẩm, giúp đồ ăn ngon hơn mà còn đóng vai trò quan trọng trong nhiều quá trình sinh hóa của cơ thể con người. Chúng ta thường quen sử dụng muối iot thay vì muối hồng, và có lẽ muối hồng quen thuộc...
- **Mô tả mới (chuẩn thực phẩm):** Muối Hồng Himalaya Xay Nhuyễn Vipep (Hũ 500g) được khai thác từ mỏ muối đá tự nhiên vùng Himalaya, không tẩy trắng, không chất chống vón và giữ nguyên sắc hồng đặc trưng. Thành phần: 100% muối hồng đá tự nhiên dạng xay nhuyễn, dễ hòa tan khi nêm nếm. Đặc điểm: Vị mặn dịu thanh, không chát gắt, cung cấp khoáng chất tự nhiên giúp món canh, món kho, salad và nước chấm tròn vị hơn. Cách dùng: Dùng nêm nếm trực tiếp hằng ngày thay thế muối tinh luyện; dùng với lượng vừa phải theo khẩu vị nhạt lành mạnh của gia đình. Bảo quản: Đậy kín nắp hũ sau khi dùng, để nơi khô thoáng.

### 3. Muối Hồng Himalaya Nguyên Hạt Vipep Hũ Nhựa 500g (`muoi-hong-himalaya-nguyen-hat-vipep-hu-nhua-500g`)
- **Từ khóa cần sửa:** thải độc, giải độc, huyết áp
- **Mô tả cũ (rút gọn):** Muối là một khoáng chất thiết yếu, không chỉ giúp bảo quản thực phẩm, giúp đồ ăn ngon hơn mà còn đóng vai trò quan trọng trong nhiều quá trình sinh hóa của cơ thể con người. Chúng ta thường quen sử dụng muối iot thay vì muối hồng, và có lẽ muối hồng quen thuộc...
- **Mô tả mới (chuẩn thực phẩm):** Muối Hồng Himalaya Nguyên Hạt Vipep (Hũ 500g) là muối đá tự nhiên nguyên hạt chưa qua tinh luyện hóa học, không chất tẩy trắng và không phụ gia chống vón. Thành phần: 100% muối hồng Himalaya nguyên hạt. Đặc điểm: Vị mặn dịu tự nhiên, thích hợp xay trực tiếp bằng cối tiêu/muối hoặc nêm cho các món hầm, súp, nướng và muối rau củ. Cách dùng: Xay nhuyễn khi ăn hoặc hòa tan vào nước dùng, món hầm; sử dụng lượng vừa phải trong bữa ăn hằng ngày. Bảo quản: Đậy kín nắp, để nơi khô ráo, tránh độ ẩm cao.

### 4. Bột Sắn Dây 460gr (`bot-san-day-460gr`)
- **Từ khóa cần sửa:** giải độc
- **Mô tả cũ (rút gọn):** Mô tả sản phẩm Bột Sắn Dây của Tâm Minh Foods được chiết xuất tỉ mỉ từ những củ sắn dây tươi, giàu dưỡng chất. Trải qua nhiều công đoạn xử lý và lắng lọc công phu, sản phẩm giữ nguyên được độ tinh khiết và đặc tính thanh nhiệt vốn có của sắn dây tự nhiên. Với ...
- **Mô tả mới (chuẩn thực phẩm):** Bột Sắn Dây Nguyên Chất Tâm Minh Foods (460g) được tinh lọc nhiều lần từ củ sắn dây tươi chọn lọc, giữ trọn hương thơm nhẹ và sắc trắng mịn tự nhiên. Thành phần: 100% tinh bột sắn dây nguyên chất, không pha trộn, không chất bảo quản, không hương liệu. Đặc điểm: Vị thanh mát dịu nhẹ, dễ kết hợp trong thực đơn hằng ngày cho cả gia đình. Cách dùng: Hòa tan 1–2 muỗng bột với ít nước nguội rồi khuấy chín trên bếp lửa nhỏ đến khi bột trong mịn; hoặc dùng tạo độ sánh cho chè, súp và món xào. Bảo quản: Đóng kín nắp/túi sau khi sử dụng, để nơi khô thoáng.

### 5. Bột Nêm Ngưu Báng 1kg (`nhan-ban-tu-bot-nem-nguu-bang-1kg`)
- **Từ khóa cần sửa:** ung thư
- **Mô tả cũ (rút gọn):** Mô tả sản phẩm Củ ngưu báng (hay còn được gọi là ngưu bàng) là một loại cây có các bộ phận (rễ, thân, lá, củ) được sử dụng trong y học cổ truyền, với những công dụng tốt cho sức khoẻ. Theo tạp chí khoa học BMC (BioMedCentral) tại Anh, củ ngưu bàng có chứa chất...
- **Mô tả mới (chuẩn thực phẩm):** Bột Nêm Ngưu Báng Tâm Minh Foods (1kg) là gia vị thực vật thuần tự nhiên chế biến từ củ ngưu báng canh tác sạch kết hợp nấm đông cô và rau củ, mang đến vị ngọt thanh cho gian bếp không bột ngọt. Thành phần: Ngưu báng (30%), muối, nấm đông cô, cà rốt, miso, mầm lúa mì, chiết xuất nấm men, đường vàng. Ưu điểm 5 Không: Không bột ngọt công nghiệp (MSG), không đạm đậu nành, không chất bảo quản, không hương liệu/phẩm màu tổng hợp, không chất chống vón. Cách dùng: Nêm các món canh, kho, xào, lẩu, cháo thực dưỡng cho cả gia đình và trẻ nhỏ; có thể dùng chấm rau củ luộc. Bảo quản: Kéo khóa zip kín và bảo quản ngăn mát tủ lạnh sau khi mở túi để bột luôn tơi thơm. HSD: 12 tháng từ NSX.

### 6. GẠO LỨT NÂU NGUYÊN CÁM (2KG) (`gao-lut-nau-2kg`)
- **Từ khóa cần sửa:** tiểu đường, huyết áp, điều trị
- **Mô tả cũ (rút gọn):** Gạo Lứt Nâu Quy cách đóng gói: Túi PA hút chân không (2kg x 10 túi) Đặc tính sản phẩm: Hạt gạo dài, màu nâu đặc trưng, cơm ngọt, mềm và dẻo dai. Thành phần: Giống lúa ST25 ​Vùng nguyên liệu: Các tỉnh ven biển đồng bằng sông Mekong. ​Quy trình canh tác : Gạo...
- **Mô tả mới (chuẩn thực phẩm):** Gạo Lứt Nâu Nguyên Cám Cỏ May (Túi hút chân không 2kg) được sản xuất từ giống lúa ST25 canh tác tại vùng ven biển Đồng bằng sông Cửu Long, giữ nguyên lớp cám nâu giàu chất xơ và vitamin nhóm B. Đặc tính: Hạt gạo thon dài, màu nâu tự nhiên, khi nấu cơm mềm dẻo, ngọt hậu và thơm mùi cám mới. Quy trình bảo quản: Lúa được sấy, xay xát và trữ lạnh trong hệ thống silo hiện đại, đóng túi PA hút chân không không chất bảo quản. Cách nấu gợi ý: Vo nhẹ 1 lần, ngâm 2–4 giờ (hoặc nước ấm 40°C trong 1–2 giờ), nấu tỉ lệ 1 gạo : 1,5–1,8 nước bằng nồi cơm điện hoặc nồi áp suất; ủ thêm 15 phút trước khi dùng. Bảo quản: Để nơi khô ráo, thoáng mát; sau khi mở túi nên đựng hũ kín hoặc ngăn mát tủ lạnh.

### 7. Gạo Lứt Đen Huyền Ngọc (2kg) (`gao-lut-den-huyen-ngoc-2kg`)
- **Từ khóa cần sửa:** ung thư, tiểu đường
- **Mô tả cũ (rút gọn):** Gạo Lứt Đen Huyền Ngọc Quy cách đóng gói : Túi Hút chân không (2kg/túi) Đặc tính sản phẩm : Hạt gạo dài, màu đen đặc trưng, cơm ngọt, mềm và dẻo Gạo lứt đen Huyền Ngọc từ giống lúa không biến đổi gen, gạo giữ nguyên cám màu nâu đen tự nhiên. Đây là sản phẩm gạ...
- **Mô tả mới (chuẩn thực phẩm):** Gạo Lứt Đen Huyền Ngọc Cỏ May (Túi hút chân không 2kg) là dòng gạo nguyên cám từ giống lúa không biến đổi gen canh tác tại Đồng bằng sông Cửu Long, giữ trọn lớp cám tím đen tự nhiên giàu anthocyanin và chất xơ. Đặc tính: Hạt thon dài màu đen ánh tím tự nhiên, nấu chín có vị ngọt bùi, dẻo thơm đặc trưng. Tiêu chuẩn: Không biến đổi gen (Non-GMO), không chất bảo quản, không phẩm màu, đóng túi hút chân không giữ trọn độ tươi mới. Cách nấu gợi ý: Vo nhẹ 1 lần, ngâm 2–4 giờ, nấu tỉ lệ 1 gạo : 1,5–1,8 nước; có thể phối trộn cùng gạo lứt ST25 để đổi vị bữa cơm hằng ngày. Bảo quản: Để nơi khô thoáng, tránh ánh nắng trực tiếp; bảo quản kín sau khi mở bao bì.

### 8. Chiết xuất rau củ hỗn hợp ( Canh dưỡng sinh hòa tan 60 gói/H ) (`chiet-xuat-rau-cu-hon-hop-vegetable-drink-canh-duong-sinh-hoa-tan-h-60-goi`)
- **Từ khóa cần sửa:** giải độc, thải độc, điều trị, gout
- **Mô tả cũ (rút gọn):** CANH DƯỠNG SINH Đài Loan – Bột hòa tan - Chiết xuất rau củ hỗn hợp ( Vegetable drink) - Quy cách : Hộp 60 gói. - Thành phần : cà rốt, củ cải trắng, lá củ cải trắng, nấm đông cô, ngưu bàng - Cách dùng : Cho 1 gói vào 80ml nước sôi, uống ấm 1...
- **Mô tả mới (chuẩn thực phẩm):** Chiết Xuất Rau Củ Hỗn Hợp — Canh Dưỡng Sinh Hòa Tan (Hộp 60 gói) sản xuất tại Đài Loan từ 5 loại rau củ thực vật theo tỷ lệ truyền thống, tiện lợi pha dùng nóng mỗi ngày. Thành phần: Cà rốt, củ cải trắng, lá củ cải trắng, nấm đông cô, củ ngưu báng. Tiêu chuẩn chất lượng: Thuần chay 100%, đạt chứng nhận an toàn thực phẩm HACCP, ISO 22000, SGS; không chất bảo quản, không hương liệu nhân tạo. Cách dùng: Hòa 1 gói vào 80–100ml nước nóng, khuấy đều và thưởng thức khi còn ấm trước bữa ăn khoảng 15 phút. Ngày dùng 1–3 gói tùy khẩu vị. Xuất xứ &amp; Quy cách: Đài Loan · Hộp 60 gói nhỏ tiện mang theo đi làm hoặc du lịch.

### 9. Trà Lá Sen (20 gói) (`tra-la-sen-20-goi`)
- **Từ khóa cần sửa:** huyết áp
- **Mô tả cũ (rút gọn):** Mô tả sản phẩm Trà Lá Sen của Tâm Minh Foods là sự kết hợp giữa truyền thống và công nghệ hiện đại, mang đến một loại trà không chỉ thơm dịu mà còn tốt cho sức khỏe. Được chắt lọc từ những chiếc lá sen tươi nguyên bản của vùng Đồng Tháp, sản phẩm đảm bảo nguồn...
- **Mô tả mới (chuẩn thực phẩm):** Trà Lá Sen Tâm Minh Foods (Hộp 20 gói) là thức uống thảo mộc thanh nhẹ được phối trộn từ lá sen tươi vùng Đồng Tháp cùng các thảo mộc quen thuộc. Thành phần: Lá sen, sơn tra, cam thảo, thảo quyết minh, cỏ ngọt. Đặc điểm: Hương thơm dịu nhẹ, hậu ngọt tự nhiên từ cỏ ngọt, không phẩm màu, không chất bảo quản; thích hợp dùng thưởng trà thư giãn sau bữa ăn hoặc buổi chiều tối. Cách pha: Ngâm 1 túi lọc trong 150–200ml nước sôi 3–5 phút, uống ấm hoặc dùng nguội trong ngày. Bảo quản: Đóng kín hộp sau khi dùng, để nơi khô thoáng.

### 10. Gạo lứt tím than Export - 1kg (`gao-lut-tim-than-export-1kg`)
- **Từ khóa cần sửa:** huyết áp, tiểu đường
- **Mô tả cũ (rút gọn):** GẠO LỨT TÍM THAN – GIÀU ANTHOCYANIN , TỐT CHO SỨC KHỎE TỪ TRONG RA NGOÀI Bạn có biết ? Màu tím đặc trưng của gạo lứt tím than đến từ anthocyanin – một hợp chất thực vật quý giá có nhiều lợi ích cho sức khỏe. 1. Chống oxy hóa mạnh mẽ Anthocyanin giúp trung hòa ...
- **Mô tả mới (chuẩn thực phẩm):** Gạo Lứt Tím Than Export (Túi 1kg) giữ trọn lớp cám tím than tự nhiên giàu hợp chất thực vật anthocyanin, chất xơ, vitamin nhóm B và khoáng chất tự nhiên. Đặc tính: Hạt gạo tím than nguyên cám, cơm dẻo thơm, vị bùi béo tự nhiên, thích hợp nấu cơm lứt hằng ngày, nấu cháo hoặc cuốn cơm rong biển. Tiêu chuẩn: Không chất tạo màu, không tẩy trắng, không chất bảo quản. Cách nấu gợi ý: Vo nhẹ 1 lần, ngâm 2–3 giờ, nấu tỉ lệ 1 gạo : 1,4–1,6 nước; ủ thêm 10–15 phút cho hạt cơm mềm dẻo. Bảo quản: Bảo quản nơi khô thoáng, đậy kín sau khi mở túi.

### 11. Gạo Lứt ST25 Export - túi 2kg (`gao-lut-st25-export-tui-2kg`)
- **Từ khóa cần sửa:** đái tháo đường
- **Mô tả cũ (rút gọn):** Gạo Lứt ST25 loại 2kg là gạo nguyên cám ST25 : không có thuốc bảo vệ thực vật, được trồng tại Sóc Trăng – Việt Nam. Khi nấu chín cơm mềm dẻo &amp; thơm, gạo lứt ST25 giàu chất dinh dưỡng protein cao – vitamin E &amp; khoáng chất như Kali, Magie, Canxi,…. Đặc t...
- **Mô tả mới (chuẩn thực phẩm):** Gạo Lứt ST25 Export (Túi 2kg) là gạo nguyên cám từ giống lúa ST25 canh tác tại Sóc Trăng, giữ nguyên lớp cám giàu chất xơ, đạm thực vật, vitamin E và khoáng chất tự nhiên. Đặc tính: Hạt gạo mềm dẻo, thơm nhẹ, rất dễ ăn cho cả gia đình và người mới bắt đầu chuyển sang ăn gạo lứt. Tiêu chuẩn: Không thuốc bảo vệ thực vật dư lượng, không chất tạo mùi, không tẩy trắng, không chất bảo quản. Cách nấu gợi ý: Vo nhẹ 1 lần với nước sạch, có thể ngâm 30–60 phút, nấu theo tỷ lệ 1 gạo : 1,2–1,4 nước; khi cơm chín ủ thêm 10 phút rồi xới tơi. Nguồn gốc &amp; HSD: Sóc Trăng, Việt Nam · Quy cách túi 2kg · HSD 24 tháng kể từ NSX in trên bao bì.

### 12. Đậu Lăng Đỏ Hữu Cơ C’Lavie 200g (`dau-lang-do-huu-co-c-lavie-200g`)
- **Từ khóa cần sửa:** tiểu đường
- **Mô tả cũ (rút gọn):** Xuất xứ thương hiệu: Việt Nam Thành phần: 100% Đậu lăng đỏ hữu cơ Quy cách: 200g, túi khoá zip Độ tuổi khuyến nghị: Mọi độ tuổi Bảo quản: Bảo quản nơi khô ráo, thoáng mát, tránh ánh sáng trực tiếp. Hướng dẫn sử dụng: - Thêm vào các công thức nấu cháo, chè, sữa...
- **Mô tả mới (chuẩn thực phẩm):** Đậu Lăng Đỏ Hữu Cơ C’Lavie (Túi zip 200g) đạt chứng nhận hữu cơ USDA, giàu đạm thực vật, chất xơ, sắt, kali và folate tự nhiên, nấu nhanh mềm và rất dễ tiêu hóa. Thành phần: 100% đậu lăng đỏ hữu cơ tách vỏ. Đặc điểm: Thời gian nấu ngắn (~15 phút), vị bùi béo nhẹ, phù hợp cho bữa ăn thực dưỡng, người ăn chay, trẻ ăn dặm và cả gia đình. Cách dùng: Rửa sạch, cho 1 phần đậu vào 3 phần nước đun sôi nhỏ lửa khoảng 15 phút; dùng nấu súp, cháo, cà ri rau củ, xôi hoặc làm sữa hạt. Bảo quản: Kéo khóa zip kín, để nơi khô ráo, thoáng mát, tránh ánh nắng trực tiếp.

### 13. Bột Nêm Ngưu Báng 450g (`bot-nem-nguu-bang-450g`)
- **Từ khóa cần sửa:** ung thư
- **Mô tả cũ (rút gọn):** Mô tả sản phẩm Củ ngưu báng (hay còn được gọi là ngưu bàng) là một loại cây có các bộ phận (rễ, thân, lá, củ) được sử dụng trong y học cổ truyền, với những công dụng tốt cho sức khoẻ. Theo tạp chí khoa học BMC (BioMedCentral) tại Anh, củ ngưu bàng có chứa chất...
- **Mô tả mới (chuẩn thực phẩm):** Bột Nêm Ngưu Báng Tâm Minh Foods (450g) được chế biến từ củ ngưu báng trồng sạch tại Hải Dương kết hợp nấm đông cô và rau củ tự nhiên, giúp món canh, kho, xào đậm đà vị ngọt thanh mà không cần bột ngọt. Thành phần: Ngưu báng (30%), muối, nấm đông cô, cà rốt, miso, mầm lúa mì, chiết xuất nấm men, đường vàng. Ưu điểm 5 Không: Không đạm đậu nành, không bột ngọt công nghiệp, không chất bảo quản, không hương liệu/phẩm màu tổng hợp, không chất chống vón. Cách dùng: Nêm canh, súp, kho, xào, lẩu hoặc chấm rau củ luộc; phù hợp cho cả gia đình và trẻ nhỏ. Bảo quản: Kéo khóa zip và bảo quản ngăn mát tủ lạnh sau khi mở bao bì. HSD: 12 tháng từ NSX.

### 14. Bột nêm Ngưu Báng 200 g (`bot-nem-nguu-bang-200-g`)
- **Từ khóa cần sửa:** ung thư
- **Mô tả cũ (rút gọn):** Mô tả sản phẩm Củ ngưu báng (hay còn được gọi là ngưu bàng) là một loại cây có các bộ phận (rễ, thân, lá, củ) được sử dụng trong y học cổ truyền, với những công dụng tốt cho sức khoẻ. Theo tạp chí khoa học BMC (BioMedCentral) tại Anh, củ ngưu bàng có chứa chất...
- **Mô tả mới (chuẩn thực phẩm):** Bột Nêm Ngưu Báng Tâm Minh Foods (200g) là gói gia vị thực vật gọn nhẹ từ củ ngưu báng sạch và nấm đông cô, mang lại vị ngọt tự nhiên cho bữa cơm gia đình hằng ngày. Thành phần: Ngưu báng (30%), muối, nấm đông cô, cà rốt, miso, mầm lúa mì, chiết xuất nấm men, đường vàng. Ưu điểm 5 Không: Không đạm đậu nành, không bột ngọt công nghiệp, không chất bảo quản, không phẩm màu/hương liệu tổng hợp, không chất chống vón. Cách dùng: Nêm nếm các món canh, kho, xào, cháo ăn dặm hoặc dùng chấm rau củ luộc. Bảo quản: Kéo khóa zip kín và bảo quản ngăn mát tủ lạnh sau khi mở túi. HSD: 12 tháng từ NSX.
