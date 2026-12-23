const assert=require('assert');const {load}=require('./mock.cjs');
const {ctx,ss}=load(['01_BoMayTinh.gs','02_GoogleSheet.gs','03_BangDiem.gs','04_DuLieuMau.gs'].map(f=>'/tmp/gs/src/'+f)); ctx.onOpen(); ctx.taoCauTruc();
const tt=ss.getSheetByName('NHÀ TÀI TRỢ'); assert(tt); assert.equal(tt.cell(3,2),'TÊN NHÀ TÀI TRỢ / NGƯỜI ỦNG HỘ');
tt.getRange(4,1,1,4).setValues([[1,'A',1000000,'']]); ctx.onOpen(); assert.equal(tt.cell(4,2),'A');
const kq=ctx.docCaiDat_().map(e=>ctx.dungSheetNoiDung_(e)); assert(!/BỎ QUA/.test(kq.join()));
console.log('TT OK');
