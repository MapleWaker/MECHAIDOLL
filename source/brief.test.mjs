import test from 'node:test'
import assert from 'node:assert/strict'
import {makeBrief,setupPrompt,submissionPrompt} from './templates/brief.mjs'

const options={
  kind:'machine', idea:'勘察礁石的轻型机甲', source:{id:'V4-001',name:'白隼',latin:'GYRFALCON'},
  keep:'头盔弧线', style:{id:'facet',name:'棱甲'}, world:{id:'aureon',name:'天冕纪元'}
}

test('新建任务使用所选档案，隐藏的改稿字段不进入正文',()=>{
  const text=makeBrief(options)
  assert.match(text,/\$mechaidoll.*勘察礁石.*\n.*（facet）.*（aureon）/)
  assert.match(text,/node source\/mech\.mjs id.*未使用的新机体 ID/)
  assert.match(text,/带版号的概念图.*明确选定.*选稿前不要创建或修改机体文件/)
  assert.match(text,/本地机库链接.*GLB/)
  assert.doesNotMatch(text,/V4-001|头盔弧线/)
})

test('改稿保留原机体 ID，衍生分配新 ID，未署名的来源不补写作品号',()=>{
  for (const mode of ['revise','variant']) {
    const text=makeBrief({...options,mode})
    assert.match(text,/V4-001 白隼/)
    assert.match(text,/保留头盔弧线/)
    assert.equal(text.includes('保留原机体 ID'),mode==='revise')
    assert.equal(text.includes('未使用的新机体 ID'),mode==='variant')
    assert.doesNotMatch(text,/来源作品号为|vv4k3r|undefined|null/)
    assert.throws(()=>makeBrief({...options,mode,source:undefined}),/来源机体/)
  }
  assert.throws(()=>makeBrief({...options,idea:'   '}),/请填写/)
  const local=makeBrief({...options,mode:'variant',source:{id:'QA-01',name:'样机',latin:'TEST'}})
  assert.match(local,/--from QA-01/)
  assert.doesNotMatch(local,/V4-001|白隼|来源作品号为/)
})

test('来源作品号用于辨认，衍生命令只传直接来源的机体 ID，一次取号贯穿提案和建模',()=>{
  const source={...options.source,id:'M-H7K4P9W2',author:'another-maker',serial:1,derivedFrom:'V4-001'}
  for (const english of [false,true]) {
    for (const mode of ['new','revise','variant']){
      const text=makeBrief({...options,source,mode,english})
      assert.equal(text.includes(source.id),mode!=='new')
      assert.equal(text.includes('another-maker/001'),mode!=='new')
      assert.doesNotMatch(text,/vv4k3r|V4-001|--from another-maker/)
      assert.equal(text.split('node source/mech.mjs id').length,mode==='revise'?1:2)
      assert.equal(text.includes('--from '+source.id),mode==='variant')
      if(mode==='variant')assert.match(text,/选稿后的 new|after approval, with new/)
    }
  }
})

test('英文任务保留作者原文和档案 ID，省略空白保留项',()=>{
  for (const mode of ['new','revise','variant']) {
    const text=makeBrief({...options,mode,english:true,keep:'  ',style:{id:'facet',name:'Facet'},world:{id:'aureon',name:'Age of Aureon'}})
    assert.match(text,/Use \$mechaidoll.*勘察礁石/)
    assert.match(text,/Facet style \(facet\).*Age of Aureon \(aureon\)/)
    assert.match(text,/numbered concept images.*Wait for me to choose/)
    assert.equal(text.includes('V4-001 GYRFALCON'),mode!=='new')
    assert.equal(text.includes('unused model ID'),mode!=='revise')
    assert.doesNotMatch(text,/白隼|头盔弧线|source work number is/)
  }
  const free=makeBrief({kind:'machine',idea:'Reef survey',english:true})
  assert.match(free,/Explore styles freely.*No specific world/)
  assert.doesNotMatch(free,/undefined|null/)
})

test('风格与世界观只交付独立 JSON 和示例提示词',()=>{
  for (const kind of ['style','world']) {
    for (const english of [true,false]) {
      const text=makeBrief({...options,kind,english,mode:'revise'})
      assert.ok(text.includes(english?'standalone '+kind+' JSON':kind==='style'?'独立的风格 JSON':'独立的世界观 JSON'))
      assert.match(text,/示例提示词|sample prompt/)
      assert.doesNotMatch(text,/V4-001|GLB|头盔弧线|facet|aureon|mech\.mjs|work number|作品号/)
    }
  }
})

test('首次使用与已有工作区共用一段提示词，创作和环境准备都不授权上传',()=>{
  for(const english of [false,true]){
    const setup=setupPrompt(english)
    assert.match(setup,english?/full local hangar/:/本地完整机库/)
    assert.doesNotMatch(setup,/mech\.mjs|work number|作品号/)
    for (const task of [setup,...['machine','style','world'].map(kind=>makeBrief({...options,kind,english}))]){
      assert.ok(task.startsWith(setup.split('\n')[0]))
      assert.ok(task.includes('https://github.com/MapleWaker/MECHAIDOLL'))
      assert.ok(task.includes('.agents/skills/mechaidoll/SKILL.md'))
      assert.match(task,/AGENTS\.md/)
      assert.match(task,english?/Reuse.*clone.*install missing dependencies/:/复用.*克隆.*补齐开发环境和依赖/)
      assert.match(task,english?/Do not .*push.*publish/:/不.*推送.*发布/)
      assert.doesNotMatch(task,/Pull Request|pull request|fork|Fork/)
    }
  }
})

test('只有独立的投稿提示词要求 Agent 发起或更新 PR，合并由主仓库维护者决定',()=>{
  for (const english of [true,false]){
    const text=submissionPrompt(english)
    assert.match(text,english?/public credit.*work number.*model ID.*catalog ID.*duplicates/:/公开署名.*作品号.*机体 ID.*catalog ID.*查重/)
    assert.match(text,english?/push it to my own branch.*open or update a pull request/:/推送到我的个人分支.*发起或更新 Pull Request/)
    assert.ok(text.includes('https://github.com/MapleWaker/MECHAIDOLL'))
    assert.match(text,english?/main .*PR link.*merging and publication to the upstream maintainer/:/main 分支.*PR 链接.*合并与发布由主仓库维护者决定/)
  }
})
