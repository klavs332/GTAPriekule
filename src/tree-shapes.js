// The trees grow here: a trunk, limbs that reach for the outline of the crown, side branches on them and
// sprays of leaves at their ends. Every level of detail comes from the same skeleton, so a tree keeps its
// shape when it is drawn more simply. Units are parts of the height; the width is scaled separately.
//
// Each corner also learns how much light reaches it through the leaves: `glow` holds the share that comes
// from everywhere and the direction it mostly comes from. The shader asks it about the sun and the sky.
import * as T from 'three';
import {festive} from './season.js';
import {part} from './device.js';
const {pick,ultra}=part('koki');
import {once} from './once.js';

const TAU=Math.PI*2,{sin,cos,hypot,sqrt,min,max}=Math;
export function seeded(state=918273){
 return ()=>(state=(Math.imul(state,1664525)+1013904223)>>>0)/4294967296;
}
/** Leaf pictures: the row of a species in the atlas. The left tile is one spray, the right one a whole mass of them. */
const LINDEN=0,MAPLE=1,OAK=2,ASH=3,BIRCH=4,SPRUCE=5,PINE=6,APPLE=7;
const FURROWS=2,WHITE=3,SCALES=4,PLATES=5; // kinds of bark, after 0 leaves and 1 needles
/**
 * from: where the crown begins, wide: where it is widest, foot: how wide it still is at its bottom, tip: how blunt the top is,
 * rise: how steeply the limbs leave the trunk (0 straight out), arch: whether they bend over (+) or up (-) at the end,
 * uneven: how much their lengths differ, side: the length of side branches, girth: the radius of the trunk.
 */
const linden={leaf:LINDEN,bark:FURROWS,tint:[.205,.190,.165],from:.17,wide:.36,foot:.62,tip:2,rise:.50,arch:.05,uneven:.20,side:.56,girth:.0165,limbs:25,card:.100};
const maple={...linden,leaf:MAPLE,tint:[.215,.195,.165],from:.20,wide:.45,foot:.55,tip:2.3,rise:.40,arch:-.03,uneven:.18,side:.54,girth:.0165,card:.100};
const oak={...linden,leaf:OAK,tint:[.185,.172,.150],from:.19,wide:.50,foot:.60,tip:2.6,rise:.22,arch:-.05,uneven:.30,side:.54,girth:.021,limbs:21,kink:.055,card:.094};
const ash={...linden,leaf:ASH,tint:[.235,.222,.195],from:.27,wide:.56,foot:.42,tip:2.1,rise:.55,arch:-.05,uneven:.34,side:.50,girth:.0145,limbs:19,card:.108};
const birch={leaf:BIRCH,bark:WHITE,tint:[.80,.77,.70],from:.20,wide:.38,foot:.46,tip:1.45,rise:.72,arch:.09,uneven:.30,side:.34,girth:.0115,limbs:19,card:.082,strands:.10};
const apple={...linden,leaf:APPLE,tint:[.19,.172,.150],from:.16,wide:.50,foot:.64,tip:2.3,rise:.45,arch:.05,uneven:.24,side:.54,girth:.021,limbs:17,kink:.03,card:.135};
const pine={leaf:PINE,bark:PLATES,tint:[.23,.185,.155],from:.48,wide:.68,foot:.69,tip:3,rise:.23,arch:-.06,uneven:.49,side:.40,girth:.0135,limbs:15,kink:.045,card:.078,bare:true};
const spruce={leaf:SPRUCE,bark:SCALES,tint:[.20,.165,.135],girth:.0135,cone:true};
/** `across` is the width of the crown when the tree is as wide as it is tall. */
const airy={...linden,across:.86,from:.19,wide:.40,foot:.60,tip:2.3,rise:.51,arch:.046,limbs:20,card:.084,girth:.017,uneven:.33,kink:.035,side:.60,leaders:5,seed:15606};
const leaning={...linden,across:.85,from:.17,wide:.48,foot:.39,tip:2.45,rise:.66,arch:.005,limbs:23,card:.098,girth:.020,uneven:.30,kink:.037,side:.58,leaders:5,seed:15229,lean:[.24,-.1488]};
const round={...linden,across:.89,from:.14,wide:.44,foot:.60,tip:2.15,rise:.64,arch:.034,limbs:32,uneven:.15,card:.106,girth:.021,kink:.026,side:.54,leaders:6,seed:14931};
// Reuse the three linden slots so all four views of each tree still fit in the atlas.
export const AIRY=0,LEANING=8,ROUND=12;
export const kinds=[
 airy,{...maple,across:.877},{...oak,across:.652},{...ash,across:.81},
 {...birch,across:.54},{...birch,across:.607,strands:.135,arch:.12,from:.24},{...spruce,across:.585},{...pine,across:.465},
 leaning,{...maple,across:.877,from:.07,limbs:26},{...oak,across:.652,from:.08,limbs:24},{...apple,across:.81},
 round,
 {...linden,across:.59,from:.28,wide:.50,foot:.50,uneven:.28,limbs:25,girth:.0135,card:.088},
 {...birch,across:.63,strands:.17,arch:.13,limbs:20},{...linden,across:.46,girth:.031,card:.16,shoots:19}
];
/** The limes at the kerb of Raiņa iela are cut back every few years. */
export const POLLARD=kinds.length-1;
/** Numbers of parts per level of graphics: side branches, sprays on each, sides of the trunk, limbs and side branches. */
const near=pick({subs:3,cards:2,trunk:5,limb:3,sub:0,bend:2},{subs:4,cards:2,trunk:6,limb:3,sub:0,bend:2},{subs:5,cards:3,trunk:8,limb:4,sub:3,bend:3},{subs:7,cards:5,trunk:12,limb:6,sub:3,bend:4});
/** Without leaves the twigs count: some of them are real, and the few pictures at their ends are thin and larger. */
const twigs=pick({subs:3,real:0,cards:1,size:2.3,strands:1},{subs:4,real:0,cards:1,size:2.0,strands:1},{subs:5,real:2,cards:1,size:1.75,strands:2},{subs:7,real:3,cards:2,size:1.40,strands:3});
// When there are fewer boughs, stagger them vertically and spread the
// needles wider so the trunk doesn't show through in horizontal bands.
const whorls=pick([9,5,.11,1.48],[11,5,.085,1.29],[17,6,.03,1],[26,8,.03,1]);
const sparseSpruce=pick(true,true,false);

const add=(a,b,k=1)=>[a[0]+b[0]*k,a[1]+b[1]*k,a[2]+b[2]*k];
const mixed=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t];
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const unit=v=>{const l=hypot(...v)||1;return [v[0]/l,v[1]/l,v[2]/l]};
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
// Sample the wood itself. A fork needs to join the visible segments,
// including on a trunk which wanders off its mathematical centre line.
function onWood(p,t){
 const s=t*(p.length-1),i=min(p.length-2,Math.floor(s));
 return mixed(p[i],p[i+1],s-i);
}

/** The branches as {p,r} (points and radii) and the sprays as {at,up,side,w,h,tile,...}, all along one seed. */
function grow(kind,seed){
 const R=seeded(seed),wood=[],cards=[],some=()=>[R()*2-1,R()*2-1,R()*2-1];
 for(let i=0;i<4;i++)R();
 const lean=[(R()-.5)*.09,(R()-.5)*.09],turn=R()*TAU,bow=(.012+.012*R())*(kind.cone?.27:kind.bare?.65:1);
 if(kind.lean){lean[0]+=kind.lean[0];lean[1]+=kind.lean[1]}
 const trunk=y=>[lean[0]*y+bow*sin(y*9+turn)*min(1,y*4),y,lean[1]*y+bow*cos(y*7+turn)*min(1,y*4)];
 const girth=y=>kind.girth*max(.10,(1.03-y)**(kind.cone?1:.85));
 const leafyTip=kind.leaf===LINDEN&&kind.leaders&&!kind.leafless;
 const spine=[-.04,-.004,.007,.02,.04,.075,.15,.25,.37,.50,.63,.76,.88];
 if(!leafyTip)spine.push(.97);
 wood.push({p:spine.map(trunk),r:spine.map(y=>girth(y)*(kind.leafless?1-.75*max(0,y-.55)/.42:1)),main:true});
 const half=kind.across/2;
 if(kind.cone){
  const [n,m,jitter,spread]=whorls;
  for(let i=0;i<n;i++){
   const f=i/(n-1),y=.14+.82*f**.92;
   for(let k=0;k<m;k++){
    const a=(k+R()*.45)*TAU/m+i*1.31,reach=half*((1-f)**(sparseSpruce?.69:.80)*1.02+.035)*(.80+.34*R()),u=[cos(a),0,sin(a)];
    // The old boughs below hang and turn up at their ends, the young ones above still point to the sky.
    const slope=-.35+.98*f**1.25+(R()-.5)*.26,root=trunk(y+(R()-.5)*jitter),drop=max(-root[1]+.04,reach*slope);
    const knee=add(add(root,u,reach*.52),[0,1,0],drop*.62-reach*.05),tip=add(add(root,u,reach),[0,1,0],drop+reach*.05);
    const across=[-u[2],0,u[0]],roll=(R()-.5)*(sparseSpruce?2.45:.7),wide=max(reach*.74,.035)*spread,lum=.84+.30*R(),warm=(R()-.5)*.22;
    const flat=unit(add(across,[0,1,0],roll));
    cards.push({bend:[root,knee,tip],side:flat,w:wide,h:reach,tile:SPRUCE,lum,warm,root});
    // Twigs hang from both sides of the bough.
    const fall=max(.045,reach*.45)*(.65+.6*R())*spread,down=unit(add([0,-1,0],across,(R()-.5)*.78));
    const hang=q=>add(q,down,fall*.43);
    cards.push({bend:[hang(root),hang(knee),hang(tip)],side:down,w:fall,h:reach,tile:SPRUCE+8,lum:lum*.95,warm,root});
   }
  }
  cards.push(...[0,1.57].map(a=>({bend:[trunk(.86),trunk(.94),[trunk(1)[0],1.02,trunk(1)[2]]],side:[cos(a),0,sin(a)],w:.055,h:.16,tile:SPRUCE,lum:1.05,warm:.05,root:trunk(.9)})));
  return {wood,cards};
 }
 if(kind.shoots){
  // Many upright shoots grow from one knuckle above head height.
  const fork=[.037,.42,-.014],n=Math.round(kind.shoots*pick(.55,.62,.8,1)*(kind.leafless?1.5:1));
  wood[0]={p:[[0,-.04,0],[0,-.004,0],[0,.02,0],[.002,.05,.002],[.008,.13,.01],[.02,.27,.002],[.032,.385,-.012],[.036,.415,-.014],[.037,.44,-.014],[.038,.455,-.014]],r:[1,1,.94,.88,.80,.70,.72,.92,.74,.12].map(v=>v*kind.girth),main:true};
  for(let i=0;i<n;i++){
   const a=i*2.39996,r=.04+.19*R(),y=.98-r*.9-.095*R(),lum=.90+.22*R(),elbow=[fork[0]+sin(a)*r*.44,.54+.09*R(),fork[2]+cos(a)*r*.52],tip=[fork[0]+sin(a)*r,y,fork[2]+cos(a)*r],T=unit(add(tip,elbow,-1));
   wood.push({p:[fork,elbow,tip],r:kind.leafless?[.0058,.0034,.0007]:[.012,.0065,.0015]});
   for(let c=0,m=kind.leafless?twigs.cards+3:near.cards+4;c<m;c++)spray(mixed(elbow,tip,(c+.8*R())/(m-.5)),unit(add(T,[sin(a+2.4*c),.2,cos(a+2.4*c)],kind.leafless?.45:.8)),kind.card*pick(1.35,1.3,1.1,kind.leafless?1.1:.92),lum);
  }
  return {wood,cards};
 }
 const {limbs}=kind,n=Math.round(limbs*pick(.62,.72,.85,1));
 const outline=f=>f<kind.wide?kind.foot+(1-kind.foot)*sqrt(1-(1-f/kind.wide)**2):max(0,1-((f-kind.wide)/(1-kind.wide))**kind.tip)**(kind.tip>1.6?.5:.75);
 // Sprays of leaves around the point `at` that grow along `dir`.
 function spray(at,dir,size,lum,outer=false){
  if(kind.leafless){
   // The foot of the picture sits on the branch.
   const up=unit(add(add(dir,some(),.30),[0,1,0],kind.strands?.0:.16)),side=unit(cross(up,some())),h=size*(.80+.45*R());
   cards.push({at:add(at,up,-h*.03),up,side,w:h*(.80+.25*R()),h,tile:kind.leaf,lum:(kind.leaf===BIRCH?.86:1)*(.92+.16*R()),warm:0,root:at});return;
  }
  const out=unit([at[0],(at[1]-.5)*.4,at[2]]),up=unit(add(add(add(dir,some(),.72),out,.32),[0,1,0],kind.bare?.42:.14));
  const face=unit(add(add(out,[0,1,0],.66),some(),1.28)),side=unit(cross(up,face)),h=size*(.81+.40*R());
  const w=h*((kind.bare?.93:1.04)+.26*R()),start=add(at,up,-h*(kind.bare?.13:.028));
  const c={at:start,up,side,w,h,tile:kind.leaf,lum:lum*(.88+.24*R()),warm:(R()-.5)*.27,root:at};
  // The exposed ends arch over under their own weight. The middle of
  // the shoot rises first, with more droop on the trailing birches.
  if(ultra&&outer&&!kind.bare){
   const arch=kind.strands?.27:kind.leaf===OAK?.13:.19;
   c.bend=[start,add(add(start,up,h*.54),[0,1,0],h*arch*.58),add(add(start,up,h),[0,1,0],-h*arch)];
  }
  cards.push(c);
 }
 // An old spreading tree divides into several rising stems. The outside
 // limbs fork from these stems at different heights. Keep the central
 // leader of a pine or birch and the slender form of a street lime.
 const leaders=[],count=kind.leaders??(kind.strands||kind.bare||kind.across<.60?0:kind.limbs>=24?5:4);
 const spreading=kind.leaf===OAK||kind.leaf===APPLE;
 if(count){
  // The trunk loses girth as its leaders take over. Ease the transition
  // across the first few forks.
  const trunk=wood[0];
  for(let i=0;i<spine.length;i++)trunk.r[i]*=1-.47*T.MathUtils.smoothstep(spine[i],kind.from,kind.from+.44);
 }
 const stem=y=>{
  const i=spine.findIndex(h=>h>=y);
  return mixed(wood[0].p[i-1],wood[0].p[i],(y-spine[i-1])/(spine[i]-spine[i-1]));
 };
 for(let i=0;i<n;i++){
  // Random streams for structure and leaves are separate. A different
  // number of leaves (or none at all) must never move a major fork.
  const rand=seeded(seed+7193*(i+1)),leader=i<count;
  const f=leader?.43+.39*(i+.2+.5*rand())/count:(i-count+.36+.28*rand())/(n-count);
  const a=turn+i*2.39996+(rand()-.5)*.50,y=kind.from+.062+(.905-kind.from)*f**1.05;
  const long=max(.02,half*(leader?.64:.84)*outline(f)*(1-kind.uneven*rand()));
  const rise=kind.rise*(1-.35*f)+.18*(1-f);
  const base=leader?kind.from+.19*i/count:max(kind.from*.83,y-rise*(y-kind.from*.64));
  let start=stem(base),thick=min(kind.girth*.62*(1-.55*f),girth(base)*.72)*(.8+.35*rand());
  if(leader)thick=girth(base)*(.55+.16*rand());
  else if(count&&f>.12&&f<.91){
   // Follow the stem on this side of the tree. Leave the low skirt and
   // the last stretch at the top to grow directly from the trunk.
   const parent=leaders.reduce((best,b)=>cos(a-b.a)>cos(a-best.a)?b:best);
   const t=min(.79,(y-parent.p[0][1])/(parent.p.at(-1)[1]-parent.p[0][1])*(.53+.25*rand()));
   if(t>.12){
    start=onWood(parent.p,t);
    thick=min(thick,parent.r[0]*(.63-.48*t));
   }
  }
  // Heavy boughs first clear their parent, then dip under the weight
  // of the leaves. New growth at the ends turns up towards daylight.
  const end=add(trunk(y),[cos(a)*long,(rand()-.5)*.045,sin(a)*long]);
  const bends=near.bend,p=[],r=[],across=[-sin(a),0,cos(a)];
  const pull=kind.strands?.18:spreading?.12:kind.bare?.03:.095;
  const elbow=leader?(spreading?.36:.21):(.05-.12*f);
  const sweep=(rand()-.5)*(spreading?.50:.34),curl=(rand()-.5)*.18;
  const span=hypot(...add(end,start,-1)),droop=kind.arch*(.64-.42*f);
  for(let k=0;k<=bends;k++){
   const t=k/bends,bow=4*t*(1-t),wave=sin(TAU*t)*bow;
   const q=add(mixed(start,end,t),across,long*(sweep*bow+curl*wave));
   const lean=long*(elbow*bow+(spreading?.115:.058)*wave);
   q[0]+=cos(a)*lean;q[2]+=sin(a)*lean;
   q[1]+=bow*droop+span*(wave*pull*.56-bow*(leader?.07:.02));
   p.push(k&&k<bends?q.map(v=>v+(rand()-.5)*2*(kind.kink||.023)*long):q);
   r.push(thick*(1-.89*t**(leader?1.34:.9))*(k===0?1.24:1));
  }
  const along=t=>onWood(p,t);
  if(leader)leaders.push({a,p,r});
  wood.push({p,r,leader});
  // How much a limb as a whole stands in the sun: it breaks the crown into lighter and darker masses.
  const own=.88+.26*R(),subs=max(2,Math.round((kind.leafless?twigs:near).subs*(.55+.6*outline(f))));
  for(let s=0;s<subs;s++){
   const base=leader?.37:kind.bare?.44:.20,t=base+(.98-base)*(s+.20+.62*rand())/subs;
   const o=along(t),T=unit(add(along(min(1,t+.08)),along(t-.08),-1));
   // The smaller forks turn away from the core, in an open fan on
   // an oak, in shorter ascending pairs on a maple and ash.
   const sign=s%2?1:-1,swing=sign*((spreading?.72:.52)+.47*rand());
   const lift=(rand()-.5)*.95+(kind.strands?-.38:kind.bare?.32:.12+.08*f);
   const out=unit([o[0],0,o[2]]),side=unit(cross(out,[0,1,0]));
   const dir=unit(add(add(add(T,out,leader?.42:.18),side,Math.tan(swing)),[0,1,0],lift));
   const size=max(.045,half*kind.side*(.68+.46*rand())*(1.12-.58*t)*(.54+.46*outline(f)));
   const tip=add(add(o,dir,size),[0,1,0],kind.strands?-.012:0);
   if(count){
    // Clip only the highest shoots to the rounded shoulder of the
    // crown. Spread surplus growth sideways along that surface.
    // Measure the shoulder from the inclined axis of a windswept tree.
    const offset=kind.lean?tip[1]:0;
    const ceiling=.958-.21*(hypot(tip[0]-lean[0]*offset,tip[2]-lean[1]*offset)/half)**2;
    const excess=max(0,tip[1]-.035*f-ceiling);
    tip[0]+=side[0]*sign*excess*.48;tip[2]+=side[2]*sign*excess*.48;
    tip[1]=max(kind.from+.01,tip[1]-.035*f-excess*.79);
   }
   const elbow=mixed(o,tip,.49);
   if(ultra){
    const bend=-sign*(.04+rand()*.10)*size;
    elbow[0]+=side[0]*bend;elbow[2]+=side[2]*bend;
    elbow[1]+=size*(kind.strands?.16:kind.bare?-.12:.12-.22*f);
   }
   const fork=[o,elbow,tip],radius=thick*(.48-.34*t);
   wood.push({p:fork,r:[radius,radius*.57,radius*.15],side:true});
   if(kind.leafless){
    // Twigs by turns to both sides, and at the end of each and of the branch the picture of finer ones.
    const big=kind.card*twigs.size,n=twigs.real,sway=unit(cross(dir,add([0,1,0],some(),.4)));
    for(let c=0;c<n;c++){
     const t=.30+.62*(c+.6*R())/n,from=onWood(fork,t),way=unit(add(add(dir,sway,(c%2?1:-1)*(.75+.35*R())),[0,1,0],kind.strands?-.05:.22*R())),l=size*(.62-.32*t)*(.8+.5*R()),mid=add(from,way,l*.5),to=add(add(from,way,l),[0,1,0],kind.strands?-l*.14:l*.10);
     wood.push({p:[from,mid,to],r:[radius*.38,radius*.22,radius*.08],side:true,twig:true});
     if(c%2===s%2)spray(mixed(from,to,.45+.4*R()),unit(add(to,mid,-1)),big*.80,own);
    }
    for(let c=0;c<twigs.cards;c++)spray(onWood(fork,c?.55:.92),unit(add(dir,sway,c?(s%2?.8:-.8):0)),big,own);
   }else for(let c=0;c<near.cards;c++){
    // A fan of lateral shoots surrounds the short terminal shoot. A different
    // roll on each fork keeps the ends from all pointing the same way.
    const t=(kind.bare?.71:.32)+(kind.bare?.29:.68)*(c+1)/near.cards;
    // Alternate around the branch in a plane perpendicular to it. This
    // fans out even the upright twigs at the very top of the crown.
    const angle=c*2.39996+s*1.72,side=unit(cross(dir,[0,1,0])),lift=cross(side,dir);
    const spread=add(add(dir,side,cos(angle)*1.42),lift,sin(angle)*1.17);
    const at=onWood(fork,t);
    spray(at,unit(spread),kind.card*pick(1.98,1.68,1.20,.95)*(kind.bare?1.05:1.16-.31*t),own*(.83+t*.24),c===near.cards-1);
   }
   if(kind.strands&&(s%2||f<.72))for(let c=0;c<(kind.leafless?twigs.strands:pick(1,1,2,3));c++){
    // A birch has short hanging sprays among long, trailing outer shoots.
    const at=onWood(fork,.45+.55*R()),h=kind.strands*(.37+.79*R())*(1.06-.53*f),turn=R()*TAU,out=unit([at[0],0,at[2]]);
    const up=unit([out[0]*.32+(R()-.5)*.37,-1,out[2]*.32+(R()-.5)*.37]);
    cards.push({at,up,side:[cos(turn),0,sin(turn)],w:h*.60*pick(1.3,1.3,1.1,1),h,tile:BIRCH+8,lum:own*(.88+.3*R()),warm:(R()-.5)*.24,root:at});
   }
  }
  spray(end,unit(add(end,p[bends-1],-1)),kind.card*(kind.leafless?twigs.size*1.1:pick(1.4,1.4,1.2,1)),own,true);
 }
 // The leader ends in twigs as well.
 if(kind.leafless)for(const [y,s] of [[.97,1.1],[.95,1],[.91,1],[.87,1],[.82,1]]){const a=turn+y*70;spray(trunk(y),unit([cos(a)*(y>.96?.1:.7),1,sin(a)*(y>.96?.1:.7)]),kind.card*twigs.size*s,1)}
 else if(leafyTip){
  // The last length of the central stem is a fan of leafy shoots.
  // It would otherwise stick out bare above the leaning crown.
  for(let i=0;i<6;i++){
   const a=turn+i*2.39996;
   spray(stem(spine.at(-1)-i*.011),unit([cos(a),1.2,sin(a)]),kind.card*1.12,1,true);
  }
 }
 return {wood,cards};
}

// How dense the leaves are in each part of the crown, and how much light gets through them.
const N=24,DIRS=[];
for(const x of [-1,0,1])for(const y of [-1,0,1])for(const z of [-1,0,1])if([1,3].includes(x*x+y*y+z*z))DIRS.push(unit([x,y,z]));
const SLOPES=[...new Set(DIRS.flat())],WAYS=DIRS.flat().map(v=>SLOPES.indexOf(v)); // -0 and 0 are one
function light(cards,half,dense){
 const cells=new Float32Array(N*N*N),box=half*2.5,at=(x,y,z)=>{
  const i=Math.floor((x/box+.5)*N),j=Math.floor(y/1.08*N),k=Math.floor((z/box+.5)*N);
  return i<0||j<0||k<0||i>=N||j>=N||k>=N?-1:(k*N+j)*N+i;
 };
 let leaves=0;
 for(const c of cards){
  const area=c.w*c.h;leaves+=area;
  for(let s=0;s<3;s++)for(let t=0;t<3;t++){const q=at(...point(c,(s-1)*.33,(t+.5)/3));if(q>=0)cells[q]+=area/9}
 }
 // Two thin passes of blur, or single sprays would throw shadows as large as a cell.
 const soft=new Float32Array(cells.length);
 for(let k=1;k<N-1;k++)for(let j=1;j<N-1;j++)for(let i=1;i<N-1;i++){const q=(k*N+j)*N+i;soft[q]=.4*cells[q]+.1*(cells[q-1]+cells[q+1]+cells[q-N]+cells[q+N]+cells[q-N*N]+cells[q+N*N])}
 const step=2/N,most=Math.ceil(1.3/step),solid=dense*step/((box/N)**2*1.08/N); // half of a card is sky, or most of it when the twigs are bare
 // Worked out where it is asked for, on the corners of the cells, and blended between them.
 const known=new Float32Array((N+1)**3*4).fill(-1),n=DIRS.length;
 // Every ray from every corner goes through the same few rows of cells, so along each axis they are looked up once.
 let strides=0;for(let s=.6;s<=most;s++)strides++;
 const across=new Int8Array((N+1)*SLOPES.length*strides),upward=new Int8Array(across.length);
 for(let i=0,o=0;i<=N;i++)for(const u of SLOPES)for(let s=.6;s<=most;s++,o++){
  const a=Math.floor((((i/N-.5)*box+u*step*s)/box+.5)*N),b=Math.floor((i/N*1.08+u*step*s)/1.08*N);
  across[o]=a<0||a>=N?-1:a;upward[o]=b<0||b>=N?-1:b;
 }
 function node(i,j,k){
  const o=((k*(N+1)+j)*(N+1)+i)*4;if(known[o]>=0)return o;
  const row=SLOPES.length*strides;let mean=0,x=0,y=0,z=0;
  for(let d=0;d<n;d++){
   const [u,v,w]=DIRS[d],a=i*row+WAYS[d*3]*strides,b=j*row+WAYS[d*3+1]*strides,c=k*row+WAYS[d*3+2]*strides;let sum=0;
   for(let s=0;s<strides;s++){const e=across[a+s],f=upward[b+s],g=across[c+s];if(e<0||f<0||g<0||(sum+=soft[(g*N+f)*N+e])*solid>5)break}
   const through=Math.exp(-sum*solid);mean+=through;x+=through*u;y+=through*v;z+=through*w;
  }
  known[o]=mean/n;known[o+1]=3*x/n;known[o+2]=3*y/n;known[o+3]=3*z/n;return o;
 }
 return p=>{
  const inside=v=>min(N-.001,max(0,v)),x=inside((p[0]/box+.5)*N),y=inside(p[1]/1.08*N),z=inside((p[2]/box+.5)*N),i=Math.floor(x),j=Math.floor(y),k=Math.floor(z),out=[0,0,0,0];
  for(let c=0;c<8;c++){
   const a=c&1,b=c>>1&1,d=c>>2,w=(a?x-i:1-x+i)*(b?y-j:1-y+j)*(d?z-k:1-z+k);if(w<1e-4)continue;
   const o=node(i+a,j+b,k+d);for(let q=0;q<4;q++)out[q]+=known[o+q]*w;
  }
  return out;
 };
}
/** A point of a spray, `u` from -1/2 to 1/2 across and `v` from 0 at its foot to 1. */
function point(c,u,v){
 if(!c.bend)return add(add(c.at,c.up,c.h*v),c.side,c.w*u);
 const [a,b,d]=c.bend;return add(v<.5?mixed(a,b,v*2):mixed(b,d,v*2-1),c.side,c.w*u);
}

/** The skeleton of a tree with the light in its crown. */
function skeleton(type){
 const kind=kinds[type],half=kind.across/2,leafless=festive&&kind.leaf!==SPRUCE&&kind.leaf!==PINE,{wood,cards}=grow({...kind,leafless},kind.seed??(7340+type*618));
 // The width of the crown on the map is measured, so whatever grew is brought to it.
 const far=cards.map(c=>{const q=point(c,0,.9);return hypot(q[0],q[2])}).sort((a,b)=>a-b),fit=half/far[Math.floor(far.length*.94)];
 const top=max(...cards.map(c=>max(point(c,0,1)[1],point(c,0,.5)[1]))),tall=1.01/top,squeeze=([x,y,z])=>{const k=1+(fit-1)*min(1,max(0,y*6));return [x*k,y>.02?.02+(y-.02)*tall:y,z*k]};
 for(const b of wood)b.p=b.p.map(squeeze);
 for(const c of cards){
  if(c.at)c.at=squeeze(c.at);
  if(c.bend)c.bend=c.bend.map(squeeze);
  c.root=squeeze(c.root);
 }
 if(leafless)wood.sort((a,b)=>!!a.side-!!b.side);
 return {kind:{...kind,leafless},half,wood,cards,glow:light(cards,half,leafless?.13:.31)};
}
/** The shapes of one tree, near and simpler. */
export const treeShapes=once(type=>{const tree=skeleton(type);return [0,1].map(lod=>shape(type,lod,tree))});
function shape(type,lod,{kind,half,wood,cards,glow}){
 const p=[],n=[],uv=[],look=[],lit=[],index=[],pick2=seeded(5+type);
 let solid=0; // where in the index the trunk and the limbs end
 function corner(q,normal,u,v,l,g){p.push(...q);n.push(...normal);uv.push(u,v);look.push(...l);lit.push(...g);return p.length/3-1}
 function tube({p:line,r,main,side},sides,skip=1){
  const keep=line.map((_,i)=>i).filter(i=>i%skip===0||i===line.length-1),r0=r[main?3:0],first=pick2()*3;
  let away=0,before=null,u=null;
  keep.forEach((i,k)=>{
   const T=unit(add(line[keep[min(k+1,keep.length-1)]],line[keep[max(k-1,0)]],-1));
   // The frame is carried along the branch, so its bark does not twist.
   u=u?unit(add(u,T,-dot(u,T))):unit(cross(Math.abs(T[2])>.9?[1,0,0]:[0,0,1],T));const v=cross(T,u);
   if(before)away+=hypot(...add(line[i],before,-1));before=line[i];
   const y=line[i][1],g=glow(line[i]),base=p.length/3,tint=kind.leafless&&side?kind.leaf===BIRCH?[.185,.130,.112]:[kind.tint[0]*1.06,kind.tint[1]*.95,kind.tint[2]*.86]:barkTint(kind,y,main);
   // Close each leafy bough with a single point hidden in the last
   // spray. Keep the taper of the longer exposed wood in winter.
   if(!main&&!kind.leafless&&i===line.length-1&&(!side||ultra)){
    corner(line[i],T,.5,away+first,[kind.bark+min(.9,r0*18),...tint],g);
    for(let j=0;j<sides;j++)index.push(base-sides-1+j,base,base-sides+j);
    return;
   }
   for(let j=0;j<=sides;j++){
    const a=TAU*j/sides,d=add([u[0]*cos(a),u[1]*cos(a),u[2]*cos(a)],v,sin(a));
    // Buttresses start as narrow ridges, then splay out where the trunk
    // enters the soil. Tilt the normal over their shoulders as well.
    const ridge=.5+.3*sin(5*a+type)+.2*cos(3*a+1);
    const foot=main?Math.exp(-max(0,y)*49)*(lod?.67:1)*(.18+1.12*ridge**2):0;
    const width=r[i]*(1+foot+(main?.055*sin(3*a+9*y+type):0));
    const normal=foot>.001?unit(add(d,T,min(.8,foot*r[i]*49))):d;
    corner(add(line[i],d,width),normal,j/sides,away+first,[kind.bark+min(.9,r0*18),...tint],g);
   }
   if(k)for(let j=0;j<sides;j++){const a=base-sides-1+j,b=base+j;index.push(a,b,a+1,a+1,b,b+1)}
  });
 }
 let phase=0;
 function card(c,size=1,mass=false){
  const tile=c.tile%8;
  // Mix the two leaf sizes on mature trees. Keep the larger leaves
  // around the outline, where a single twig can be seen against the sky.
  const fine=near.sub&&!kind.leafless&&!kind.bare&&!c.bend&&phase%5<3;
  const right=c.tile>=8||(mass||fine)&&tile!==SPRUCE&&tile!==BIRCH,x=(tile%4)*2+(right?1:0),y=tile<4?0:1;
  // Eight tiles in a row, the picture starts at the top.
  const flip=pick2()<.5&&c.tile!==SPRUCE+8,U=[(x+(flip?.985:.015))/8,(x+(flip?.015:.985))/8],V=[1-(y+.985)/2,1-(y+.015)/2];
  const big=size===1?c:{...c,bend:null,w:c.w*size,h:c.h*size,at:add(c.at,c.up,-c.h*(size-1)*(c.tile===BIRCH+8?0:.42))};
  const kindOf=tile===SPRUCE||tile===PINE?1:0,rows=c.bend?(lod?[0,1]:[0,.5,1]):[0,1],w=phase++%64;
  const along=c.bend?unit(add(c.bend[2],c.bend[0],-1)):c.up;let face=cross(along,c.side);
  const out=unit([c.root[0],(c.root[1]-.45)*.7,c.root[2]]);if(dot(face,out)<0)face=face.map(v=>-v);
  // A slight fold along the spray, so that it is never seen exactly from the edge.
  const fold=(pick2()-.5)*.34*c.w*size;
  let last=null;
  for(const v of rows){
   const pair=[-.5,.5].map((u,k)=>{
    // Narrow the foot of the spray next to its twig. Do not bend the
    // base away from the stem when the blade twists towards its tip.
    const broad=!kindOf&&!kind.leafless&&!mass&&c.tile!==BIRCH+8;
    const width=broad?.74+.26*v:1;
    const q=add(point(big,u*width,v),face,(k?1:-1)*(v>.5?1:-1)*fold*.5*(broad?v:1)),g=glow(q);
    // Shade the spray as a tuft. Its edges fan out and the outermost,
    // youngest leaves face away from the stem.
    const around=unit(add(add(add(face,[g[1],g[2],g[3]],1.95),c.side,u*1.52),along,(v-.33)*1.18));
    const growth=kind.leafless?0:v-.52;
    return corner(q,around,U[k],V[0]+(V[1]-V[0])*v,[kindOf,c.lum*(1+growth*.40),c.warm+growth*.16,w+v*.5],g);
   });
   if(last)index.push(last[0],last[1],pair[1],pair[1],pair[0],last[0]);
   last=pair;
  }
 }
 if(!lod){
  for(const b of wood)if(!b.side||near.sub){if(b.side)solid||=index.length;tube(b,b.main?near.trunk:b.side?near.sub:near.limb,b.side&&(b.twig||!ultra)?2:1)}
  solid||=index.length;
  for(const c of cards)card(c);
 }else{
  // Fewer, larger sprays on the same branches.
  const birch=kind.leaf===BIRCH,share=kind.cone?pick(2,2,2,3):kind.leafless?birch?1.3:pick(2,2.6,3.6,4.4):pick(2,2.4,3.2,2.7),size=kind.cone?1.32:kind.leafless?birch?1.25:pick(1.2,1.3,1.4,1.5):sqrt(share)*.88;
  let k=0;for(const b of wood)if(!b.side||kind.leafless&&near.sub&&!b.twig&&k++%2){if(b.side)solid||=index.length;tube(b,b.main?pick(3,3,4,6):3,b.main?4:b.leader?1:b.side?2:near.bend)}
  solid||=index.length;
  if(kind.cone&&sparseSpruce){
   // Keep the outline of each tier even with one quad per bough. Tilt
   // alternate boughs across the trunk to cover the gaps between tiers.
   // The two upright sprays at the top cover the last tiny bough too.
   for(let i=0;i<cards.length-4;i+=2){
    const c=cards[i],down=cards[i+1].side;
    card({...c,side:unit(add(c.side,down,i%4?1.15:-1.15)),w:c.w*1.24});
   }
   card(cards.at(-2));card(cards.at(-1));
  }else if(kind.cone){
   // Some boughs stay away and the others are broader.
   cards.forEach((c,i)=>{if((i>>1)%share||i>=cards.length-2)card(i>=cards.length-2?c:{...c,w:c.w*size})});
  }else{let k=0;for(const c of cards){k++;if(k>=share){k-=share;card(c,size,true)}}}
 }
 const g=new T.BufferGeometry();
 for(const [name,data,size] of [['position',p,3],['normal',n,3],['uv',uv,2],['look',look,4]])g.setAttribute(name,new T.Float32BufferAttribute(data,size));
 // Baked light and its direction fit in signed normalised shorts. Keep the
 // full range if a future crown concentrates more light in one direction.
 const glowData=new Int16Array(lit.length);
 let i=0;
 for(;i<lit.length&&Math.abs(lit[i])<=1;i++)glowData[i]=Math.round(lit[i]*32767);
 g.setAttribute('glow',i===lit.length?new T.BufferAttribute(glowData,4,true):new T.Float32BufferAttribute(lit,4));
 // Without leaves trunk and limbs are drawn first, the thin rest by itself, see trees.js.
 if(kind.leafless){g.addGroup(0,solid,0);g.addGroup(solid,index.length-solid,1)}
 g.setIndex(index);g.userData.half=max(half,...cards.map(c=>{const q=point(c,0,1);return hypot(q[0],q[2])}))+.03;
 return g;
}
/** Bark changes with height: a birch is black and furrowed at its foot, a pine orange above. */
function barkTint(kind,y,main){
 const [r,g,b]=kind.tint,k=main?1:.86;
 if(kind.bark===PLATES){const t=T.MathUtils.smoothstep(y,.30,.62);return [r+(.52-r)*t,g+(.25-g)*t,b+(.12-b)*t]}
 if(kind.bark===WHITE){const t=main?1:T.MathUtils.smoothstep(kind.girth,0,.01)*.72;return [r*t,g*t,b*t]}
 return [r*k,g*k,b*k];
}
