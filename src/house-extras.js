// With ultra graphics: what one only notices on the pavement in front of a house. The edge of its roof made of single
// sheets that never lie quite in line, the foot of the downpipes, where the electricity comes in, vents, a heat pump.
// What a certain house has is a guess from its number. Everything here is in the layer that is drawn within 70 metres.
import {H} from './height.js';

const shaded=(hex,k)=>[16,8,0].reduce((sum,s)=>sum|Math.max(0,Math.min(255,Math.round((hex>>s&255)*k)))<<s,0);
/** The colour of a roof after years in the sun. */
export const bleached=hex=>{const c=[16,8,0].map(s=>hex>>s&255),grey=c[0]*.36+c[1]*.52+c[2]*.12;return c.reduce((sum,v)=>sum<<8|Math.round((v*.68+grey*.32)*.90),0)};
const steel=0x7f8382,white=0xe6e5df;

export function extras({b,facade,tiny,ridges,height,ground,top,slope,flat,simple,lived,flats,wood,home,cellar,roofTint,roofSlot,baseStone,prewar,p,inside,random}){
 const own=random(b.i^0x51ab7e3d),ordinary=lived&&!flats;
 const service=ordinary&&own()<.62,serviceFront=own()<.5,serviceBox=own()<.6,vents=ordinary&&!cellar&&own()<.6,grille=ordinary&&!wood&&own()<.35,
  pump=ordinary&&!prewar&&own()<.13,flue=ordinary&&!flat&&!b.dormers?.length&&own()<.45,settled=own();
 const worn=bleached(roofTint);
 let served=false,pumped=false,taken=[];
 /** Nothing may stand in front of a window, a door or the number of the house. */
 const free=(a,z,y,Y)=>!taken.some(t=>a<t[1]&&z>t[0]&&y<t[3]&&Y>t[2]);
 const plate=(e,x,y,d,w,h,col,shade=1)=>tiny.face([e.pt(x-w/2,y,d),e.pt(x+w/2,y,d),e.pt(x+w/2,y+h,d),e.pt(x-w/2,y+h,d)],0,col,shade);
 const on={
  /** Ridge caps lie one over the end of the next, and an old ridge has sunk a little. Returns the pieces of a line. */
  pieces(a,d){
   const l=Math.hypot(d[0]-a[0],d[1]-a[1]),n=Math.max(1,Math.round(l/1.5)),out=[];
   const lift=k=>k===0||k===n?0:-.022*settled*Math.sin(Math.PI*k/n)+(own()-.5)*.018;
   let from=0;
   for(let k=1;k<=n;k++){const to=lift(k);out.push([k-1,k].map((v,i)=>[a[0]+(d[0]-a[0])*v/n,a[1]+(d[1]-a[1])*v/n,i?to:from+(k>1?.012:0)]));from=to}
   return out;
  },
  /** The edge of the roof along `rim` from x to X, where it is y and Y high. */
  edge(rim,x,X,y,Y,from){
   if(flat||X-x<.3)return;
   const level=Math.abs(Y-y)<.06,wide=level?roofSlot===16?1.05:roofSlot===4?.9:1.2:1.6,n=Math.max(1,Math.round((X-x)/(lived?wide:wide*2))),thick=roofSlot===4?.028:.013;
   tiny.site.stain=level?2:0;
   let drop=0;
   for(let k=0;k<n;k++){
    const a=x+(X-x)*k/n,z=x+(X-x)*(k+1)/n,out=level?.040+.028*own():.030+.008*own(),h=y+(Y-y)*k/n+.147,g=y+(Y-y)*(k+1)/n+.147;
    const next=k===n-1?0:own()*(level?.014:.006),fall=level?slope*out:-.004;
    const p1=rim.pt(a,h-fall-drop,from+out,.5,out/4),p2=rim.pt(z,g-fall-next,from+out,.5,out/4);
    tiny.face([p1,p2,rim.pt(z,g,from,.5,0),rim.pt(a,h,from,.5,0)],level?roofSlot:0,level?roofTint:worn,level?1:.86);
    tiny.face([rim.pt(a,h-fall-drop-thick,from+out),rim.pt(z,g-fall-next-thick,from+out),p2,p1],0,worn,level?.52:.72);
    drop=next;
   }
   tiny.site.stain=0;
  },
  /** A thin vent of the drains that stands on the roof. */
  roof(){
   if(!flue)return;
   const c=ridges[0];if(!c)return;
   const [a,d]=c,t=.2+.6*own(),l=Math.hypot(d[0]-a[0],d[1]-a[1])||1,off=(own()<.5?-1:1)*(.9+own()),q=[a[0]+(d[0]-a[0])*t-(d[1]-a[1])/l*off,a[1]+(d[1]-a[1])*t+(d[0]-a[0])/l*off];
   if(!inside(q[0],q[1],p)||b.stacks?.some(s=>Math.hypot(s[0]-q[0],s[1]-q[1])<1.3))return;
   const y=height(q)+.05,col=own()<.5?0x5d5f5e:0x8a4a3a;
   const tube=(r,y0,y1,k)=>{for(let i=0;i<6;i++){const s=i*Math.PI/3,v=s+Math.PI/3,at=(m,h)=>[q[0]+r*Math.cos(m),h,q[1]+r*Math.sin(m)];tiny.face([at(s,y0),at(s,y1),at(v,y1),at(v,y0)],0,col,k)}
    tiny.face([0,1,2,3,4,5].map(i=>[q[0]+r*Math.cos(-i*Math.PI/3),y1,q[1]+r*Math.sin(-i*Math.PI/3)]),0,col,k*.6)};
   tube(.055,y,y+.72,1);tube(.095,y+.62,y+.80,.85);tube(.12,y,y+.13,.7);
  },
  begin(){taken=[]},
  take(a,z,y,Y){taken.push([a,z,y,Y])},
  /** Where the pipe at x of the wall ends: a kick away from the wall and a stone that keeps the water off the plinth. */
  spout(e,x,low,col,kicked){
   const {pt,box}=e,[X,,Z]=pt(x,0,.35),g=H(X,Z);
   if(low-g>1.2||g>low+.1)return;
   if(!kicked){
    const w=.041,y=Math.max(g+.16,Math.min(low,g+.26));
    if(low>y)box(tiny,x,y,.0,.074,low-y+.02,.088,col);
    const q=(s,Y,d)=>pt(x+s*w,Y,d),a=[y+.03,.088],k=[g+.085,.235],c=[g+.045,.205],o=[y-.06,.004];
    tiny.face([q(-1,...k),q(1,...k),q(1,...a),q(-1,...a)],0,col,.95);
    tiny.face([q(-1,...c),q(1,...c),q(1,...k),q(-1,...k)],0,0x1d1f1f);
    for(const s of [-1,1]){const f=[q(s,...o),q(s,...c),q(s,...k),q(s,...a)];tiny.face(s<0?f:f.reverse(),0,col,.75)}
    box(tiny,x,y+.02,0,.094,.03,.10,shaded(col,.75));
   }
   // Two raised edges and the wet trough between them.
   const d=kicked?.30:.17,far=.56,wet=shaded(baseStone,.62);
   for(const s of [-1,1])box(tiny,x+s*.145,g-.10,d,.05,.155,far,shaded(baseStone,.92));
   box(tiny,x,g-.10,d,.24,.125,far,wet);
  },
  /** After the windows and the doors of a wall are known. */
  finish(e,front){
   const {length:L,pt,box}=e;
   if(!ordinary||L<3.2)return;
   if(front)taken.push([.1,.9,ground+1.3,ground+2.05]);
   if(service&&!served&&front===serviceFront){
    const high=top-.62;
    for(const x of [L-.48,L-.95,.98]){
     if(!free(x-.24,x+.24,ground+.9,high+.4)||x<.4)continue;
     served=true;
     // The bracket under the eaves with its porcelain, the pipe with the cable and the meter behind a little pane.
     box(tiny,x,high,.0,.05,.40,.03,steel);
     for(const y of [high+.06,high+.29]){
      box(tiny,x,y,.03,.028,.028,.24,steel,true);
      box(tiny,x,y+.028,.215,.052,.05,.052,white,true);box(tiny,x,y+.078,.222,.036,.03,.036,white,true);
      tiny.face([pt(x+.008,y+.075,.24),pt(x+.026,y+.075,.24),pt(x+.026,high-.10,.03),pt(x+.008,high-.10,.03)],0,0x1c1d1d);
     }
     const low=ground+1.42;
     box(tiny,x+.016,low+(serviceBox?.40:0),.004,.03,high-low-(serviceBox?.40:0),.028,serviceBox?0x55585a:0x26282a);
     for(let y=low+.75;y<high-.1;y+=.8)box(tiny,x+.016,y,.0,.06,.018,.036,steel);
     if(serviceBox){
      const col=own()<.6?0xa9adab:0xc9c5b8;
      box(tiny,x,low,.004,.27,.40,.14,col,true);box(tiny,x,low+.40,.0,.30,.014,.165,shaded(col,.75),true);
      plate(e,x-.02,low+.21,.1455,.13,.10,0x1b2124);plate(e,x-.045,low+.10,.1455,.05,.045,0xd2ab2c);plate(e,x+.11,low+.16,.1455,.014,.06,0x55585a);
     }
     break;
    }
   }
   if(vents&&L>4.6)for(const x of [L*.27,L*.73]){
    const y=ground-.285;
    if(H(...pt(x,0).filter((_,i)=>i===0||i===2))>y-.02||!free(x-.3,x+.3,ground-.5,ground-.05))continue;
    box(tiny,x,y-.02,0,.24,.155,home?.020:.014,shaded(baseStone,.84));
    plate(e,x,y,home?.0215:.0155,.19,.115,0x141414);
    for(let k=1;k<5;k++)plate(e,x-.095+k*.038,y,home?.0235:.0175,.007,.115,0x4a4b49);
   }
   if(grille){
    const x=L*(own()<.5?.5:.32),y=ground+2.12;
    if(y+.3<top-.4&&free(x-.2,x+.2,y,y+.22)){
     box(tiny,x,y,.0,.19,.19,.018,white);
     for(let k=0;k<5;k++)plate(e,x,y+.022+k*.031,.019,.15,.012,0x6d6e6b);
    }
   }
   if(pump&&!pumped&&!front){
    const x=[L-.85,.95].find(x=>free(x-.6,x+.6,ground-.1,ground+.85)&&x>.8);
    if(x){
     pumped=true;const y=ground+.10;
     for(const s of [-.27,.27])box(tiny,x+s,y-.05,.0,.035,.05,.40,steel,true);
     box(tiny,x,y,.09,.80,.56,.29,0xdedcd4,true);
     const c=pt(x-.12,y+.28,.3825),n=14,at=(k,r,d)=>pt(x-.12+r*Math.cos(k*2*Math.PI/n),y+.28+r*Math.sin(k*2*Math.PI/n),d);
     for(let k=0;k<n;k++)tiny.face([c,at(k,.225,.3825),at(k+1,.225,.3825)],0,k%2?0x2b2d2e:0x34373a);
     for(const r of [.08,.15,.215])for(let k=0;k<n;k++)tiny.face([at(k,r,.386),at(k,r+.010,.386),at(k+1,r+.010,.386),at(k+1,r,.386)],0,0xbab8b0);
     // The insulated pipe goes into the wall.
     box(tiny,x+.46,y+.10,.0,.05,.55,.05,0xd8d6cf,true);box(tiny,x+.43,y+.10,.05,.05,.05,.18,0xd8d6cf,true);
    }
   }
  }
 };
 return on;
}
