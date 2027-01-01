// A gamepad with the standard layout (Xbox, PlayStation and pads that pose as them).
// Reads it once a frame: an unplugged or sleeping pad is simply missing from the list, so
// neither the throttle nor the steering can stay on. Menus are in pad-menu.js.
import {padActions} from './pad-binds.js';
import {pads} from './pads.js';
export const buttons={a:0,b:1,x:2,y:3,lb:4,rb:5,lt:6,rt:7,view:8,menu:9,ls:10,rs:11,up:12,down:13,left:14,right:15};
const names=Object.keys(buttons),STICK=.13,TRIGGER=.05;
// Below this share of the pedal the clutch does not bite and the car would stand still.
const BITE=.32;

/** Past the dead zone the whole range is used, and small movements of the stick stay small. */
export function steering(x,dead=STICK){
 const v=Math.min(1,(Math.abs(x)-dead)/(.96-dead));
 return v>0?Math.sign(x)*v**1.5:0; // false for NaN too
}
export function trigger(b){
 const v=typeof b==='number'?b:Math.max(b?.value||0,b?.pressed&&!b.value?1:0);
 return v>TRIGGER?Math.min(1,(v-TRIGGER)/(.97-TRIGGER)):0;
}
/**
 * Two pedals as the car understands them. With the automatic gearbox the brake turns into
 * reverse once the car stands; with a gear lever each pedal only does its own work.
 * `burns`: a car with driven rear wheels, there both pedals pressed at a stand are a burnout.
 */
export function pedals(gas,brake,speed,manual,burns=false){
 const pedal=v=>v?BITE+(1-BITE)*v:0;
 return manual||burns&&gas>.4&&brake>.3&&Math.abs(speed)<7?{forward:pedal(gas),back:brake}
  :{forward:brake?0:speed<-.4?gas:pedal(gas),back:speed>.4?brake:pedal(brake)};
}
/** Such a pedal back as the share it is pressed, for an engine that turns without a load. */
export const travel=pedal=>Math.max(0,(+pedal-BITE)/(1-BITE))||0;
/** What is written on the buttons of this pad. */
export function labels(id=''){
 const cross={up:'Krusts ↑',down:'Krusts ↓',left:'Krusts ←',right:'Krusts →'},xbox={a:'A',b:'B',x:'X',y:'Y',lb:'LB',rb:'RB',lt:'LT',rt:'RT',ls:'LS',rs:'RS',view:'View',menu:'Menu',...cross};
 if(!/054c|playstation|dualshock|dualsense/i.test(id))return xbox;
 return {a:'✕',b:'○',x:'□',y:'△',lb:'L1',rb:'R1',lt:'L2',rt:'R2',ls:'L3',rs:'R3',...cross,view:/0ce6|0df2|dualsense/i.test(id)?'Create':'Share',menu:'Options'};
}

// Older Xbox One Bluetooth firmware on Windows can come through as raw HID.
// Only this layout: other Xbox revisions put both the triggers and the buttons elsewhere.
export const rawXbox=p=>p.mapping===''&&/Vendor: 045e Product: 02e0\b/i.test(p.id)&&p.axes.length===10&&p.buttons.length>=10&&p.buttons.length<=11;
function xboxPad({id,index,axes,buttons:b,vibrationActuator}){
 const [x,y,lt,rx,ry,rt]=axes,hat=axes[9];
 // Eight directions clockwise from up, spaced evenly from -1 to 1. Neutral
 // is outside that range. Before the first input all axes can be zero.
 const dir=hat&&Math.abs(hat)<=1?Math.round((hat+1)*3.5):-1;
 const button=value=>({value,pressed:value>.5});
 const cross=(...ways)=>button(+ways.includes(dir));
 const pedal=v=>button(hat?Math.max(0,Math.min(1,(v+1)/2)):0);
 return {id,index,vibrationActuator,axes:[x,y,rx,ry],
  buttons:[...b.slice(0,6),pedal(lt),pedal(rt),...b.slice(6,10),cross(7,0,1),cross(3,4,5),cross(5,6,7),cross(1,2,3)]};
}

const usual=new Map(padActions.map(a=>[a.id,a.keys]));
/** `list` returns what navigator.getGamepads() does, `keys` the buttons of an action, see pad-binds.js. */
export function gamepad(list=pads,keys=id=>usual.get(id),surface=null){
 let touch=null;
 let index=-1,pad=null,down=new Set(),muted=new Set(),active=false,strange=false,met='',shaken=0,beat=0;
 const held=p=>new Set(names.filter(n=>{const b=p.buttons[buttons[n]];return b&&(b.pressed||b.value>.5)}));
 /** How far the buttons of an action are pressed. A trigger held since a panel goes on, any other button waits. */
 const press=id=>Math.max(0,...keys(id).filter(n=>n&&(n==='lt'||n==='rt'||!muted.has(n))).map(n=>trigger(pad.buttons[buttons[n]])));
 const moved=p=>held(p).size>0||p.axes.slice(0,4).some((x,i)=>Math.abs(x)>(i<2?.4:.2))||trigger(p.buttons[6])>.1||trigger(p.buttons[7])>.1;
 return {
  /** The pad was the last thing the player touched. */
  get touch(){return touch},
  get active(){return active||!!touch},
  get id(){return pad?.id||''},
  /** Another way of playing took over: a key, the mouse or the screen. */
  rest(){active=false},
  /** Buttons held now do nothing until they are let go, so a choice in a menu is not also the handbrake. */
  release(){muted=new Set(down)},
  /** The game is not in front: let go of everything, the browser no longer renews what the pad says. */
  sleep(){surface?.reset();touch=null;pad=null;index=-1;down=new Set();muted=new Set()},
  /**
   * The start page can accept the button that first reveals a pad. On the road it must be released first.
   * One look at the pad. Returns {pressed: names pressed since the last look, found, lost, strange}.
   * `lost`: the pad in use disappeared. `strange`: a pad the browser cannot name the buttons of.
   */
  poll(acceptFirst=false){
   touch=surface?.poll();
   const out={pressed:new Set(),found:false,lost:false,strange:false};
   let all=[];try{all=[...list()].filter(p=>p&&p.connected!==false)}catch{}
   const known=[];
   for(const p of all){
    if(p.mapping==='standard')known.push(p);
    else if(rawXbox(p))known.push(xboxPad(p));
   }
   if(!known.length&&all.length&&!strange)strange=out.strange=true;
   let now=known.find(p=>p.index===index);
   if(!now||!moved(now))now=known.find(moved)||now||known[0]; // the pad that is being touched
   if(!now){
    if(pad){out.lost=active;active=false;met=''}
    pad=null;index=-1;down=new Set();muted=new Set();return out;
   }
   const next=held(now);
   if(now.index!==index){index=now.index;out.found=met!==now.id;met=now.id;down=acceptFirst?new Set():next;muted=new Set(down)}
   pad=now;
   for(const n of next)if(!down.has(n))out.pressed.add(n);
   for(const n of muted)if(!next.has(n))muted.delete(n);
   down=next;if(touch||moved(now))active=true;
   return out;
  },
  /** Direction for the menus: 'up', 'down', 'left', 'right' or ''. */
  get way(){
   if(!pad)return '';
   for(const n of ['up','down','left','right'])if(down.has(n)&&!muted.has(n))return n;
   const [x=0,y=0]=pad.axes;
   if(Math.max(Math.abs(x),Math.abs(y))<.55)return '';
   return Math.abs(x)>Math.abs(y)?x<0?'left':'right':y<0?'up':'down';
  },
  /** Whether a button of the action is held down now. */
  holds:id=>!!pad&&keys(id).some(n=>down.has(n)&&!muted.has(n)),
  /** Where the right stick points while driving, {x,y,far} with `far` up to 1, or null when it is let go. */
  get look(){const x=pad?.axes[2]||0,y=pad?.axes[3]||0,far=Math.min(1,Math.hypot(x,y));return far>.3?{x,y,far}:null},
  get lookX(){return steering(pad?.axes[2]||0,.2)},
  get lookY(){return steering(pad?.axes[3]||0,.2)},
  get scroll(){const y=pad?.axes[3]||0;return steering(y,.2)},
  /** The pedals and the wheel, on top of the keys. Any key that drives has the last word. */
  drive(typed,speed=0,manual=false,burns=false){
   if(!pad||typed.forward||typed.back||typed.left||typed.right||typed.hand)return typed;
   const gas=press('gas'),brake=press('brake'),gears=manual?[...keys('up'),...keys('down')]:[],turn=steering(pad.axes[0]||0);
   return {
    ...pedals(gas,brake,speed,manual,burns),
    left:turn<0?-turn:0,right:turn>0?turn:0,hand:keys('hand').some(n=>down.has(n)&&!muted.has(n)&&!gears.includes(n))
   };
  },
  /** The ground in the hands, once a frame: gravel tingles, grass thumps slowly, and both get rougher when the tyres
   *  `rub` over them, 0..1. Asphalt is still. Weak, so that a knock stays a knock. */
  road(type,speed,rub=0){
   const now=performance.now(),v=Math.min(1,Math.abs(speed)/16);
   if(!active||!pad||now<shaken||(type!==1&&type!==2)||v<.06)return;
   const much=Math.sqrt(v)*(.6+.4*Math.min(1,rub)),lump=type===2?.5+.5*Math.sin(beat+=Math.min(2.4,.35+Math.abs(speed)*.14)):0;
   shaken=now+90;
   try{pad.vibrationActuator?.playEffect?.('dual-rumble',{duration:130,strongMagnitude:type===2?much*.30*lump:much*.05,weakMagnitude:type===2?much*.08:much*(.17+.10*Math.random())})?.catch?.(()=>{})}catch{}
  },
  /** Any input that must keep the picture at full speed. */
  get busy(){return !!pad&&moved(pad)},
  rumble(strength){
   if(!active||!pad)return;
   shaken=performance.now()+240; // a knock is not cut short by the road
   const s=Math.min(1,Math.max(.15,strength));
   // Not every browser and pad can do it.
   try{pad.vibrationActuator?.playEffect?.('dual-rumble',{duration:120+180*s,strongMagnitude:s,weakMagnitude:s*.6})?.catch?.(()=>{})}catch{}
  }
 };
}
