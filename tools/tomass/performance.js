// The stunt is authored at 24 fps. Pelvis, chest, gaze and extremities have
// different timing: eyes lead the exit, feet lag the harness shock.
import * as T from 'three';
import {rise, during, turned, keyed} from '../../src/film/puppet.js';
const v=(...p)=>new T.Vector3(...p);
const {sin,cos}=Math;

// Local hip centre and ribcage pitch. The global ballistic arc is in director.py.
const body=keyed([
 [1,0,.919,-.05,.08],[37,.018,.91,-.052,.09],
 [49,.052,.865,-.023,.245],[57,.057,.877,-.011,.26],
 [66,.021,.908,-.055,.065],[72,-.036,.805,-.135,.19,'go'],
 [76,-.028,.721,-.131,.38],[80,.008,.861,.015,.42,'go'],
 [84,.034,.947,.069,.17],[96,.005,.93,.015,.024],
 [115,0,.938,0,-.165],[131,0,.937,0,-.17],
 [148,0,.94,0,.014],[161,0,.937,0,-.08],
 [171,0,.916,.008,.183],[175,0,.855,.044,.38],
 [181,0,.94,.04,-.11],[189,0,.923,.015,.012],
 [202,0,.938,0,-.094],[225,0,.932,0,-.135],
 [240,.012,.936,.02,-.04],[246,.013,.936,-.018,.092],
 [249,.014,.79,-.077,.36,'go'],[252,-.012,.435,-.13,1.025,'go'],
 [254,-.021,.352,-.135,1.20],[258,-.014,.368,-.122,1.19],
 [262,-.008,.443,-.098,1.03,'go'],[271,.045,.741,-.079,.54,'go'],
 [281,.038,.904,-.022,.119],[289,.017,.922,.012,.022],
 [301,-.011,.919,.008,.062],[312,-.023,.913,-.004,.073]
]);
const look=keyed([
 [1,-.38,.11,0],[39,-.44,.15,.057],[47,-.29,.37,.025],
 [53,-.214,.47,.02],[61,.069,.016,-.075],[67,.098,-.06,-.061],
 [76,-.12,.153,0],[88,-.54,-.061,.12],[105,-.18,-.34,.04],
 [118,.244,-.515,-.09],[130,-.083,-.51,.02],[142,-.402,.09,.08],
 [149,-.34,.25,.115],[156,.174,-.235,.035],[171,.036,-.372,.031],
 [176,-.04,.04,.05],[184,-.24,-.56,.017],[197,.313,-.25,-.053],
 [213,.372,.23,-.047],[226,-.168,.33,.041],[240,.111,.285,.063],
 [248,.166,.35,.006],[255,.05,1.061,.062],[260,.071,.878,.016],
 [268,-.056,.154,.01],[279,-.374,-.014,-.055],[293,-.417,.003,-.05],
 [302,.17,.071,.032],[312,.164,-.062,-.037]
]);

export function perform(actor,rig,f){
 const [x,h,z,bend]=body(f), [yaw,nod,tilt]=look(f);
 const fall=during(f,81,104,161,178), pull=during(f,134,145,157,166),
  snatch=during(f,168,176,178,188),crush=during(f,246,254,258,278),
  wind=.018*sin(.78*f)+.011*sin(.371*f+1);
 const chest=turned(.23*yaw+.27*pull+.132*crush+.081*fall*sin(f*.214),bend+wind*fall,
   -.082*fall*sin(f*.185)+.234*crush+.06*snatch);
 const hips=turned(-.123*crush-.089*pull,bend*.285,-x*.35);
 const head=turned(yaw+.038*fall*sin(.51*f),nod+.51*wind*fall,tilt);
 function foot(s){
  const right=s<0;
  // A staggered stance puts both full soles within the projecting sill.
  const leg=during(f,right?77:81,right?95:102,228,right?248:246);
  const toe=during(f,right?74:77,81,84,95);
  const pendulum=during(f,171,182,193,210)*sin((f-174)*.29);
  const flare=during(f,220,236,241,247);
  const land=rise(f,216,245);
  return {
   x:s*(.14+.144*fall+.084*land+.016*leg*sin(.178*f)),
   z:(1-leg)*(-.079+.074*s+land*(.082+.091*s))
      +leg*(.208-.627*fall+s*.124+.069*fall*sin(f*.19+s)+.14*pendulum)+.26*flare,
   lift:leg*(.134+.243*fall+s*.079+.051*fall*sin(f*.153+s)+.056*snatch)
      +.145*flare+(right?.04*during(f,245,248,249,251):0),
   yaw:s*(.14+.153*land+.155*crush),
   roll:.44*toe+leg*(.88*fall-.145)+crush*(right?.52:0)-.16*flare
  };
 }
 function arm(s){
  const right=s<0,release=rise(f,right?67:74,right?75:81),grip=1-release;
  const air=during(f,right?74:78,right?99:94,161,176),tug=right?pull:0;
  const brake=during(f,218,244,246,254);
  const riser=during(f,right?162:158,right?179:175,244,253);
  const bank=sin((f-177)*.119)*.115;
  const sweep=during(f,76,83,86,99);
  const fore=sin(.174*f+s*.83),flutter=.026*sin(.581*f+s)+.012*cos(f*.367);
  const wrist=v(s*.277,h-.035,.115+z+s*.026);
  const finger=v(.057*s,-1,.21),palm=v(-s,-.096,-.156);
  const pole=v(s*.57,1.01,-.397);
  const pose=(w,d,n,e,k)=>{
   wrist.lerp(w,k);finger.lerp(d.normalize(),k);palm.lerp(n.normalize(),k);pole.lerp(e,k);
  };
  pose(v(s*.494,1.376+.055*s,-.106),v(.13*s,.78,-.59),v(s*.62,-.13,-.78),
   v(s*.726,1.038,-.37),grip);
  pose(v(s*.383,1.041,-.345),v(.22*s,-.65,-.69),v(-s,.09,-.08),
   v(s*.68,.95,-.43),sweep);
  // Elbows stay bent against drag. Palms face the oncoming air.
  pose(v(s*(.593+.054*fore),1.675+.132*s*sin(.139*f)+flutter,.082+.104*fore),
   v(.44*s,.82+.22*fore,.14+flutter),v(-s*.23,-.1,1),
   v(s*.758,1.386,-.115),air);
  pose(v(-.207,1.208,.26),v(.423,.788,-.23),v(.21,-.19,-1),
   v(-.538,.91,.201),tug);
  pose(v(s*(.316+.053*brake),1.714+s*bank-.505*brake+.072*snatch,.184+.19*brake),
   v(s*.14,.83-.86*brake,.59),v(-s,-.22,-.151),
   v(s*.58,1.302,-.052),riser);
  if(right)pose(v(-.136,.059,.412),v(.026,-.405,1),v(.18,-1,-.22),
    v(-.412,.36,.069),crush);
  else pose(v(.645,.73,-.037),v(.84,-.25,.12),v(-.22,-1,-.045),
    v(.602,.84,-.223),crush);
  // Pass through an open, bent elbow. A straight interpolation from the
  // door to freefall would put the elbow pole on the wrist axis.
  pose(v(s*.424,.966,.051),v(.78*s,-.805,.158),v(-s,-.45,.38),
   v(s*.499,.84,-.455),during(f,right?65:71,right?75:81,81,92));
  if(right)pose(v(-.477,1.406,.273),v(.384,.906,.14),v(.621,.0,-.606),
   v(-.594,1.077,.018),.82*(during(f,130,138,139,145)+during(f,157,162,162,170)));
  const curl=.27+.53*grip-.202*air+.54*riser+.67*tug-.16*crush;
  return {at:wrist.toArray(),pole:pole.toArray(),f:finger.toArray(),palm:palm.toArray(),
   curl:[curl+.038,curl-.03,curl,curl+.038,curl+.064],shrug:.28*riser+.11*air,reach:.19*tug+.33*crush*right};
 }
 const pose={chest,hips,head,at:v(x,h,z),knees:.203+.10*crush,feet:[foot(1),foot(-1)],left:arm(1),right:arm(-1)};
 rig.pose(pose);
 if(pull>0){
  // One additional IK solve pins the curled fingers to the moving release ring.
  const yanked=during(f,149,154,157,166);
  const ring=v(-.132,-.039,.205).addScaledVector(v(-.088,-.142,.092),yanked)
   .applyQuaternion(chest).add(rig.joint('Spine2'));
  const correction=ring.sub(rig.grip('Right',.075,.029));
  pose.right.at=v(...pose.right.at).addScaledVector(correction,pull).toArray();
  rig.pose(pose);
 }
 actor.look(yaw*.24,-nod*.31);
 actor.face({smile:.091*during(f,57,65,68,76)+.447*rise(f,297,309),
  jaw:.092*fall+.141*snatch+.163*crush+.052*during(f,265,270,275,285),
  browUp:.251*fall+.144*snatch,browDown:.123*pull,squint:.296+.29*fall+.37*crush,
  blink:during(f,55,57,58,61)+during(f,174,176,177,181)+during(f,248,250,253,257)});
 actor.group.updateMatrixWorld(true);
 return ['LeftHand','RightHand','Spine2','Head'].map(k=>rig.joint(k).toArray());
}