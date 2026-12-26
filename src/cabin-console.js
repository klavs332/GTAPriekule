// The middle of a dashboard: the leaning stack with radio and heater, the tunnel with the levers, the armrest.
import * as T from 'three';
import {gradient,icons,keys,knob,mix,onFace,plate,rounded,segments,smooth,sweep,text,tube} from './cabin-parts.js';

const pi=Math.PI;
/** A leaning block. `mm(x,y,d)` counts millimetres from the upper left corner of its face. */
export function stack({dash,m},{x=.012,y=.715,z=-.268,w=.206,h=.31,lean=-.264,turn=0,depth=.13,mat=m.trim,face=m.black,r=.008,frame=null,flare=0}={}){
 const rot=[lean,turn,0,'YXZ'],p=onFace([x,y,z],rot);
 dash.add(plate(w+.018,h+.014,r+.004,depth,.004),mat,p(0,0,-.0035),rot);
 dash.add(plate(w,h,r,.02,.002),face,p(0,0,0),rot);
 if(frame)for(const s of [-1,1]){
  // Rails down both sides.
  tube(dash,frame,[p(s*(w/2+.006),h/2+.002,-.004),p(s*(w/2+.007),h*.25,.003),p(s*(w/2+.007),-h*.25,.003),p(s*(w/2+.006+flare),-h/2-.006,-.004)],.0055,8,12);
 }
 return {p,rot,w,h,mm:(u,v,d=0)=>p(u*.001-w/2,h/2-v*.001,d),at:(u,v)=>[u*.001-w/2,h/2-v*.001]};
}
/** Draws a unit of `w` by `h` millimetres on the stack at (u,v) and gives its depth. */
export function unit(dash,m,sheet,s,[u,v,w,h],draw,{glow=[1,.12,.06],raise=.002,scale=3,r=.003,frame=true}={}){
 const [x,y]=s.at(u+w/2,v+h/2);
 if(frame)dash.add(plate(w*.001+.003,h*.001+.003,r+.001,.02,.0014),m.black,s.p(x,y,raise-.0004),s.rot);
 const cell=sheet.cell(w,h,scale,draw);
 dash.add(sheet.fit(plate(w*.001,h*.001,r,.004,.0008),cell,glow),sheet.material,s.p(x,y,raise+.0006),s.rot);
 return raise+.0006;
}
export const key=(c,x,y,w,h,label,size=4,ink='#e8e8e4',colours=['#4a4b4e','#2b2c2f','#1c1d1f'])=>{
 c.fillStyle='#040405';c.beginPath();c.roundRect(x,y,w,h,1);c.fill();
 c.fillStyle=gradient(c,y,h,...colours);c.beginPath();c.roundRect(x+.4,y+.4,w-.8,h-.9,.9);c.fill();
 if(typeof label==='function'){c.save();c.translate(x+w/2,y+h/2);const k=Math.min(w,h)/110;c.scale(k,k);c.strokeStyle=c.fillStyle=ink;c.lineWidth=7;c.lineCap=c.lineJoin='round';label(c);c.restore()}
 else if(label)text(c,label,x+w/2,y+h/2+.2,size,ink,w-1.5);
};
export const display=(c,x,y,w,h,back,ink,lines)=>{
 c.fillStyle='#020202';c.beginPath();c.roundRect(x-.8,y-.8,w+1.6,h+1.6,1.4);c.fill();
 c.fillStyle=gradient(c,y,h,...back);c.beginPath();c.roundRect(x,y,w,h,.8);c.fill();
 for(const [s,u,v,size,font='bold',color=ink] of lines)text(c,s,x+u,y+v,size,color,w-2,font);
};
/** Radio of one slot, 182 by 53 mm. */
export function radio(dash,m,sheet,s,[u,v],{ink='#ff5038',back=['#2a0705','#1a0403'],displayGlow,name='gamma',shown='PRIEKULE FM',body=['#2c2d30','#1c1d1f','#121315'],cap=m.trim,glow=[1,.14,.07],h=53,tape=true}={}){
 const screen=(c,x,y)=>display(c,x,y,86,15,back,ink,[[shown,43,7.8,8.2]]);
 const d=unit(dash,m,sheet,s,[u,v,182,h],c=>{
  c.fillStyle=gradient(c,0,h,...body);c.fillRect(0,0,182,h);
  if(!displayGlow)screen(c,48,6);
  if(tape){c.fillStyle='#050506';c.beginPath();c.roundRect(44,25,94,9,1.5);c.fill();c.fillStyle='#17181a';c.fillRect(46,29,90,1)}
  for(let i=0;i<6;i++)key(c,44+i*15.8,h-15,14.8,10,String(i+1),5.4);
  for(const [i,t] of ['FM','AM','TP'].entries())key(c,30,6+i*13.5,12,11,t,4.4);
  for(const [i,t] of ['◀▶','CD','SCAN'].entries())key(c,140,6+i*13.5,12,11,t,i===2?3.4:4.4);
  text(c,name,22,h-5.5,3.6,'#8d9094');
 },{glow});
 // A separately backlit LCD can have a different colour from the keys.
 if(displayGlow){
  const cell=sheet.cell(88,17,3,c=>screen(c,1,1));
  dash.add(sheet.plane(.088,.017,cell,displayGlow),sheet.material,s.mm(u+91,v+13.5,d+.0004),s.rot);
 }
 for(const [x,label] of [[15,1],[167,2]])knob(dash,m,onFace(s.mm(u+x,v+h/2-2,d),s.rot),s.rot,.0105,.013,{cap,angle:label===1?-.6:.5});
}
/** Three rotary controls for warmth, fan and direction. */
export function heater(dash,m,sheet,s,[u,v],{w=182,h=60,ink='#e9eae6',glow=[1,.14,.07],ring=null,body=['#26272a','#1b1c1e','#141517'],below=null,r=.0185,cap=m.trim,extra}={}){
 const xs=[w*.18,w*.5,w*.82],y=h*.5,d=unit(dash,m,sheet,s,[u,v,w,h],c=>{
  c.fillStyle=gradient(c,0,h,...body);c.fillRect(0,0,w,h);c.lineCap='round';
  xs.forEach((x,i)=>{
   c.save();c.translate(x,y);const R=r*1000+4.2;
   if(i===0){for(const [a,b,col] of [[-pi*1.16,-pi*.55,'#2f7fe0'],[-pi*.45,pi*.16,'#e0402c']]){c.strokeStyle=col;c.lineWidth=1.8;c.beginPath();c.arc(0,0,R,a,b);c.stroke()}}
   else if(i===1)for(let k=0;k<5;k++){const a=(k-2)*.66;text(c,String(k),R*Math.sin(a)*1.06,-R*Math.cos(a)*1.06,5,ink)}
   else [icons.around,icons.front,icons.seat,icons.rear].forEach((draw,k)=>{const a=(k-1.5)*.75;c.save();c.translate(R*Math.sin(a)*1.07,-R*Math.cos(a)*1.07);c.scale(.075,.075);c.strokeStyle=c.fillStyle=ink;c.lineWidth=9;draw(c);c.restore()});
   c.restore();
  });
  extra?.(c);
 },{glow});
 xs.forEach((x,i)=>{
  const p=onFace(s.mm(u+x,v+y,d),s.rot);
  if(ring)dash.add(new T.TorusGeometry(r*1.16,.0011,6,segments(36,16)),ring,p(0,0,.001),s.rot);
  knob(dash,m,p,s.rot,r,.019,{cap,angle:[.35,-.66,-.37][i]});
  // The grip across the knob.
  dash.box(cap,p(0,0,.0205),[r*.34,r*1.72,.007],.003,[s.rot[0],s.rot[1],-[.35,-.66,-.37][i],'YXZ']);
 });
 if(below)keys(dash,m,sheet,s.p,s.rot,below,glow);
}
/** The tunnel between the seats. `line` gives [z,height] from the stack to the rear. */
export function tunnel({dash,m},{x=.010,w=.118,line=[[-.44,.60],[-.30,.592],[-.18,.562],[-.05,.553],[.12,.545],[.24,.530],[.40,.505],[1.02,.485]],mat=m.trim,flare=.030,sheet}={}){
 const h=z=>{for(let i=1;i<line.length;i++)if(z<=line[i][0])return mix(line[i-1][1],line[i][1],smooth(z,line[i-1][0],line[i][0]));return line.at(-1)[1]};
 sweep(dash,mat,line[0][0],1.02,segments(30,14),z=>{
  const y=h(z),k=flare*(1-smooth(z,-.36,-.12)),W=w+k,half=[[W+.014,.31],[W+.006,.44],[W+.001,y-.030],[W-.004,y-.012],[W-.014,y-.0025],[W-.030,y]];
  return rounded([...half.map(([a,b])=>[-a,b]),[0,y+.0008],...half.reverse()],2).map(([a,b])=>[x+a,b,z]);
 });
 const slope=z=>Math.atan2(h(z-.02)-h(z+.02),.04);
 /** Place on the top of the tunnel: across, along. */
 const on=(u,z,d=0)=>{const a=slope(z);return [x+u,h(z)+d*Math.cos(a),z+d*Math.sin(a)]},rotAt=z=>[-pi/2+slope(z),0,0];
 return {h,on,rotAt,x,
  /** A flat part lying on the tunnel. */
  lay(shape,material,u,z,d=0){dash.add(shape,material,on(u,z,d),rotAt(z))},
  /** An open tray with a dark floor and a rim. */
  tray(u,z,W,L,{rim=m.black,floor=m.rubber,r=.012}={}){
   const s=new T.Shape(),o=.005,a=W/2,b=L/2,round=(p,a,b,r)=>{p.moveTo(-a+r,-b);p.lineTo(a-r,-b);p.absarc(a-r,-b+r,r,-pi/2,0);p.lineTo(a,b-r);p.absarc(a-r,b-r,r,0,pi/2);p.lineTo(-a+r,b);p.absarc(-a+r,b-r,r,pi/2,pi);p.lineTo(-a,-b+r);p.absarc(-a+r,-b+r,r,pi,pi*1.5)};
   round(s,a+o,b+o,r+o);const hole=new T.Path();round(hole,a,b,r);s.holes.push(hole);
   const g=new T.ExtrudeGeometry(s,{depth:.004,bevelSize:.0012,bevelThickness:.0012,bevelSegments:1,curveSegments:segments(5,3)});
   dash.add(g,rim,on(u,z,.0005),rotAt(z));dash.add(plate(W,L,r,.002,.0004),floor,on(u,z,.0012),rotAt(z));
  },
  cup(u,z,r=.037){
   const n=segments(36,14),at=on(u,z,.0025);
   dash.add(new T.TorusGeometry(r,.0032,6,n),m.black,at,rotAt(z));dash.add(new T.CircleGeometry(r,n),m.rubber,on(u,z,.0016),rotAt(z));
   dash.add(new T.TorusGeometry(r*.72,.0014,5,n),m.black,on(u,z,.0022),rotAt(z));
  },
  /** The upholstered lid behind the levers. */
  rest(from=.26,to=.62,W=.150,y=.615,material=m.leather){
   sweep(dash,material,from,to,segments(16,8),z=>{
    const e=1-smooth(Math.abs((z-(from+to)/2)/((to-from)/2)),.86,1)*.5,t=y-.040*(1-e);
    return rounded([[-W/2-.004,.47],[-W/2-.002,t-.052],[-W/2,t-.022],[-W/2+.010,t-.006],[-W/2+.028,t],[0,t+.003],[W/2-.028,t],[W/2-.010,t-.006],[W/2,t-.022],[W/2+.002,t-.052],[W/2+.004,.47]],2).map(([a,b])=>[x+a,b,z]);
   });
   dash.box(m.black,[x,y-.10,from+.012],[W-.004,.17,.02],.006);
   tube(dash,m.black,[[x-W/2-.002,y-.050,from+.01],[x-W/2-.002,y-.050,to-.01]],.0015,4,2);
  }};
}
