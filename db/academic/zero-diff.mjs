import fs from 'fs';
const A=fs.readdirSync('/downloads/azu-science/src').length&&process.env.A;
const ref=JSON.parse(fs.readFileSync('/downloads/azu-science/db/academic/reference-snapshot.json','utf8'));
let rows=[];for(let off=0;;off+=1000){const r=await fetch(`https://nhufspxzwbtvmamukpoa.supabase.co/rest/v1/academic_courses?select=faculty,dept,year,track,track_pos,term,pos,code,name&order=faculty,dept,year,track_pos,term,pos&limit=1000&offset=${off}`,{headers:{apikey:A,Authorization:'Bearer '+A}});const j=await r.json();if(!Array.isArray(j)){console.log(j);process.exit(1)}rows.push(...j);if(j.length<1000)break;}
const out={};
for(const f of ['boys-cairo','girls-cairo','boys-assiut','girls-assiut'])for(const d of ['chemistry','physics-math','geology','biology'])for(const y of [1,2,3,4]){
 const rs=rows.filter(x=>x.faculty===f&&x.dept===d&&x.year===y);const tr=new Map();
 for(const x of rs){const k=x.track_pos;if(!tr.has(k))tr.set(k,{track:x.track,t1:[],t2:[]});(x.term===1?tr.get(k).t1:tr.get(k).t2).push([x.code,x.name]);}
 out[`${f}|${d}|${y}`]=[...tr.entries()].sort((a,b)=>a[0]-b[0]).map(e=>e[1]);}
const a=JSON.stringify(ref),b=JSON.stringify(out);
let diff=0;for(const k of Object.keys(ref))if(JSON.stringify(ref[k])!==JSON.stringify(out[k])){diff++;console.log('DIFF',k)}
console.log('rows',rows.length,'combos',Object.keys(out).length,'identical',a===b,'diffcombos',diff);
