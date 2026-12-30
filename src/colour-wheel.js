// The colour wheel of the paint shop: hue around it, paler towards the middle, with sliders for the brightness and
// for red, green and blue. The sliders do all of it too, so a gamepad and the keys need nothing of their own.
const hex=rgb=>'#'+rgb.map(v=>Math.round(v).toString(16).padStart(2,'0')).join('');
/** Hue in turns, saturation and brightness 0 to 1, into red, green and blue 0 to 255. */
export const toRgb=(h,s,v)=>[5,3,1].map(n=>{const k=(n+h*6)%6;return Math.round(255*v*(1-s*Math.max(0,Math.min(k,4-k,1))))});
/** And back. Grey has no hue and black no saturation either: those stay as they were in `old`. */
export function toHsv([r,g,b],old=[0,0,1]){
 const v=Math.max(r,g,b),d=v-Math.min(r,g,b);
 if(!v)return [old[0],old[1],0];if(!d)return [old[0],0,v/255];
 const h=v===r?(g-b)/d:v===g?2+(b-r)/d:4+(r-g)/d;
 return [((h/6)%1+1)%1,d/v,v/255];
}
/** `changed(color, done)`: done is false while the finger or the mouse is still down. */
export function colourWheel(changed){
 let hsv=[0,.8,.8],rgb=toRgb(...hsv);
 const element=document.createElement('div'),wheel=document.createElement('div'),mark=document.createElement('i'),rows=document.createElement('div');
 element.className='mixer';wheel.className='wheel';wheel.setAttribute('role','img');wheel.setAttribute('aria-label','Krāsu aplis');wheel.append(mark);
 const sliders=[['Gaišums','#fff',100],['Sarkans','#ff4b40',255],['Zaļš','#3fd257',255],['Zils','#4d8dff',255]].map(([name,tone,max],i)=>{
  const label=document.createElement('label'),input=document.createElement('input'),out=document.createElement('output');
  label.title=name;label.style.setProperty('--tone',tone);
  label.innerHTML=i?`<b style="color:${tone}">${'RGB'[i-1]}</b>`:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="4.5"/><path d="M12 1.5v2.5M12 20v2.5M1.5 12H4M20 12h2.5M4.6 4.6l1.8 1.8M17.6 17.6l1.8 1.8M4.6 19.4l1.8-1.8M17.6 6.4l1.8-1.8"/></svg>';
  Object.assign(input,{type:'range',min:0,max,step:1});input.setAttribute('aria-label',name);
  const read=done=>{
   if(i){rgb[i-1]=Number(input.value);hsv=toHsv(rgb,hsv)}else{hsv[2]=input.value/100;rgb=toRgb(...hsv)}
   show();changed(hex(rgb),done);
  };
  input.oninput=()=>read(false);input.onchange=()=>read(true);
  label.append(input,out);rows.append(label);return {input,out,value:()=>i?rgb[i-1]:Math.round(hsv[2]*100)};
 });
 function show(){
  const [h,s,v]=hsv,a=h*2*Math.PI;
  mark.style.left=50+50*s*Math.sin(a)+'%';mark.style.top=50-50*s*Math.cos(a)+'%';mark.style.background=hex(rgb);
  // Never quite black, so that the colours can still be told apart.
  wheel.style.setProperty('--shade',(1-v)*.75);
  for(const x of sliders)x.input.value=x.out.textContent=x.value();
 }
 let held=null;
 function pick(e,done){
  const r=wheel.getBoundingClientRect(),x=(e.clientX-r.left)/r.width*2-1,y=(e.clientY-r.top)/r.height*2-1;
  hsv[0]=(Math.atan2(x,-y)/(2*Math.PI)+1)%1;hsv[1]=Math.min(1,Math.hypot(x,y));
  rgb=toRgb(...hsv);show();changed(hex(rgb),done);
 }
 wheel.onpointerdown=e=>{
  if(held!==null||e.button)return;
  e.preventDefault();held=e.pointerId;wheel.setPointerCapture(held);
  if(hsv[2]<.15)hsv[2]=.8; // on black every place of the wheel would stay black
  pick(e,false);
 };
 wheel.onpointermove=e=>{if(e.pointerId===held)pick(e,false)};
 wheel.onpointerup=e=>{if(e.pointerId===held){held=null;pick(e,true)}};
 wheel.onpointercancel=e=>{if(e.pointerId===held){held=null;changed(hex(rgb),true)}};
 element.append(wheel,rows);show();
 return {element,/** Shows a colour that was picked elsewhere. */set(color){if(!color)return;rgb=[1,3,5].map(i=>parseInt(color.slice(i,i+2),16));hsv=toHsv(rgb,hsv);show()}};
}
