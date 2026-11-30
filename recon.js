let out=null;
const MODE=document.body.dataset.mode,C={bank:{t:"Bank reconciliation",a:"bs",b:"bl",la:"Bank statement",lb:"ERP bank ledger",ca:"Closing balance on the bank statement",cb:"Closing balance in the ERP bank ledger"},vendor:{t:"Vendor reconciliation",a:"vs",b:"vl",la:"Vendor statement",lb:"ERP vendor ledger",ca:"Balance owed on the vendor statement",cb:"Balance owed in the ERP vendor ledger"}}[MODE];
const dz=(k,l)=>`<label class="drop"><input type="file" id="f_${k}" accept=".pdf,.xlsx,.xls,.csv"><b>${l}</b><span class="fn">Choose or drop a file</span><small>PDF, Excel or CSV</small></label>`;
const nf=(k,l)=>`<label>${l}<input id="c_${k}" type="number" step="0.01"></label>`;
$("main").innerHTML=`<a class="back" href="index.html">Back to start</a><h1>${C.t}</h1><ol class="steps">
<li><h2>Upload the two files</h2><div class="two">${dz(C.a,C.la)}${dz(C.b,C.lb)}</div></li>
<li><h2>Enter the closing balances</h2><div class="two">${nf(C.a,C.ca)}${nf(C.b,C.cb)}</div><details><summary>Settings</summary><div class="two"><label>Prepared by<input id="pb" maxlength="80"></label><label>Entity name<input id="en" maxlength="80"></label><label>${MODE=="bank"?"Bank account (name, last 4 digits only)":"Vendor name"}<input id="an" maxlength="80"></label><label>Currency<input id="cur" maxlength="6" placeholder="USD"></label><label>Period end<input id="pe" type="date"></label><label>Date window in days<input id="dw" type="number" value="3" data-keep="1"></label><label>Amount tolerance<input id="tol" type="number" value="0.01" step="0.01" data-keep="1"></label><label>Materiality<input id="mat" type="number" value="1000" data-keep="1"></label></div></details></li>
<li><h2>Reconcile and download the report</h2><div class="btns"><button id="run" class="go">Run reconciliation</button><button id="dl" class="go" hidden>Download Excel audit report</button><button id="clr" class="alt">Clear</button></div><p id="err" role="alert"></p><div id="res"></div></li></ol>`;
const H={date:/date/i,ref:/ref|cheque|check|voucher|doc|invoice|txn|id/i,desc:/desc|narr|particular|detail/i,dr:/debit|dr$|withdraw/i,cr:/credit|cr$|deposit/i,amt:/^amount$|amt/i};
/* Normalised sign: bank = cash in (+); vendor = amount owed (+). kinds: bs bank stmt, bl ERP bank, vs vendor stmt, vl ERP vendor */
function load(R,kind){const hi=R.findIndex(r=>r.some(c=>H.date.test(c))&&r.filter(c=>String(c).trim()).length>=3);if(hi<0)throw Error("No header row found. The file needs columns named Date, Reference, Description, Debit and Credit (or Amount).");R=R.slice(hi);if(R.length<2)throw Error("A file has no data rows.");
 const h=R[0].map(x=>x.trim()),ix={};for(const k in H)ix[k]=h.findIndex(x=>H[k].test(x));
 if(ix.date<0||(ix.dr<0&&ix.cr<0&&ix.amt<0))throw Error("Missing headers. Need Date, Reference, Description, Debit, Credit (or Amount). Found: "+h.join(", "));
 const sg={bs:-1,bl:1,vs:1,vl:-1}[kind],rows=[],bad=[];
 R.slice(1).forEach((r,j)=>{const d=dt(r[ix.date]),dr=ix.dr>=0?num(r[ix.dr]):0,cr=ix.cr>=0?num(r[ix.cr]):0,a=ix.dr<0&&ix.cr<0?num(r[ix.amt]):sg*(dr-cr);
  if(isNaN(d)||isNaN(a))return bad.push(j+2);
  const ref=(r[ix.ref]||"").trim();rows.push({i:j+2,d,ref,desc:(r[ix.desc]||"").trim(),a:r2(a),k:ref.toLowerCase().replace(/[^a-z0-9]/g,"").replace(/^0+/,"")})});
 return{rows,bad}}

/* ---------- Matching engine ---------- */
function match(A,B,tol,win){const P=[],pair=(a,b,t)=>{a.m=b.m=1;P.push([a,b,t])};
 for(const a of A){if(a.m||!a.k)continue;const b=B.find(b=>!b.m&&b.k===a.k&&Math.abs(b.a-a.a)<=tol);if(b)pair(a,b,"1 Reference+Amount")}
 for(const a of A){if(a.m)continue;let best=null;for(const b of B){if(b.m||Math.abs(b.a-a.a)>tol)continue;const g=Math.abs(b.d-a.d)/864e5;if(g<=win&&(!best||g<best.g))best={b,g}}if(best)pair(a,best.b,"2 Amount+Date ("+best.g+"d)")}
 const G=X=>{const m={};X.filter(x=>!x.m&&x.k).forEach(x=>(m[x.k]=m[x.k]||[]).push(x));return m},ga=G(A),gb=G(B),mm=[];
 for(const k in ga)if(gb[k]){const sa=sum(ga[k]),sb=sum(gb[k]);
  if(Math.abs(sa-sb)<=tol){ga[k].concat(gb[k]).forEach(x=>x.m=1);ga[k].forEach(a=>P.push([a,gb[k][0],"3 Grouped by reference ("+ga[k].length+":"+gb[k].length+")"]))}
  else mm.push({ref:ga[k][0].ref,sa,sb,diff:r2(sa-sb)})}
 return{P,ua:A.filter(x=>!x.m),ub:B.filter(x=>!x.m),mm}}
function flags(X,lab,o){const F=[],seen={};X.forEach(x=>{const f=[],k=x.d+"|"+x.a+"|"+x.k;
 if(seen[k])f.push("Possible duplicate of row "+seen[k]);else seen[k]=x.i;
 if(o.mat>0&&Math.abs(x.a)>=o.mat&&x.a%1000===0)f.push("Round-sum at/above materiality");
 const w=new Date(x.d).getUTCDay();if(w==0||w==6)f.push("Weekend posting");
 if(o.pe&&x.d>o.pe)f.push("Dated after period end");
 if(o.pe&&!x.m&&(o.pe-x.d)/864e5>90)f.push("Unmatched >90 days at period end");
 f.forEach(t=>F.push([lab,x.i,fD(x.d),x.ref,x.a,t]))});return F}
const prop=(nm,a)=>nm=="Bank"?(a<0?"Dr Expense/Suspense (classify) · Cr Bank":"Dr Bank · Cr Income/Suspense (classify)"):(a>0?"Dr Expense/Inventory (classify) · Cr Vendor control – only after invoice verified":"Dr Vendor control · Cr Bank – verify payment");

/* ---------- Run + audit report ---------- */
const J={bank:["Bank","bs","bl","Bank statement","ERP bank ledger","In bank, not in books","In books, not in bank"],vendor:["Vendor","vs","vl","Vendor statement","ERP vendor ledger","On vendor statement, not in ERP","In ERP, not on vendor statement"]}[MODE];
async function run(){
 const o={tol:+$("tol").value||.01,win:+$("dw").value||0,mat:+$("mat").value||0,pe:dt($("pe").value)},[nm,a,b,la,lb,sO,lO]=J,fa=$("f_"+a).files[0],fb=$("f_"+b).files[0];
 if(!fa||!fb)return err("Choose both files first.");
 const X=load(await readTable(fa),a),Y=load(await readTable(fb),b),cs=parseFloat($("c_"+a).value),cl=parseFloat($("c_"+b).value),m=match(X.rows,Y.rows,o.tol,o.win),ua=m.ua,ub=m.ub;
 const adjS=r2(cs+sum(ub)),adjL=r2(cl+sum(ua)),diff=r2(adjS-adjL),ok=Math.abs(diff)<=o.tol,F=[...flags(X.rows,la,o),...flags(Y.rows,lb,o)],T={};
 m.P.forEach(p=>{const t=p[2],c=(T[t[0]]=T[t[0]]||{n:t.replace(/ \(.*/,""),c:0,s:0});c.c++;c.s+=p[0].a});
 const P={la,lb,sO,lO,m,ua,ub,F,cs,cl,adjS,adjL,diff,ok,tiers:Object.values(T),fa:{n:fa.name,h:await sha(fa),rows:X.rows.length,bad:X.bad,net:sum(X.rows)},fb:{n:fb.name,h:await sha(fb),rows:Y.rows.length,bad:Y.bad,net:sum(Y.rows)}};
 const id=Date.now().toString(36).toUpperCase(),v=i=>$(i).value.trim()||"Not stated",M={id,type:nm,ts:new Date().toISOString(),user:v("pb"),entity:v("en"),acct:v("an"),cur:v("cur"),pe:$("pe").value||"Not stated"};
 const blob=await buildReport(M,P,o);
 out=()=>{const u=URL.createObjectURL(blob),l=document.createElement("a");l.href=u;l.download=nm+"_Reconciliation_Audit_"+id+".xlsx";l.click();setTimeout(()=>URL.revokeObjectURL(u),9e3)};
 const st=isNaN(diff)?"Proof skipped: enter both closing balances":ok?"Reconciled: difference "+diff.toFixed(2):"UNRECONCILED: difference "+diff.toFixed(2);
 $("res").replaceChildren(...[[m.P.length+" items matched","ok"],[ua.length+" item(s): "+sO.toLowerCase()+" ("+sum(ua).toFixed(2)+")",ua.length?"bad":"ok"],[ub.length+" item(s): "+lO.toLowerCase()+" ("+sum(ub).toFixed(2)+")",ub.length?"bad":"ok"],[st,ok?"ok":"bad"],[F.length+" red flag(s)",F.length?"bad":"ok"]].map(([t,c])=>{const p=document.createElement("p");p.className=c;p.textContent=t;return p}));
 $("dl").hidden=false}
$("run").onclick=()=>{err("");run().catch(e=>err(e.message))};
$("dl").onclick=()=>out&&out();
$("clr").onclick=()=>{document.querySelectorAll("#main input").forEach(i=>{if(!i.dataset.keep)i.value=""});document.querySelectorAll(".drop").forEach(z=>{z.classList.remove("has");z.querySelector(".fn").textContent="Choose or drop a file"});err("");out=null;$("res").replaceChildren();$("dl").hidden=true};
