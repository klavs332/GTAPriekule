// The next bend of a race in words and a picture: which way, how sharp and how far.
import {nextBend} from './guide.js';
import {write,hide} from './text.js';
const WORDS=['','Viegls līkums','Līkums','Ass līkums'];
/** The arrow of a bend: the more it turns, the more the arrow does. Drawn to the right, mirrored for the left. */
export function arrowPath(angle){
 const t=Math.max(35,Math.min(165,angle))*Math.PI/180,R=11,cx=14+R,cy=26,at=a=>[cx-R*Math.cos(a),cy-R*Math.sin(a)];
 const [x,y]=at(t),dx=Math.sin(t),dy=-Math.cos(t),far=t>2?6:9,ex=x+dx*far,ey=y+dy*far,f=n=>n.toFixed(1);
 const head=s=>f(ex-dx*8+dy*7*s)+' '+f(ey-dy*8-dx*7*s);
 return `M14 44V26A${R} ${R} 0 0 1 ${f(x)} ${f(y)}L${f(ex)} ${f(ey)}M${head(1)}L${f(ex)} ${f(ey)}L${head(-1)}`;
}
export const bendText=b=>WORDS[b.level]+(b.way>0?' pa labi':' pa kreisi');
export const bendMetres=left=>left<8?'Tagad':Math.max(10,Math.round(left/10)*10)+' m';
export function bendNote($){
 const box=$('bend');let was=null,said='';
 return {paint(course,car){
  const b=nextBend(course,car,true);hide(box,!b);if(!b){was=null;return}
  if(b.apex!==was){
   was=b.apex;box.dataset.level=b.level;$('bendArrow').setAttribute('d',arrowPath(b.angle));
   $('bendIcon').style.transform=b.way<0?'scaleX(-1)':'';write($('bendText'),bendText(b));
  }
  hide($('bendBrake'),b.late||!b.stop||b.left<8);
  const text=b.late?'Bremzē!':bendMetres(b.left);if(text!==said)write($('bendLeft'),said=text);
 }};
}
