import fs from 'node:fs';
// Test the built, offline HTML in a headless browser, one frame at a time.
const html=fs.readFileSync('Priekule.html','utf8');
const prep=`<script>
let captured;
// All but the story test start with everything bought and tuned to nothing.
if(location.hash!=='#stasts')localStorage.setItem('priekule.stasts',JSON.stringify({money:0,delivered:true,cars:['bus','golf','classic','bmw'],tune:{},wins:4}));
if(location.hash==='#snow')localStorage.setItem('priekule.car','bmw');
// The scripted crash was recorded with the original red car.
if(location.hash==='#test'){
  localStorage.setItem('priekule.car','classic');
  localStorage.setItem('priekule.motionBlur','55');
}
window.requestAnimationFrame=f=>{captured=f;return 1};
const key=code=>window.dispatchEvent(new KeyboardEvent('keydown',{code}));
const release=code=>window.dispatchEvent(new KeyboardEvent('keyup',{code}));
const press=code=>{key(code);release(code)};
const el=id=>document.getElementById(id),pick=id=>document.querySelector('[data-car='+id+']');
function check(ok,id){if(!ok)throw new Error('test failed: '+id)}
function test(){
  if(!captured||!el('load').hidden){
   if(el('status').textContent.includes('Neizdevās'))return finish(el('status').textContent);
   setTimeout(test,100);return;
  }
  try{
   const mode=location.hash.slice(1);
   check(el('road').textContent==='P135'&&el('speed').textContent==='0','initial road');
   if(mode==='map'){press('KeyM');return}
   if(mode==='driver'){press('KeyC');captured(1);el('toast').hidden=true;return}
   if(mode.startsWith('place')){
     press('KeyM');el('destinations').children[Number(mode[5])].click();
     if(mode.endsWith('c'))press('KeyC');
     captured(1);el('toast').hidden=true;return;
   }
   if(mode==='snow'){
     // Winter build of the world: accelerate, throw the car sideways, score.
     press('KeyK');check(pick('bmw').getAttribute('aria-pressed')==='true','saved BMW is used');check(el('winter').getAttribute('aria-pressed')==='true','winter is on');press('KeyK');
     press('KeyT');let t=1;const run=n=>{for(let i=0;i<n;i++)captured(t+=50)};
     run(1);key('KeyW');run(110);key('KeyD');key('Space');run(14);release('Space');run(20);
     check(Number(el('speed').textContent)>5,'moving on snow');
     check(!el('drift').hidden&&Number(el('driftPoints').textContent)>=25,'drift points');
     release('KeyW');release('KeyD');press('KeyC');run(3);finish('PASSED');return;
   }
   if(mode==='misija'){
     // Both errands, moved to one spot a short drive from the start.
     let t=1;const run=n=>{for(let i=0;i<n;i++)captured(t+=50)},info=()=>el('missionInfo').textContent;
     run(1);press('KeyU');check(!el('missions').hidden&&el('errands').children.length===2,'errand list');
     el('allMissions').click();run(1);check(!el('mission').hidden&&el('missionName').textContent==='Brāļu kapi','first errand');
     key('KeyW');for(let i=0;i<120&&info()!=='Apstājies aplī';i++)run(1);release('KeyW');check(info()==='Apstājies aplī','arrive');
     key('Space');run(40);release('Space');check(!el('action').hidden&&el('actionText').textContent==='Uzpīpē','action');
     run(120);check(el('missionName').textContent==='Pie Gata','second errand');
     check(Number(localStorage.getItem('priekule.misija.0'))>0,'errand record');
     run(170);check(el('mission').hidden&&el('action').hidden&&!el('haze').hidden&&el('toast').textContent.includes('abas kopā'),'round finished');
     press('KeyU');check(el('stopMission').hidden&&el('roundBest').textContent.length>9,'round record');press('KeyU');
     run(480);check(el('haze').hidden,'haze clears');
     press('KeyU');el('errands').children[1].click();run(1);check(el('missionName').textContent==='Pie Gata','single errand');
     press('KeyU');el('stopMission').click();run(1);check(el('mission').hidden,'stop errand');
     finish('PASSED');return;
   }
   if(mode==='stasts'){
     // A new game: load and deliver the sacks (both stops moved to the start), buy the Golf, meet the rivals.
     let t=1;const run=n=>{for(let i=0;i<n;i++)captured(t+=50)},info=()=>el('missionInfo').textContent,tale=()=>JSON.parse(localStorage.getItem('priekule.stasts'));
     const race=k=>document.querySelector('[data-rival="'+k+'"]'),part=p=>document.querySelector('[data-part='+p+']');
     run(1);check(!el('mission').hidden&&el('missionName').textContent==='Maisi pie apļa','a new game starts with the sacks');
     check(el('money').textContent.startsWith('0'),'no money yet');
     press('KeyK');check(pick('bus').getAttribute('aria-pressed')==='true'&&pick('golf').getAttribute('aria-disabled')==='true','start in the van');
     pick('golf').click();run(1);check(tale().cars.length===1&&el('toast').textContent.includes('Pietrūkst'),'the Golf costs money');
     press('KeyU');race(0).click();run(1);check(el('missionName').textContent==='Maisi pie apļa','no race before the first job');
     key('KeyW');for(let i=0;i<160&&info()!=='Apstājies aplī';i++)run(1);release('KeyW');check(info()==='Apstājies aplī','arrive');
     key('Space');run(60);check(el('actionText').textContent==='Iekrauj maisus','loading');
     for(let i=0;i<120&&el('missionName').textContent!=='Maisi uz centru';i++)run(1);check(el('missionName').textContent==='Maisi uz centru','loaded');
     for(let i=0;i<200&&el('garage').hidden;i++)run(1);release('Space');
     check(!el('garage').hidden&&tale().money===1500&&tale().delivered,'paid, and the garage opens');
     part('engine').click();check(tale().money===1100&&tale().tune.bus.engine===1,'tune the van');
     pick('golf').click();check(!tale().cars.includes('golf'),'not enough left for the Golf');
     press('KeyU');race(1).click();run(1);check(el('mission').hidden&&el('toast').textContent.includes('Vispirms uzvari'),'bosses come later');
     press('KeyU');race(0).click();run(1);check(!el('mission').hidden&&info().startsWith('Starts pēc'),'countdown');
     key('KeyW');run(40);check(el('speed').textContent==='0','held at the start');run(60);check(Number(el('speed').textContent)>5&&info().startsWith('Tu esi'),'racing');release('KeyW');
     run(760);check(el('mission').hidden&&el('toast').textContent.includes('bija ātrāks')&&tale().wins===0,'lost race');
     finish('PASSED');return;
   }
   if(mode!=='test')return;
   check(el('pause').classList.contains('news')&&el('toast').textContent.startsWith('Spēle atjaunināta'),'update notice');
   press('KeyI');check(!el('updates').hidden&&el('updateList').children.length>3&&!el('pause').classList.contains('news'),'update list');press('KeyI');
   check(el('overlay').hidden&&localStorage.getItem('priekule.versija')!==null,'update seen');
   // Actual control input from the default spawn. Clip the yield sign
   // on Uzvaras iela and make sure a restoration is not counted twice.
   captured(1);key('KeyW');key('KeyA');captured(601);release('KeyA');
   captured(1501);captured(2301);release('KeyW');
   check(Number(el('speed').textContent)>0,'drive after sign impact');
   press('KeyB');check(el('toast').textContent.startsWith('Atjaunoti ceļmalas objekti'),'real collision and reset');
   press('KeyB');check(el('toast').textContent.startsWith('Visi ceļmalas objekti'),'no ghost collision');
   press('KeyJ');check(el('distance').textContent==='0 m','trip reset after collision');
   press('KeyK');check(!el('garage').hidden&&el('cars').children.length===4,'garage');
   check(pick('classic').getAttribute('aria-pressed')==='true','saved car is used');
   for(const [i,id] of ['golf','bus','classic','bmw'].entries()){
     if(el('garage').hidden)press('KeyK');
     pick(id).click();captured(2310+i);
     check(el('overlay').hidden&&localStorage.getItem('priekule.car')===id,'choose car '+id);
   }
   press('KeyM');el('destinations').children[0].click();captured(2401);
   let link='',pano='';
   window.open=url=>link=url;
   Object.defineProperty(el('photo'),'src',{set(url){pano=url}});
   press('KeyG');check(!el('menu').hidden&&link.startsWith('https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=56.'),'current street view');
   press('Escape');press('KeyV');
   check(!el('compare').hidden&&el('subjects').length===7&&el('virtual').width>100,'comparison');
   check(pano.startsWith('https://www.google.com/maps/embed?pb='),'official panorama');
   const first=pano;
   el('nextView').click();check(pano!==first,'next panorama');
   el('previous').click();check(pano===first,'previous panorama');
   el('subjects').selectedIndex=2;el('subjects').dispatchEvent(new Event('change'));
   check(el('which').textContent==='3 / 7','choose fire station');
   el('driveHere').click();captured(.5);
   check(el('overlay').hidden&&el('street').textContent==='Galvenā iela','start driving at fire station');
   press('KeyM');check(!el('map').hidden,'map');
   check(el('sections').length===14,'route list');
   for(const [id,street] of [['0','Baznīcas iela'],['7','Aizputes iela']]){
     el('sections').value=id;el('sections').dispatchEvent(new Event('change'));captured(.65);
     check(el('overlay').hidden&&el('street').textContent===street,'route start '+id);
     press('KeyM');
   }
   check(el('houses').options.length===520,'address count');
   el('address').value='Aizputes 16';el('find').requestSubmit();captured(.75);
   check(el('overlay').hidden&&el('street').textContent==='Aizputes iela'&&el('toast').textContent.includes('Aizputes iela 16'),'address start');
   checkBlur();
   press('KeyM');
   check(el('streets').length===44,'street list');
   check(el('streets').textContent.includes('Vaiņodes iela · 851 m'),'registered length');
   check(el('full').width>300,'canvas');el('plus').click();el('minus').click();
   el('destinations').children[1].click();check(el('overlay').hidden,'go to church');
   press('KeyC');captured(1);key('KeyW');captured(100);release('KeyW');
   check(Number(el('speed').textContent)>0,'accelerate');
   check(el('street').textContent!=='Vaiņodes iela'&&el('street').textContent!=='Ārpus ceļa','on church approach');
   press('Escape');check(!el('menu').hidden,'pause');
   el('rebuild').click();check(el('overlay').hidden,'resume');
   press('KeyJ');check(el('distance').textContent==='0 m','zero trip');
   press('KeyR');captured(200);check(Number(el('speed').textContent)===0,'reset');
   press('KeyC');press('KeyT');captured(300);check(!el('clock').hidden&&el('street').textContent.includes('Līgo'),'race');
   key('KeyW');captured(399);release('KeyW');
   check(el('timer').textContent!=='0:00,00','timer');
   press('KeyM');el('exitRace').click();check(el('clock').hidden,'exit');
   press('KeyN');check(el('speaker').getAttribute('aria-pressed')==='false','sound');
   press('KeyN');check(el('load').hidden,'webgl');finish('PASSED');
  }catch(err){finish(err.stack)}
}
function checkBlur(){
   const slider=el('motionBlur');
   check(slider.value==='55'&&el('motionBlurValue').value==='55%','restore blur setting');
   key('KeyW');for(let t=750;t<=4500;t+=750)captured(t);release('KeyW');
   check(+el('speed').textContent>115,'reach blur speed, got '+el('speed').textContent);
   // Resuming with zero elapsed time gives two views of the same frame.
   const gl=el('scene').getContext('webgl2');
   function sample(value){
     press('Escape');slider.value=value;slider.dispatchEvent(new Event('input'));
     check(localStorage.getItem('priekule.motionBlur')===String(value),'save blur setting');
     press('Escape');captured(4500);
     const w=gl.drawingBufferWidth,h=gl.drawingBufferHeight,pixels=new Uint8Array(w*4);
     gl.readPixels(0,Math.floor(h/2),w,1,gl.RGBA,gl.UNSIGNED_BYTE,pixels);
     check(gl.getError()===gl.NO_ERROR,'speed render');
     return pixels;
   }
   const off=sample(0),on=sample(100);
   check(on.some((v,i)=>i<on.length*.2&&Math.abs(v-off[i])>3),'moving scenery');
   check(on.every((v,i)=>Math.abs(i/on.length-.5)>.08||v===off[i]),'sharp center');
}
function finish(report){document.body.textContent='REPORT '+report+' ENDREPORT';document.title='done'}
setTimeout(test,120);
</script>`;
fs.mkdirSync('.work',{recursive:true});
const page=html.replace('<script>',()=>prep+'<script>');
fs.writeFileSync('.work/smoke.html',page);
let moved=0;
const near=page.replace(/x:(654\.8,z:938\.2|454\.8,z:-493\.6)/g,()=>{moved++;return 'x:-301,z:87'});
if(moved!==2)throw Error('Errand places changed: update tools/smoke.mjs');
const stops=near.replace(/x:-296\.4,z:44|x:-142\.3,z:-854/g,()=>{moved++;return 'x:-301,z:87'});
if(moved!==4)throw Error('Sack stops changed: update tools/smoke.mjs');
fs.writeFileSync('.work/smoke-misija.html',stops);
