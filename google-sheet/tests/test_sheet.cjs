const {load}=require('./mock.cjs');const assert=require('assert');
const F=[__dirname+'/../Code.gs',__dirname+'/../DuLieuMau.gs'];
const {ctx,ss,alerts}=load(F);
ctx.onOpen();
// 1. Nạp dữ liệu mẫu
ctx.napDuLieuMau();
console.log('sheets:',ss.getSheets().map(s=>s.name).join(' | '));
console.log('alerts:',alerts.slice(-1));
const bg=ss.getSheetByName('BIA GIẤY');
const row=(sh,r)=>{const o=[];for(let c=1;c<=sh.getLastColumn();c++)o.push(sh.cell(r,c));return o};
console.log(row(bg,2).join('|'));console.log(row(bg,3).join('|'));console.log(row(bg,1).join('|'));
// Kiểm tra kết quả ghi trên sheet khớp hạng thật
const D=require('./vsc2025.json');
let mism=0;
for(const e of D.events){const sh=ss.getSheetByName(e.name);const map={};for(let r=4;r<=sh.getLastRow();r++)map[String(sh.cell(r,1))]=r;
 for(const x of e.rows){const r=map[String(x.id)];assert(r,'thiếu '+x.id);const hang=sh.cell(r,7);const exp=x.exp.hang;
  if(exp<160 && (hang===''?null:hang)!==exp){mism++;if(mism<5)console.log('lệch',e.name,x.id,hang,exp)}
  if((sh.cell(r,8)||null)!==(x.exp.giai||null)){mism++;console.log('giải lệch',e.name,x.id,sh.cell(r,8),x.exp.giai)}}}
console.log('lệch hạng/giải trên sheet:',mism);
// 2. Sửa điểm (mô phỏng trọng tài gõ) -> onEdit
const bd=ss.getSheetByName('BIA ĐỔ');
let r9; for(let r=4;r<=bd.getLastRow();r++) if(bd.cell(r,1)===9) r9=r;
const c=ctx.cotVong_(ctx.docCaiDat_()[1],2)+1; // vòng 3 VÒNG II 15M, cột SOLO = c+1
console.log('SBD 9 vòng II:',row(bd,r9).slice(c-1,c+4));
bd.set(r9,c+1,''); // xóa solo -> cả nhóm CẦN SOLO
ctx.onEdit({range:bd.getRange(r9,c+1)});
console.log('sau khi xóa solo SBD9:',row(bd,r9).slice(c-1,c+4), bd.cell(1,c));
bd.set(r9,c+1,5); ctx.onEdit({range:bd.getRange(r9,c+1)});
console.log('solo=5:',row(bd,r9).slice(c-1,c+4), bd.cell(1,c));
// 3. In danh sách vòng 3
const sin=ss.getSheetByName('IN DANH SÁCH'); sin.set(2,2,'BIA ĐỔ'); sin.set(3,2,3); ctx.onEdit({range:sin.getRange(3,2)});
console.log('IN:',sin.cell(3,4)); for(let r=5;r<=8;r++)console.log(row(sin,r).join('|')); console.log('... dòng cuối',sin.getLastRow());
// 4. Xếp hạng
const xh=ss.getSheetByName('BẢNG XẾP HẠNG'); xh.set(2,2,'ĐỒNG ĐỘI BIA GIẤY'); ctx.onEdit({range:xh.getRange(2,2)});
for(let r=4;r<=9;r++)console.log(row(xh,r).join('|'));
// 5. Bảng điểm web
const s=JSON.parse(ctx.bangDiemDuLieu('BIA GIẤY')); console.log('web:',s.vong,s.rows.slice(0,3));
ctx.doGet(); assert(ctx.__html.includes('google.script.run'));
// 6. Đăng ký thêm người + bốc thăm + cập nhật sheet, điểm cũ giữ nguyên
const dk=ss.getSheetByName('ĐĂNG KÝ'); const nr=dk.getLastRow()+1;
dk.set(nr,2,'VĐV MỚI A');dk.set(nr,3,'TEAM SƠN TÂY');dk.set(nr,4,'');dk.set(nr,5,'x');
dk.set(nr+1,2,'VĐV MỚI B');dk.set(nr+1,3,'TEAM SƠN TÂY');dk.set(nr+1,5,'x');dk.set(nr+1,6,'x');
const before=JSON.stringify(row(bg,10));
ctx.bocThamSBD(); console.log('SBD mới:',dk.cell(nr,4),dk.cell(nr+1,4), ss.toasts.slice(-1));
ctx.capNhatSheetNoiDung(); console.log(alerts.slice(-1));
let found=false; for(let r=4;r<=bg.getLastRow();r++) if(bg.cell(r,2)==='VĐV MỚI A'){found=true;console.log('dòng mới:',row(bg,r).slice(0,12))}
assert(found);
let same=false; for(let r=4;r<=bg.getLastRow();r++) if(JSON.stringify(row(bg,r))===before) same=true;
assert(same,'điểm cũ phải giữ nguyên');
// 7. Đổi cấu hình vòng: thêm 1 vòng BIA GIẤY -> sheet báo cần cập nhật, chạy menu 5 giữ điểm
const cd=ss.getSheetByName('CÀI ĐẶT'); let rr=17; while(cd.cell(rr,1)!=='')rr++;
cd.set(rr,1,'BIA GIẤY');cd.set(rr,2,4);cd.set(rr,3,'SIÊU CHUNG KẾT');cd.set(rr,4,'');cd.set(rr,5,'');cd.set(rr,6,'SOLO');
cd.set(rr-0,1,'BIA GIẤY');
// vòng 3 nay không còn là cuối -> cần N: đặt 10
for(let r=17;r<rr;r++) if(cd.cell(r,1)==='BIA GIẤY'&&cd.cell(r,2)===3) cd.set(r,5,10);
ctx.onEdit({range:bg.getRange(5,9)}); console.log('toast:',ss.toasts.slice(-1));
ctx.capNhatSheetNoiDung(); console.log(row(bg,2).filter(x=>x).join('|')); console.log(bg.cell(1, ctx.cotVong_(ctx.docCaiDat_()[0],2)+1));
let same2=false; const b2=JSON.parse(before).slice(0,8+15); for(let r=4;r<=bg.getLastRow();r++) if(JSON.stringify(row(bg,r).slice(8,8+12))===JSON.stringify(b2.slice(8,20))) same2=true;
assert(same2,'điểm cũ phải giữ sau khi thêm vòng');
// 8. Tạo cấu trúc mới từ đầu
const m2=load(F); m2.ctx.taoCauTruc(); m2.ctx.capNhatSheetNoiDung(); console.log('file trắng:',m2.ss.getSheets().map(s=>s.name).join(' | '), m2.alerts.slice(-1));
console.log('OK, số lần đọc/ghi BIA ĐỔ:',bd.calls);
