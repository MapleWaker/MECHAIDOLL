import test from 'node:test'
import assert from 'node:assert/strict'
import {makeBrief} from './templates/brief.mjs'

const options={
  kind:'machine', idea:'勘察礁石的轻型机甲', source:{id:'KX-07',name:'红隼',latin:'KESTREL'},
  keep:'头盔弧线', style:{id:'facet',name:'棱甲'}, world:{id:'aureon',name:'天冕纪元'}
}

test('新建任务使用所选档案，隐藏的改稿字段不进入正文',()=>{
  const text=makeBrief(options)
  assert.match(text,/\$mechaidoll.*勘察礁石.*\n.*（facet）.*（aureon）/)
  assert.match(text,/未使用的新编号/)
  assert.match(text,/带版号的概念图.*明确选定.*选稿前不要创建或修改机体文件/)
  assert.match(text,/本地机库链接.*GLB/)
  assert.doesNotMatch(text,/KX-07|头盔弧线/)
})

test('改稿保留原编号，衍生分配新编号，两者均说明来源与保留项',()=>{
  for (const mode of ['revise','variant']) {
    const text=makeBrief({...options,mode})
    assert.match(text,/KX-07 红隼/)
    assert.match(text,/保留头盔弧线/)
    assert.equal(text.includes('保留原机体编号'),mode==='revise')
    assert.equal(text.includes('未使用的新编号'),mode==='variant')
    assert.throws(()=>makeBrief({...options,mode,source:undefined}),/来源机体/)
  }
  assert.throws(()=>makeBrief({...options,idea:'   '}),/请填写/)
})

test('英文任务保留作者原文和档案 ID，省略空白保留项',()=>{
  for (const mode of ['new','revise','variant']) {
    const text=makeBrief({...options,mode,english:true,keep:'  ',style:{id:'facet',name:'Facet'},world:{id:'aureon',name:'Age of Aureon'}})
    assert.match(text,/Use \$mechaidoll.*勘察礁石/)
    assert.match(text,/Facet style \(facet\).*Age of Aureon \(aureon\)/)
    assert.match(text,/numbered concept images.*Wait for me to choose/)
    assert.equal(text.includes('KX-07 KESTREL'),mode!=='new')
    assert.equal(text.includes('unused machine ID'),mode!=='revise')
    assert.doesNotMatch(text,/红隼|头盔弧线/)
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
      assert.doesNotMatch(text,/KX-07|GLB|头盔弧线|facet|aureon/)
    }
  }
})
