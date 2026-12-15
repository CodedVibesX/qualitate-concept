export function report(events,excluded={}){
 Object.assign(excluded,{duplicate:0,sequence:0,consent:0})
 const results={A:{view:0,request:0,qualified:0},B:{view:0,request:0,qualified:0}}
 const seen=new Set(), groups=new Map()
 for(const e of events){
   if(e.consent!==true){excluded.consent++;continue}
   if(!e.visitor||!['A','B'].includes(e.arm)||e.id==null){excluded.sequence++;continue}
   if(seen.has(e.id)){excluded.duplicate++;continue}
   seen.add(e.id)
   if(e.kind==='view'&&!groups.has(e.visitor)){
     groups.set(e.visitor,{arm:e.arm,state:'view'})
     results[e.arm].view++
     continue
   }
   const g=groups.get(e.visitor)
   if(!g||g.arm!==e.arm){excluded.sequence++;continue}
   if((g.state==='view'&&e.kind==='request')||(g.state==='request'&&e.kind==='qualified')){
     g.state=e.kind
     results[g.arm][e.kind]++
   }else if(e.kind==="view"||g.state===e.kind||g.state==="qualified"){excluded.duplicate++}else{excluded.sequence++}
 }
 return results
}

