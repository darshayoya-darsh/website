import puppeteer from 'puppeteer-core';
const BASE='http://127.0.0.1:8099/website/';
const ROUTES=['','#/about','#/dictionary','#/scholarships','#/tools','#/tools/planner','#/tools/portfolio','#/tools/journey','#/tools/roadmap','#/tools/recommendations','#/tools/periodic','#/tools/models','#/tools/deck','#/signin','#/privacy','#/terms','#/research','#/notifications','#/experiences','#/suggestions','#/admin'];
const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox','--disable-dev-shm-usage']});
let bad=0;
for(const r of ROUTES){
  const p=await b.newPage(); await p.setViewport({width:390,height:900});
  const errs=[]; p.on('pageerror',e=>errs.push(String(e).slice(0,160)));
  p.on('console',m=>{if(m.type()==='error'&&!/401|Failed to load resource|ERR_ABORTED/.test(m.text()))errs.push(m.text().slice(0,160));});
  try{
    await p.goto(BASE+r,{waitUntil:'networkidle2',timeout:30000});
    await new Promise(res=>setTimeout(res,900));
    const txt=await p.evaluate(()=>document.body.innerText.trim().length);
    const wait=await p.evaluate(()=>!!document.querySelector('.azu-route-wait'));
    const ok=txt>40 && !errs.length && !wait;
    if(!ok){bad++;console.log('FAIL',r,'chars='+txt,'stuck='+wait,errs.slice(0,2));}
    else console.log('ok  ',r,'chars='+txt);
  }catch(e){bad++;console.log('ERR ',r,String(e).slice(0,120));}
  await p.close();
}
await b.close();
console.log(bad?`${bad} مشكلة`:'كله تمام');
process.exit(bad?1:0);
