// Racecraft: how an opponent fights for a place. pilot() in rivals.js drives the car, this only tells it how far beside the racing line
// to be. It looks round ten times a second and keeps to what it has decided: nothing in here adds
// speed, grip or power. No drawing and no other state than that of one driver.
import {clamp} from './height.js';
const STEP=2,LOOK=.1; // metres between two points of the line, seconds between two looks round

/**
 * Characters. `attack` and `defend`: how readily he does it, `risk`: how small a chance he takes, `waits`: the share of his attacks he
 * makes without the other having left him an opening.
 */
export const styles={
 aggressive:{attack:1.15,defend:1,risk:1,waits:1},
 defensive:{attack:.6,defend:1.35,risk:.4,waits:.8},
 opportunist:{attack:1.1,defend:.7,risk:.6,waits:.4},
 balanced:{attack:.9,defend:.9,risk:.6,waits:.9},
 cautious:{attack:.55,defend:.55,risk:.15,waits:.8}
};
const characters={
 aggressive:['tomass','klavs','ralfs','komandieris','liepajnieks','vainodnieks','leisis'],
 defensive:['barons','velta','maiznieks','zane'],
 opportunist:['eduards','gatis','vietejais','ilze'],
 cautious:['arvids','pensionars']
};
/** The character of somebody by his id, 'balanced' for everyone who is not named above. */
export const styleOf=id=>Object.keys(characters).find(k=>characters[k].includes(id))||'balanced';

// Metres. `guard`: how far behind somebody must be for him to close the inside of the next bend, `dive`: from how far he tries it
// himself, `beside`: whoever is that near along the road is left `room` to the side, `most`: how far he leaves his line, `car`: what a
// car needs between the other one and the edge. leader.js uses the first four, too.
export const FIGHT={guard:[5,24],dive:[4,26],beside:4.6,room:2.3,most:3.4,car:1.9};

/** When he leaves it be. `rest`: for so many bends after somebody has been dived at in vain nobody tries it at him again, unless he makes a mistake: they stay behind him and cut back on the way out. `nose`: where the bend begins he must be at least
 * this near (metres from middle to middle, so that he is really beside the other one) or he backs out, `reach`: how near he must be able to come up to there to try it at all, `brake`: m/s2 he counts on when he judges whether he can still stop behind him,
 * `slow`: m/s he must be coming up at before somebody counts as too slow for the place: whoever is only gathering speed has made no mistake. */
export const SENSE={rest:2,nose:3.8,reach:3,brake:6.5,slow:3};

/** The hole a car leaves in the air, for everyone alike: the share of the drag that is gone behind it. */
export const TOW={most:.35,from:4,to:28,half:1.8};
export function tow(car,others){
 let best=0;if(car.speed<8)return 0;
 const f=Math.sin(car.dir),g=-Math.cos(car.dir);
 for(const o of others){
  const dx=o.x-car.x,dz=o.z-car.z,along=dx*f+dz*g,side=Math.abs(dz*f-dx*g);
  if(along>TOW.from-1.5&&along<TOW.to&&side<TOW.half&&o.speed>8)best=Math.max(best,TOW.most*clamp((TOW.to-along)/(TOW.to-TOW.from),0,1)*(1-side/TOW.half));
 }
 return best;
}

/** The bend in which somebody was last attacked in vain, by whomever: the others do not take turns at him. Every race begins anew. */
let tries=new WeakMap();
/** `line` from racingLine(), `limit(i)` how fast he may be at a point, `standing()` tells {place,of,left,danger,stakes} of the moment, and by the kind of the
 * race `lap`: metres to the line of this lap, `last`: whether it is the last one, `out`: whether somebody goes out there, `trap`: metres to the next radar. */
export function racecraft({line,limit,driver,style='balanced',snow,random,standing=()=>null}){
 const S=styles[style]||styles.balanced,n=line.x.length,bold=driver.bold||0,risk=S.risk*(snow?.5:1),will=(.25+.75*bold)*(snow?.6:1); // on snow every change of line costs grip, so he picks his moments
 let wait=random()*LOOK,next=0,plan=null,front=null,rear=null,place=null,lost=0,move=null,last=null,squeezed=false,beside=0,itch=0,heat=0,way=null,debt=null;tries=new WeakMap();
 /** Where somebody is on the road: metres ahead and his place across it, or null when he is not on this part of it. */
 function locate(o,car,i,own){
  const dx=o.x-car.x,dz=o.z-car.z;if(dx*dx+dz*dz>3600)return null;
  const from=clamp(i+Math.round((dx*Math.sin(car.dir)-dz*Math.cos(car.dir))/STEP),0,n-1);let k=from,best=Infinity;
  for(let q=Math.max(0,from-8),end=Math.min(n-1,from+8);q<=end;q++){const d=(line.x[q]-o.x)**2+(line.z[q]-o.z)**2;if(d<best){best=d;k=q}}
  if(best>100)return null;
  const rx=o.x-line.x[k],rz=o.z-line.z[k];
  return {o,k,gap:(k-i)*STEP+rx*line.cz[k]-rz*line.cx[k]-own,lat:rx*line.cx[k]+rz*line.cz[k]+line.off[k],closing:car.speed-o.speed};
 }
 const behind=new Map(),burnt=new Map(); // who was behind him in the last seconds, and how often each has come past on the inside: him he trusts less and less
 const inside=(k,side)=>side>0?line.high[k]:line.low[k];
 /** Has the one in front made a mistake: he slides, is much too slow for this place, or has left the inside of the bend open? */
 const mistake=a=>Math.abs(a.o.slip||0)>.16&&a.o.speed>6||a.closing>SENSE.slow&&a.o.speed<limit(a.k)*.8&&a.gap<18;
 function opening(a,corner){
  return mistake(a)||!!corner&&a.k>=corner.from-4&&a.k<=corner.to&&(inside(a.k,corner.side)-a.lat)*corner.side>(corner.apex-a.k<4?3:4.4);
 }
 /** Would this attack end in the back of the other one? He is not beside him in time, and cannot slow down behind him any more, for the other one is braking as well. */
 function clash(a,me,way){
  const left=a.gap-4.7,slows=clamp((snow?.45:1)*SENSE.brake+Math.min(0,a.o.phys?.ax||0),1.5,5);
  return left>-1.2&&a.closing>1&&a.closing*a.closing/(2*slows)>left&&(2-(me-a.lat)*way)/2.4>Math.max(0,left)/a.closing;
 }
 function look(car,i,near){
  const speed=Math.abs(car.speed),own=(car.x-line.x[i])*line.cz[i]-(car.z-line.z[i])*line.cx[i],me=(car.x-line.x[i])*line.cx[i]+(car.z-line.z[i])*line.cz[i]+line.off[i];
  front=rear=null;
  for(const o of near){
   if(!(o.speed>3))continue; // whoever stands is an obstacle, not a rival
   const a=locate(o,car,i,own);if(!a)continue;
   if(a.gap>3&&a.gap<Math.max(FIGHT.dive[1],speed*1.4)){if(!front||a.gap<front.gap)front=a}
   else if(a.gap<-3&&-a.gap<FIGHT.guard[1]&&a.closing<4){if(!rear||a.gap>rear.gap)rear=a}
  }
  heat=clamp(heat+(front&&front.gap<FIGHT.dive[1]||rear&&rear.gap>-14||lost||debt?LOOK:-LOOK),0,1);
  // The longer he has been held up, the surer he is to try something.
  itch=clamp(itch+(front&&front.gap<FIGHT.dive[1]?LOOK:-LOOK/2),0,12);
  // How much a place is worth now: the last 400 metres, a place he has just lost, the lead. In laps there is time: he waits for a mistake
  // and presses until the last one. In a knock-out only the last place at the line of a lap counts, so there everybody fights for it.
  const s=standing();let hunger=1,hold=1;
  if(s){
   if(place!==null&&s.place>place)lost=8;place=s.place;lost=Math.max(0,lost-LOOK);
   const end=s.left<400||s.out&&s.lap<350?.25:0,patient=s.lap!=null&&!s.last&&!s.out?.75:1;
   hunger=(1+end+(s.place===s.of?.15:0)+(lost?.3:0)+(s.danger?s.lap<600?.7:.3:0))*s.stakes*patient;
   hold=(1+end+(s.place===1?.3:0)+(s.out&&s.place===s.of-1?.5:0))*s.stakes;
  }
  // Somebody has just come past: he owes him an answer, and remembers it until he has been near enough for three bends. Round the outside he answers on the inside, past the inside he cuts back behind him.
  if(rear)behind.set(rear.o,{t:0,lat:rear.lat-me});
  for(const [o,q] of behind){
   if((q.t+=LOOK)>8){behind.delete(o);continue}
   if(front?.o===o&&front.gap>3){behind.delete(o);if((front.lat-me)*(line.corners[next]?.side||0)>0||(q.lat)*(line.corners[Math.max(0,next-1)]?.side||0)>1)burnt.set(o,Math.min(2,(burnt.get(o)||0)+1));debt={o,bends:3,left:45,side:Math.sign(beside||front.lat-me)||1,lastSide:line.corners[Math.max(0,next-(i<(line.corners[next]?.from??0)?1:0))]?.side||1}}
  }
  if(debt&&(debt.left-=LOOK)<=0)debt=null;
  while(next<line.corners.length&&line.corners[next].to<i)next++;
  const corner=line.corners[next]||null,far=corner?(corner.from-i)*STEP:Infinity;
  if(plan&&!plan.kind&&(plan.age+=LOOK)>(front?1.5:3)){plan.age=0;plan.attack=random()} // on a long straight he thinks again
  if(!plan||plan.corner!==corner){
   if(debt&&plan?.near&&--debt.bends<=0)debt=null;
   if(plan?.kind)last={o:plan.o,kind:plan.kind};
   // It has not worked: he follows him for a while and waits for a better moment, instead of throwing himself at every bend.
   if(plan?.tried&&near.includes(plan.tried)&&locate(plan.tried,car,i,own)?.gap>-3){tries.set(plan.tried,next);itch=0}
   // The dice of this bend. What he will do still depends on what he finds there.
   plan={corner,attack:random(),defend:random(),mood:random(),kind:plan?.kind==='pass'&&far>60?'pass':null,o:plan?.o,way:plan?.way,open:false,age:0};
  }
  if(debt?.o===front?.o&&front?.gap<12&&far<40)plan.near=true;
  const near_=Math.max(35,speed*2.4),{side}=corner||{side:1};
  const attacks=(dares=1)=>{const open=opening(front,corner);plan.open||=open;return plan.attack<Math.min(.97,S.attack*will*hunger*(open?1.6:S.waits)*dares*(1+itch/8)*(debt?.o===front.o?1.8:1)*(1+.3*heat))};
  // A plan ends when there is nobody left it was made for.
  const him=plan.kind&&(front?.o===plan.o?front:rear?.o===plan.o?rear:null);
  if(plan.kind==='pass'){
   const a=near.includes(plan.o)&&locate(plan.o,car,i,own);
   if(!a||a.gap<-5||a.gap>12+speed*.6||far<near_&&a.gap>3)plan.kind=null;else plan.lat=a.lat;
  }
  if(plan.kind==='draft'||plan.kind==='press')plan.kind=null; // these are chosen anew every time
  if(['dive','outside','cross'].includes(plan.kind)){
   const a=near.includes(plan.o)&&locate(plan.o,car,i,own);
   if(!a||a.gap>FIGHT.dive[1]+6||a.gap<-6)plan.kind=null;
   else{
    plan.lat=a.lat;
    // The door has been closed while he is still behind: he backs out of it and tries it the other way round.
    if(plan.kind==='dive'&&a.gap>4&&i<corner.from&&(inside(a.k,side)-a.lat)*side<1.2)plan.kind='cross';
    // He sees that he would only run into him: he stays behind in this bend and is there on the way out.
    if(plan.tried&&plan.kind!=='cross'&&(a.gap>SENSE.nose&&i>=corner.from&&i<=corner.apex&&!mistake(a)||clash(a,me,plan.kind==='dive'?side:-side)))plan.kind='cross';
   }
  }
  // The other one cuts back behind him on the way out: he closes the inside once more, but never beside him.
  if(plan.kind==='guard'&&(!rear&&!him||i>corner.apex))plan.kind=rear&&i<=corner.to&&rear.gap<-5.5&&rear.gap>-14&&(rear.lat-me)*side>.8&&!plan.shut?(plan.shut=true,'shut'):plan.kind==='guard'&&i>corner.apex?null:plan.kind;
  if(plan.kind)return;
  // A radar counts the speed and not the place: up to it he keeps to the fastest line and uses at most the hole in the air.
  const trap=s?.trap<Math.max(90,speed*4);
  const before=corner&&i<corner.from;
  // Between two cars he looks after the one that matters more.
  const chase=front&&(!rear||front.gap*S.defend*hold<-rear.gap*1.4*S.attack*hunger);
  // The inside costs time in the bend, so he closes it only for somebody who is near enough to use it.
  const wary=rear&&burnt.get(rear.o)||0;
  // The slower the bend, the further back somebody can still be who brakes later and is on the inside there, and the less it costs to close it. Just before the finish there is no way to answer that any more.
  const slow=corner?clamp((17-limit(corner.apex))/7,0,1):0,late=s?.left<400?4:0;
  if(rear&&-rear.gap<Math.max(9+4*wary+8*slow+late,-rear.closing*4+6)&&!trap&&!chase&&before&&!plan.guarded&&far<Math.max(45,speed*3.2)&&-rear.gap>FIGHT.guard[0]){
   plan.guarded=true; // one move, and he keeps to it
   if(plan.defend<Math.min(.97,S.defend*(.3+.7*bold+.6*slow)*(snow?.7:1)*hold+.2*wary)){plan.kind='guard';plan.o=rear.o;return}
  }
  // Somebody comes much faster and will be on the inside before the bend: a late braker. Mostly he sees him, the bolder and the more often
  // it has worked the surer. With time enough he closes the door, once and not under his nose; without it he lets him run wide and cuts back.
  if(rear&&!trap&&before&&!plan.answered&&rear.closing<-.8&&far<near_*1.4&&(-rear.gap-5)/-rear.closing<Math.max(0,far)/Math.max(5,speed)+.8){
   plan.answered=true;
   if(random()<Math.min(.93,(.4+.4*bold)*Math.sqrt(S.defend)*(snow?.7:1)*hold+.25*wary)){
    const shuts=(-rear.gap-5.5)/-rear.closing>Math.max(0,(inside(rear.k,side)-me)*side-1.5)/2.4&&(rear.lat-me)*side<2.2;
    Object.assign(plan,{kind:shuts?'guard':'cross',o:rear.o,lat:rear.lat});return;
   }
  }
  // Too late to close the door: he takes the bend wide and cuts back on the way out.
  if(rear&&!trap&&!chase&&before&&far<near_&&-rear.gap<=FIGHT.guard[0]+1&&rear.closing<-.5&&(rear.lat-me)*side>1.2&&plan.defend<S.defend*will*hold){plan.kind='cross';plan.o=rear.o;plan.lat=rear.lat;return}
  if(!front)return;
  if(far>=near_){
   // Changing over takes a piece of straight road: in a sweep his tyres have enough to do.
   let k=i;while(k<n-1&&(k-i)*STEP<speed*1.5&&line.bend[k]<.0045)k++;
   if((k-i)*STEP<speed*1.5)return;
   // Right behind somebody he cannot be quicker, so there it counts how fast he himself would be.
   const quicker=Math.max(front.closing,front.gap<11?Math.min(3,limit(front.k)-front.o.speed-2):0);
   if(quicker>.6&&front.gap<7+quicker*2.5&&speed>8&&attacks(2)){ // with a straight road and room beside him there is little to lose
    // Past him on the straight, best on the side where the next bend turns to.
    const right=line.high[front.k]-front.lat,left=front.lat-line.low[front.k],first=corner?side:right>left?1:-1,wide=w=>w>0?right:left;
    const way=wide(first)>FIGHT.car+.3?first:wide(-first)>FIGHT.car+.3?-first:0;
    if(way){Object.assign(plan,{kind:'pass',o:front.o,lat:front.lat,way});return}
   }
   if(!snow&&speed>14&&front.gap>5){Object.assign(plan,{kind:'draft',o:front.o,lat:front.lat})}
   return;
  }
  if(!trap&&corner&&i<=corner.apex&&front.gap<FIGHT.dive[1]){
   const go=attacks(),k=clamp(front.k,i,Math.max(i,corner.apex)),at=(inside(k,side)-front.lat)*side,out=(front.lat-(side>0?line.low[k]:line.high[k]))*side;
   // How far behind he will still be where the bend begins, if he brakes as late as he dares.
   const behind=front.gap-front.closing*Math.max(0,far)/Math.max(5,speed)-1-2.5*bold*risk,tried=last?.o===front.o?last.kind:null;
   if(go&&before){
    const options=[];
    if(at>FIGHT.car&&behind<(mistake(front)?6.4:SENSE.reach)+1.6*risk+(debt?.o===front.o?1:0))options.push(['dive',1.2+(plan.open?1:0)]);
    // Round the outside: only when he is nearly beside him, better when that is the inside of the bend after this one.
    const after=line.corners[next+1],turns=after&&after.side!==side&&(after.from-corner.to)*STEP<50;
    if(out>FIGHT.car+.4&&behind<3.4+2*risk)options.push(['outside',(at>FIGHT.car?.45:1.1)+(turns?.5:0)]);
    if(front.gap<16)options.push(['cross',.6+(at<FIGHT.car?.5:0)]);
    const rests=next-(tries.get(front.o)??-9)<=SENSE.rest&&!mistake(front)&&!(s?.left<400);
    for(let q=options.length;q--;)if(options[q][0]!=='cross'&&(rests||clash(front,me,options[q][0]==='dive'?side:-side)))options.splice(q,1);
    // The answer to somebody who has just come past.
    if(debt?.o===front.o){const round=debt.side!==debt.lastSide;for(const o of options)if(o[0]===(round?'dive':'cross'))o[1]*=2.5}
    // What has just failed against the same one he does not simply repeat.
    for(const o of options)if(o[0]===tried)o[1]*=.5;
    if(options.length){
     let sum=options.reduce((a,o)=>a+o[1],0)*plan.mood;const kind=(options.find(o=>(sum-=o[1])<=0)||options[0])[0];
     Object.assign(plan,{kind,o:front.o,lat:front.lat,tried:kind==='cross'?null:front.o});return;
    }
   }
   if(go&&!before&&plan.open&&at>FIGHT.car&&behind<(mistake(front)?6:SENSE.reach)){Object.assign(plan,{kind:'dive',o:front.o,lat:front.lat,tried:front.o});return}
   // Not near enough: he stays close and shows himself on the inside.
   if(before&&front.gap<14&&plan.attack<S.attack*will*1.4)Object.assign(plan,{kind:'press',o:front.o,lat:front.lat});
  }
 }
 return {
  /** What he is doing about the others: 'guard', 'shut', 'dive', 'outside', 'cross', 'pass', 'draft', 'press', 'room' or null. */
  get move(){return move},
  /** Every step: metres beside the racing line, or null when there is nothing to fight for. `j` is the point he aims at, `bias` where he is now. */
  aim(dt,car,i,j,near,bias){
   move=way=null;
   if((wait-=dt)<=0){wait+=LOOK;if(near.length)look(car,i,near)}
   let wish=null;const {corner,kind}=plan||{};
   if(kind){
    const side=corner?corner.side:1,m=Math.min(n-1,i+2),edge=o=>clamp(o,line.low[j],line.high[j])-line.off[j];
    const inner=clamp(inside(m,side)-line.off[m]-side*.2,-FIGHT.most,FIGHT.most),before=!corner||i<=corner.apex;
    move=kind;
    // The lines he has to choose from: the fastest one, the one that closes the inside, and the wide one with the early exit.
    const along=name=>{way=line.ways?.[name]?name:null;return way?line.ways[way].off[j]-line.off[j]:null};
    if(kind==='guard')wish=along('tight')??side*Math.max(0,inner*side-1.5);
    else if(kind==='dive')wish=before?along('tight')??inner:null;
    else if(kind==='shut')wish=clamp(inner,-1.2,1.2);
    else if(kind==='cross'){const outer=side>0?line.low[m]:line.high[m];wish=before?along('wide')??clamp(outer-line.off[m],-1.2,1.2):along('wide')}
    else if(kind==='outside'){along('wide');wish=clamp(edge(plan.lat-side*(FIGHT.room+.1)),-FIGHT.most-1,FIGHT.most+1)}
    else if(kind==='pass')wish=edge(plan.lat+plan.way*(FIGHT.room+.1));
    else if(kind==='draft')wish=clamp(edge(plan.lat),-2,2);
    else if(kind==='press')wish=clamp(edge(plan.lat+side*.9),-1.8,1.8);
    if(wish===null)move=null;
   }
   // Beside each other there is a car's width between them, whatever he is up to, and he stays in his lane until they are apart.
   const f=Math.sin(car.dir),g=-Math.cos(car.dir);let want=wish??0,held=false;squeezed=false;beside=0;
   if(car.speed>4)for(const o of near){
    const dx=o.x-car.x,dz=o.z-car.z,along=dx*f+dz*g,aside=dz*f-dx*g,apart=Math.abs(aside);
    if(along>=FIGHT.beside+.8||along<-4.2||apart>=FIGHT.room+2.2||apart<=1.2)continue;
    beside=Math.sign(aside);if(wish===null&&!held)want=bias;
    // Where they will be in half a second counts, so that he gives way before they touch and not after. Whoever is ahead owns the
    // road: to somebody whose nose is only at his door he leaves less, and nothing once he is a whole car ahead.
    const right=Math.sign(aside),drift=(o.speed*Math.sin(o.dir+(o.slip||0)-car.dir)-car.speed*Math.sin(car.slip||0))*right,first=along<-1.2;
    const need=bias-right*(FIGHT.room-(first?.4:0)-apart+Math.min(first?.35:.6,Math.max(0,-drift)*.45)),end=(right>0?line.low[j]-.1:line.high[j]+.1)-line.off[j];
    const most=right>0?Math.max(need,end):Math.min(need,end);
    if((want-most)*right>.15){want=most;held=true;if((end-need)*right>.3&&along>1.2)squeezed=true}
   }
   if(held||beside&&wish===null){move='room';if(way==='wide')way=null;return want}
   return wish;
  },
  /** The line he has chosen instead of the racing line: 'tight', 'wide' or null. */
  get way(){return way},
  /** The side somebody is beside him on: 1 right, -1 left, 0 nobody. Towards him he moves only gently. */
  get beside(){return beside},
  /** 0 to 1: how hard he is fighting now. It makes him try more, never drive faster: with more speed in the bends the leaders only got away. */
  get heat(){return heat},
  /** How much a bend costs him off his line, 0 to 1: on the inside he has to turn more sharply, on the outside hardly. */
  cost(bias){const c=plan?.corner;return Math.min(.6,Math.abs(bias)/2.6)*(c&&bias*c.side<0?plan.kind==='cross'?0:.35:1)},
  /** The share of his speed he keeps: with no road left on his side he lets the other one go first. */
  get yields(){return squeezed?.88:1}
 };
}
