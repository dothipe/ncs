const assert=require('assert');const {load}=require('./mock.cjs');
const {ctx,ss}=load(['01_BoMayTinh.gs','02_GoogleSheet.gs','03_BangDiem.gs','04_DuLieuMau.gs'].map(f=>'/tmp/gs/src/'+f)); ctx.onOpen(); ctx.napDuLieuMau_();
const all=JSON.parse(ctx.bangDiemDuLieu('CÁ NHÂN',''));
assert.equal(all.chonVong,''); assert(all.dsVong.length>=3); assert(!all.hl);
const r1=JSON.parse(ctx.bangDiemDuLieu('CÁ NHÂN','1'));
console.log(r1.vong, r1.hdr, r1.rows.slice(0,3), r1.rows.length, r1.hl.filter(Boolean).length);
const last=JSON.parse(ctx.bangDiemDuLieu('CÁ NHÂN',String(all.dsVong.length-1)));
console.log(last.hdr, last.rows.slice(0,4));
// điểm giảm dần
for(let i=1;i<r1.rows.length;i++){const a=r1.rows[i-1],b=r1.rows[i]; if(a[0]!==''&&b[0]!=='') assert(a[0]<=b[0]);}

console.log('VONG OK');
