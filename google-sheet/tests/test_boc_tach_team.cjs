const fs=require('fs');const vm=require('vm');const ctx={};vm.createContext(ctx);
vm.runInContext(fs.readFileSync(__dirname+'/../Code.gs','utf8').split('/** Dữ liệu thật giải VSC 2025')[0],ctx);
const sizes=[31,10,6,3,2,2,3,3,7,3,4,1,1,1,1];
function run(fixed){
  const cho=[];sizes.forEach((n,t)=>{for(let i=0;i<n;i++)cho.push({team:t===11?'TỰ DO':'T'+t});});
  let teamTheoSo={},soTrong=[];
  if(fixed){ // 10 người đã tự chọn số
    for(let k=0;k<10;k++){const p=cho.splice(Math.floor(Math.random()*cho.length),1)[0];teamTheoSo[5+k*7]=p.team;}
  }
  const tong=cho.length+Object.keys(teamTheoSo).length;
  for(let n=1;n<=tong;n++) if(!(n in teamTheoSo)) soTrong.push(n);
  const t0=Date.now();
  const so=ctx.chiaSoTachTeam_(cho,soTrong,teamTheoSo);
  const ms=Date.now()-t0;
  const a=[];Object.keys(teamTheoSo).forEach(k=>a[k]=teamTheoSo[k]);cho.forEach((x,i)=>{if(a[so[i]])throw 'dup';a[so[i]]=x.team;});
  let adj=0,d2=0,minHP=99,last=-1;
  for(let n=1;n<=tong;n++){if(!a[n])throw 'gap '+n; if(a[n]!=='TỰ DO'&&a[n]===a[n+1])adj++; if(a[n]!=='TỰ DO'&&a[n]===a[n+2])d2++;}
  return {adj,d2,ms};
}
for(const fixed of [false,true]){let s={adj:0,max:0,d2:0,ms:0},R=300;
for(let i=0;i<R;i++){const r=run(fixed);s.adj+=r.adj;s.max=Math.max(s.max,r.adj);s.d2+=r.d2;s.ms=Math.max(s.ms,r.ms);}
console.log(fixed?'có 10 số sẵn':'chưa ai có số','| TB cặp liền kề',s.adj/R,'| tệ nhất',s.max,'| TB cặp cách 2',(s.d2/R).toFixed(1),'| ms tối đa',s.ms);}
// ngẫu nhiên: 2 lần khác nhau
const c=sizes.flatMap((n,t)=>Array(n).fill({team:'T'+t}));const st=[...Array(78)].map((_,i)=>i+1);
console.log('khác nhau giữa 2 lần:',ctx.chiaSoTachTeam_(c,st,{}).join()!==ctx.chiaSoTachTeam_(c,st,{}).join());
