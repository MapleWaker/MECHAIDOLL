// V4-001 R03. All model coordinates are millimetres. +X is the machine's left.
// Only the build process uses Manifold. The browser receives the checked meshes.
import Module from 'manifold-3d'
import labels from './r03.json' with {type:'json'}
const api = await Module()
api.setup()
export const M = api.Manifold
export const X=[1,0,0], Y=[0,1,0], Z=[0,0,1], NX=[-1,0,0], NY=[0,-1,0], NZ=[0,0,-1]
export const add=(a,b,k=1)=>a.map((n,i)=>n+b[i]*k)
export const times=(p,k)=>p.map(n=>n*k)
export const axis=d=>d.findIndex(x=>x!==0)
export const union=(...solids)=>M.union(solids.flat())
export const cut=(solid,...tools)=>M.difference([solid,...tools.flat()])
export const box=(p,w,h,d)=>M.cube([w,h,d],true).translate(p)
export function oct(w,h,b=.4) {
  const u=w/2,v=h/2,t=Math.min(u,v,b)
  return [[-u+t,-v],[u-t,-v],[u,-v+t],[u,v-t],[u-t,v],[-u+t,v],[-u,v-t],[-u,-v+t]]
}
export const hull=points=>M.hull(points)
// Each station is a real cross section. Offset faces leave flat chamfers, not rounded plastic.
export function loft(stations) {
  return hull(stations.flatMap(([p,w,h,b])=>oct(w,h,b).map(([x,y])=>add(p,[x,y,0]))))
}
export function bevel(p,w,h,d,b=.36){
  const t=Math.min(b,w*.35,h*.35,d*.35)
  return loft([[-d/2,t],[-d/2+t,0],[d/2-t,0],[d/2,t]].map(([z,a])=>
    [[p[0],p[1],p[2]+z],w-2*a,h-2*a,Math.max(.01,b-a*.55)]))
}
export function prism(points,z,depth){
  const path=points.reduce((a,[x,y],i)=>{const [u,v]=points[(i+1)%points.length];return a+x*v-y*u},0)>0?points:points.toReversed()
  return M.extrude([path],depth).translate([0,0,z-depth/2])
}
export const around=(v,rot,p)=>v.translate(times(p,-1)).rotate(rot).translate(p)
export function orient(shape,d){
  if(d[0])return shape.rotate([0,d[0]*90,0])
  if(d[1])return shape.rotate([-d[1]*90,0,0])
  return d[2]<0?shape.rotate([0,180,0]):shape
}
export const cyl=(p,d,r,h,n=32)=>orient(M.cylinder(h,r,r,n,true),d).translate(p)
export const ring=(p,d,r,bore,h,n=32)=>cut(cyl(p,d,r,h,n),cyl(p,d,bore,h+1,n))
export const axial=(p,d,width,height,depth,b=.14)=>orient(bevel([0,0,0],width,height,depth,b),d).translate(p)
export function bolt(p,d,r=.52){
  return cut(cyl(add(p,d,.015),d,r,.25,16),cyl(add(p,d,.15),d,r*.53,.23,6))
}
// Shift successive horizontal slices while keeping front-facing mounting planes.
export const rake=(body,y,slope)=>body.transform([1,0,0,0, slope,1,0,0, 0,0,1,0, -slope*y,0,0,1])
export const sides=[1,-1]
export function face(points,z1,z2,b=.5,dx=0,dy=0){
  // Convex polygon in front elevation; the final rim tapers into a planar face.
  const cx=points.reduce((s,p)=>s+p[0],0)/points.length
  const cy=points.reduce((s,p)=>s+p[1],0)/points.length
  const span=i=>Math.max(...points.map(p=>p[i]))-Math.min(...points.map(p=>p[i]))
  const kx=1-2*b/span(0),ky=1-2*b/span(1),sgn=Math.sign(z2-z1)
  return hull(points.flatMap(([x,y])=>[[x,y,z1],[x+dx,y+dy,z2-sgn*Math.min(b,Math.abs(z2-z1)*.65)],[cx+(x-cx)*kx+dx,cy+(y-cy)*ky+dy,z2]]))
}
const byCode=code=>labels[code.slice(0,3)]
export class Piece{
  constructor(id,parent,dir,opts){
    const label=byCode(id)
    this.id=id
    this.group=id.slice(0,3)
    this.name=opts.name??label?.[0]
    this.seat=opts.seat??label?.[1]
    this.use=opts.use??label?.[2]
    this.finish=opts.finish??'white'
    this.parent=parent?.id??null
    this.requires=parent?[parent.id]:[]
    this.dir=dir
    this.travel=opts.travel??12
    this.kind=opts.kind??(label?'shell':'frame')
    this.fit=opts.fit??'双定位榫'
    this.guide=opts.guide
    this.sites=[]
    this.surfaces=new Map()
    this.solid=null
    if(!this.name||!this.seat||!this.use||dir.reduce((n,v)=>n+Math.abs(v),0)!==1)throw Error('装配声明不完整 '+id)
  }
  ink(shape,key){
    const part=shape.asOriginal()
    this.surfaces.set(part.originalID(),key)
    return part
  }
  put(shape,key=this.finish){
    const part=this.ink(shape,key)
    this.solid=this.solid?this.solid.add(part):part
    return this
  }
  bore(shape,key=this.finish){
    this.solid=this.solid.subtract(this.ink(shape,key))
    return this
  }
  after(...items){
    this.requires=[...new Set([...this.requires,...items.map(p=>p.id??p)])]
    return this
  }
  pivot(p,dir,min,max){
    this.joint={at:p,axis:dir,min,max}
    return this
  }
}
export class Kit{
  parts=new Map()
  part(id,parent,dir,opts={}){
    if(this.parts.has(id))throw Error('重复装配件 '+id)
    const p=new Piece(id,parent,dir,opts)
    this.parts.set(id,p)
    return p
  }
  // Female cut and male locator are generated from one station, in the withdrawal frame.
  // Width/height are the cross section as seen looking into the slot.
  keys(p,sites,{w=1.15,h=1.65,depth=1.2,reach=1,side=.08,end=.15,lip=.32,shade='iron'}={}){
    const receiver=this.parts.get(p.parent),d=p.dir
    for(const point of sites){
      const socket=axial(add(point,d,-(depth+end)/2+.15),d,w+side*2,h+side*2,depth+end+.3,.09)
      const tongue=axial(add(point,d,(reach-depth)/2),d,w,h,depth+reach,.12)
      const stock=receiver.solid.intersect(tongue)
      const available=stock.volume()
      stock.delete()
      if(available < w*h*depth*.64)throw Error(p.id+' 榫孔缺少母材 '+point+' '+available)
      // Leave at least .12 mm of flat bearing land beyond the opening.
      // At a clipped frame edge the boss restores that flat before machining.
      if(lip<side+.15)throw Error(p.id+' 定位榫台肩过窄')
      const seat=axial(add(point,d,reach/2),d,w+2*lip,h+2*lip,reach,Math.min(.11,lip-side-.12))
      const boss=axial(add(point,d,-.53),d,w+.56,h+.56,1.06,.06)
      const relief=boss.subtract(receiver.solid)
      if(relief.volume()>1e-6)receiver.put(boss,receiver.finish)
      relief.delete()
      receiver.bore(socket,'liner')
      // Co-moulded magnetic pole + flush steel keeper. Both are inserts of
      // their host bodies; a narrow axial air gap separates the two faces.
      const pole=Math.min(w,h)*.34
      const floor=add(point,d,-(depth+end))
      receiver.bore(cyl(floor,d,pole,.09,16),'steel')
      receiver.put(cyl(add(floor,d,-.1),d,pole,.2,16),'magnet')
      const tip=add(point,d,-depth)
      p.put(cut(union(tongue,seat),cyl(tip,d,pole,.32,16)),shade)
      p.put(cyl(add(tip,d,.12),d,pole,.24,16),'steel')
      p.sites.push({type:'key',at:point,w,h,depth,side,end,lip,pole})
    }
    if(p.fit==='双定位榫'&&sites.length!==2)p.fit=sites.length===1?'单定位榫':sites.length+' 个定位榫'
    return p
  }
  // A shoulder pin is a separate installation, with its own tool approach and stop.
  pin(moving,at,dir,r,half,{name='横销',gap=.105,head=r*1.42,socket=.315,reverse=false}={}){
    const support=reverse?moving:this.parts.get(moving.parent)
    // The outer fixed eye has a captive elastomer collar. Model its
    // compressed, installed diameter. The middle eye retains running clearance.
    const collar=add(at,dir,half-.97)
    support.bore(cyl(collar,dir,r+.29,.46),'liner')
    support.put(ring(collar,dir,r+.29,r,.46),'rubber')
    const p=this.part(moving.id+'.P',support,dir,{name:moving.name+name,
      seat:moving.id+' · 同轴通孔',use:'贯穿两侧耳板与中间轴眼，限制轴向滑脱',
      finish:'steel',travel:2*half+5,kind:moving.kind,fit:'带肩轴销与止退衬圈',
      guide:'三孔对齐后穿过外耳的弹性衬圈，销肩抵住端面。衬圈抱紧销杆，中耳留出转动间隙。'}).after(moving)
    const cap=add(at,dir,half)
    const shaft=cyl(at,dir,r,half*2,32)
    const hat=cyl(add(cap,dir,.32),dir,head,.64,32)
    const recess=cyl(add(cap,dir,.76-socket/2),dir,r*.68,socket+.24,6)
    p.put(cut(union(shaft,hat),recess))
    p.sites.push({type:'pin',at,r,half,side:gap,collar,socket})
    moving.sites.push({type:'pivot',at,r,half,side:gap,pin:p.id})
    return p
  }
}
