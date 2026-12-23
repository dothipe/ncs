const assert=require('assert');const {load}=require('./mock.cjs');
const {ctx,ss}=load(['01_BoMayTinh.gs','02_GoogleSheet.gs','03_BangDiem.gs','04_DuLieuMau.gs'].map(f=>'/tmp/gs/src/'+f)); ctx.onOpen(); ctx.taoCauTruc();
const kq=ctx.docCaiDat_().map(e=>ctx.dungSheetNoiDung_(e));
console.log(kq); assert(!/BỎ QUA/.test(kq.join('\n')));
// thêm VĐV rồi chạy lại
const dk=ss.getSheetByName('ĐĂNG KÝ'); dk.getRange(4,1,2,4).setValues([[1,'An','A',1],[2,'Bình','B',2]]);
const kq2=ctx.docCaiDat_().map(e=>ctx.dungSheetNoiDung_(e)); console.log(kq2);
assert(!/BỎ QUA/.test(kq2.join('\n'))); assert.equal(ss.getSheetByName('CÁ NHÂN').getLastRow()>=5,true);
console.log('EMPTY OK');
