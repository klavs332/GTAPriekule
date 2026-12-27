// Trīs Esc skices uz uzbūvētās spēles. Spēles failus nemaina.
// npm install --prefix .work playwright-core @fontsource/{anton,barlow-condensed,permanent-marker}
// node tools/build.mjs && CHROME=/usr/bin/chromium node tools/esc-skices.mjs
// Pievieno --grafiti, lai iegūtu 1A, 1B un 1C skices mapē .work/grafiti.
import {chromium} from '../.work/node_modules/playwright-core/index.mjs';
import {readFileSync,writeFileSync,mkdirSync,createReadStream} from 'node:fs';
import {createServer} from 'node:http';
import {updates} from '../src/updates.js';

const grafiti=process.argv.includes('--grafiti');
const out=grafiti?'.work/grafiti':'.work/esc';
const variants=grafiti
 ? {kronis:'1A / Ielu karalis',plakats:'1B / Plakātu siena',apgriezieni:'1C / Sarkanais sektors'}
 : {iela:'01 / Ielu grafiti',trase:'02 / Finiša josla',lieta:'03 / Policijas lieta'};
mkdirSync(out,{recursive:true});
const browser=await chromium.launch({executablePath:process.env.CHROME,
 args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage','--disable-accelerated-2d-canvas']});
const server=createServer((req,res)=>{
 if(req.url.startsWith('/?')){res.setHeader('content-type','text/html; charset=utf-8');createReadStream('Priekule.html').pipe(res)}
 else{res.statusCode=404;res.end()}
});
await new Promise(ok=>server.listen(0,'127.0.0.1',ok));
try {
 const page=await browser.newPage({viewport:{width:960,height:540},reducedMotion:'reduce'});
 page.on('pageerror',e=>console.error(e.message));
 await page.addInitScript(version=>{localStorage.setItem('priekule.name','Braucējs');localStorage.setItem('priekule.versija',version)},updates[0].version);
 await page.goto('http://127.0.0.1:'+server.address().port+'/?atrs#auto=m4',{waitUntil:'domcontentloaded',timeout:120000});
 console.log('Ielādējas', await page.title());
 await page.waitForFunction(()=>document.querySelector('#load').hidden||document.body.classList.contains('failed'),null,{timeout:200000});
 if(await page.locator('body.failed').count())throw Error(await page.innerText('#status'));
 await page.evaluate(()=>document.getElementById('pause').click());
 await page.waitForSelector('#overlay.stage #menu',{timeout:90000});
 console.log('Auto:',await page.innerText('#statsName'));

 // Fonti paliek priekšskatījumā. Diakritiskās zīmes ir latin-ext daļā.
 let css=readFileSync('tools/esc-skices.css','utf8');
 for(const [family,file,weight] of [['anton','400-normal',400],['barlow-condensed','700-normal',700],['permanent-marker','400-normal',400]]){
   for(const set of family==='permanent-marker'?['latin']:['latin','latin-ext']){
     const font=readFileSync('.work/node_modules/@fontsource/'+family+'/files/'+family+'-'+set+'-'+file+'.woff2');
     css+='@font-face{font-family:'+family+';font-weight:'+weight+';src:url(data:font/woff2;base64,'+font.toString('base64')+')}';
   }
 }
 if(grafiti)css+=readFileSync('tools/esc-grafiti.css','utf8');
 await page.addStyleTag({content:css});
 await page.evaluate(()=>{
   const menu=document.querySelector('#menu');
   // Vienādi krāsas šļaksti visos izmēros.
   let seed=45;
   const rand=()=>((seed=seed*16807%2147483647)/2147483647);
   function texture(name,w,h,paint){
     const c=document.createElement('canvas');c.width=w;c.height=h;
     paint(c.getContext('2d'));
     menu.style.setProperty('--'+name,'url('+c.toDataURL()+')');
   }
   texture('grain',320,320,g=>{
     for(let i=0;i<65000;i++){
       g.fillStyle=rand()<.5?'#000':'#fff';g.globalAlpha=rand();
       g.fillRect(rand()*320,rand()*320,1.4,1.4);
     }
   });
   texture('brush',840,180,g=>{
     for(let i=0;i<720;i++){
       const y=rand()*134;
       g.fillRect(22+rand()**3*44+(144-y)*.2,21+y,633+rand()*99,1+rand()*4);
     }
     for(let i=0;i<220;i++){
       const x=rand()<.55?66:731;
       g.beginPath();g.arc(x+rand()*106-55,rand()*180,rand()**4*9+.5,0,Math.PI*2);g.fill();
     }
     g.globalCompositeOperation='destination-out';
     for(let i=0;i<1300;i++)g.fillRect(rand()*840,rand()*180,rand()**8*52+1,rand()*2);
   });
   menu.insertAdjacentHTML('beforeend','<div class="print"></div><div class="finder"></div>');
 });
 if(grafiti)await page.addScriptTag({path:'tools/esc-grafiti.js'});
 for(const [width,height] of [[1600,900],[844,390]]){
   await page.setViewportSize({width,height});
   for(const variant of Object.keys(variants)){
     await page.evaluate(async ({variant,grafiti})=>{
       const menu=document.querySelector('#menu');
       menu.dataset.skice=grafiti?'iela':variant;
       if(grafiti)menu.dataset.grafiti=variant;
       menu.scrollTop=0;
       // Spēle pati iecentrē auto izvēlnes atstātajā vietā.
       dispatchEvent(new Event('resize'));
       menu.getBoundingClientRect();
       await document.fonts.ready;
       await new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>requestAnimationFrame(done))));
     },{variant,grafiti});
     const issues=await page.locator('#menu').evaluate(menu=>{
       const controls=[...menu.querySelectorAll('button,summary')].filter(e=>e.offsetWidth&&!e.closest('details:not([open])>div'));
       return controls.filter(e=>{
         const r=e.getBoundingClientRect();
         return r.bottom>innerHeight+1||r.top<0||r.right>innerWidth||r.left<0;
       }).map(e=>e.id||e.textContent);
     });
     if(issues.length)throw Error([width,variant,'ārpus robežām',...issues].join(' '));
     await page.screenshot({path:out+'/'+variant+'-'+width+'.png'});
   }
 }
 // Viena lapa visu variantu salīdzināšanai bez servera.
 const cards=Object.entries(variants).map(([id,title])=>{
   const image=w=>'data:image/png;base64,'+readFileSync(out+'/'+id+'-'+w+'.png').toString('base64');
   return '<section><h2>'+title+'</h2><img alt="Datorā" src="'+image(1600)+'"><img hidden alt="Telefonā" src="'+image(844)+'"></section>';
 });
 writeFileSync(out+'/salidzinat.html',`<!doctype html><html lang="lv"><meta charset="utf-8">
 <meta name="viewport" content="width=device-width,initial-scale=1"><title>Priekule · Esc</title>
 <style>body{background:#121110;color:white;font:16px sans-serif;max-width:1280px;margin:auto;padding:1em}
 header{position:sticky;top:0;background:#121110;padding:12px 0}button{background:#34302d;color:white;border:0;padding:10px 20px;font:bold 16px sans-serif;cursor:pointer}
 [aria-pressed=true]{background:#ff7432;color:black}img{width:100%}h2{font-style:italic}</style>
 <header><button aria-pressed="true">Dators</button> <button aria-pressed="false">Telefons</button></header>
 ${cards.join('')}
 <script>document.querySelectorAll('button').forEach((b,i)=>b.onclick=()=>{
 document.querySelectorAll('button').forEach(e=>e.setAttribute('aria-pressed',e===b));
 document.querySelectorAll('img').forEach((e,j)=>e.hidden=j%2!==i)})</script></html>`);
} finally {server.close();await browser.close()}
