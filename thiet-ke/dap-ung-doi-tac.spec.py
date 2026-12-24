# BRD "Bao cao dap ung theo doi tac". Repo CONG KHAI -> ban trong repo dung so minh hoa.
# Ban so that (khong commit): BRD_SO_THAT=<so.json> python ~/.claude/mau-BRD/dung_brd.py <spec nay> ../thiet-ke-noi-bo/<ten>.html
import json, os

_f = os.environ.get("BRD_SO_THAT")
THAT = bool(_f)
if THAT:
    S = json.load(open(_f, encoding="utf-8"))
else:
    _r = lambda ten, po, dong, kh, ve, nay: {"ten": ten, "po": po, "dong": dong, "kh": kh, "ve": ve, "nay": nay}
    S = {"thang": [_r("Đối tác A", 20, 250, 20000, 15180, 16200), _r("Đối tác B", 3, 60, 900, 840, 840), _r("Đối tác C", 8, 30, 50, 46, 46),
                   _r("Đối tác D", 4, 10, 30, 30, 30), _r("Đối tác E", 5, 12, 20, 17, 17), _r("Đối tác F", 1, 1, 10, 0, 0)],
         "tuan": {"T48": [_r("Đối tác A", 8, 30, 1500, 1425, 1500), _r("Đối tác C", 4, 9, 12, 12, 12)],
                  "T49": [_r("Đối tác A", 12, 90, 4000, 3000, 3800), _r("Đối tác B", 1, 50, 800, 800, 800)],
                  "T50": [_r("Đối tác A", 15, 150, 9000, 7200, 7400), _r("Đối tác D", 2, 4, 15, 15, 15)],
                  "T51": [_r("Đối tác A", 9, 80, 6000, 4200, 4200), _r("Đối tác C", 2, 10, 14, 12, 12)]},
         "cu": {"kh": 9015, "ve": 10800}, "chua_kh": [100, 2500], "lui": 80,
         "chua": {"Đối tác A": [92, 2400], "Đối tác C": [8, 100]},
         "tuan_ve": [["Tuần 48", "22/11 – 28/11", 1512, 1437, 0, 0], ["Tuần 49", "29/11 – 05/12", 4800, 3800, 5, 50], ["Tuần 50", "06/12 – 12/12", 9015, 7215, 20, 350],
                     ["Tuần 51", "13/12 – 19/12", 6014, 4212, 45, 900], ["Tuần 52", "20/12 – 26/12", 1181, 886, 30, 1200]],
         "thang_ve": [["Tháng 11/2026", "01/11 – 28/11", 6000, 5200, 0, 0], ["Tháng 12/2026", "29/11 – 26/12", 21010, 16113, 100, 2500]],
         "nv": [["Nhân viên A", 9, 70, 1900, 30, 12], ["Nhân viên B", 4, 25, 500, 8, 5], ["Nhân viên C", 2, 5, 100, 1, 0]]}

so = lambda n: f"{n:,}".replace(",", ".")
pt = lambda a, b: "—" if not b else f"{a / b * 100:.1f}%".replace(".", ",")
def mau(a, b):
    return "#8e8e93" if not b else ("#1f8f3a" if a / b >= .8 else "#d70015")
def tl(a, b):
    return f'<b style="color:{mau(a, b)}">{pt(a, b)}</b>'

TH = S["thang"]
KH, VE = sum(x["kh"] for x in TH), sum(x["ve"] for x in TH)
A0 = TH[0]
KEM = [x for x in TH if x["kh"] and x["ve"] / x["kh"] < .8]
TU = S["tuan"]
T50 = (sum(x["kh"] for x in TU["T50"]), sum(x["ve"] for x in TU["T50"]))
CU = S["cu"]
CK = S["chua_kh"]
CH = S["chua"]
NV = S["nv"]
chua = lambda d, n: f'<b style="color:#c93400">{so(n)}</b><br><span style="color:#8e8e93">{so(d)} dòng</span>' if d else '<span style="color:#8e8e93">0</span>'
NGUON = "số thật lấy ngày 24/12/2026 (cách tính cũ của tuần 50 và số lần lùi: lấy ngày 23/12)" if THAT else "số và tên đối tác minh hoạ (kho mã công khai nên không ghi số thật)"

RAIL = ('<div class="rail" style="background:linear-gradient(#FEDC3E,#F7CE1B);color:#1F2430"><div class="lg"></div><div class="it on" style="background:#fff">Tổng quan</div>'
        '<div class="it">Việc tôi</div><div class="it">Lỗi PO</div><div class="it">Đơn PO</div><div class="it">AMIS</div></div>')
_m = lambda t, on=False: f'<div class="m{" on" if on else ""}"' + (' style="background:#FFF3C4;color:#1F2430;border-left:3px solid #F5B400"' if on else "") + f'>{t}</div>'
MENU = ('<div class="menu2"><h4>Tổng quan</h4>' + _m("Tổng quan") + _m("Điều hành") + '<div class="nh">Báo cáo đặt LK</div>' + _m("Giai đoạn đơn hàng")
        + _m("Tiến độ về hàng") + _m("Đáp ứng theo đối tác", True) + _m("Lũy kế năm") + '</div>')
VANG = 'style="background:#F5B400;border-color:#F5B400;color:#1F2430"'


def hdr(loc):
    return f'<div class="hdr"><h2>Báo cáo · Đáp ứng theo đối tác</h2><div>{loc}</div></div>'


def mk(loc, than):
    return f'<div style="overflow-x:auto"><div class="mk" style="min-width:860px">{RAIL}{MENU}<div class="main">{hdr(loc)}{than}</div></div></div>'


LOC = ('<span class="chip">Tuần · <b>Tháng</b> · Quý · Khoảng ngày</span><span class="chip on">Tháng 12/2026 · 29/11 – 26/12 ×</span><span class="chip">Đối tác ▾</span>'
       '<span class="chip">Kho ▾</span><span class="chip">↓ Excel</span>')

def kpi(ds):
    o = lambda a, b, c="#1d1d1f": f'<div class="b"><small style="color:#6e6e73;font-size:9px">{a}</small><br><b style="font-size:15px;color:{c}">{b}</b></div>'
    return '<div style="display:grid;grid-template-columns:repeat(5,1fr);gap:7px;margin-bottom:8px">' + "".join(ds and [o(*x) for x in ds]) + '</div>'

KPI = kpi([("SL kế hoạch đến hạn", so(KH)), ("SL về trong kỳ", so(VE)), ("Tỷ lệ đáp ứng", pt(VE, KH), mau(VE, KH)), ("Đối tác dưới 80%", f"{len(KEM)} / {len(TH)}", "#d70015" if KEM else "#1f8f3a"), ("SL chưa lên KH", so(sum(x[1] for x in CH.values())), "#c93400")])

# Bieu do: moi doi tac 1 thanh ti le (0-100%), so o cuoi thanh
BD = '<div class="b" style="margin-bottom:8px"><h5>Tỷ lệ đáp ứng theo đối tác</h5>' + "".join(
    f'<div style="display:grid;grid-template-columns:86px 1fr 46px;gap:8px;align-items:center;margin:4px 0"><span>{x["ten"]}</span>'
    f'<span style="background:#f0f0f3;border-radius:5px;height:11px;display:block"><i style="display:block;height:11px;border-radius:5px;width:{x["ve"] / x["kh"] * 100 if x["kh"] else 0:.0f}%;background:{mau(x["ve"], x["kh"])}"></i></span>{tl(x["ve"], x["kh"])}</div>'
    for x in TH) + '</div>'

BANG = ('<table class="tb"><tr><th>Đối tác ⇅</th><th class="r">Số PO</th><th class="r">Dòng LK</th><th class="r">KH đến hạn</th><th class="r">Về trong kỳ</th><th class="r">Đáp ứng</th>'
        '<th class="r">Về đến nay</th><th class="r">Còn thiếu</th><th class="r">Chưa lên KH</th></tr>'
        + "".join(f'<tr><td><b>{x["ten"]}</b></td><td class="r">{x["po"]}</td><td class="r">{x["dong"]}</td><td class="r">{so(x["kh"])}</td><td class="r">{so(x["ve"])}</td><td class="r">{tl(x["ve"], x["kh"])}</td>'
                  f'<td class="r">{so(x["nay"])}</td><td class="r">{so(x["kh"] - x["nay"])}</td><td class="r">{chua(*CH.get(x["ten"], [0, 0]))}</td></tr>' for x in TH)
        + f'<tr><td><b>Tổng</b></td><td class="r"></td><td class="r"></td><td class="r"><b>{so(KH)}</b></td><td class="r"><b>{so(VE)}</b></td><td class="r">{tl(VE, KH)}</td>'
          f'<td class="r"><b>{so(sum(x["nay"] for x in TH))}</b></td><td class="r"><b>{so(KH - sum(x["nay"] for x in TH))}</b></td><td class="r">{chua(*map(sum, zip(*CH.values())))}</td></tr></table>')

TEN = list(dict.fromkeys(x["ten"] for t in TU.values() for x in t))
def _o(t, ten):
    x = next((x for x in TU[t] if x["ten"] == ten), None)
    return f'<td class="r">{tl(x["ve"], x["kh"])}<br><span style="color:#8e8e93">{so(x["ve"])} / {so(x["kh"])}</span></td>' if x else '<td class="r" style="color:#8e8e93">—</td>'
MT = ('<table class="tb"><tr><th>Đối tác</th>' + "".join(f'<th class="r">Tuần {t[1:]}</th>' for t in TU) + '<th class="r">Cộng các tuần chọn</th></tr>')
for ten in TEN:
    k, v = (sum(x[c] for t in TU.values() for x in t if x["ten"] == ten) for c in ("kh", "ve"))
    MT += f'<tr><td><b>{ten}</b></td>' + "".join(_o(t, ten) for t in TU) + f'<td class="r">{tl(v, k)}<br><span style="color:#8e8e93">{so(v)} / {so(k)}</span></td></tr>'
MT += '</table>'

POP_KY = ('<div class="fs"><div class="pop" style="max-width:340px;margin:0 auto"><div class="ph"><b>Chọn kỳ · Tuần</b><span>×</span></div><div class="pb"><div class="in">🔍 Tìm tuần / ngày…</div>'
          '<p class="lu">Năm 2026 ▾ · Chọn tất cả · Bỏ chọn</p><div>☑ Tuần 51 <span class="n">13/12 – 19/12</span></div><div>☑ Tuần 50 <span class="n">06/12 – 12/12</span></div>'
          '<div>☑ Tuần 49 <span class="n">29/11 – 05/12</span></div><div>☑ Tuần 48 <span class="n">22/11 – 28/11</span></div><div>☐ Tuần 47 <span class="n">15/11 – 21/11</span></div></div>'
          f'<div class="pf"><span class="btn">Bỏ chọn</span><span class="btn p" {VANG}>Áp dụng (4 tuần)</span></div></div></div>')

POP_THANG = ('<div class="fs"><div class="pop" style="max-width:380px;margin:0 auto"><div class="ph"><b>Chọn kỳ · Tháng</b><span>×</span></div><div class="pb">'
             '<p class="lu">Năm 2026 ▾ · Chọn tất cả · Bỏ chọn</p><div>☑ <b>Tháng 12</b> <span class="n">29/11 – 26/12 · 4 tuần</span></div>'
             '<div>☐ <b>Tháng 11</b> <span class="n">01/11 – 28/11 · 4 tuần</span></div><div>☐ <b>Tháng 10</b> <span class="n">27/09 – 31/10 · 5 tuần</span></div>'
             '<div>☐ <b>Tháng 9</b> <span class="n">30/08 – 26/09 · 4 tuần</span></div></div>'
             f'<div class="pf"><span class="btn">Bỏ chọn</span><span class="btn p" {VANG}>Áp dụng (1 tháng)</span></div></div></div>')

def bang_ve(ds, dau):
    return (f'<table class="tb"><tr><th>{dau} ⇅</th><th class="r">SL kế hoạch</th><th class="r">SL thực về</th><th class="r">Tỷ lệ</th><th class="r">Chưa lên KH</th></tr>'
            + "".join(f'<tr><td><b>{a}</b><br><span style="color:#8e8e93">{b}</span></td><td class="r">{so(k)}</td><td class="r">{so(v)}</td><td class="r">{tl(v, k)}</td><td class="r">{chua(d, n)}</td></tr>' for a, b, k, v, d, n in ds) + '</table>')


def mk_ve(che_do, ds, dau):
    m = MENU.replace(_m("Đáp ứng theo đối tác", True), _m("Đáp ứng theo đối tác")).replace(_m("Tiến độ về hàng"), _m("Tiến độ về hàng", True))
    return (f'<div style="overflow-x:auto"><div class="mk" style="min-width:860px">{RAIL}{m}<div class="main"><div class="hdr"><h2>Báo cáo · Tiến độ về hàng</h2>'
            f'<div><span class="chip">{che_do}</span><span class="chip">Kỳ ▾</span><span class="chip">Đối tác ▾</span><span class="chip">Kho ▾</span><span class="chip">↓ Excel</span></div></div>{bang_ve(ds, dau)}</div></div></div>')


BANG_NV = ('<table class="tb"><tr><th>Người đặt ⇅</th><th class="r">Số PO</th><th class="r">Số dòng</th><th class="r">SL chưa lên KH</th><th class="r">Quá 7 ngày</th><th class="r">Đã hỏi, đối tác chưa báo ngày</th><th class="r">Chưa làm</th></tr>'
           + "".join(f'<tr><td><b>{t}</b></td><td class="r">{po}</td><td class="r">{so(d)}</td><td class="r"><b style="color:#c93400">{so(n)}</b></td><td class="r">{so(q)}</td><td class="r">{so(h)}</td><td class="r"><b style="color:#d70015">{so(d - h)}</b></td></tr>' for t, po, d, n, q, h in NV)
           + '</table>')
MB_NV = ('<div class="mb"><div class="top"><span>Chưa lên kế hoạch</span></div><div style="padding:8px">'
         + "".join(f'<div class="dg"><span><b>{t}</b><br><small>{po} PO · {so(d)} dòng · {so(q)} dòng quá 7 ngày</small></span><b style="color:#c93400">{so(n)}</b></div>' for t, po, d, n, q, h in NV)
         + '</div><div class="ft"><span class="on">Tổng quan</span><span>Đơn PO</span><span>AMIS</span></div></div>')

THANG_TUAN = ('<div class="bang"><table><tr><th>Tháng</th><th>Các tuần thuộc tháng</th><th>Từ – đến</th><th>Tuần nằm giữa 2 tháng</th></tr>'
              '<tr><td><b>Tháng 10/2026</b></td><td>Tuần 40 – 44</td><td>27/09 – 31/10</td><td>Tuần 40 (27/09 – 03/10) kết thúc 03/10 ⇒ thuộc <b>tháng 10</b></td></tr>'
              '<tr><td><b>Tháng 11/2026</b></td><td>Tuần 45 – 48</td><td>01/11 – 28/11</td><td>Không có</td></tr>'
              '<tr><td><b>Tháng 12/2026</b></td><td>Tuần 49 – 52</td><td>29/11 – 26/12</td><td>Tuần 49 (29/11 – 05/12) kết thúc 05/12 ⇒ thuộc <b>tháng 12</b></td></tr>'
              '<tr><td><b>Tháng 1/2027</b></td><td>Tuần 1 – 5/2027</td><td>27/12/2026 – 30/01/2027</td><td>Tuần 1/2027 (27/12 – 02/01) kết thúc 02/01 ⇒ thuộc <b>tháng 1/2027</b></td></tr>'
              '</table></div><p class="phu">Mỗi tuần chỉ thuộc đúng 1 tháng, không cắt đôi tuần. Vì vậy hàng hẹn 29/11, 30/11 tính vào tháng 12; hàng hẹn 27/12 – 31/12 tính vào tháng 1/2027.</p>')

CT = ('<table class="tb"><tr><th>Mã PO</th><th>Mã LK</th><th>Tên LK</th><th>Kho</th><th>Ngày DK</th><th class="r">Lùi</th><th class="r">KH</th><th class="r">Về</th><th class="r">Thiếu</th><th class="r">Trễ</th></tr>'
      '<tr><td>3TDO-0001 ⧉</td><td>LK-001 ⧉</td><td>Lõi lọc số 1</td><td>Kho 6803</td><td>14/12</td><td class="r">2 lần</td><td class="r">500</td><td class="r">200</td><td class="r"><b style="color:#d70015">300</b></td><td class="r">9 ngày</td></tr>'
      '<tr><td>3TDO-0002 ⧉</td><td>LK-014 ⧉</td><td>Bơm 24V</td><td>Kho 6804</td><td>16/12</td><td class="r">1 lần</td><td class="r">120</td><td class="r">0</td><td class="r"><b style="color:#d70015">120</b></td><td class="r">7 ngày</td></tr>'
      '<tr><td>3TDO-0002 ⧉</td><td>LK-020 ⧉</td><td>Nguồn 24V</td><td>Kho 6804</td><td>18/12</td><td class="r">0</td><td class="r">60</td><td class="r">45</td><td class="r"><b style="color:#d70015">15</b></td><td class="r">5 ngày</td></tr></table>')
POP_CT = (f'<div class="fs"><div class="pop" style="max-width:760px;margin:0 auto"><div class="ph"><b>{A0["ten"]} · Tháng 12/2026 · dòng còn thiếu</b><span>×</span></div><div class="pb" style="overflow-x:auto">{CT}</div>'
          f'<div class="pf"><span class="btn">↓ Excel</span><span class="btn p" {VANG}>Mở PO ›</span></div></div></div>')

MB = ('<div class="mb"><div class="top"><span>Đáp ứng theo đối tác</span><span class="chip on">T12 ×</span></div><div style="padding:8px">'
      f'<div class="b" style="margin-bottom:6px"><small>Tỷ lệ đáp ứng</small><br><b style="font-size:17px;color:{mau(VE, KH)}">{pt(VE, KH)}</b> <small>{so(VE)} / {so(KH)}</small></div>'
      + "".join(f'<div class="dg"><span><b>{x["ten"]}</b><br><small>{so(x["ve"])} / {so(x["kh"])} · {x["po"]} PO</small></span>{tl(x["ve"], x["kh"])}</div>' for x in TH[:5])
      + '</div><div class="ft"><span class="on">Tổng quan</span><span>Đơn PO</span><span>AMIS</span></div></div>')

NGAY_AI = "Mọi người đang xem được Báo cáo đặt LK"
BRD = {
    "ten": "Báo cáo đáp ứng theo đối tác và tiến độ về hàng", "ban": 5, "ngay": "24/12/2026", "lan": "đầy đủ", "ma_may": "TDH-063",
    "thay": "Thay bản 4", "trang_thai": "Chờ chốt",
    "phu": f"App EO Mua hàng › Tổng quan › Báo cáo đặt LK. Xem đối tác nào giao đủ, đối tác nào giao thiếu theo tuần, tháng, quý hoặc khoảng ngày. Trong trang này: {NGUON}; bảng dòng còn thiếu ở bước 4 luôn là minh hoạ.",
    "hien_trang": [
        "Báo cáo <b>Tiến độ tuần</b> chỉ có số chung của mọi đối tác, hiện cố định 10 tuần cuối, <b>không chọn được tuần hay tháng</b> và không tách theo đối tác.",
        f"Số chung gần như chỉ phản ánh 1 đối tác: tháng 12 (từ 29/11 đến nay), {A0['ten']} chiếm {pt(A0['kh'], KH)} SL kế hoạch, nên {len(TH) - 1} đối tác còn lại giao đủ hay thiếu đều không nhìn ra. Có {len(KEM)} đối tác dưới 80%: {', '.join(x['ten'] + ' ' + pt(x['ve'], x['kh']) + ' (' + so(x['ve']) + ' / ' + so(x['kh']) + ')' for x in KEM)}.",
        f"Cách tính của báo cáo tuần có thể <b>vượt 100%</b>, vì hàng về bù cho tuần trước cũng cộng vào tuần này. Ví dụ tuần 50: cách hiện tại ra <b>{pt(CU['ve'], CU['kh'])}</b>, tính đúng theo từng đợt hẹn chỉ <b>{pt(*T50[::-1])}</b>. Số vượt 100% không dùng để đánh giá đối tác được.",
        f"Ngoài ra có <b>{so(CK[0])} dòng</b> ({so(CK[1])} cái) ban hành từ 01/11 còn thiếu hàng mà chưa có ngày dự kiến, nên không báo cáo kế hoạch nào thấy. Tỷ lệ vì thế có thể trông đẹp hơn thực tế.",
        f"Trong số đang chờ ngày, <b>{so(sum(x[5] for x in NV))} / {so(sum(x[2] for x in NV))} dòng</b> có ghi nhận đã hỏi đối tác mà chưa được báo ngày. Các dòng còn lại chưa biết là chưa hỏi hay đã hỏi mà quên ghi.",
    ],
    "khung_chung": "<b>Cách tính đề xuất:</b> Tỷ lệ đáp ứng = <b>SL về trong kỳ ÷ SL kế hoạch đến hạn trong kỳ</b>, không quá 100%.<br>"
                   "• <b>Tỷ lệ tháng = tổng SL về của các tuần ÷ tổng SL kế hoạch của các tuần trong tháng</b>. Không lấy trung bình các tỷ lệ tuần. Quý cộng tương tự.<br>"
                   "• <b>Kế hoạch đến hạn</b>: các đợt có ngày dự kiến nằm trong kỳ. Kỳ đang chạy chỉ tính đến hôm nay, đợt chưa tới ngày thì chưa tính là thiếu.<br>"
                   "• <b>Về</b>: phiếu nhập AMIS đã khớp dòng PO, trừ dần cho đợt hẹn sớm nhất trước. <b>SL về của tuần</b> chốt ở ngày cuối tuần đó: hẹn tuần 49 mà sang tuần 50 mới về thì vẫn là thiếu của tuần 49, và cũng không tính là về đúng hẹn của tháng. <b>Về đến nay</b> cho biết đã bù chưa.<br>"
                   "• <b>Phạm vi</b>: dòng đang hiệu lực của PO đã ban hành. Đối tác lấy theo từng dòng linh kiện, 1 PO có nhiều đối tác thì tách riêng. Tuần tính từ Chủ nhật đến Thứ Bảy như báo cáo hiện có.<br>"
                   "• <b>Tháng gồm các tuần trọn vẹn</b>: tuần thuộc tháng nào là theo <b>ngày cuối tuần (Thứ Bảy)</b>, giống báo cáo Tiến độ tuần. Tháng 12/2026 là 29/11 – 26/12. Quý = 3 tháng tính theo cách này. Khoảng ngày thì theo đúng ngày đã chọn, SL về chốt ở ngày cuối khoảng.<br>"
                   "• <b>Chưa lên KH</b> = SL đặt trừ SL đã lên kế hoạch (theo ngày hoặc theo tuần); phần đã về rồi thì không tính nữa. Số này <b>đứng riêng, không cộng vào mẫu số tỷ lệ</b>, để đối tác không bị trừ điểm cho việc nhân viên chưa làm. Lấy theo hiện tại: nhân viên lên kế hoạch xong thì số giảm.<br>"
                   "• Bộ lọc nằm trên <b>1 dòng thanh trên</b>, chọn nhiều được; bảng lọc và sắp xếp trên tiêu đề cột; phân trang 50 / 100 / 200.",
    "cot_buoc": ["#", "Bước", "Ai", "Ở đâu", "Khi nào", "Kết quả"],
    "buoc": [
        {"so": 1, "ten": "Chọn kỳ cần xem", "mo_ta": "tuần, tháng, quý hoặc khoảng ngày; chọn nhiều kỳ được", "ai": NGAY_AI, "o_dau_ngan": "Thanh trên của báo cáo", "han": "Bất kỳ lúc nào",
         "o_dau": "Tổng quan › Báo cáo đặt LK › <b>Đáp ứng theo đối tác</b>", "khi_nao": "Họp tuần, họp tháng, trước khi làm việc với đối tác", "trang_thai": "Đã chọn kỳ",
         "app_ghi": "Không ghi dữ liệu; kỳ đã chọn nằm trên đường link để gửi người khác",
         "thao_tac": ["Mở <kbd>Đáp ứng theo đối tác</kbd>. App mở sẵn <b>tháng này</b>.", "Chọn kiểu kỳ: <kbd>Tuần</kbd> <kbd>Tháng</kbd> <kbd>Quý</kbd> <kbd>Khoảng ngày</kbd>.",
                      "Bấm ô kỳ, tick 1 hoặc nhiều tuần / tháng, bấm <kbd>Áp dụng</kbd>. Cạnh mỗi tháng có ngày đầu – cuối và số tuần. Khoảng ngày thì chọn từ ngày, đến ngày.", "Nếu cần, tick thêm <kbd>Đối tác</kbd>, <kbd>Kho</kbd>. Bấm <kbd>×</kbd> để bỏ lọc."],
         "ghi_lai": ["Không thêm dữ liệu.", "Tuần hiện kèm năm và ngày đầu – cuối, tuần cùng số của hai năm không bị gộp.", "Từ ngày sau đến ngày: báo lỗi ngay tại ô, không tải."],
         "man_hinh": [{"tieu_de": "Chọn kỳ theo tháng — máy tính (điện thoại là tấm trượt)", "html": POP_THANG, "chu_thich": "Tháng gồm các tuần có Thứ Bảy cuối tuần nằm trong tháng đó."},
                      {"tieu_de": "Chọn kỳ theo tuần — máy tính (điện thoại là tấm trượt)", "html": POP_KY, "chu_thich": "Danh sách tuần có ngày đầu – cuối; tick nhiều tuần cùng lúc."}]},
        {"so": 2, "ten": "Xem tỷ lệ theo đối tác", "mo_ta": "ai giao đủ, ai giao thiếu trong kỳ", "ai": NGAY_AI, "o_dau_ngan": "Thẻ số · biểu đồ · bảng", "han": "Ngay sau khi chọn kỳ",
         "o_dau": "Cùng màn, phần giữa", "khi_nao": "Ngay sau khi chọn kỳ", "trang_thai": "Biết đối tác cần xử lý", "app_ghi": "Không ghi dữ liệu",
         "thao_tac": ["Xem 5 thẻ số: kế hoạch đến hạn, về trong kỳ, tỷ lệ, số đối tác dưới 80%, SL chưa lên KH.", "Xem biểu đồ: mỗi đối tác 1 thanh, có số ở cuối thanh.", "Bấm tiêu đề <kbd>Đáp ứng</kbd> để xếp thấp nhất lên đầu.", "Bấm <kbd>↓ Excel</kbd> để tải đúng các dòng đang lọc."],
         "ghi_lai": ["Cột: Số PO · Dòng LK · KH đến hạn · Về trong kỳ · Đáp ứng · Về đến nay · Còn thiếu · <b>Chưa lên KH</b> (SL và số dòng).", "Đối tác chỉ có hàng chưa lên KH vẫn hiện trong bảng, tỷ lệ ghi “—”.", "Dưới 80% chữ đỏ, từ 80% chữ xanh, giống báo cáo tuần.", "Không có kế hoạch trong kỳ thì hiện “—”, không hiện 0%.", "Dòng Tổng tính lại từ tổng SL, không lấy trung bình các tỷ lệ."],
         "man_hinh": [{"tieu_de": "Màn hình bước 2 — máy tính", "html": mk(LOC, KPI + BD + BANG), "chu_thich": f"Tháng 12/2026 (từ 29/11), tính đến 24/12. {"Số thật" if THAT else "Số và tên đối tác minh hoạ"}."},
                      {"tieu_de": "Màn hình bước 2 — điện thoại", "html": MB, "chu_thich": "Mỗi đối tác 1 thẻ: tên, SL về / kế hoạch, số PO, tỷ lệ."}]},
        {"so": 3, "ten": "So sánh nhiều kỳ", "mo_ta": "đối tác tốt lên hay kém đi", "ai": NGAY_AI, "o_dau_ngan": "Khối So sánh các kỳ", "han": "Khi chọn từ 2 kỳ",
         "o_dau": "Cùng màn, hiện khi chọn từ 2 tuần / tháng", "khi_nao": "Họp tháng, đánh giá đối tác", "trang_thai": "Thấy xu hướng", "app_ghi": "Không ghi dữ liệu",
         "thao_tac": ["Ở bước 1 tick từ 2 kỳ trở lên.", "Xem bảng: mỗi dòng 1 đối tác, mỗi cột 1 kỳ, trong ô có tỷ lệ và SL về / kế hoạch.", "Bấm 1 ô để xem dòng còn thiếu của đúng đối tác và kỳ đó."],
         "ghi_lai": ["Mỗi tuần chốt riêng ở ngày cuối tuần. Số của tháng bằng đúng các tuần của tháng cộng lại, nên chọn 4 tuần hay chọn cả tháng đều ra cùng một tỷ lệ."],
         "man_hinh": [{"tieu_de": "Màn hình bước 3 — máy tính", "html": mk(LOC.replace("<b>Tháng</b>", "Tháng").replace("Tuần ·", "<b>Tuần</b> ·").replace("Tháng 12/2026 · 29/11 – 26/12 ×", "Tuần 48 +3 ×"), '<div class="b"><h5>So sánh các kỳ</h5>' + MT + '</div>'),
                       "chu_thich": "4 tuần 48 – 51 (22/11 – 19/12). “—” là tuần đó đối tác không có kế hoạch."}]},
        {"so": 4, "ten": "Mở dòng còn thiếu để xử lý", "mo_ta": "từ con số ra đúng PO và linh kiện", "ai": "Người đặt hàng · Mua hàng · Quản lý", "o_dau_ngan": "Bấm tên đối tác hoặc 1 ô", "han": "Khi đối tác dưới mức",
         "o_dau": "Tấm trượt mở từ bảng", "khi_nao": "Trước khi gọi / gửi mail cho đối tác", "trang_thai": "Có danh sách để thúc", "app_ghi": "Không ghi; thúc đối tác và đổi ngày vẫn làm ở PO như hiện nay",
         "thao_tac": ["Bấm tên đối tác. Tấm trượt mở, xếp trễ lâu nhất lên đầu.", "Xem cột <b>Lùi</b> để biết đợt đó đã dời ngày mấy lần.", "Bấm mã PO để mở PO, hoặc <kbd>↓ Excel</kbd> để gửi đối tác."],
         "ghi_lai": ["Tổng cột Thiếu = số Còn thiếu của đối tác ngoài bảng.", "Mã PO, mã linh kiện có nút sao chép ⧉."],
         "man_hinh": [{"tieu_de": "Màn hình bước 4 — máy tính", "html": POP_CT, "chu_thich": "Dòng minh hoạ. Điện thoại: tấm trượt từ đáy, mỗi dòng 1 thẻ."}]},
        {"so": 5, "ten": "Xem ai chưa lên kế hoạch", "mo_ta": "người đặt nào còn hàng chưa có ngày về", "ai": "Quản lý · Mua hàng · Người đặt hàng", "o_dau_ngan": "Khối Chưa lên kế hoạch", "han": "Hằng tuần",
         "o_dau": "Cùng màn Đáp ứng theo đối tác, dưới bảng đối tác; hoặc bấm số ở cột <b>Chưa lên KH</b>", "khi_nao": "Họp tuần, trước khi chốt số với đối tác", "trang_thai": "Biết ai cần nhập ngày", "app_ghi": "Không ghi; nhập ngày vẫn làm ở PO hoặc Kế hoạch tuần",
         "thao_tac": ["Kéo xuống khối <kbd>Chưa lên kế hoạch</kbd>.", "Xem cột <b>Chưa làm</b> và <b>Quá 7 ngày</b> để biết ai cần nhắc trước.", "Bấm tên người đặt: ra danh sách dòng, lâu nhất lên đầu.", "Bấm mã PO để mở PO và nhập ngày dự kiến, hoặc <kbd>↓ Excel</kbd>."],
         "ghi_lai": ["Khối này lấy <b>mọi dòng còn treo đến hôm nay</b>, không theo kỳ đang chọn, để dòng cũ không bị sót.", "<b>Đã hỏi, đối tác chưa báo ngày</b>: dòng có ghi nhận “NCC chưa có ngày dự kiến” còn trong hạn hẹn. Không ghi nhận thì tính là <b>Chưa làm</b>.", "Quá 7 ngày: tính từ ngày ban hành PO, hoặc ngày duyệt nếu là dòng thêm sau.", "Chỉ để xem, không sinh thêm lỗi hay vi phạm."],
         "man_hinh": [{"tieu_de": "Màn hình bước 5 — máy tính", "html": mk(LOC, '<div class="b"><h5>Chưa lên kế hoạch · đến hôm nay</h5>' + BANG_NV + '</div>'), "chu_thich": "Tên nhân viên đã thay bằng tên minh hoạ."},
                      {"tieu_de": "Màn hình bước 5 — điện thoại", "html": MB_NV, "chu_thich": "Mỗi người đặt 1 thẻ, số bên phải là SL chưa lên KH."}]},
        {"so": 6, "ten": "Xem tỷ lệ về hàng theo tuần, tháng", "mo_ta": "thêm cột Chưa lên KH vào báo cáo Tiến độ tuần", "ai": NGAY_AI, "o_dau_ngan": "Báo cáo Tiến độ về hàng", "han": "Họp tuần, họp tháng",
         "o_dau": "Tổng quan › Báo cáo đặt LK › <b>Tiến độ về hàng</b> (tên mới của Tiến độ tuần)", "khi_nao": "Họp tuần, họp tháng", "trang_thai": "Thấy cả phần đã hẹn và phần chưa hẹn", "app_ghi": "Không ghi dữ liệu",
         "thao_tac": ["Mở <kbd>Tiến độ về hàng</kbd>.", "Chọn <kbd>Tuần</kbd> hoặc <kbd>Tháng</kbd>, chọn 1 hoặc nhiều kỳ. Mặc định 10 tuần gần nhất như hiện nay.", "Xem cột <b>Chưa lên KH</b> cạnh cột Tỷ lệ.", "Bấm số ở cột đó để ra danh sách dòng của kỳ."],
         "ghi_lai": ["Cột: Kỳ · SL kế hoạch · SL thực về · Tỷ lệ · <b>Chưa lên KH</b> (SL và số dòng).", "Hàng chưa lên KH được xếp vào <b>tuần ban hành PO</b>, vì chưa có ngày về để xếp (câu 5).", "SL kế hoạch, SL thực về và Chưa lên KH của tháng đều = cộng các tuần thuộc tháng; tỷ lệ tháng = tổng về ÷ tổng kế hoạch. Tháng theo ngày cuối tuần như trên.", "Excel có đủ cột mới."],
         "man_hinh": [{"tieu_de": "Màn hình bước 6 — máy tính, theo tuần", "html": mk_ve("<b>Tuần</b> · Tháng", S["tuan_ve"], "Tuần"), "chu_thich": "Tỷ lệ trong hình theo cách B ở câu 1 và câu 4."},
                      {"tieu_de": "Màn hình bước 6 — máy tính, theo tháng", "html": mk_ve("Tuần · <b>Tháng</b>", S["thang_ve"], "Tháng"), "chu_thich": "Tháng 12/2026 tính đến 24/12. Điện thoại: mỗi kỳ 1 thẻ, có dòng “Chưa lên KH”."}]},
    ],
    "muc_them": [{"tieu_de": "Tuần nào thuộc tháng nào", "html": THANG_TUAN}],
    "phan_quyen": {"tieu_de": "Phân quyền", "cot": ["Vai", "Làm gì", "Cài thế nào"],
                   "dong": [["<b>Mọi vai đang xem được Báo cáo đặt LK</b>", "Xem, lọc, tải Excel", "Không cần cài, theo quyền báo cáo hiện có"], ["<b>Sửa ngày dự kiến, thúc đối tác</b>", "Làm ở màn PO", "Không đổi quyền"]]},
    "anh_huong": [
        ("Không thay đổi", "Dữ liệu PO, kế hoạch, phiếu AMIS; quy tắc lỗi và vi phạm; quyền."),
        ("Thay đổi", "Báo cáo Tiến độ tuần đổi tên thành Tiến độ về hàng, thêm chọn Tuần / Tháng và cột Chưa lên KH. Cách tính tỷ lệ của báo cáo này chỉ đổi khi chọn B ở câu 4."),
        ("Hệ thống liên quan", "Dùng cùng cách phân bổ với số đang gửi App Mục tiêu (Karofi / Livotec / Korihome), mở rộng cho mọi đối tác. Không đổi API đó. API chốt SL về ở cuối khoảng ngày, nên hỏi cả tháng có thể ra số cao hơn tỷ lệ tháng của báo cáo này. Độ mới của số phụ thuộc phiếu nhập AMIS đồng bộ hằng ngày."),
        ("Chi phí", "Không phát sinh dịch vụ ngoài, không đổi cơ sở dữ liệu."),
        ("Thời gian", "Chuyên gia AI làm và kiểm thử trong 2 ngày làm việc sau khi duyệt."),
        ("Cách kiểm", "Tính tay 3 đối tác × 2 kỳ, khớp bảng · tổng các đối tác = dòng Tổng · SL kế hoạch, SL về của tháng = tổng các tuần trong tháng, ở cả hai báo cáo · tuần 29/11 – 05/12 nằm ở tháng 12, tuần 27/12 – 02/01 nằm ở tháng 1/2027 · tháng của mỗi tuần khớp ô Kỳ của báo cáo Tiến độ tuần · không ô nào quá 100% · Karofi / Livotec / Korihome khớp số gửi App Mục tiêu khi chọn 1 tuần hoặc 1 khoảng ngày · "
                      "tổng dòng còn thiếu khớp bảng · nhập thêm phiếu về muộn thì “Về trong kỳ” của kỳ cũ không đổi · cột Chưa lên KH: cộng các đối tác = cộng các tuần của tháng = danh sách dòng khi bấm vào · lên kế hoạch cho 1 dòng thì số giảm đúng SL đó, tỷ lệ kỳ cũ không đổi · điện thoại 375px không tràn ngang."),
    ],
    "xin_chot": [
        "<b>Tính SL về thế nào?</b>" + ab("A · Giống báo cáo tuần hiện nay", f"Tuần 50: kế hoạch {so(CU['kh'])}, về {so(CU['ve'])} ⇒ <b>{pt(CU['ve'], CU['kh'])}</b>.", "Hàng bù của tuần trước làm số tuần này vượt 100%.",
                                      "B · Trừ dần theo đợt hẹn", f"Tuần 50: kế hoạch {so(T50[0])}, về đúng đợt {so(T50[1])} ⇒ <b>{pt(T50[1], T50[0])}</b>.", "Không quá 100%, dùng để đánh giá đối tác được.")
        + "Em đề xuất <b>B</b>. Anh / chị chọn A hay B?",
        f"<b>Đối tác xin lùi ngày thì tính theo ngày nào?</b> Từ 01/11 đã ghi nhận ít nhất {S['lui']} lần lùi ngày." + ab(
            "A · Chỉ tính theo ngày mới", "Hẹn 05/12, lùi sang 20/12, về 20/12 ⇒ <b>đạt 100%</b>, không thấy đã lùi.", "Đối tác lùi ngày liên tục vẫn đẹp số.",
            "B · Tính theo ngày mới, kèm số lần lùi", "Cũng đạt 100%, nhưng hiện <b>“đã lùi 1 lần”</b> cạnh dòng và tổng số lần lùi của đối tác.", "Giữ cách tính đơn giản mà vẫn lộ ra việc lùi ngày.")
        + "Em đề xuất <b>B</b>. Anh / chị chọn A hay B?",
        "<b>Mức cảnh báo:</b> A · một mức 80% như báo cáo tuần; B · ba mức: từ 95% xanh, 80 – 95% cam, dưới 80% đỏ. Em đề xuất <b>A</b> để hai báo cáo cùng một chuẩn.",
        "<b>Có sửa luôn báo cáo Tiến độ tuần theo cách tính ở câu 1 không?</b>" + ab(
            "A · Giữ nguyên báo cáo tuần", f"Tuần 50: báo cáo tuần ghi {pt(CU['ve'], CU['kh'])}, báo cáo đối tác ghi {pt(T50[1], T50[0])}.", "Hai báo cáo cùng tuần ra hai số, dễ tranh cãi.",
            "B · Sửa cho cùng cách tính", f"Cả hai cùng ghi {pt(T50[1], T50[0])}.", "Số các tuần cũ trên báo cáo tuần sẽ đổi so với trước.")
        + "Em đề xuất <b>B</b>. Anh / chị chọn A hay B?",
        "<b>Hàng chưa lên kế hoạch thì xếp vào tuần nào?</b> Chưa có ngày về nên phải chọn mốc khác." + ab(
            "A · Theo số còn treo cuối mỗi tuần", "PO ban hành tuần 50, 100 cái, đến tuần 52 vẫn chưa lên KH ⇒ tuần 50, 51, 52 <b>đều ghi 100</b>.", "Không cộng các tuần thành tháng được, 100 cái bị đếm 3 lần.",
            "B · Theo tuần ban hành PO", "Cũng PO đó ⇒ chỉ <b>tuần 50 ghi 100</b>, lên KH xong thì về 0.", "Cộng tuần ra đúng tháng, bấm vào ra đúng PO cần xử lý.")
        + "Em đề xuất <b>B</b>. Anh / chị chọn A hay B?",
    ],
    "da_chot": {"ngay": "24/12/2026", "y": ["Có bộ lọc theo tháng. Tuần thuộc tháng nào tính theo <b>ngày cuối cùng của tuần</b>, thay cách theo ngày đầu tuần ở bản 2 (TDH-063).", "Hàng chưa lên kế hoạch <b>không tính vào tỷ lệ</b>, hiện thành cột riêng; có khối xem theo nhân viên.", "Tỷ lệ tháng = <b>tổng SL về ÷ tổng SL kế hoạch</b> của các tuần trong tháng.", "Báo cáo tỷ lệ về hàng theo tuần, tháng cũng có cột <b>Chưa lên KH</b>."]},
    "ban_cu": ['<a href="dap-ung-doi-tac-v4.html">Bản 4 · 24/12/2026</a>', '<a href="dap-ung-doi-tac-v3.html">Bản 3 · 24/12/2026</a>', '<a href="dap-ung-doi-tac-v2.html">Bản 2 · 24/12/2026</a>', '<a href="dap-ung-doi-tac-v1.html">Bản 1 · 23/12/2026</a>'],
}
