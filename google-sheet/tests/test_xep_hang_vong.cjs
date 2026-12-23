const assert=require('assert');const {load}=require('./mock.cjs');
const {ctx,ss}=load(['01_BoMayTinh.gs','02_GoogleSheet.gs','03_BangDiem.gs','04_DuLieuMau.gs','05_ChupAnh.gs'].map(f=>'/tmp/gs/src/'+f)); ctx.onOpen(); ctx.napDuLieuMau_();
const xh=ss.getSheetByName('BẢNG XẾP HẠNG');
assert.equal(xh.cell(3,2),'TẤT CẢ'); assert.equal(xh.cell(4,1),'HẠNG');
xh.getRange(3,2).setValue('VÒNG 1 15M'); ctx.veXepHang_();
assert.equal(xh.cell(4,1),'HẠNG VÒNG'); console.log(xh.cell(3,4), xh.cell(5,3), xh.cell(5,1));
xh.getRange(3,2).setValue('KHÔNG CÓ'); ctx.veXepHang_(); assert.equal(xh.cell(3,2),'TẤT CẢ'); assert.equal(xh.cell(4,1),'HẠNG');
console.log('XH OK');
