import {glowing,paintedLabel} from './car.js';
import {ahead} from './way-ahead.js';

// The 8.8 inch iDrive screen of the E90 and E91 before 2008, 640 by 240 points, drawn after a photograph of the main menu.
// It shows the way on the game's own map. A tap goes on to the board computer, to the menu and back.
const W=640,H=240,FINE=1.6,LINE=205; // LINE: where the status line begins
const FONT='"Segoe UI","Myriad Pro","Open Sans","Noto Sans",Verdana,sans-serif',INK='#e4eaee',DIM='#9fb0bf';
const BLUE='#3f9fd8',GREEN='#3fae62',RED='#c8405e',AMBER='#e5925c';

/** The marker of the small map stands in the middle of its canvas, and there a metre is this many points, see map.js. */
const METRE=1.86;

const far=m=>m<1000?Math.max(10,Math.round(m/10)*10)+' m':(m/1000).toFixed(1).replace('.',',')+' km';

export function idrive(){
 const display=glowing(paintedLabel(W*FINE,H*FINE,()=>{}));
 let page=0,elapsed=Infinity,shown='',driven=0,moving=0;
 function toggle(){page=(page+1)%3;elapsed=Infinity;shown=''}
 function update(dt,car,sky,radar){
  elapsed+=dt;
  const v=Math.abs(car.speed);if(v>.5){driven+=v*dt;moving+=dt}
  display.color.setScalar(1-.45*sky.night);
  if(!display.map||elapsed<.1)return;
  elapsed=dt?0:Infinity; // drawn ahead behind the loading screen: once more in the next frame
  const time=String(Math.floor(sky.hour)).padStart(2,'0')+':'+String(Math.floor(sky.hour%1*60)).padStart(2,'0');
  const fuel=car.fuelFraction??1,low=fuel<.12,comma=(n,k)=>n.toFixed(k).replace('.',',');
  const facts=[['Brauciens',comma(car.km,1)+' km'],['Degviela',Math.round(fuel*100)+' %'],['Vidēji',(moving>1?Math.round(driven/moving*3.6):0)+' km/h'],['Ātrums',Math.round(v*3.6)+' km/h']];
  // Only the map moves all the time. The other pages are drawn when something on them changes.
  const now=[page,time,low,page===1?facts.join():''].join();
  if(now===shown&&page)return;
  shown=now;
  const c=display.map.image.getContext('2d');c.save();c.scale(FINE,FINE);
  const fill=(x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(x,y,w,h)};
  const shade=(x,y,w,h,...colors)=>{const g=c.createLinearGradient(0,y,0,y+h);colors.forEach((k,i)=>g.addColorStop(i/(colors.length-1),k));fill(x,y,w,h,g)};
  const word=(s,x,y,size=23,color=INK,align='center',weight=600)=>{
   c.font=weight+' '+size+'px '+FONT;c.textAlign=align;c.textBaseline='middle';
   c.fillStyle='#000a';c.fillText(s,x+1,y+1.5);c.fillStyle=color;c.fillText(s,x,y);
  };
  const warn=(x,y)=>{
   c.fillStyle='#f0c04a';c.beginPath();c.moveTo(x,y-10);c.lineTo(x+11,y+9);c.lineTo(x-11,y+9);c.closePath();c.fill();
   c.font='bold 15px '+FONT;c.textAlign='center';c.textBaseline='middle';c.fillStyle='#14202b';c.fillText('!',x,y+2.5);
  };
  const status=()=>{
   shade(0,LINE,W,H-LINE,'#0d1115','#14191e');fill(0,LINE,W,1,'#33424f');
   if(low){warn(24,LINE+18);word('Maz degvielas!',44,LINE+18,20,INK,'left')}else if(page===0&&radar?.street)word(radar.street,16,LINE+18,20,INK,'left');
   word(time,W-16,LINE+18,20,INK,'right');
  };
  shade(0,0,W,H,'#1a2026','#20272e','#1b2228');
  if(page===0)chart();else if(page===1)computer();else menu();
  c.restore();display.map.needsUpdate=true;

  function menu(){
   // Two bands cross behind the controller, a little lighter than the corners.
   const L=205,R=415,A=66,B=138,cx=310,cy=102;
   shade(L,0,R-L,LINE,'#2f363c','#343b41','#2a3137');shade(0,A,W,B-A,'#2f363c','#353c42','#2d3439');
   for(const y of [A,B]){fill(0,y,L,1,'#454d54');fill(R,y,W-R,1,'#454d54')}
   for(const x of [L,R]){fill(x,0,1,A,'#454d54');fill(x,B,1,LINE-B,'#454d54')}
   word('Sakari',cx,21);word('Izklaide',cx,186);word('Klimats',L/2,cy);word('Navigācija',(R+W)/2,cy);
   for(const [turn,color] of [[0,BLUE],[90,GREEN],[180,AMBER],[270,RED]]){
    c.save();c.translate(cx,cy);c.rotate(turn*Math.PI/180);
    const far=turn%180?75:60;
    const g=c.createLinearGradient(0,-far,0,-far+17);g.addColorStop(0,color);g.addColorStop(1,color+'70');
    c.fillStyle=g;c.beginPath();c.moveTo(0,-far);c.lineTo(17,-far+13);c.lineTo(17,-far+19);c.lineTo(0,-far+10);c.lineTo(-17,-far+19);c.lineTo(-17,-far+13);c.closePath();c.fill();
    c.restore();
   }
   // The controller: a bright rim, a darker dish and the letter.
   const disc=(r,x,y,...colors)=>{const g=c.createRadialGradient(cx+x,cy+y,r*.1,cx,cy,r);colors.forEach((k,i)=>g.addColorStop(i/(colors.length-1),k));c.fillStyle=g;c.beginPath();c.arc(cx,cy,r,0,2*Math.PI);c.fill()};
   disc(46,0,0,'#0009','#0008','#0000');disc(41,-12,-16,'#eef0ea','#b9beb9','#717a78');disc(30,10,13,'#a9b1ac','#7d8783','#4d5856');disc(26,-7,-9,'#929c97','#75807c','#5f6a67');
   c.font='bold 40px Georgia,"Times New Roman",serif';c.textAlign='center';c.textBaseline='middle';
   c.fillStyle='#0007';c.fillText('i',cx+1.5,cy+2.5);c.fillStyle='#f6f8f5';c.fillText('i',cx,cy+1);
   status();
  }
  function chart(){
   const wide=424,side=radar?.width||0,zoom=1.04; // the driver looks ahead: the car stands in the lower half
   c.save();c.beginPath();c.rect(0,0,wide,LINE);c.clip();
   shade(0,0,wide,LINE,'#22303c','#2a3945');
   if(radar)c.drawImage(radar,wide/2-side/2*zoom,142-side/2*zoom,side*zoom,side*zoom);
   // The dark map of the game gets the blue of this screen.
   c.globalCompositeOperation='screen';fill(0,0,wide,LINE,'#0b1c2c');c.globalCompositeOperation='source-over';
   c.restore();
   const heading=['Z','ZA','A','DA','D','DR','R','ZR'][(Math.round(car.dir*4/Math.PI)%8+8)%8];
   c.fillStyle='#14202bd9';c.fillRect(8,8,46,30);word(heading,31,23,20);
   const bar=50*METRE*zoom;
   c.fillStyle='#14202bd9';c.fillRect(8,LINE-34,bar+16,28);word('50 m',16+bar/2,LINE-24,14);
   c.strokeStyle=INK;c.lineWidth=2;c.beginPath();c.moveTo(16,LINE-16);c.lineTo(16,LINE-11);c.lineTo(16+bar,LINE-11);c.lineTo(16+bar,LINE-16);c.stroke();
   // The window beside the map: the next turn, or the board computer while no goal is set.
   shade(wide,0,W-wide,LINE,'#243340','#1c2a36');fill(wide,0,2,LINE,'#4a5a68');
   const mid=(wide+W)/2,way=radar?.way;
   if(way){
    const {left,turn}=way.gate?{left:Math.hypot(way.gate[0]-car.x,way.gate[1]-car.z),turn:null}:ahead(way.route);
    // A gate of a race lies somewhere, the arrow points there. On a way it shows the next turn.
    const lean=way.gate?Math.atan2(way.gate[0]-car.x,car.z-way.gate[1])-car.dir:0;
    c.save();c.translate(mid,way.gate?62:66);c.rotate(lean);arrow(turn?.side||0);c.restore();
    word(far(turn?turn.at:left),mid,132,29);
    fill(wide+2,154,W-wide-2,1,'#454d54');
    if(turn){word('Līdz mērķim',wide+16,180,17,DIM,'left');word(far(left),W-14,180,20,INK,'right')}
    else word(way.gate?'Kontrolpunkts':'Mērķis',mid,180,20,DIM);
   }else for(const [i,[name,value]] of facts.slice(0,3).entries()){const y=i*68;if(i)fill(wide+2,y,W-wide-2,1,'#454d54');word(name,wide+16,y+20,17,DIM,'left');word(value,W-16,y+45,25,INK,'right')}
   status();
  }
  /** Straight on, or a turn to the `side`, white with a green edge as this screen draws the way. */
  function arrow(side){
   const line=side?[[-side*16,44],[-side*16,-8],[side*18,-8]]:[[0,44],[0,-16]],[x,y]=line[line.length-1];
   const head=side?[[x,y-21],[x+side*25,y],[x,y+21]]:[[x-21,y],[x,y-27],[x+21,y]];
   for(const [w,color] of [[22,GREEN],[15,'#f4f7f6']]){
    c.strokeStyle=c.fillStyle=color;c.lineWidth=w;c.lineJoin='round';c.beginPath();line.forEach((p,i)=>i?c.lineTo(...p):c.moveTo(...p));c.stroke();
    c.lineWidth=w-15;c.beginPath();head.forEach((p,i)=>i?c.lineTo(...p):c.moveTo(...p));c.closePath();if(w>15)c.stroke();c.fill();
   }
  }
  function computer(){
   shade(0,0,W,41,'#33424f','#26333f');fill(0,41,W,2,AMBER);
   word('Borta dators',20,21,23,INK,'left');word('330d',W-20,21,20,DIM,'right');
   for(const [i,[name,value]] of facts.entries()){const y=43+i*40.5;if(i%2===0)fill(0,y,W,40.5,'#2a3743');word(name,28,y+20,22,INK,'left',500);word(value,W-28,y+20,24,'#f3b27f','right')}
   status();
  }
 }
 return {display,update,toggle};
}
