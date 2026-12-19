const assert=require('assert');
const {load}=require('./mock.cjs');const {ctx,ss}=load([__dirname+'/../Code.gs',__dirname+'/../DuLieuMau.gs']); ctx.onOpen(); ctx.napDuLieuMau();
const nh=ss.getSheetByName('NHẬP ĐIỂM'), cn=ss.getSheetByName('CÁ NHÂN');
nh.set(2,2,'CÁ NHÂN'); nh.set(3,2,3); ctx.onEdit({range:nh.getRange(3,2)});
const rows=[6,7,8].map(r=>[r,nh.cell(r,4),nh.cell(r,8)]); console.log('before',rows);
const idRow=id=>{for(let r=4;r<=cn.getLastRow();r++) if(String(cn.cell(r,1))===String(id)) return r;};
// cột điểm vòng 3 ở sheet CÁ NHÂN: 8 + 2*5 + 1 = 19
const cotV3=8+2*5+1;
// gõ dồn 3 VĐV, rồi trigger của ô đầu mới chạy
nh.set(6,8,111); nh.set(7,8,122); nh.set(8,8,133);
ctx.onEdit({range:nh.getRange(6,8)});
console.log('nhap after',[6,7,8].map(r=>nh.cell(r,8)), 'main',rows.map(x=>cn.cell(idRow(x[1]),cotV3)));
assert.deepEqual([6,7,8].map(r=>nh.cell(r,8)),[111,122,133]);
assert.deepEqual(rows.map(x=>cn.cell(idRow(x[1]),cotV3)),[111,122,133]);
ctx.onEdit({range:nh.getRange(7,8)}); ctx.onEdit({range:nh.getRange(8,8)});
// khôi phục
rows.forEach(x=>nh.set(x[0],8,x[2])); ctx.onEdit({range:nh.getRange(6,8,3,1)});
assert.deepEqual(rows.map(x=>cn.cell(idRow(x[1]),cotV3)),rows.map(x=>x[2]));
console.log('RACE OK');
// sửa điểm ở vòng đã đủ điểm: không được nhảy vòng
nh.set(3,2,1); ctx.onEdit({range:nh.getRange(3,2)});
const old=nh.cell(6,8); nh.set(6,8,old+5); ctx.onEdit({range:nh.getRange(6,8)});
assert.equal(nh.cell(3,2),1,'không nhảy vòng'); assert.equal(nh.cell(6,8),old+5);
nh.set(6,8,old); ctx.onEdit({range:nh.getRange(6,8)}); assert.equal(nh.cell(3,2),1);
// vòng chưa đủ: xóa 1 điểm rồi nhập lại -> nhảy vòng
nh.set(6,8,''); ctx.onEdit({range:nh.getRange(6,8)}); assert.equal(nh.cell(3,2),1);
nh.set(6,8,old); ctx.onEdit({range:nh.getRange(6,8)}); assert.equal(nh.cell(3,2),2,'đủ điểm thì nhảy vòng');
console.log('ADVANCE OK');
