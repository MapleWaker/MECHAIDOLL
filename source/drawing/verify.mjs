import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { Box3,Vector3 } from "three";
import fs from "node:fs";
import { modelAssets } from "../model-assets.mjs";
const read=(path)=>fs.readFileSync(new URL(path,import.meta.url));
const spec=JSON.parse(read("../src/machine.json"));
if(typeof spec.id!=="string" || !/^[A-Z0-9_-]{1,10}$/i.test(spec.id) || !Number.isFinite(spec.height) || spec.height<=0)
 throw Error("Invalid machine id or height in src/machine.json.");
const data=JSON.parse(read("measure.json"));
const files=modelAssets(spec);
const csv=fs.readFileSync(files.parts,"utf8").trim().split(/[\r\n]+/).slice(1).map(s=>s.trim().split(","));
const glb=fs.readFileSync(files.glb);
if(glb.toString("ascii",0,4)!=="glTF" || glb.readUInt32LE(4)!==2 || glb.readUInt32LE(8)!==glb.length)
 throw Error("Invalid GLB header, version or length.");
const raw=JSON.parse(glb.subarray(20,20+glb.readUInt32LE(12)).toString());
const {scene,parser}=await new GLTFLoader().parseAsync(glb.buffer.slice(glb.byteOffset,glb.byteOffset+glb.byteLength),'');
scene.updateMatrixWorld(true);
const root=scene.children[0];
const [groups,materials,mainMaterials]=[new Set(),new Set(),new Set()];
const c={nMeshes:0,nVertices:0,nTris:0,nonFinite:0,badNormals:0,badIndices:0,degenerate:0,inverted:0},issues=[],winding=[],maxErr={};
const numeric=v=>(typeof v==="number" && Number.isFinite(v)) ||
 (typeof v==="string" && v.trim()!=="" && Number.isFinite(Number(v)));
const check=(a,b,tag,id,eps=.00001)=>{
 if(!Array.isArray(a)||!Array.isArray(b)||a.length!==b.length||!a.every(numeric)||!b.every(numeric)){
  issues.push([tag,id,"invalid vector",a,b]);return;
 }
 const err=Math.max(...a.map((v,i)=>Math.abs(Number(v)-Number(b[i]))));
 if(!(err<=eps)) issues.push([tag,id,err,a,b]);
 if(!maxErr[tag]||maxErr[tag][0]<err) maxErr[tag]=[err,id];
};
const getBox=obj=>{
 const box=new Box3().setFromObject(obj,true),min=box.min.multiplyScalar(1e3).toArray(),max=box.max.multiplyScalar(1e3).toArray();
 return {min,max,size:box.getSize(new Vector3()).toArray(),center:box.getCenter(new Vector3()).toArray()};
};
// Read original names from the GLB. GLTFLoader may sanitize names and merge node extras.
const rawName=o=>raw.nodes[parser.associations.get(o)?.nodes]?.name??"";
const moduleCodes={head:"A",chest:"B",pack:"C",waist:"D",armL:"E",armR:"F",legL:"G",legR:"H"};
const seenModules=new Set();
const expectedIds=new Set(data.parts.map(p=>p.id));
const uniqueRows=new Set(csv.map(r=>r[0]));
const hexRE=/^#[a-f0-9]{6}$/i;
if(!rawName(root).split(/\s+/).includes(spec.id) || scene.children.length!==1)
 issues.push(["root",spec.id,rawName(root)]);
if(!data.modules.length||data.modules.length>8||root.children.length!==data.modules.length ||
 new Set(data.modules.map(m=>m.id)).size!==data.modules.length) issues.push(["moduleCount",root.children.length,data.modules.length]);
if(!expectedIds.size || expectedIds.size!==data.parts.length || uniqueRows.size!==csv.length ||
 csv.length!==data.parts.length || csv.some(r=>r.length!==15||!expectedIds.has(r[0]))) issues.push(["partList",data.parts.length,csv.length]);
if(spec.selection && !expectedIds.has(spec.selection)) issues.push(["selection",spec.selection]);
check(root.scale.toArray(),[.001,.001,.001],"rootScale",spec.id,1e-12);
root.traverse(o=>{
 if(o.scale.toArray().some(n=>!Number.isFinite(n)||n<=0)||!(o.matrixWorld.determinant()>0))
  issues.push(["nonPositiveScale",rawName(o),o.scale.toArray()]);
});
const palette=new Map(data.colors.filter(c=>c.key!=null).map(c=>[c.key,c]));
if(!data.colors.length||data.colors.some(c=>!c.name||!hexRE.test(c.hex))||(palette.size&&palette.size!==data.colors.length))
 issues.push(["invalidPalette"]);
for(const [k,color] of Object.entries(spec.palette??{})){
 const saved=palette.size ? palette.get(k) : data.colors.find(c=>c.name===color.name);
 if(!color.name || !hexRE.test(color.hex) || saved?.name!==color.name || saved.hex.toLowerCase()!==color.hex.toLowerCase())
  issues.push(["machineColor",k,color,saved]);
}
const p1=new Vector3(),p2=new Vector3(),p3=new Vector3(),n1=new Vector3(),n2=new Vector3(),n3=new Vector3();
for(const mod of root.children){
 const fullName=rawName(mod),modName=fullName.slice(2),code=fullName[0];
 const m=data.modules.find(m=>m.name===modName);
 if(!m||!mod.children.length||seenModules.has(m.id)||code!==(moduleCodes[m.id]??m.id)) {
  issues.push(["module",fullName]);continue;
 }
 seenModules.add(m.id);
 const bm=getBox(mod); check([...bm.min,...bm.max],[...m.min,...m.max],"moduleBBox",modName);
 for(const part of mod.children){
  const {id,name,sizeMM,assembledCenterMM,explodeMM}=part.userData;
  if(groups.has(id)) issues.push(["duplicate",id]);
  if(!/^[A-H]\d{2,}$/.test(id)||id[0]!==code||!name||rawName(part)!==id+" "+name)
   issues.push(["partIdentity",id,rawName(part),fullName]);
  groups.add(id);
  const p=data.parts.find(p=>p.id===id),r=csv.find(r=>r[0]===id);
  if(!p||!r||name!==p.name||r[2]!==name||r[1]!==modName) {issues.push(["name",id]);continue;}
  const b=getBox(part);
  check([...b.min,...b.max],[...p.min,...p.max],"partBBox",id);
  check(b.size,p.max.map((v,i)=>v-p.min[i]),"sizeJSON",id);
  check(b.center,p.max.map((v,i)=>(v+p.min[i])/2),"centerJSON",id);
  check(b.size,r.slice(3,6),"sizeCSV",id,.000055);
  check(b.center,r.slice(6,9),"centerCSV",id,.000055);
  check(b.center,part.getWorldPosition(new Vector3()).multiplyScalar(1e3).toArray(),"pivot",id,Math.max(.00001,spec.height*1e-7));
  check(b.center,assembledCenterMM,"extrasCenter",id,Math.max(.00001,spec.height*1e-7));
  check(b.size,sizeMM,"extrasSize",id);
  check(explodeMM,p.displace,"explodeJSON",id);
  check(explodeMM,r.slice(12,15),"explodeCSV",id,.000050001);
  const primary=part.children.filter(o=>o.material.name.startsWith(id+" "));
  if(primary.length!==1) issues.push(["mainMaterial",id,primary.length]);
  else {
   const mat=primary[0].material;
   if(!p.design?.material || mat.userData.materialId!==p.design.material ||
     mat.userData.finish!=="factory" || JSON.stringify(part.userData.design)!==JSON.stringify(p.design))
    issues.push(["partDesign",id,p.design,part.userData.design,mat.userData]);
   mainMaterials.add(mat.uuid);
   const hex='#'+mat.color.getHexString();
   const swatch=palette.size ? palette.get(p.key) : data.colors.find(color=>color.name===r[9]);
   const override=spec.palette?.[p.key]?.hex;
   if(hex!==r[10]?.toLowerCase()||hex!==r[11]?.toLowerCase()||swatch?.name!==r[9]||
      swatch?.hex?.toLowerCase()!==hex||(override&&override.toLowerCase()!==hex))
    issues.push(["color",id,hex,r]);
  }
  for(const mesh of part.children){
   const {geometry:g,material:mat}=mesh,{position,normal}=g.attributes;
   materials.add(mat.uuid); c.nMeshes++; c.nVertices+=position.count;
   if(!mat.userData.materialId)issues.push(["materialId",id,mat.name]);
   if(!mesh.isMesh||!mat.isMeshStandardMaterial||!position.count||normal.count!==position.count||mesh.children.length)
    issues.push(["mesh",id,mesh.name]);
   if(mat!==primary[0]?.material && palette.size && palette.get(mat.name)?.hex?.toLowerCase()!=="#"+mat.color.getHexString())
    issues.push(["accentColor",id,mat.name,mat.color.getHexString()]);
   for(const v of [...mesh.matrixWorld.elements,...mat.color.toArray(),mat.metalness,mat.roughness,mat.emissiveIntensity]) if(!Number.isFinite(v)) c.nonFinite++;
   for(const attr of Object.values(g.attributes)) for(const v of attr.array) if(!Number.isFinite(v))c.nonFinite++;
   for(let i=0;i<normal.count;i++) if(Math.abs(n1.fromBufferAttribute(normal,i).length()-1)>1e-4)c.badNormals++;
   const indices=g.index?.array||Array.from({length:position.count},(_,i)=>i);
   if(indices.length===0||indices.length%3)issues.push(["nontriangles",id]);
   for(let i=0;i<indices.length;i+=3) {
    c.nTris++;
    const [a,b,c0]=[indices[i],indices[i+1],indices[i+2]];
    if(Math.max(a,b,c0)>=position.count)c.badIndices++;
    p1.fromBufferAttribute(position,a);p2.fromBufferAttribute(position,b);p3.fromBufferAttribute(position,c0);
    const face=p2.sub(p1).cross(p3.sub(p1));
    if(face.lengthSq()<1e-20){c.degenerate++;continue;}
    n1.fromBufferAttribute(normal,a);n2.fromBufferAttribute(normal,b);n3.fromBufferAttribute(normal,c0);
    if(face.normalize().dot(n1.add(n2).add(n3))<-.001) {c.inverted++;winding.push(mesh.name);}
   }
  }
 }
}
if(groups.size!==expectedIds.size||mainMaterials.size!==groups.size||seenModules.size!==data.modules.length)
 issues.push(["groupCount",groups.size,mainMaterials.size,seenModules.size]);
const body=getBox(root);
check([body.size[1],body.min[1]],[spec.height,0],"heightAndGround",spec.id,.0001);
check([...body.min,...body.max],[...data.min,...data.max],"sceneBBox","all");
console.log(JSON.stringify({machine:spec.id,headerSize:glb.readUInt32LE(8),actualSize:glb.length,extensions:raw.extensionsUsed,unitsPerMM:root.scale.toArray(),measureParts:data.parts.length,csvRows:csv.length,groups:groups.size,modules:root.children.length,materials:materials.size,mainMaterials:mainMaterials.size,body,c,maxErr,issues:issues.slice(0,12),nIssues:issues.length,windingNames:[...new Set(winding)].slice(0,20)},null,2));
if(fs.existsSync(new URL("./validator/node_modules/gltf-validator/index.js",import.meta.url))){
 const {validateBytes}=await import("./validator/node_modules/gltf-validator/index.js");
 const {issues:v}=await validateBytes(glb,{maxIssues:10000});
 if(v.numErrors||v.numWarnings)process.exitCode=1;
 console.log("Khronos validator", {errors:v.numErrors, warnings:v.numWarnings, infos:v.numInfos,hints:v.numHints,codes:[...new Set(v.messages.map(m=>m.code))]});
}
if(issues.length||c.badNormals||c.nonFinite||c.badIndices||c.inverted||c.degenerate) process.exitCode=1;
