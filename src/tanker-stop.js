// The same action for keyboard, gamepad and a tap on the town prompt.
// Recheck the truck, distance and quote at the moment of payment.
export function tankerStop({traffic,car,life,fit,notify,sound}){
 let shown=null;
 function offer(){
  const truck=traffic()?.find(c=>c.kind==='scania'&&!c.loose&&!c.served);
  if(!truck)return null;
  const dx=car.x-truck.x,dz=car.z-truck.z,d=Math.hypot(dx,dz);
  const waiting=truck.fillWait>0;
  if(d>(waiting?120:90))return null;
  if(!waiting&&d>30){
   // Either direction, including bends. Check the actual lane near the
   // player rather than projecting the tanker's current heading.
   const i=Math.floor(truck.s),end=Math.min(i+100,truck.path.length-1);
   let close=false;
   for(let k=Math.max(0,i-100);k<=end;k+=5){
    const o=truck.path[k];
    if((o.x-car.x)**2+(o.z-car.z)**2<=12**2){close=true;break}
   }
   if(!close)return null;
  }
  const q=life.tankerOffer(car.kind);
  if(q.result==='none')return null;
  const at=(text,action='')=>({truck,kind:car.kind,cost:q.cost,text,action});
  if(q.result==='have')return at('Straujupīte · Bāka pilna');
  if(q.result==='money')return at('Pilnai bākai vajag '+q.cost+' €');
  if(!waiting)return at('Apturēt Scania · −20%','stop');
  if(Math.abs(truck.speed)>=.6||truck.v>=.6)return at('Cisterna bremzē');
  if(d>17)return at('Piebrauc tuvāk cisternai');
  if(Math.abs(car.speed)>=.6)return at('Apstājies pie cisternas');
  return at('Pilna bāka '+q.cost+' € · +5% jaudas','fill');
 }
 return {
  prompt(enabled){return shown=enabled?offer():null},
  enter(){
   if(!shown)return false;
   const prev=shown,now=offer();shown=null;
   if(!now||now.truck!==prev.truck||now.kind!==prev.kind||now.action!==prev.action||now.cost!==prev.cost)return true;
   if(now.action==='stop'){
    now.truck.fillWait=60;
    notify('Scania gaidīs 60 s · Piebrauc un apstājies',3200);
   }else if(now.action==='fill'){
    const r=life.fillFromTanker(car.kind);
    if(r.result!=='ok')return true;
    now.truck.served=true;now.truck.fillWait=3;
    fit();sound.pump(r.litres);
    notify('Straujupīte · −'+r.cost+' € · +5% jaudas līdz nākamajai uzpildei vai tukšai bākai',5200);
   }
   return true;
  }
 };
}
