import {orbit} from '../templates/world-panel.js'
import {recentMachineKey} from '../templates/navigation.js'

const {fleet,styles,worlds,icons}=HOME_DATA
const $=s=>document.querySelector(s), main=$('main'), sheet=$('#sheet')
const icon=k=>icons[k], count=n=>String(n).padStart(2,'0')
const machine=id=>fleet.find(x=>x.id===id), profile=id=>styles.find(x=>x.id===id)
const setting=id=>worlds.find(x=>x.id===id)
const featured=['AY-05','SF-06','DS-02','KX-07']
const covers=[...featured.map(machine).filter(Boolean),...fleet.filter(m=>!featured.includes(m.id))]
const colors={
 facet:['#e5e5e2','#575e69','#19202b','#fb5b28'],
 streamline:['#eefafa','#a3dce1','#287784','#293d50'],
 glaze:['#f6f2e9','#9badc1','#183459','#b69853'],
 qingfeng:['#cae0e7','#5a8a8c','#233b43','#b6955a'],
 cangxiang:['#617b7a','#1c353d','#ad895a','#ce4928'],
 aureon:['#fffffc','#c3cfdf','#232934','#d6b372']
}
// Imported profile text may contain markup. IDs and machine labels are validated during the build.
const html=text=>text.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
const swatch=s=>Object.hasOwn(colors,s.id)
 ? `<div class="swatch" aria-label="参考配色">${colors[s.id].map(c=>`<i style="background:${c}"></i>`).join('')}</div>`
 : '<span></span>'
const code=label=>`<span class="code">${html(label)}</span>`
const arrow=icon('arrow-up-right')
const recentKey=recentMachineKey(location.href)
function last(){
 try{return machine(localStorage.getItem(recentKey))}catch{}
}
const link=(m,label,extra='',cls='black')=>`<a class="${cls}" href="${m.url+extra}" data-machine="${m.id}">${label} ${arrow}</a>`
const headline=(title,caption,action='')=>`<div class="intro"><div><h1>${title}</h1><p>${caption}</p></div>${action}</div>`
const back=(path,name)=>`<a class="back" href="#${path}">${icon('arrow-left')} ${name}</a>`
const corner=(name,num,path)=>`<a class="corner" href="#${path}"><span>${name} <b>${count(num)}</b></span>${arrow}</a>`
const scene=`<svg class="dial" viewBox="0 0 650 580" aria-hidden="true"><g transform="translate(325 300)" fill="none" stroke="#446894" stroke-width=".9">
<circle r="231" opacity=".29"/><circle r="210" stroke-dasharray="3 8" opacity=".32"/>
<circle r="171" opacity=".23"/><circle r="244" stroke-dasharray=".9 9.75" stroke-width="7" opacity=".34"/>
<path d="M-305 0H305M0-275V256" stroke-dasharray="3 5" opacity=".36"/>
<path d="M-270 -175h18m-9 -9v18m522 -9h18m-9 -9v18M-270 135h18m-9 -9v18m522 -9h18m-9 -9v18" opacity=".7"/>
<path d="M-231 0A231 231 0 0 1 -170 -156M225 -52A231 231 0 0 0 176 -150M-225 52A231 231 0 0 0 -176 150" stroke-width="3" opacity=".32"/>
</g></svg>`
let active=0
function setCover(i){
 active=(i+covers.length)%covers.length
 const m=covers[active], s=$('.feature')
 s.dataset.model=m.id
 const tall=!['AY-05','SF-06'].includes(m.id)
 $('.showpiece').innerHTML=`<span class="bigtype">${m.latin}</span>${scene}
 <div class="model"><img class="${tall?'tall':''}" src="${m.cover}" alt="${m.name}三维机体"></div>
 <div class="hero-label"><div>${code(m.id)}<strong>${m.name}</strong><span>${m.parts} 组零件</span></div>
 ${link(m,'进入工作台')}</div>`
 $('.steps').innerHTML=covers.map((item,n)=>`<i class="${n===active?'on':''}"></i>`).join('')
}
function home(){
 const prior=last(), facet=profile('facet')??styles[0], world=setting('aureon')??worlds[0]
 const sample=facet&&(fleet.find(m=>m.id==='KX-07'&&m.style===facet.id)??fleet.find(m=>m.style===facet.id))
 main.innerHTML=headline('机偶工坊','从一台机体、一种风格，或一个故事开始创作。',prior?link(prior,icon('history')+' 继续查看 · '+prior.name,'','resume'):'')+
 `<div class="grid">
 <section class="feature card">${corner('机库',fleet.length,'hangar')}
 <div class="arrows"><button aria-label="上一台机体" id="prev">${icon('chevron-left')}</button><div class="steps"></div><button aria-label="下一台机体" id="next">${icon('chevron-right')}</button></div>
 <div class="showpiece" aria-live="polite"></div></section>
 <section class="stylecard card">${corner('风格',styles.length,'style')}
 ${facet?`<a class="slice" href="#style/${facet.id}">
 ${sample?`<img src="${sample.cover}" alt="">`:''}<div class="caption">${code(facet.id.toUpperCase())}<h2>${html(facet.name)}</h2>${swatch(facet)}
 <span class="action">查看造型规则 ${icon('arrow-right')}</span></div></a>`:emptyCard('style','风格')}</section>
 <section class="storycard card">${corner('世界观',worlds.length,'world')}
 ${world?`<a class="slice" href="#world/${world.id}">${orbit}<div class="caption">${code(world.era.split(' · ').at(-1)||world.id.toUpperCase())}<h2>${html(world.name)}</h2><p>${html(world.theme)}</p>
 <span class="action">阅读设定 ${icon('arrow-right')}</span></div></a>`:emptyCard('world','世界观')}</section>
 </div>`
 setCover(active)
 $('#prev').onclick=()=>setCover(active-1)
 $('#next').onclick=()=>setCover(active+1)
}
function emptyCard(path,label){
 return `<a class="slice" href="#${path}">${path==='world'?orbit:''}<div class="caption"><h2>构思${label}</h2>
 <span class="action">从想法开始 ${icon('arrow-right')}</span></div></a>`
}
function emptyIndex(path,label){
 return headline(label,'还没有可用的'+label+'。先写下你的想法，整理成一份创作任务。')+
   `<button class="black" data-create="${path}">创作${label} ${icon('arrow-right')}</button>`
}
function hangar(){
 const shared=fleet.every(m=>m.style===fleet[0].style)&&profile(fleet[0].style)
 const group=shared?`<a class="back" href="#style/${shared.id}">${html(shared.name)}风格 ${icon('arrow-right')}</a>`:''
 main.innerHTML=headline('机库',`共 ${fleet.length} 台原创机体。选一台进入三维工作台。`,group)+
 `<div class="fleet">${fleet.map(m=>`<article class="tile">
 <a class="view" href="${m.url}" data-machine="${m.id}"><img src="${m.image}" alt="${m.name}"></a>
 <div class="tilebody">${code(m.id)}<h2>${m.name} <em>${m.latin}</em></h2><p>${m.height} mm　·　${m.parts} 组零件</p>
 <div class="row">${link(m,'进入工作台','','action')}
 ${m.assembly?link(m,'实体装配','?assembly='+m.assembly,'smallbtn'):m.motion?link(m,'动作试玩','#motion','smallbtn'):''}</div></div></article>`).join('')}</div>`
}
function styleIndex(){
 if(!styles.length){main.innerHTML=emptyIndex('style','风格');return}
 main.innerHTML=headline('风格','用轮廓、分件和材质定义一套可以复用的造型语言。')+
 `<div class="styles">${styles.map(s=>`<a class="tile profile" href="#style/${s.id}">
 <div>${code(s.id.toUpperCase())}<h2>${html(s.name)}</h2><p>${html(s.description)}</p></div>
 <div class="row">${swatch(s)}${arrow}</div></a>`).join('')}</div>`
}
function detailBlocks(o,list){
 return `<div class="notes">${list.filter(([k])=>o[k]).map(([k,title])=>`<section><h3>${title}</h3><p>${html(o[k])}</p></section>`).join('')}</div>`
}
function related(key,id){
 const matching=fleet.filter(m=>m[key]===id)
 if(!matching.length)return ''
 return `<div class="related">关联机体<div>${matching.map(m=>link(m,m.name,'','smallbtn')).join('')}</div></div>`
}
function readStyle(s){
 main.innerHTML=back('style','全部风格')+`<div class="reading">
 <aside>${code(s.id.toUpperCase())}<h1>${html(s.name)}</h1>${swatch(s)}<p>${html(s.description)}</p>
 <button class="black" data-style="${s.id}">用这个风格创作 ${icon('arrow-right')}</button>
 ${related('style',s.id)}
 ${worlds.filter(w=>w.style===s.id).map(w=>`<a href="#world/${w.id}" class="back">关联世界观 · ${html(w.name)} ${icon('arrow-right')}</a>`).join('')}
 </aside>${detailBlocks(s,[['silhouette','轮廓与比例'],['face','面部与传感器'],['armor','装甲与分件'],['finish','材质与色彩'],['avoid','要避免的特征']])}</div>`
}
function worldIndex(){
 if(!worlds.length){main.innerHTML=emptyIndex('world','世界观');return}
 if(worlds.length===1)return readWorld(worlds[0])
 main.innerHTML=headline('世界观','从故事背景和世界规则出发，寻找机体的设计线索。')+
 `<div class="styles">${worlds.map(w=>`<a class="tile profile" href="#world/${w.id}">
 <div>${code(w.era||w.id.toUpperCase())}<h2>${html(w.name)}</h2><p>${html(w.theme)}</p></div>
 <div class="row">阅读设定 ${arrow}</div></a>`).join('')}</div>`
}
function readWorld(w){
 const style=profile(w.style)
 main.innerHTML=(worlds.length>1?back('world','全部世界观'):'')+
 `<div class="storycard banner">${orbit}<div>${code(w.era||w.id.toUpperCase())}<h1>${html(w.name)}</h1><p>${html(w.theme)}</p></div></div>
 <div class="reading"><aside><h2>世界观</h2><p>${html(w.design)}</p>
 <button class="black" data-world="${w.id}">在此世界中创作 ${icon('arrow-right')}</button>
 ${related('world',w.id)}
 ${style?`<a class="back" href="#style/${style.id}">推荐风格 · ${html(style.name)} ${icon('arrow-right')}</a>`:''}</aside>
 ${detailBlocks(w,[['premise','故事背景'],['rules','世界规则'],['factions','阵营'],['example','概念机体']])}</div>`
}
function render(){
 // Bookmarks made before the home page existed belonged to the Kestrel workbench.
 const kx=machine('KX-07')
 const assembly=new URLSearchParams(location.search).get('assembly')
 if(kx&&(/^#(?:motion(?:\?|$)|battle$|flight$)/.test(location.hash)||(kx.assembly&&assembly===kx.assembly))){
   location.replace(kx.url+location.search+location.hash)
   return
 }
 if(sheet.open)sheet.close()
 const [path,id]=location.hash.slice(1).split('/')
 const section=['hangar','style','world'].includes(path)?path:'home'
 document.querySelectorAll('nav a').forEach(a=>a.hash==='#'+section?a.setAttribute('aria-current','page'):a.removeAttribute('aria-current'))
 main.className='wrap '+section
 if(section==='hangar')hangar()
 else if(section==='style')profile(id)?readStyle(profile(id)):styleIndex()
 else if(section==='world')setting(id)?readWorld(setting(id)):worldIndex()
 else home()
 // A legacy redirect should never start rendering the home page or loading its fonts.
 $('#platform').hidden=false
 document.title=$('h1').textContent+' · MECHAIDOLL'
 window.scrollTo(0,0)
}
function pop(title,body){
 sheet.innerHTML=`<div class="row"><h2 id="dialogtitle">${title}</h2><button aria-label="关闭" id="close">${icon('x')}</button></div>${body}`
 $('#close').onclick=()=>sheet.close()
 sheet.showModal()
}
function guide(){
 pop('创作指南',`<div class="guide"><h3>从哪里开始？</h3><p>在机库看结构，在风格里比较造型规则，或从世界观出发，设计一台属于这个故事的机体。</p>
 <h3>把想法写成任务</h3><p>选择想创作的内容，写下用途或灵感。复制任务交给支持 $mechaidoll 技能的 AI 助手。风格和世界观都能独立保存为 JSON。</p>
 <h3>先选稿，再建模</h3><p>创作机体时，先对照带版号的概念图。选定造型后，再制作能拆解、能涂装的三维模型。工作台里可以查看设计图和动作。${fleet.some(m=>m.assembly)?'从机库中的「实体装配」可进入独立的装配实验。':''}</p></div>
 <button class="black" id="guideStart">开始创作 ${icon('arrow-right')}</button>`)
 $('#guideStart').onclick=()=>{sheet.close();brief()}
}
function brief(use={}){
 const initialKind=['machine','style','world'].indexOf(use.create??'machine')
 const options=(list,selected)=>list.map(s=>`<option value="${s.id}" ${s.id===selected?'selected':''}>${html(s.name)}</option>`).join('')
 pop('开始创作',`<form>
 <div class="choices">${['机体','风格','世界观'].map((x,i)=>`<label><input type="radio" name="kind" value="${i}" ${i===initialKind?'checked':''}><span>${x}</span></label>`).join('')}</div>
 <label>你的想法<textarea id="idea" rows="3" maxlength="1000" required></textarea></label>
 <div class="fields"><label>造型风格<select id="sty"><option value="">自由探索</option>${options(styles,use.style)}</select></label>
 <label>世界观<select id="uni"><option value="">不限定</option>${options(worlds,use.world)}</select></label></div>
 <div class="result" hidden><label>给 AI 助手的创作任务<textarea id="out" rows="4" readonly></textarea></label><button type="button" class="black" id="copy">${icon('copy')} 复制任务</button></div>
 <p class="help">本地整理任务，复制给支持 $mechaidoll 的助手使用。</p>
 <button class="black" type="submit">整理创作任务 ${icon('arrow-right')}</button>
 </form>`)
 const f=sheet.querySelector('form'),idea=$('#idea'),result=$('.result'),out=$('#out')
 const update=()=>{
   idea.placeholder=['例如，设计一台在潮间带勘察礁石的轻型机甲。','例如，从竹编器物中提炼一种轻质装甲风格。','例如，一座追随季风迁徙的城市，只有机甲能穿过风墙。'][+f.elements.kind.value]
   $('.fields').hidden=f.elements.kind.value!=='0'
   result.hidden=true
   f.querySelector('[type=submit]').hidden=false
 }
 f.oninput=update;update()
 f.onsubmit=e=>{
   e.preventDefault()
   if(!idea.value.trim())return idea.focus()
   const kind=+f.elements.kind.value
   const style=profile($('#sty').value)
   const world=setting($('#uni').value)
   const specs=[style?`造型风格选用「${style.name}」（${style.id}）。`:'',world?`世界观选用《${world.name}》（${world.id}）。`:''].join('')
   const task=[specs+'先展示带版号的概念图，等我选定后再做分件模型。','请提炼轮廓、面部、分件和材质规则，给出独立的风格 JSON 和示例提示词。','请梳理主题、年代、阵营与技术规则，给出独立的世界观 JSON 和示例提示词。'][kind]
   out.value='用 $mechaidoll 创作原创'+['机体','风格','世界观'][kind]+'。'+idea.value.trim()+'\n'+task
   f.querySelector('[type=submit]').hidden=true
   $('#copy').innerHTML=icon('copy')+' 复制任务'
   result.hidden=false
   result.scrollIntoView({block:'nearest'})
 }
 $('#copy').onclick=async()=>{
  try{await navigator.clipboard.writeText(out.value);$('#copy').innerHTML=icon('check')+' 已复制'}catch{out.select();$('#copy').textContent='请复制选中的文字'}
 }
}
$('#guide').insertAdjacentHTML('afterbegin',icon('book-open'))
$('#create').insertAdjacentHTML('afterbegin',icon('plus'))
$('#guide').onclick=guide
$('#create').onclick=()=>brief()
sheet.onclick=e=>{if(e.target===sheet){const r=sheet.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY>r.bottom||e.clientY<r.top)sheet.close()}}
main.addEventListener('click',e=>{
 const use=e.target.closest('[data-style],[data-world],[data-create]')
 if(use)brief(use.dataset)
})
function refreshRecent(){
 if(main.classList.contains('home')&&$('.resume')?.dataset.machine!==last()?.id)home()
}
addEventListener('hashchange',render)
addEventListener('pageshow',refreshRecent)
addEventListener('storage',refreshRecent)
render()
