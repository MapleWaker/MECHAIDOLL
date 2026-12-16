import {canonicalStyleId,composePrompt,defaultStyle,ready,validateProfile,visualKeys} from './profiles.mjs'
import {captureFront,previewSettings} from './style-preview.js'
import {mountWorlds,worldPage} from './world-panel.js'
import {worldBrief} from './world-profile.mjs'

export function mountStylePanel(dialog,options){
 const {spec,styleProfiles,designTemplate,machines}=options
 const host=dialog.appendChild(document.createElement('div'))
 const ui=host.attachShadow({mode:'open'})
 ui.innerHTML=`
<style>
*{box-sizing:border-box}:host{margin:0;background:#f3f4f5;color:#19222c;font:14px/1.55 -apple-system,BlinkMacSystemFont,"PingFang SC","Microsoft YaHei",sans-serif}
header{position:sticky;top:0;z-index:4;background:white;border-bottom:1px solid #e1e5eb}
header>div,main{max-width:1380px;margin:auto;padding:0 2vw}header>div,.line{display:flex;align-items:center;justify-content:space-between;gap:12px}
header>div{height:57px}header b{font-size:17px}header small{font-size:12px;color:#596776;margin-left:12px}
#styleClose{font-size:24px;border:0;width:34px;height:34px;display:grid;place-content:center;line-height:1}
#styleClose:hover{background:#f2f4f6;color:#f9521e}
button{font:inherit;cursor:pointer;background:white;border:1px solid #d6dce3;border-radius:7px;color:inherit;padding:7px 13px;font-size:13px;font-weight:600}
button:hover{border-color:#77879a}button:disabled{opacity:.45;cursor:auto}button:focus-visible{outline:3px solid #499af8}
.primary{background:#f9521e;color:white;border-color:transparent}.primary:hover{background:#df4012}
main{padding-top:16px;padding-bottom:14px}h1{font-size:clamp(17px,1.7vw,23px);letter-spacing:-.03em;line-height:1.2;margin:0 0 8px}p{margin:0;color:#596776}
.content{display:grid;grid-template-columns:1fr 1fr minmax(340px,1fr);gap:15px;margin:14px 0}
figure,aside,footer{margin:0;background:white;border:1px solid #dce0e6;border-radius:12px;overflow:hidden}
figcaption{padding:13px 16px;border-bottom:1px solid #e2e6ea;font-weight:650;display:flex;align-items:center;gap:9px;white-space:nowrap}
.tag{font-size:11px;font-weight:600;color:#496179;background:#edf1f6;border-radius:4px;padding:2px 6px}.name{overflow:hidden;text-overflow:ellipsis}
.frame{position:relative;overflow:hidden;background:#fbfbf9;height:clamp(312px,43vh,468px);isolation:isolate}
.frame img{position:absolute;max-width:none;pointer-events:none}.frame svg{position:absolute;inset:0;height:100%;width:100%;pointer-events:none}
#candidate.mesh{background:linear-gradient(145deg,#f1f4f7,#e4eaf0)}
#candidate.mesh img{filter:drop-shadow(0 1px 1px #24324240) drop-shadow(0 4px 5px #24324217)}
@media(min-width:651px){#target::after{content:attr(data-style)}}
.comparison{flex-wrap:wrap}.comparison h1{margin:0}
#frontModes{display:flex;gap:2px;padding:3px;border:1px solid #dce0e6;border-radius:9px;background:#e9edf2}
#frontModes button{padding:5px 11px;white-space:nowrap;background:none;border:1px solid transparent;color:#526173;border-radius:6px}
#frontModes button[aria-pressed=true]{background:white;color:#bd3d10;border-color:#d9dfe7;box-shadow:0 1px 2px #19222c12}
#frontModes button:hover{color:#c34314}
#styleMachine{width:auto;max-width:100%;font-size:inherit;padding-block:3px;margin:-6px 0}
#openMachine{margin-left:auto;color:#b9390e;text-decoration:none;font-size:12px}
#openMachine:hover{text-decoration:underline}
.instructions{margin-top:7px;font-size:13px;overflow-wrap:anywhere}
#finishPhase{display:flex;align-items:center;gap:6px;font-size:12px;color:#526173}
#finishPhase button{padding:5px 9px;font-size:12px}
#finishPhase button[aria-pressed=true]{border-color:#425776;background:#edf2fa;color:#1b304c}
#finishPhase button:before{content:"";display:inline-block;width:10px;height:10px;margin-right:6px;border:1px solid #a7b6c3;border-radius:50%;background:#e1e8f2}
#finishPhase #eclipse:before{background:#222835;border-color:#c5a762}
@media(max-width:650px){
 .comparison h1{margin:0}#frontModes{order:3;width:100%}#frontModes button{flex:1;padding:5px 2px;font-size:12px}
 #openMachine span{display:none}#openMachine{padding:1px 4px;font-size:15px;line-height:1}
 #styleMachine{padding:3px 21px 3px 5px;background-position:right 6px center;background-size:10px 7px;font-size:11px}.instructions{font-size:12px}
}
@media(max-width:350px){figcaption:has(#styleMachine:not([hidden])){padding-inline:3px;gap:2px}}
.empty{position:absolute;inset:0;display:grid;place-content:center;text-align:center;padding:25px;color:#617080}.empty b{font-size:19px;color:#273b52;margin-bottom:6px}
aside{padding:18px 19px;display:flex;flex-direction:column;justify-content:space-between;gap:14px}
h2,h3{margin:0;font-size:17px}h3{font-size:14px}.metric{width:100%;text-align:left;padding:12px;border:1px solid transparent;border-radius:8px;display:block;font-weight:400;background:#f6f7f9}
.metric[aria-pressed=true]{background:#fff7f1;border-color:#ff9f79}.metric h3{margin-bottom:5px}.datum{font:bold 21px ui-monospace,Menlo,monospace;letter-spacing:-1px}
.metric p{font-size:12px;color:#536277}.metric strong{font-weight:600;color:#b3441c}
#rule{font-size:13px;min-height:42px;color:#354556}footer{display:grid;grid-template-columns:1fr 1fr 1fr;gap:25px;padding:18px 22px}footer b{display:block;font-size:15px;margin-bottom:4px}
footer p{font-size:13px}.note{margin-top:13px;font-size:12px;color:#617080}.group{display:flex;gap:6px;flex-wrap:wrap}
dialog{max-width:min(95vw,1320px);padding:16px;border:0;border-radius:12px;color:inherit}dialog::backdrop{background:#06111dbf}
#editor{position:relative;margin:10px auto;cursor:crosshair;width:max-content;background:#eceff2}#editor img{display:block;max-width:88vw;max-height:69vh;user-select:none;-webkit-user-drag:none}
.point{width:11px;height:11px;border:2px solid white;box-shadow:0 0 0 1px #202b39;border-radius:50%;position:absolute;transform:translate(-50%,-50%);background:#ff5425;pointer-events:none}
#next{color:#bb3b13;font-weight:650}#warning{font-size:12px;color:#b73318}
[hidden]{display:none!important}
@media(max-width:1000px){.content{grid-template-columns:1fr 1fr}aside{grid-column:1/-1;display:grid;grid-template-columns:repeat(3,1fr)}aside>.line,#rule{grid-column:1/-1;min-height:auto}.frame{height:56vw}}
@media(max-width:650px){header small{display:none}header>div{height:54px}main{padding-top:18px}.content{gap:7px;margin-top:14px}.frame{height:64vw}figcaption{padding:8px 6px;gap:4px;font-size:12px}.tag{font-size:10px;padding:2px 4px}
aside{padding:12px;gap:8px;display:flex}.metric{padding:9px 11px}.metric h3{margin-bottom:3px}.datum{font-size:18px}footer{grid-template-columns:1fr;gap:13px;padding:14px}
.line{flex-wrap:wrap;gap:7px}.group{gap:4px}button{padding:6px 9px}#editor img{max-width:83vw}h2{font-size:16px}}
.toolbar{background:white;border:1px solid #dce0e6;border-radius:12px;padding:12px 15px;margin:0 0 14px;display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:10px}
.picker{display:flex;align-items:center;gap:10px;min-width:0;font-weight:650;white-space:nowrap}
select,input,textarea{background:#fff;border:1px solid #cdd5df;border-radius:6px;color:#19222c;padding:8px 10px;font:inherit;min-width:0;width:100%}
select{cursor:pointer;width:clamp(160px,21vw,280px);padding-block:7px;font-weight:650;text-overflow:ellipsis}
@media(forced-colors:none){select{appearance:none;background:var(--select-background);padding-right:30px}}
.picker .tag{font-weight:500}.accent{color:#c34314;background:#fff4ec;border-color:#ffcfb8}
#notice{color:#a7350c;margin:-10px 0 16px;font-size:13px}#notice:empty,#profileError:empty{display:none}
#design{position:absolute;inset:0;padding:clamp(15px,2vw,28px);overflow:auto;background:linear-gradient(130deg,#f4f7fb,#fff)}
#design h2{font-size:clamp(18px,2vw,27px);line-height:1.35;margin-bottom:10px}#design h3{padding-top:18px;margin-top:18px;border-top:1px solid #dce2e9}
#design p,#design h2,footer p{overflow-wrap:anywhere;white-space:pre-wrap}#design p{margin-top:5px}
#design p:last-child{font-size:12px}#profileEditor{padding:0;width:min(94vw,770px);max-height:92vh}
#profileForm{font-size:13px}#profileForm .top,#profileForm .bottom{position:sticky;z-index:2;background:white;padding:14px 22px}
#profileForm .top{border-bottom:1px solid #e1e6ed;top:0}#profileForm .bottom{border-top:1px solid #e1e6ed;bottom:0}
#profileForm .bottom p{flex:1;min-width:140px}#profileError{font-weight:600;color:#b73614;margin-bottom:6px}
.fields{padding:17px 22px;display:grid;grid-template-columns:1fr 1fr;gap:12px 16px}
.fields label{display:grid;gap:5px;align-content:start;font-weight:600;min-width:0}.fields input,.fields textarea{font-weight:400;font-size:14px}
.fields textarea{resize:vertical;min-height:68px}.fullRow{grid-column:1/-1}
.fields input:read-only,.fields textarea:read-only{background:#f5f7fa;color:#44505f}
#dimensions{border-top:1px solid #e1e6ed;padding-top:13px;display:grid;gap:8px}
#dimensions div{display:grid;grid-template-columns:minmax(145px,1fr) minmax(0,.6fr) auto minmax(0,.6fr);align-items:center;gap:9px}
#dimensions input{padding:6px 10px}
@media(max-width:650px){
 .toolbar{padding:10px;margin-bottom:14px}.picker{width:100%;gap:7px}.picker select{flex:1}
 .toolbar .group{display:grid;grid-template-columns:repeat(6,1fr);width:100%;gap:6px}.toolbar button{grid-column:span 2;padding:6px 2px;font-size:12px}
 #importStyle,#exportStyle{grid-column:span 3}.empty{font-size:12px;padding:11px}.empty b{font-size:15px}
 #design{padding:11px}#design p,#design h3{font-size:12px}#design h3{margin-top:12px;padding-top:9px}
 #profileForm .top,#profileForm .bottom{padding:10px 13px}.fields{padding:12px 13px;grid-template-columns:minmax(0,1fr);gap:10px}
 #dimensions div{grid-template-columns:1fr auto 1fr;gap:3px 6px}#dimensions span{grid-column:1/-1}
}

@media(max-width:650px){
  header>div{height:51px}header b{font-size:15px}.toolbar{margin:0 0 10px}
  .toolbar .group #brief{grid-column:1/-1}
  .content{margin-top:10px}.line p{font-size:12px}
}
</style>
<header><div>
 <nav id="studioTabs" aria-label="创作平台">
  ${machines.length?'<button id="hangarTab">机库</button>':''}
  <button id="stylesTab" aria-controls="stylePage">风格</button>
  <button id="worldsTab" aria-controls="worldPage">世界观</button>
 </nav>
 <small id="machineName"></small>
 <div class="group"><button id="choose">载入正视图</button><button id="styleClose" aria-label="返回机体" title="返回机体" autofocus>×</button></div>
</div></header>
<input hidden id="file" type="file" accept="image/png,image/jpeg,image/webp">
<main id="stylePage">
<section class="toolbar" aria-label="风格库">
<label class="picker">风格<select id="styleSelect"></select><span class="tag" id="profileTag"></span></label>
<label class="picker">世界观<select id="worldSelect" title="可选，加入设定提示词"></select></label>
<div class="group"><button id="newStyle" class="accent">＋ 新建风格</button><button id="forkStyle">复制为新风格</button><button id="editStyle">查看规则</button><button id="importStyle">导入 JSON</button><button id="exportStyle">导出 JSON</button><button id="brief" class="primary">导出设定提示词</button>
<input id="profileFile" type="file" accept=".json,application/json" hidden></div>
</section>
<p id="notice" role="status"></p>
<div class="line comparison"><h1>正视造型对照</h1>
<div id="frontModes" role="group" aria-label="正视图来源"><button id="styleModels">风格机体</button><button id="tryStyle">本机试装</button><button id="modelFront">本机原样</button><button id="fileFront" hidden>载入图</button></div>
<div id="finishPhase" role="group" aria-label="试装材质" hidden>试装材质<button id="porcelain">常态白瓷</button><button id="eclipse">日食玄黑</button></div>
<div class="group"><button id="lines">隐藏测量线</button><button id="markPoints" hidden>重新标点</button></div></div>
<p class="instructions"><span id="previewHint" aria-live="polite"></span><span id="lineHint">点选比例可切换测量线。<b style="color:#c7441e">橙线</b>量第一项，<b style="color:#165cbb">蓝线</b>量第二项。</span></p>
<section class="content">
<figure><figcaption><span class="tag" id="refTag">风格</span><span id="refTitle" class="name"></span></figcaption><div class="frame" id="ref">
<div id="design"><h2></h2><p id="summary"></p><h3>轮廓与比例</h3><p id="shape"></p><h3>避免的特征</h3><p id="avoid"></p><p id="referencePath"></p></div></div></figure>
<figure><figcaption><span class="tag" id="frontTag">正视</span><span class="name" id="target"></span><select id="styleMachine" aria-label="选择同风格机体" hidden></select><a id="openMachine" target="_blank" rel="noopener" hidden><span>打开工作台 </span>↗</a></figcaption>
<div class="frame" id="candidate"><img alt="机体正视图" hidden><svg aria-hidden="true"></svg><div class="empty"><b>暂无对应机体</b><button id="tryEmpty" class="accent">用本机试装</button></div></div></figure>
<aside><div class="line"><h2>造型比例</h2><button id="copy">复制测量记录</button></div>
<button class="metric"></button><button class="metric"></button><button class="metric"></button><p id="rule" aria-live="polite"></p></aside>
</section>
<footer>
<div><b>01　面部与传感器</b><p id="faceNote"></p></div>
<div><b>02　装甲与分件</b><p id="armorNote"></p></div>
<div><b>03　材质与色彩</b><p id="finishNote"></p></div>
</footer>
<p class="note">「风格机体」按登记风格展示机体。「本机试装」可预览材质。内置风格保留本机比例，自定义风格可另设比例范围。读数对应图中机体，可重新标点。自定义风格保存在此浏览器，换设备请导出 JSON。</p>
</main>
${worldPage}
<dialog id="profileEditor" aria-labelledby="profileTitle">
<form id="profileForm">
<div class="line top"><h2 id="profileTitle"></h2><button id="cancelProfile" type="button">取消</button></div>
<div class="fields">
<label>风格名称<input name="name" placeholder="例如　圆壳" required></label>
<label>风格 ID<input name="id" placeholder="例如　round" autocomplete="off" required></label>
<p class="fullRow">名称最多 40 个字。ID 用 2–32 个小写英文字母、数字或短横线，以字母开头。</p>
<label class="fullRow">风格概述<input name="description" placeholder="一句话概括这个系列的辨识特征"></label>
<label>轮廓与比例<textarea name="silhouette" rows="3" placeholder="头冠、肩线、四肢和站姿"></textarea></label>
<label>面部与传感器<textarea name="face" rows="3" placeholder="传感器形状、面罩和表情"></textarea></label>
<label>装甲与分件<textarea name="armor" rows="3" placeholder="体块关系、关节开合和分件方式"></textarea></label>
<label>材质与色彩<textarea name="finish" rows="3" placeholder="表面光泽、颜色分布和细节密度"></textarea></label>
<label class="fullRow">避免的特征（可选）<textarea name="avoid" rows="2" placeholder="列出容易让风格偏离的元素"></textarea></label>
<label class="fullRow">参考图路径（可选）<input name="reference" placeholder="项目内的相对路径，例如 references/round.png"></label>
<p class="fullRow">路径随配置导出，页面不读取该文件。复制风格时会清空参考图路径。</p>
<div class="fullRow" id="dimensions">
<h3>正视比例的建议范围</h3><p>每项填下限和上限。两端均留空时不限制该比例。</p>
</div>
</div>
<div class="bottom"><p role="alert" id="profileError"></p><div class="line"><p id="profileHint"></p><button type="button" class="accent" id="copyPreset">复制为新风格</button><button class="primary" type="submit" id="saveStyle">保存风格</button></div></div>
</form>
</dialog>
<dialog id="dialog"><div class="line"><h2>标记正视图</h2><button id="cancel">取消</button></div><p id="next"></p>
<div id="editor"><img id="full" alt="待测原图"></div><div class="line"><span id="warning" role="alert"></span><div class="group"><button id="back">撤回一点</button><button class="primary" id="finish">应用测量</button></div></div></dialog>
`
const $=selector=>ui.querySelector(selector)
let original,current,preview,candidate,uploaded,active=0,show=true,draft
let view='styleModels',eclipse=false
const ownStyle=canonicalStyleId(spec.style||defaultStyle)
const machinePicker=$('#styleMachine')
const catalog=machines.length?machines:[{...spec,style:ownStyle}]
const fronts=new Map()
const previews=new Map()
$('#machineName').textContent=spec.id+' · '+spec.name
const rules=[
 ['肩甲外宽 ÷ 含耳头宽','shoulders','头宽包含耳舱，排除天线。肩宽取肩甲外缘，排除前臂和背包。','可外扩肩甲或收窄耳舱。','可缩短外侧肩甲或加宽耳舱。'],
 ['头壳高度 ÷ 整机全高','head','全高包含最高附件。头壳从实体盔顶量到下颌，排除天线和颈圈。','可加高盔壳，或缩短躯干与腿部。','可收短下半脸，检查颈圈是否计入。'],
 ['双足外缘跨度 ÷ 肩甲外宽','stance','按两只鞋底最外侧测量。先检查髋、膝、踝是否形成稳定支撑。','可外移髋、膝、踝落点。肩宽调整后再量一次。','可略收站距或调整肩宽。']
]
function values({p}){
 const len=(i,k)=>p[i+1][k]-p[i][k]
 return [len(6,0)/len(4,0),len(2,1)/len(0,1),len(8,0)/len(6,0)]
}
const fmt=(v,i)=>i===1?Math.round(v*100)+'%':v.toFixed(2)
const formatBound=(v,i)=>i===1?Number((v*100).toFixed(3))+'%':v.toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:5,useGrouping:false})
const range=i=>profile.ranges[rules[i][1]]?.map(v=>formatBound(v,i)).join('–')||'不限'
function annotate(model){
 const frame=$('#candidate'),img=frame.querySelector('img'),svg=frame.querySelector('svg')
 svg.replaceChildren()
 img.hidden=!model
 if(!model){img.removeAttribute('src');return}
 if(img.getAttribute('src')!==model.src){img.onload=render; img.setAttribute('src',model.src)}
 img.hidden=!img.complete||!img.naturalWidth
 if(img.hidden)return
 const {p}=model,w=frame.clientWidth,h=frame.clientHeight
 if(!p){
   Object.assign(img.style,{width:'100%',height:'100%',top:'0',left:'0',objectFit:'contain'})
   return
 }
 const width=Math.max(...p.map(a=>a[0]))-Math.min(...p.map(a=>a[0]))
 const scale=Math.min(.89*h/(p[1][1]-p[0][1]),.86*w/width)
 const x0=w/2-scale*(p[6][0]+p[7][0])/2,y0=h/2-scale*(p[1][1]+p[0][1])/2
 Object.assign(img.style,{width:scale*img.naturalWidth+'px',height:scale*img.naturalHeight+'px',top:y0+'px',left:x0+'px'})
 if(!show)return
 const xy=p.map(([x,y])=>[x0+x*scale,y0+y*scale])
 function draw(i,k,axis,color){
   const a=xy[i],b=xy[i+1],q=1-k
   const proj=point=>k?[axis,point[k]]:[point[k],axis]
   const path=(a,b)=>'M'+a.join(' ')+'L'+b.join(' ')
   const tick=a=>{const b=proj(a),c=proj(a);b[q]-=5;c[q]+=5;return path(b,c)}
   const points=[a,b].map(([x,y])=>'<circle cx="'+x+'" cy="'+y+'" r="3.2" fill="'+color+'" stroke="white" stroke-width="1.2"/>').join('')
   svg.insertAdjacentHTML('beforeend','<g stroke="'+color+'" fill="none"><path stroke-dasharray="3 3" d="'+path(a,proj(a))+path(b,proj(b))+'"/><path stroke-width="2" d="'+path(proj(a),proj(b))+tick(a)+tick(b)+'"/>'+points+'</g>')
 }
 if(active===1){draw(0,1,w*.91,'#1363c6');draw(2,1,w*.10,'#db4113')}
 else {draw(6,0,h*.47,active===0?'#db4113':'#1363c6');if(active===0)draw(4,0,h*.036,'#1363c6');else draw(8,0,h*.97,'#db4113')}
}
function setView(next){
 view=next
 $('#finishPhase').hidden=view!=='tryStyle'||picker.value!=='aureon'
 $('#porcelain').setAttribute('aria-pressed',!eclipse)
 $('#eclipse').setAttribute('aria-pressed',eclipse)
 const model=catalog.find(m=>m.id===machinePicker.value)
 const otherMachine=view==='styleModels'&&model&&model.id!==spec.id
 const usePicker=view==='styleModels'&&machinePicker.options.length>1
 for(const button of ui.querySelectorAll('#frontModes button'))button.setAttribute('aria-pressed',button.id===view)
 $('#fileFront').hidden=!uploaded
 machinePicker.hidden=!usePicker
 $('#target').hidden=usePicker
 const link=$('#openMachine')
 link.hidden=!otherMachine
 link.removeAttribute('href')
 if(otherMachine){
   if(!fronts.has(model.id))fronts.set(model.id,{...model.front,name:model.id+' '+model.name,id:model.id,auto:true})
   candidate=fronts.get(model.id)
   link.href=model.url
   link.title='打开'+candidate.name+'的三维工作台'
   link.setAttribute('aria-label',link.title)
 }else if(view==='styleModels')candidate=machinePicker.value===spec.id?current:null
 else if(view==='fileFront')candidate=uploaded
 else if(view==='tryStyle'){
   if(!preview){
     const settings=previewSettings(profile,original,options,picker.value,eclipse)
     if(settings){
       preview=captureFront(options,settings)
       if(presets.has(picker.value))previews.set(previewKey(),preview)
     }
   }
   candidate=preview||current
 }else candidate=current
 const hint=$('#previewHint')
 if(view==='fileFront')hint.textContent='使用载入图和手工标点。'
 else if(view==='tryStyle')hint.textContent=preview?'正在用'+spec.name+'试装'+profile.name+(picker.value==='aureon'?(eclipse?' · 日食过载':' · 常态')+'，仅预览材质':'')+'。'
   :picker.value===ownStyle?'本机已采用该风格，显示当前涂装。':'此风格暂无可预览的参数，显示当前机体。'
 else if(view==='modelFront')hint.textContent='按本机当前涂装对照所选风格。'
 else if(!candidate)hint.textContent=machines.length?'机库中还没有采用该风格的机体。':'单机版仅包含'+spec.name+'。其他机体可在机库版查看。'
 else hint.textContent=(usePicker?'点击机体名称可切换同风格机体。':'')+(otherMachine?'显示出厂涂装。':'显示本机当前涂装。')
 render()
}
function render(){
 $('#candidate .empty').hidden=!!candidate
 $('#tryEmpty').hidden=!!candidate||!previewSettings(profile,original,options,picker.value)
 const showingPreview=view==='tryStyle'&&!!preview
 $('#candidate').classList.toggle('mesh',!!candidate&&!candidate.file)
 $('#frontTag').textContent=showingPreview?'试装':candidate?.file?'载入':!candidate?'风格':candidate===current?'本机':'机库'
 $('#target').textContent=candidate?.name||profile.name
 $('#target').dataset.style=showingPreview?' · '+profile.name:''
 $('#candidate img').alt=(candidate?.name||'候选机体')+(showingPreview?' · '+profile.name+'预览':'正视图')
 $('#markPoints').hidden=!candidate
 $('#markPoints').textContent=candidate?.p?'重新标点':'手动标点'
 $('#refTitle').textContent=profile.id
 $('#design h2').textContent=profile.name
 $('#summary').textContent=profile.description||'待补充风格概述'
 $('#shape').textContent=profile.silhouette||'待补充轮廓与比例'
 $('#avoid').textContent=profile.avoid||'未指定'
 $('#referencePath').textContent=profile.reference?'参考图路径　'+profile.reference:''
 for(const key of ['face','armor','finish']) $('#'+key+'Note').textContent=profile[key]||'待补充'
 $('#copy').disabled=!candidate?.p
 $('#lines').disabled=$('#lineHint').hidden=!candidate?.p
 annotate(candidate)
 const c=candidate?.p?values(candidate):[]
 ui.querySelectorAll('.metric').forEach((b,i)=>{
  const [title,key,hint,less,more]=rules[i],v=c[i],bounds=profile.ranges[key]
  const precision=v===undefined?undefined:Number(v.toFixed(Math.max(2,...(bounds||[]).map(n=>String(n).split('.')[1]?.length||0))))
  const direction=!bounds?'不限':precision<bounds[0]?'偏低':precision>bounds[1]?'偏高':v?'范围内':''
  const context=bounds?'建议 '+range(i):'未设范围'
  b.setAttribute('aria-pressed',active===i)
  b.innerHTML='<div class="line"><h3>'+title+'</h3><strong>'+direction+'</strong></div><div class="line"><span class="datum">'+(v?fmt(v,i):'—')+'</span><p>'+context+'</p></div>'
  b.onclick=()=>{active=i;show=true;render()}
  if(active===i){
    const advice=key==='head'&&!bounds&&profile.id!=='cangxiang'
      ?' 游戏里的机甲可试试头部较大、身体紧凑的 SD 比例，俯视或远看时往往更协调。':''
    $('#rule').textContent=(direction==='偏低'?less:direction==='偏高'?more:hint)+advice
  }
 })
 $('#lines').textContent=show?'隐藏测量线':'显示测量线'
}
$('#lines').onclick=()=>{show=!show;render()}
for(const button of ui.querySelectorAll('#frontModes button'))button.onclick=()=>setView(button.id)
$('#tryEmpty').onclick=()=>setView('tryStyle')
const previewKey=()=>picker.value+(eclipse?':eclipse':'')
for(const id of ['porcelain','eclipse'])$('#'+id).onclick=()=>{
 eclipse=id==='eclipse'
 preview=previews.get(previewKey())
 setView('tryStyle')
}
machinePicker.onchange=()=>setView('styleModels')
$('#styleClose').onclick=()=>dialog.close()
$('#copy').onclick=async()=>{
 const m=candidate
 const result=[profile.name+' ('+profile.id+')',m.name+(m===preview?'　风格预览':'')+(m.auto?'　网格估算':'　正视手量'),...values(m).map((v,i)=>rules[i][0]+' '+fmt(v,i)+'，建议 '+range(i)), '原图点位 '+JSON.stringify(m.p)].join('\n')
 try{await navigator.clipboard.writeText(result);$('#copy').textContent='已复制';setTimeout(()=>$('#copy').textContent='复制测量记录',1400)}
 catch{window.prompt('复制测量记录',result)}
}
const steps=['最高点，含天线','鞋底最低点','实体盔顶，排除天线','下颌下缘，排除颈圈','画面左侧耳舱外缘','画面右侧耳舱外缘','画面左侧肩甲外缘','画面右侧肩甲外缘','画面左侧鞋底最外缘','画面右侧鞋底最外缘']
const dlg=$('#dialog'),full=$('#full')
async function start(model){
 draft={...model,p:[],auto:false}
 full.src=model.src
 try{await full.decode()}catch{alert('无法读取图片，请选择 PNG、JPEG 或 WebP');return}
 dlg.showModal();update()
}
function update(){
 const n=draft.p.length
 $('#next').textContent=n===10?'标记完成，请核对位置。':(n+1)+' / 10　请点击'+steps[n]
 $('#warning').textContent=''
 $('#finish').disabled=n!==10
 $('#back').disabled=!n
 ui.querySelectorAll('.point').forEach(p=>p.remove())
 for(const [x,y] of draft.p){
   const dot=document.createElement('i')
   dot.className='point'
   dot.style.left=100*x/full.naturalWidth+'%';dot.style.top=100*y/full.naturalHeight+'%'
   $('#editor').append(dot)
 }
}
full.onclick=e=>{
 const r=full.getBoundingClientRect(),p=draft.p,i=p.length
 if(i>=10)return
 const point=[Math.round((e.clientX-r.left)*full.naturalWidth/r.width),Math.round((e.clientY-r.top)*full.naturalHeight/r.height)]
 const k=i<4?1:0
 if(i%2&&point[k]<=p[i-1][k]){$('#warning').textContent=k?'第二点应在前一点下方':'第二点应在前一点右侧';return}
 p.push(point);update()
}
$('#back').onclick=()=>{draft.p.pop();update()}
$('#finish').onclick=()=>{
 if(draft.file)uploaded=draft
 else if(draft.id)fronts.set(draft.id,draft)
 else if(preview&&candidate===preview){
   preview=draft
   if(presets.has(picker.value))previews.set(picker.value,preview)
 }else current=draft
 dlg.close();show=true;setView(draft.file?'fileFront':view)
}
$('#cancel').onclick=()=>dlg.close()
$('#markPoints').onclick=()=>start(candidate)
$('#choose').onclick=()=>$('#file').click()
$('#file').onchange=e=>{
 const f=e.target.files[0];if(!f)return
 const reader=new FileReader()
 reader.onload=()=>start({name:f.name,src:reader.result,file:true})
 reader.readAsDataURL(f);e.target.value=''
}
// Match the CLI's editable fields. Never interpret imported text as markup or fetch its reference.
const textKeys=['id','name',...visualKeys,'avoid','reference']
const profiles=new Map()
const picker=$('#styleSelect'),profileEditor=$('#profileEditor'),form=$('#profileForm')
const field=key=>form.elements.namedItem(key)
let profile,mode
const validate=validateProfile
const keyFor=id=>'mechaidoll_style_v1_'+id
function remember(item){
 try{localStorage.setItem(keyFor(item.id),JSON.stringify(item));return '已保存到本浏览器，可导出 JSON 备份。'}
 catch{return '浏览器无法保存，请在关闭前导出 JSON。'}
}
function selectProfile(id,message=''){
 profile=profiles.get(id)
 const preset=presets.has(id)
 picker.replaceChildren(...Array.from(profiles,([key,p])=>new Option(p.name+' · '+p.id+(key!==p.id?'（自定义）':''),key)))
 picker.value=id
 $('#profileTag').textContent=(preset?'预设':'自定义')+(ready(profile)?'':' · 草稿')
 $('#editStyle').textContent=preset?'查看规则':'编辑风格'
 $('#notice').textContent=message||(id!==profile.id?'此存档与预设 ID 重名。跨设备使用时，请先复制为新风格并更换 ID。':'')
 $('#brief').disabled=!ready(profile)
 $('#brief').title=ready(profile)?'按所选风格生成设定草稿':'先补全概述与四项造型说明'
 eclipse=false
 preview=previews.get(previewKey())
 const group=catalog.filter(m=>canonicalStyleId(m.style)===id)
 machinePicker.replaceChildren(...group.map(m=>new Option(m.id+' '+m.name,m.id)))
 if(group.some(m=>m.id===spec.id))machinePicker.value=spec.id
 setView(view==='modelFront'?'styleModels':view)
}
for(const p of styleProfiles)profiles.set(p.id,validate(p))
const presets=new Set(profiles.keys())
// A saved custom style may predate a preset with the same ID. Only the picker
// needs a distinct key. Keep the original ID in local storage and exported JSON.
const customKey=id=>presets.has(canonicalStyleId(id))?'custom:'+id:id
function readSaved(){
 try{
  for(const k of Object.keys(localStorage).filter(k=>k.startsWith(keyFor('')))){
   try{
    const p=validate(JSON.parse(localStorage.getItem(k)))
    if(k===keyFor(p.id))profiles.set(customKey(p.id),p)
   }catch{}
  }
 }catch{}
}
for(const [title,key] of rules){
 const row=document.createElement('div')
 const label=title+(key==='head'?'（%）':'')
 row.innerHTML='<span>'+label+'</span><input aria-label="'+label+'下限" name="'+key+'0" type="number" step="any" placeholder="下限">至<input aria-label="'+label+'上限" name="'+key+'1" type="number" step="any" placeholder="上限">'
 $('#dimensions').append(row)
}
function openProfile(action,p=profile){
 mode=action
 const view=action==='view',edit=action==='edit'
 const base=action==='new'?{}:p
 $('#profileTitle').textContent={new:'新建空白风格',copy:'复制为新风格',view:'预设风格规则',edit:'编辑自定义风格'}[action]
 $('#profileError').textContent=''
 $('#profileHint').textContent=view?'预设只读。复制后可自由编辑。':'只填写名称和 ID 即可保存草稿。正式使用前请补全概述及四项设计。'
 $('#saveStyle').hidden=view
 $('#copyPreset').hidden=!view
 $('#cancelProfile').textContent=view?'关闭':'取消'
 for(const key of textKeys)field(key).value=base[key]??''
 if(action==='copy'){
   field('id').value=''
   field('name').value=[...base.name].slice(0,37).join('')+' 副本'
   field('reference').value=''
 }
 for(const [,key] of rules){
   for(let j=0;j<2;j++){
     const n=base.ranges?.[key]?.[j]
     field(key+j).value=n==null?'':key==='head'?Number((n*100).toPrecision(15)):n
   }
 }
 for(const node of form.querySelectorAll('input,textarea'))node.readOnly=view||(edit&&node.name==='id')
 profileEditor.showModal()
 profileEditor.scrollTop=0
 if(!view)field('name').focus()
}
form.onsubmit=e=>{
 e.preventDefault()
 if(mode==='view')return
 try{
  const data=Object.fromEntries(textKeys.map(k=>[k,field(k).value.trim()]))
  if(!data.reference)data.reference=null
  if(mode==='edit')data.id=profile.id
  else if(profiles.has(canonicalStyleId(data.id)))throw Error('这个 ID 已在使用，请换一个 ID。')
  data.ranges={}
  for(const [title,key] of rules){
    const raw=[field(key+'0').value,field(key+'1').value]
    if(raw.every(s=>s==='')){data.ranges[key]=null;continue}
    if(raw.some(s=>s===''))throw Error(title+'需要同时填写上下限，或同时留空。')
    data.ranges[key]=raw.map(n=>Number(n)/(key==='head'?100:1))
  }
  const saved=validate(data)
  const key=customKey(saved.id)
  profiles.set(key,saved);profileEditor.close()
  selectProfile(key,remember(saved))
 }catch(e){$('#profileError').textContent=e.message}
}
picker.onchange=()=>selectProfile(picker.value)
$('#newStyle').onclick=()=>openProfile('new')
$('#forkStyle').onclick=()=>openProfile('copy')
$('#editStyle').onclick=()=>openProfile(presets.has(picker.value)?'view':'edit')
$('#copyPreset').onclick=()=>{profileEditor.close();openProfile('copy')}
$('#cancelProfile').onclick=()=>profileEditor.close()
$('#importStyle').onclick=()=>$('#profileFile').click()
$('#profileFile').onchange=async e=>{
 const file=e.target.files[0];if(!file)return
 e.target.value=''
 try{
  if(file.size>256*1024)throw Error('风格 JSON 不能超过 256 KB。')
  const p=validate(JSON.parse(await file.text()))
  if(profiles.has(canonicalStyleId(p.id)))throw Error('这个 ID 已在风格库中。请更改文件中的 ID，原风格会保留。')
  profiles.set(p.id,p)
  selectProfile(p.id,'已导入。'+remember(p))
 }catch(e){$('#notice').textContent=e instanceof SyntaxError?'文件无法解析，请选择有效的 JSON。':e.message}
}
function download(text,mime,filename){
 const link=document.createElement('a')
 link.href=URL.createObjectURL(new Blob([text],{type:mime}))
 link.download=filename
 link.click()
 setTimeout(()=>URL.revokeObjectURL(link.href),5000)
}
$('#exportStyle').onclick=()=>download(JSON.stringify(profile,null,2)+'\n','application/json',profile.id+'.json')
function switchPage(section,id){
 const world=section==='world'
 dialog.setAttribute('aria-label',world?'世界观':'造型风格')
 $('#worldPage').hidden=!world
 $('#stylePage').hidden=$('#choose').hidden=$('#machineName').hidden=world
 $('#stylesTab').setAttribute('aria-pressed',!world)
 $('#worldsTab').setAttribute('aria-pressed',world)
 if(world)worlds.show(id)
 else if(!original||id){
   // Reading a world needs no front projection. Capture it on the first style visit.
   if(!original)original=current=captureFront(options)
   if(id)view='tryStyle'
   selectProfile(id||picker.value||(profiles.has(ownStyle)?ownStyle:defaultStyle))
   if(candidate&&!candidate.p)start(candidate)
 }else render()
 options.reflectLibraryLink(section,world?id:null)
 host.scrollTop=0
}
const worlds=mountWorlds($,options,profiles,download,style=>{
 switchPage('style',style)
 $('#worldSelect').focus()
})
if(machines.length)$('#hangarTab').onclick=options.openHangar
$('#stylesTab').onclick=()=>switchPage('style')
$('#worldsTab').onclick=()=>switchPage('world')
$('#brief').onclick=()=>{
 const world=worlds.selected()
 const prompt=composePrompt(designTemplate,spec,profile,false,world&&worldBrief(world))
 download(prompt,'text/plain;charset=utf-8',spec.id+'-'+profile.id+(world?'-world-'+world.id:'')+'-Prompt.txt')
}
new ResizeObserver(()=>{if(dialog.open&&!$('#stylePage').hidden&&original)render()}).observe($('#candidate'))
return {
 reset(){
   previews.clear()
   fronts.clear()
   uploaded=original=current=candidate=preview=null
   view='styleModels'
   show=true
 },
 open(section,id){
   readSaved()
   worlds.load()
   if(!dialog.open)dialog.showModal()
   switchPage(section,id)
 }
}
}
