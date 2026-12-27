// The panel where the player shows the game a steering wheel, pedals and a shifter.
import {MOST} from './ffb.js';
const $=id=>document.getElementById(id);
const says={none:'Spēku stūrē var dot tikai Chrome un Edge pārlūkā datorā.',off:'Stūre pretosies līkumos, kļūs viegla, kad riepas slīd, un kratīsies uz grants. Atlaid stūri: ieslēdzot tā nedaudz pakustēsies.',
 busy:'Atlaid stūri, tā tūlīt pakustēsies…',on:'Ieslēgts. Ja stūre griežas pati, izslēdz spēku un ieslēdz vēlreiz.',check:'Spēks ir izslēgts, kamēr nav pārbaudīts, uz kuru pusi stūre griežas. Atlaid to un spied “Ieslēgt spēku”.',wheel:'Vispirms iestati stūri: spied “Iestatīt visu pēc kārtas” un pagriez to.',
 unsupported:'Šī stūre pārlūkam spēku neatbalsta. Strādā MOZA un citas stūres ar USB standarta spēku un Logitech G25, G27, G29, Driving Force GT. Logitech G920 un G923, Thrustmaster un Fanatec spēku dod tikai caur savu draiveri, tāpēc tām darbojas tikai stūrēšana un pedāļi.',still:'Stūre nepakustējās. Atlaid to pavisam, pārbaudi, vai tai ir strāva, un mēģini vēlreiz.',
 failed:'Neizdevās. Aizver citas spēles, atvieno un pievieno stūri un mēģini vēlreiz.'};
const order=['steer','gas','brake','clutch','up','down','g1','g2','g3','g4','g5','g6','g7','r','hand'];
/** `ready` is called when the parts have been shown one after another. */
export function wheelSetup(wheel,ready,force){
 let queue=[],bars=[];
 const make=(tag,text='',to)=>{const e=document.createElement(tag);e.textContent=text;to?.append(e);return e};
 function next(){
  const id=queue.shift();
  if(!id){wheel.cancel();show();return}
  wheel.teach(id,()=>{if(queue.length)next();else{show();ready()}});ask();
 }
 function ask(){
  const {id,phase}=wheel.task,a=wheel.actions.find(a=>a.id===id);
  $('teach').hidden=false;$('wheelList').hidden=true;
  $('teachName').textContent=a.name;$('teachSay').textContent=phase?a.then:a.say;
 }
 function show(){
  $('teach').hidden=true;$('wheelList').hidden=false;
  bars=[];const box=$('wheelParts');box.replaceChildren();
  for(const {id,name} of wheel.actions){
   const row=make('button','',box),bar=make('i');make('b',name,row);make('span',wheel.bound(id)?'Mainīt':'Piešķirt',row);
   row.append(bar);row.classList.toggle('set',wheel.bound(id));row.onclick=()=>{queue=[id];next()};
   if(wheel.bound(id))bars.push([id,make('u','',bar)]);
  }
  $('wheelForget').hidden=!wheel.actions.some(a=>wheel.bound(a.id));
 }
 function feelIt(){
  const s=force.state,on=s==='on';
  $('forceSay').textContent=(s==='unsupported'&&force.model?force.model+'. ':'')+says[s];$('forceRow').hidden=!on;$('forceGo').hidden=s==='none';$('forceGo').disabled=s==='busy';
  $('forceGo').textContent=on?'Izslēgt':'Ieslēgt spēku';
  const v=Math.round(force.strength/MOST*20)*5;$('forceLevel').value=v;$('forceShown').textContent=v+' %';
 }
 $('forceGo').onclick=()=>force.state==='on'?force.off():force.connect();
 $('forceLevel').oninput=e=>{force.strength=e.target.value/100*MOST;feelIt()};
 $('wheelStart').onclick=()=>{queue=[...order];next()};
 $('teachSkip').onclick=()=>{
  // Without a first gear there is no H-pattern shifter.
  if(wheel.task?.id==='g1')queue=queue.filter(id=>!/^(g\d|r)$/.test(id));
  if(queue.length)next();else{wheel.cancel();show();ready()}
 };
 $('teachStop').onclick=()=>{queue=[];wheel.cancel();show()};
 $('wheelForget').onclick=()=>{wheel.forget();show()};
 return {
  force:feelIt,
  open(){queue=[];wheel.cancel();show();feelIt()},
  close(){queue=[];wheel.cancel()},
  /** One frame with the panel open. */
  paint(){
   $('wheelFound').textContent=wheel.names.length?'Atrasts: '+wheel.names.join(', '):'Pievieno USB ierīci un pagriez stūri, nospied pedāli vai pavelc rokasbremzi.';
   if(wheel.task)return ask();
   for(const [id,u] of bars){
    const v=wheel.value(id)||0;
    u.style.transform=id==='steer'?'translateX('+(v*50).toFixed(1)+'%) scaleX(.06)':'scaleX('+v.toFixed(3)+')';
   }
  }
 };
}
