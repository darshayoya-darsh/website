import puppeteer from 'puppeteer-core';
const B='http://127.0.0.1:8099/website/';
const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox','--disable-dev-shm-usage']});
const p=await b.newPage(); await p.setViewport({width:1280,height:900});
await p.goto(B+'#/tools/schedule',{waitUntil:'networkidle2',timeout:30000});
await new Promise(r=>setTimeout(r,1200));
// force English
const en=await p.evaluate(()=>{const b=[...document.querySelectorAll('button')].find(x=>x.textContent.trim()==='EN'); if(b)b.click(); return !!b;});
await new Promise(r=>setTimeout(r,1200));
const opts=await p.evaluate(()=>[...document.querySelectorAll('select')].map(s=>({label:s.getAttribute('aria-label')||s.previousElementSibling?.textContent||'', first:[...s.options].slice(0,3).map(o=>o.text)})));
console.log(JSON.stringify({en, opts}, null, 1));
await p.screenshot({path:'/tmp/en-schedule.png'});
await b.close();
