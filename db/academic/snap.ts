import { bylawTracksFor, BYLAW } from '/downloads/azu-science/src/bylaw';
const facs=['boys-cairo','girls-cairo','boys-assiut','girls-assiut'];
const rows:any[]=[];const snap:any={};
for(const f of facs)for(const d of Object.keys(BYLAW))for(const y of [1,2,3,4]){
  const tr=bylawTracksFor(f,d,y);snap[`${f}|${d}|${y}`]=tr.map(t=>({track:t.track,t1:t.t1,t2:t.t2}));
  tr.forEach((t,ti)=>{[1,2].forEach(term=>{(term===1?t.t1:t.t2).forEach((c,ci)=>rows.push({faculty:f,dept:d,year:y,track:t.track,track_pos:ti,term,pos:ci,code:c[0],name:c[1]}))});
   if(!t.t1.length&&!t.t2.length)rows.push({faculty:f,dept:d,year:y,track:t.track,track_pos:ti,term:0,pos:0,code:'',name:''});});
  if(!tr.length)rows.push({faculty:f,dept:d,year:y,track:'',track_pos:-1,term:0,pos:0,code:'',name:''});
}
import fs from 'fs';fs.writeFileSync('/tmp/ac/snap.json',JSON.stringify(snap));fs.writeFileSync('/tmp/ac/rows.json',JSON.stringify(rows));
console.log(Object.keys(snap).length,'combos',rows.length,'rows',Object.keys(BYLAW).join(','));
