// WebHID removes the report ID. Bluetooth adds one byte before the common data.
export function touchReader(){
 let contact=-1,x=0,y=0,down=false,click=false,dx=0,dy=0;
 function input({reportId,data}){
  const base=reportId===1?0:reportId===0x31?1:-1;
  if(base<0||data.byteLength<base+36)return;
  const pressed=!!(data.getUint8(base+9)&2);
  if(pressed&&!down)click=true;
  down=pressed;
  const i=base+32,id=data.getUint8(i);
  if(id&128){contact=-1;return}
  const mid=data.getUint8(i+2),u=data.getUint8(i+1)|((mid&15)<<8),v=(mid>>4)|(data.getUint8(i+3)<<4);
  if(id===contact){dx+=u-x;dy+=v-y}
  contact=id;x=u;y=v;
 }
 function poll(){
  const movement=click||dx||dy?{click,dx,dy}:null;
  click=false;dx=dy=0;
  return movement;
 }
 return {input,poll,reset(){contact=-1;down=false;poll()}};
}

export function dualSense(button,status){
 const hid=navigator.hid,reader=touchReader();
 if(!hid?.requestDevice){status.textContent='DualSense skārienpanelim izmanto Chrome vai Edge datorā.';return reader}
 const filters=[0x0ce6,0x0df2].map(productId=>({vendorId:0x054c,productId}));
 const matches=d=>filters.some(f=>f.vendorId===d.vendorId&&f.productId===d.productId);
 let device=null;
 function detach(){
  device?.removeEventListener('inputreport',reader.input);
  device=null;reader.reset();button.disabled=false;
  status.textContent='Skārienpanelis atvienots.';
 }
 async function attach(d){
  if(!d||device||!matches(d))return;
  device=d;button.disabled=true;
  try{
   if(!d.opened)await d.open();
   if(device!==d)return;
   d.addEventListener('inputreport',reader.input);
   // Reading calibration switches Bluetooth from the short report to full input.
   if(d.collections?.some(c=>c.inputReports.some(r=>r.reportId===0x31))){
    try{await d.receiveFeatureReport(5)}catch{}
   }
   if(device===d)status.textContent='Piespied skārienpaneli, lai atvērtu karti. Velc ar pirkstu, lai virzītu tēmekli. Vietu izvēlies ar ✕.';
  }catch{
   if(device===d){detach();status.textContent='Neizdevās pieslēgt skārienpaneli. Pamēģini USB datu kabeli.'}
  }
 }
 button.hidden=false;
 button.onclick=async()=>{
  try{const [d]=await hid.requestDevice({filters});await attach(d)}
  catch{status.textContent='Pārlūks neatļāva pieslēgt skārienpaneli.'}
 };
 hid.addEventListener('disconnect',e=>{if(e.device===device)detach()});
 hid.addEventListener('connect',e=>attach(e.device));
 hid.getDevices().then(list=>attach(list.find(matches))).catch(()=>{});
 window.addEventListener('blur',reader.reset);
 window.addEventListener('focus',reader.reset);
 return reader;
}
