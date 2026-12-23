const {load}=require('./mock.cjs');const assert=require('assert');
const F=[__dirname+'/../Code.gs',__dirname+'/../DuLieuMau.gs'];
const {ctx,ss,alerts}=load(F); ctx.onOpen(); ctx.napDuLieuMau();
const names=ss.getSheets().map(s=>s.name); console.log(names.join('|')); assert.deepEqual(names,['HƯỚNG DẪN','CÀI ĐẶT','ĐĂNG KÝ','ĐĂNG KÝ TEAM','NHẬP ĐIỂM','CÁ NHÂN','ĐỒNG ĐỘI','BẢNG XẾP HẠNG','NHÀ TÀI TRỢ']);
const row=(sh,r)=>{const o=[];for(let c=1;c<=sh.getLastColumn();c++)o.push(sh.cell(r,c));return o};
console.log('ĐĂNG KÝ hdr:',row(ss.getSheetByName('ĐĂNG KÝ'),3).join('|'));
// so kết quả với thật
const D=require(__dirname+'/vsc2025.json'); let mism=0;
for(const [nm,src] of [['CÁ NHÂN','BIA ĐỔ'],['ĐỒNG ĐỘI','ĐỒNG ĐỘI BIA ĐỔ']]){const e=D.events.find(x=>x.name===src);const sh=ss.getSheetByName(nm);const map={};for(let r=4;r<=sh.getLastRow();r++)map[String(sh.cell(r,1))]=r;
 for(const x of e.rows){const r=map[String(x.id)];assert(r,'thiếu '+x.id);const h=sh.cell(r,7)===''?null:sh.cell(r,7);if(h!==x.exp.hang||(sh.cell(r,8)||null)!==(x.exp.giai||null)){mism++;console.log('lệch',nm,x.id,h,x.exp)}}}
console.log('lệch hạng/giải:',mism); assert.equal(mism,0);
const nh=ss.getSheetByName('NHẬP ĐIỂM'); console.log(nh.cell(1,4));
const ord=(v)=>{nh.set(3,2,v);ctx.onEdit({range:nh.getRange(3,2)});const xs=[];for(let r=6;r<=nh.getLastRow();r++)xs.push([nh.cell(r,4),nh.cell(r,7)]);return xs;};
let x=ord(1); assert(x.every((p,i)=>i==0||x[i-1][0]<p[0]),'v1 theo SBD'); console.log('V1',x.length,nh.cell(3,4));
x=ord(3); assert(x.every((p,i)=>i==0||x[i-1][1]<=p[1]),'v3 tăng'); console.log('V3',x.length,x.slice(0,3),nh.cell(3,4));
// đổi cách xếp vòng 3 sang ĐIỂM CAO BẮN TRƯỚC
const cd=ss.getSheetByName('CÀI ĐẶT'); for(let r=17;r<40;r++) if(cd.cell(r,1)==='CÁ NHÂN'&&cd.cell(r,2)===3){cd.set(r,7,'ĐIỂM CAO BẮN TRƯỚC');}
ctx.onEdit({range:cd.getRange(18,7)});
x=ord(3); assert(x.every((p,i)=>i==0||x[i-1][1]>=p[1]),'v3 giảm'); console.log('V3 cao trước',x.slice(0,3),nh.cell(3,4));
for(let r=17;r<40;r++) if(cd.cell(r,1)==='CÁ NHÂN'&&cd.cell(r,2)===3){cd.set(r,7,'THEO SBD');}
x=ord(3); assert(x.every((p,i)=>i==0||x[i-1][0]<p[0]),'v3 sbd'); console.log('V3 SBD',nh.cell(3,4));
// vòng 1 luôn SBD dù cài khác
for(let r=17;r<40;r++) if(cd.cell(r,1)==='CÁ NHÂN'&&cd.cell(r,2)===1){cd.set(r,7,'ĐIỂM CAO BẮN TRƯỚC');}
x=ord(1); assert(x.every((p,i)=>i==0||x[i-1][0]<p[0]),'v1 luôn SBD');
// đăng ký thêm 1 người không cần cột nội dung
const dk=ss.getSheetByName('ĐĂNG KÝ'); const nr=dk.getLastRow()+1; dk.set(nr,2,'VĐV MỚI');dk.set(nr,3,'TỰ DO');
ctx.bocThamSBD(); ctx.capNhatSheetNoiDung(); console.log(alerts.slice(-1)[0]);
const ci=ss.getSheetByName('CÁ NHÂN'); let f=false; for(let r=4;r<=ci.getLastRow();r++) if(ci.cell(r,2)==='VĐV MỚI') f=true; assert(f);
// file trắng
const m2=load(F); m2.ctx.taoCauTruc(); m2.ctx.capNhatSheetNoiDung(); console.log('trắng:',m2.ss.getSheets().map(s=>s.name).join('|'), m2.alerts.slice(-1)[0]);
console.log('OK');
