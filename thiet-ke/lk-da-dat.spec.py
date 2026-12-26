# BRD "Menu LK da dat". Ma PO / ma LK / so tung dong trong hinh la minh hoa (kho ma cong khai); so tong hop thang 11/2026 lay that ngay 25/12/2026.
RAIL = ('<div class="rail" style="background:linear-gradient(#FEDC3E,#F7CE1B);color:#1F2430"><div class="lg"></div><div class="it">Tổng quan</div><div class="it">Việc tôi</div>'
        '<div class="it">Lỗi PO</div><div class="it on" style="background:#fff">Đơn PO</div><div class="it">AMIS</div></div>')
_m = lambda t, on=False: f'<div class="m{" on" if on else ""}"' + (' style="background:#FFF3C4;color:#1F2430;border-left:3px solid #F5B400"' if on else "") + f'>{t}</div>'
MENU = '<div class="menu2"><h4>Đơn PO</h4><div class="nh">Theo dõi</div>' + _m("PO tồn") + _m("LK tồn") + _m("LK đã đặt <b>MỚI</b>", True) + _m("PO chờ tôi") + _m("Yêu cầu thay đổi") + _m("Tất cả") + '</div>'


def seg(gop):
    o = lambda t, on: f'<span class="chip{" on" if on else ""}">{t}</span>'
    return o("Từng dòng", not gop) + o("Gộp mã LK", gop)


def mk(than, gop):
    loc = '<span class="chip on">Tháng 11/2026 × ▾</span>' + seg(gop) + '<span class="chip">Cột ▾</span><span class="chip">↓ Excel</span><span class="chip">≡ Bộ lọc</span>'
    return f'<div style="overflow-x:auto"><div class="mk" style="min-width:900px">{RAIL}{MENU}<div class="main"><div class="hdr"><h2>LK đã đặt</h2><div>{loc}</div></div>{than}</div></div></div>'


def bang(cot, dong, phai=()):
    c = lambda i: ' class="r"' if i in phai else ""
    return ('<table class="tb"><tr>' + "".join(f"<th{c(i)}>{x} ▾</th>" for i, x in enumerate(cot)) + "</tr>"
            + "".join("<tr>" + "".join(f"<td{c(i)}>{x}</td>" for i, x in enumerate(d)) + "</tr>" for d in dong) + "</table>")


st = lambda k, t: f'<span class="st {k}">{t}</span>'
DU, THIEU, CHUA = st("da", "Đủ hàng"), st("toi", "Về thiếu"), st("qua", "Chưa về")

GOP = bang(["Mã LK", "Tên LK", "Kho", "Số PO", "SL đặt", "Đã về", "Còn thiếu"], [
    ["<b>LK-001</b>", "Lõi lọc số 1", "Kho 6803", "2", "<b>300</b>", "250", "50"],
    ["<b>LK-001</b>", "Lõi lọc số 1", "Kho 6804", "1", "<b>120</b>", "120", "0"],
    ["<b>LK-014</b>", "Van giảm áp", "Kho 6804", "1", "<b>80</b>", "0", "80"],
    ["<b>Cộng 3 dòng</b>", "", "", "", "<b>500</b>", "<b>370</b>", "<b>130</b>"]], (3, 4, 5, 6))
DONG = bang(["PO", "Mã LK", "Kho", "NCC", "Ngày đặt", "SL đặt", "Đã về", "Còn thiếu", "Tình trạng"], [
    ["<b>3TDO-0101</b>", "<b>LK-001</b>", "Kho 6803", "Đối tác A", "04/11/2026", "<b>200</b>", "200", "0", DU],
    ["<b>3TDO-0103</b>", "<b>LK-001</b>", "Kho 6803", "Đối tác A", "23/11/2026", "<b>100</b>", "50", "50", THIEU],
    ["<b>3TDO-0103</b>", "<b>LK-001</b>", "Kho 6804", "Đối tác A", "23/11/2026", "<b>120</b>", "120", "0", DU],
    ["<b>3TDO-0104</b>", "<b>LK-014</b>", "Kho 6804", "Đối tác B", "26/11/2026", "<b>80</b>", "0", "80", CHUA],
    ["<b>Cộng 4 dòng</b>", "", "", "", "", "<b>500</b>", "<b>370</b>", "<b>130</b>", ""]], (5, 6, 7))

THE = lambda ma, sl, phu, nhan="": f'<div class="dg"><span><b>{ma}</b><br><small>{phu}</small></span><span><b>{sl}</b> {nhan}</span></div>'
MB = ('<div class="mb"><div class="top"><span>LK đã đặt</span><span>≡</span></div><div style="padding:8px"><span class="chip on">T11/2026 ×</span> ' + seg(True)
      + THE("LK-001", "300", "Lõi lọc số 1 · Kho 6803<br>Đã về 250 · Còn thiếu 50") + THE("LK-001", "120", "Lõi lọc số 1 · Kho 6804<br>Đã về 120 · Còn thiếu 0")
      + THE("LK-014", "80", "Van giảm áp · Kho 6804<br>Đã về 0 · Còn thiếu 80") + '</div></div>')

AI = "<b>Mọi người đang xem được Đơn PO</b>"
BRD = {
    "ten": "Menu LK đã đặt: tra linh kiện đã đặt theo tháng, theo kho", "ban": 1, "ngay": "25/12/2026", "lan": "thường", "ma_may": "TDH-068 · 3TNV-2601362",
    "thay": "Bản đầu", "trang_thai": "Đã duyệt · đang làm",
    "phu": "App EO Mua hàng › Đơn PO. Thêm 1 menu chỉ để xem và tải Excel. Mã PO, mã linh kiện và số từng dòng trong hình là minh hoạ; số tháng 11/2026 ở phần Hiện trạng là số thật ngày 25/12/2026.",
    "hien_trang": [
        "Muốn biết <b>tháng 11 đã đặt linh kiện nào, cho kho nào, bao nhiêu</b> thì phải mở từng PO rồi tự cộng.",
        "Menu <b>LK tồn</b> chỉ hiện dòng <b>chưa về đủ</b>, hàng đã về thì không còn trong danh sách. Menu <b>Tất cả</b> liệt kê theo PO, không theo linh kiện.",
        "Số thật tháng 11/2026: <b>638 dòng, 447 mã linh kiện, 4 kho</b>, SL đặt 39.049, đã về 36.185, còn thiếu 3.160. Dữ liệu này có sẵn trong app, chỉ thiếu chỗ xem.",
    ],
    "khung_chung": "<b>Quy tắc:</b><br>"
                   "• <b>Đã đặt</b> = dòng của PO đã ban hành, <b>kể cả đã về đủ</b>. PO chưa ban hành và dòng chờ duyệt không tính.<br>"
                   "• <b>Tháng tính theo ngày đặt hàng</b> = ngày ban hành PO. Dòng thêm sau ban hành lấy ngày dòng đó được duyệt; dòng cũ thiếu ngày duyệt mà hàng đã về thì lấy ngày tạo dòng.<br>"
                   "• <b>Dòng đã hủy</b> ẩn, bật lại được trong ≡ Bộ lọc.<br>"
                   "• <b>SL đặt, đã về, còn thiếu</b> lấy đúng số đang dùng ở LK tồn, không có công thức mới.<br>"
                   "• <b>Như các danh sách khác:</b> lọc và sắp xếp trên tiêu đề cột, chọn nhiều giá trị, lưu bộ lọc, chọn cột, dòng tổng, phân trang 20 / 50 / 100 / 200, tải Excel.",
    "cot_buoc": ["#", "Bước", "Ai", "Ở đâu", "Khi nào", "Kết quả"],
    "buoc": [
        {"so": 1, "ten": "Chọn tháng, xem tổng theo mã linh kiện và kho", "mo_ta": "biết ngay đặt gì, cho kho nào, bao nhiêu", "ai": AI, "o_dau_ngan": "Đơn PO · LK đã đặt", "han": "Khi cần tra hàng đã đặt",
         "o_dau": "Đơn PO › <b>LK đã đặt</b> › <kbd>Gộp mã LK</kbd>", "khi_nao": "Kiểm tra hàng đã đặt trong tháng, chuẩn bị đặt tiếp, họp với kho", "trang_thai": "Có tổng theo mã + kho", "app_ghi": "Không ghi, chỉ xem",
         "thao_tac": ["Mở <kbd>Đơn PO</kbd> › <kbd>LK đã đặt</kbd>. Màn mở sẵn tháng hiện tại.", "Bấm ô <b>Tháng</b>, tick 1 hoặc nhiều tháng. Cần khoảng ngày lẻ thì đặt trong <kbd>≡ Bộ lọc</kbd>.",
                      "Bấm <kbd>Gộp mã LK</kbd>: mỗi dòng là 1 mã ở 1 kho, cộng số lượng của mọi PO trong kỳ.", "Lọc cột <b>Kho</b> nếu chỉ xem 1 kho."],
         "ghi_lai": ["Không ghi dữ liệu.", "Cột: Mã LK · Tên · Kho · NCC · Số PO · Số dòng · SL đặt · Đã về · Còn thiếu · Đặt lần đầu · Đặt gần nhất · Các PO.", "Dòng tổng cuối bảng cộng theo đúng các dòng đang lọc."],
         "man_hinh": [{"tieu_de": "Màn hình bước 1 — máy tính", "html": mk(GOP, True), "chu_thich": "Ô Tháng và cách xem nằm cùng 1 dòng trên thanh trên."},
                      {"tieu_de": "Màn hình bước 1 — điện thoại", "html": MB, "chu_thich": "Mỗi mã ở mỗi kho là 1 thẻ, số bên phải là SL đặt."}]},
        {"so": 2, "ten": "Xem từng lần đặt, tải Excel", "mo_ta": "từ số tổng về đúng PO", "ai": AI, "o_dau_ngan": "LK đã đặt · Từng dòng", "han": "Khi cần đối chiếu",
         "o_dau": "Đơn PO › LK đã đặt › <kbd>Từng dòng</kbd>", "khi_nao": "Đối chiếu với kho, đối tác, kế toán", "trang_thai": "Có danh sách chi tiết hoặc file Excel", "app_ghi": "Không ghi, chỉ xem",
         "thao_tac": ["Bấm 1 dòng ở bảng gộp để xem các lần đặt của mã đó, hoặc bấm <kbd>Từng dòng</kbd> để xem tất cả.", "Lọc theo PO, kho, NCC, tình trạng, người đặt… trên tiêu đề cột.",
                      "Bấm 1 dòng để mở chi tiết đơn, giống menu LK tồn.", "Bấm <kbd>↓ Excel</kbd> để tải đúng các dòng đang lọc."],
         "ghi_lai": ["Không ghi dữ liệu.", "File Excel có đủ 24 cột kể cả cột đang ẩn (ID CRM, ID đặt hàng, lý do, ngày hàng về…). Tên file kèm tháng, ví dụ <i>LK_da_dat_2026-11.xlsx</i>.",
                     "Tình trạng: Đủ hàng · Về thiếu · Chưa về · Kết thúc sớm."],
         "man_hinh": [{"tieu_de": "Màn hình bước 2 — máy tính", "html": mk(DONG, False), "chu_thich": "Cùng dữ liệu với hình bước 1: tổng hai cách xem bằng nhau."}]},
    ],
    "phan_quyen": {"tieu_de": "Phân quyền (giữ như hiện nay)", "cot": ["Vai", "Làm gì", "Cài thế nào"],
                   "dong": [["<b>Mọi vai đang xem được LK tồn</b>", "Xem, lọc, tải Excel", "Không đổi, dùng quyền xem đang có"],
                            ["<b>Thao tác trong chi tiết đơn</b>", "Theo đúng quyền từng người như khi mở từ LK tồn", "Không đổi"]]},
    "anh_huong": [
        ("Không thay đổi", "Luồng đặt hàng, duyệt, cách tính, phân quyền, các menu và báo cáo đang có."),
        ("Hệ thống liên quan", "Không có. Màn dùng dữ liệu có sẵn trong app, không nối thêm app nào."),
        ("Chi phí", "Không phát sinh."),
        ("Thời gian", "Đã dựng và thử xong ở máy ngày 25/12/2026, <b>chưa đưa lên bản thật</b>. Có mã và được duyệt thì đưa lên trong ngày."),
        ("Cách kiểm", "Đã thử với dữ liệu thật tháng 9 – 12: tháng 11 ra 638 dòng, SL 39.049, khớp phép tính riêng · tổng hai cách xem bằng nhau · file Excel đủ dòng và đủ tổng SL · "
                      "máy tính và điện thoại không tràn ngang. Khi lên bản thật, chủ hệ thống chọn tháng 11 và đối chiếu 1 PO bất kỳ."),
    ],
}
