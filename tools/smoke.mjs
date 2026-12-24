import fs from 'node:fs';
// Test the built, offline HTML in a headless browser, one frame at a time.
const html=fs.readFileSync('Priekule.html','utf8');
const prep=`<script>
let captured;
// The scripted crash was recorded with the original red car.
// Every car is needed, so everyone on the blacklist is beaten already.
if(location.hash==='#test'||location.hash==='#snow')localStorage.setItem('priekule.karjera','{"version":2,"beaten":7}');
localStorage.setItem('priekule.car',location.hash==='#test'?'classic':'bmw');
window.requestAnimationFrame=f=>{captured=f;return 1};
const key=code=>window.dispatchEvent(new KeyboardEvent('keydown',{code}));
const release=code=>window.dispatchEvent(new KeyboardEvent('keyup',{code}));
const press=code=>{key(code);release(code)};
const el=id=>document.getElementById(id);
function check(ok,id){if(!ok)throw new Error('test failed: '+id)}
function test(){
  if(!captured||!el('load').hidden){
   if(el('status').textContent.includes('Neizdevās'))return finish(el('status').textContent);
   setTimeout(test,100);return;
  }
  try{
   const mode=location.hash.slice(1);
   if(!['karjera','izputejs','boss'].includes(mode))check(el('road').textContent==='P135'&&el('speed').textContent==='0','initial road');
   if(mode==='map'){press('KeyM');return}
   if(mode==='driver'){press('KeyC');captured(1);el('toast').hidden=true;return}
   if(mode.startsWith('place')){
     press('KeyM');el('destinations').children[Number(mode[5])].click();
     if(mode.endsWith('c'))press('KeyC');
     captured(1);el('toast').hidden=true;return;
   }
   if(mode==='snow'){
     // Winter build of the world: accelerate, throw the car sideways, score.
     press('KeyK');check(el('cars').querySelector('[data-car=bmw]').getAttribute('aria-pressed')==='true','the BMW is used');check(el('winter').getAttribute('aria-pressed')==='true','winter is on');press('KeyK');
     press('KeyT');let t=1;const run=n=>{for(let i=0;i<n;i++)captured(t+=50)};
     run(1);key('KeyW');run(110);key('KeyD');key('Space');run(14);release('Space');run(45);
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
   if(mode==='karjera'){
     // The page starts on Gatis' rolling road with some money, see below.
     let t=1;const run=n=>{for(let i=0;i<n;i++)captured(t+=50)},text=id=>el(id).textContent,saved=()=>JSON.parse(localStorage.getItem('priekule.karjera'));
     const offer=(name)=>[...el('offers').children].find(b=>b.textContent.startsWith(name));
     run(2);check(!el('prompt').hidden&&text('promptText').includes('Gatis'),'prompt at the workshop');
     check(!el('fuel').hidden&&text('fuelText').endsWith(' l'),'fuel gauge');
     press('KeyE');check(!el('shop').hidden&&offer('Čipot')&&!offer('Uzlabota'),'workshop opens');
     for(let i=0;i<3&&!saved().cars?.t5.ecu;i++){offer('Čipot').click();if(saved().busy){const s=saved();check(s.money===5000,'no charge when busy');press('KeyE');for(let k=0;k<100&&saved().busy>0;k++)run(20);press('KeyE')}}
     const tune=saved().cars.t5.ecu;check(tune>=4&&tune<=15&&saved().money===4550&&!saved().cars.golf.ecu,'remap '+tune);
     offer('Jaudas stends').click();run(120);check(!el('dyno').hidden&&text('dynoState')==='Mēra','dyno runs');
     run(130);const ps=Number(/(\\d+) ZS/.exec(text('dynoPower'))[1]);check(Math.abs(ps-140*(1+tune/100))<3&&text('dynoSay').startsWith('Gatis'),'dyno result '+ps);
     el('dynoClose').click();run(1);check(el('dyno').hidden,'dyno closes');
     press('KeyK');const cars=[...el('cars').children];check(cars.length===8&&cars[0].dataset.car==='t5'&&!cars[0].disabled&&cars[0].getAttribute('aria-pressed')==='true'&&cars.slice(1).every(b=>b.disabled&&b.classList.contains('locked')),'only the T5 is unlocked');
     check(cars[1].textContent.includes('Arvīds'),'who has the key');press('KeyK');
     press('KeyO');check(!el('career').hidden&&el('blacklist').children.length===7&&[...el('blacklist').children].every(b=>b.disabled)&&el('events').children.length===5&&!el('events').children[0].disabled&&el('events').children[1].disabled,'no boss before he is impressed');
     check(text('nextRaces')==='0 / 1'&&text('nextPoints')==='0 / 100'&&!el('nextHow').hidden,'what he wants');
     el('events').children[0].click();check(!el('intro').hidden&&text('introName')==='Maizes brauciens'&&text('introSay').length>9,'introduction');
     el('introGo').click();run(2);check(!el('race').hidden&&!el('count').hidden,'countdown');
     key('KeyW');run(20);check(text('speed')==='0','held on the grid');run(120);release('KeyW');
     check(Number(text('speed'))>5&&text('raceTimer')!=='0:00,00','race runs');press('KeyR');run(1);check(!el('race').hidden,'R keeps the race');
     press('KeyO');el('quitRace').click();run(1);check(el('race').hidden,'quit the race');
     press('KeyO');check(el('events').children[2].disabled,'night races come later');finish('PASSED');return;
   }
   if(mode==='boss'){
     // Everything the first boss asks for is done. The race itself is cut short below.
     let t=1;const run=n=>{for(let i=0;i<n;i++)captured(t+=50)},text=id=>el(id).textContent,saved=()=>JSON.parse(localStorage.getItem('priekule.karjera'));
     run(2);check(!el('win').hidden&&text('winRank').includes('7. vieta')&&text('winName')==='Sarkanais'&&localStorage.getItem('priekule.car')==='classic','the keys');
     press('KeyK');key('KeyW');run(60);release('KeyW');check(el('garage').hidden&&text('speed')==='0','nothing else goes on');
     check(el('winGo').hidden&&text('winCards').includes('Slēgta'),'two closed prizes');el('winCards').children[1].click();
     check(!el('winGo').hidden&&saved().prize===null&&text('winCards').includes('€')&&el('winCards').children[1].className==='mine','a prize');
     el('winGo').click();run(2);check(el('win').hidden,'back to driving');let top=0;key('KeyW');for(let i=0;i<60;i++){run(1);top=Math.max(top,Number(text('speed')))}release('KeyW');check(top>5,'the new car drives '+top+' '+text('distance')); // a wall stands ahead
     press('KeyK');const open=[...el('cars').children].filter(b=>!b.disabled).map(b=>b.dataset.car).join();check(open==='t5,classic','two cars '+open);press('KeyK');
     press('KeyO');check(text('nextTitle').includes('Velta')&&!el('blacklist').children[1].disabled&&el('blacklist').children[0].classList.contains('won'),'the next boss waits');
     el('blacklist').children[1].click();check(text('introName')==='Velta'&&text('introFacts').includes('Volvo XC60'),'what can be won');el('introGo').click();run(90);check(!el('race').hidden,'the race against her');
     press('KeyO');el('quitRace').click();run(1);press('KeyO');el('events').children[1].click();check(el('introGo').hidden&&!el('introWait').hidden,'night race by day');
     el('introWait').click();check(!el('introGo').hidden,'after dark');el('introGo').click();run(90);check(!el('race').hidden,'night race');
     finish('PASSED');return;
   }
   if(mode==='izputejs'){
     // At the turbo workshop with the Golf and enough money.
     let t=1;const run=n=>{for(let i=0;i<n;i++)captured(t+=50)},saved=()=>JSON.parse(localStorage.getItem('priekule.karjera')),offer=()=>[...el('offers').children].find(b=>b.textContent.startsWith('Taisnais izpūtējs'));
     press('KeyN');run(2);press('KeyE');check(!el('shop').hidden&&offer()&&!offer().disabled&&offer().textContent.includes('500'),'pipe on offer');
     offer().click();check(saved().money===500&&saved().cars.golf.izputejs===true&&offer().textContent.includes('Uzlikts'),'pipe bought');
     press('Escape');key('KeyW');run(30);release('KeyW');check(Number(el('speed').textContent)>0,'drives with the pipe');
     press('KeyO');check(el('careerCar').textContent.includes('taisnais izpūtējs'),'pipe in the career menu');press('KeyO');
     finish('PASSED');return;
   }
   if(mode!=='test')return;
   check(el('pause').classList.contains('news')&&el('toast').textContent.startsWith('Spēle atjaunināta'),'update notice');
   press('KeyI');check(!el('updates').hidden&&el('updateList').children.length>3&&!el('pause').classList.contains('news'),'update list');press('KeyI');
   check(el('overlay').hidden&&localStorage.getItem('priekule.versija')!==null,'update seen');
   // Steer into the yield sign on the right of Vaiņodes iela. Check
   // the impact before reaching the pedestrian railing just behind it.
   captured(1);key('KeyW');key('KeyD');captured(501);captured(1051);
   release('KeyD');captured(1321);release('KeyW');
   check(Number(el('speed').textContent)>0,'drive after sign impact');
   press('KeyB');check(el('toast').textContent.startsWith('Atjaunoti ceļmalas objekti'),'real collision and reset');
   press('KeyB');check(el('toast').textContent.startsWith('Visi ceļmalas objekti'),'no ghost collision');
   press('KeyJ');check(el('distance').textContent==='0 m','trip reset after collision');
   const ids=['t5','classic','xc60','e91','e46t','bmw','golf','cls500'];
   press('KeyK');check(!el('garage').hidden&&el('cars').children.length===ids.length,'garage');
   check(el('cars').children[1].getAttribute('aria-pressed')==='true','saved car is used');
   for(const i of [0,1,2,3,4,6,7,5]){
     if(el('garage').hidden)press('KeyK');
     el('cars').children[i].click();captured(2310+i);
     check(el('overlay').hidden&&localStorage.getItem('priekule.car')===ids[i],'choose car '+i);
     if(![1,5,6].includes(i)){
       press('KeyR');captured(2350);key('KeyW');captured(2850);captured(3350);release('KeyW');
       check(Number(el('speed').textContent)>0,'drive '+ids[i]);
       press('KeyC');captured(3400);press('KeyC');captured(3450);press('KeyC');
     }
   }
   press('KeyM');el('destinations').children[0].click();captured(2401);
   let link='',pano='';
   window.open=url=>link=url;
   Object.defineProperty(el('photo'),'src',{set(url){pano=url}});
   press('KeyG');check(!el('menu').hidden&&link.startsWith('https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=56.'),'current street view');
   press('Escape');press('KeyV');
   check(!el('compare').hidden&&el('subjects').length===8&&el('virtual').width>100,'comparison');
   check(pano.startsWith('https://www.google.com/maps/embed?pb=')&&pano.includes('QNp-9OR1r_4c7b46QUp5zQ'),'gate panorama');
   const first=pano;
   el('nextView').click();check(pano!==first,'next panorama');
   el('previous').click();check(pano===first,'previous panorama');
   el('subjects').selectedIndex=2;el('subjects').dispatchEvent(new Event('change'));
   check(el('which').textContent==='3 / 8','choose fire station');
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
   press('KeyM');
   check(el('streets').length===44,'street list');
   check(el('streets').textContent.includes('Vaiņodes iela · 851 m'),'registered length');
   check(el('full').width>300,'canvas');el('plus').click();el('minus').click();
   el('destinations').children[1].click();check(el('overlay').hidden,'go to church');
   press('KeyC');captured(1);key('KeyW');captured(600);release('KeyW'); // the clutch takes a moment
   check(Number(el('speed').textContent)>0,'accelerate');
   check(el('street').textContent!=='Vaiņodes iela'&&el('street').textContent!=='Ārpus ceļa','on church approach');
   press('Escape');check(!el('menu').hidden,'pause');el('rebuild').click();check(el('overlay').hidden,'resume');
   press('KeyJ');check(el('distance').textContent==='0 m','zero trip');
   press('KeyR');captured(700);check(Number(el('speed').textContent)===0,'reset');
   press('KeyC');press('KeyT');captured(800);check(!el('clock').hidden&&el('street').textContent.includes('Līgo'),'race');
   key('KeyW');captured(899);release('KeyW');
   check(el('timer').textContent!=='0:00,00','timer');
   press('KeyM');el('exitRace').click();check(el('clock').hidden,'exit');
   press('KeyN');check(el('speaker').getAttribute('aria-pressed')==='false','sound');
   press('KeyN');check(el('load').hidden,'webgl');finish('PASSED');
  }catch(err){finish(err.stack)}
}
function finish(report){document.body.textContent='REPORT '+report+' ENDREPORT';document.title='done'}
setTimeout(test,120);
</script>`;
fs.mkdirSync('.work',{recursive:true});
const page=html.replace('<script>',()=>prep+'<script>');
fs.writeFileSync('.work/smoke.html',page);
let moved=0;
const near=page.replace(/x:(654\.8,z:938\.2|454\.8,z:-493\.6)/g,()=>{moved++;return 'x:-294,z:82'});
if(moved!==2)throw Error('Errand places changed: update tools/smoke.mjs');
fs.writeFileSync('.work/smoke-misija.html',near);
// The career page starts at Gatis', without the drive there.
const place=/id:"gatis"[^}]*?x:(-?[\d.]+),z:(-?[\d.]+)[^}]*?dir:(-?[\d.]+)/.exec(html);
let waived=0;
const career=page.replace(/=250,([\w$]+)=30\b/g,(_,name)=>{waived++;return '=0,'+name+'=30'})
 .replace("localStorage.setItem('priekule.car',location.hash==='#test'?'classic':'bmw');",'').replace('let captured;',()=>`let captured;localStorage.removeItem('priekule.car');localStorage.setItem('priekule.karjera','{"money":5000}');localStorage.setItem('priekule.resume','[${place?.slice(1).map(Number).join()}]');`);
if(!place||waived!==1)throw Error('Workshop data changed: update tools/smoke.mjs');
fs.writeFileSync('.work/smoke-karjera.html',career);
// The first boss has just been beaten and the second one is ready to race.
fs.writeFileSync('.work/smoke-boss.html',career.replace('{"money":5000}','{"version":2,"money":900,"beaten":1,"prize":"arvids","races":1,"points":200,"wins":{"arvids":1}}'));
// The same at the turbo workshop, for the straight pipe of the Golf.
const turbo=/id:"turbo"[^}]*?x:(-?[\d.]+),z:(-?[\d.]+)[^}]*?dir:(-?[\d.]+)/.exec(html);
if(!turbo)throw Error('Workshop data changed: update tools/smoke.mjs');
fs.writeFileSync('.work/smoke-izputejs.html',career.replace("localStorage.removeItem('priekule.car')","localStorage.setItem('priekule.car','golf')").replace('{"money":5000}','{"version":2,"beaten":6,"money":1000}')
 .replace(/'priekule\.resume','[^']*'/,()=>`'priekule.resume','[${turbo.slice(1).map(Number).join()}]'`));
