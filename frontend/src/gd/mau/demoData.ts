// @ts-nocheck
/* TU SINH tu demo-full-eo-mua-hang.html (_doi_chieu/cong_cu/tao_du_lieu_mau.py) - KHONG SUA TAY.
   Du lieu GIA cua demo (hat giong co dinh) - chi dung cho che do du lieu mau (?mau=1) de so anh voi demo. */
let SEED=7;const R=()=>(SEED=(SEED*16807)%2147483647)/2147483647;
const pick=a=>a[Math.floor(R()*a.length)], rint=(a,b)=>a+Math.floor(R()*(b-a+1));
const $=s=>document.querySelector(s);
const vn=s=>String(s??'').normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/đ/g,'d').replace(/Đ/g,'D').toLowerCase();
const sl=n=>Number(n||0).toLocaleString('vi-VN'), money=n=>sl(n)+' đ', pct=(a,b)=>b?Math.round(a/b*100):0;
const TODAY=new Date(2026,11,1);
const iso=d=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
const fmt=s=>{if(!s)return '—';const[y,m,d]=s.split('-');return `${d}/${m}/${y}`};
const fmtN=s=>{if(!s)return '—';const[y,m,d]=s.split('-');return `${d}/${m}`};
const addD=n=>{const d=new Date(TODAY);d.setDate(d.getDate()+n);return iso(d)};
const NGUOI=['Nguyễn Lan','Trần Minh','Phạm Hùng','Lê Thu','Vũ Nam','Đỗ Hà','Bùi Quang'];
const NCC=['Sao Việt','Minh Phát','Hoàng Gia','Đông Á Parts','Tân Tiến','Phúc Long','Kim Ngân'];
const LK=[['MN','Mâm nhiệt bếp từ'],['BCS','Bo mạch công suất'],['QTN','Quạt tản nhiệt'],['CBN','Cảm biến nhiệt'],['MK','Mặt kính bếp'],['MHM','Motor hút mùi'],['BX','Bơm xả máy rửa bát'],['GC','Gioăng cửa lò nướng'],['BHT','Bo hiển thị'],['DN','Dây nguồn'],['VD','Van điện từ'],['RL','Rơ-le nhiệt']];
const SP=['Bếp từ','Máy hút mùi','Máy rửa bát','Lò nướng'];
const KHO=['Kho HN 6804','Kho HCM 6803'];
const PB=['Phòng kế hoạch cung ứng','Kho vận Miền Bắc','Kho vận Miền Nam','Phòng Tác nghiệp KD'];
const LH=['Linh kiện sửa chữa','Linh kiện bảo hành','Vật tư văn phòng'];
const GD=[['G1','Lập EO'],['G2','Thẩm định'],['G3','Duyệt mua'],['G4','Gửi đơn NCC'],['G5','Chờ ngày DK'],['G6','Chờ hàng'],['G7','Nhập kho'],['G8','Giao bù']].map(([k,l])=>({k,l}));
const GDL=k=>(GD.find(g=>g.k===k)||{l:k==='XONG'?'Đủ hàng':k}).l;
const MALOI=[['ER.MH-001','Chưa có ngày DK (8h)','NOI_BO','G5'],['ER.MH-002','Chưa có ngày DK (16h)','NOI_BO','G5'],['ER.MH-003','Không thúc NCC','NOI_BO','G4'],['ER.MH-004','Quá ngày DK','NOI_BO','G6'],['ER.MH-005','Chậm duyệt','NOI_BO','G3'],['ER.MH-101','NCC không phản hồi','NCC','G4'],['ER.MH-102','NCC báo trễ','NCC','G6'],['ER.MH-103','NCC hết hàng','NCC','G6'],['ER.MH-104','Đặt sai','NOI_BO','G1'],['ER.MH-105','Chậm duyệt (ghi tay)','NOI_BO','G2'],['ER.MH-199','Lỗi khác','NOI_BO','G6']];
const ML=Object.fromEntries(MALOI.map(m=>[m[0],{ten:m[1],ben:m[2],gd:m[3]}]));
const TTL={CHO:['Chờ giải trình','b-warn'],QUA_HAN:['Sắp hết hạn GT','b-err'],VI_PHAM:['Tính vi phạm','b-vio'],DA_GT:['Đã giải trình','b-ok'],TU:['Tự khắc phục','b-info']};
const ME='Nguyễn Lan';

const PO=[],DONG=[],LOI=[];
const GDW=['G1','G2','G3','G3','G4','G5','G5','G5','G6','G6','G6','G6','G6','G7','G8','G8','XONG','XONG'];
for(let i=0;i<46;i++){
  const gd=pick(GDW), ngBh=addD(-rint(3,40)), ncc=pick(NCC), nguoi=i%4===0?ME:pick(NGUOI);
  const p={id:i+1,po:gd<'G4'&&gd!=='XONG'?'':`3TDO-2611-${String(101+i).padStart(4,'0')}`,eo:`EO-26-${String(1101+i)}`,
    td:`${pick(LK)[1]} ${pick(SP).toLowerCase()} – đợt ${rint(1,4)}/${pick(['11','12'])}`,ncc,nguoi,kho:pick(KHO),pb:pick(PB),lh:pick(LH),gd,
    ngBh:gd<'G4'&&gd!=='XONG'?'':ngBh,tao:addD(-rint(5,50)),duyet:pick(NGUOI.filter(x=>x!==nguoi)),ceo:null,dong:0,dat:0,ve:0,tien:0,loiCho:0,loiNcc:0,loiNb:0,ngayDK:'',choToi:gd==='G3'&&R()<.6};
  PO.push(p);
  const nd=rint(1,5);
  for(let j=0;j<nd;j++){
    const lk=pick(LK), dat=rint(2,40)*5, gdd=gd==='XONG'?'XONG':(gd==='G6'&&R()<.25?'G8':gd);
    const ve=gdd==='XONG'?dat:gdd==='G8'?Math.round(dat*R()*.8):gdd==='G7'?Math.round(dat*.5):0;
    const dk=['G1','G2','G3','G4'].includes(gdd)?'':addD(rint(-12,20));
    const d={id:DONG.length+1,poId:p.id,po:p.po||p.eo,ma:`LK-${lk[0]}-${rint(100,999)}`,ten:lk[1],sp:pick(SP),ncc,kho:p.kho,nguoi,dat,ve,gd:gdd,dk,han:addD(rint(-3,6)),gia:rint(8,250)*1000,loi:[],dkLan:rint(0,4)};
    DONG.push(d);p.dong++;p.dat+=dat;p.ve+=ve;p.tien+=dat*d.gia;if(dk&&(!p.ngayDK||dk<p.ngayDK))p.ngayDK=dk;
    if(gdd!=='XONG'&&R()<.42){
      const ma=pick(MALOI.filter(m=>m[3]<=(gdd==='G8'?'G6':gdd)||R()<.15))||MALOI[0];
      const tt=pick(['CHO','CHO','CHO','QUA_HAN','VI_PHAM','DA_GT','DA_GT','TU']);
      const l={id:LOI.length+1,poId:p.id,po:p.po||p.eo,dongId:d.id,lk:d.ma,lkTen:d.ten,ma:ma[0],ten:ma[1],ben:ma[2],gd:ma[3],ai:ma[2]==='NCC'?ncc:(ma[0]==='ER.MH-005'?p.duyet:nguoi),
        tt,luc:addD(-rint(0,9)),han:addD(tt==='QUA_HAN'?rint(0,1):rint(1,4)),nd:tt==='DA_GT'?pick(['NCC dời lịch do thiếu phôi','Đã gọi, NCC hẹn giao tuần sau','Chờ báo giá lại']):''};
      LOI.push(l);d.loi.push(l);
      if(['CHO','QUA_HAN'].includes(tt))p.loiCho++; if(ma[2]==='NCC')p.loiNcc++;else p.loiNb++;
    }
  }
  if(p.gd!=='XONG'&&R()<.16)p.ceo=pick(['ER.MH-201','ER.MH-202','ER.MH-203']);
}
const CEO_T={'ER.MH-201':'Lùi ngày DK ≥ 3 lần','ER.MH-202':'Ngày DK ≥ 30 ngày','ER.MH-203':'≥ 3 lỗi'};
const poTon=PO.filter(p=>p.gd!=='XONG'), lkTon=DONG.filter(d=>d.gd!=='XONG'&&d.ve<d.dat);
const loiTinh=LOI;
const cnt=f=>LOI.filter(f).length;
const poSet=f=>new Set(LOI.filter(f).map(l=>l.poId));
DONG.forEach((d,i)=>{if(i%11===5&&d.gd!=='XONG'&&PO[d.poId-1].po)d.sauBH=true});
/* ---------- PHIẾU YÊU CẦU THAY ĐỔI ĐƠN (thiết kế 7.3) ---------- */
const YC_LOAI={HUY_PO:['Hủy PO','b-err'],HUY_DONG:['Hủy dòng LK','b-warn'],DOI_MA:['Đổi mã tương đương','b-info'],DOI_SL:['Giảm SL','b-vio']};
const YC_TT={CHO_DUYET:['Chờ duyệt','b-warn'],DA_DUYET:['Đã duyệt · đã áp dụng','b-ok'],TU_CHOI:['Từ chối','b-err'],DA_RUT:['Người gửi đã rút','']};
const YC_LY={DOI_MA:['Đối tác đổi mã','Mã cũ hết hàng','Mã cũ ngừng sản xuất'],HUY_DONG:['Mã cũ hết hàng','Khách hủy ca','Đặt sai / trùng'],HUY_PO:['Khách hủy ca','NCC không cung cấp được','Đặt sai / trùng'],DOI_SL:['Đặt dư','Khách giảm SL']};
const YC_ND={'Đối tác đổi mã':'NCC thông báo mã cũ đổi sang mã mới cùng thông số kỹ thuật, giá không đổi (mail NCC đính kèm).','Mã cũ hết hàng':'NCC báo mã cũ hết hàng dài ngày, đề nghị chuyển sang mã tương đương đang có sẵn.','Mã cũ ngừng sản xuất':'Hãng ngừng sản xuất mã cũ từ tháng 12, NCC giao mã thay thế.','Khách hủy ca':'Khách hủy lịch sửa chữa, không dùng tới linh kiện này nữa.','Đặt sai / trùng':'Dòng bị đặt trùng với PO khác cùng kho, hủy để tránh dư hàng.','NCC không cung cấp được':'NCC xác nhận không cung cấp được cả đơn, chuyển đặt nơi khác.','Đặt dư':'Kho kiểm còn tồn, chỉ cần đặt một nửa số lượng.','Khách giảm SL':'Khách giảm số máy cần sửa, giảm SL tương ứng.'};
const YC=[];
{const poBH=PO.filter(p=>p.po&&p.gd!=='XONG');
for(let i=0;i<16;i++){const p=poBH[(i*7)%poBH.length];const ds=DONG.filter(d=>d.poId===p.id);const loai=i===3||i===11?'HUY_PO':i<3?['DOI_MA','HUY_DONG','DOI_MA'][i]:pick(['DOI_MA','DOI_MA','HUY_DONG','HUY_DONG','DOI_SL']);
  const tt=i<6?'CHO_DUYET':pick(['DA_DUYET','DA_DUYET','TU_CHOI','DA_RUT']);const dong=loai==='HUY_PO'?ds:ds.slice(0,loai==='HUY_DONG'?Math.min(2,ds.length):1);const d0=dong[0];
  const nguoi=i===0||i===6?ME:p.nguoi;let duyet=i<4?ME:p.duyet;if(duyet===nguoi)duyet='Admin (thay người duyệt mua)';
  const y={id:i+1,ma:'YC-2612-'+String(i+1).padStart(3,'0'),loai,poId:p.id,po:p.po,dongIds:dong.map(d=>d.id),lkTxt:loai==='HUY_PO'?`Cả PO · ${ds.length} dòng`:dong.map(d=>d.ma).join(', '),
    lyMa:pick(YC_LY[loai]),
    maMoi:loai==='DOI_MA'?d0.ma.replace(/\d+$/,m=>String(+m+111)):'',tenMoi:loai==='DOI_MA'?d0.ten+' (bản thay thế)':'',slMoi:loai==='DOI_SL'?Math.max(1,Math.round(d0.dat/2)):null,
    anh:[2,1,0,3][i%4],nguoi,tao:addD(-rint(0,6)),duyet,tt,duyetLuc:tt==='CHO_DUYET'?'':addD(-rint(0,2)),yKien:tt==='TU_CHOI'?'Mã thay thế chưa có xác nhận kỹ thuật, đề nghị bổ sung':'',gio:tt==='CHO_DUYET'?[-3,5,2,7,1,6][i]:null,daVe:dong.reduce((s,d)=>s+d.ve,0)};
  y.lyDo=YC_ND[y.lyMa]||'';
  YC.push(y);if(tt==='CHO_DUYET')dong.forEach(d=>d.yc=y)}}
const ycChoToi=YC.filter(y=>y.tt==='CHO_DUYET'&&y.duyet===ME);
const ycTag=r=>r.yc?` <span class="badge b-warn" title="${r.yc.ma} chờ người duyệt mua — dòng tạm dừng tính lỗi">⏳ Chờ ${r.yc.loai==='DOI_MA'?'đổi mã':r.yc.loai==='DOI_SL'?'giảm SL':'hủy'}</span>`:'';
/* ---------- SỔ GIẢI TRÌNH (thiết kế 7.4) — 1 lần giải trình có thể đóng nhiều lỗi / nhiều PO ---------- */
const GTS=[];
LOI.filter(l=>l.tt==='DA_GT').forEach(l=>{let g=GTS.find(x=>x.ai===l.ai&&x.n<3&&R()<.55);
  if(!g){g={id:GTS.length+1,code:'GT-'+(2601+GTS.length),ai:l.ai,luc:addD(-rint(0,8)),nn:pick(['NCC chậm phản hồi','NCC báo thiếu hàng','Nội bộ chậm thao tác','Chờ báo giá lại']),
    nd:`${l.nd}. Đã liên hệ trực tiếp NCC qua điện thoại / Zalo, NCC xác nhận lịch giao mới trong 2 ngày làm việc. Đã cập nhật ngày dự kiến trên hệ thống và hẹn hỏi lại.`,anh:rint(0,3),loi:[],n:0,som:rint(-4,14)};GTS.push(g)}
  g.loi.push(l);g.n++;l.gt=g.id});
GTS.forEach(g=>{g.pv=new Set(g.loi.map(l=>l.poId)).size>1?'Nhóm nhiều PO':g.loi.length>1?'Cả PO':'1 dòng';g.po=[...new Set(g.loi.map(l=>l.po))];g.mas=[...new Set(g.loi.map(l=>l.ma))]});
const VIEC=[
  {k:'gt',l:'Giải trình lỗi',c:LOI.filter(l=>l.ai===ME&&['CHO','QUA_HAN'].includes(l.tt)).length+4,loi:3,go:'viec',sub:[['Quá hạn GT',2],['Chờ giải trình',5]]},
  {k:'dk',l:'Nhập ngày dự kiến',c:6,loi:0,go:'viec',sub:[['Hạn hôm nay',2],['Còn 8h làm việc',4]]},
  {k:'push',l:'Push NCC hôm nay',c:5,loi:0,go:'viec',sub:[['Thứ 2 / thứ 4',5]]},
  {k:'qdk',l:'Quá ngày DK — ngày mới',c:4,loi:4,go:'viec',sub:[['Đã thành lỗi 004',4]]},
  {k:'yc',l:'Duyệt yêu cầu hủy / đổi mã',c:ycChoToi.length,loi:ycChoToi.filter(y=>y.gio<0).length,go:'yc',sub:[['Hủy dòng / PO',ycChoToi.filter(y=>y.loai!=='DOI_MA').length],['Đổi mã tương đương',ycChoToi.filter(y=>y.loai==='DOI_MA').length]]},
  {k:'duyet',l:'PO chờ tôi duyệt',c:PO.filter(p=>p.choToi).length,loi:1,go:'po-cho',sub:[['Duyệt mua',PO.filter(p=>p.choToi).length]]},
];
const VIEC_TONG=VIEC.reduce((s,v)=>s+v.c,0);
const VIEC_ROWS=[];
['gt','dk','push','qdk'].forEach(k=>{const v=VIEC.find(x=>x.k===k);for(let i=0;i<v.c;i++){const d=pick(DONG.filter(x=>x.gd!=='XONG')),p=PO[d.poId-1];
  VIEC_ROWS.push({id:VIEC_ROWS.length+1,loai:v.l,lk:k,po:p.po||p.eo,poId:p.id,ma:d.ma,ten:d.ten,ncc:d.ncc,han:addD(k==='gt'&&i<2?-1:rint(0,3)),gio:k==='gt'&&i<2?-rint(2,9):rint(1,16),dongId:d.id,ml:k==='gt'?pick(MALOI)[0]:k==='qdk'?'ER.MH-004':''})}});


export { PO, DONG, LOI, YC, GTS, VIEC, VIEC_TONG, ME, NGUOI, NCC, KHO, LK, GD, GDL, MALOI, ML, TTL, CEO_T, YC_LOAI, YC_TT,
  VIEC_ROWS, poTon, lkTon, cnt, poSet, ycChoToi, TODAY, iso, fmt, fmtN, addD, sl, money, pct, vn, R, rint, pick };
