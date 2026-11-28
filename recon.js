let out=null;
const MODE=document.body.dataset.mode,C={bank:{t:"Bank reconciliation",a:"bs",b:"bl",la:"Bank statement",lb:"ERP bank ledger",ca:"Closing balance on the bank statement",cb:"Closing balance in the ERP bank ledger"},vendor:{t:"Vendor reconciliation",a:"vs",b:"vl",la:"Vendor statement",lb:"ERP vendor ledger",ca:"Balance owed on the vendor statement",cb:"Balance owed in the ERP vendor ledger"}}[MODE];
const dz=(k,l)=>`<label class="drop"><input type="file" id="f_${k}" accept=".pdf,.xlsx,.xls,.csv"><b>${l}</b><span class="fn">Choose or drop a file</span><small>PDF, Excel or CSV</small></label>`;
const nf=(k,l)=>`<label>${l}<input id="c_${k}" type="number" step="0.01"></label>`;
$("main").innerHTML=`<a class="back" href="index.html">Back to start</a><h1>${C.t}</h1><ol class="steps">
<li><h2>Upload the two files</h2><div class="two">${dz(C.a,C.la)}${dz(C.b,C.lb)}</div></li>
<li><h2>Enter the closing balances</h2><div class="two">${nf(C.a,C.ca)}${nf(C.b,C.cb)}</div><details><summary>Settings</summary><div class="two"><label>Prepared by<input id="pb" maxlength="80"></label><label>Period end<input id="pe" type="date"></label><label>Date window in days<input id="dw" type="number" value="3" data-keep="1"></label><label>Amount tolerance<input id="tol" type="number" value="0.01" step="0.01" data-keep="1"></label><label>Materiality<input id="mat" type="number" value="1000" data-keep="1"></label></div></details></li>
<li><h2>Reconcile and download the report</h2><div class="btns"><button id="run" class="go">Run reconciliation</button><button id="dl" class="go" hidden>Download audit workbook</button><button id="clr" class="alt">Clear</button></div><p id="err" role="alert"></p><div id="res"></div></li></ol>`;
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
async function run(){
 const o={tol:+$("tol").value||.01,win:+$("dw").value||0,mat:+$("mat").value||0,pe:dt($("pe").value)},id=Date.now().toString(36).toUpperCase(),sh=[],lines=[];
 const A=[["RECONCILIATION AUDIT REPORT"],["Run ID",id],["Prepared by",$("pb").value||"n/a"],["Generated (UTC)",new Date().toISOString()],["Period end",$("pe").value||"n/a"],["Parameters","Tolerance "+o.tol+"; date window "+o.win+" days; materiality "+o.mat],[]];
 const J=[["Bank","bs","bl","Bank statement","ERP bank ledger","In bank, not in books","In books, not in bank"],["Vendor","vs","vl","Vendor statement","ERP vendor ledger","On vendor statement, not in ERP","In ERP, not on vendor statement"]];
 let part=0;
 for(const [nm,a,b,la,lb,sO,lO] of J.filter(j=>j[0].toLowerCase()===MODE)){
  const fa=$("f_"+a).files[0],fb=$("f_"+b).files[0];if(!fa||!fb)continue;part++;
  const X=load(await readTable(fa),a),Y=load(await readTable(fb),b),cs=parseFloat($("c_"+a).value),cl=parseFloat($("c_"+b).value),m=match(X.rows,Y.rows,o.tol,o.win),ua=m.ua,ub=m.ub;
  const adjS=r2(cs+sum(ub)),adjL=r2(cl+sum(ua)),diff=r2(adjS-adjL),ok=Math.abs(diff)<=o.tol,F=[...flags(X.rows,la,o),...flags(Y.rows,lb,o)];
  A.push(["PART "+part+" – "+nm.toUpperCase()+" RECONCILIATION"],[],["STEP 1 – Data intake & completeness"],["Source","File","SHA-256","Rows read","Rows rejected","Net movement"],
   [la,fa.name,await sha(fa),X.rows.length,X.bad.length,sum(X.rows)],[lb,fb.name,await sha(fb),Y.rows.length,Y.bad.length,sum(Y.rows)],[],
   ["STEP 2 – Integrity checks"],["Rejected rows (invalid date/amount) – "+la,X.bad.slice(0,30).join(", ")||"none"],["Rejected rows – "+lb,Y.bad.slice(0,30).join(", ")||"none"],[],
   ["STEP 3 – Matching results"],["Tier","Pairs / groups","Amount"]);
  const T={};m.P.forEach(p=>{const t=p[2],c=(T[t[0]]=T[t[0]]||{n:t.replace(/ \(.*/,""),c:0,s:0});c.c++;c.s+=p[0].a});
  Object.values(T).forEach(t=>A.push([t.n,t.c,r2(t.s)]));
  A.push(["Unmatched – "+sO,ua.length,sum(ua)],["Unmatched – "+lO,ub.length,sum(ub)],[],
   ["STEP 4 – Reconciliation statement & proof"],["Balance per "+la,cs],["Add: "+lO+" ("+ub.length+" items)",sum(ub)],["Adjusted "+la+" balance",adjS],
   ["Balance per "+lb,cl],["Add: "+sO+" ("+ua.length+" items)",sum(ua)],["Adjusted "+lb+" balance",adjL],
   ["Unreconciled difference",diff,isNaN(diff)?"PROOF SKIPPED – enter both closing balances":ok?"RECONCILED":"UNRECONCILED – check opening balances / missing rows"],[],
   ["STEP 5 – Same reference, different amount"],["Reference","Statement total","Ledger total","Difference"],...(m.mm.length?m.mm.map(x=>[x.ref,x.sa,x.sb,x.diff]):[["none"]]),[],
   ["STEP 6 – Exceptions & red flags"],["Total flags",F.length],["Unmatched items at/above materiality",[...ua,...ub].filter(x=>Math.abs(x.a)>=o.mat).length],["Detail","See sheet '"+nm+" Exceptions'"],[],
   ["STEP 7 – Proposed adjusting entries (draft – verify supporting documents before posting)"],["Item","Date","Reference","Amount","Proposed entry"]);
  ua.slice(0,40).forEach(x=>A.push([sO,fD(x.d),x.ref,x.a,prop(nm,x.a)]));
  A.push([ua.length>40?"… "+(ua.length-40)+" more in Exceptions sheet":ua.length?"":"No adjusting entries proposed"],["Items '"+lO+"' are timing items to follow up and clear next period; no adjustment proposed."],[]);
  sh.push([nm+" Matched",[["Tier","Stmt row","Date","Reference","Amount","Ledger row","Date","Reference","Amount"],...m.P.map(([x,y,t])=>[t,x.i,fD(x.d),x.ref,x.a,y.i,fD(y.d),y.ref,y.a])]],
   [nm+" Exceptions",[["Category","Source","Row","Date","Reference","Description","Amount","Note"],...ua.map(x=>["Unmatched",la,x.i,fD(x.d),x.ref,x.desc,x.a,sO]),...ub.map(x=>["Unmatched",lb,x.i,fD(x.d),x.ref,x.desc,x.a,lO]),...F.map(f=>["Red flag",f[0],f[1],f[2],f[3],"",f[4],f[5]])]]);
  lines.push(nm+": "+m.P.length+" matched, "+ua.length+" + "+ub.length+" unmatched, difference "+(isNaN(diff)?"n/a":diff+(ok?" (reconciled)":" (UNRECONCILED)"))+", "+F.length+" flags")}
 if(!part)return err("Choose both files first.");
 A.push(["CONCLUSION & SIGN-OFF"],["Prepared by",$("pb").value||"n/a","Date",new Date().toISOString().slice(0,10)],["Reviewed by","","Date",""],["Approved by","","Date",""],[],["Disclaimer: automated working paper that supports, not replaces, professional judgment. Review all exceptions before relying on it."]);
 const W=XLSX.utils.book_new(),ws=XLSX.utils.aoa_to_sheet(A);ws["!cols"]=[{wch:46},{wch:34},{wch:66},{wch:12},{wch:14},{wch:16}];
 XLSX.utils.book_append_sheet(W,ws,"Audit Report");sh.forEach(([n,d])=>XLSX.utils.book_append_sheet(W,XLSX.utils.aoa_to_sheet(d),n));
 out=()=>XLSX.writeFile(W,"Reconciliation_Audit_"+id+".xlsx");
 $("res").replaceChildren(...lines.map(l=>{const p=document.createElement("p");p.className=l.includes("UNRECONCILED")?"bad":"ok";p.textContent=l;return p}));$("dl").hidden=false;}
$("run").onclick=()=>{err("");run().catch(e=>err(e.message))};
$("dl").onclick=()=>out&&out();
$("clr").onclick=()=>{document.querySelectorAll("#main input").forEach(i=>{if(!i.dataset.keep)i.value=""});document.querySelectorAll(".drop").forEach(z=>{z.classList.remove("has");z.querySelector(".fn").textContent="Choose or drop a file"});err("");out=null;$("res").replaceChildren();$("dl").hidden=true};
