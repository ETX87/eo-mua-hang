# BRD "Import ngay du kien hang loat bang Excel 4 cot". Ma PO / ma LK trong hinh deu la minh hoa (kho ma cong khai); so dong tong hop lay that 25/12/2026.
VANG = 'style="background:#F5B400;border-color:#F5B400;color:#1F2430"'
RAIL = ('<div class="rail" style="background:linear-gradient(#FEDC3E,#F7CE1B);color:#1F2430"><div class="lg"></div><div class="it">Tổng quan</div><div class="it">Việc tôi</div>'
        '<div class="it">Lỗi PO</div><div class="it on" style="background:#fff">Đơn PO</div><div class="it">AMIS</div></div>')
_m = lambda t, on=False: f'<div class="m{" on" if on else ""}"' + (' style="background:#FFF3C4;color:#1F2430;border-left:3px solid #F5B400"' if on else "") + f'>{t}</div>'
MENU = '<div class="menu2"><h4>Đơn PO</h4><div class="nh">Theo dõi</div>' + _m("PO tồn", True) + _m("LK tồn") + _m("PO chờ tôi") + _m("Yêu cầu thay đổi") + _m("PO tổng") + '</div>'


def mk(than, tieu_de="Đơn PO · PO tồn", loc='<span class="chip">🔍 Tìm…</span><span class="chip">≡ Bộ lọc</span><span class="chip">↓ Excel</span>'):
    return f'<div style="overflow-x:auto"><div class="mk" style="min-width:860px">{RAIL}{MENU}<div class="main"><div class="hdr"><h2>{tieu_de}</h2><div>{loc}</div></div>{than}</div></div></div>'


def pop(tieu_de, than, chan, rong=820):
    return (f'<div class="fs"><div class="pop" style="max-width:{rong}px;margin:0 auto"><div class="ph"><b>{tieu_de}</b><span>×</span></div><div class="pb" style="overflow-x:auto">{than}</div>'
            f'<div class="pf">{chan}</div></div></div>')


def bang(cot, dong, phai=()):
    c = lambda i: ' class="r"' if i in phai else ""
    return ('<table class="tb"><tr>' + "".join(f"<th{c(i)}>{x}</th>" for i, x in enumerate(cot)) + "</tr>"
            + "".join("<tr>" + "".join(f"<td{c(i)}>{x}</td>" for i, x in enumerate(d)) + "</tr>" for d in dong) + "</table>")


st = lambda k, t: f'<span class="st {k}">{t}</span>'

DS = bang(["Mã PO", "Đối tác", "SL đặt", "Đã về", "Ngày DK sớm nhất"],
          [["<b>3TDO-0101</b> ⧉", "Đối tác A", "1.200", "400", '<b style="color:#d70015">20/12</b>'], ["<b>3TDO-0102</b> ⧉", "Đối tác A", "300", "0", "—"], ["<b>3TDO-0103</b> ⧉", "Đối tác B", "45", "10", "05/01"]], (2, 3))
DAY = ('<div class="bar"><span><span class="bt">PO tồn</span> &nbsp;● KH cung ứng · Tick PO để làm hàng loạt</span><span><span class="btn">📅 Nhập ngày DK hàng loạt</span> '
       f'<span class="btn p" {VANG}>⇪ Import ngày DK (Excel)</span> <span class="btn">⋯</span></span></div>')

FILE = bang(["Mã PO", "Mã linh kiện", "Kho", "Ngày dự kiến"],
            [["3TDO-0101", "LK-001", "Kho 6803", "<b>05/01/2027</b>"], ["3TDO-0101", "LK-014", "Kho 6804", "<b>08/01/2027</b>"], ["3TDO-0102", "LK-020", "Kho 6803", "<b>10/01/2027</b>"], ["3TDO-0103", "LK-033", "Kho 6804", "<b>28/12/2026</b>"]])

KIEM = ('<div style="display:grid;grid-template-columns:repeat(4,1fr);gap:7px;margin-bottom:8px">'
        + "".join(f'<div class="b"><small style="color:#6e6e73;font-size:9px">{a}</small><br><b style="font-size:15px;color:{c}">{b}</b></div>' for a, b, c in
                  [("Đạt", "38", "#1f8f3a"), ("Đạt, có cảnh báo", "5", "#b25e00"), ("Lỗi", "3", "#d70015"), ("Bỏ qua", "4", "#6e6e73")]) + '</div>'
        + bang(["☑", "Dòng", "Mã PO", "Mã LK", "Kho", "Ngày cũ", "Ngày mới", "SL chưa về", "Kết quả"], [
            ["☑", "2", "3TDO-0102", "LK-020", "Kho 6803", "—", "<b>10/01/2027</b>", "300", st("da", "Đạt") + " thêm ngày"],
            ["☑", "3", "3TDO-0101", "LK-001", "Kho 6803", "20/12", "<b>05/01/2027</b>", "500", st("da", "Đạt") + " lùi 16 ngày"],
            ["☑", "4", "3TDO-0101", "LK-014", "Kho 6804", "28/12 · 15/01", "<b>08/01/2027</b>", "500", st("toi", "Cảnh báo") + " 2 đợt về cùng 1 ngày"],
            ["☑", "5", "3TDO-0103", "LK-033", "Kho 6804", "05/01", "<b>20/12/2026</b>", "40", st("toi", "Cảnh báo") + " ngày đã qua"],
            ["☑", "6", "3TDO-0104", "LK-040", "Kho 6803", "—", "<b>12/01/2027</b>", "60 + 20", st("toi", "Cảnh báo") + " khớp 2 dòng, sửa cả 2"],
            ["—", "7", "3TDO-0199", "LK-002", "Kho 6803", "", "05/01/2027", "", st("qua", "Lỗi") + " không tìm thấy PO"],
            ["—", "8", "3TDO-0103", "LK-099", "Kho 6804", "", "05/01/2027", "", st("qua", "Lỗi") + " PO không có mã này ở kho 6804"],
            ["—", "9", "3TDO-0103", "LK-035", "Kho 6804", "05/01", "05/01/2027", "15", st("chua", "Bỏ qua") + " trùng ngày cũ"]], (7,)))

XONG = ('<div class="b" style="background:#eafaf0;margin-bottom:8px"><b>✓ Đã lưu 43 dòng</b> · 20 thêm ngày · 23 đổi ngày (18 dòng lùi ngày)</div>'
        '<div class="b" style="background:#fdecec"><b>3 dòng lỗi chưa lưu.</b> Tải file dòng lỗi, sửa rồi import lại file đó.</div>')

MB = ('<div class="mb"><div class="top"><span>Import ngày DK</span><span>×</span></div><div style="padding:8px"><div class="b" style="margin-bottom:6px"><b style="color:#1f8f3a">38 đạt</b> · '
      '<b style="color:#b25e00">5 cảnh báo</b> · <b style="color:#d70015">3 lỗi</b></div>'
      '<div class="dg"><span><b>☑ 3TDO-0101 · LK-001</b><br><small>Kho 6803 · 20/12 → 05/01 · SL 500</small></span>' + st("da", "Đạt") + '</div>'
      '<div class="dg"><span><b>☑ 3TDO-0103 · LK-033</b><br><small>Kho 6804 · ngày đã qua: 20/12</small></span>' + st("toi", "Cảnh báo") + '</div>'
      '<div class="dg"><span><b>3TDO-0199 · LK-002</b><br><small>Không tìm thấy PO</small></span>' + st("qua", "Lỗi") + '</div></div>'
      f'<div class="ft"><span class="btn">Tải dòng lỗi</span><span class="btn p" {VANG}>Import 43 dòng</span></div></div>')

TAM = '<span class="st tim">Tạm theo tuần 52</span>'
NHAN = bang(["Mã PO", "Mã LK", "Kho", "Ngày dự kiến", "Kế hoạch tuần", "SL chưa về"], [
    ["3TDO-0105 ⧉", "LK-050 ⧉", "Kho 6803", "26/12 " + TAM, "Tuần 52: 400", "400"],
    ["3TDO-0105 ⧉", "LK-051 ⧉", "Kho 6804", "<b>05/01</b>", "Tuần 52: 200", "200"],
    ["3TDO-0102 ⧉", "LK-020 ⧉", "Kho 6803", '<b style="color:#d70015">Chưa có</b>', "—", "300"]], (5,))
NHAN_MK = ('<div style="background:#f1e9ff;color:#5a2fb8;border-radius:9px;padding:6px 10px;margin-bottom:8px"><b>74 dòng đang dùng ngày tạm theo kế hoạch tuần</b>, chưa có ngày dự kiến thực tế. '
           '<span class="btn">Lọc 74 dòng này</span></div>' + NHAN
           + '<div style="background:rgba(29,29,31,.9);color:#fff;border-radius:9px;padding:6px 10px;margin-top:8px;display:inline-block">Hệ thống tự lấy ngày thứ Bảy của tuần 52 (26/12). Chưa có ngày dự kiến thực tế từ đối tác.</div>')
NHAN_MB = ('<div class="mb"><div class="top"><span>LK tồn</span><span class="chip on">Ngày tạm 74 ×</span></div><div style="padding:8px">'
           '<div class="dg"><span><b>3TDO-0105 · LK-050</b><br><small>Kho 6803 · DK 26/12 · chưa có ngày thực tế</small></span>' + TAM + '</div>'
           '<div class="dg"><span><b>3TDO-0105 · LK-051</b><br><small>Kho 6804 · DK 05/01</small></span>' + st("da", "Ngày thực tế") + '</div></div>'
           '<div class="ft"><span>Tổng quan</span><span class="on">Đơn PO</span><span>AMIS</span></div></div>')

AI = "<b>KH cung ứng · Người đặt hàng · Kho · Theo dõi tiến độ · Admin</b>"
BRD = {
    "ten": "Import ngày dự kiến hàng loạt bằng Excel 4 cột", "ban": 4, "ngay": "26/12/2026", "lan": "đầy đủ", "ma_may": "TDH-067 · 3TNV-2601359",
    "thay": "Thay bản 3", "trang_thai": "Đã duyệt · làm xong ở v0.217",
    "phu": "App EO Mua hàng › Đơn PO. File chỉ cần 4 cột: Mã PO · Mã linh kiện · Kho · Ngày dự kiến; số lượng do app tự tính. Mã PO và mã linh kiện trong hình là minh hoạ; số dòng ở phần Hiện trạng là số thật ngày 25/12/2026.",
    "hien_trang": [
        "App đã có <b>⇪ Import kế hoạch Excel</b>, tìm dòng theo Mã PO + Mã LK + Kho, nhưng <b>bắt buộc có cột số lượng</b>. File 4 cột tải lên hiện nay báo lỗi “SL dự kiến về không hợp lệ” ở mọi dòng, và chỉ 1 dòng sai là cả file không lưu.",
        "Cách còn lại là <b>Nhập ngày DK hàng loạt</b> trên màn hình: tối đa 40 PO mỗi lần, chỉ thêm đợt mới hoặc thay toàn bộ, không đổi riêng ngày được.",
        "Số thật: <b>355 dòng</b> linh kiện của 50 PO đang chờ hàng. Trong đó <b>148 dòng chưa có ngày dự kiến</b> và <b>119 dòng đã quá ngày dự kiến</b>, tức 267 dòng phải nhập ngày.",
        "App đang <b>cộng chung</b> số lượng của ngày dự kiến và kế hoạch tuần, tổng không được vượt SL đặt. <b>74 dòng</b> chỉ có kế hoạch tuần: app không cho ghi thêm ngày dự kiến, lại tự lấy ngày thứ Bảy của tuần đó làm ngày dự kiến mà <b>không ghi chú gì</b>, người xem tưởng là ngày đối tác báo.",
        "Nhập chậm thì bị ghi lỗi: dòng mới quá 8 – 16 giờ làm việc chưa có ngày, hoặc quá ngày dự kiến 8 giờ làm việc chưa nhập ngày mới.",
    ],
    "khung_chung": "<b>Quy tắc:</b><br>"
                   "• <b>Tìm đúng dòng đơn bằng 3 cột</b>: Mã PO + Mã linh kiện + Kho. Đúng cả 3 mới sửa, sai 1 cột là báo lỗi, nên không nhầm sang đơn khác.<br>"
                   "• <b>Ngày mới áp cho cả dòng đơn</b>: toàn bộ số lượng chưa về lấy chung 1 ngày dự kiến, không chọn theo đợt. Số lượng app tự tính, không cần cột trong file.<br>"
                   "• Dòng <b>chưa có ngày</b> (148 dòng): thêm ngày cho toàn bộ phần chưa lên kế hoạch. Dòng <b>đã có ngày</b>: đổi ngày của mọi đợt theo ngày chưa về đủ. Đợt đã về đủ giữ nguyên.<br>"
                   "• <b>Ngày dự kiến</b> là ngày hàng về chung của cả đơn. <b>Kế hoạch tuần</b> là tuần đăng ký phải về đủ hàng. Hai loại tách hẳn: import ngày dự kiến không đụng tới kế hoạch tuần và ngược lại.<br>"
                   "• Ngày dự kiến do hệ thống tự lấy theo kế hoạch tuần luôn có nhãn <b>“Tạm theo tuần”</b>, để không nhầm với ngày thực tế.<br>"
                   "• <b>Trùng dòng</b>: PO có 2 dòng cùng mã, cùng kho thì sửa cả 2, có cảnh báo.<br>"
                   "• <b>Ngày đã qua vẫn import được</b>, chỉ hiện cảnh báo lúc tải file.<br>"
                   "• Mã PO nhận 3TDO hoặc MH; mã LK nhận mã đang dùng hoặc mã gốc trước khi thay; không phân biệt hoa thường, khoảng trắng đầu cuối.<br>"
                   "• <b>Ngày nhà máy cam kết, ghi chú</b> giữ nguyên. Ngày hàng về thực tế vẫn chỉ lấy từ AMIS.<br>"
                   "• File tối đa 5.000 dòng; bảng kiểm tra lọc và sắp xếp trên tiêu đề cột, phân trang 50 / 100 / 200.",
    "buoc": [
        {"so": 1, "ten": "Lấy file mẫu và điền ngày", "mo_ta": "file có sẵn PO, mã LK, kho; chỉ điền ngày", "ai": AI, "o_dau_ngan": "Đơn PO · thanh việc đáy", "han": "Khi đối tác báo ngày",
         "o_dau": "Đơn PO › <b>PO tồn</b> hoặc <b>LK tồn</b> › <kbd>⇪ Import ngày DK (Excel)</kbd>", "khi_nao": "Khi đối tác báo ngày giao cho nhiều mã, hoặc có nhiều dòng quá ngày", "trang_thai": "Có file 4 cột", "app_ghi": "Chưa ghi gì",
         "thao_tac": ["Mở <kbd>Đơn PO</kbd>, bấm <kbd>⇪ Import ngày DK (Excel)</kbd>.", "Chọn nhóm dòng: <b>Chưa có ngày</b>, <b>Ngày tạm theo tuần</b>, <b>Đã quá ngày</b> hoặc <b>Tất cả dòng đang chờ hàng</b>, rồi bấm <kbd>↓ Tải file mẫu</kbd>.",
                      "Điền cột <b>Ngày dự kiến</b>. Dòng để trống ngày thì app bỏ qua.", "Có file riêng của đối tác cũng dùng được, miễn đủ 4 cột; cột thừa app không đọc."],
         "ghi_lai": ["Không ghi dữ liệu.", "Nhận ngày dạng dd/mm/yyyy hoặc ô ngày của Excel.", "Nhận tên cột gần giống: PO / Mã PO / Mã phê duyệt, Mã LK / Mã hàng, Kho cần đặt, Ngày DK."],
         "man_hinh": [{"tieu_de": "Nút import — máy tính", "html": mk(DS + DAY), "chu_thich": "Nút mới nằm ở thanh việc đáy. Import kế hoạch đầy đủ (có số lượng, nhiều đợt) chuyển vào ⋯, vẫn dùng như cũ."},
                      {"tieu_de": "File mẫu 4 cột", "html": FILE, "chu_thich": "3 cột đầu app điền sẵn, chỉ gõ cột Ngày dự kiến. Dòng đang dùng ngày tạm thì cột này để trống, không điền sẵn ngày tạm."}]},
        {"so": 2, "ten": "Tải file lên, xem dòng đạt và dòng lỗi", "mo_ta": "biết lỗi gì rồi mới quyết định import", "ai": AI, "o_dau_ngan": "Cửa sổ kiểm tra file", "han": "Ngay khi chọn file",
         "o_dau": "Cửa sổ <b>Import ngày DK</b>", "khi_nao": "Ngay sau khi chọn file", "trang_thai": "Đã chọn dòng cần import", "app_ghi": "Chưa ghi gì",
         "thao_tac": ["Bấm <kbd>Chọn file</kbd> hoặc kéo file vào.", "Xem 4 ô số: <b>Đạt · Đạt, có cảnh báo · Lỗi · Bỏ qua</b>. Bấm ô nào thì bảng lọc nhóm đó.", "Đối chiếu <b>Ngày cũ</b>, <b>Ngày mới</b>, <b>SL chưa về</b> và lý do ở cột <b>Kết quả</b>.",
                      "Dòng đạt và dòng cảnh báo được tick sẵn. Bỏ tick dòng không muốn import; dòng lỗi không tick được.", "Không muốn import nữa thì bấm <kbd>×</kbd>, app không ghi gì."],
         "ghi_lai": ["<b>Lỗi</b>: không tìm thấy PO · PO không có mã này ở kho đó · thiếu 1 trong 3 cột · ngày sai dạng · PO chưa ban hành · dòng đã hủy · không có quyền · cùng PO + mã + kho xuất hiện 2 lần trong file với 2 ngày khác nhau.",
                     "<b>Cảnh báo</b>, vẫn import được: ngày đã qua · khớp 2 dòng trong PO · nhiều đợt sẽ về chung 1 ngày.", "<b>Bỏ qua</b>: để trống ngày · trùng ngày cũ · dòng đã về đủ. Riêng dòng đang dùng ngày tạm mà file ghi đúng ngày đó thì vẫn tính Đạt, thành ngày thực tế."],
         "man_hinh": [{"tieu_de": "Màn hình bước 2 — máy tính", "html": pop("Import ngày DK · Ngay_DK_25-12.xlsx · 50 dòng", KIEM, f'<span class="btn">↓ Tải dòng lỗi</span><span class="btn">Chọn file khác</span><span class="btn p" {VANG}>Import 43 dòng</span>', 900),
                       "chu_thich": "Trích 8 dòng. Khi chạy thật, dòng lỗi và dòng cảnh báo xếp lên đầu."},
                      {"tieu_de": "Màn hình bước 2 — điện thoại", "html": MB, "chu_thich": "Mỗi dòng 1 thẻ; hai nút ghim dưới đáy."}]},
        {"so": 3, "ten": "Import và xử lý dòng lỗi", "mo_ta": "dòng đã tick được lưu, dòng lỗi tải về sửa", "ai": AI, "o_dau_ngan": "Nút Import", "han": "Sau khi kiểm",
         "o_dau": "Cửa sổ kiểm tra › <kbd>Import N dòng</kbd>", "khi_nao": "Sau khi xem xong bảng kiểm tra", "trang_thai": "Đã có ngày dự kiến", "app_ghi": "Ngày dự kiến + nhật ký từng dòng",
         "thao_tac": ["Bấm <kbd>Import 43 dòng</kbd>.", "Có dòng lỗi thì bấm <kbd>↓ Tải dòng lỗi</kbd>, sửa trong Excel (file có cột lý do lỗi) rồi import lại file đó.", "Mở PO bất kỳ để xem lại ngày mới."],
         "ghi_lai": ["Ghi như khi sửa tay từng dòng: người, giờ, ngày cũ → ngày mới, tên file.", "Mẫu nhật ký: <i>“Nguyễn A đổi ngày dự kiến LK-001: 20/12 → 05/01 (import Ngay_DK_25-12.xlsx)”</i>.",
                     "Đổi sang ngày muộn hơn <b>vẫn tính là lùi ngày</b> như hiện nay, lùi nhiều lần vẫn lên cấp CEO.", "Việc “Nhập ngày dự kiến” của các dòng đó tự hết. Riêng dòng nhập <b>ngày đã qua</b> vẫn bị nhắc quá ngày dự kiến, theo luật đang chạy.",
                     "Import lại đúng file cũ: mọi dòng thành “trùng ngày cũ”, không ghi thêm."],
         "man_hinh": [{"tieu_de": "Màn hình bước 3 — kết quả", "html": pop("Kết quả import", XONG, '<span class="btn">↓ Tải dòng lỗi</span><span class="btn p" ' + VANG + '>Xong</span>', 560), "chu_thich": "Số dòng minh hoạ, tiếp theo ví dụ ở bước 2."}]},
    ],
    "muc_them": [
        {"tieu_de": "Tách ngày dự kiến và kế hoạch tuần",
         "html": '<div class="bang"><table><tr><th></th><th>Ngày dự kiến</th><th>Kế hoạch tuần</th></tr>'
                 '<tr><td><b>Nghĩa là</b></td><td>Ngày hàng về, chung cho cả đơn</td><td>Tuần đăng ký phải về đủ hàng</td></tr>'
                 '<tr><td><b>Dùng để</b></td><td>Nhắc việc và bắt lỗi quá ngày dự kiến</td><td>Báo cáo kế hoạch và thực về theo tuần</td></tr>'
                 '<tr><td><b>Nhập bằng</b></td><td>File 4 cột trong BRD này</td><td>File riêng ở màn Kế hoạch tuần KRF, giữ nguyên</td></tr>'
                 '<tr><td><b>Số lượng</b></td><td>Không vượt SL đặt</td><td>Không vượt SL đặt; không cộng chung với bên kia</td></tr></table></div>'},
        {"tieu_de": "Ngày tạm theo tuần — khi đơn chưa có ngày dự kiến thực tế",
         "html": '<div class="the hoi">Dòng chỉ có kế hoạch tuần (<b>74 dòng</b> ngày 25/12) vẫn dùng ngày thứ Bảy của tuần đó làm <b>ngày tạm</b> như app đang chạy, để không ai bị ghi lỗi oan. '
                 'Người đọc phải biết ngay đây là ngày hệ thống tự lấy, <b>chưa có ngày dự kiến thực tế</b>:<ul>'
                 '<li>Nhãn tím <b>“Tạm theo tuần 52”</b> đứng cạnh ngày ở mọi nơi hiện ngày dự kiến: danh sách PO, LK tồn, trang PO, Việc của tôi. Rê chuột (điện thoại: chạm) thấy câu giải thích đầy đủ.</li>'
                 '<li>Dải thông báo đầu bảng ghi còn bao nhiêu dòng dùng ngày tạm, bấm để lọc ra đúng các dòng đó.</li>'
                 '<li>File Excel tải về có cột <b>Nguồn ngày dự kiến</b>: “Thực tế” hoặc “Tạm theo tuần 52, chưa có ngày thực tế”.</li>'
                 '<li>Nhập ngày thực tế (import hoặc sửa tay) thì nhãn tự mất. Lần đổi từ ngày tạm sang ngày thực tế <b>không tính là lùi ngày</b>.</li>'
                 '<li>Ngày tạm đã qua mà chưa nhập ngày thực tế thì vẫn nhắc quá ngày như hiện nay.</li></ul></div>'
                 '<h3>Màn hình — máy tính</h3>' + mk(NHAN_MK, "Đơn PO · LK tồn").replace(_m("PO tồn", True) + _m("LK tồn"), _m("PO tồn") + _m("LK tồn", True)) + '<figcaption>Dòng 1 dùng ngày tạm có nhãn tím; dòng 2 đã có ngày thực tế nên không có nhãn, dù vẫn còn kế hoạch tuần.</figcaption>'
                 '<h3>Màn hình — điện thoại</h3>' + NHAN_MB + '<figcaption>Nhãn và dòng chữ “chưa có ngày thực tế” hiện ngay trên thẻ, không cần bấm.</figcaption>'}],
    "phan_quyen": {"tieu_de": "Phân quyền (giữ như hiện nay)", "cot": ["Vai", "Làm gì", "Cài thế nào"],
                   "dong": [["<b>Admin · KH cung ứng · Kho · Theo dõi tiến độ · Nhân viên đặt hàng</b>", "Import mọi PO đã ban hành", "Không đổi, theo quyền sửa kế hoạch đang có"],
                            ["<b>Người lập PO</b> (vai khác)", "Chỉ các PO mình lập; dòng của PO khác báo “không có quyền”", "Không đổi"], ["<b>Chỉ xem</b>", "Không thấy nút", "Không đổi"]]},
    "anh_huong": [
        ("Không thay đổi", "Import kế hoạch đầy đủ có cột số lượng, màn và file Kế hoạch tuần KRF, nhập ngày từng dòng, hạn giờ của các lỗi, quyền."),
        ("Hệ thống liên quan", "Ngày mới tự sang App DVBH, App linh kiện và App Mục tiêu theo đường đồng bộ đang có. Dòng có cả hai loại chỉ gửi 1 loại để không bị cộng đôi. Báo cáo đáp ứng theo đối tác (TDH-063) dùng cùng quy tắc."),
        ("Chi phí", "Không phát sinh dịch vụ ngoài."),
        ("Thời gian", "Chuyên gia AI làm và kiểm thử trong khoảng 2 ngày làm việc sau khi duyệt: 1 ngày cho import, 1 ngày cho việc tách hai loại, nhãn ngày tạm và đối chiếu báo cáo."),
        ("Cách kiểm", "File đủ các trường hợp: chưa có ngày · 1 đợt · 2 đợt · kế hoạch tuần · mã đã thay · trùng dòng · sai 1 trong 3 cột · ngày đã qua · không có quyền · bỏ tick. "
                      "Đủ các dòng chỉ có kế hoạch tuần có nhãn ngày tạm ở mọi màn và trong Excel, nhập ngày thực tế thì mất nhãn · Import ngày xong thì kế hoạch tuần không đổi 1 số nào, và ngược lại · báo cáo của dòng chỉ có 1 loại giống hệt trước · số lần lùi đúng như sửa tay · import lại không nhân đôi · file 5.000 dòng chạy được · điện thoại 375px không tràn ngang."),
    ],
    "da_chot": {"ngay": "25 – 26/12/2026", "y": [
        "Tìm dòng bằng <b>PO + mã LK + kho</b>; ngày mới áp cho <b>cả dòng đơn</b>, không chọn theo đợt.",
        "Tải file lên là báo ngay <b>dòng nào đạt, dòng nào lỗi, lỗi gì</b>; người dùng tự chọn import hay không.",
        "<b>Ngày đã qua vẫn import được</b>, chỉ hiện cảnh báo lúc tải file.",
        "PO có <b>dòng trùng</b> (cùng mã, cùng kho): đúng 3 cột là sửa tất cả.",
        "Ngày dự kiến <b>dùng chung cho đơn, không liên quan kế hoạch tuần</b>; kế hoạch tuần là file import khác.",
        "Dòng có <b>cả hai loại</b>: <b>nhắc việc và lỗi quá hạn</b> tính theo ngày dự kiến của đơn; đơn chưa có ngày thì dùng ngày cuối tuần như hiện nay.",
        "Dòng có <b>cả hai loại</b>: <b>báo cáo kế hoạch và thực về</b> lấy theo kế hoạch tuần, mỗi dòng chỉ tính 1 lần.",
        "Ngày lấy theo kế hoạch tuần phải <b>ghi rõ là hệ thống tự xác định, chưa có ngày dự kiến thực tế</b> (chốt 26/12)."]},
    "ban_cu": ['<a href="import-ngay-dk-v3.html">bản 3 (25/12/2026)</a>: chưa có nhãn ngày tạm', '<a href="import-ngay-dk-v2.html">bản 2 (25/12/2026)</a>: chưa tách ngày dự kiến khỏi kế hoạch tuần', '<a href="import-ngay-dk-v1.html">bản 1 (25/12/2026)</a>: có bước chọn đợt, chặn ngày đã qua, báo lỗi dòng trùng'],
}
