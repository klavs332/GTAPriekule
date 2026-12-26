// The small things on the ordinary houses that a flat wall lacks from close by: ridge caps, gutters,
// casings, sills, cellar lights, lamps, letter boxes, dishes and roof ladders. Walls, roofs, windows and
// doors stay where the survey has them. What a certain house has of these is a guess from its number.
import {H} from './height.js';
import {festive} from './season.js';
import {ultra} from './device.js';
import {bleached,extras} from './house-extras.js';

const zinc=0x8d9293,dark=0x4b4f50;
const shaded=(hex,k)=>{const c=[16,8,0].map(s=>Math.max(0,Math.min(255,Math.round((hex>>s&255)*k))));return c[0]<<16|c[1]<<8|c[2]};

export function trims({b,shell,facade,near,tiny,ridges,height,frame,ground,top,storey,slope,flat,simple,shed,dwelling,flats,wood,brick,home,
  wallTint,roofTint,roofSlot,baseStone,trim,sash,prewar,garage,plant,edges,p,outline,inside,axis:[ca,sa],random}){
  const own=random(b.i^0x3c6ef372),lived=!shed&&!garage&&!plant,gutters=own()<.86&&lived&&!flat,
    metalwork=prewar?0x6b6259:own()<.5?zinc:own()<.6?0xb9bab4:0x5a4a40,
    rafters=lived&&!flat&&simple&&!home&&(wood||prewar)&&own()<.7,cellar=lived&&!wood&&!flats&&own()<.45,
    dishes=lived&&(flats?.5:.20)>own(),ladder=lived&&!flat&&!flats&&slope>.38&&!b.dormers?.length&&own()<.34,lamp=own(),post=own(),
    barrel=lived&&!flats&&own()<.36,bench=own(),meter=own();
  let dished=false,watered=false,metered=false;
  const more=ultra?extras({b,facade,tiny,ridges,height,ground,top,slope,flat,simple,lived,flats,wood,home,cellar,roofTint,roofSlot,baseStone,prewar,p,inside,random}):null;
  /** A strip between two lines in space that faces up. */
  function strip(batch,a,c,d,e,id,col,tint){
    const up=(c[2]-a[2])*(d[0]-a[0])-(c[0]-a[0])*(d[2]-a[2]);
    batch.face(up>0?[a,c,d,e]:[e,d,c,a],id,col,tint);
  }
  /** A bar of w by h along a line that runs up a roof, seen from above and the sides. */
  function bar(batch,a,d,w,h,col){
    const dx=d[0]-a[0],dz=d[2]-a[2],l=Math.hypot(dx,dz)||1,x=-dz/l*w/2,z=dx/l*w/2;
    const at=(q,s,k)=>[q[0]+s*x,q[1]+k,q[2]+s*z];
    strip(batch,at(a,-1,h),at(d,-1,h),at(d,1,h),at(a,1,h),0,col);
    for(const s of [-1,1]){
      const q=[at(a,s,0),at(d,s,0),at(d,s,h),at(a,s,h)];
      batch.face(s>0?q.reverse():q,0,col);
    }
  }
  return {
    more,
    roof(){
      if(flat)return;
      more?.roof();
      const tile=roofSlot===4,wide=tile?.15:.17,tint=ultra?bleached(roofTint):roofTint,col=tile?shaded(tint,.88):roofSlot===16?shaded(tint,.94):shaded(tint,.90);
      for(const [a,d] of ridges){
        const dx=d[0]-a[0],dz=d[1]-a[1],l=Math.hypot(dx,dz),nx=-dz/l*wide,nz=dx/l*wide;
        const crown=q=>[q[0],height(q)+.145+(tile?.075:.05),q[1]],foot=(q,s)=>{const t=[q[0]+nx*s,q[1]+nz*s];return [t[0],height(t)+.145+(tile?.035:.018),t[1]]};
        const settle=(q,k)=>[q[0],q[1]+k,q[2]];
        if(more)for(const [u,v] of more.pieces(a,d))for(const s of [-1,1])strip(facade,settle(crown(u),u[2]),settle(crown(v),v[2]),settle(foot(v,s),v[2]/2),settle(foot(u,s),u[2]/2),0,col,s>0?1:.96);
        else for(const s of [-1,1])strip(facade,crown(a),crown(d),foot(d,s),foot(a,s),0,col,s>0?1:.96);
      }
    },
    /** What runs along a whole wall. */
    wall(i,e,front){
      const {length:L,box,pt,panel}=e,base=ground-.04;
      more?.begin();
      if(!lived)return;
      const along=Math.abs(e.tx*ca+e.tz*sa)>.83;
      if(gutters&&!home&&along&&L>2.4){
        const a=outline[i],d=outline[(i+1)%outline.length],y=(height(a)+height(d))/2+.145;
        if(Math.abs(height(a)-height(d))<.12){
          const out=simple?.262:.02;
          box(near,L/2,y-.135,out,L+(simple?.5:0),.10,.12,metalwork,true);
          for(let x=.4;x<L;x+=1.1)box(tiny,x,y-.150,out-.02,.022,.13,.15,shaded(metalwork,.7));
          if(simple){
            // The swan neck from the gutter back to the pipe on the wall.
            for(const x of L>14?[.16,L-.16]:[.16]){
              box(near,x,y-.34,.03,.075,.21,.10,metalwork);
              near.face([pt(x-.04,y-.14,.33),pt(x+.04,y-.14,.33),pt(x+.04,y-.34,.10),pt(x-.04,y-.34,.10)].reverse(),0,metalwork,.85);
              if(barrel&&!front&&!watered&&L>3){watered=true;more?.take(x-.6,x+.7,ground-1,ground+1);butt(e,x<L/2?x+.12:x-.12)}
              for(let y1=ground+.7;y1<top-.8;y1+=1.9)box(tiny,x,y1,0,.11,.035,.10,dark);
            }
          }
        }
      }
      if(!wood&&!home&&L>2)box(near,L/2,base-.045,0,L,.05,.032,baseStone);
      if(wood&&!home){
        // Water board above the plinth and boards on the corners.
        box(near,L/2,base-.05,.0,L,.10,.035,trim);
        for(const x of [.07,L-.07])box(near,x,base,.002,.13,top-base,.026,trim);
      }
      if(rafters&&along&&L>3)for(let x=.35;x<L-.1;x+=.86){
        const q=pt(x,0,.02),u=pt(x,0,.25),y=height([q[0],q[2]])+.02,v=height([u[0],u[2]])+.02;
        for(const s of [-.04,.04])tiny.face(s<0?[pt(x+s,y-.13,.0),pt(x+s,v-.09,.25),pt(x+s,v,.25),pt(x+s,y,.0)].reverse():[pt(x+s,y-.13,.0),pt(x+s,v-.09,.25),pt(x+s,v,.25),pt(x+s,y,.0)],0,trim,.8);
        tiny.face([pt(x-.04,y-.13,.0),pt(x+.04,y-.13,.0),pt(x+.04,v-.09,.25),pt(x-.04,v-.09,.25)],0,trim,.45);
      }
      if(cellar&&!front&&along&&L>5)for(let n=0,k=Math.floor(L/3.6);n<k;n++){
        const x=(n+.5)*L/k;
        panel(tiny,x,ground-.35,.012,.56,.24,13,0xd8d6cf);
        box(tiny,x,ground-.378,0,.66,.026,.05,baseStone);
      }
      // A vent brick high on the wall, a dish where the sky to the south is open.
      if(L>4&&!wood&&own()<.4)for(let k=0;k<4;k++)box(tiny,L*.5+.9,top-.62+k*.045,.002,.20,.018,.016,dark);
      // The grey cupboard of the electricity meter.
      if(meter<.5&&!metered&&!front&&L>3.4){
        metered=true;
        const x=L-.62,y=ground+1.05;
        box(tiny,x,y,.002,.34,.46,.15,0x9b9f9e,true);box(tiny,x,y+.46,0,.38,.02,.18,0x7f8382,true);
        box(tiny,x,y-1.2,.03,.035,1.2,.035,0x7f8382);more?.take(x-.2,x+.2,y-1.2,y+.5);
      }
      if(dishes&&!dished&&!front&&-e.tx<.35&&L>3.5){
        dished=true;more?.take(L-1.15,L-.35,top-1.8,top);dish(e,L-.75,Math.max(ground+1.9,top-(flats?1.2:.85)));
      }
    },
    window(e,s,sill,w,h,{material,tint,pitch,band,base,flowers}){
      const {pt,box}=e,room=pitch>w+.30,left=s-w/2,right=s+w/2,head=sill+h;
      more?.take(left-.16,right+.16,sill-.2,head+.2);
      if(wood){
        // Flat boards round the window with a drip board on top.
        const board=Math.min(.10,Math.max(.03,(pitch-w)*.32));
        for(const x of [left-board/2+.004,right+board/2-.004])box(near,x,sill-.03,0,board,h+.045,.062,sash);
        box(near,s,head,0,w+board*2+.03,.105,.068,sash);
        box(near,s,head+.105,0,w+board*2+.10,.020,.105,sash,true);
        box(near,s,sill-.105,0,w+board*2,.078,.060,sash);
        box(near,s,sill-.030,0,w+.08,.024,.115,trim,true);
      }else{
        // The edge of the render or brick round the opening, a few centimetres proud of the wall.
        const d=.0452,q=[[left,sill],[right,sill],[right,head],[left,head]];
        if(band&&room){
          for(const x of [left-.055,right+.055])box(near,x,sill-.01,0,.11,h+.02,.058,sash);
          box(near,s,head,0,w+.22,.11,.058,sash);
        }else for(let k=0;k<4;k++){
          const [x,y]=q[k],[u,v]=q[(k+1)%4],n=k===0?[0,-.05]:k===1?[.05,0]:k===2?[0,.05]:[-.05,0];
          near.face([pt(x+n[0],y+n[1],0),pt(u+n[0],v+n[1],0),pt(u,v,d),pt(x,y,d)],1,tint,k===0?.62:k===2?.98:.90);
        }
        box(near,s,sill-.030,0,w+.12,.022,.118,flats||prewar?metalwork:trim,true);
      }
      // Rain runs off the sill and stains the wall below it.
      const foot=Math.max(base+.02,sill-1.25);
      if(sill-.05-foot>.25){
        const [x,,z]=pt(s,0),reach=Math.max(1,height([x,z])-.31-base),k=y=>.74+.26*Math.min(1,(y-base)/reach),r=w/2+.10;
        near.site.stain=1;
        near.face([pt(s-r,foot,.0065,0,1,k(foot)),pt(s+r,foot,.0065,1,1,k(foot)),pt(s+r,sill-.03,.0065,1,0,k(sill)),pt(s-r,sill-.03,.0065,0,0,k(sill))],material,tint);
        near.site.stain=0;
      }
      if(flowers&&!festive){
        box(near,s,sill-.02,.13,w*.76,.15,.17,0x7d4a3a,true);
        for(let j=-4;j<=4;j++)for(const t of [0,1]){
          const x=s+(j+t*.5)*w*.082,y=sill+.11+.03*Math.sin(j*2+t),d=.15+.07*t;
          box(near,x,y,d,.085,.09+.04*Math.sin(j+t),.07,t?0x47632f:0x3c5628,true);
          if((j+t)%2)box(tiny,x,y+.09+.03*Math.cos(j*3),d+.02,.045,.045,.05,j%3?0xa8323c:0xd88a90,true);
        }
      }
    },
    /** Lamp, letter box and a grid for the shoes at the front door. */
    door(e,s,y,w,dh,main){
      more?.take(s-w/2-.75,s+w/2+.75,y-1,y+dh+.35);
      if(!main)return;
      const {box}=e,side=lamp<.5?-1:1,x=s+side*(w/2+.30);
      if(x<.25||x>e.length-.25)return;
      if(lamp<.8){
        box(tiny,x,y+1.90,0,.085,.13,.045,0x3a3b3a,true);
        box(tiny,x,y+1.86,.045,.11,.20,.10,0xdcd8c6,true);
        box(tiny,x,y+2.06,.03,.15,.022,.14,0x3a3b3a,true);
      }
      if(post<.6&&!flats){
        const col=[0x3d5a49,0x6d7275,0x3e4a63,0x6b3a30][Math.floor(post*20)%4],u=s-side*(w/2+.34);
        if(u>.3&&u<e.length-.3){
          box(tiny,u,y+1.12,.004,.29,.36,.09,col,true);
          box(tiny,u,y+1.48,.0,.32,.024,.12,shaded(col,.8),true);
          box(tiny,u,y+1.38,.094,.21,.022,.004,0x191b1c);
        }
      }
      // A plank bench by the wall, clear of the steps.
      const u=s+(bench<.13?-1:1)*(w/2+1.42);
      if(bench<.26&&!flats&&u>.9&&u<e.length-.9){
        const [px,,pz]=e.pt(u,0,.3),g0=H(px,pz),wooden=bench<.1?0x7a5a3c:0x8a8175;
        for(const a of [-.55,.55])box(tiny,u+a,g0-.1,.14,.07,.52,.30,0x5e5046,true);
        for(const d of [.12,.24,.36])box(tiny,u,g0+.42,d,1.42,.035,.10,wooden,true);
      }
      box(tiny,s,y+.012,.10,Math.min(.72,w*.7),.018,.42,0x3b3936);
    },
    /** The head of a chimney at the height y: a wider course, a thin slab, soot and the flues. */
    stack(axis,y,w,d,col){
      axis.box(facade,.5,y-.24,-d/2-.035,w+.07,.15,d+.07,shaded(col,.74),true,3);
      axis.box(facade,.5,y-.09,-d/2+.004,w-.008,.11,d-.008,shaded(col,.50),true,3);
      axis.box(facade,.5,y+.02,-d/2-.055,w+.11,.055,d+.11,0x8a8780,true);
      axis.box(near,.5,y+.075,-d/2+.10,w-.22,.05,d-.20,0x1d1b1a);
      if(!ladder)return;
      // A roof ladder from the eaves to the chimney.
      const [x0,,z0]=axis.pt(.5,0),n=[-sa,ca],k=height([x0+n[0]*.6,z0+n[1]*.6])<height([x0-n[0]*.6,z0-n[1]*.6])?1:-1;
      const at=(t,s)=>{const q=[x0+k*n[0]*t+ca*s,z0+k*n[1]*t+sa*s];return [q[0],height(q)+.145+.05,q[1]]};
      let far=.4;while(far<9&&inside(...[at(far+.2,0)].map(q=>[q[0],q[2]])[0],p))far+=.2;
      if(far<1.4)return;
      for(const s of [-.19,.19])bar(near,at(.35,s),at(far,s),.045,.05,0x5c5148);
      for(let t=.55;t<far;t+=.34){
        const a=at(t,-.2),d1=at(t,.2);bar(near,a,d1,.04,.045,0x6a5e53);
      }
    }
  };
  /** A water butt under the downpipe. */
  function butt(e,x){
    const [px,,pz]=e.pt(x,0,.42),y=H(px,pz)-.08,n=12,col=own()<.55?0x2f5478:0x4a4d4a,ring=[[.25,0],[.285,.28],[.29,.6],[.262,.93]];
    const at=(r,h,k)=>{const a=k*2*Math.PI/n;return e.pt(x+r*Math.cos(a),y+h,.42+r*Math.sin(a))};
    for(let k=0;k<n;k++){
      for(let j=1;j<4;j++)tiny.face([at(...ring[j-1],k),at(...ring[j-1],k+1),at(...ring[j],k+1),at(...ring[j],k)].reverse(),0,col,j===2?1:.94);
      tiny.face([e.pt(x,y+.86,.42),at(.255,.86,k),at(.255,.86,k+1)],0,0x1f2a2c);
    }
  }
  function dish(e,x,y){
    const {box,pt}=e;
    box(tiny,x,y-.20,.0,.045,.40,.04,0x6e6e6b,true);box(tiny,x,y-.03,.03,.03,.03,.20,0x6e6e6b,true);
    const c=pt(x,y,.21),n=16,r=.31;
    for(let i=0;i<n;i++){
      const rim=k=>{const a=k*2*Math.PI/n;return pt(x+r*Math.cos(a),y+.05+r*1.06*Math.sin(a),.31-.10*Math.sin(a))};
      tiny.face([c,rim(i),rim(i+1)],0,0xc9c8c2);
    }
    box(tiny,x,y-.26,.30,.022,.022,.34,0x6e6e6b,true);box(tiny,x,y-.27,.62,.06,.09,.07,0xb9b8b2,true);
  }
}
