const {load}=require('./mock.cjs');const assert=require('assert');
const F=[__dirname+'/../Code.gs',__dirname+'/../DuLieuMau.gs'];
const {ctx,ss}=load(F); ctx.napDuLieuMau_();
console.log(ss.getSheets().map(s=>s.name).join('|'));
const nh=ss.getSheetByName('NHẬP ĐIỂM'); const row=(sh,r)=>{const o=[];for(let c=1;c<=sh.getLastColumn();c++)o.push(sh.cell(r,c));return o};
nh.set(2,2,'BIA GIẤY'); nh.set(3,2,2); ctx.onEdit({range:nh.getRange(3,2)});
console.log(nh.cell(2,4),'|',nh.cell(3,4)); console.log(row(nh,5).join('|'));
let r171; for(let r=6;r<=nh.getLastRow();r++){ if(nh.cell(r,4)===171) r171=r; }
console.log('rows',nh.getLastRow()-5,'r171',row(nh,r171).join('|'));
// vòng 2: thứ tự theo điểm vòng 1 tăng dần
const xs=[];for(let r=6;r<=nh.getLastRow();r++)xs.push(nh.cell(r,7)); assert(xs.every((x,i)=>i==0||xs[i-1]<=x),'phải tăng dần'); console.log('đầu:',xs.slice(0,5),'cuối:',xs.slice(-3));
// nhập điểm 50 cho SBD 171 -> vòng 2 đủ -> tự chuyển vòng 3
nh.set(r171,8,50); ctx.onEdit({range:nh.getRange(r171,8)});
const bg=ss.getSheetByName('BIA GIẤY'); let m; for(let r=4;r<=bg.getLastRow();r++) if(bg.cell(r,1)===171) m=r;
console.log('main SBD171 vòng2:',bg.cell(m,14),bg.cell(m,18),'B3 =',nh.cell(3,2), ss.toasts.slice(-1));
assert.equal(bg.cell(m,14),50); assert.equal(nh.cell(3,2),3);
console.log(nh.cell(2,4),'|',nh.cell(3,4)); for(let r=5;r<=8;r++)console.log(row(nh,r).join('|')); console.log('...',row(nh,nh.getLastRow()).join('|'), 'rows', nh.getLastRow()-5);
// dán nhiều ô: 2 dòng điểm chung kết
const a=nh.cell(6,8), b=nh.cell(7,8); nh.set(6,8,11); nh.set(7,8,12); ctx.onEdit({range:nh.getRange(6,8,2,1)});
let ok=0; for(let r=4;r<=bg.getLastRow();r++){ if(bg.cell(r,1)===nh.cell(6,4)&&bg.cell(r,19)===11)ok++; if(bg.cell(r,1)===nh.cell(7,4)&&bg.cell(r,19)===12)ok++; } assert.equal(ok,2); console.log('dán 2 ô OK');
// đồng đội: 3 cột VĐV
nh.set(2,2,'ĐỒNG ĐỘI BIA ĐỔ'); nh.set(3,2,1); ctx.onEdit({range:nh.getRange(2,2)}); console.log(row(nh,5).join('|')); console.log(row(nh,6).join('|'));
nh.set(6,9,44); ctx.onEdit({range:nh.getRange(6,9)}); console.log('sau sửa VĐV2:',row(nh,6).join('|'));
