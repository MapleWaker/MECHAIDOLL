import {orbit} from '../templates/world-panel.js'
import {recentMachineKey} from '../templates/navigation.js'
import {en,t,initLanguage,localURL,translate} from '../templates/locale.js'
import {displayStyle,displayWorld} from '../templates/catalog-en.js'
import {makeBrief,repository,setupPrompt,submissionPrompt} from '../templates/brief.mjs'
import {workNumber} from '../templates/identity.mjs'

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
const featured=['V4-003','V4-004','V4-002','V4-001']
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
const code=(label,title)=>`<span class="code"${title?` title="${title}"`:''}>${html(label)}</span>`
function identity(m){
 const number=workNumber(m)
 return `<span class="identity">${code(m.id,t('机体 ID','Model ID'))}${number?`<span class="work-number" title="${t('作品号','Work number')}">${html(number)}</span>`:''}</span>`
}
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
 const tall=!['V4-003','V4-004'].includes(m.id)
 $('.showpiece').innerHTML=`<span class="bigtype" style="--letters:${m.latin.length}">${m.latin}</span>${scene}
 <div class="model"><img class="${tall?'tall':''}" src="${m.cover}" alt="${t(m.name+'三维机体','3D model of '+m.latin)}"></div>
 <div class="hero-label">${identity(m)}<div><strong style="--letters:${nameOf(m).length}">${nameOf(m)}</strong><span>${partCount(m)}</span></div>
 ${link(m,openWorkbench)}</div>`
 $('.steps').innerHTML=covers.length>6?`${active+1} / ${covers.length}`:covers.map((item,n)=>`<i class="${n===active?'on':''}"></i>`).join('')
}
function home(){
 const prior=last(), facet=profile('facet')??styles[0], world=setting('aureon')??worlds[0]
 const sample=facet&&(fleet.find(m=>m.id==='V4-001'&&m.style===facet.id)??fleet.find(m=>m.style===facet.id))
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
 const hint=t('搜索作品号、作者、机体 ID 或名称','Work number, creator, ID or name')
 main.innerHTML=headline(hangarTitle,t(`共 ${fleet.length} 台原创机体`,`${fleet.length} original designs`)+group,
   `<label class="catalog-search">${icon('search')}<input type="search" id="machineSearch" placeholder="${hint}" aria-label="${hint}" autocomplete="off" spellcheck="false"></label>`)+
 `<p role="status" class="search-result" hidden></p>
 <div class="fleet">${fleet.map(m=>`<article class="tile">
 <a class="view" href="${localURL(m.url)}" data-machine="${m.id}"><img src="${m.image}" alt="${nameOf(m)}"></a>
 <div class="tilebody">${identity(m)}<h2>${en?m.latin:`${m.name} <em>${m.latin}</em>`}</h2><p>${m.height} mm · ${partCount(m)}</p>
 ${m.derivedFrom?`<p class="origin">${t('源自','Derived from')} ${html(m.derivedFrom)}</p>`:''}
 <div class="row">${link(m,openWorkbench,'','action')}
 ${m.assembly?link(m,t('实体装配','Assembly'),'?assembly='+m.assembly,'smallbtn'):m.motion?link(m,t('动作试玩','Motion'),'#motion','smallbtn'):''}</div></div></article>`).join('')}</div>`
 const input=$('#machineSearch'), status=$('.search-result')
 const cards=$('.fleet').children
 const entries=fleet.map(m=>({name:[m.id,m.name,m.latin].join(' ').normalize('NFKC').toLowerCase(),number:workNumber(m)}))
 input.oninput=()=>{
   const query=input.value.normalize('NFKC').trim().toLowerCase()
   const prefix=query.replace(/^@/,'')
   const byCreator=query.startsWith('@')||prefix.indexOf('/')>0
   let matches=0
   entries.forEach(({name,number},i)=>{
     const match=byCreator?number&&number.startsWith(prefix):name.includes(query)||number.includes(query)
     cards[i].hidden=!match
     if(match)matches++
   })
   status.hidden=!query
   status.textContent=matches?t(`找到 ${matches} 台机体`,`${matches} of ${fleet.length} designs`):
     t('没有匹配的机体。试试其他名称或编号。','No matching designs. Try a different name or ID.')
 }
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
 const gyrfalcon=machine('V4-001')
 const assembly=new URLSearchParams(location.search).get('assembly')
 if(gyrfalcon&&(/^#(?:motion(?:\?|$)|battle$|flight$)/.test(location.hash)||(gyrfalcon.assembly&&assembly===gyrfalcon.assembly))){
   location.replace(gyrfalcon.url+location.search+location.hash)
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
 // Skip rendering the home page and loading its fonts on direct workbench routes.
 $('#platform').hidden=false
 document.title=$('h1').textContent+' · MECHAIDOLL'
 window.scrollTo(0,0)
}
function pop(title,body){
 sheet.innerHTML=`<div class="row"><h2 id="dialogtitle">${title}</h2><button aria-label="${t('关闭','Close')}" id="close">${icon('x')}</button></div>${body}`
 $('#close').onclick=()=>sheet.close()
 sheet.showModal()
 sheet.scrollTop=0
}
const repoLink=`<a class="resource" href="${repository}" target="_blank" rel="noopener noreferrer">github.com/MapleWaker/MECHAIDOLL${arrow}</a>`
const steps=items=>`<ol class="route">${items.map(([title,body])=>`<li><h3>${title}</h3><p>${body}</p></li>`).join('')}</ol>`
const copyLabel=label=>icon('copy')+' '+label
async function copyPrompt(button,field){
 const value=field.value
 try{
  await navigator.clipboard.writeText(value)
  if(value===field.value)button.innerHTML=icon('check')+t(' 已复制，粘贴给 Agent',' Copied. Paste into your agent.')
 }catch{
  const details=field.closest('details')
  if(details)details.open=true
  field.focus()
  field.select()
  button.textContent=t('请手动复制选中的文字','Copy the selected text')
 }
}

function guide(){
 const prompt=(id,label,value)=>`<button class="smallbtn" id="${id}" aria-live="polite">${copyLabel(label)}</button>
   <details><summary>${t('查看提示词','View prompt')}</summary><textarea rows="5" readonly aria-label="${label}">${html(value)}</textarea></details>`
 pop(t('创作指南','Creator guide'),`<div class="guide">
 <p class="lead">${t('把提示词发给能操作本地文件和终端的 Agent。你和项目维护者使用同一套创作工具。','Paste a prompt into an AI agent with file and terminal access. You’ll use the same tools as the project maintainer.')}</p>
 <section><h3>${t('有想法就开始','Start with an idea')}</h3>
 <p>${t('描述机体、风格或世界观，复制一次提示词就够了。Agent 会准备环境，自动生成新机体的 ID。你选定概念图后，Agent 再建模并发回试玩链接。','Describe a mecha, style or world. Your agent handles setup and generates a model ID for each new mecha. Choose a concept before your agent builds the model and sends a preview link.')}</p>
 <button class="black" id="guideStart">${t('开始创作','Create')} ${icon('arrow-right')}</button></section>
 <section><h3>${t('只想先试试本地机库？','Want to explore the hangar first?')}</h3>
 <p>${t('让 Agent 安装依赖，打开完整机库。已有项目会直接复用。','Your agent installs missing dependencies and starts the full hangar, reusing your project if available.')}</p>
 ${prompt('copySetup',t('复制环境提示词','Copy setup prompt'),setupPrompt(en))}</section>
 <section><h3>${t('申请官网收录（可选）','Submit to the site (optional)')}</h3>
 <p>${t('想公开作品时，把投稿提示词发给同一个 Agent。投稿机体时，Agent 会确认公开署名，检查作品号是否重复，再提交公开的 PR 并返回链接。主仓库维护者决定是否合并和发布。','When you’re ready to share, send this prompt to the same agent. For mecha, it verifies the public credit and checks for duplicate work numbers. It opens a public pull request and sends you the link. The upstream maintainer reviews, merges and publishes accepted work.')}</p>
 ${prompt('copySubmission',t('复制投稿提示词','Copy submission prompt'),submissionPrompt(en))}</section>
 <div class="project">${icon('git-branch')}${repoLink}</div></div>`)
 $('#guideStart').onclick=()=>{sheet.close();brief()}
 const actions=[...sheet.querySelectorAll('.smallbtn')].map(button=>[button,button.innerHTML])
 for(const [button] of actions){
  button.onclick=()=>{
   for(const [other,label] of actions)other.innerHTML=label
   copyPrompt(button,button.parentElement.querySelector('textarea'))
  }
 }
}

function creationSteps(kind,mode){
 const machine=kind==='machine'
 const next=machine?t('Agent 会给出几版概念图。选定一版后，再让它建模。','Review the concept images and pick one before your agent starts modeling.'):
  t('Agent 会生成独立的 JSON 文件和示例提示词。','Your agent creates a standalone JSON file and a sample prompt.')
 const preview=machine?(mode==='revise'?t('打开 Agent 发来的工作台链接，检查保留项和原涂装。','Follow the workbench link to check the parts you kept and try saved paint.'):
   t('打开 Agent 发来的机库链接，拆解、换色，试试关节动作。','Follow the hangar link to explore parts, paint and motion.')):
   t('在工作台的「'+(kind==='style'?'风格':'世界观')+'」中选择「导入 JSON」继续编辑。','Choose Import JSON in the '+(kind==='style'?'Styles':'Worlds')+' panel to keep editing.')
 return steps([
  [t('把提示词发给 Agent','Send the prompt'),t('Agent 会找到或下载项目，按内置 Skill 准备环境。','Your agent finds or installs the project and follows its Skill to set up your environment.')],
  [machine?t('选定概念图','Choose a concept'):t('检查档案','Review the profile'),next],
  [t('在本地预览','Preview locally'),preview]
 ])
}
function brief(use={}){
 const kinds=['machine','style','world']
 const initialKind=kinds.indexOf(use.create??'machine')
 const options=(list,selected)=>list.map(s=>`<option value="${s.id}" ${s.id===selected?'selected':''}>${html(s.name)}</option>`).join('')
 const prior=last()??covers[active]
 const sources=fleet.map(m=>({id:m.id,name:[m.id,nameOf(m),workNumber(m)].filter(Boolean).join(' · ')}))
 pop(t('开始创作','Create'),`<p class="lead">${t('写下想法，把提示词发给 Agent。首次使用时，Agent 会一并准备开发环境。','Describe your idea and send the prompt to your agent. It includes setup for first-time users.')}</p>
 <form class="creator"><div class="inputs">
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
 <button class="black" id="copy" type="submit" aria-live="polite"></button></div>
 <aside>
   <div id="steps"></div>
   <div class="result" hidden>
    <div class="row"><label for="out">${t('提示词预览','Prompt preview')}</label><button type="button" class="smallbtn" id="download">${icon('download')} ${t('导出 TXT','Download TXT')}</button></div>
    <textarea id="out" rows="8" readonly></textarea>
   </div>
   <p class="help">${t('作品默认留在本地。想申请官网收录时，可在「创作指南」复制投稿提示词。','Your work stays local. To submit it to the site later, copy the submission prompt from Guide.')}</p>
   <div class="project">${icon('git-branch')}${repoLink}</div>
 </aside>
 </form>`)
 const f=sheet.querySelector('form'),idea=$('#idea'),result=$('.result'),out=$('#out')
 const mode=$('#mode'),copy=$('#copy'),download=$('#download')
 const hints={
   new:t('Agent 会在本地自动生成机体 ID。','Your agent generates a new model ID locally.'),
   revise:t('沿用原机体 ID 和已有作品号，选稿前保留原机。','Keep the model ID and any existing work number. The original stays intact until you choose a concept.'),
   variant:t('Agent 会生成新机体 ID 并记录来源，原机保持不变。','Your agent generates a new model ID and records the source. The original stays intact.')
 }
 const update=()=>{
   const kind=kinds[+f.elements.kind.value]
   const isMachine=kind==='machine'
   idea.placeholder=[
     t('例如，设计一台在潮间带勘察礁石的轻型机甲。','A lightweight mecha that surveys reefs at low tide.'),
     t('例如，从竹编器物中提炼一种轻质装甲风格。','Light armor inspired by woven bamboo baskets.'),
     t('例如，一座追随季风迁徙的城市，只有机甲能穿过风墙。','A city that follows the monsoon. Only mecha can cross the wall of wind.')
   ][+f.elements.kind.value]
   idea.setCustomValidity('')
   $('#machineFields').hidden=$('#profiles').hidden=!isMachine
   $('#sourceField').hidden=$('#keepField').hidden=!isMachine||mode.value==='new'
   const source=machine($('#source').value)
   const number=source&&workNumber(source)
   const longLabel=number&&mode.value!=='new'&&$('#source').selectedOptions[0].textContent.length>30
   $('#idHint').textContent=(longLabel?t('作品号 '+number+'。','Work number '+number+'. '):'')+hints[mode.value]
   copy.innerHTML=copyLabel(t('复制创作提示词','Copy creation prompt'))
   result.hidden=!idea.value.trim()
   $('#steps').hidden=!result.hidden
   if(result.hidden){
     $('#steps').innerHTML=creationSteps(kind,mode.value)
     out.value=''
     return
   }
   out.value=makeBrief({kind,idea:idea.value,mode:mode.value,source,keep:$('#keep').value,
     style:profile($('#sty').value),world:setting($('#uni').value),english:en})
   const suffix=!isMachine?kind:mode.value==='new'?'new':source.id+'-'+mode.value
   download.onclick=()=>{
     const file=new Blob([out.value],{type:'text/plain;charset=utf-8'})
     const link=document.createElement('a')
     link.href=URL.createObjectURL(file)
     link.download='MECHAIDOLL-'+suffix+'-brief.txt'
     link.click()
     setTimeout(()=>URL.revokeObjectURL(link.href),1000)
   }
 }
 f.oninput=update;update()
 f.onsubmit=e=>{
   e.preventDefault()
   if(!idea.value.trim()){
     idea.setCustomValidity(t('请填写你的想法','Enter your idea'))
     return idea.reportValidity()
   }
   copyPrompt(copy,out)
 }
}
initLanguage()
translate($('#platform'),{
 '机偶工坊首页':'MECHAIDOLL home','主导航':'Main navigation','首页':'Home','机库':'Hangar','风格':'Styles','世界观':'Worlds',
 '创作指南':'Guide','开始创作':'Create','首批四台机体设计 © vv4k3r':'Original four mecha designs © vv4k3r','许可说明':'Licenses',
 '枫唤 MapleWaker':'MapleWaker','枫唤 / MapleWaker':'MapleWaker'
})
if(en)$('meta[name=description]').content='An open-source platform by MapleWaker for creating original mecha. Explore designs, styles and worlds, prepare a brief or open the 3D workbench.'
$('#guide').insertAdjacentHTML('afterbegin',icon('book-open'))
$('#repository').insertAdjacentHTML('beforeend',arrow)
$('#repository').title=repository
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
