import puppeteer from 'puppeteer-core';
const BASE='https://darshayoya-darsh.github.io/website/';
const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox','--disable-dev-shm-usage']});
const ROUTES=[['','/tmp/live-home-new.png'],['#/privacy','/tmp/live-privacy-new.png'],['#/about','/tmp/live-about-new.png']];
let bad=0;
for(const [r,shot] of ROUTES){
  const p=await b.newPage(); await p.setViewport({width:390,height:900});
  const errs=[]; p.on('pageerror',e=>errs.push(String(e).slice(0,140)));
  p.on('console',m=>{if(m.type()==='error'&&!/401|Failed to load resource|ERR_ABORTED/.test(m.text()))errs.push(m.text().slice(0,140));});
  await p.goto(BASE+r,{waitUntil:'networkidle2',timeout:45000});
  await new Promise(x=>setTimeout(x,1200));
  await p.screenshot({path:shot,fullPage:false});
  const info=await p.evaluate(()=>({chars:document.body.innerText.trim().length,stuck:!!document.querySelector('.azu-route-wait')}));
  const ok=!errs.length&&!info.stuck&&info.chars>40;
  if(!ok){bad++;console.log('FAIL',r,info,errs.slice(0,2));} else console.log('ok  ',r,'chars='+info.chars);
  await p.close();
}
await b.close();
process.exit(bad?1:0);
