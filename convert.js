let rows=null,nm="converted";
$("f_pdf").addEventListener("change",async e=>{const f=e.target.files[0];rows=null;$("dl").hidden=true;err("");$("pv").replaceChildren();if(!f)return;
 try{$("info").textContent="Reading "+f.name+"…";nm=f.name.replace(/\.pdf$/i,"").replace(/[^\w.-]+/g,"_")||"converted";rows=await readTable(f,true);
  const w=Math.max(...rows.map(r=>r.length));
  rows.slice(0,25).forEach(r=>{const tr=document.createElement("tr");for(let j=0;j<w;j++){const td=document.createElement("td");td.textContent=r[j]||"";tr.append(td)}$("pv").append(tr)});
  $("info").textContent=rows.length+" rows found"+(rows.length>25?"; showing the first 25.":".");$("dl").hidden=false}
 catch(x){$("info").textContent="Nothing converted.";err(x.message)}});
$("dl").onclick=()=>{const v=c=>/^0\d/.test(c)||!/^[(-]?\d[\d,]*(\.\d+)?\)?$/.test(c)?c:num(c),wb=XLSX.utils.book_new();
 XLSX.utils.book_append_sheet(wb,XLSX.utils.aoa_to_sheet(rows.map(r=>r.map(v))),"Data");XLSX.writeFile(wb,nm+".xlsx")};
