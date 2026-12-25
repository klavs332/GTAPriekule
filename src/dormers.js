import {light as weak,medium} from './device.js';
const rich=!weak&&!medium;
// Dormer roofs come from the secondary LiDAR planes. Windows, flashing,
// cladding and trim are an interpretation; the scan cannot resolve them.
export function dormers({b,fit=b.fit,frame,shell,facade,near,ground,top,height,wall,wallTint,
                         roofSlot,roofTint,trim,windowStyle}) {
  const datum=fit?.eaves!=null?top+.145-fit.eaves:ground-.43;
  let details=b.dormers||[];
  if(b.i===-64150060021005){
    // The scan resolved the large gable, but missed the two smaller lights
    // either side of it. Fit them to the slope without changing the survey.
    const a=b.fit.angle,c=Math.cos(a),s=Math.sin(a);
    const plan=(u,v)=>[b.x+c*u-s*v,b.z+s*u+c*v];
    details=details.concat([6.39,-2.14].map(u=>{
      const [x,z]=plan(u,-4.88);
      return {x,z,kind:'gable',angle:a-Math.PI/2,w:2.08,depth:2.86,top:7.18,pitch:1.04};
    }));
    // Flush roof light above the garage. All four corners use the live
    // roof equation, keeping the inset in the same plane as the tiles.
    for(const [w,h,lift,col] of [[.62,.65,.19,0x563832],[.494,.53,.209,0x536477]]){
      const ps=[[-w,h],[w,h],[w,-h],[-w,-h]].map(([u,v])=>{
        const q=plan(-5.35+u,-3.72+v);
        return [q[0],height(q)+lift,q[1]];
      });
      facade.face(ps,0,col);
    }
  }
  for(let d of details){
    // Align the centre of the street dormer with the paired front doors.
    if(b.i===659613555&&d.angle<0)d={...d,x:-103.9,z:-339.13,w:4.59};
    // The front gable continues out over the pillars of the porch.
    if(b.i===-64150060021005&&d.angle<0&&d.w>4){
      d={...d,x:d.x+1.79*Math.cos(d.angle),z:d.z+1.79*Math.sin(d.angle),
        depth:d.depth+1.79,w:4.39,pitch:1.26};
    }
    // At No. 7 the point cloud resolved only one transverse slope.
    // Centre an interpreted gable on the porch spanning the two returns.
    // Keep the observed pitch and peak, without changing the source record.
    if(b.i===659613517&&d.cross){
      const a=b.fit.angle,c=Math.cos(a),s=Math.sin(a);
      d={...d,kind:'gable',cross:false,x:b.x+3.1*c-6.38*s,z:b.z+3.1*s+6.38*c,
        angle:a+Math.PI/2,w:4.04,depth:10.91};
    }
    const c=Math.cos(d.angle),s=Math.sin(d.angle),half=d.w*.5;
    // U follows the front wall, D runs inward. U cross D points up.
    // At some crossed gables the front is oblique to the crest. The
    // surveyed wall determines the rake, tapering back to the main roof.
    const inward=(u,t)=>d.skew?t+d.skew*u*(1-t/d.depth):t;
    const plan=(u,t)=>{
      const z=inward(u,t);
      return [d.x+s*u-c*z,d.z-c*u-s*z];
    };
    const vertex=(u,t,y,...uv)=>{
      const [x,z]=plan(u,t);
      return [x,y,z,...uv];
    };
    const gable=d.kind==='gable',wing=d.wing,cross=d.cross;
    const roof=(u,t)=>datum+d.top-d.pitch*(gable?Math.abs(u):d.depth-t);
    const floor=(u,t)=>wing?ground-.66:height(plan(u,t))+.145;
    const skirt=wing ? .24 : gable ? .15 : .12,lip=wing ? .28 : .19;
    const thickness=.126;
    const metal=0x5e6568;
    // The main roof remains under the projection. Clip faces to within
    // a few centimetres of it; this also handles transverse slopes whose
    // middle disappears below the main ridge, leaving two visible ends.
    function above(surface,section,tolerance=.035){
      const out=[];
      let a=section.at(-1),v=surface(...a)-floor(...a)+tolerance;
      for(const q of section){
        const w=surface(...q)-floor(...q)+tolerance;
        if((v<0)!==(w<0)){
          const k=v/(v-w);
          out.push([a[0]+k*(q[0]-a[0]),a[1]+k*(q[1]-a[1])]);
        }
        if(w>=0)out.push(q);
        a=q;v=w;
      }
      return out;
    }

    // Map seams down the pitch. The narrow underside closes the portion
    // projecting beyond the wall, so the eaves read from the driver's seat.
    function sheet(l,r,f,t,underside=false,n=0){
      const y=underside?(u,v)=>roof(u,v)-thickness:roof;
      // The main roof can become shallower before it meets a projecting
      // wall. Subdivide across that break before clipping the valley.
      if(!wing&&n<5&&t-f>.25){
        const mid=(f+t)*.5;
        if([l,r].some(u=>Math.abs(floor(u,mid)-.5*(floor(u,f)+floor(u,t)))>.028)){
          sheet(l,r,f,mid,underside,n+1);
          sheet(l,r,mid,t,underside,n+1);
          return;
        }
      }
      const shape=above(y,[[l,f],[r,f],[r,t],[l,t]]);
      if(shape.length<3)return;
      if(underside)shape.reverse();
      const scale=roofSlot===4?3.7:4.5;
      const p=shape.map(([u,v])=>vertex(u,v,y(u,v),(gable?inward(u,v):u)/scale,
                            (gable?Math.abs(u):-v)*Math.hypot(1,d.pitch)/4));
      if(underside)near.face(p,0,trim,.54);
      else shell.face(p,roofSlot,roofTint);
    }
    const left=-half-skirt,right=half+skirt,front=-lip,end=d.depth+(wing ? .19 : .035);
    const us=[left,0,right];
    if(cross&&b.fit){
      const a=b.fit.angle;
      const ridge=([x,z])=>(z-b.z)*Math.cos(a)-(x-b.x)*Math.sin(a)-b.fit.offset;
      const v0=ridge(plan(0,0)),dv=ridge(plan(1,0))-v0;
      const u=-v0/dv;
      if(u>left+.02&&u<right-.02&&Math.abs(u)>.02)us.splice(1,1,u);
    }
    for(let i=1;i<us.length;i++){
      const l=us[i-1],r=us[i];
      // Both near and distant LODs share the same upper surface.
      sheet(l,r,front,end);
      sheet(l,r,front,0,true);
      sheet(l,r,d.depth,end,true);
    }
    sheet(left,-half,0,d.depth,true);
    sheet(half,right,0,d.depth,true);

    // Walk the perimeter with an outward winding. Subdivide only at
    // changes of slope. The bottom of each wall follows the host roof.
    function edge(a,b,rim){
      const [u0,t0]=a,du=b[0]-u0,dt=b[1]-t0;
      const F=frame(plan(...a),plan(...b));
      const {pt,length}=F;
      function sample(x){
        const u=u0+x*du/length,t=t0+x*dt/length;
        const cap=roof(u,t),deck=floor(u,t);
        return {x,cap,deck,gap:cap-deck};
      }
      function piece(q,r,n){
        if(n<5){
          const mid=sample((q.x+r.x)/2);
          if(Math.abs(mid.deck-(q.deck+r.deck)*.5)>.025){
            piece(q,mid,n+1);piece(mid,r,n+1);
            return;
          }
        }
        if(q.gap<=.002&&r.gap<=.002)return;
        if(q.gap<0||r.gap<0){
          const cut=sample(q.x+(r.x-q.x)*q.gap/(q.gap-r.gap));
          if(q.gap<0)q=cut;else r=cut;
        }
        if(r.x-q.x<.002)return;
        const bottom=p=>Math.max(p.deck-.045,p.cap-thickness);
        if(rim){
          shell.face([pt(q.x,bottom(q)),pt(r.x,bottom(r)),
                      pt(r.x,r.cap),pt(q.x,q.cap)],0,trim,.87);
          if(Math.min(q.gap,r.gap)>.17){
            near.face([pt(q.x,q.cap-.03,.006),pt(r.x,r.cap-.03,.006),
                       pt(r.x,r.cap,.006),pt(q.x,q.cap,.006)],0,metal);
          }
          return;
        }
        if(Math.max(q.gap,r.gap)<thickness-.03)return;
        const unit=wall===3?3.15:4;
        const low=p=>p.deck-.08;
        const high=p=>Math.max(low(p)+.01,p.cap-thickness+.018);
        const v=(p,y,ao)=>pt(p.x,y,0,p.x/unit,(ground-y)/unit,ao);
        const shoulder=p=>Math.max(low(p)+.004,high(p)-.22);
        shell.face([v(q,low(q),.81),v(r,low(r),.81),
                    v(r,shoulder(r),.97),v(q,shoulder(q),.97)],wall,wallTint);
        shell.face([v(q,shoulder(q),.97),v(r,shoulder(r),.97),
                    v(r,high(r),.59),v(q,high(q),.59)],wall,wallTint);
        if(!wing&&Math.min(q.gap,r.gap)>.25){
          // Flashing turns up the cheek and casts a dark contact line.
          near.face([pt(q.x,q.deck-.024,.01),pt(r.x,r.deck-.024,.01),
                     pt(r.x,r.deck+.067,.01),pt(q.x,q.deck+.067,.01)],0,metal,.82);
        }
      }
      piece(sample(0),sample(length),0);
    }
    for(const rim of [false,true]){
      const w=rim?right:half,f=rim?front:0,t=rim?end:d.depth;
      for(const side of gable?[[-w,0],[0,w]]:[[-w,w]]){
        edge([side[0],f],[side[1],f],rim);
        edge([side[1],t],[side[0],t],rim);
      }
      edge([w,f],[w,t],rim);
      edge([-w,t],[-w,f],rim);
    }

    const F=frame(plan(-half,0),plan(half,0));
    const style=windowStyle>=10&&windowStyle<=15?windowStyle:11;
    function light(face,x,y,w,h,index){
      const {panel,box}=face;
      const room=Math.abs(index*7+b.i)%5;
      const tile=style+(room===3?16:room===1?10:0);
      panel(facade,x,y-.038,.013,w+.106,h+.102,0,0x514c44);
      panel(facade,x,y,.033,w,h,tile,room===1?0xe3e9ee:0xfffdf5);
      for(const a of [-1,1])box(near,x+a*(w*.5+.031),y-.036,.018,.062,h+.083,.066,trim);
      box(near,x,y+h,.022,w+.18,rich?.062:.077,rich?.07:.089,trim);
      box(near,x,y-(rich?.04:.069),.017,w+.205,rich?.03:.078,rich?.12:.152,trim,true);
    }
    if(wing){
      // The sampled lean-to at Aizputes 17 projects under the side of
      // the taller house at positive U. Keep this junction unglazed.
      const span=d.w-1.82;
      F.box(near,span/2,ground-.26,.005,span,.32,.035,0x8a8882);
      const dh=Math.min(2.07,roof(0,0)-ground-.26);
      F.panel(facade,1.08,ground-.14,.052,1.26,dh,9,0x967965);
      F.box(near,1.08,ground-.6,0,1.55,.47,.59,0x9c9b8e);
      for(const x of [span*.53,span*.82])light(F,x,ground+.75,1.14,1.03,Math.round(x));
      const side=frame(plan(-half,d.depth),plan(-half,0));
      for(const k of [.25,.65])light(side,k*d.depth,ground+.81,1.33,1.18,Math.round(k*10));
      continue;
    }
    if(cross)continue;
    // The glazing and door above the balcony at No. 7 are in elevation().
    // There is only a small round vent in the otherwise solid gable.
    if(b.i===659613517){
      const m=F.length*.5,y=roof(0,0)-.89;
      for(const [r,z,col] of [[.188,.044,0x573e34],[.132,.061,0x393935]]){
        facade.face(Array.from({length:14},(_,i)=>{
          const a=i*Math.PI/7;
          return F.pt(m+r*Math.cos(a),y+r*Math.sin(a),z);
        }),0,col);
      }
      continue;
    }
    if(b.i===-64150060021005&&d.angle<0&&d.w<3){
      light(F,F.length/2,roof(0,0)-1.96,1.02,1.02,0);
      continue;
    }
    if(b.i===-64150060021005&&d.angle<0&&d.w>4){
      // Baznīcas 8, a continuous semicircular fanlight in the front gable.
      const m=F.length/2,sill=roof(0,0)-2.51,trim=0x513a33;
      const pt=(i,r,z)=>F.pt(m-r*Math.cos(i*Math.PI/20),sill+r*.866*Math.sin(i*Math.PI/20),z);
      for(let i=0;i<20;i++){
        facade.face([F.pt(m,sill,.045),pt(i+1,1.103,.045),pt(i,1.103,.045)],0,
          [0x495661,0x535f68,0x59666e,0x4c575c][Math.floor(i/5)]);
        facade.face([pt(i,1.08,.078),pt(i+1,1.08,.078),pt(i+1,1.22,.078),pt(i,1.22,.078)],0,trim);
      }
      F.box(facade,m,sill-.095,.029,2.52,.113,.154,trim,true);
      F.box(near,m,sill,.057,.044,.917,.028,trim);
      continue;
    }
    // Try paired lights where both fit underneath the rake. A small
    // projection can accommodate a single low attic window or just trim.
    const maxCount=gable?(d.w>=5.6?2:1):Math.max(1,Math.min(3,Math.floor(d.w/1.94)));
    for(let count=maxCount;count>0;count--){
      const step=gable?Math.min(1.75,d.w*.275):Math.min(2.38,d.w/count);
      const w=Math.min(gable?1.06:1.28,step*.68,d.w-.62);
      const span=step*(count-1)+w;
      const floorY=Math.max(...[-span*.5,0,span*.5].map(u=>floor(u,0)));
      const cap=roof(span*.5,0)-.30;
      const space=cap-floorY-.19;
      if(space<.61)continue;
      const h=Math.min(space,1.39,w*1.35);
      const y=floorY+.19+Math.min(.62,(space-h)*.56);
      for(let j=0;j<count;j++){
        const centre=step*(j-(count-1)*.5);
        // A projecting vestibule can occupy part of the window band.
        // Keep the head line level and avoid glazing below its roof.
        let sill=y;
        for(const q of b.projections||[]){
          if(!q.height||!q.p?.length)continue;
          const across=q.p.map(([x,z])=>(x-d.x)*s-(z-d.z)*c);
          const ahead=q.p.map(([x,z])=>(x-d.x)*c+(z-d.z)*s);
          if(Math.max(...ahead)<.22||Math.min(...ahead)>.55)continue;
          if(Math.min(...across)<centre+w*.5&&Math.max(...across)>centre-w*.5)
            sill=Math.max(sill,datum+q.height+.16);
        }
        if(y+h-sill>=.59)light(F,F.length*.5+centre,sill,w,y+h-sill,j);
      }
      break;
    }
  }
}
