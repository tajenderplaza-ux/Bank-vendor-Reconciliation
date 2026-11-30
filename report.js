/* Professional audit working-paper workbook (ExcelJS) */
const NF='#,##0.00;(#,##0.00);"-"',K={pri:"FF0F5B4A",pale:"FFE3EFEA",ink:"FF10201F",mut:"FF5A6B68",red:"FFC4372C",grn:"FF17724A",amb:"FFB7791F",wh:"FFFFFFFF"};
const fl=c=>({type:"pattern",pattern:"solid",fgColor:{argb:c}}),th={style:"thin",color:{argb:"FFBFCBC7"}},bx={top:th,left:th,bottom:th,right:th},F0={name:"Calibri",size:11,color:{argb:K.ink}};
function mk(wb,n,w,land){const ws=wb.addWorksheet(n,{views:[{showGridLines:false}],pageSetup:{paperSize:9,orientation:land?"landscape":"portrait",fitToPage:true,fitToWidth:1,fitToHeight:0},headerFooter:{oddHeader:"&L&B"+n+"&R&D",oddFooter:"&LConfidential working paper&CPage &P of &N"}});ws.columns=w.map(x=>({width:x}));return ws}
function band(ws,t,s,n){const r=ws.addRow([t]);ws.mergeCells(r.number,1,r.number,n);r.height=36;Object.assign(r.getCell(1),{fill:fl(K.pri),font:{...F0,size:18,bold:true,color:{argb:K.wh}},alignment:{vertical:"middle",indent:1}});
 const q=ws.addRow([s]);ws.mergeCells(q.number,1,q.number,n);Object.assign(q.getCell(1),{font:{...F0,italic:true,color:{argb:K.mut}},alignment:{indent:1}})}
function hd(ws,t,n){ws.addRow([]);const r=ws.addRow([t]);ws.mergeCells(r.number,1,r.number,n);r.height=22;Object.assign(r.getCell(1),{font:{...F0,size:12,bold:true,color:{argb:K.pri}},border:{bottom:{style:"medium",color:{argb:K.pri}}}})}
function kv(ws,a,b,n){const r=ws.addRow([a,b]);Object.assign(r.getCell(1),{font:{...F0,bold:true},fill:fl(K.pale),border:bx});Object.assign(r.getCell(2),{font:F0,border:bx,alignment:{wrapText:true,vertical:"top"}});if(n)ws.mergeCells(r.number,2,r.number,n);return r}
function tb(ws,H,R,fm,filt){const h=ws.addRow(H);h.height=24;h.eachCell(c=>Object.assign(c,{fill:fl(K.pale),font:{...F0,bold:true},border:bx,alignment:{vertical:"middle",wrapText:true}}));
 R.forEach(v=>{const r=ws.addRow(v);r.eachCell({includeEmpty:true},(c,j)=>{c.border=bx;c.font=F0;c.alignment={vertical:"top",wrapText:true};if(typeof c.value==="number"||(c.value&&c.value.formula))c.numFmt=(fm&&fm[j-1])||NF})});
 if(filt){ws.autoFilter={from:{row:h.number,column:1},to:{row:h.number,column:H.length}};ws.views=[{showGridLines:false,state:"frozen",ySplit:h.number}];ws.pageSetup.printTitlesRow=h.number+":"+h.number}return h.number}
async function buildReport(M,P,o){
 const wb=new ExcelJS.Workbook(),nn=x=>isNaN(x)?null:x,d2=d=>new Date(d).toISOString().slice(0,10),N=P.m.P.length,sk=isNaN(P.diff),st=sk?"PROOF SKIPPED":P.ok?"RECONCILED":"UNRECONCILED",sc=sk?K.amb:P.ok?K.grn:K.red,pct=P.fa.rows?Math.round(1e3*N/P.fa.rows)/10:0;
 wb.creator=M.user;wb.created=new Date();wb.title=M.type+" reconciliation audit report";
 /* Cover */
 let ws=mk(wb,"Cover",[30,52,20,20],false);band(ws,M.type+" Reconciliation Audit Report",M.entity+"  |  Period end: "+M.pe,4);ws.addRow([]);
 [["Entity",M.entity],["Account / vendor",M.acct],["Reconciliation",P.la+" vs "+P.lb],["Period end",M.pe],["Currency",M.cur],["Report reference",M.id],["Generated (UTC)",M.ts],["Prepared by",M.user]].forEach(([a,b])=>kv(ws,a,b,4));
 ws.addRow([]);let r=kv(ws,"Conclusion",st+(sk?"":"   (difference "+P.diff.toFixed(2)+")"),4);r.height=30;Object.assign(r.getCell(2),{font:{...F0,size:14,bold:true,color:{argb:K.wh}},fill:fl(sc),alignment:{vertical:"middle",indent:1}});
 hd(ws,"Contents",4);["Summary: key figures, procedures performed, tick marks","Reconciliation: formal statement with live formulas","Matched: items agreed between the two sources","Exceptions: unmatched items and red flags for follow-up","Journals: draft adjusting entries","Audit Trail: sources, SHA-256 fingerprints, parameters"].forEach(t=>{const q=ws.addRow(["",t]);ws.mergeCells(q.number,2,q.number,4)});
 hd(ws,"Sign-off",4);tb(ws,["Role","Name","Signature","Date"],[["Prepared by",M.user,"",M.ts.slice(0,10)],["Reviewed by","","",""],["Approved by","","",""]]);
 ws.addRow([]);r=ws.addRow(["This is an automated working paper. It supports, and does not replace, professional judgment. Review every exception and obtain supporting documents before posting any adjustment or relying on this report."]);ws.mergeCells(r.number,1,r.number,4);r.height=48;Object.assign(r.getCell(1),{alignment:{wrapText:true,vertical:"top"},font:{...F0,italic:true,color:{argb:K.mut}}});
 /* Summary */
 ws=mk(wb,"Summary",[46,16,20,28],false);band(ws,"Summary of work performed",M.entity+"  |  "+M.type+" reconciliation",4);hd(ws,"Key figures",4);
 const mAmt=r2(P.m.P.reduce((s,p)=>s+p[0].a,0));
 tb(ws,["Measure","Count","Amount",""],[[P.la+" records",P.fa.rows,P.fa.net],[P.lb+" records",P.fb.rows,P.fb.net],["Matched items",N,mAmt],["Match rate (of "+P.la+" records)",pct+"%",""],["Unmatched: "+P.sO,P.ua.length,sum(P.ua)],["Unmatched: "+P.lO,P.ub.length,sum(P.ub)],["Red flags raised",P.F.length,""],["Unreconciled difference","",nn(P.diff)]],["@","#,##0",NF]);
 hd(ws,"Procedures performed",4);
 tb(ws,["Procedure","Assertion","Result","Reference"],[["Agreed record counts and net movements of both sources","Completeness",P.fa.rows+" and "+P.fb.rows+" records","Audit Trail"],["Validated every date and amount","Accuracy",(P.fa.bad.length+P.fb.bad.length)+" rows rejected","Audit Trail"],...P.tiers.map(t=>["Matching: "+t.n.slice(2),t.n[0]=="2"?"Cut-off":"Existence / occurrence",t.c+" matched","Matched"]),["Reperformed the reconciliation proof","Valuation / accuracy",st,"Reconciliation"],["Screened for duplicates, round sums, weekend and post-period items, stale items","Occurrence",P.F.length+" flags","Exceptions"],["Drafted adjusting entries for unrecorded items","Classification",P.ua.length+" proposed","Journals"]]);
 hd(ws,"Tick marks",4);[["✓","Agreed: found in both sources and matched"],["✗","Exception: found in one source only"],["!","Red flag: needs professional judgment"]].forEach(([a,b])=>{const q=ws.addRow([a,b]);ws.mergeCells(q.number,2,q.number,4);q.getCell(1).alignment={horizontal:"center"};q.getCell(1).font={...F0,bold:true}});
 hd(ws,"Conclusion",4);r=ws.addRow([`Based on the procedures above, the ${M.type.toLowerCase()} reconciliation is ${st}. ${P.ua.length+P.ub.length} unmatched item(s) and ${P.F.length} red flag(s) require follow-up on the Exceptions sheet.`]);ws.mergeCells(r.number,1,r.number,4);r.height=48;r.getCell(1).alignment={wrapText:true,vertical:"top"};
 /* Reconciliation */
 ws=mk(wb,"Reconciliation",[60,22,50],false);band(ws,M.type+" reconciliation statement",M.entity+"  |  "+M.acct+"  |  "+M.pe,3);ws.addRow([]);
 const ln=(l,v,b,note)=>{const q=ws.addRow([l,v,note||""]);q.getCell(2).numFmt=NF;q.eachCell(c=>c.font={...F0,bold:!!b});if(b)q.getCell(2).border={top:{style:"thin"},bottom:{style:"double"}};q.getCell(3).font={...F0,italic:true,color:{argb:K.mut}};return q.number};
 const a1=ln("Balance per "+P.la,nn(P.cs)),a2=ln("Add: "+P.lO+" ("+P.ub.length+" items)",sum(P.ub),0,"Timing items: follow up and clear next period"),a3=ln("Adjusted "+P.la+" balance",{formula:`B${a1}+B${a2}`,result:P.adjS||0},1);ws.addRow([]);
 const b1=ln("Balance per "+P.lb,nn(P.cl)),b2=ln("Add: "+P.sO+" ("+P.ua.length+" items)",sum(P.ua),0,"Unrecorded items: adjust the ledger (see Journals)"),b3=ln("Adjusted "+P.lb+" balance",{formula:`B${b1}+B${b2}`,result:P.adjL||0},1);ws.addRow([]);
 const dd=ln("Unreconciled difference",{formula:`B${a3}-B${b3}`,result:P.diff||0},1);ws.addRow(["Status",{formula:`IF(ABS(B${dd})<=${o.tol},"RECONCILED","UNRECONCILED")`,result:st}]).getCell(2).font={...F0,bold:true,color:{argb:sc}};
 /* Matched */
 ws=mk(wb,"Matched",[28,10,12,18,16,10,12,18,16,8],true);band(ws,"Matched items",M.entity+"  |  "+P.la+" vs "+P.lb,10);ws.addRow([]);
 tb(ws,["Tier","Stmt row","Date","Reference","Amount","Ledger row","Date","Reference","Amount","Check"],P.m.P.map(([x,y,t])=>[t,x.i,d2(x.d),x.ref,x.a,y.i,d2(y.d),y.ref,y.a,"✓"]),["@","0","@","@",NF,"0","@","@",NF,"@"],1);
 /* Exceptions */
 ws=mk(wb,"Exceptions",[14,24,8,12,16,34,16,9,34,28,14,13],true);band(ws,"Exceptions and follow-up",M.entity+"  |  items needing action",12);ws.addRow([]);
 const age=x=>o.pe?Math.round((o.pe-x.d)/864e5):"",E=[...P.ua.map(x=>["Unmatched",P.la,x.i,d2(x.d),x.ref,x.desc,x.a,age(x),P.sO]),...P.ub.map(x=>["Unmatched",P.lb,x.i,d2(x.d),x.ref,x.desc,x.a,age(x),P.lO]),...P.F.map(f=>["Red flag",f[0],f[1],f[2],f[3],"",f[4],"",f[5]])].map(v=>[...v,"","","Open"]);
 const h0=tb(ws,["Category","Source","Row","Date","Reference","Description","Amount","Age (days)","Note","Action required","Owner","Status"],E,["@","@","0","@","@","@",NF,"0"],1);
 E.forEach((_,i)=>{ws.getCell("L"+(h0+1+i)).dataValidation={type:"list",allowBlank:true,formulae:['"Open,In progress,Cleared"']}});
 if(E.length)ws.addConditionalFormatting({ref:`G${h0+1}:G${h0+E.length}`,rules:[{type:"cellIs",operator:"lessThan",formulae:[0],style:{font:{color:{argb:K.red}}}}]});
 /* Journals */
 ws=mk(wb,"Journals",[12,18,38,34,34,16],true);band(ws,"Draft adjusting entries",M.entity+"  |  verify supporting documents before posting",6);ws.addRow([]);
 const bank=M.type=="Bank",J=P.ua.map(x=>[d2(x.d),x.ref,x.desc||P.sO,...(bank?(x.a<0?["Expense / Suspense (classify)","Bank"]:["Bank","Income / Suspense (classify)"]):(x.a>0?["Expense / Inventory (classify)","Vendor control account"]:["Vendor control account","Bank"])),Math.abs(x.a)]);
 const j0=tb(ws,["Date","Reference","Narration","Debit account","Credit account","Amount"],J.length?J:[["","No adjusting entries proposed","","","",""]],["@","@","@","@","@",NF]);
 if(J.length){const q=ws.addRow(["","","","","Total",{formula:`SUM(F${j0+1}:F${j0+J.length})`,result:r2(J.reduce((s,v)=>s+v[5],0))}]);q.getCell(5).font={...F0,bold:true};q.getCell(6).numFmt=NF;q.getCell(6).border={top:{style:"thin"},bottom:{style:"double"}}}
 /* Audit trail */
 ws=mk(wb,"Audit Trail",[26,34,12,12,18,70],true);band(ws,"Audit trail",M.entity+"  |  run "+M.id,6);hd(ws,"Run details",6);
 [["Report reference",M.id],["Generated (UTC)",M.ts],["Prepared by",M.user],["Software","ReconAudit, browser build. Files were processed locally and never uploaded."],["Parameters","Amount tolerance "+o.tol+"; date window "+o.win+" days; materiality "+o.mat]].forEach(([a,b])=>kv(ws,a,b,6));
 hd(ws,"Sources",6);tb(ws,["Source","File","Rows read","Rows rejected","Net movement","SHA-256"],[[P.la,P.fa.n,P.fa.rows,P.fa.bad.length,P.fa.net,P.fa.h],[P.lb,P.fb.n,P.fb.rows,P.fb.bad.length,P.fb.net,P.fb.h]],["@","@","#,##0","#,##0",NF,"@"]);
 hd(ws,"Rejected rows (invalid date or amount)",6);kv(ws,P.la,P.fa.bad.slice(0,60).join(", ")||"None",6);kv(ws,P.lb,P.fb.bad.slice(0,60).join(", ")||"None",6);
 hd(ws,"Matching tiers",6);tb(ws,["Tier","Count","Amount"],P.tiers.map(t=>[t.n,t.c,r2(t.s)]),["@","#,##0",NF]);
 return new Blob([await wb.xlsx.writeBuffer()],{type:"application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"})}
