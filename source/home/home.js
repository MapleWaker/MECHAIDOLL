import {orbit} from '../templates/world-panel.js'
import {recentMachineKey} from '../templates/navigation.js'
import {en,t,initLanguage,localURL,translate} from '../templates/locale.js'
import {displayStyle,displayWorld} from '../templates/catalog-en.js'
import {makeBrief} from '../templates/brief.mjs'

const {fleet,styles:rawStyles,worlds:rawWorlds,icons}=HOME_DATA
const styles=rawStyles.map(displayStyle), worlds=rawWorlds.map(displayWorld)
const $=s=>document.querySelector(s), main=$('main'), sheet=$('#sheet')
const icon=k=>icons[k], count=n=>String(n).padStart(2,'0')
const machine=id=>fleet.find(x=>x.id===id), profile=id=>styles.find(x=>x.id===id)
const setting=id=>worlds.find(x=>x.id===id)
const nameOf=m=>t(m.name,m.latin)
const openWorkbench=t('进入工作台','Open workbench')
const stylesTitle=t('风格','Styles'), worldsTitle=t('世界观','Worlds'), hangarTitle=t('机库','Hangar')
const partCount=m=>t(m.parts+' 组零件',m.parts+' part groups')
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
 ? `<div class="swatch" aria-label="${t('参考配色','Sample colors')}">${colors[s.id].map(c=>`<i style="background:${c}"></i>`).join('')}</div>`
 : '<span></span>'
const code=label=>`<span class="code">${html(label)}</span>`
const arrow=icon('arrow-up-right')
const recentKey=recentMachineKey(location.href)
function last(){
 try{return machine(localStorage.getItem(recentKey))}catch{}
}
const link=(m,label,extra='',cls='black')=>`<a class="${cls}" href="${localURL(m.url+extra)}" data-machine="${m.id}">${label} ${arrow}</a>`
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
 <div class="model"><img class="${tall?'tall':''}" src="${m.cover}" alt="${t(m.name+'三维机体','3D model of '+m.latin)}"></div>
 <div class="hero-label"><div>${code(m.id)}<strong>${nameOf(m)}</strong><span>${partCount(m)}</span></div>
 ${link(m,openWorkbench)}</div>`
 $('.steps').innerHTML=covers.map((item,n)=>`<i class="${n===active?'on':''}"></i>`).join('')
}
function home(){
 const prior=last(), facet=profile('facet')??styles[0], world=setting('aureon')??worlds[0]
 const sample=facet&&(fleet.find(m=>m.id==='KX-07'&&m.style===facet.id)??fleet.find(m=>m.style===facet.id))
 main.innerHTML=headline(t('机偶工坊','Mecha Workshop'),t('从一台机体、一种风格，或一个故事开始创作。','Start with a mecha, a style or a story.'),prior?link(prior,icon('history')+t(' 继续查看 · ',' Resume · ')+nameOf(prior),'','resume'):'')+
 `<div class="grid">
 <section class="feature card">${corner(hangarTitle,fleet.length,'hangar')}
 <div class="arrows"><button aria-label="${t('上一台机体','Previous mecha')}" id="prev">${icon('chevron-left')}</button><div class="steps"></div><button aria-label="${t('下一台机体','Next mecha')}" id="next">${icon('chevron-right')}</button></div>
 <div class="showpiece" aria-live="polite"></div></section>
 <section class="stylecard card">${corner(stylesTitle,styles.length,'style')}
 ${facet?`<a class="slice" href="#style/${facet.id}">
 ${sample?`<img src="${sample.cover}" alt="">`:''}<div class="caption">${code(facet.id.toUpperCase())}<h2>${html(facet.name)}</h2>${swatch(facet)}
 <span class="action">${t('查看造型规则','View rules')} ${icon('arrow-right')}</span></div></a>`:emptyCard('style',stylesTitle)}</section>
 <section class="storycard card">${corner(worldsTitle,worlds.length,'world')}
 ${world?`<a class="slice" href="#world/${world.id}">${orbit}<div class="caption">${code(world.era.split(' · ').at(-1)||world.id.toUpperCase())}<h2>${html(world.name)}</h2><p>${html(world.theme)}</p>
 <span class="action">${t('阅读设定','Read lore')} ${icon('arrow-right')}</span></div></a>`:emptyCard('world',worldsTitle)}</section>
 </div>`
 setCover(active)
 $('#prev').onclick=()=>setCover(active-1)
 $('#next').onclick=()=>setCover(active+1)
}
function emptyCard(path,label){
 return `<a class="slice" href="#${path}">${path==='world'?orbit:''}<div class="caption"><h2>${t('构思'+label,'New '+path)}</h2>
 <span class="action">${t('从想法开始','Get started')} ${icon('arrow-right')}</span></div></a>`
}
function emptyIndex(path,label){
 return headline(label,t('还没有可用的'+label+'。先写下你的想法，整理成一份创作任务。','No '+path+'s yet. Write a brief to get started.'))+
   `<button class="black" data-create="${path}">${t('创作'+label,'Create a '+path)} ${icon('arrow-right')}</button>`
}
function hangar(){
 const shared=fleet.every(m=>m.style===fleet[0].style)&&profile(fleet[0].style)
 const group=shared?`<a class="back" href="#style/${shared.id}">${html(shared.name)}${t('风格',' style')} ${icon('arrow-right')}</a>`:''
 main.innerHTML=headline(hangarTitle,t(`共 ${fleet.length} 台原创机体。选一台进入三维工作台。`,`Choose from ${fleet.length} original designs to open the 3D workbench.`),group)+
 `<div class="fleet">${fleet.map(m=>`<article class="tile">
 <a class="view" href="${localURL(m.url)}" data-machine="${m.id}"><img src="${m.image}" alt="${nameOf(m)}"></a>
 <div class="tilebody">${code(m.id)}<h2>${en?m.latin:`${m.name} <em>${m.latin}</em>`}</h2><p>${m.height} mm · ${partCount(m)}</p>
 <div class="row">${link(m,openWorkbench,'','action')}
 ${m.assembly?link(m,t('实体装配','Assembly'),'?assembly='+m.assembly,'smallbtn'):m.motion?link(m,t('动作试玩','Motion'),'#motion','smallbtn'):''}</div></div></article>`).join('')}</div>`
}
function styleIndex(){
 if(!styles.length){main.innerHTML=emptyIndex('style',stylesTitle);return}
 main.innerHTML=headline(stylesTitle,t('用轮廓、分件和材质定义一套可以复用的造型语言。','Define a look you can reuse through silhouettes, panel lines and materials.'))+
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
 return `<div class="related">${t('关联机体','Related mecha')}<div>${matching.map(m=>link(m,nameOf(m),'','smallbtn')).join('')}</div></div>`
}
function readStyle(s){
 main.innerHTML=back('style',t('全部风格','All styles'))+`<div class="reading">
 <aside>${code(s.id.toUpperCase())}<h1>${html(s.name)}</h1>${swatch(s)}<p>${html(s.description)}</p>
 <button class="black" data-style="${s.id}">${t('用这个风格创作','Use this style')} ${icon('arrow-right')}</button>
 ${related('style',s.id)}
 ${worlds.filter(w=>w.style===s.id).map(w=>`<a href="#world/${w.id}" class="back">${t('关联世界观','Related world')} · ${html(w.name)} ${icon('arrow-right')}</a>`).join('')}
 </aside>${detailBlocks(s,[['silhouette',t('轮廓与比例','Silhouette and proportions')],['face',t('面部与传感器','Face and sensors')],['armor',t('装甲与分件','Armor and panels')],['finish',t('材质与色彩','Materials and colors')],['avoid',t('要避免的特征','What to avoid')]])}</div>`
}
function worldIndex(){
 if(!worlds.length){main.innerHTML=emptyIndex('world',worldsTitle);return}
 if(worlds.length===1)return readWorld(worlds[0])
 main.innerHTML=headline(worldsTitle,t('从故事背景和世界规则出发，寻找机体的设计线索。','Let the story and its rules guide your design.'))+
 `<div class="styles">${worlds.map(w=>`<a class="tile profile" href="#world/${w.id}">
 <div>${code(w.era||w.id.toUpperCase())}<h2>${html(w.name)}</h2><p>${html(w.theme)}</p></div>
 <div class="row">${t('阅读设定','Read lore')} ${arrow}</div></a>`).join('')}</div>`
}
function readWorld(w){
 const style=profile(w.style)
 main.innerHTML=(worlds.length>1?back('world',t('全部世界观','All worlds')):'')+
 `<div class="storycard banner">${orbit}<div>${code(w.era||w.id.toUpperCase())}<h1>${html(w.name)}</h1><p>${html(w.theme)}</p></div></div>
 <div class="reading"><aside><h2>${t('世界观','World')}</h2><p>${html(w.design)}</p>
 <button class="black" data-world="${w.id}">${t('在此世界中创作','Create in this world')} ${icon('arrow-right')}</button>
 ${related('world',w.id)}
 ${style?`<a class="back" href="#style/${style.id}">${t('推荐风格','Suggested style')} · ${html(style.name)} ${icon('arrow-right')}</a>`:''}</aside>
 ${detailBlocks(w,[['premise',t('故事背景','Background')],['rules',t('世界规则','World rules')],['factions',t('阵营','Factions')],['example',t('概念机体','Concept mecha')]])}</div>`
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
 sheet.innerHTML=`<div class="row"><h2 id="dialogtitle">${title}</h2><button aria-label="${t('关闭','Close')}" id="close">${icon('x')}</button></div>${body}`
 $('#close').onclick=()=>sheet.close()
 sheet.showModal()
}
function guide(){
 pop(t('创作指南','Guide'),`<div class="guide">
 <h3>${t('从哪里开始？','Where to start')}</h3>
 <p>${t('在机库看结构，在风格里比较造型规则，或从世界观出发，设计一台属于这个故事的机体。','Study a design in the hangar, compare styles or choose a world and design a mecha that fits its story.')}</p>
 <h3>${t('把想法写成任务','Write a brief')}</h3>
 <p>${t('写下用途或灵感。改稿保留原编号，衍生会分配新编号。复制或下载任务，交给支持 $mechaidoll 技能的 AI 助手。风格和世界观都能独立保存为 JSON。','Describe your idea. A revision keeps the original ID. A variant gets a new one. Copy or download the brief for an AI assistant that supports $mechaidoll. You can also create a standalone style or world as JSON.')}</p>
 <h3>${t('先选稿，再建模','Choose a concept before modeling')}</h3>
 <p>${t('创作机体时，先对照带版号的概念图。选定造型后，再制作能拆解、能涂装的三维模型。工作台里可以查看设计图和动作。','Compare the numbered concepts and pick one before making a 3D model. In the workbench you can take it apart, paint it, inspect drawings and try out motions.')}${fleet.some(m=>m.assembly)?t('从机库中的「实体装配」可进入独立的装配实验。',' Choose Assembly in the hangar to try the assembly experiment.'):''}</p></div>
 <button class="black" id="guideStart">${t('开始创作','Create')} ${icon('arrow-right')}</button>`)
 $('#guideStart').onclick=()=>{sheet.close();brief()}
}
function brief(use={}){
 const kinds=['machine','style','world']
 const initialKind=kinds.indexOf(use.create??'machine')
 const options=(list,selected)=>list.map(s=>`<option value="${s.id}" ${s.id===selected?'selected':''}>${html(s.name)}</option>`).join('')
 const prior=last()??covers[active]
 const sources=fleet.map(m=>({id:m.id,name:m.id+' · '+nameOf(m)}))
 pop(t('开始创作','Create'),`<form>
 <div class="choices">${[t('机体','Mecha'),t('风格','Style'),t('世界观','World')].map((x,i)=>`<label><input type="radio" name="kind" value="${i}" ${i===initialKind?'checked':''}><span>${x}</span></label>`).join('')}</div>
 <div id="machineFields">
   <div class="fields">
     <label>${t('创作方式','Design task')}<select id="mode">
       <option value="new">${t('新建','New mecha')}</option>
       <option value="revise">${t('改稿','Revise design')}</option>
       <option value="variant">${t('衍生','Make a variant')}</option>
     </select></label>
     <label id="sourceField" hidden>${t('来源机体','Source mecha')}<select id="source">${options(sources,prior?.id)}</select></label>
   </div>
   <p id="idHint" class="help"></p>
 </div>
 <label>${t('你的想法','Your idea')}<textarea id="idea" rows="3" maxlength="1000" required></textarea></label>
 <label id="keepField" hidden>${t('保留项（选填）','Keep (optional)')}<textarea id="keep" rows="2" maxlength="500" placeholder="${t('例如，头盔的弧线和双目间距。','For example, the helmet curve and the spacing of the eyes.')}"></textarea></label>
 <div class="fields" id="profiles"><label>${t('造型风格','Style')}<select id="sty"><option value="">${t('自由探索','Explore freely')}</option>${options(styles,use.style)}</select></label>
 <label>${t('世界观','World')}<select id="uni"><option value="">${t('不限定','Any world')}</option>${options(worlds,use.world)}</select></label></div>
 <div class="result" hidden><label>${t('给 AI 助手的创作任务','Brief for your AI assistant')}<textarea id="out" rows="6" readonly></textarea></label>
   <div class="row"><button type="button" class="black" id="copy"></button><button type="button" class="smallbtn" id="download">${icon('download')} ${t('导出 TXT','Download TXT')}</button></div>
 </div>
 <p class="help">${t('本地整理任务，复制或导出后交给支持 $mechaidoll 的助手使用。','This page prepares text locally. Share the brief with an assistant that supports $mechaidoll.')}</p>
 <button class="black" type="submit">${t('整理创作任务','Prepare brief')} ${icon('arrow-right')}</button>
 </form>`)
 const f=sheet.querySelector('form'),idea=$('#idea'),result=$('.result'),out=$('#out')
 const mode=$('#mode'),submit=f.querySelector('[type=submit]'),copy=$('#copy'),download=$('#download')
 const hints={
   new:t('助手会核对并分配新编号。','The assistant will assign a new ID.'),
   revise:t('沿用来源机体的编号，选稿前保留原机。','Keep the source ID. The original stays intact until you choose a concept.'),
   variant:t('分配新编号，保留来源机体。','Use a new ID and keep the source mecha intact.')
 }
 const update=()=>{
   const isMachine=f.elements.kind.value==='0'
   idea.placeholder=[
     t('例如，设计一台在潮间带勘察礁石的轻型机甲。','A lightweight mecha that surveys reefs at low tide.'),
     t('例如，从竹编器物中提炼一种轻质装甲风格。','Light armor inspired by woven bamboo baskets.'),
     t('例如，一座追随季风迁徙的城市，只有机甲能穿过风墙。','A city that follows the monsoon. Only mecha can cross the wall of wind.')
   ][+f.elements.kind.value]
   idea.setCustomValidity('')
   $('#machineFields').hidden=$('#profiles').hidden=!isMachine
   $('#sourceField').hidden=$('#keepField').hidden=!isMachine||mode.value==='new'
   $('#idHint').textContent=hints[mode.value]
   result.hidden=true
   submit.hidden=false
 }
 f.oninput=update;update()
 f.onsubmit=e=>{
   e.preventDefault()
   if(!idea.value.trim()){
     idea.setCustomValidity(t('请填写你的想法','Enter your idea'))
     return idea.reportValidity()
   }
   const kind=kinds[+f.elements.kind.value]
   const source=machine($('#source').value)
   out.value=makeBrief({kind,idea:idea.value,mode:mode.value,source,keep:$('#keep').value,
     style:profile($('#sty').value),world:setting($('#uni').value),english:en})
   submit.hidden=true
   copy.innerHTML=icon('copy')+t(' 复制任务',' Copy brief')
   result.hidden=false
   result.scrollIntoView({block:'nearest'})
   download.onclick=()=>{
     const file=new Blob([out.value],{type:'text/plain;charset=utf-8'})
     const link=document.createElement('a')
     link.href=URL.createObjectURL(file)
     const suffix=kind!=='machine'?kind:mode.value==='new'?'new':source.id+'-'+mode.value
     link.download='MECHAIDOLL-'+suffix+'-brief.txt'
     link.click()
     setTimeout(()=>URL.revokeObjectURL(link.href),1000)
   }
 }
 copy.onclick=async()=>{
  try{await navigator.clipboard.writeText(out.value);copy.innerHTML=icon('check')+t(' 已复制',' Copied')}
  catch{out.focus();out.select();copy.textContent=t('请复制选中的文字','Copy selection')}
 }
}
initLanguage()
translate($('#platform'),{
 '机偶工坊首页':'MECHAIDOLL home','主导航':'Main navigation','首页':'Home','机库':'Hangar','风格':'Styles','世界观':'Worlds',
 '创作指南':'Guide','开始创作':'Create','机体设计 © vv4k3r':'Mecha designs © vv4k3r','许可说明':'Licenses',
 '枫唤 MapleWaker':'MapleWaker','枫唤 / MapleWaker':'MapleWaker'
})
if(en)$('meta[name=description]').content='An open-source platform by MapleWaker for creating original mecha. Explore designs, styles and worlds, prepare a brief or open the 3D workbench.'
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
