// Mô phỏng tối thiểu Google Apps Script để chạy thử logic ngoài máy.
const fs=require('fs'),vm=require('vm');
function noop(){ const f=function(){return p;}; const p=new Proxy(f,{get:(t,k)=>k==='build'?()=>({}):(k===Symbol.toPrimitive?()=>'' :p),apply:()=>p}); return p; }
const NOOP=noop();
class Sheet{
  constructor(ss,name){this.ss=ss;this.name=name;this.d=[];this.maxR=1000;this.maxC=26;this.calls=0;}
  getName(){return this.name}
  cell(r,c){return (this.d[r]&&this.d[r][c]!==undefined)?this.d[r][c]:''}
  set(r,c,v){if(r<1||c<1)throw new Error('bad idx '+r+','+c); if(r>this.maxR||c>this.maxC)throw new Error(`Range ngoài lưới ${this.name} ${r},${c} max ${this.maxR},${this.maxC}`); (this.d[r]=this.d[r]||[])[c]=v===null||v===undefined?'':v;}
  getLastRow(){let m=0;this.d.forEach((row,r)=>{if(row&&row.some(v=>v!==''&&v!==undefined))m=r});return m}
  getLastColumn(){let m=0;this.d.forEach(row=>{if(row)row.forEach((v,c)=>{if(v!==''&&v!==undefined&&c>m)m=c})});return m}
  getMaxRows(){return this.maxR} getMaxColumns(){return this.maxC}
  insertRowsAfter(a,n){this.maxR+=n} insertColumnsAfter(a,n){this.maxC+=n}
  getRange(r,c,nr=1,nc=1){if(typeof r==='string')throw new Error('A1 không hỗ trợ');if(nr<1||nc<1)throw new Error(`numRows/cols phải >=1 (${nr},${nc}) ở ${this.name}`);return new Range(this,r,c,nr,nc)}
  getDataRange(){return new Range(this,1,1,Math.max(1,this.getLastRow()),Math.max(1,this.getLastColumn()))}
  clear(){this.d=[]} clearConditionalFormatRules(){} setConditionalFormatRules(){} getProtections(){return []} 
  
  setFrozenRows(){} setFrozenColumns(){} setColumnWidth(){}
}
class Range{
  constructor(sh,r,c,nr,nc){Object.assign(this,{sh,r,c,nr,nc}); const p=new Proxy(this,{get:(t,k)=>k in t?t[k]:(typeof k==='string'&&/^(set|clear|merge|protect)/.test(k)?(()=>p):undefined)}); this.p=p; return p;}
  getValues(){this.sh.calls++;const o=[];for(let i=0;i<this.nr;i++){const row=[];for(let j=0;j<this.nc;j++)row.push(this.sh.cell(this.r+i,this.c+j));o.push(row)}return o}
  getValue(){return this.sh.cell(this.r,this.c)}
  setValues(v){this.sh.calls++;if(v.length!==this.nr||v.some(x=>x.length!==this.nc))throw new Error(`setValues sai kích thước ${v.length}x${v[0]&&v[0].length} vs ${this.nr}x${this.nc} ở ${this.sh.name}`);v.forEach((row,i)=>row.forEach((x,j)=>{if(typeof x==='object'&&x!==null)throw new Error('object in cell');this.sh.set(this.r+i,this.c+j,x)}));return this.p}
  setValue(v){this.sh.set(this.r,this.c,v);return this.p}
  clearContent(){for(let i=0;i<this.nr;i++)for(let j=0;j<this.nc;j++)if(this.sh.d[this.r+i])this.sh.d[this.r+i][this.c+j]='';return this.p}
  clear(){return this.clearContent()}
  getSheet(){return this.sh} breakApart(){return this.p} getRow(){return this.r} getColumn(){return this.c} getNumRows(){return this.nr} getNumColumns(){return this.nc}
}
class SS{
  constructor(){this.sheets=[new Sheet(this,'Trang tính1')];}
  getSheetByName(n){return this.sheets.find(s=>s.name===n)||null}
  insertSheet(n){if(this.getSheetByName(n))throw new Error('trùng tên');const s=new Sheet(this,n);this.sheets.push(s);return s}
  deleteSheet(s){this.sheets=this.sheets.filter(x=>x!==s)}
  getSheets(){return this.sheets.slice()} setActiveSheet(s){this.active=s} moveActiveSheet(i){const s=this.active;this.sheets=this.sheets.filter(x=>x!==s);this.sheets.splice(i-1,0,s)}
  toast(m){this.toasts.push(m)}
}
function load(files,answers){
  const ss=new SS(); ss.toasts=[]; const alerts=[];
  const props={};
  const ctx={console,JSON,Math,Date,
    SpreadsheetApp:{getActiveSpreadsheet:()=>ss,getUi:()=>({alert:(t,m)=>{alerts.push(m);return 'YES'},ButtonSet:{YES_NO:1,OK:2},Button:{YES:'YES'},createMenu:()=>NOOP,showModalDialog:(h,t)=>alerts.push('dialog:'+t)}),
      newDataValidation:()=>NOOP,newConditionalFormatRule:()=>NOOP,ProtectionType:{RANGE:1}},
    LockService:{getDocumentLock:()=>({waitLock(){},tryLock(){return true},releaseLock(){}})},
    CacheService:{getScriptCache:()=>({get:()=>null,put(){},removeAll(){}})},
    HtmlService:{createHtmlOutput:(h)=>{ctx.__html=h;return NOOP}},
    ScriptApp:{getService:()=>({getUrl:()=>null})},
    Utilities:{formatDate:()=>'12:00:00'},
  };
  vm.createContext(ctx);
  files.forEach(f=>vm.runInContext(fs.readFileSync(f,'utf8'),ctx,{filename:f}));
  return {ctx,ss,alerts};
}
module.exports={load};
