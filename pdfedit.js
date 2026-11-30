let pdf=null,raw=null,ord=[],cur=0,tool="text",A={},sc=1,dr=null,pic=null,nm="document";
const pv=$("pv"),ov=$("ov"),cx=ov.getContext("2d");
pdfjsLib.GlobalWorkerOptions.workerSrc="https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js";
const setTool=()=>document.querySelectorAll("[data-t]").forEach(b=>b.classList.toggle("on",b.dataset.t==tool)),add=a=>(A[ord[cur]]=A[ord[cur]]||[]).push(a);
document.querySelectorAll("[data-t]").forEach(b=>b.onclick=()=>{tool=b.dataset.t;setTool()});setTool();
$("f_pdf").addEventListener("change",async e=>{const f=e.target.files[0];if(!f)return;err("");
 try{if(f.size>40e6)throw Error("the file is larger than 40 MB");raw=await f.arrayBuffer();pdf=await pdfjsLib.getDocument({data:new Uint8Array(raw.slice(0)),isEvalSupported:false}).promise;ord=[...Array(pdf.numPages).keys()];cur=0;A={};nm=f.name.replace(/\.pdf$/i,"").replace(/[^\w.-]+/g,"_");$("ed").hidden=false;await show()}
 catch(x){err("Could not open this PDF: "+x.message)}});
async function show(){if(!ord.length){$("ed").hidden=true;return err("All pages were deleted. Choose the file again to start over.")}
 const p=await pdf.getPage(ord[cur]+1),v0=p.getViewport({scale:1});sc=Math.min(1.6,($("stage").clientWidth-4)/v0.width);const v=p.getViewport({scale:sc});
 pv.width=ov.width=v.width;pv.height=ov.height=v.height;await p.render({canvasContext:pv.getContext("2d"),viewport:v}).promise;$("pi").textContent="Page "+(cur+1)+" of "+ord.length;paint()}
function paint(pre){cx.clearRect(0,0,ov.width,ov.height);for(const a of A[ord[cur]]||[])draw(a);if(pre)draw(pre)}
function draw(a){cx.save();
 if(a.t=="rect"){cx.fillStyle=a.k=="w"?"#fff":"rgba(255,230,0,.4)";cx.fillRect(a.x*sc,a.y*sc,a.w*sc,a.h*sc)}
 else if(a.t=="txt"){cx.fillStyle=a.c;cx.font=a.s*sc+"px Helvetica,Arial,sans-serif";cx.textBaseline="top";cx.fillText(a.v,a.x*sc,a.y*sc)}
 else if(a.t=="pen"){cx.strokeStyle=a.c;cx.lineWidth=a.w*sc;cx.lineCap=cx.lineJoin="round";cx.beginPath();a.p.forEach(([x,y],i)=>i?cx.lineTo(x*sc,y*sc):cx.moveTo(x*sc,y*sc));cx.stroke()}
 else cx.drawImage(a.im,a.x*sc,a.y*sc,a.w*sc,a.h*sc);cx.restore()}
ov.onpointerdown=e=>{const q={x:e.offsetX/sc,y:e.offsetY/sc};
 if(tool=="text"){const i=document.createElement("input");i.className="ti";i.style.left=e.offsetX+"px";i.style.top=e.offsetY+"px";i.style.fontSize=$("sz").value*sc+"px";i.style.color=$("co").value;$("pg").append(i);i.focus();let d=0;
  const ok=()=>{if(d)return;d=1;if(i.value.trim())add({t:"txt",x:q.x,y:q.y,s:+$("sz").value,c:$("co").value,v:i.value});i.remove();paint()};
  i.onkeydown=k=>{if(k.key=="Enter")ok();if(k.key=="Escape"){d=1;i.remove()}};i.onblur=ok;return}
 if(tool=="img"){if(!pic)return err("Choose a PNG or JPG image first (a signature or logo).");add({t:"img",x:q.x,y:q.y,w:120,h:120*pic.height/pic.width,im:pic,src:pic.src});paint();return}
 ov.setPointerCapture(e.pointerId);dr=tool=="pen"?{t:"pen",p:[[q.x,q.y]],c:$("co").value,w:2}:{t:"rect",k:tool=="white"?"w":"h",x:q.x,y:q.y,w:0,h:0,x0:q.x,y0:q.y}};
ov.onpointermove=e=>{if(!dr)return;const q={x:e.offsetX/sc,y:e.offsetY/sc};if(dr.t=="pen")dr.p.push([q.x,q.y]);else{dr.x=Math.min(q.x,dr.x0);dr.y=Math.min(q.y,dr.y0);dr.w=Math.abs(q.x-dr.x0);dr.h=Math.abs(q.y-dr.y0)}paint(dr)};
ov.onpointerup=()=>{if(dr){if(dr.t=="pen"||dr.w>2)add(dr);dr=null;paint()}};
$("f_img").onchange=e=>{const f=e.target.files[0];if(!f)return;if(!/^image\/(png|jpeg)$/.test(f.type))return err("Use a PNG or JPG image.");err("");const r=new FileReader();r.onload=()=>{const i=new Image();i.onload=()=>{pic=i;tool="img";setTool()};i.src=r.result};r.readAsDataURL(f)};
$("pr").onclick=()=>{if(cur>0){cur--;show()}};$("nx").onclick=()=>{if(cur<ord.length-1){cur++;show()}};
$("un").onclick=()=>{(A[ord[cur]]||[]).pop();paint()};
$("dp").onclick=()=>{if(confirm("Remove this page from the saved PDF?")){ord.splice(cur,1);cur=Math.min(cur,ord.length-1);show()}};
$("dl").onclick=async()=>{try{err("");const{PDFDocument,StandardFonts,rgb}=PDFLib,d=await PDFDocument.load(raw.slice(0)),ft=await d.embedFont(StandardFonts.Helvetica),pg=d.getPages(),c=h=>rgb(+("0x"+h.slice(1,3))/255,+("0x"+h.slice(3,5))/255,+("0x"+h.slice(5,7))/255);let skip=0;
 for(const i in A){const p=pg[i],H=p.getHeight();for(const a of A[i]){try{
  if(a.t=="rect")p.drawRectangle({x:a.x,y:H-a.y-a.h,width:a.w,height:a.h,color:a.k=="w"?rgb(1,1,1):rgb(1,.9,0),opacity:a.k=="w"?1:.4});
  else if(a.t=="txt")p.drawText(a.v,{x:a.x,y:H-a.y-a.s*.85,size:a.s,font:ft,color:c(a.c)});
  else if(a.t=="pen")a.p.slice(1).forEach((q,k)=>p.drawLine({start:{x:a.p[k][0],y:H-a.p[k][1]},end:{x:q[0],y:H-q[1]},thickness:a.w,color:c(a.c)}));
  else{const b=Uint8Array.from(atob(a.src.split(",")[1]),z=>z.charCodeAt(0)),im=a.src.startsWith("data:image/png")?await d.embedPng(b):await d.embedJpg(b);p.drawImage(im,{x:a.x,y:H-a.y-a.h,width:a.w,height:a.h})}}catch(x){skip++}}}
 for(let i=pg.length-1;i>=0;i--)if(!ord.includes(i))d.removePage(i);
 const u=URL.createObjectURL(new Blob([await d.save()],{type:"application/pdf"})),l=document.createElement("a");l.href=u;l.download=nm+"-edited.pdf";l.click();setTimeout(()=>URL.revokeObjectURL(u),9e3);
 if(skip)err(skip+" item(s) could not be saved (the text may contain characters this font cannot print).")}catch(x){err("Could not save: "+x.message)}};
