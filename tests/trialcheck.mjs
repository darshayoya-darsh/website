import puppeteer from 'puppeteer-core';
const B='https://darshayoya-darsh.github.io/website/test/?v=p1';
const R=['#/activities','#/alumni','#/community',''];
const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox','--disable-dev-shm-usage']});
let bad=0;
for(const r of R){
  const p=await b.newPage(); await p.setViewport({width:1280,height:900});
  const errs=[]; p.on('pageerror',e=>errs.push(String(e).slice(0,120)));
  p.on('console',m=>{if(m.type()==='error'&&!/401|Failed to load resource|ERR_ABORTED/.test(m.text()))errs.push(m.text().slice(0,120));});
  await p.goto(B+r,{waitUntil:'networkidle2',timeout:45000});
  await new Promise(x=>setTimeout(x,1500));
  const info=await p.evaluate(()=>({chars:document.body.innerText.trim().length, raw:(document.body.innerText.match(/\b(?:nav|adm|gate|day|home|act|alum|cmt)\.[a-z_]{2,20}\b/g)||[]).slice(0,3)}));
  console.log((errs.length||info.chars<40?'FAIL':'ok  '), r, info.chars+' chars', 'raw:'+(info.raw.join(',')||'none'), errs.slice(0,2));
  if(errs.length||info.chars<40) bad++;
  await p.close();
}
await b.close();
process.exit(bad?1:0);
