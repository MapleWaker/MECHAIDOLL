// Rebuild with "node drawing/sheet.cjs". Measurements in mm. Orthos use a common linear scale.
const fs = require("node:fs");
const path = require("node:path");
const { Resvg } = require("@resvg/resvg-js");
const input = name => path.join(__dirname, name);
const read = name => fs.readFileSync(input(name));
const p = JSON.parse(read("measure.json"));
const spec = JSON.parse(read("../src/machine.json"));
if (typeof spec.id!=="string" || !/^[A-Z0-9_-]{1,10}$/i.test(spec.id) || !spec.name?.trim() || [...spec.name].length>6 ||
    !spec.latin?.trim() || [...spec.latin].length>14) throw Error("Invalid title in machine.json.");
const renderOptions = {font:{loadSystemFonts:true,defaultFontFamily:"Helvetica Neue"},languages:["zh-CN","en"]};
const ink = "#1b2024", gray = "#59656b", fine = "#c2caca", pale = "#dfe4e3", accent = "#ff541e", base = "#f9faf7";
const titleFace = "Helvetica Neue", chineseFace = "Hiragino Sans GB", mono = "Menlo";
const ff=(face)=>face+", "+chineseFace;
const W=2000, H=1330, L=43, R=W-L, V=1534;
const elements = [];
function add(s) {elements.push(s);}
function line(x,y,x2,y2,c=ink,w=1,dash="") {
 add(`<line x1="${x}" y1="${y}" x2="${x2}" y2="${y2}" stroke="${c}" stroke-width="${w}" ${dash&&('stroke-dasharray="'+dash+'"')}/>`);
}
function rect(x,y,w,h,c,stroke="none",sw=0){
 add(`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${c}" stroke="${stroke}" stroke-width="${sw}"/>`);
}
function arrow(x,y,angle,c=ink) {
 add(`<path d="M0 0L12 -2.8L12 2.8Z" fill="${c}" transform="translate(${x} ${y}) rotate(${angle})"/>`);
}
function cross(x,y,r=6,c=gray,w=.9) {
 line(x-r,y,x+r,y,c,w);line(x,y-r,x,y+r,c,w);
}
function str(s) {
 return String(s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;");
}
function txt(x,y,t,s=16,c=ink,weight=400,face=titleFace,anchor="start",tracking=0,angle=0) {
 add(`<text x="${x}" y="${y}" fill="${c}" font-size="${s}" font-family="${ff(face)}" font-weight="${weight}" text-anchor="${anchor}" letter-spacing="${tracking}" ${angle?('transform="rotate('+angle+' '+x+' '+y+')"'):''}>${str(t)}</text>`);
}
const fmt=n=>(Math.abs(n)<.005?0:n).toFixed(2).replace("-","−");
const span = ({min,max}) => max.map((v,i)=>v-min[i]);
const center = ({min,max}) => max.map((v,i)=>(v+min[i])/2);
const [wx,hy,dz]=span(p);
const [cx,,cz]=center(p);
if (![wx,hy,dz].every(n=>n>0 && isFinite(n))) throw Error("Invalid min/max bounds.");
if (!Number.isFinite(spec.height) || spec.height<=0 || Math.abs(hy-spec.height)>.0001 || Math.abs(p.min[1])>.0001)
 throw Error("Model height or Y=0 datum differs from machine.json.");
if (p.modules.length<1 || p.modules.length>8 || !p.parts.length) throw Error("Expected 1–8 assemblies with paintable parts.");
const head=p.modules.find(m=>m.id==="head" || m.id==="A");
if(!head) throw Error("Expected the head module for the rear dimension.");
const scale=Math.min(718/hy, 475/wx, 347/dz);
// Choose a legible physical grid and keep its ruler at the same pitch on each projection.
const idealStep=44/scale;
const decade=10**Math.floor(Math.log10(idealStep));
const grid=[1,1.25,1.5,2,2.5,3,4,5,6,8,10].map(k=>k*decade)
 .reduce((a,b)=>Math.abs(a-idealStep)<=Math.abs(b-idealStep)?a:b);
const gt=scale*grid;
const tick=i=>Number((i*grid).toPrecision(8));
// 宽机体由翼展限定比例，三视图共用基线，在可绘制高度中居中。
const y0=924-(718-hy*scale)/2, y1=y0-hy*scale, gx = [350,797,1242];
const fX=(x)=>gx[0]+(x-cx)*scale;
const sX=(z)=>gx[1]-(z-cz)*scale;
const bX=(x)=>gx[2]-(x-cx)*scale;

const data={};
function picture(name) {
 const file=read(name+".png");
 const w=file.readUInt32BE(16),h=file.readUInt32BE(20);
 const url='data:image/png;base64,'+file.toString("base64");
 const img=`<image width="${w}" height="${h}" xlink:href="${url}"/>`;
 const pix=new Resvg(`<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${w}" height="${h}">${img}</svg>`,{font:{loadSystemFonts:false}}).render().pixels;
 let l=w,r=-1,t=h,b=-1;
 for(let y=0;y<h;++y) {
  for (let x=0,i=y*w*4+3;x<w;++x,i+=4) if(pix[i]>=15) {
   l=Math.min(l,x);r=Math.max(r,x);t=Math.min(t,y);b=Math.max(b,y);
  }
 }
 if(r<l||b<t) throw Error("Empty render "+name);
 const cw=r-l+1,ch=b-t+1;
 const scanY=(reverse)=>{
   for(let y=t;y<=b;++y) for(let i=0;i<=1;++i) {
    const x=reverse?r-i:l+i;
    if(pix[4*(y*w+x)+3]>=15) return (y-t)/ch;
   }
   return 0;
 };
 data[name]={w,h,l,t,cw,ch,img,left:scanY(false),right:scanY(true)};
}
function place(name,midX,midY,w,h,ortho=false){
 if(!data[name]) picture(name);
 const {l,t,cw,ch,img}=data[name];
 if(ortho && Math.abs((cw/ch)/(w/h)-1)>.006) throw Error(name+" aspect mismatch, expected "+(w/h)+", got "+(cw/ch)+" from "+cw+" × "+ch+" visible px. Check for perspective, shadows or clipping.");
 // Orthographic silhouette pixels delimit the exact projected extents, including edge antialiasing.
 const k=Math.min(w/cw,h/ch);
 const sx=ortho?w/cw:k, sy=ortho?h/ch:k;
 const x=midX-(l+cw/2)*sx, y=midY-(t+ch/2)*sy;
 add(`<g transform="translate(${x} ${y}) scale(${sx} ${sy})">${img}</g>`);
 console.log(name,cw+' × '+ch+' px to '+(sx*cw).toFixed(1)+' × '+(sy*ch).toFixed(1));
}
function topDimension(xa,xb,label,render) {
 const y=166;
 let low=y1,high=y1;
 if(render) {
   picture(render);
   low+=data[render].left*(y0-y1);
   high+=data[render].right*(y0-y1);
 }
 line(xa,y-8,xa,low-6,gray,.95);line(xb,y-8,xb,high-6,gray,.95);
 const len=label.length*12.6+23;
 const short=xb-xa<len+30;
 line(xa,y,xb,y,ink,1.2);arrow(xa,y,0);arrow(xb,y,180);
 if(short) add('<g transform="translate(0 -24)">');
 rect((xa+xb-len)/2,y-14,len,28,base);
 if(label.startsWith("头宽")) {
  txt((xa+xb)/2-31,y+5.8,"头宽",16,ink,700,chineseFace,"middle");
  txt((xa+xb)/2+22,y+6.3,label.slice(4),19,ink,700,mono,"middle",.2);
 } else txt((xa+xb)/2,y+6.3,label,19,ink,700,mono,"middle",.2);
 if(short)add("</g>");
}
function bottomTitle(x,n,zh,en) {
 const y=973, left=x-(60+en.length*6);
 txt(left,y,n,18,accent,700,mono);
 txt(left+36,y,zh,18,ink,700,chineseFace,"start",1);
 line(left+103,y-15,left+103,y+2,fine,1.2);
 txt(left+119,y-1,en,14,gray,700,titleFace,"start",1.8);
}
function rightTitle(y,n,zh,en) {
 const x=V+25;
 txt(x,y,n,17,accent,700,mono);
 txt(x+35,y,zh,18,ink,700,chineseFace,"start",1);
 txt(x+129,y-.5,en,13.5,gray,700,titleFace,"start",1.7);
}
function scaleBar(x,y) {
 const step=gt;
 const labelSize=i=>Math.min(13,step/(String(tick(i)).length*.68));
 txt(x,y-19,"比例尺",14,gray,700,chineseFace,"start",.8);
 txt(x+step*5,y-19,"SCALE   /   mm",13,gray,700,titleFace,"end",1);
 for(let i=0;i<5;++i) {
  rect(x+i*step,y-5,step,7,i%2?base:ink,ink,.9);
  line(x+i*step,y-10,x+i*step,y+2,ink,.9);
  txt(x+i*step,y+21,tick(i),labelSize(i),ink,400,mono,"middle");
 }
 line(x+5*step,y-10,x+5*step,y+2,ink,.9);
 txt(x+step*5,y+21,tick(5),labelSize(5),ink,400,mono,"middle");
}
add(`<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">`);
rect(0,0,W,H,base);
rect(L,121,V-L,819,"#f7f9f7");
rect(V,121,R-V,874,"#f1f4f2");
for(let i=Math.floor((L-fX(0))/gt); i<=(V-fX(0))/gt; ++i){
 const x=fX(0)+i*gt;
 if(x>L&&x<V) line(x,122,x,940,i%5?pale:"#d2dad8",i%5?.6:.9);
}
for(let i=Math.ceil((y0-940)/gt);i*gt<=y0-122;++i){
 const y=y0-i*gt;
 line(L,y,V,y,i%5?pale:"#d2dad8",i%5?.6:.9);
}
line(L,121,R,121,ink,2.2);
line(L,995,R,995,ink,2.2);
line(L,122,L,994,fine,.9);line(R,122,R,994,fine,.9);
line(V,122,V,994,fine,.9);line(V,558,R,558,fine,1);
line(L,940,V,940,fine,.9);

// Share the header width between the machine code and Latin title.
// Conservative glyph widths keep even all-wide names clear of the scale.
const widthUnits=text=>[...text.toUpperCase()].reduce((sum,ch)=>sum+(
 ch==="W" ? 1.06 : ch==="M" ? .97 : /[OQGD]/.test(ch) ? .84 :
 /[I -]/.test(ch) ? .43 : /[0-9]/.test(ch) ? .61 : /[A-Z_]/.test(ch) ? .76 : 1.08),0);
const codeW=widthUnits(spec.id), latinW=widthUnits(spec.latin);
const font=Math.min(62,613/(codeW+latinW));
const slash=L+codeW*font+10;
const baseline=66+font*.355;
const start=slash+49*font/62;
const divider=Math.max(596,start+latinW*font+6);
txt(L-1,baseline,spec.id,font,ink,800,titleFace,"start",-.6);
add(`<path d="M0 0l22 -50h11l-22 50Z" transform="translate(${slash} ${baseline+3}) scale(${font/62})" fill="${accent}"/>`);
txt(start,baseline,spec.latin,font,ink,800,titleFace,"start",-1.25);
line(divider,42,divider,92,fine,1.3);
txt(divider+31,62,spec.name+"  机甲建模基准图",23,ink,700,chineseFace,"start",.8);
txt(divider+32,90,"MODEL REFERENCE",15,gray,700,titleFace,"start",3.7);
scaleBar(1170,72);
line(V,42,V,92,fine,1.3);
const metric=(x,s,v)=>{
 txt(x,55,s,14,gray,700,chineseFace,"start",1);
 txt(x,92,v,Math.min(31,185/v.length),ink,700,mono,"start",-.8);
};
metric(V+35,"装配单元",String(p.modules.length).padStart(2,"0"));
metric(V+182,"涂装分组",String(p.parts.length).padStart(2,"0"));
metric(V+331,"单位","mm");

const ax=[fX(0),sX(0),bX(0)];
const xF=fX(p.min[0]);
const verticalX=75;
line(verticalX-7,y1,V-50,y1,gray,.9,"6 4");
line(verticalX-7,y0,V-50,y0,gray,1);
line(verticalX-7,y1,xF-10,y1,ink,.9);
line(verticalX-7,y0,xF-10,y0,ink,.9);
line(verticalX,y1,verticalX,y0,ink,1.1);
arrow(verticalX,y1,90);arrow(verticalX,y0,-90);
const midY=(y0+y1)/2;
rect(verticalX-14,midY-54,28,108,base);
txt(verticalX+6,midY,fmt(hy),19,ink,700,mono,"middle",.4,-90);
for(const a of ax){
 line(a,y1-20,a,y0+11,"#9aa6a9",1,"16 4 3 4");
 cross(a,y1,5,gray,1);cross(a,y0,5,gray,1);
}
topDimension(fX(p.min[0]),fX(p.max[0]),fmt(wx),"front");
topDimension(sX(p.max[2]),sX(p.min[2]),fmt(dz),"side");
topDimension(bX(head.max[0]),bX(head.min[0]),"头宽  "+fmt(span(head)[0]));
const sideR=V-12;
for(let i=0; i*grid<=hy+.0001; ++i){
 const y=y0-i*gt;
 line(sideR-(i%2?5:10),y,sideR,y,gray,.9);
 if(!(i%2)) {rect(sideR-39,y-8,25,16,base);txt(sideR-15,y+4,tick(i),12,gray,400,mono,"end");}
}
txt(sideR-13,y1-34,"Y",14,ink,700,mono,"end");
for(let i=0;i<3;++i) place(["front","side","back"][i],gx[i],midY,(i===1?dz:wx)*scale,hy*scale,true);
bottomTitle(gx[0],"01","正视图","FRONT");
bottomTitle(gx[1],"02","侧视图","SIDE");
bottomTitle(gx[2],"03","后视图","REAR");
rightTitle(161,"04","整机装配","ASSEMBLED");
rightTitle(598,"05","分解示意","EXPLODED");
const sideMid=(V+R)/2;
for (const y of [188,532,625,969]){
 cross(V+31,y,5,"#adbbb9",.9);cross(R-31,y,5,"#adbbb9",.9);
}
place("iso",sideMid,360,R-V-65,349);
place("exploded",sideMid,797,R-V-56,355);

function section(x,y,zh,en) {
 rect(x,y-17,5,18,accent);
 txt(x+15,y,zh,18,ink,700,chineseFace,"start",.6);
 txt(x+15+zh.length*19+14,y-.6,en,13,gray,700,titleFace,"start",1.8);
}
section(L,1035,"组件尺寸","ASSEMBLY DIMENSIONS");
const split=1313;
section(split+25,1035,"原始配色","sRGB");
line(split,1018,split,1257,fine,.9);
txt(split-23,1034,"W × H × D   /   mm",14,gray,400,mono,"end");
const colW=(split-L-24-34)/2;
const moduleCodes={head:"A",chest:"B",pack:"C",waist:"D",armL:"E",armR:"F",legL:"G",legR:"H"};
const codes=p.modules.map(m=>moduleCodes[m.id]||(/^[A-H]$/.test(m.id)?m.id:null));
const hasIds=codes.every(Boolean)&&p.parts.every(pt=>/^([A-H])[0-9]+$/.test(pt?.id)&&codes.includes(pt.id.slice(0,1)));
const counts=codes.map(c=>p.parts.filter(pt=>pt?.id?.startsWith(c)).length);
for(let col=0;col<2;++col) {
 const x=L+col*(colW+34), y=1071;
 const x1=x+137, x2=x+365;
 txt(x,y,hasIds?"组件  /  分组数":"组件",14,gray,700,chineseFace);
 txt(x1,y,"外形尺寸  W × H × D",14,gray,700,chineseFace);
 txt(x2,y,"包围盒中心  X, Y, Z",14,gray,700,chineseFace);
 line(x,y+10,x+colW,y+10,gray,.9);
 for(let i=0;i<4;++i) {
  const idx=col*4+i;
  const m=p.modules[idx];
  if(!m) continue;
  const baseline=y+39+43*i;
  line(x,baseline+14,x+colW,baseline+14,fine,.8);
  const size=span(m), pm=center(m);
  if(hasIds) {
   txt(x,baseline,codes[idx],16,gray,700,mono);
   const name=String(m.name).replace(/^[A-H]\s+/,"");
   txt(x+21,baseline,name,Math.min(17,57/name.length),ink,700,chineseFace);
   txt(x+107,baseline,String(counts[idx]).padStart(2,"0"),15,gray,400,mono,"end");
  } else txt(x,baseline,m.name,Math.min(17,121/m.name.length),ink,700,chineseFace);
  const dims=size.map(fmt).join(" × "), pos=pm.map(fmt).join(", ");
  txt(x1,baseline,dims,Math.min(15,350/dims.length),ink,400,mono,"start",-.18);
  txt(x2,baseline,pos,Math.min(15,380/pos.length),ink,400,mono,"start",-.18);
 }
}
const colors=p.colors;
if(!colors.length || colors.length>20 || colors.some(c=>!c.name||!/^#[a-f0-9]{6}$/i.test(c.hex)))
 throw Error("Expected 1–20 named sRGB colors in #RRGGBB format.");
const cols=colors.length>12?Math.ceil(colors.length/4):colors.length>8?3:2;
const rows=Math.ceil(colors.length/cols);
const paintW=(R-split-25)/cols;
const paintH=201/rows;
for(let i=0;i<colors.length;++i){
 const x=split+25+paintW*(i%cols), y=1054+paintH*Math.floor(i/cols);
 const {name,hex}=colors[i];
 const box=Math.min(40,paintH-12);
 const yTop=y+(paintH-box)/2;
 rect(x,yTop,box,box,hex,"#afb7b9",.75);
 txt(x+box+12,yTop+box/2-3,name,Math.min(15,(paintW-box-15)/name.length),ink,700,chineseFace);
 txt(x+box+12,yTop+box/2+15,hex.toUpperCase(),13.5,gray,400,mono,"start",.5);
}
line(L,1270,R,1270,ink,1.2);
txt(L,1303,"正视坐标    +X 向右    +Y 向上    +Z 向前",14,gray,400,chineseFace,"start",.15);
txt(503,1303,"正交三视图同尺度，网格间距 "+tick(1)+" mm。头宽取头部组件全宽，右侧两图仅作示意。",14,gray,400,chineseFace,"start",.15);
txt(R,1303,"尺寸取自模型轴对齐包围盒，四舍五入至 0.01 mm。",14,gray,400,chineseFace,"end",.15);
add("</svg>");
const svg=elements.join("");
const zoom=Number(process.argv[2]||3.2);
const result=new Resvg(svg,{...renderOptions,fitTo:{mode:"zoom",value:zoom}}).render();
const output=input("sheet.png");
fs.writeFileSync(output,result.asPng());
console.log(output, result.width, result.height);
