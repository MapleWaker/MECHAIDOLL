import * as T from 'three'
import {buildings} from './field-layout.js'

// The offline version carries no external textures. Rasterize surface markings
// once, then mipmap them so distant lane markings don't shimmer on approach.
function paint(w,h,draw){
  const canvas=document.createElement('canvas')
  canvas.width=w
  canvas.height=h
  draw(canvas.getContext('2d'),w,h)
  const tex=new T.CanvasTexture(canvas)
  tex.colorSpace=T.SRGBColorSpace
  return tex
}

function weather(){
  let seed=2405
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  // Periodic value noise keeps the cloud bank continuous at the dome seam.
  const grid=Float32Array.from({length:65536},random)
  const mix=(x,y,t)=>x+(y-x)*t*t*(3-2*t)
  function sample(x,y,p){
    const a=Math.floor(x),b=Math.floor(y),i=a%p,j=(a+1)%p,k=(b&255)*256,l=((b+1)&255)*256
    return mix(mix(grid[k+i],grid[k+j],x-a),mix(grid[l+i],grid[l+j],x-a),y-b)
  }
  return paint(2048,1024,(c,w,h)=>{
    const sky=c.createLinearGradient(0,0,0,h)
    for(const [stop,color] of [[0,'#2054a1'],[.36,'#408ee1'],[.48,'#bde4ff'],[.505,'#effbff'],[.56,'#aacde5'],[1,'#5a91bb']])sky.addColorStop(stop,color)
    c.fillStyle=sky
    c.fillRect(0,0,w,h)
    const layer=c.createImageData(w,180)
    for(let y=0;y<180;y++)for(let x=0;x<w;x++){
      const py=y*.013+.07
      let n=0
      for(let octave=1;octave<=16;octave*=2)n+=sample(x/w*16*octave,py*octave,16*octave)/octave
      const i=(y*w+x)*4,light=Math.max(0,(y-137)/45)
      layer.data[i]=255-45*light
      layer.data[i+1]=255-29*light
      layer.data[i+2]=255-12*light
      layer.data[i+3]=(n-1.27+y*.0016)*850*Math.min(1,y/65)
    }
    const clouds=document.createElement('canvas')
    clouds.width=w;clouds.height=180
    clouds.getContext('2d').putImageData(layer,0,0)
    c.drawImage(clouds,0,326)
    c.drawImage(clouds,0,525,w,88)
  })
}

function horizon(scene){
  scene.fog=new T.FogExp2(0xc5e3f7,.0052)
  scene.background=new T.Color(0xc5e3f7)
  const sky=new T.Mesh(new T.SphereGeometry(620,72,48),
    new T.MeshBasicMaterial({map:weather(),fog:false,side:T.BackSide,depthWrite:false}))
  sky.renderOrder=-5
  scene.add(sky)
  // Triangulated snowy peaks outside the deck. Offset the lower crests to
  // give the mountain ridges parallax during long sideways boosts.
  const vertices=[],colors=[]
  function triangle(a,b,c,color){
    vertices.push(...a,...b,...c)
    for(const [,y] of [a,b,c]){
      const haze=T.MathUtils.clamp((32-y)/46,0,1)
      colors.push(...new T.Color(color).lerp(scene.fog.color,haze*.92).toArray())
    }
  }
  for(let layer=0;layer<2;layer++){
    const r=layer?347:480,n=220
    function point(i,f){
      const t=i*2*Math.PI/n
      const ridge=Math.sin(t*10+layer)*.4+Math.sin(t*21+layer*8)*.24+Math.sin(t*63)*.12+Math.cos(t*91)*.08
      const height=(layer?22:65)*(1+ridge)
      const angle=t+f*.035*Math.sin(t*11),reach=r-f*35
      return [Math.sin(angle)*reach,height-f*108,Math.cos(angle)*reach]
    }
    for(let i=0;i<n;i++){
      const shade=point(i,0)[1]>point(i+1,0)[1]
      for(const [top,bottom] of [[0,.13],[.13,.5],[.5,1.8]]){
        const snow=!layer&&!top
        const a=point(i,top),b=point(i+1,top),c=point(i,bottom),d=point(i+1,bottom)
        triangle(a,b,c,snow?(shade?0xffffff:0xcce5f7):layer?(shade?0x9fbdd6:0x81a1bc):(shade?0xc1d9ed:0xa2c6df))
        triangle(b,d,c,snow?0xd8ebff:layer?0x86aaca:0xb0d0e6)
      }
    }
  }
  const hills=new T.BufferGeometry()
  hills.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
  hills.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  scene.add(new T.Mesh(hills,new T.MeshBasicMaterial({vertexColors:true,fog:false,side:T.DoubleSide})))
}

function deck(scene){
  function surface(map,y,transparent,w=270,d=360){
    map.anisotropy=8
    const mesh=new T.Mesh(new T.PlaneGeometry(w,d),
      new T.MeshBasicMaterial({map,transparent,depthWrite:!transparent}))
    mesh.rotation.x=-Math.PI/2
    mesh.position.y=y
    mesh.renderOrder=transparent?-2:0
    scene.add(mesh)
  }
  const plate=paint(512,512,c=>{
    c.fillStyle='#8499ad'
    c.fillRect(0,0,512,512)
    for(let i=0;i<4;i++){
      c.fillStyle=['#aebfcb','#b4c4cf','#b0c1cc','#acbcc9'][i]
      const x=i%2*256,y=i>1?256:0
      c.fillRect(x+1,y+1,254,254)
      c.fillStyle='#c8d7df'
      c.fillRect(x+1,y+1,254,1)
      c.fillStyle='#8197a9'
      for(const dx of [8,246])for(const dy of [8,246])c.fillRect(x+dx,y+dy,2,2)
      c.fillRect(x+108,y+3,40,3)
      c.fillRect(x+108,y+250,40,3)
    }
  })
  plate.wrapS=plate.wrapT=T.RepeatWrapping
  plate.repeat.set(27,36)
  surface(plate,0,false)
  surface(paint(1620,2160,c=>{
    c.translate(810,1080)
    c.scale(6,6)
    const white='#f0f8ff',amber='#ffad25',dark='#566d82'
    function rect(x,z,w,d,color){
      c.fillStyle=color
      c.fillRect(x-w/2,z-d/2,w,d)
    }
    function line(x,z,w,d,width,color){
      c.lineWidth=width
      c.strokeStyle=color
      c.strokeRect(x-w/2,z-d/2,w,d)
    }
    // Perimeter, service roads and acceleration strip.
    for(const [inset,width,color] of [[1,2,dark],[1,.6,amber],[3,.2,white]])line(0,0,270-inset*2,360-inset*2,width,color)
    for(const x of [-94,57]){
      rect(x,0,14,351,'#2f466030')
      for(const side of [-1,1]){
        rect(x+side*7,0,.25,351,white)
        rect(x+side*6.4,0,.35,351,amber)
        for(let z=-170;z<=170;z+=5)rect(x+side*7.8,z,z%20?.7:1.6,.35,white)
      }
      for(let z=-170;z<175;z+=10)rect(x,z,.36,5,white)
    }
    for(const z of [-155,-84,-25,34,92,160]){
      for(const s of [-1,1])rect(0,z+s*4,263,.24,'#e8f2fac0')
    }
    // Project the same collision footprints along the key light direction.
    c.fillStyle='rgba(25,52,80,.35)'
    c.beginPath()
    for(const {x,z,w,d,h} of buildings){
      line(x,z,w+2,d+2,.5,amber)
      const l=x-w/2,r=x+w/2,b=z+d/2,t=z-d/2,dx=h*55/90,dz=-h*40/90
      c.moveTo(l,b);c.lineTo(r,b);c.lineTo(r+dx,b+dz)
      c.lineTo(r+dx,t+dz);c.lineTo(l+dx,t+dz);c.lineTo(l,t)
      c.closePath()
    }
    c.fill()
  }),.009,true)
  const strip=paint(768,1536,c=>{
    c.translate(384,0)
    c.scale(38.4,38.4)
    c.fillStyle='#3448666a'
    c.fillRect(-7,0,14,40)
    for(const s of [-1,1]){
      c.save()
      c.scale(s,1)
      c.fillStyle='#ffaf22'
      c.fillRect(6.08,0,.5,40)
      c.fillStyle='#f0f8ff'
      c.fillRect(6.82,0,.18,40)
      for(let j=0;j<40;j+=5){
        c.fillRect(7.3,j,j%20?.72:1.6,.26)
        c.fillRect(4.8,j+.2,.94,.2)
      }
      for(let j=0;j<5;j++)c.fillRect(3+j*.64,5,.33,4.6)
      c.restore()
    }
    c.fillStyle='#f0f8ff'
    for(let j=0;j<4;j++)c.fillRect(-.17,j*10+3,.34,5)
    c.strokeStyle='#f0f8ff'
    c.lineWidth=.54
    for(let j=0;j<3;j++){
      c.beginPath()
      c.moveTo(-2.3,16+j*1.6)
      c.lineTo(0,14.8+j*1.6)
      c.lineTo(2.3,16+j*1.6)
      c.stroke()
    }
  })
  strip.wrapT=T.RepeatWrapping
  strip.repeat.y=8.75
  strip.offset.y=-.5
  surface(strip,.014,true,20,350)
}

function hangars(scene){
  const panels=[],stamps=[],uv=[]
  const white=0xe6f2f7,silver=0xabc4d6,gray=0x788e9f,dark=0x354963
  const navy=0x233449,blue=0x345c8a,glass=0x244869,amber=0xff8720
  function box(x,y,z,w,h,d,color,yaw=0){
    const m=new T.Matrix4().makeRotationY(yaw).scale(new T.Vector3(w,h,d))
    panels.push([m.setPosition(x,y,z),new T.Color(color)])
  }
  // The same atlas of callsigns labels each pad from the ground and above.
  const atlas=paint(2048,1024,c=>{
    c.fillStyle='#fafcff'
    c.textAlign='center'
    for(let i=0;i<buildings.length;i++){
      const x=i%8*256+128,y=Math.floor(i/8)*256
      c.font='bold 25px sans-serif'
      c.fillText('F L I G H T',x,y+52)
      c.font='900 168px sans-serif'
      c.fillText(String(i+1).padStart(2,'0'),x,y+205)
      for(let j=-4;j<=4;j++)c.fillRect(x+j*20-7,y+222,14,7)
    }
  })
  function stamp(i,center,a,b){
    for(const [s,t] of [[-1,-1],[1,-1],[-1,1],[1,-1],[1,1],[-1,1]]){
      stamps.push(...center.map((v,j)=>v+a[j]*s/2+b[j]*t/2))
      uv.push((i%8+.5+.49*s)/8,1-(Math.floor(i/8)+.5-.49*t)/4)
    }
  }
  buildings.forEach(({x,z,w,d,h},i)=>{
    const trim=i%3===1?amber:blue
    box(x,h/2,z,w-.55,h-.1,d-.55,gray)
    box(x,h*.51,z,w-.64,h*.7,d-.35,silver)
    box(x,.38,z,w-.18,.76,d-.18,navy)
    box(x,h-.44,z,w-.06,.34,d-.06,dark)
    box(x,h-.14,z,w,.28,d,white)
    box(x,h-.02,z,w-1,.065,d-1,dark)
    box(x,h-.02,z,w-1.4,.07,d-1.4,gray)
    const size=Math.min(w,d)*.42
    stamp(i,[x,h+.02,z],[size,0,0],[0,0,-size])
    for(let k=0;k<4;k++){
      const angle=k*Math.PI/2,s=Math.sin(angle),c=Math.cos(angle)
      const span=k%2?d:w,depth=k%2?w:d
      function wall(u,y,length,height,color,recess=.05){
        const r=depth/2-recess-.14
        box(x+c*u+s*r,y,z-s*u+c*r,length,height,.28,color,angle)
      }
      wall(0,h*.53,span-2,h*.75,white,.15)
      const pad=depth/2-1.6
      box(x+s*pad,h-.01,z+c*pad,span-2.8,.052,.13,amber,angle)
      for(const sign of [-1,1]){
        const u=(span/2-1)*sign
        wall(u,h/2,1.2,h-.9,gray,0)
        wall(u,h*.72,1.2,h*.31,trim,-.01)
        wall(u,h*.15,.68,h*.18,dark,-.02)
        wall(u,h*.31,.8,.2,white,-.01)
        wall((span/2-1.5)*sign,h-.54,2,.16,amber,-.025)
      }
      const entry=Math.min(h*.54,6),face=k%2===1
      wall(-span*.11,entry/2,span*.5,entry,navy,.067)
      if(face){
        for(let j=0;j<6;j++){
          wall(-span*.11,entry*(j+.5)/6,span*.46,entry*.135,j===5?dark:gray,.012)
          wall(-span*.11,entry*(j+.06)/6,span*.46,.052,navy,-.009)
        }
      }else{
        for(let j=0;j<6;j++)wall(span*(j*.08-.31),entry*.5,span*.064,entry*.84,j%2?gray:silver,.012)
        wall(-span*.11,entry*.72,span*.44,.34,dark,-.012)
        wall(-span*.11,entry*.7,span*.4,.08,0x79daf5,-.024)
      }
      wall(-span*.11,entry+.14,span*.52,.26,trim,-.034)
      wall(span*.24,h*.5,span*.21,h-.92,i%5===3?dark:blue,.035)
      const label=Math.min(span*.21,h*.56),offset=depth/2
      stamp(i,[x+s*offset+c*span*.24,h*.5,z+c*offset-s*span*.24],[label*c,0,-label*s],[0,label,0])
      wall(-span*.11,h*.78,span*.5,h*.16,glass)
      wall(-span*.11,h*.85,span*.5,h*.026,navy,.024)
      wall(-span*.11,h*.708,span*.5,h*.016,0x5791b8,.024)
      for(let j=-2;j<=2;j++)wall(span*(j*.09-.11),h*.78,.15,h*.16,silver,0)
      if(h>12){
        wall(-span*.11,h*.62,span*.53,.56,dark,0)
        for(let u=0;u<5;u++)wall(-span*.11,h*.59-u*.48,span*.39,.26,dark,.035)
      }
    }
  })
  const labels=new T.BufferGeometry()
  labels.setAttribute('position',new T.Float32BufferAttribute(stamps,3))
  labels.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  scene.add(new T.Mesh(labels,new T.MeshBasicMaterial({map:atlas,transparent:true})))
  // Out-of-bounds service stacks, glazed control towers and antennas.
  box(0,-2.55,0,270,5,360,navy)
  box(0,-27,0,405,46,495,gray)
  for(let k=0;k<4;k++){
    const a=k*Math.PI/2,s=Math.sin(a),c=Math.cos(a),span=k%2?180:135,r=k%2?135:180
    function rim(u,y,v,w,h,d,color){
      box(c*u+s*(r+v),y,-s*u+c*(r+v),w,h,d,color,a)
    }
    for(const v of [3,12,62]){
      rim(0,-3.99,v,span*2,.08,.5,white)
      rim(0,-3.99,v+1,span*2,.08,.4,amber)
    }
    for(let u=-span;u<=span;u+=15){
      rim(u,-.55,0,.87,.69,.32,amber)
      rim(u,-3.96,7,5,.09,.3,white)
      rim(u,-4,22,.2,.06,16,dark)
      rim(u,.45,1,.58,.9,.6,dark)
      rim(u,.97,1,.59,.16,.61,amber)
      const j=u/15+13*k,dist=40+24*Math.cos(j*20*Math.PI/11),height=6+4*Math.sin(j*5.77)
      rim(u,height/2-4,dist,13,height+6,7,silver)
      rim(u,height-3,dist,13.1,1.2,7.1,dark)
      rim(u,height-.7,dist,12,.8,6,gray)
    }
    for(const u of [-span*.66,span*.44]){
      const h=36+9*Math.sin(u*1.4)
      rim(u,h/2-6,36,9,h+12,8,white)
      rim(u,h*.5,36,5,h,9,blue)
      rim(u,h-2,36,16,4,14,dark)
      rim(u,h+2,36,19,4,16,glass)
      rim(u,h+4,36,20,1,17,white)
      rim(u,h+6,36,8,3,7,gray)
      for(let j=0;j<5;j++)rim(u+j*2-4,h+7+j,36,.35,4+j*2,.35,dark)
      rim(u+4,h+17,36,.65,.8,.65,amber)
    }
  }
  const shape=new T.BoxGeometry()
  const shades=[]
  for(let i=0;i<shape.attributes.position.count;i++){
    const shade=shape.attributes.position.getY(i)>.4?1:.75
    shades.push(shade,shade,shade)
  }
  shape.setAttribute('color',new T.Float32BufferAttribute(shades,3))
  const walls=new T.InstancedMesh(shape,new T.MeshLambertMaterial({vertexColors:true}),panels.length)
  panels.forEach(([matrix,color],i)=>{
    walls.setMatrixAt(i,matrix)
    walls.setColorAt(i,color)
  })
  scene.add(walls)
}

// Wind turbines beyond the boundary provide a scale cue at high altitude.
function turbines(scene){
  const sites=[[-27,-204],[59,-219],[-175,-66],[-165,10],[-171,84],[34,212],[175,84],[173,-48]]
  const towers=new T.InstancedMesh(new T.CylinderGeometry(.74,1.6,60,10),new T.MeshLambertMaterial({color:0xf1f6ff}),sites.length)
  const vertices=[],colors=[]
  for(const [bottom,top,w1,w2,color] of [[0,5,.9,1.6,0x7f94ab],[5,21,1.6,.58,0xffffff],[21,25,.58,0,0xff6c24]]){
    vertices.push(-w1,bottom,0,w1,bottom,0,w2,top,0,-w1,bottom,0,w2,top,0,-w2,top,0)
    for(let j=0;j<6;j++)colors.push(...new T.Color(color).toArray())
  }
  const blade=new T.BufferGeometry()
  blade.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
  blade.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  const rotors=new T.InstancedMesh(blade,new T.MeshBasicMaterial({side:T.DoubleSide,vertexColors:true}),sites.length*3)
  const hubs=sites.map(([x,z],i)=>{
    towers.setMatrixAt(i,new T.Matrix4().makeTranslation(x,20,z))
    const yaw=Math.atan2(-x,-z)
    return new T.Matrix4().makeRotationY(yaw).setPosition(x+Math.sin(yaw)*1.5,50,z+Math.cos(yaw)*1.5)
  })
  scene.add(towers,rotors)
  const matrix=new T.Matrix4()
  function update(time){
    hubs.forEach((hub,i)=>{
      for(let j=0;j<3;j++)rotors.setMatrixAt(i*3+j,matrix.makeRotationZ(i+time*.52+j*Math.PI*2/3).premultiply(hub))
    })
    rotors.instanceMatrix.needsUpdate=true
  }
  update(0)
  return update
}

export function createField(scene){
  horizon(scene)
  deck(scene)
  hangars(scene)
  return turbines(scene)
}
