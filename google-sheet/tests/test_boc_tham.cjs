const assert=require('assert');const {load}=require('./mock.cjs');
const {ctx,ss}=load([__dirname+'/../Code.gs',__dirname+'/../DuLieuMau.gs']); ctx.onOpen(); ctx.taoCauTruc();
const dk=ss.getSheetByName('ĐĂNG KÝ');
const hdr=[]; for(let c=1;c<=dk.getLastColumn();c++) hdr.push(dk.cell(3,c)); console.log(hdr);
const names=[['An','A'],['Bình','A'],['Cường','B'],['Dũng','B'],['Em','C'],['Phúc','C'],['Giang','A']];
names.forEach((n,i)=>{dk.set(4+i,1,i+1);dk.set(4+i,2,n[0]);dk.set(4+i,3,n[1]);});
dk.set(6,4,3); // Cường tự bốc số 3
ctx.bocThamSBD();
const rows=[];for(let r=4;r<=10;r++)rows.push([dk.cell(r,1),dk.cell(r,2),dk.cell(r,3),dk.cell(r,4)]);
console.log(rows);
assert.deepEqual(rows.map(x=>x[3]),[1,2,3,4,5,6,7]); assert.deepEqual(rows.map(x=>x[0]),[1,2,3,4,5,6,7]);
assert.equal(rows[2][1],'Cường'); assert.equal(new Set(rows.map(x=>x[1])).size,7);
console.log('BOC OK');
