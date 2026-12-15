/* Rule-based answers for the handbook assistant. No server, no model: a small knowledge base plus fuzzy word matching. */
(function (root) {
  const norm = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/đ/g, 'd');
  const wordsOf = (s) => norm(s).split(/[^a-z0-9]+/).filter(Boolean);

  // Words that carry no topic: dropped when scoring so "ở đâu" does not match everything.
  const STOP = new Set(('la cua nao o dau bao nhieu co khong toi minh em ban gi nhu the lam sao de va voi cho hay can phai nen ma ' +
    'duoc se nhe a oi vay cac mot nay kia trong tai tu den ve hoi muon biet xin vui long giup cam on lam sao cach nhu nao nhung').split(' '));

  // Each entry: q = the question shown as a suggestion, k = words and phrases people use (no diacritics), a = answer paragraphs,
  // go = links (h = heading id on this page, href = outside link), next = follow-up entry ids.
  const KB = [
    { id: "motcua", q: "Làm giấy xác nhận, bảng điểm, thẻ sinh viên thế nào?", k: "dang ky lam lai the sinh vien xin cap lai the mat the hong the lam lai the cap lai the the sinh vien lam lai the sinh vien lam the moi giay xac nhan bang diem the sinh vien lam lai the mot cua thu tuc truc tuyen quan ly yeu cau tao yeu cau giay gioi thieu vay von ve xe bus ktx tra ket qua 3 ngay",
      a: ["**Bước 1.** Sinh viên truy cập **uliser.ulis.vnu.edu.vn**, vào mục “Quản lý yêu cầu -> Tạo yêu cầu”.",
        "**Bước 2.** Chọn loại yêu cầu và gửi. Trường hợp làm lại thẻ sinh viên (mất, hỏng): chọn xin cấp lại thẻ, kiểm tra thông tin cá nhân, đính kèm **1 ảnh 4×6 cm** rồi gửi.",
        "**Bước 3.** Nhận kết quả sau **3 ngày làm việc** (không tính thứ Bảy, Chủ nhật) tại bàn trả kết quả hoặc P106 – A1.",
        "Mọi vướng mắc, Sinh viên liên hệ: 024 6686 3316. Cô Trần Thị Khánh Vân (P106 – A1) phụ trách thẻ sinh viên."],
      go: [{"t": "Xem thủ tục một cửa", "h": "mot-cua"}], next: ["nghihoc", "hoso"] },
    { id: "nghihoc", q: "Xin nghỉ học có thời hạn hoặc học tiếp thế nào?", k: "nghi hoc co thoi han bao luu nghi hoc tam thoi hoc tiep don xin hoc tiep thoi hoc xep lai lop quyet dinh nghi hoc 10 ngay 20 ngay",
      a: ["Tải mẫu đơn, nộp tại văn phòng khoa. Nghỉ học vì lý do cá nhân: nộp chậm nhất **10 ngày** trước ngày bắt đầu học kỳ mới. Xin học tiếp: nộp chậm nhất **20 ngày** trước ngày bắt đầu đăng ký học phần.", "Chỉ được nghỉ sau khi có quyết định của Hiệu trưởng; hết hạn mà không xin học lại có thể bị buộc thôi học."],
      go: [{"t": "Xem quy trình", "h": "mot-cua"}], next: ["thoihoc"] },
    { id: "hocphi", q: "Nộp học phí thế nào, nợ học phí thì sao?", k: "hoc phi nop hoc phi no hoc phi chuyen khoan gia han hoc phi khong dong hoc phi bi gi thanh toan hoc phi",
      a: ["Theo dõi thông báo nộp học phí Khoa gửi qua email và kênh của Trường, chuyển khoản theo hướng dẫn rồi kiểm tra kết quả trên hệ thống.", "Nợ học phí sẽ **không được đăng ký môn, xét học bổng, xét tốt nghiệp** và bị trừ điểm rèn luyện. Khó khăn thì nộp đơn lên Văn phòng Khoa để xin hỗ trợ hoặc gia hạn."],
      go: [{"t": "Xem mục Học phí", "h": "hoc-phi"}], next: ["bhyt", "chinhsach"] },
    { id: "chinhsach", q: "Miễn giảm học phí, trợ cấp xã hội cho ai?", k: "mien giam hoc phi tro cap xa hoi nguoi co cong khuyet tat ho ngheo can ngheo dan toc thieu so mo coi chinh sach sinh vien 100.000 140.000 ho tro chi phi hoc tap",
      a: ["Miễn học phí: người có công, khuyết tật, mồ côi, dân tộc thiểu số thuộc hộ nghèo/cận nghèo, dân tộc rất ít người. Giảm 70% với dân tộc thiểu số ở vùng đặc biệt khó khăn; giảm 50% khi cha/mẹ bị tai nạn lao động, bệnh nghề nghiệp.", "Trợ cấp xã hội 100.000đ hoặc 140.000đ/tháng; hỗ trợ chi phí học tập bằng 60% hoặc 100% mức lương cơ sở cho sinh viên dân tộc thiểu số. Nộp hồ sơ tại P106 – A1 đầu khóa/học kỳ."],
      go: [{"t": "Xem bảng chế độ", "h": "chinh-sach"}], next: ["hocbong"] },
    { id: "hocbong", q: "Điều kiện nhận học bổng?", k: "hoc bong khuyen khich hoc tap xuat sac gioi kha ngoai ngan sach xet hoc bong nhan hoc bong tai tro quy hoc bong dieu kien hoc bong",
      a: ["Học bổng khuyến khích học tập: kết quả học tập, rèn luyện từ **khá** trở lên, không bị kỷ luật từ khiển trách. Xét từ loại xuất sắc trở xuống đến hết suất; mức không thấp hơn mức trần học phí.", "Học bổng ngoài ngân sách do tổ chức tài trợ, mỗi sinh viên nhận **1 lần/năm học**. Chi tiết hỏi Phòng Đào tạo và Người học (P106 – A1)."],
      go: [{"t": "Xem mục Học bổng", "h": "hoc-bong"}], next: ["renluyen"] },
    { id: "renluyen", q: "Điểm rèn luyện xếp loại thế nào?", k: "diem ren luyen xep loai xuat sac tot kha trung binh yeu 90 80 70 50 diem ren luyen bao nhieu",
      a: ["Xuất sắc **90–100**, Tốt **80–dưới 90**, Khá **70–dưới 80**, Trung bình **50–dưới 70**, Yếu dưới **50**.", "Dùng để xét khen thưởng, học bổng, trao đổi quốc tế. Không đóng BHYT hoặc nợ học phí sẽ bị trừ điểm rèn luyện."],
      go: [{"t": "Xem chi tiết", "h": "ren-luyen"}], next: ["kyluat", "hocbong"] },
    { id: "kyluat", q: "Các hình thức kỷ luật sinh viên?", k: "ky luat khien trach canh cao dinh chi hoc tap buoc thoi hoc vi pham thi ho hinh thuc ky luat",
      a: ["Bốn mức tăng dần: **khiển trách**, **cảnh cáo**, **đình chỉ học tập** có thời hạn, **buộc thôi học**. Kỷ luật được ghi vào hồ sơ sinh viên; đình chỉ hoặc buộc thôi học thì báo địa phương và gia đình."],
      go: [{"t": "Xem chi tiết", "h": "ren-luyen"}], next: ["thoihoc"] },
    { id: "ngoaitru", q: "Sinh viên ở trọ cần khai báo gì?", k: "ngoai tru o tro thue nha tam tru khai bao cu tru cong an phuong 30 ngay noi o",
      a: ["Đăng ký tạm trú với công an xã/phường và báo Nhà trường địa chỉ ngoại trú trong **30 ngày** kể từ ngày nhập học, đồng thời khai báo thông tin cư trú theo đường dẫn Nhà trường cung cấp. Nhà thuê phải đảm bảo an ninh, phòng cháy chữa cháy."],
      go: [{"t": "Xem chi tiết", "h": "ngoai-tru"}], next: ["diachi"] },
    { id: "traodoi", q: "Đi trao đổi, thực tập ở nước ngoài cần gì?", k: "trao doi hoc tap nuoc ngoai thuc tap nuoc ngoai du hoc trao doi sinh vien ho chieu thi thuc dieu kien di nuoc ngoai",
      a: ["Cần đang học tại Trường, không bị kỷ luật từ cảnh cáo, có năng lực phù hợp, đủ hộ chiếu/thị thực/bảo hiểm, đã hoàn thành nghĩa vụ tài chính, có đơn tự nguyện (và đồng ý của cha mẹ nếu chưa đủ 18 tuổi). Quy trình gồm 8 bước từ thẩm định thông tin đến công nhận kết quả."],
      go: [{"t": "Xem điều kiện", "h": "trao-doi"}], next: ["khenthuong"] },
    { id: "lanxanh", q: "Đề án “làn xanh” là gì?", k: "lan xanh de an hoc vuot tot nghiep som 3 nam 25% gpa 3.2 hoc nhanh de an dao tao",
      a: ["Đề án đẩy nhanh lộ trình học, mục tiêu ít nhất **25%** sinh viên tốt nghiệp trong 3 năm (thí điểm). Dành cho sinh viên chính quy là tân sinh viên hoặc học kỳ 2 năm 1, có kế hoạch học vượt, và: đạt chuẩn đầu ra ngoại ngữ ngay khi nhập học, hoặc đạt GPA từ 3,2 sau học kỳ 1 năm 1."],
      go: [{"t": "Xem đề án", "h": "de-an"}], next: ["chuandaura"] },
    { id: "hotroNH", q: "Đề án hỗ trợ người học 2025–2030?", k: "de an doi moi cong tac ho tro nguoi hoc 2025 2030 ho tro sinh vien tu van dong hanh cham soc toan dien",
      a: ["Đề án có 4 trụ cột: học tập và nghiên cứu; tư vấn và đồng hành; trải nghiệm sinh viên (Đoàn – Hội, CLB, kết nối cựu sinh viên và doanh nghiệp); chăm sóc toàn diện sức khỏe thể chất, tinh thần và ứng dụng công nghệ."],
      go: [{"t": "Xem đề án", "h": "de-an"}], next: ["lanxanh"] },
    { id: "ktc", q: "Chương trình Kinh tế – Tài chính học thế nào?", k: "chuong trinh kinh te tai chinh snhu southern new hampshire 40 hoc phan 8 hoc ky giai doan 1 giai doan 2 bang hoa ky 120 tin chi chuyen tiep",
      a: ["**40 học phần, 8 học kỳ, 2 giai đoạn**: Giai đoạn 1 (20 học phần) do ULIS đào tạo; Giai đoạn 2 (20 học phần) do Đại học SNHU, Hoa Kỳ đào tạo và cấp bằng Cử nhân khoa học Kinh tế – Tài chính.", "Chuyển tiếp cần hoàn thành 20 học phần Giai đoạn 1 với điểm từ **C** trở lên. Tốt nghiệp cần 120 tín chỉ, GPA từ 2.0/4.0."],
      next: ["tinganh", "ktctraodoi"] },
    { id: "ktctraodoi", q: "Trao đổi, chuyển tiếp sang SNHU Hoa Kỳ?", k: "trao doi snhu chuyen tiep hoa ky nam ba nam tu hoc phi quoc te khen thuong nam hoc 736 uu tu gpa 3.20",
      a: ["Trao đổi **2 học kỳ** năm ba hoặc **1 học kỳ** đầu năm tư, chỉ đóng học phí chương trình ở Việt Nam. Chuyển tiếp: học theo quy định SNHU và đóng học phí như sinh viên quốc tế.", "Khen thưởng năm học: GPA từ 3.20 và không học phần dưới B; thang 50 điểm: Giỏi 25–32, Xuất sắc 33–44, Ưu tú 45–50."],
      next: ["ktc"] },
    { id: "ktchoclai", q: "Học lại, cải thiện điểm ở Khoa Giáo dục Quốc tế?", k: "khoa giao duc quoc te fied hoc lai cai thien diem diem f duoi c nghi qua 20 phan tram xac nhan sinh vien bang diem tieng anh",
      a: ["Học lại bắt buộc với điểm **F**; cải thiện điểm với học phần dưới **C** ở giai đoạn 1. Phải học đầy đủ, nghỉ quá **20%** số buổi sẽ không được dự thi cuối kỳ. Học phí tính theo mức học phần lần 1.", "Văn phòng Khoa (P102–104 Nhà A3) hỗ trợ giấy tờ vào thứ Ba, thứ Năm; email khoagdqt.ulis@vnu.edu.vn."],
      next: ["ktc"] },
    { id: "clb", q: "Có bao nhiêu câu lạc bộ, tham gia thế nào?", k: "cau lac bo clb 42 clb hoc thuat ky nang so thich tinh nguyen tham gia clb hoi sinh vien dai su ulis tinh nguyen ngoai ngu",
      a: ["ULIS có **42 câu lạc bộ** chia 3 mảng: Học thuật, Kỹ năng – Sở thích, Tình nguyện. Văn phòng Đoàn – Hội ở Phòng 204 Nhà C3 (024 6687 1519), email hsv.ulis@gmail.com."],
      go: [{"t": "Xem Đoàn – Hội", "h": "doan-hoi"}], next: ["uocmo", "sv5tot"] },
    { id: "uocmo", q: "Quỹ học bổng Ước mơ Xanh là gì?", k: "uoc mo xanh quy hoc bong thanh lap 2005 ung ho hoan canh kho khan hoi sinh vien quy",
      a: ["Quỹ thành lập năm **2005**, hơn 20 năm hỗ trợ học sinh, sinh viên khó khăn vươn lên. Danh sách ủng hộ công khai 6 tháng/lần tại bit.ly/HBUocmoXanhULIS."],
      go: [{"t": "Xem chi tiết", "h": "doan-hoi"}], next: ["clb"] },
    { id: "sv5tot", q: "Sinh viên 5 Tốt gồm tiêu chí gì?", k: "sinh vien 5 tot danh hieu dai su sinh vien dao duc tot hoc tap tot the luc tot tinh nguyen tot hoi nhap tot",
      a: ["Năm tiêu chí: **Đạo đức tốt, Học tập tốt, Thể lực tốt, Tình nguyện tốt, Hội nhập tốt**. “Đại sứ Sinh viên” dành cho cá nhân nổi bật trong một lĩnh vực."],
      go: [{"t": "Xem chi tiết", "h": "ren-luyen"}], next: ["clb"] },
    { id: "dangdoan", q: "Chuyển sinh hoạt Đảng, Đoàn khi nhập học?", k: "chuyen sinh hoat dang dang vien doan vien so doan quan ly doan vien dang vu doan vu chi bo sinh vien 202 a1",
      a: ["Đảng viên chuyển sinh hoạt về Chi bộ Sinh viên, nộp tại Phòng 202 – A1 vào thứ Ba, thứ Năm trong 1 tuần; tân sinh viên QH.2026 điền thông tin tại bit.ly/dangvienQH2026 trước **30/8/2026**. Đoàn viên nhập thông tin về đúng Chi đoàn trên ứng dụng Quản lý Đoàn viên. Liên hệ Đ/c Đoàn Ngọc Bích: 0983 028 355 (Zalo)."],
      go: [{"t": "Xem chi tiết", "h": "doan-hoi"}], next: ["clb"] },
    { id: "fire", q: "ULIS FIRE nghiệm thu đề tài NCKH khi nào, thưởng bao nhiêu?", k: "ulis fire nghiem thu de tai nckh giai thuong ui award 4.000.000 giai nhat khoi nghiep thap lua fire day ho tro kinh phi uom tao",
      a: ["Nghiệm thu cấp trường vào các tháng **3, 6, 9, 12**. Giải Nhất 3 triệu, Nhì 2 triệu, Ba 1 triệu, Khuyến khích 500 nghìn đồng. **UI Award** 4 triệu đồng/cá nhân.", "Hỗ trợ kinh phí: 1 triệu/đề tài công bố trong nước, tới 150 triệu cho công bố quốc tế; CLB Ươm tạo hỗ trợ 20, 35 hoặc 50 triệu. Liên hệ: Phòng 201–203 Nhà C3, fireproject.ulis@gmail.com, 024 6675 1066."],
      go: [{"t": "Xem NCKH", "h": "nckh"}], next: ["uom"] },
    { id: "uom", q: "Không gian Ươm mầm khởi nghiệp ở đâu?", k: "uom mam khoi nghiep khong gian uom mam ulis incubation space a9 tang 3 san khau ngoai troi gian hang sang tao khai truong",
      a: ["**ULIS Incubation Space** ở tầng 3 Nhà A9, hơn 700 m², khai trương 10/11/2023, có Sân khấu ngoài trời, Gian hàng sáng tạo và Hội trường sáng tạo cho sinh viên thử nghiệm dự án."],
      go: [{"t": "Xem chi tiết", "h": "nckh"}], next: ["fire"] },
    { id: "thuctap", q: "Nộp hồ sơ thực tập khi nào?", k: "ho so thuc tap hstt thuc tap nghiep vu canvas lms dot nop thuc tap tot nghiep thang 3 6 7 9 12",
      a: ["Có **4 đợt**: tốt nghiệp tháng 3 nộp tháng 1; tháng 6–7 nộp tháng 4; tháng 9 nộp tháng 7; tháng 12 nộp tháng 11. Trước mỗi đợt, đăng ký học phần Thực tập trên Portal, hoàn thành khóa học và nộp hồ sơ trên **Canvas LMS**. Sinh viên tự tìm nơi thực tập."],
      go: [{"t": "Xem chi tiết", "h": "thuc-tap-viec-lam"}], next: ["vieclam"] },
    { id: "vieclam", q: "Tìm việc làm, thực tập ở đâu?", k: "viec lam job bank job fair career hub san giao dich viec lam tim viec ngay hoi viec lam tuyen dung phong 304 a1 sanvieclam",
      a: ["Dùng **ULIS Job Bank** (job.ulis.vnu.edu.vn), tham dự ULIS Job Fair hằng năm và **ULIS Career Hub**. Liên hệ Phòng 304 – A1, 0398 771 386, sanvieclamulis@gmail.com, fanpage uliscareerhub."],
      go: [{"t": "Xem chi tiết", "h": "thuc-tap-viec-lam"}], next: ["thuctap"] },
    { id: "lichsu", q: "Lịch sử và sứ mệnh của Trường?", k: "lich su truong thanh lap 1955 1958 1967 1993 su menh gia tri cot loi doi moi sang tao trach nhiem quoc gia phat trien ben vung",
      a: ["Trường bắt đầu từ năm **1955** (Nga văn, Trung văn), sáp nhập ĐH Sư phạm Hà Nội năm 1958, thành lập ĐH Sư phạm Ngoại ngữ Hà Nội năm 1967 và từ **1993** là trường thành viên ĐHQGHN. Giá trị cốt lõi: đổi mới sáng tạo, trách nhiệm quốc gia, phát triển bền vững."],
      go: [{ t: "Xem trên website Trường", href: "https://ulis.vnu.edu.vn/" }], next: ["lanhdao"] },
    { id: "lanhdao", q: "Ai là Hiệu trưởng, Phó Hiệu trưởng?", k: "hieu truong pho hieu truong ban giam hieu lanh dao truong do tuan minh nguyen xuan long hoa ngoc son lam quang dong ha le kim anh bi thu dang uy",
      a: ["Bí thư Đảng ủy, Hiệu trưởng: **TS. Đỗ Tuấn Minh**. Phó Hiệu trưởng Thường trực: TS. Nguyễn Xuân Long. Phó Hiệu trưởng: TS. Hoa Ngọc Sơn, PGS.TS Lâm Quang Đông, PGS.TS Hà Lê Kim Anh."],
      go: [{ t: "Xem trên website Trường", href: "https://ulis.vnu.edu.vn/" }], next: ["lichsu"] },
    { id: "danhba", q: "Tìm số điện thoại, email các khoa và phòng?", k: "danh ba so dien thoai khoa phong ban truong khoa truong phong lien he khoa email khoa dien thoai khoa danh sach khoa",
      a: ["Danh bạ có đủ **11 khoa**, các phòng chức năng, Đoàn – Hội, UPC và cán bộ Phòng Đào tạo và Người học, kèm ô lọc nhanh và nút xem vị trí trên bản đồ. Bạn cũng có thể hỏi trực tiếp, ví dụ “khoa Nhật ở đâu”."],
      go: [{"t": "Mở danh bạ", "h": "danh-ba"}], next: ["lienhe"] },
    { id: "canbopdt", q: "Việc của mình thì hỏi cán bộ nào ở Phòng Đào tạo và Người học?", k: "can bo phong dao tao nguoi hoc ai phu trach hoc lai cai thien khoa luan ngoai ngu 2 the sinh vien khen thuong ky luat hoc bong bhyt hoc phi phu trach",
      a: ["Ví dụ: **học lại, cải thiện** – cô Trần Thị Thùy Linh (P107); **khóa luận, Ngoại ngữ 2, VNU Tests** – cô Nguyễn Thị Lan Hương (P109); **chính sách, học bổng trong ngân sách** – cô Nguyễn Thị Như Anh (P106); **thẻ sinh viên, một cửa, học bổng ngoài ngân sách** – cô Trần Thị Khánh Vân (P106); **khen thưởng, kỷ luật, rèn luyện** – thầy Trần Trí Thành (P106); **BHYT, miễn giảm học phí** – cô Nguyễn Thị Thoan (P401)."],
      go: [{"t": "Xem danh bạ cán bộ", "h": "danh-ba"}], next: ["danhba"] },
    { id: 'dir-khoa-giao-duc-quoc-te', q: 'Khoa Giáo dục Quốc tế ở đâu?', k: "khoa giao duc quoc te tang 1 nha a3 (p102\u2013104) co tran thi thu hien khoa lien he dien thoai email o dau truong khoa",
      a: ["**Khoa Giáo dục Quốc tế**: Tầng 1 Nhà A3 (P102–104). Cô Trần Thị Thu Hiền, điện thoại 0945991710, email khoagdqt.ulis@vnu.edu.vn."],
      go: [{ t: 'Xem danh bạ', h: 'danh-ba' }, { t: 'Chỉ đường', map: 'A3' }], next: ['danhba'] },
    { id: 'dir-khoa-ngon-ngu-va-van-hoa-anh', q: 'Khoa Ngôn ngữ và Văn hóa Anh ở đâu?', k: "khoa ngon ngu va van hoa anh tang 2 nha a5 co vu thi thanh nha khoa lien he dien thoai email o dau truong khoa",
      a: ["**Khoa Ngôn ngữ và Văn hóa Anh**: Tầng 2 Nhà A5. Cô Vũ Thị Thanh Nhã, điện thoại 0945991701, email khoaanh.ulis@vnu.edu.vn."],
      go: [{ t: 'Xem danh bạ', h: 'danh-ba' }, { t: 'Chỉ đường', map: 'A5' }], next: ['danhba'] },
    { id: 'dir-khoa-ngon-ngu-va-van-hoa-nga', q: 'Khoa Ngôn ngữ và Văn hóa Nga ở đâu?', k: "khoa ngon ngu va van hoa nga tang 3 nha a5 co pham duong hong ngoc khoa lien he dien thoai email o dau truong khoa",
      a: ["**Khoa Ngôn ngữ và Văn hóa Nga**: Tầng 3 Nhà A5. Cô Phạm Dương Hồng Ngọc, điện thoại 0945991702, email khoanga.ulis@vnu.edu.vn."],
      go: [{ t: 'Xem danh bạ', h: 'danh-ba' }, { t: 'Chỉ đường', map: 'A5' }], next: ['danhba'] },
    { id: 'dir-khoa-ngon-ngu-va-van-hoa-phap', q: 'Khoa Ngôn ngữ và Văn hóa Pháp ở đâu?', k: "khoa ngon ngu va van hoa phap nha c4, cong trinh khoa phap co dam minh thuy khoa lien he dien thoai email o dau truong khoa",
      a: ["**Khoa Ngôn ngữ và Văn hóa Pháp**: Nhà C4, Công trình Khoa Pháp. Cô Đàm Minh Thủy, điện thoại 0945991703, email khoaphap.ulis@vnu.edu.vn."],
      go: [{ t: 'Xem danh bạ', h: 'danh-ba' }, { t: 'Chỉ đường', map: 'C4' }], next: ['danhba'] },
    { id: 'dir-khoa-ngon-ngu-va-van-hoa-trung-quoc', q: 'Khoa Ngôn ngữ và Văn hóa Trung Quốc ở đâu?', k: "khoa ngon ngu va van hoa trung quoc tang 3 nha a5 thay nguyen dinh hien khoa lien he dien thoai email o dau truong khoa",
      a: ["**Khoa Ngôn ngữ và Văn hóa Trung Quốc**: Tầng 3 Nhà A5. Thầy Nguyễn Đình Hiền, điện thoại 0945991704, email khoatrung.ulis@vnu.edu.vn."],
      go: [{ t: 'Xem danh bạ', h: 'danh-ba' }, { t: 'Chỉ đường', map: 'A5' }], next: ['danhba'] },
    { id: 'dir-khoa-ngon-ngu-va-van-hoa-duc', q: 'Khoa Ngôn ngữ và Văn hóa Đức ở đâu?', k: "khoa ngon ngu va van hoa duc phong 202, 206 nha a3 co le thi bich thuy khoa lien he dien thoai email o dau truong khoa",
      a: ["**Khoa Ngôn ngữ và Văn hóa Đức**: Phòng 202, 206 Nhà A3. Cô Lê Thị Bích Thủy, điện thoại 0945991705, email khoaduc.ulis@vnu.edu.vn."],
      go: [{ t: 'Xem danh bạ', h: 'danh-ba' }, { t: 'Chỉ đường', map: 'A3' }], next: ['danhba'] },
    { id: 'dir-khoa-ngon-ngu-va-van-hoa-nhat-ban', q: 'Khoa Ngôn ngữ và Văn hóa Nhật Bản ở đâu?', k: "khoa ngon ngu va van hoa nhat ban tang 3 nha a3 co tran kieu hue khoa lien he dien thoai email o dau truong khoa",
      a: ["**Khoa Ngôn ngữ và Văn hóa Nhật Bản**: Tầng 3 Nhà A3. Cô Trần Kiều Huế, điện thoại 0945991706, email khoanhat.ulis@vnu.edu.vn."],
      go: [{ t: 'Xem danh bạ', h: 'danh-ba' }, { t: 'Chỉ đường', map: 'A3' }], next: ['danhba'] },
    { id: 'dir-khoa-ngon-ngu-va-van-hoa-han-quoc', q: 'Khoa Ngôn ngữ và Văn hóa Hàn Quốc ở đâu?', k: "khoa ngon ngu va van hoa han quoc tang 2 nha a3 co nguyen thuy duong khoa lien he dien thoai email o dau truong khoa",
      a: ["**Khoa Ngôn ngữ và Văn hóa Hàn Quốc**: Tầng 2 Nhà A3. Cô Nguyễn Thùy Dương, điện thoại 0945991707, email khoahan.ulis@vnu.edu.vn."],
      go: [{ t: 'Xem danh bạ', h: 'danh-ba' }, { t: 'Chỉ đường', map: 'A3' }], next: ['danhba'] },
    { id: 'dir-khoa-ngon-ngu-va-van-hoa-a-rap', q: 'Khoa Ngôn ngữ và Văn hóa Ả Rập ở đâu?', k: "khoa ngon ngu va van hoa a rap tang 3 nha a5 co pham thi thuy van khoa lien he dien thoai email o dau truong khoa",
      a: ["**Khoa Ngôn ngữ và Văn hóa Ả Rập**: Tầng 3 Nhà A5. Cô Phạm Thị Thùy Vân, điện thoại 0945991708, email khoaarap.ulis@vnu.edu.vn."],
      go: [{ t: 'Xem danh bạ', h: 'danh-ba' }, { t: 'Chỉ đường', map: 'A5' }], next: ['danhba'] },
    { id: 'dir-khoa-ngon-ngu-van-hoa-viet-nam-va-dong-nam-a', q: 'Khoa Ngôn ngữ – Văn hóa Việt Nam và Đông Nam Á ở đâu?', k: "khoa ngon ngu \u2013 van hoa viet nam va dong nam a tang 2 nha a5 thay tran huu tri khoa lien he dien thoai email o dau truong khoa",
      a: ["**Khoa Ngôn ngữ – Văn hóa Việt Nam và Đông Nam Á**: Tầng 2 Nhà A5. Thầy Trần Hữu Trí, điện thoại 0945991709, email khoavndna.ulis@vnu.edu.vn."],
      go: [{ t: 'Xem danh bạ', h: 'danh-ba' }, { t: 'Chỉ đường', map: 'A5' }], next: ['danhba'] },
    { id: 'dir-khoa-tam-ly-giao-duc-khai-phong', q: 'Khoa Tâm lý – Giáo dục khai phóng ở đâu?', k: "khoa tam ly \u2013 giao duc khai phong phong 301 nha a5 co dao thi dieu linh khoa lien he dien thoai email o dau truong khoa",
      a: ["**Khoa Tâm lý – Giáo dục khai phóng**: Phòng 301 Nhà A5. Cô Đào Thị Diệu Linh, điện thoại 0945991711, email khoatlgdkp.ulis@vnu.edu.vn."],
      go: [{ t: 'Xem danh bạ', h: 'danh-ba' }, { t: 'Chỉ đường', map: 'A5' }], next: ['danhba'] },
    { id: 'dir-phong-dao-tao-va-nguoi-hoc', q: 'Phòng Đào tạo và Người học ở đâu?', k: "phong dao tao va nguoi hoc phong 105 nha a1 truong phong: co nguyen thuy lan khoa lien he dien thoai email o dau truong khoa",
      a: ["**Phòng Đào tạo và Người học**: Phòng 105 Nhà A1. Trưởng phòng: Cô Nguyễn Thúy Lan, điện thoại 0945991689, email dtnh.ulis@vnu.edu.vn."],
      go: [{ t: 'Xem danh bạ', h: 'danh-ba' }, { t: 'Chỉ đường', map: 'A1' }], next: ['danhba'] },
    { id: 'dir-phong-ke-hoach-tai-chinh', q: 'Phòng Kế hoạch – Tài chính ở đâu?', k: "phong ke hoach \u2013 tai chinh phong 401, 402, 403, 411 nha a1 truong phong: thay le van tuyen khoa lien he dien thoai email o dau truong khoa",
      a: ["**Phòng Kế hoạch – Tài chính**: Phòng 401, 402, 403, 411 Nhà A1. Trưởng phòng: Thầy Lê Văn Tuyển, điện thoại 0945991717, email khtc.ulis@vnu.edu.vn."],
      go: [{ t: 'Xem danh bạ', h: 'danh-ba' }, { t: 'Chỉ đường', map: 'A1' }], next: ['danhba'] },
    { id: 'dir-phong-khoa-hoc-cong-nghe-va-hop-tac-phat-trien', q: 'Phòng Khoa học Công nghệ và Hợp tác Phát triển ở đâu?', k: "phong khoa hoc cong nghe va hop tac phat trien phong 201\u2013203 nha c3 pho truong phong: co nguyen thi ngoc anh khoa lien he dien thoai email o dau truong khoa",
      a: ["**Phòng Khoa học Công nghệ và Hợp tác Phát triển**: Phòng 201–203 Nhà C3. Phó trưởng phòng: Cô Nguyễn Thị Ngọc Anh, điện thoại 0945991692, email khcnhtpt.ulis@vnu.edu.vn."],
      go: [{ t: 'Xem danh bạ', h: 'danh-ba' }, { t: 'Chỉ đường', map: 'C3' }], next: ['danhba'] },
    { id: 'dir-bo-phan-doi-moi-sang-tao-ulis-fire', q: 'Bộ phận Đổi mới sáng tạo (ULIS FIRE) ở đâu?', k: "bo phan doi moi sang tao (ulis fire) phong 201\u2013203 nha c3 de an ulis fire khoa lien he dien thoai email o dau truong khoa",
      a: ["**Bộ phận Đổi mới sáng tạo (ULIS FIRE)**: Phòng 201–203 Nhà C3. Đề án ULIS FIRE, điện thoại 024 6675 1066, email fireproject.ulis@gmail.com."],
      go: [{ t: 'Xem danh bạ', h: 'danh-ba' }, { t: 'Chỉ đường', map: 'C3' }], next: ['danhba'] },
    { id: 'dir-san-giao-dich-viec-lam-ulis-career-hub', q: 'Sàn giao dịch việc làm ULIS Career Hub ở đâu?', k: "san giao dich viec lam ulis career hub phong 304 nha a1 ho tro thuc tap, viec lam khoa lien he dien thoai email o dau truong khoa",
      a: ["**Sàn giao dịch việc làm ULIS Career Hub**: Phòng 304 Nhà A1. Hỗ trợ thực tập, việc làm, điện thoại 0398 771 386, email sanvieclamulis@gmail.com."],
      go: [{ t: 'Xem danh bạ', h: 'danh-ba' }, { t: 'Chỉ đường', map: 'A1' }], next: ['danhba'] },
    { id: 'dir-van-phong-doan-thanh-nien-hoi-sinh-vien', q: 'Văn phòng Đoàn Thanh niên – Hội Sinh viên ở đâu?', k: "van phong doan thanh nien \u2013 hoi sinh vien phong 204 nha c3 doan thanh nien \u2013 hoi sinh vien truong khoa lien he dien thoai email o dau truong khoa",
      a: ["**Văn phòng Đoàn Thanh niên – Hội Sinh viên**: Phòng 204 Nhà C3. Đoàn Thanh niên – Hội Sinh viên Trường, điện thoại 024 6687 1519, email doanthanhnien.ulis@gmail.com."],
      go: [{ t: 'Xem danh bạ', h: 'danh-ba' }, { t: 'Chỉ đường', map: 'C3' }], next: ['danhba'] },
    { id: 'dir-bo-phan-dang-doan-the-van-phong-tong-hop', q: 'Bộ phận Đảng – Đoàn thể (Văn phòng Tổng hợp) ở đâu?', k: "bo phan dang \u2013 doan the (van phong tong hop) phong 202 nha a1 d/c doan ngoc bich (nhan zalo) khoa lien he dien thoai email o dau truong khoa",
      a: ["**Bộ phận Đảng – Đoàn thể (Văn phòng Tổng hợp)**: Phòng 202 Nhà A1. Đ/c Đoàn Ngọc Bích (nhắn Zalo), điện thoại 0983 028 355."],
      go: [{ t: 'Xem danh bạ', h: 'danh-ba' }, { t: 'Chỉ đường', map: 'A1' }], next: ['danhba'] },
    { id: 'dir-bo-phan-tu-van-va-phat-trien-ca-nhan-upc', q: 'Bộ phận Tư vấn và Phát triển cá nhân (UPC) ở đâu?', k: "bo phan tu van va phat trien ca nhan (upc) phong 400 nha b2 khoa tam ly \u2013 giao duc khai phong khoa lien he dien thoai email o dau truong khoa",
      a: ["**Bộ phận Tư vấn và Phát triển cá nhân (UPC)**: Phòng 400 Nhà B2. Khoa Tâm lý – Giáo dục khai phóng, điện thoại 024 6296 6295, email upc.dopp@gmail.com."],
      go: [{ t: 'Xem danh bạ', h: 'danh-ba' }, { t: 'Chỉ đường', map: 'B2' }], next: ['danhba'] },

    { id: 'portal20', q: 'Portal giới hạn thời gian đăng nhập bao lâu?', k: 'gioi han 20 phut dang xuat 30 phut bao tri portal tu dong dang xuat het gio dang nhap lai bao tri 1h 4h dangkyhoc',
      a: ['Mỗi lần đăng nhập chỉ dùng được **20 phút**, sau đó hệ thống tự đăng xuất. Muốn đăng nhập lại phải chờ **30 phút** kể từ lần đăng nhập cuối.', 'Hệ thống bảo trì từ **1h00 đến muộn nhất 4h00 sáng** mỗi ngày. Đăng ký học phần tại **dangkyhoc.vnu.edu.vn**.'],
      go: [{ t: 'Xem lưu ý Portal', h: 'luu-y-portal' }, { t: 'Mở trang đăng ký', href: 'http://dangkyhoc.vnu.edu.vn' }], next: ['dkhp', 'huyhp'] },
    { id: 'huyhp', q: 'Hủy học phần và học lại thế nào?', k: 'huy hoc phan thung rac ghi nhan hoc lai hoc cai thien bao luu du hoc dang ky bo sung doi lop',
      a: ['Vào “Đăng ký học phần”, bấm biểu tượng **thùng rác** ở cột “Hủy” rồi chọn “Ghi nhận”. Sinh viên bảo lưu hoặc đi du học **phải** hủy học phần.', 'Học phần ngoài chương trình đào tạo không được tính vào điểm trung bình chung tích lũy.'],
      go: [{ t: 'Xem mục Hủy, học lại', h: 'hoc-vu' }], next: ['chuyendiem', 'canhbao'] },
    { id: 'chuyendiem', q: 'Chuyển điểm, phủ điểm làm thế nào?', k: 'chuyen diem phu diem bang diem cap lai bang diem cong nhan diem hoc o truong khac mien hoc ngoai ngu 2 don xin',
      a: ['Làm đơn, nộp kèm **bảng điểm có giá trị pháp lý** của cơ sở đào tạo về Phòng Đào tạo và Người học. Với môn thực hành tiếng, cần thêm xác nhận của Ban chủ nhiệm Khoa.', 'Học phần chung mà ULIS không dạy: học ở đơn vị khác của ĐHQGHN rồi nộp bảng điểm về Phòng Đào tạo và Người học.'],
      go: [{ t: 'Xem chi tiết', h: 'hoc-vu' }], next: ['pdt'] },
    { id: 'canhbao', q: 'Điểm bao nhiêu thì bị cảnh báo học vụ?', k: 'canh bao hoc vu diem thap diem tich luy buoc thoi hoc diem f 24 tin chi nguong diem rot thoi hoc xu ly hoc vu',
      a: ['Năm 1: dưới **0,8** (học kỳ 1), dưới **1,0** (học kỳ 2), tích lũy dưới **1,2**. Tích lũy cảnh báo tăng dần: 1,4 / 1,6 / 1,8 ở năm 2 / 3 / 4.', 'Tổng tín chỉ còn điểm F quá **24 tín chỉ** cũng bị xử lý.'],
      go: [{ t: 'Xem bảng ngưỡng', h: 'xu-ly-hoc-vu' }], next: ['thoihoc'] },
    { id: 'thoihoc', q: 'Khi nào bị buộc thôi học?', k: 'buoc thoi hoc thoi hoc bi duoi thi ho ky luat xoa ten khong dang ky hoc 2 hoc ky nghi hoc tam thoi qua thoi gian toi da',
      a: ['Buộc thôi học khi: vượt giới hạn số lần cảnh báo; quá thời gian học tối đa; bị kỷ luật lần hai vì thi hộ hoặc bị xóa tên; không đăng ký học 2 học kỳ liên tiếp; hết hạn nghỉ học tạm thời mà không xin học lại.'],
      go: [{ t: 'Xem 5 trường hợp', h: 'xu-ly-hoc-vu' }], next: ['canhbao'] },
    { id: 'chuandaura', q: 'Chuẩn đầu ra ngoại ngữ là gì?', k: 'chuan dau ra ngoai ngu chuyen bac 5 bac 4 bac 3 vnu test chung chi quoc te ielts toefl nop chung chi 30 ngay mien hoc mien thi',
      a: ['Ngoại ngữ chuyên cần **bậc 5** (hệ cử tuyển và dự bị đại học: bậc 4). Ngoại ngữ 2 cần **bậc 3** với chương trình chuẩn.', 'Nộp chứng chỉ trong **30 ngày từ ngày nhập học** thì được miễn học, miễn thi và quy đổi điểm Ngoại ngữ 2. Nộp muộn hơn vẫn được công nhận đạt chuẩn nhưng không được miễn.'],
      go: [{ t: 'Xem chi tiết', h: 'chuan-dau-ra' }], next: ['tinganh', 'totnghiep'] },
    { id: 'tinganh', q: 'Điều kiện tiếng Anh đầu vào Kinh tế – Tài chính?', k: 'dieu kien tieng anh dau vao ielts 5.5 vstep 6.0 toefl ibt 72 kinh te tai chinh nhap hoc co dieu kien tieng anh tang cuong 2027',
      a: ['Chấp nhận **VSTEP 6.0**, **IELTS Academic 5.5**, **TOEFL iBT 72**, đủ 4 kỹ năng, không thi online, chứng chỉ còn hạn 2 năm.', 'Chưa có chứng chỉ vẫn nhập học có điều kiện: học tiếng Anh tăng cường 09/2026 – 07/2027, nộp chứng chỉ chậm nhất **30/8/2027**.'],
      next: ['chuandaura', 'ktc'] },
    { id: 'kltn', q: 'Làm khóa luận tốt nghiệp thế nào?', k: 'khoa luan tot nghiep kltn bao ve khoa luan dang ky khoa luan nop khoa luan 4 ban hoi dong huong dan de tai phuong phap luan nghien cuu',
      a: ['**Tháng 9:** đăng ký theo hướng dẫn của Khoa, chủ động liên hệ cán bộ hướng dẫn để thống nhất đề tài.', '**Trước bảo vệ 3 tuần:** nộp 4 bản cho Văn phòng Khoa. **15 ngày sau bảo vệ:** nộp bản hoàn thiện cho Bộ phận Công nghệ thông tin, học liệu.', 'Không làm khóa luận thì học 2 học phần thay thế tự chọn.'],
      go: [{ t: 'Xem chi tiết', h: 'tot-nghiep' }], next: ['totnghiep'] },
    { id: 'totnghiep', q: 'Điều kiện để tốt nghiệp?', k: 'dieu kien tot nghiep xet tot nghiep tot nghiep diem 2.0 2.5 16 hoc ky gdqp giao duc the chat dot xet thang 6 hoan xet tot nghiep ha hang',
      a: ['Đủ tín chỉ, còn trong **16 học kỳ**, đạt GDQP-AN, Thể chất, kỹ năng bổ trợ, đạt chuẩn ngoại ngữ, điểm TB chung tích lũy từ **2,0** (2,5 với SPTA chất lượng cao và tài năng Trung Quốc học).', 'Đợt chính **tháng 6**; đợt bổ sung tháng 3, 9, 12. Muốn hoãn để cải thiện điểm thì làm đơn nộp Văn phòng Khoa.'],
      go: [{ t: 'Xem điều kiện', h: 'tot-nghiep' }], next: ['kltn', 'bangkep'] },
    { id: 'bangkep', q: 'Học bằng kép (chương trình thứ hai) cần gì?', k: 'bang kep bang thu hai chuong trinh dao tao thu hai hoc song nganh nganh 2 diem 2.5 hoc 2 hoc ky dang ky nganh thu hai',
      a: ['Học sau ít nhất **1 năm** (đã học 2 học kỳ), điểm TB chung tích lũy từ **2,5**, đạt ngưỡng đầu vào ngành thứ hai, có đơn và nộp học phí.', 'Học tại ULIS, ĐH KHXH&NV, ĐH Luật hoặc Trường Quốc tế. Tốt nghiệp bằng kép cần điểm TBC từ 2,0, chuẩn ngoại ngữ chuyên bậc 5 và Ngoại ngữ 2 bậc 3.'],
      go: [{ t: 'Xem chi tiết', h: 'bang-kep' }], next: ['khenthuong'] },
    { id: 'khenthuong', q: 'Khen thưởng năm học chương trình Kinh tế – Tài chính?', k: 'khen thuong diem ren luyen gpa 3.20 sinh vien gioi xuat sac uu tu trao doi sinh vien du hoc snhu 736 qd',
      a: ['Theo QĐ 736/QĐ-ĐHNN: GPA từ **3,20**; điểm rèn luyện thang 50: Giỏi 25–32, Xuất sắc 33–44, Ưu tú 45–50.', 'Trao đổi sinh viên 2 học kỳ vào năm 3 hoặc 1 học kỳ đầu năm 4; có chương trình chuyển tiếp liên kết SNHU.'],
      next: ['ktc'] },
    { id: 'ngoaingu2', q: 'Học Ngoại ngữ 2 thế nào?', k: 'ngoai ngu 2 nn2 hoc ngoai ngu hai b1 b2 lms hoc tieng anh nn2 chuong trinh chat luong cao',
      a: ['Hoàn thành Ngoại ngữ 2 trong **2 năm đầu**. Chương trình Sư phạm và Ngôn ngữ khác tiếng Anh học tiếng Anh (1 học kỳ trên LMS, đạt B1); Sư phạm Anh và Ngôn ngữ Anh học ngoại ngữ khác (2 học kỳ, đạt B1).'],
      go: [{ t: 'Xem từng chương trình', h: 'chuan-dau-ra' }], next: ['chuandaura'] },

    { id: 'matkhau', q: 'Lấy mật khẩu khởi tạo ở đâu?', k: 'mat khau khoi tao lay mat khau password ban dau uliser tai khoan truy cap email mat khau lan dau',
      a: ['Vào **uliser.ulis.vnu.edu.vn** và lấy mật khẩu khởi tạo trong mục “Tài khoản truy cập email”.'],
      go: [{ t: 'Xem bước 1', h: 'dang-nhap' }, { t: 'Mở uliser', href: 'https://uliser.ulis.vnu.edu.vn' }], next: ['dangnhap', 'doimk'] },
    { id: 'dangnhap', q: 'Đăng nhập Portal như thế nào?', k: 'dang nhap login portal daotao cong thong tin dao tao ten dang nhap ma so sinh vien mssv vao portal',
      a: ["**Bước 1.** Sinh viên truy cập **daotao.vnu.edu.vn**.",
        "**Bước 2.** Nhập tên đăng nhập là Mã số sinh viên và mật khẩu khởi tạo đã lấy."],
      go: [{ t: 'Xem bước 2', h: 'dang-nhap' }, { t: 'Mở Portal', href: 'http://daotao.vnu.edu.vn' }], next: ['doimk', 'quenmk'] },
    { id: 'doimk', q: 'Có phải đổi mật khẩu không?', k: 'doi mat khau bao mat doi mat khau lan dau dinh ky bat buoc doi mat khau dang nhap lan dau tien',
      a: ['Có. Sau lần đăng nhập đầu tiên vào Portal, sinh viên **bắt buộc đổi mật khẩu** và nên đổi định kỳ để bảo vệ tài khoản.'],
      go: [{ t: 'Xem bước 3', h: 'dang-nhap' }], next: ['quenmk'] },
    { id: 'quenmk', q: 'Quên mật khẩu hoặc không đăng nhập được thì sao?', k: 'quen mat khau khong dang nhap duoc loi dang nhap tro giup that bai truc trac sai mat khau',
      a: ['Liên hệ trực tiếp **Phòng Đào tạo và Người học (P106 - A1)**. Số hỗ trợ sinh viên chính quy: 024 6686 3316.'],
      go: [{ t: 'Xem phòng Đào tạo', h: 'phong-dao-tao' }], next: ['pdt'] },
    { id: 'thuvien', q: 'Thư viện của trường ở đâu, mở cửa lúc nào?', k: 'thu vien thuvien muon sach tra sach doc sach phong doc gio mo cua thu vien library',
      a: ['Sổ tay này **chưa có thông tin riêng về thư viện** (vị trí, giờ mở cửa, mượn sách).', 'Sinh viên theo dõi thông báo của Trường hoặc liên hệ Phòng Hỗ trợ người học (P.106 – Nhà A1, 024 6686 3316).'],
      go: [{ t: 'Xem bản đồ khuôn viên', h: 'ban-do' }], next: ['sdt_dt'] },
    { id: 'dkhp', q: 'Đăng ký hoặc hủy học phần ở đâu?', k: 'dang ky hoc phan huy hoc phan dang ky mon hoc huy mon lop mon hoc chon lop trung lich hoc',
      a: ["**Bước 1.** Xem Thời khóa biểu các học phần chung học kỳ I năm học 2026-2027 và Kế hoạch khóa học để chọn đúng chương trình đào tạo. Chọn 1 trong 2 cách:",
        "Cách 1: Portal **daotao.vnu.edu.vn** -> “Danh sách biểu mẫu”. Tên truy cập là mã số sinh viên (ví dụ 26040123); mật khẩu là mã số sinh viên hoặc mật khẩu đã đổi.",
        "Cách 2: Website **student.ulis.vnu.edu.vn** -> mục “Thời khóa biểu” và “Kế hoạch đào tạo” ở cột Danh mục bên phải.",
        "**Bước 2.** Truy cập **dangkyhoc.vnu.edu.vn**, đăng nhập, vào “Đăng ký môn học -> Đăng ký học ngành 1 -> Chọn môn học toàn trường”. Tích ô ở cột “Chọn” cho **tất cả** học phần muốn học, rồi bấm “Ghi nhận” ở thanh cuộn ngang bên dưới màn hình.",
        "**Bước 3.** Xem kết quả tại “In đăng ký học -> In đăng ký học ngành 1”.",
        "**Lưu ý:** Không bấm “Ghi nhận” sau mỗi lần tích một học phần, hệ thống sẽ đăng xuất và phải chờ **30 phút** mới đăng nhập lại được.",
        "* Đăng ký đúng lớp học phần thuộc chương trình đào tạo; mỗi học phần chỉ **01 lớp**. Học phần chung chưa đăng ký ở học kỳ này sẽ đăng ký vào học kỳ sau.",
        "* Hủy học phần: bấm biểu tượng thùng rác ở cột “Hủy” rồi chọn “Ghi nhận”.",
        "Mọi vướng mắc, Sinh viên liên hệ Khoa đào tạo hoặc Phòng Đào tạo và Người học: P109-A1, 024.66808741, huonghop@vnu.edu.vn (cô Hương). Ngoại ngữ 2: P107-A1, 024.37548137, tranlinh@vnu.edu.vn (cô Linh). Portal: P106-A1, 0983332524, Trithanh.ulis@vnu.edu.vn (thầy Thành)."],
      go: [{ t: 'Xem hướng dẫn', h: 'hoc-vu' }, { t: 'Mở trang đăng ký', href: 'http://dangkyhoc.vnu.edu.vn' }], next: ['portalfn', 'tkb'] },
    { id: 'hoso', q: 'Cập nhật hồ sơ sinh viên thế nào?', k: 'cap nhat ho so sinh vien ho so ca nhan thong tin ca nhan muc 12 muc so 12 uliser luu',
      a: ['Vào **uliser.ulis.vnu.edu.vn**, chọn mục số 12 “Cập nhật hồ sơ”, điền đủ thông tin cá nhân rồi nhấn Lưu.'],
      go: [{ t: 'Xem hướng dẫn', h: 'cap-nhat-ho-so' }, { t: 'Mở uliser', href: 'https://uliser.ulis.vnu.edu.vn' }], next: ['kehoach'] },
    { id: 'portalfn', q: 'Portal có những chức năng gì?', k: 'chuc nang portal portal lam duoc gi tinh nang cong thong tin dao tao co gi quan ly hoc tap tra cuu bieu mau',
      a: ['**Quản lý học tập:** đăng ký và hủy học phần, thời khóa biểu, kết quả học tập, cảnh báo học vụ.',
        '**Tra cứu thông tin:** khung chương trình đào tạo, lịch thi, đề cương môn học, danh sách sinh viên theo lớp.',
        '**Hỗ trợ và biểu mẫu:** tải biểu mẫu trực tuyến, gửi yêu cầu trợ giúp.'],
      go: [{ t: 'Mở Portal', href: 'http://daotao.vnu.edu.vn' }], next: ['tkb', 'lichthi'] },
    { id: 'tkb', q: 'Xem thời khóa biểu và điểm ở đâu?', k: 'thoi khoa bieu tkb xem diem ket qua hoc tap canh bao hoc vu bang diem diem so xem diem',
      a: ['Trên Portal, nhóm **Quản lý học tập** có thời khóa biểu, kết quả học tập và cảnh báo học vụ.'],
      go: [{ t: 'Mở Portal', href: 'http://daotao.vnu.edu.vn' }], next: ['lichthi'] },
    { id: 'lichthi', q: 'Tra lịch thi và đề cương môn học ở đâu?', k: 'lich thi de cuong mon hoc khung chuong trinh dao tao danh sach lop danh sach sinh vien tra cuu thong tin',
      a: ['Nhóm **Tra cứu thông tin** trên Portal có khung chương trình đào tạo, lịch thi, đề cương môn học và danh sách sinh viên theo lớp.'],
      go: [{ t: 'Mở Portal', href: 'http://daotao.vnu.edu.vn' }], next: ['portalfn'] },
    { id: 'pdt', q: 'Phòng Đào tạo và Người học ở đâu, liên hệ thế nào?', k: 'phong dao tao nguoi hoc dtnh p105 p106 a1 truong phong nguyen thuy lan so dien thoai email dia chi lam viec phong 105 phong 106 chuan dau ra thoi khoa bieu mon chung tot nghiep bang diem',
      a: ['**Phòng 105 – Nhà A1.** Trưởng phòng: cô Nguyễn Thúy Lan. Email: dtnh.ulis@vnu.edu.vn. Điện thoại: 0945991689.',
        'Hỗ trợ sinh viên chính quy tại **Phòng 106 – Nhà A1**, điện thoại 024 6686 3316.',
        'Phòng lo điểm, chuẩn đầu ra ngoại ngữ chuyên, thời khóa biểu môn chung, đăng ký lớp môn học, cảnh báo học vụ, cấp bảng điểm và xét tốt nghiệp.'],
      go: [{ t: 'Xem chi tiết', h: 'phong-dao-tao' }], next: ['quenmk', 'upc'] },
    { id: 'bangdiem', q: 'Xin bảng điểm hoặc xét tốt nghiệp ở đâu?', k: 'xin bang diem cap bang diem xet tot nghiep tot nghiep chuan dau ra ngoai ngu chuyen bang diem dai hoc chinh quy',
      a: ['Phòng Đào tạo và Người học cấp bảng điểm đại học chính quy, xét tốt nghiệp và quản lý chuẩn đầu ra ngoại ngữ chuyên. Phòng ở **P105 – Nhà A1**.'],
      go: [{ t: 'Xem phòng Đào tạo', h: 'phong-dao-tao' }], next: ['pdt'] },
    { id: 'upc', q: 'UPC là gì, ở đâu?', k: 'upc bo phan tu van phat trien ca nhan phong 400 b2 tang 4 khoa tam ly giao duc khai phong dia diem lien he upc',
      a: ['**Bộ phận Tư vấn và Phát triển cá nhân (UPC)** thuộc Khoa Tâm lý – Giáo dục khai phóng, đặt tại **Phòng 400, tầng 4 nhà B2**.',
        'Điện thoại: 024 6296 6295. Email: upc.dopp@gmail.com. Fanpage: facebook.com/ssc.ulis.',
        'Giá trị cốt lõi: “Thấu cảm – Đồng hành – Phát triển”.'],
      go: [{ t: 'Xem chi tiết', h: 'upc' }], next: ['tamly'] },
    { id: 'tamly', q: 'Sinh viên gặp áp lực học tập thì liên hệ ai?', k: 'ap luc tam ly tinh than stress met moi lo au buon tu van lang nghe chia se ho tro tam ly suc khoe tinh than kho khan',
      a: ['Hãy tìm đến **Bộ phận UPC** (Khoa Tâm lý – Giáo dục khai phóng). Bộ phận chăm sóc sức khỏe tinh thần, lắng nghe và hỗ trợ sinh viên vượt qua áp lực trong học tập và cuộc sống.',
        'Phòng 400, tầng 4 nhà B2, điện thoại 024 6296 6295.'],
      go: [{ t: 'Xem UPC', h: 'upc' }], next: ['upc'] },
    { id: 'bhyt', q: 'Quản lý BHYT và VssID thế nào?', k: 'bhyt bao hiem y te vssid vss id the bhyt bhxh the dien tu cai dat ung dung bao hiem',
      a: ['Sinh viên **bắt buộc cài ứng dụng VssID** để theo dõi và dùng thẻ BHYT điện tử. Nếu chưa cài, có thể tra cứu trực tuyến mã số và thời hạn thẻ.'],
      go: [{ t: 'Xem mục BHYT', h: 'bhyt' }], next: ['bhytma', 'bhythan'] },
    { id: 'bhytma', q: 'Tra mã số BHXH/BHYT ở đâu?', k: 'tra cuu ma so bhxh ma so bhyt ma so bao hiem xa hoi tra ma so ho gia dinh',
      a: ['Vào trang tra cứu chính thức của BHXH và điền đầy đủ các trường có dấu (*).'],
      go: [{ t: 'Mở trang tra cứu mã số', href: 'https://baohiemxahoi.gov.vn/tracuu/Pages/tra-cuu-ho-gia-dinh.aspx' }, { t: 'Xem mục BHYT', h: 'bhyt' }], next: ['bhythan'] },
    { id: 'bhythan', q: 'Kiểm tra thời hạn thẻ BHYT thế nào?', k: 'han the bhyt thoi han the gia tri su dung the kiem tra the con han het han the bao hiem',
      a: ['Dùng hệ thống tra cứu trực tuyến của BHXH để kiểm tra thời hạn sử dụng thẻ.'],
      go: [{ t: 'Mở trang tra cứu thời hạn', href: 'https://baohiemxahoi.gov.vn/tracuu/pages/tra-cuu-thoi-han-su-dung-the-bhyt.aspx' }], next: ['bhytma'] },
    { id: 'diachi', q: 'Trường nằm ở đâu?', k: 'dia chi truong truong o dau tru so chinh so 2 pham van dong cau giay ha noi cong 144 xuan thuy duong di ban do',
      a: ['Trụ sở chính ở **Số 2 Phạm Văn Đồng, Cầu Giấy, Hà Nội**, nối trực tiếp với cổng 144 Xuân Thủy.'],
      go: [{ t: 'Mở bản đồ', href: 'https://www.google.com/maps/search/?api=1&query=S%E1%BB%91%202%20Ph%E1%BA%A1m%20V%C4%83n%20%C4%90%E1%BB%93ng%2C%20C%E1%BA%A7u%20Gi%E1%BA%A5y%2C%20H%C3%A0%20N%E1%BB%99i' }, { t: 'Mở bản đồ', h: 'ban-do' }], next: ['homies', 'ktx'] },
    { id: 'homies', q: 'Homies nằm ở những tòa nào?', k: 'homies khong gian homies cho ngoi hoc nhom khong gian b2 b3 c3 a2 tang 2 tang 5',
      a: ['Có bốn không gian Homies: **Homies B2**, **Homies tầng 2-B3**, **Homies C3** và **Homies tầng 5-A2**.'],
      go: [{ t: 'Mở bản đồ', h: 'ban-do', place: 'Homies' }], next: ['nhahoc', 'hoitruong'] },
    { id: 'hoitruong', q: 'Hội trường sự kiện ở đâu?', k: 'hoi truong su kien vu dinh lien nguyen van dao d1 toa nha d1 hoi truong',
      a: ['Có hai hội trường: **Hội trường Vũ Đình Liên** và **Hội trường Nguyễn Văn Đạo** (Tòa nhà D1).'],
      go: [{ t: 'Mở bản đồ', h: 'ban-do', place: 'Hội trường' }], next: ['homies'] },
    { id: 'nhahoc', q: 'Các tòa nhà học và hành chính là gì?', k: 'toa nha nha hoc khu nha hoc hanh chinh a1 a2 a3 a5 a6 a9 b2 b3 c1 c2 c3 c4 c5 g3 g4 phong hoc giang duong',
      a: ['Khu nhà học và hành chính gồm **A1, A2, A3, A5, A6, A9, B2, B3, C1, C2, C3, C4, C5, G3 và G4**.'],
      go: [{ t: 'Mở bản đồ', h: 'ban-do' }], next: ['homies', 'ktx'] },
    { id: 'ktx', q: 'Ký túc xá và nhà ăn ở đâu?', k: 'ky tuc xa ktx nha a ktx nha b ktx nha c ktx nha an sinh vien nha da nang san giao duc the chat san the duc o noi tru an uong tien ich',
      a: ['Nhóm ký túc xá và tiện ích gồm **Nhà A, B, C KTX**, **Nhà ăn sinh viên**, **Nhà đa năng** và **Sân giáo dục thể chất**.'],
      go: [{ t: 'Mở bản đồ', h: 'ban-do', place: 'KTX' }], next: ['nhahoc'] },
    { id: 'botochuc', q: 'Bộ máy tổ chức của Trường gồm những gì?', k: 'bo may to chuc co cau to chuc khoa phong chuc nang dang uy ban giam hieu truong thcs thpt chuyen ngoai ngu so do to chuc phong ban',
      a: ['**Đảng ủy và Ban Giám hiệu** điều hành và định hướng chiến lược. Dưới đó có các **Khoa đào tạo**, hai **trường phổ thông trực thuộc** (THCS Ngoại ngữ, THPT Chuyên Ngoại ngữ) và bảy **phòng chức năng**.'],
      go: [{ t: 'Xem hình 1.1', h: 'bo-may' }], next: ['pdt'] },
    { id: 'doanhoi', q: 'Đoàn Thanh niên và Hội Sinh viên làm gì?', k: 'doan thanh nien hoi sinh vien doan hoi cau lac bo clb hoat dong ngoai khoa be uliser be cool san choi van the my hoat dong sinh vien tham gia',
      a: ['Đoàn Thanh niên – Hội Sinh viên tổ chức sân chơi học thuật, văn hóa, thể thao, nghệ thuật; đại diện tiếng nói sinh viên với Nhà trường; và mở cơ hội cho mọi ULISER tự đề xuất, sáng tạo chương trình.'],
      go: [{ t: 'Xem mục này', h: 'be-uliser' }], next: ['nckh'] },
    { id: 'nckh', q: 'Nghiên cứu khoa học, khởi nghiệp và thực tập thế nào?', k: 'nghien cuu khoa hoc nckh khoi nghiep thuc tap ho so thuc tap viec lam tuyen dung doi moi sang tao nam nhat ky nang',
      a: ['Trường định hướng phát triển năng lực nghiên cứu khoa học, tư duy đổi mới sáng tạo và khởi nghiệp **ngay từ năm nhất**, và hướng dẫn xây dựng hồ sơ thực tập xuyên suốt 3–4 năm học.'],
      go: [{ t: 'Xem mục này', h: 'nghien-cuu-thuc-tap' }], next: ['doanhoi'] },
    { id: 'kehoach', q: 'Tân sinh viên nên làm gì đầu tiên?', k: 'tan sinh vien lam gi dau tien ke hoach hanh dong buoc dau viec can lam nhap hoc checklist danh sach viec moi nhap hoc nam nhat sinh vien moi vao truong can chuan bi gi',
      a: ['Bốn bước: **1)** kích hoạt tài khoản Portal; **2)** cập nhật hồ sơ ở mục số 12; **3)** tra cứu và quản lý thẻ BHYT; **4)** theo dõi thời khóa biểu và đăng ký câu lạc bộ, hoạt động ngoại khóa.'],
      next: ['matkhau', 'hoso'] },
    { id: 'lienhe', q: 'Số điện thoại và email của Trường?', k: 'lien he hotline duong day nong so dien thoai email truong website fanpage facebook dhnn kenh chinh thuc lien lac',
      a: ['Đường dây nóng: **(84 - 24) 3754 7269**. Email Nhà trường: dhnn@vnu.edu.vn. Website: ulis.vnu.edu.vn.',
        'Email cá nhân của sinh viên có dạng MSSV@vnu.edu.vn.'],
      go: [{ t: 'Xem danh mục kênh', h: 'kenh-lien-he' }, { t: 'Mở website Trường', href: 'https://ulis.vnu.edu.vn/' }], next: ['diachi'] },
    { id: 'emailsv', q: 'Email sinh viên có dạng gì?', k: 'email sinh vien mail sinh vien mssv vnu edu vn email ca nhan dia chi email',
      a: ['Email cá nhân của sinh viên có dạng **MSSV@vnu.edu.vn**, trong đó MSSV là Mã số sinh viên của bạn.'],
      go: [{ t: 'Xem danh mục kênh', h: 'kenh-lien-he' }], next: ['lienhe'] },
    { id: 'chinhthuc', q: 'Trang này có phải trang chính thức không?', k: 'chinh thuc khong chinh thuc do ai lam ai lam trang nay tin cay du an sinh vien nguon thong tin',
      a: ['Không. Đây là trang tổng hợp **không chính thức**, do sinh viên thực hiện và không do Nhà trường phát hành. Khi cần chắc chắn, hãy kiểm tra lại ở các kênh chính thức.'],
      go: [{ t: 'Xem kênh chính thức', h: 'kenh-lien-he' }], next: ['lienhe'] },
    { id: 'bot', q: 'Bạn là ai, làm được gì?', k: 'ban la ai tro ly bot chatbot lam duoc gi giup duoc gi huong dan su dung',
      a: ['Đây là trợ lý tra cứu của trang, trả lời theo nội dung sổ tay: Portal, phòng ban, khuôn viên, BHYT, đời sống sinh viên. Khi Sinh viên nhập câu hỏi, trợ lý sẽ đoán từ và gợi ý.'],
      go: [], next: ['kehoach', 'dkhp', 'upc'] },
    { id: 'hello', q: 'Xin chào!', k: 'xin chao chao hello hi hey alo hallo bonjour',
      a: ['Xin chào! Hello! Hallo! Bonjour! 你好!', 'Sinh viên cần tra cứu nội dung nào? Có thể chọn một gợi ý bên dưới.'],
      go: [], next: ['kehoach', 'dkhp', 'upc'] },
    { id: 'cheers', q: 'Cảm ơn bạn', k: 'cam on cam on ban thanks thank you danke merci tuyet voi',
      a: ['Không có chi! Danke! Merci! Thank you! 谢谢!', 'Sinh viên có thể tiếp tục gửi câu hỏi nếu cần.'],
      go: [], next: ['kehoach'] },
    { id: 'duc', q: 'Chào bằng tiếng Đức thế nào?', k: 'tieng duc german deutsch chao tieng duc hallo chuc mung tieng duc',
      a: ['“Xin chào” là **Hallo**, “chúc mừng” là **Glückwunsch**, “cảm ơn” là **Danke**. Bạn thấy tiếng Đức ở bong bóng đầu trang và ở bài “Übung” cuối trang.'],
      go: [{ t: 'Về đầu trang', h: 'hero' }], next: ['hello'] },
    {"id": "sdt_dt", "q": "Số điện thoại các mảng của Phòng Đào tạo và Người học?", "k": "so dien thoai sdt lien he phong dao tao chuan clc bang kep van bang 2 sau dai hoc 107 108 109 306 305 hotro nguoi hoc", "a": ["**Chuẩn và CLC:** 024 3754 8137 (P.107), 024 6680 8740 (P.108), 024 6680 8741 (P.109), email phongdaotaoulis@gmail.com.", "**Bằng kép:** Văn phòng Bằng kép P.301B – B3, 024 6651 9803; tuyển sinh/hồ sơ: 024 6680 8740 (P.108). **Văn bằng 2:** 024 6687 2316. **Sau đại học:** 024 6680 6762 (P.306), 024 6680 6770 (P.305).", "**Hỗ trợ người học chính quy:** 024 6686 3316, hssv.dhnn@vnu.edu.vn, P.106 – A1."], "go": [{"t": "Xem bảng liên hệ", "h": "so-dien-thoai-dao-tao"}]},
    {"id": "hb_list", "q": "Có những học bổng ngoài ngân sách nào năm 2026–2027?", "k": "hoc bong nghi luc posco pony chung mitsubishi 2026 2027 ngoai ngan sach han quoc nhat ban danh sach", "a": ["Năm học 2026–2027 có 4 học bổng: **Nghị lực ĐHQGHN**, **POSCO (Hàn Quốc)**, **Pony Chung (Hàn Quốc)** và **Mitsubishi (Nhật Bản)**. Mỗi sinh viên chỉ nhận **một lần trong một năm học**."], "go": [{"t": "Xem mục Học bổng", "h": "hoc-bong"}]},
    {"id": "hoc_lai_phi", "q": "Học lại, học cải thiện và học ngoài chương trình tính học phí thế nào?", "k": "hoc lai hoc cai thien ngoai chuong trinh he so 1.5 hoc phi diem d d+ bk bang kep nu hoc phi tu chon tu do", "a": ["Học lại và học cải thiện tính hệ số **1**; học phần ngoài chương trình đào tạo tính hệ số **1,5**.", "Chỉ được cải thiện học phần điểm **D hoặc D+**. Đăng ký rồi mà không nộp học phí thì vẫn bị tính điểm F và vẫn phải nộp. Liên hệ: P107 – A1 (cô Hoàng Thị Kim Ngân) hoặc bit.ly/3GmZsNh."], "go": [{"t": "Xem mục Đăng ký, học lại", "h": "hoc-vu"}]},
    {"id": "noi_tru", "q": "Quy định cho sinh viên nội trú ở ký túc xá?", "k": "noi tru ky tuc xa ktx quy che sinh vien noi tru dhqghn", "a": ["Sinh viên ở ký túc xá ĐHQGHN cần đọc Quy chế công tác sinh viên nội trú, nhất là **chương I, chương III và chương IV (điều 12, 14, 16)**."], "go": [{"t": "Xem mục Sinh viên nội trú", "h": "noi-tru"}]},
{ id: "bk_lhp", must: ["kep", "bk", "song"], q: "Đăng ký lớp học phần bằng kép, học phí bằng kép, hạn đăng ký?", k: "bang kep dang ky lop hoc phan hoc phi bang kep 650 nghin tin chi bk ctdt thu hai han dang ky lan 1 lan 2 khai bao hoc cung chinh quy van phong bang kep 301b dtnh",
      a: ["Học kỳ 1 năm học 2026–2027: đăng ký lần 1 từ **12h30 ngày 25/8 đến 12h00 ngày 30/8/2026**; bổ sung, chuyển đổi, hủy, học lại: **08/9 đến 15/9/2026**. Đăng ký tại **dangkyhoc.vnu.edu.vn** → “Đăng ký học bằng kép”; mã lớp có chữ **BK** ở đầu.", "Học phí khóa QH.2023–QH.2025: **650.000 đồng/tín chỉ**. Hỗ trợ: Văn phòng Bằng kép, Phòng 301B – Nhà B3, 024 6651 9803, dtnh.ulis@vnu.edu.vn."],
      go: [{"t": "Xem đăng ký bằng kép", "h": "bk-dang-ky-lhp"}], next: ["bangkep"] },
    { id: "diem_f", q: "Bị điểm F, trượt môn thì làm gì?", k: "diem f truot mon rot mon khong dat bi f hoc phan f no tin chi hoc lai cai thien diem duoi c canh bao hoc vu",
      a: ["Học phần bị **điểm F phải học lại**; muốn nâng điểm thì **học cải thiện** (với học phần dưới C ở giai đoạn 1). Học lại, học cải thiện tính học phí hệ số 1.", "Tổng số tín chỉ còn nợ điểm F cộng dồn từ đầu khóa **vượt 24 tín chỉ** thì Sinh viên bị cảnh báo học vụ."],
      go: [{"t": "Xem học lại, cải thiện", "h": "hoc-vu"}, {"t": "Xem cảnh báo học vụ", "h": "xu-ly-hoc-vu"}], next: ["canhbao", "hoc_lai_phi"] },
        {"id": "su_kien", "q": "Có sự kiện nổi bật nào như Club Day, Hackathon?", "k": "su kien club day hackathon giao luu thanh hoa suc khoe sinh san hoat dong noi bat", "a": ["Có **ULIS Club Day 2026**, **ULIS Hackathon 2026** (24 đội thi, 24 đề tài), giao lưu với Đại học Thanh Hoa (Trung Quốc) và dự án về sức khỏe sinh sản. Mỗi mục có link tin gốc."], "go": [{"t": "Xem sự kiện nổi bật", "h": "su-kien"}]},
  ];

  const N = KB.length;
  const df = new Map();
  const vocabNorm = new Map(); // normalized word -> { n: count, disp: most common spelling with diacritics }
  const bigrams = new Map(); // normalized previous word -> Map(display next word -> count)

  function addDisplay(text, weight) {
    const parts = text.toLowerCase().match(/[\p{L}\p{N}]+/gu) || [];
    parts.forEach((p, i) => {
      const n = norm(p);
      if (!n || STOP.has(n) || n.length < 2) return;
      const cur = vocabNorm.get(n) || { n: 0, forms: new Map() };
      cur.n += weight;
      cur.forms.set(p, (cur.forms.get(p) || 0) + weight);
      vocabNorm.set(n, cur);
      if (i > 0) {
        const prev = norm(parts[i - 1]);
        const m = bigrams.get(prev) || new Map();
        m.set(p, (m.get(p) || 0) + weight);
        bigrams.set(prev, m);
      }
    });
  }

  KB.forEach((e) => {
    e.kw = new Set(wordsOf(`${e.q} ${e.k}`));
    e.text = ` ${wordsOf(`${e.q} ${e.k}`).join(' ')} `;
    e.kw.forEach((w) => df.set(w, (df.get(w) || 0) + 1));
    addDisplay(e.q, 4);
    e.a.forEach((line) => addDisplay(line.replace(/\*\*/g, ''), 1));
  });
  vocabNorm.forEach((v) => {
    let best = ''; let bn = -1;
    v.forms.forEach((c, f) => { if (c > bn) { best = f; bn = c; } });
    v.disp = best;
  });
  const vocabList = [...vocabNorm.keys()];
  const idf = (w) => Math.log(1 + N / (df.get(w) || 0.6));

  function lev(a, b, max) {
    if (Math.abs(a.length - b.length) > max) return max + 1;
    let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
    for (let i = 1; i <= a.length; i++) {
      const cur = [i];
      let rowMin = i;
      for (let j = 1; j <= b.length; j++) {
        const v = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
        cur.push(v);
        if (v < rowMin) rowMin = v;
      }
      if (rowMin > max) return max + 1;
      prev = cur;
    }
    return prev[b.length];
  }
  const tol = (w) => (w.length >= 8 ? 2 : w.length >= 5 ? 1 : 0);

  // How well one query word matches an entry: 1 exact, .8 prefix of a longer word, .6 one or two typos.
  function wordSim(w, e) {
    if (e.kw.has(w)) return { s: 1, t: w };
    let best = { s: 0, t: '' };
    e.kw.forEach((t) => {
      let s = 0;
      if (w.length >= 2 && t.length > w.length && t.startsWith(w)) s = 0.8;
      else if (tol(w) && lev(w, t, tol(w)) <= tol(w)) s = 0.6;
      if (s > best.s || (s === best.s && s > 0 && idf(t) > idf(best.t))) best = { s, t };
    });
    return best;
  }

  // Common slips when typing without diacritics: "f" for "ph", "ki" for "ky".
  const slip = (w) => (w === 'ki' ? 'ky' : w === 'f' ? 'f' : w.replace(/f/g, 'ph'));

  function contentWords(text) {
    const all = wordsOf(norm(text).replace(/(^| )(thong tin|chi tiet)(?= |$)/g, ' ')).map(slip); // "information about X" is about X
    const kept = all.filter((w) => !STOP.has(w));
    return kept.length ? kept : all;
  }

  function scoreAll(text) {
    const words = contentWords(text);
    if (!words.length) return { words, ranked: [] };
    const ranked = KB.filter((e) => !e.must || words.some((w) => e.must.includes(w))).map((e) => {
      let s = 0; let hit = 0; let solid = 0;
      words.forEach((w) => {
        const m = wordSim(w, e);
        if (m.s > 0) { s += idf(m.t) * m.s; hit++; if (m.s >= 0.8) solid++; }
      });
      for (let i = 0; i + 1 < words.length; i++) if (e.text.includes(` ${words[i]} ${words[i + 1]} `)) s += 1.2;
      const coverage = hit / words.length;
      return { e, s: s * (0.4 + 0.6 * coverage), coverage, solid };
    }).filter((r) => r.s > 0).sort((a, b) => b.s - a.s);
    return { words, ranked };
  }

  // Full answer to a sent message.
  function ask(text) {
    const { words, ranked } = scoreAll(text);
    if (!words.length || !ranked.length) return { kind: 'none', others: [] };
    const top = ranked[0];
    const conf = { cov: top.coverage, score: top.s };
    const sure = top.coverage >= 0.5 && top.solid >= 1 && top.s >= 1.6;
    if (sure) return { kind: 'answer', ...conf, entry: top.e, others: ranked.slice(1, 3).filter((r) => r.coverage >= 0.5 && r.s >= top.s * 0.55).map((r) => r.e) };
    if (top.s >= 1.0) return { kind: 'maybe', ...conf, entry: top.e, others: ranked.slice(0, 3).map((r) => r.e) };
    return { kind: 'none', ...conf, others: ranked.slice(0, 3).map((r) => r.e) };
  }

  // Live question suggestions while typing; the last word may be unfinished, so it counts as a prefix.
  function suggest(text, n) {
    const { ranked } = scoreAll(text);
    return ranked.filter((r) => r.s >= 0.7).slice(0, n || 4).map((r) => r.e);
  }

  // Predict the rest of the word being typed (or the next word after a space), shown with diacritics.
  function complete(text) {
    if (!text.trim()) return [];
    const m = text.match(/([\p{L}\p{N}]*)$/u);
    const tail = m ? m[1] : '';
    const before = text.slice(0, text.length - tail.length);
    if (!tail) {
      const prev = wordsOf(before).pop();
      const next = prev && bigrams.get(prev);
      if (!next) return [];
      return [...next.entries()].sort((a, b) => b[1] - a[1]).slice(0, 4).map(([w]) => ({ word: w, before, tail: '' }));
    }
    const t = norm(tail);
    const prevWord = wordsOf(before).pop();
    const follow = (pw, w) => { const m = pw && bigrams.get(pw); return m ? (m.get(w) || 0) : 0; };
    const out = [];
    vocabNorm.forEach((v, key) => {
      if (key.length > t.length && key.startsWith(t)) out.push({ word: v.disp, n: v.n + 6 * follow(prevWord, v.disp), before, tail });
    });
    out.sort((a, b) => b.n - a.n);
    return out.slice(0, 4);
  }

  // Fix words that match nothing but sit one or two typos away from a known word.
  function correct(text) {
    const parts = text.split(/(\s+)/);
    let changed = false;
    const out = parts.map((p) => {
      const w = norm(p).replace(/[^a-z0-9]/g, '');
      if (!w || w.length < 4 || STOP.has(w) || vocabNorm.has(slip(w))) return p;
      if (vocabList.some((v) => v.startsWith(w))) return p;
      let best = null; let bd = 99;
      vocabList.forEach((v) => {
        if (v[0] !== slip(w)[0]) return;
        const d = lev(slip(w), v, tol(w));
        if (d <= tol(w) && (d < bd || (d === bd && vocabNorm.get(v).n > vocabNorm.get(best).n))) { best = v; bd = d; }
      });
      if (!best) return p;
      changed = true;
      return vocabNorm.get(best).disp;
    });
    return changed ? out.join('') : null;
  }

  const byId = (id) => KB.find((e) => e.id === id);
  const starters = ['kehoach', 'dkhp', 'upc', 'bhyt', 'ktx'].map(byId);

  root.UlisBrain = { ask, suggest, complete, correct, byId, starters, norm, wordsOf };
  if (typeof module !== 'undefined' && module.exports) module.exports = root.UlisBrain;
})(typeof window !== 'undefined' ? window : (typeof module !== 'undefined' ? module : globalThis));
