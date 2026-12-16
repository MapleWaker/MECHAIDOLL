import assert from 'node:assert/strict'
import {axis,add} from './solid.mjs'
import {overlap} from './probe.mjs'
import {landArea} from './sweep.mjs'
import {poseHits} from './motion-check.mjs'
import {camState,onset,skirtFor,shoe,backFace} from './cam.js'
import {gesture,jointAngles,transforms} from './kinematics.js'

function distance(body,from,dir,range=10){
  const first=body.rayCast(from,add(from,dir,range))[0]
  return first?first.distance*range:Infinity
}
function near(actual,value,id){
  assert.ok(Math.abs(actual-value)<.0005,id+' 实测 '+actual+' / 设计 '+value)
}
// Probe the finished solids, after all other machining. A nominal seat may
// otherwise pass topology checks with one side missing, or a broken floor.
export function inspectSeats(kit){
  let keys=0,pins=0,bushings=0,grips=0,rails=0,flanges=0,caps=0
  for(const p of kit.parts.values()){
    const base=kit.parts.get(p.parent)
    if(!base)continue
    assert.ok(p.sites.length,p.id+' 未定义支承')
    if(p.joint?.catch){
      const seat=p.joint.catch
      for(const at of seat.at){
        const origin=add(at,[0,0,1],.7)
        near(distance(base.solid,origin,[0,0,-1]),.7+seat.gap,p.id+' 磁吸气隙')
        near(distance(base.solid,add(origin,[0,1,0],.73),[0,0,-1]),.7,p.id+' 闭合止挡')
        near(distance(p.solid,add(at,[0,0,-1],.4),[0,0,1]),.4,p.id+' 吸合面')
      }
    }
    for(const s of p.sites){
      const {at,depth,w,h,side,r}=s
      if(s.type==='key'){
        keys++
        const centre=add(at,p.dir,-depth/2)
        const k=axis(p.dir)
        const axes=k===0?[2,1]:k===1?[0,2]:[0,1]
        for(const [i,a] of axes.entries())for(const sign of [-1,1]){
          const d=[0,0,0];d[a]=sign
          const inner=distance(p.solid,centre,d),outer=distance(base.solid,centre,d)
          const label=' · 第 '+(p.sites.indexOf(s)+1)+' 榫 '+(sign>0?'+':'-')+'XYZ'[a]+' 侧'
          near(inner,[w,h][i]/2,p.id+' 内榫'+label)
          near(outer-inner,side,p.id+' 侧隙'+label)
          // Sample the two ends of the intended bearing strip on all four sides.
          for(const inset of [.02,.10]){
            const land=add(at,d,[w,h][i]/2+side+inset)
            near(distance(p.solid,add(land,p.dir,-.16),p.dir),.16,p.id+' 榫根止口'+label)
            near(distance(base.solid,add(land,p.dir,.16),p.dir.map(n=>-n)),.16,p.id+' 台肩承压面'+label)
          }
        }
        const inward=p.dir.map(n=>-n)
        const area=landArea(p.solid,base.solid,p.dir,s)
        // A complete .10 mm rectangular strip is the design reference here.
        const target=.2*(w+h+4*side)+.04
        assert.ok(area>=target,p.id+' 台肩接触面积不足 '+area+' / '+target)
        s.landMM2=+area.toFixed(4)
        near(distance(p.solid,centre,inward),depth/2,p.id+' 榫深')
        near(distance(base.solid,centre,inward),depth/2+s.end,p.id+' 孔深')
      }else if(s.type==='pivot'){
        pins++
        const pin=kit.parts.get(s.pin),k=axis(pin.dir)
        for(const t of [-s.half+.56,0,s.half-.56]){
          const origin=add(at,pin.dir,t)
          const eye=(t===0)===(pin.parent!==p.id)?p:base
          for(let a=0;a<3;a++)if(a!==k)for(const sign of [-1,1]){
            const d=[0,0,0];d[a]=sign
            near(distance(pin.solid,origin,d),r,p.id+' 销径')
            near(distance(eye.solid,origin,d),r+side,p.id+' 铰耳')
          }
        }
        const brake=p.joint.brake
        if(brake){
          for(const sign of [-1,1]){
            const direction=pin.dir.map(n=>n*sign)
            for(const r of [brake.inner+.1,brake.outer-.1]){
              const sample=add(at,[0,0,1],r)
              near(distance(p.solid,sample,direction),brake.land,p.id+' 内耳端面')
              near(distance(base.solid,sample,direction),brake.land,p.id+' 环垫工作面')
            }
            near(distance(base.solid,add(at,[0,0,1],brake.inner-.15),direction),brake.land+.14,p.id+' 环垫内缘退让')
          }
        }
      }else if(s.type==='journal'){
        bushings++
        const centre=add(at,p.dir,-1.2)
        for(const d of [[1,0,0],[0,0,1],[-1,0,0],[0,0,-1]]){
          near(distance(p.solid,centre,d),r,p.id+' 主轴')
          near(distance(base.solid,centre,d),r+side,p.id+' 轴套内径')
        }
      }else if(s.type==='pin'){
        grips++
        for(let j=0;j<3;j++)if(!p.dir[j])for(const sign of [-1,1]){
          const d=[0,0,0];d[j]=sign
          near(distance(base.solid,s.collar,d),r,p.id+' 衬圈接触面')
          near(distance(p.solid,s.collar,d),r,p.id+' 外端销杆')
        }
      }else if(s.type==='flange'){
        flanges++
        const c=add(at,p.dir,-1.48)
        for(let j=0;j<4;j++){
          const angle=s.roll*Math.PI/180+j*Math.PI/2
          const d=[Math.cos(angle),Math.sin(angle),0]
          const start=add(c,d,(j%2?h:w)*.5-.14)
          near(distance(p.solid,start,d),.14,p.id+' 风道外壁')
          near(distance(base.solid,start,d),side+.14,p.id+' 法兰安装孔')
          if(j%2===0){
            const point=add(start,p.dir,1.48-s.pad)
            near(distance(p.solid,point,d),side+.14,p.id+' 侧面弹性条')
            near(distance(base.solid,point,d),side+.14,p.id+' 压合面')
          }
        }
      }else if(s.type==='rail'){
        rails++
        if(s.catchAt){
          const d=[0,1,0]
          near(distance(base.solid,add(s.catchAt,d,.6),[0,-1,0]),.6,p.id+' 磁吸底座')
          near(distance(p.solid,add(s.catchAt,d,-.6),d),.6,p.id+' 顶盖吸合面')
        }
        const grooves=p.dir[2]?[[[1,0,0],w],[[-1,0,0],w],[[0,1,0],h]]:
          [[[0,0,1],h],[[0,0,-1],h],[[Math.sign(at[0]),0,0],w]]
        for(const [d,size] of grooves){
          near(distance(base.solid,at,d),size/2,p.id+' 轨头')
          near(distance(p.solid,at,d),size/2+side,p.id+' 滑槽')
        }
      }else if(s.type==='hex'){
        caps++
        const centre=add(at,p.dir,-depth/2)
        const inward=p.dir.map(x=>-x)
        near(distance(p.solid,centre,inward),depth/2,p.id+' 六角键长')
        near(distance(base.solid,centre,inward),depth/2+s.end,p.id+' 六角孔底')
        for(const d of [[0,0,1],[0,0,-1]]){
          near(distance(p.solid,centre,d),r,p.id+' 六角帽')
          near(distance(base.solid,centre,d),r+side,p.id+' 六角座')
        }
      }else throw Error(p.id+' 未复核的接口 '+s.type)
    }
  }
  return {keys,pins,bushings,grips,rails,flanges,caps}
}
// Compare the analytic circular shoe to the real, tessellated contact surface
// on both sides. A missing contact patch must fail even without interference.
export function inspectFollower(ordered){
  const index=new Map(ordered.map(p=>[p.id,p]))
  const records=[]
  for(const side of ['G','H']){
    const id=side+'02.T',panel=skirtFor(id),knee=side+'03',pad=side+'01'
    const {max}=index.get(id).joint
    const start=onset()
    let maxError=0,kneeGap=Infinity
    const steps=Math.ceil(max*4)
    const angles=[start,...Array.from({length:steps+1},(_,i)=>i*max/steps)]
    for(const angle of angles){
      const pose=jointAngles(id,angle)
      const {gap}=camState(id,angle)
      const mats=transforms(ordered,pose)
      const solids=[panel,pad,knee].map(k=>index.get(k).solid.transform(mats.get(k).elements))
      try{
        const [front,driver,cap]=solids
        maxError=Math.max(maxError,Math.abs(front.minGap(driver,3)-gap))
        kneeGap=Math.min(kneeGap,front.minGap(cap,14))
        assert.ok(overlap(front,driver)<1e-6,id+' 滑靴穿入前裙 '+angle)
      }finally{solids.forEach(s=>s.delete())}
    }
    assert.ok(maxError<shoe.radius*(1-Math.cos(Math.PI/shoe.facets))+.00002,id+' 接触面超出离散误差 '+maxError)
    assert.ok(kneeGap>.35,id+' 膝甲与前裙间隙不足 '+kneeGap)
    const receiver=index.get('D01').solid
    const [x,,z]=index.get(panel).joint.at
    for(const k of [-1,1]){
      const point=[x+k*2.63,66.23,z]
      near(distance(receiver,point,[0,0,1]),backFace-z,id+' 闭合止挡')
      near(distance(index.get(panel).solid,point,[0,0,1]),backFace-z,id+' 前裙背面')
    }
    records.push({hip:id,panel,knee,pad,samples:angles.length,shoe,backFace,onset:start,max,
      open:camState(id,max).panel,initialGap:camState(id,0).gap,kneeGap,maxError})
  }
  return records
}
export function inspectMotion(ordered,step=1){
  const tests=[]
  function check(id,angles,segments,pose){
    for(let n=1;n<=segments;n++){
      const current=pose(n/segments)
      const hits=poseHits(ordered,current)
      assert.equal(hits.length,0,id+' 试动干涉 '+JSON.stringify({current,hits}))
    }
    tests.push({id,angles,segments})
  }
  for(const p of ordered.filter(p=>p.joint)){
    for(const deg of [p.joint.min,p.joint.max])if(deg){
      check(p.id,deg,Math.ceil(Math.abs(deg)/step),t=>jointAngles(p.id,t*deg))
    }
  }
  check('demo',null,Math.ceil(120/step),gesture)
  return {tests,followers:inspectFollower(ordered),samples:tests.reduce((n,t)=>n+t.segments,0)}
}
