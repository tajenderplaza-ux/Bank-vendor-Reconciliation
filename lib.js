const $=id=>document.getElementById(id);

/* ---------- Parsing ---------- */
const r2=v=>Math.round(v*100)/100,sum=X=>r2(X.reduce((s,x)=>s+x.a,0)),fD=d=>new Date(d).toISOString().slice(0,10);
const sha=async f=>[...new Uint8Array(await crypto.subtle.digest("SHA-256",await f.arrayBuffer()))].map(b=>b.toString(16).padStart(2,"0")).join("");
function csv(t){t=t.replace(/^\uFEFF/,"");const h=t.split("\n")[0],d=[",",";","\t"].sort((a,b)=>h.split(b).length-h.split(a).length)[0],R=[];let r=[],f="",q=false;
 const end=()=>{r.push(f);f="";if(r.some(x=>x.trim()))R.push(r);r=[]};
 for(let i=0;i<t.length;i++){const c=t[i];
  if(q){if(c=='"'){if(t[i+1]=='"'){f+='"';i++}else q=false}else f+=c}
  else if(c=='"')q=true;else if(c==d){r.push(f);f=""}else if(c=="\n"||c=="\r"){if(c=="\r"&&t[i+1]=="\n")i++;end()}else f+=c}
 end();return R}
const num=s=>{s=String(s||"").trim();if(!s)return 0;const n=/^\(.*\)$|^-|-$/.test(s),v=parseFloat(s.replace(/[^0-9.]/g,""));return isNaN(v)?NaN:n?-v:v};
const dt=s=>{s=String(s).trim();let m=s.match(/^(\d{4})[-\/](\d{1,2})[-\/](\d{1,2})/);if(m)return Date.UTC(+m[1],m[2]-1,+m[3]);m=s.match(/^(\d{1,2})[-\/.](\d{1,2})[-\/.](\d{4})/);return m?Date.UTC(+m[3],m[2]-1,+m[1]):NaN};

/* ---------- Readers: PDF, Excel, CSV -> table (array of rows of text) ---------- */
const err=m=>{$("err").textContent=m||""};
document.addEventListener("change",e=>{const i=e.target,z=i.type==="file"&&i.closest(".drop");if(z){z.classList.toggle("has",!!i.files[0]);z.querySelector(".fn").textContent=i.files[0]?i.files[0].name:"Choose or drop a file"}});
const isN=c=>/^[(-]?\$?[\d,]+(\.\d+)?\)?(\s?(cr|dr))?$/i.test(c.t);
async function pdfRows(f,all){
 if(!window.pdfjsLib)throw Error("The PDF reader did not load. Reload the page and try again.");
 pdfjsLib.GlobalWorkerOptions.workerSrc="https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js";
 const pdf=await pdfjsLib.getDocument({data:new Uint8Array(await f.arrayBuffer()),isEvalSupported:false}).promise,L=[];
 for(let p=1;p<=pdf.numPages;p++){
  const it=(await(await pdf.getPage(p)).getTextContent()).items.filter(i=>i.str.trim()).map(i=>({t:i.str.trim(),s:i.transform[4],e:i.transform[4]+i.width,y:i.transform[5]})).sort((a,b)=>b.y-a.y);
  let ln=[];const fl=()=>{if(ln.length)L.push(ln.sort((a,b)=>a.s-b.s));ln=[]};
  for(const i of it){if(ln.length&&Math.abs(ln[0].y-i.y)>3)fl();ln.push(i)}fl()}
 const rows=L.map(ln=>{const c=[];for(const i of ln){const k=c[c.length-1];if(k&&i.s-k.e<6){k.t+=(i.s-k.e>1?" ":"")+i.t;k.e=i.e}else c.push({...i})}return c});
 if(!rows.length)throw Error("No text found in this PDF. It looks like a scanned image, which this tool cannot read.");
 const hi=rows.findIndex(r=>r.length>=3&&r.some(c=>/date/i.test(c.t))&&r.some(c=>/debit|credit|amount|withdraw|deposit|balance/i.test(c.t)));
 if(hi<0)return rows.map(r=>r.map(c=>c.t));
 const H=rows[hi],ht=H.map(c=>c.t.toLowerCase()),o=all?rows.slice(0,hi).map(r=>r.map(c=>c.t)):[];
 o.push(H.map(c=>c.t));const st=o.length,dc=ht.findIndex(t=>/date/.test(t)),pc=ht.findIndex(t=>/desc|narr|particular|detail/.test(t));
 for(const r of rows.slice(hi+1)){
  if(r.map(c=>c.t.toLowerCase()).join()===ht.join())continue;
  const x=H.map(()=>"");
  for(const c of r){let b=0,d=1e9;H.forEach((h,j)=>{const v=isN(c)?Math.abs(c.e-h.e):Math.abs(c.s-h.s);if(v<d){d=v;b=j}});x[b]=x[b]?x[b]+" "+c.t:c.t}
  if(!x[dc]&&o.length>st&&pc>=0&&!r.some(isN)){o[o.length-1][pc]+=" "+x.filter(Boolean).join(" ");continue}
  o.push(x)}
 return o}
async function readTable(f,all){
 if(f.size>25e6)throw Error("That file is larger than 25 MB.");
 const n=f.name.toLowerCase();
 if(n.endsWith(".pdf"))return pdfRows(f,all);
 if(/\.xls[xmb]?$/.test(n)){const wb=XLSX.read(await f.arrayBuffer(),{type:"array"});return XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]],{header:1,raw:false,defval:"",dateNF:"yyyy-mm-dd"}).map(r=>r.map(String))}
 return csv(await f.text())}
