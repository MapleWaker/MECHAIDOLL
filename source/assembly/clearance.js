// Sensitivity of the nominal, measured section. Each mating face is displaced
// inward into the gap by error mm. This is not a full 3D tolerance stack-up.
export function allowances(parts,error=0){
  const sections=[]
  for(const p of parts)for(const [i,site] of p.sites.entries()){
    if(site.type==='pin')continue // The mating eye already accounts for this bore.
    // Hexagonal r is a corner radius; use separation across parallel flats.
    const width=site.type==='hex'?site.side*Math.cos(Math.PI/6):site.side
    sections.push({id:p.id,type:site.type,site:i,width,remaining:width-2*error})
  }
  sections.sort((a,b)=>a.remaining-b.remaining||a.id.localeCompare(b.id))
  const bottom=sections[0]
  const failed=sections.filter(s=>s.remaining<=1e-9)
  return {sections,bottom,failed,ids:[...new Set(failed.map(q=>q.id))]}
}
