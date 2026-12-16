import {test} from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import {spawnSync} from 'node:child_process'

test('新建、派生、导入和选用独立造型风格，旧机体保留自己的规则',t=>{
  const src=import.meta.dirname
  const parent=path.resolve(src,'../artifacts')
  fs.mkdirSync(parent,{recursive:true})
  const dir=fs.mkdtempSync(path.join(parent,'.styles-'))
  t.after(()=>fs.rmSync(dir,{force:true,recursive:true}))
  for (const f of ['mech.mjs','model-assets.mjs','templates']) {
    fs.cpSync(path.join(src,f),path.join(dir,'source',f),{recursive:true})
  }
  // 即使项目中有首台机体的设定图，默认风格也应独立于该图。
  const concept='models/KX-07/KX-07-Concept.jpg'
  fs.cpSync(path.join(src,'..',concept),path.join(dir,concept))
  const text=f=>fs.readFileSync(path.join(dir,f),'utf8')
  const json=f=>JSON.parse(text(f))
  const write=(f,obj)=>fs.writeFileSync(path.join(dir,f),JSON.stringify(obj))
  const profile=id=>'source/templates/styles/'+id+'.json'
  function cli(args,fail){
    const r=spawnSync(process.execPath,['source/mech.mjs',...args.split(' ')],{cwd:dir,encoding:'utf8'})
    if(fail){
      assert.equal(r.status,1)
      assert.match(r.stderr,fail)
    }else assert.equal(r.status,0,r.stderr)
    return r.stdout
  }
  function checkConstruction(prompt,style){
    for(const field of ['silhouette','face','armor','finish']) assert.ok(prompt.includes(style[field]))
    assert.match(prompt,/silhouette, proportions and visual focus/)
    assert.match(prompt,/curves selectively for silhouette, light or function/)
    assert.doesNotMatch(prompt,/Reserve curves for working surfaces/)
    if(style.id==='facet')assert.match(prompt,/盔壳.*连续圆弧/)
    assert.match(prompt,/every part a purpose and a mounting point/)
    assert.match(prompt,/Materials by part.*inserts.*material, finish and response to light/)
  }
  const styles=cli('style list')
  assert.match(styles,/facet 棱甲 默认/)
  for(const [id,name] of Object.entries({facet:'棱甲',streamline:'流线',glaze:'陶釉',qingfeng:'青锋',cangxiang:'藏相'})){
    const profileText=cli('style show '+id)
    const preset=JSON.parse(profileText)
    assert.equal(preset.id,id)
    assert.equal(preset.name,name)
    assert.deepEqual(preset.ranges,{shoulders:null,head:null,stance:null})
    const prompt=cli('prompt QA-01 参照 FIRST --style '+id)
    assert.ok(prompt.includes(name+' ('+id.toUpperCase()+')'))
    checkConstruction(prompt,preset)
    assert.doesNotMatch(prompt,/\bSD\b|大头短身|短腿|短大腿|Helmet shell from|Shoulder armor width|Outer foot span/i)
    if(id!=='cangxiang'){
      assert.equal(cli('style show '+id+'-sd'),profileText)
      assert.equal(cli('prompt QA-01 参照 FIRST --style '+id+'-sd'),prompt)
      assert.ok(!styles.includes(id+'-sd'))
    }
  }
  cli('style check facet')
  cli('style new facet-sd 重复',/已存在/)
  write('legacy.json',{...json(profile('facet')),id:'facet-sd'})
  cli('style import legacy.json',/已存在/)
  const preview=cli('prompt QA-01 参照 FIRST')
  assert.doesNotMatch(preview,/KX-07|红隼|supplied style reference/)
  cli('new QA-01 参照 FIRST')
  const a=json('models/QA-01/style.json')
  assert.deepEqual(a,json(profile('facet')))
  assert.equal(a.reference,null)
  assert.equal(text('models/QA-01/prompt.txt'),preview)
  assert.equal(json('models/QA-01/machine.json').style,'facet')
  // A command saved before the rename must create a canonical profile and model.
  cli('new QA-02 水滴 SECOND 135 --style streamline-sd')
  assert.equal(json('models/QA-02/machine.json').style,'streamline')
  assert.deepEqual(json('models/QA-02/style.json'),json(profile('streamline')))
  const b=text('models/QA-02/prompt.txt')
  assert.match(b,/流线 \(STREAMLINE\)/)
  assert.doesNotMatch(b,/KX-07|棱甲|1.35–1.65|supplied style reference|{{/)
  cli('style check glaze')
  cli('new GL-01 青瓷 CELADON 160 --style glaze')
  const glaze=json('models/GL-01/style.json')
  assert.deepEqual(glaze,json(profile('glaze')))
  assert.equal(glaze.reference,null)
  assert.deepEqual(glaze.ranges,{shoulders:null,head:null,stance:null})
  const brief=text('models/GL-01/prompt.txt')
  assert.match(brief,/陶釉 \(GLAZE\)/)
  assert.match(brief,/瓷白釉面/)
  assert.match(brief,/黄铜关节/)
  assert.doesNotMatch(brief,/dark joints|棱甲|KX-07|supplied style reference|1.35–1.65|{{/)
  // Keep arbitrary custom IDs and opt-in measurements, including on older profiles.
  cli('style new sun-sd 日光 --from facet-sd')
  const derived=json(profile('sun-sd'))
  assert.equal(derived.reference,null)
  assert.deepEqual(derived.ranges,a.ranges)
  write(profile('sun-sd'),{...derived,reference:'sun.png',ranges:{head:[.13,.18],shoulders:[2,2.4],stance:[.92,1]}})
  cli('style check sun-sd',/参考图缺失/)
  fs.copyFileSync(path.join(src,'fallback.png'),path.join(dir,'sun.png'))
  cli('style check sun-sd')
  const custom=cli('prompt QA-03 日光 SUN --style sun-sd')
  assert.match(custom,/supplied style reference/)
  assert.match(custom,/13%–18%/)
  assert.match(custom,/2–2.4/)
  assert.match(custom,/92%–100%/)
  cli('style new sun-sd 重复',/已存在/)
  cli('style new ../bad 错误',/风格 ID/)
  cli('style new blank-sd 新作')
  const blank=json(profile('blank-sd'))
  assert.deepEqual(blank.ranges,{head:null,shoulders:null,stance:null})
  cli('style check blank-sd',/草稿/)
  cli('new QA-03 新作 THIRD --style blank-sd',/草稿/)
  cli('new QA-03 新作 THIRD --style unknown',/未知风格/)
  assert.ok(!fs.existsSync(path.join(dir,'models/QA-03')))
  const p={...blank,id:'test-sd',description:'试验壳体',silhouette:'椭圆',face:'横置镜片',armor:'圆甲',finish:'玻璃釉'}
  write('input.json',{...p,reference:'../outside.png'})
  cli('style import input.json',/相对路径/)
  write('input.json',{...p,ranges:{...p.ranges,head:[0.8,0.4]}})
  cli('style import input.json',/无效比例/)
  write('input.json',p)
  cli('style import input.json')
  cli('style import input.json',/已存在/)
  cli('style check test-sd')
  cli('new QA-03 新作 THIRD --style test-sd')
  assert.doesNotMatch(text('models/QA-03/prompt.txt'),/KX-07|棱甲|外扩肩线|1.35–1.65|standing height/)
  assert.match(text('models/QA-03/prompt.txt'),/玻璃釉/)
  write(profile('test-sd'),{...p,finish:'</script><strong>已改变</strong>'})
  assert.equal(json('models/QA-03/style.json').finish,'玻璃釉')
  assert.match(cli('style studio'),/已并入 MECHAIDOLL/)
  assert.equal(fs.existsSync(path.join(dir,'artifacts/StyleLab.html')),false)
  const saved=JSON.parse(cli('style show test-sd'))
  assert.equal(saved.finish,'</script><strong>已改变</strong>')
})
