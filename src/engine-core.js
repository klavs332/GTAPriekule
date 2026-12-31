// A diesel engine as numbers: no Web Audio here, only samples. The same function
// runs in an AudioWorklet, renders the fallback loops and is measured by
// tools/sound_check.mjs. The worklet gets it as text, so it must not refer to
// anything outside itself.
//
// Signal path: every cylinder fires at its own crank angle -> the knock rings the
// iron block, the exhaust valve lets a pressure pulse into the pipe -> the pipe
// reflects and steepens it -> the open end radiates it. Air and turbo come on top.
export function engineCore(rate,spec){
 const S=spec.sound,E=spec.engine,N=E.cylinders,TAU=2*Math.PI,BLOCK=16,P=S.pipe,C=S.clatter,T=S.turbo;
 let seed=20011;
 const noise=()=>(seed=Math.imul(seed,1664525)+1013904223|0)*4.6566e-10;
 const near=ms=>1-Math.exp(-1/(ms*.001*rate)); // one-pole coefficient, per sample
 const slow=ms=>1-Math.exp(-BLOCK/(ms*.001*rate)); // the same, per block
 const low=hz=>1-Math.exp(-TAU*hz/rate);
 // Resonances: [Hz, Q, level]. Gain is normalised so that level is what you hear.
 const bank=list=>({n:list.length,a:new Float64Array(list.map(m=>2*Math.exp(-Math.PI*m[0]/m[1]/rate)*Math.cos(TAU*m[0]/rate))),
  b:new Float64Array(list.map(m=>-Math.exp(-TAU*m[0]/m[1]/rate))),g:new Float64Array(list.map(m=>m[2]*2*Math.sin(TAU*m[0]/rate)*(1-Math.exp(-Math.PI*m[0]/m[1]/rate)))),
  y:new Float64Array(list.length),z:new Float64Array(list.length)});
 const block=bank(C.modes),tone=bank(S.formants);
 // Optional fourth formant value: gain with the exhaust flowing at full load.
 const pull=S.formants.findIndex(m=>m[3]!==undefined),restGain=tone.g[pull];
 const fullGain=pull<0?0:restGain*S.formants[pull][3]/S.formants[pull][2];
 // Optional `revs`: a gain for every formant that comes in between two engine speeds, so a hollow note does not fade at the top.
 const calm=S.revs?tone.g.slice():null;
 // Every cylinder sits elsewhere in the block and rings it differently.
 const reach=new Float64Array(N*block.n);
 for(let i=0;i<reach.length;i++)reach[i]=.45+.55*Math.abs(noise());
 const size=1<<Math.ceil(Math.log2(rate*(2*P.length/P.speed+.02))),pipe=new Float32Array(size),back=new Float32Array(size),mask=size-1;
 const coldTrip=P.length/P.speed*rate,fuelIn=new Float64Array(N),late=new Float64Array(N);
 // Per-sample state. Kept in locals while rendering: closures would box every number.
 const keep=new Float64Array(45);let head=0;
 let rpm=E.idle,load=0,boost=0,gate=1,flow=0,air=0,shaft=.1,whistle=0,sigh=0,lastBoost=0,wander=0,drift=0;
 let k1=0,k2=0,knock=0,rough=0,mech=0,gain=0;
 // A tuned engine is asked for more than full load. A pulse then gets sharper still, but never shorter than half its
 // sharpest: below zero it would grow instead of fading, and one endless number silences the whole game, music and all.
 const width=(p,load)=>Math.max(Math.min(p[0],p[1])*.5,p[0]+(p[1]-p[0])*load);
 // `quiet`: how much is left of the turbo whistle and run-down of any car, `hushed`: of what is let go when the throttle shuts,
 // the blow-off valve and the sigh. The belt-driven compressor and the engine are not touched. The specs and turbo-balance.js are measured with 1.
 const want={rpm:E.idle,load:0,boost:0,fuel:1},core={want,rate,engine:1,turbo:1,quiet:.32,hushed:.13},W=S.whine,V=S.valve;
 // The blow-off valve: how long the throttle has been shut, how much air it let go and how much is left.
 let armed=0,shut0=0,puffed=0,vent=0,ventHz=0,open=0,beat=0,gust=0,jitter=0;
 // How much of the exhaust gets past the silencers, and the belt-driven compressor, if any.
 // `cone`: an open air filter, through which the engine is heard breathing in. See plan().
 const Q=S.cone,horn=bank(Q?Q.modes:[]);let cam=0,high=false,draw=0,q1=0,q2=0;
 // `jet`: turbines loud enough to sound like an airliner, see plan().
 const coast=T.coast;let heat=0,spool=0,tailGain=0,tailPhase=0,tailLow=0,tailBand=0;
 const J=T.jet,blades=new Float64Array(J?J.tones.length:0);let roar=0;
 const loudness=S.exhaust??1;let screw=0,scream=0;
 const wt=new Float64Array(W?W.tones.map(t=>t[0]):0),wl=new Float64Array(W?W.tones.map(t=>t[1]):0),rotor=W?TAU*W.lobes:TAU;
 for(let i=0;i<N;i++)late[i]=(S.uneven.time[i%S.uneven.time.length]||0);

 /** Where the crank is, 0..1 over two turns. The loop renderer starts at 0. */
 // S.higher: the note of an engine turning that much faster. It fades in above idle, and nothing but the sound knows of it.
 const heard=()=>want.rpm+(S.higher||0)*Math.min(1,Math.max(0,(want.rpm-E.idle)/(2500-E.idle)));
 core.reset=()=>{keep.fill(0,0,5);keep[37]=0;rpm=heard();load=want.load;boost=lastBoost=want.boost;gate=want.fuel};
 /** Starts afresh from silence, if a number has run away in spite of all. */
 function restart(){
  heat=spool=tailGain=tailPhase=tailLow=tailBand=0;
  for(const list of [keep,pipe,back,tone.y,tone.z,block.y,block.z,horn.y,horn.z,blades,fuelIn])list.fill(0);
  for(const [k,v] of [['rpm',E.idle],['load',0],['boost',0],['fuel',1]])if(!Number.isFinite(want[k]))want[k]=v;
  rpm=heard();load=want.load;boost=lastBoost=want.boost;gate=1;high=false;cam=0;shaft=.1;flow=air=whistle=sigh=wander=drift=gain=gust=jitter=vent=puffed=armed=draw=roar=screw=scream=0;
 }
 // What changes slowly is worked out once per block.
 function plan(){
  const rs=slow(9);rpm+=(heard()-rpm)*rs;load+=(want.load-load)*slow(18);boost+=(want.boost-boost)*slow(25);
  gate+=((want.fuel?1:0)-gate)*slow(2.5);
  const r=rpm/1000,idling=Math.min(1,Math.max(0,(E.idle*2-rpm)/(E.idle*.8)));
  // Close to idle the governor injects a little even with the pedal up.
  flow=Math.max(load,idling*idling*(3-2*idling)*S.idleFuel);
  const crank=6*Math.sqrt(rpm*2400)/rate; // degrees per sample; gas inertia evens out the speed
  k1=Math.exp(-crank/width(S.pulse.fall,load));
  k2=Math.exp(-crank/width(S.pulse.rise,load));
  // Knock: long ignition delay at idle and light load, buried in the exhaust later.
  knock=C.level*(C.light+(1-C.light)*load)*(1-C.mask*Math.min(1,Math.max(0,(r-1)/3.4)));
  mech=C.mech*(.35+r*.8)*(.55+.45*gate*Math.min(1,flow*3));
  rough=S.rasp*(.4+.6*load*gate)*Math.min(1.4,.3+r*.3);
  air+=((S.intake*(.10+.9*Math.min(1,boost/T.full))*(.2+r*.24))-air)*slow(40);
  // Every inlet valve that opens pulls a gulp of air, and the pipe to the cone rings with it. A shut
  // throttle keeps that in: `light` is what is left of it. It grows with the revs up to `top`.
  if(Q){
   if(S.vtec){
    high=rpm>=S.vtec-(high?240:0)&&load>(high?.27:.4);
    cam+=((high?1:0)-cam)*slow(14);
    rough*=1+.72*cam;
   }
   draw+=(Q.level*(S.vtec?(.19+1.35*cam)*gate:1)*(Q.light+(1-Q.light)*Math.pow(Math.min(1.25,Math.max(0,load)),.8))*Math.pow(Math.min(1.1,rpm/Q.top),Q.rise)-draw)*slow(28);
   q1=Math.exp(-crank/Q.gulp[0]);q2=Math.exp(-crank/Q.gulp[1]);
  }
  gain=S.level*(1+.21*cam)*(1-S.even*Math.min(1,Math.max(0,(r-.8)/3.9)));
  // Optional `rest`: how much of the level is left at idle. The rest comes back with the revs or the pedal.
  if(S.rest)gain*=1-(1-S.rest)*idling*idling*(3-2*idling)*(1-Math.min(1,Math.max(0,(load-.1)/.5)));
  // Turbo. The shaft follows boost and gas flow; what you hear is its imbalance
  // tone, never steady, inside a band of rushing air.
  const b=Math.min(1.15,Math.max(0,boost/T.full));
  const goalShaft=Math.min(1.1,.16*Math.min(1,r/4)+.62*Math.pow(b,.7)+.22*b*Math.min(1,r/(T.revs||4)));
  // A jet's heavy rotor takes its time to spin up and even more to run down.
  shaft+=(goalShaft-shaft)*slow(J?J.spin[goalShaft>shaft?0:1]:T.inertia||70);
  if(T.rush)jitter+=(noise()-jitter)*slow(4);
  // `wake`: engine speeds between which a small turbo comes out of the engine's own noise.
  const awake=T.wake?.12+.88*Math.min(1,Math.max(0,(rpm-T.wake[0])/(T.wake[1]-T.wake[0]))):1;
  // The jet is heard for as long as it turns, so it howls down after the pedal is let go.
  whistle+=((J?Math.min(J.most,T.level)*Math.pow(shaft,J.rise)*(J.light+(1-J.light)*Math.min(1,load*gate)):T.level*awake*Math.pow(b,1.5)*(.55+.45*load*gate))*(T.calm||1)*core.quiet-whistle)*slow(J?90:45);
  if(J)roar=J.roar*Math.min(1,shaft);
  // A belt-driven compressor turns with the crank at once, idle or not. The bypass keeps it
  // nearly silent until the throttle opens.
  if(W)scream+=(W.level*Math.pow(Math.min(1.1,rpm/W.top),W.rise)*(W.light+(1-W.light)*Math.min(1,b)*Math.min(1,load*gate))-scream)*slow(35);
  drift+=(noise()-drift)*slow(60);wander+=(drift*9-wander)*slow(25);
  const fall=Math.max(0,(lastBoost-boost)*rate/BLOCK);lastBoost=boost;
  const puff=S.release*core.hushed;
  sigh+=(puff*Math.min(1,fall/2.2)*Math.max(0,1-load*gate)*Math.min(1,boost*2.2)-sigh)*slow(sigh<puff*fall/2.2?22:120);
  if(calm){const h=Math.min(1,Math.max(0,(rpm-S.revs.from)/(S.revs.to-S.revs.from)));for(let m=0;m<tone.n;m++)tone.g[m]=calm[m]*(1+(S.revs.gain[m]-1)*h)}
  if(pull>=0)tone.g[pull]=restGain+(fullGain-restGain)*Math.min(1,load)*gate;
  // Hotter exhaust under load shortens the wave's travel time. Let the gas cool gradually.
  if(P.hot)heat+=(Math.min(1,load)*gate-heat)*slow(load>heat?130:550);
  // A short descending resonance through the open tailpipe while the turbine runs down.
  // Follow boost under load, then let the rotor coast independently of a sudden fuel cut.
  if(coast){
   const demand=Math.min(1,b)*Math.min(1,load*1.6);
   spool+=(demand-spool)*slow(demand>spool?110:420);
   const target=coast.level*core.quiet*Math.max(0,spool-demand)*Math.max(0,1-load*2);
   tailGain+=(target-tailGain)*slow(target>tailGain?55:48);
  }
  // Shutting the throttle on a spinning turbo: the first burst through the blow-off valve, then the
  // air bounces between the shut throttle and the compressor and lets go in beats, stu-tu-tu-tu,
  // each weaker, duller and later than the one before.
  // The limiter's short cuts do not count, the pedal or a gearchange does.
  if(V){
   const s=BLOCK/rate,pressed=load*gate;
   if(pressed>.35&&b>V.from){armed=Math.min(1.25,b);shut0=0}
   else if(armed&&pressed<.2){shut0+=s;if(shut0>V.wait){puffed=armed;open=0;beat=0;armed=0}}
   let goal=0;
   if(puffed){
    open+=s;if(pressed>.25)puffed*=Math.exp(-s/.10);
    beat+=s*(V.beats[1]+(V.beats[0]-V.beats[1])*Math.exp(-open/.35));
    const n=Math.floor(beat),at=beat-n,first=n<1;
    goal=V.level*Math.sqrt(T.boosted||1)*Math.pow(puffed,1.2)*Math.exp(-open/V.fall)/(1+Math.exp((open-V.hold*(.4+.6*Math.min(1,puffed)))/V.close))*(first?1.1:1)*Math.exp(-at*(first?1.6:3.4));
    ventHz=(first?.85:.52)+.22*Math.exp(-at*7);if(goal<V.level*.002)puffed=0;
   }
   gust+=(noise()-gust)*slow(7);
   vent+=(goal*core.hushed*(1+2.2*gust)-vent)*slow(goal>vent?4:9);
  }
 }
 /** What the turbo does after n more samples, for players that only need the numbers. */
 const seen={hz:0,whistle:0,sigh:0,air:0,whine:0,low:0,roar:0};
 core.peek=n=>{for(;n>0;n-=BLOCK)plan();seen.hz=T.hz[0]+(T.hz[1]-T.hz[0])*shaft;seen.whistle=whistle;if(J){seen.roar=roar;seen.low=J.low[0]+(J.low[1]-J.low[0])*shaft}seen.sigh=sigh;seen.whine=scream*(T.boosted||1);seen.air=700+2300*Math.min(1,boost/T.full);if(vent>seen.sigh){seen.sigh=vent;seen.air=V.hz[0]*ventHz}return seen};
 const svf=hz=>2*Math.sin(Math.PI*Math.min(hz,rate*.16)/rate);

 /** Writes n samples at `at`. Nothing is allocated here. */
 core.render=(out,at,n)=>{
  const tn=tone.n,ta=tone.a,tb=tone.b,tg=tone.g,ty=tone.y,tz=tone.z,bn=block.n,ba=block.a,bb=block.b,bg=block.g,by=block.y,bz=block.z,hn=horn.n,ha=horn.a,hb=horn.b,hg=horn.g,hy=horn.y,hz2=horn.z;
  let [phase,fired,opened,lateFire,lateOpen,main,kick,who,e1,e2,tip,shut,wide,smooth,hiss,hiss2,dc,burst,tail,snap,ringing,turn,ia,ib,wa,wb,sa,sb,va,vb,turn2,vc,vd,vh1,ra,rb,mild,sucked,g1,g2,rest,ca,cb,same,cross]=keep,rnd=seed,pos=head;
  const aR=low(P.dull),aT=low(P.turbo),aL=low(S.dark),aH=low(P.lowcut),aN=low(3200),aN2=low(420),aB=near(C.ring),aK=near(C.edge),aS=near(9),aW=near(60),on=core.engine,blow=core.turbo;
  for(let end=at+n;at<end;){
   const stop=Math.min(end,at+BLOCK);seed=rnd;plan();rnd=seed;
   const step=rpm/120/rate,fall=k1,rise=k2,air1=air,gain1=gain,rough1=rough,mech1=mech,whistle1=whistle,sigh1=sigh,draw1=draw,qa=q1,qb=q2,fq=Q?svf(Q.hiss[0]):0,hush=Q?Q.hiss[1]:0,aQ=low(60),turnBy=1+wander*.02,shimmer=T.tone*(.8+wander*.5),hz=T.hz[0]+(T.hz[1]-T.hz[0])*shaft,fw=svf(hz),fs=svf(700+2300*Math.min(1,boost/T.full)),fi=svf(S.air),dt=TAU*hz/rate,scream1=scream*(T.boosted||1),vent1=vent,fv=V?svf(V.hz[0]*ventHz):0,fv2=V?svf(V.hz[1]*ventHz):0,rush=J?roar:T.rush||0,fr=svf(J?J.low[0]+(J.low[1]-J.low[0])*shaft:hz*.42),sway=1+wander*.02+jitter*.07,sway2=.996-wander*.014+jitter*.05,aV=low(700),aM=low(3400),turnScrew=W?TAU*W.ratio*rpm/60/rate:0;
   const trip=P.hot?coldTrip/(1+P.hot*heat):coldTrip,delay=trip|0,frac=trip-delay;
   const tailHz=coast?(coast.low+coast.span*spool)*(1+.018*wander):0,tailStep=TAU*tailHz/rate,tailFilter=coast?svf(tailHz):0;
   const crest=P.crest?P.crest*Math.min(1,load*gate):0;
   const bend=P.steepen*rate*.001,drive=S.drive[0]+(S.drive[1]-S.drive[0])*load*gate;
   for(;at<stop;at++){
    rnd=Math.imul(rnd,1664525)+1013904223|0;const w=rnd*4.6566e-10;
    let y=0;
    if(on){
     phase+=step;if(phase>=1){phase-=1;fired-=N;opened-=N;sucked-=N}
     // Combustion of the next cylinder. Fuel is decided here, once per stroke.
     if(phase*N>=fired+lateFire){
      const c=((fired%N)+N)%N;who=c*block.n;fired++;
      const spread=S.uneven.cycle*(1+C.idle*Math.max(0,1-rpm/1500));
      fuelIn[c]=gate>.5?flow*(1+spread*noise()):0;
      const hit=(gate>.5?Math.min(1,flow*7):0)*knock*(1+.45*noise())*(S.uneven.force[c%S.uneven.force.length]);
      burst+=hit*C.pilot;kick=hit;main=C.gap/360/2/step; // pilot injection, then the main one
      lateFire=(late[((fired%N)+N)%N]+.006*noise());
     }
     if(main>0&&--main<=0){burst+=kick;snap+=kick;tail+=kick*C.tail}
     // Its exhaust valve opens about 140 degrees later.
     if(phase*N-.194*N>=opened+lateOpen){
      const c=((opened%N)+N)%N;opened++;
      const a=(S.pulse.pump+(1-S.pulse.pump)*Math.pow(fuelIn[c],.75))*S.uneven.force[c%S.uneven.force.length];
      e1+=a;e2+=a;
      // Longer exhaust runner on the second bank. Convert travel time to firing intervals at the current rpm.
      const next=((opened%N)+N)%N;
      lateOpen=late[next]+.007*noise()+(S.uneven.arrival?S.uneven.arrival[next]+S.uneven.runner[next]*rpm*N/120:0)+(S.uneven.bankDelay&&next%2?S.uneven.bankDelay*rpm*N/120:0);
     }
     e1*=fall;e2*=rise;
     // The turbine blunts the pulse a little; gas noise rides on the flow.
     hiss+=(w-hiss)*aN;hiss2+=(hiss-hiss2)*aN2;
     const puff=e1-e2;tip+=(puff*(1+rough1*(hiss-hiss2)*3.2)-tip)*aT;
     // Pipe: out to the open end and back. A strong pulse travels faster at its
     // crest, which steepens the front - the rasp of a straight pipe.
     const i=pos&mask,far=pipe[(pos-delay)&mask];
     let d=trip-bend*Math.min(1.6,Math.max(-.3,far));const j=d|0;d-=j;
     const f=pipe[(pos-j)&mask]*(1-d)+pipe[(pos-j-1)&mask]*d;
     wide+=(f-wide)*aR;back[i]=-P.open*wide;
     const ret=P.hot?back[(pos-delay)&mask]*(1-frac)+back[(pos-delay-1)&mask]*frac:back[(pos-delay)&mask];shut+=(ret-shut)*aT;
     pipe[i]=tip+P.closed*shut+w*1e-9;pos=pos+1|0;
     // Sound pressure outside follows the change of flow, so lows are held back.
     const u=f+P.open*wide;smooth+=(u-smooth)*aH;
     const x=(u-smooth)*drive;
     let ex=x*S.body;
     for(let m=0;m<tn;m++){const v=ta[m]*ty[m]+tb[m]*tz[m]+tg[m]*x;tz[m]=ty[m];ty[m]=v;ex+=v}
     // Soft, slightly lopsided overload: rounds the crests, not the troughs.
     ex+=.12*ex*ex/(1+ex*ex);ex/=1+.55*Math.abs(ex);
     // A pressure crest radiates more strongly than the trough under load.
     if(crest)ex+=crest*ex*ex/(1+ex*ex);
     // Block and injectors.
     burst-=burst*aB;snap-=snap*aK;tail-=tail*aS;
     const g=w*(burst+tail+mech1*(.35+puff))+snap*.35;
     for(let m=0;m<bn;m++){const v=ba[m]*by[m]+bb[m]*bz[m]+bg[m]*reach[who+m]*g;bz[m]=by[m];by[m]=v;y+=v}
     // Air rushing into the filter box, breathing with the strokes.
     ia+=fi*ib;const ih=w-ia-.9*ib;ib+=fi*ih;
     ringing+=(ex*loudness-ringing)*aL;
     const pipeOut=ringing*gain1;y=(y+ringing+ib*air1*(.75+puff*.5))*gain1;
     if(hn){
      // The inlet stroke begins one turn after the cylinder fired.
      if(phase*N-.54*N>=sucked){const c=((sucked%N)+N)%N;sucked++;const a=(.5+.5*S.uneven.force[c%S.uneven.force.length])*(1+.10*w);g1+=a;g2+=a}
      g1*=qa;g2*=qb;const gulp=g1-g2;rest+=(gulp-rest)*aQ;
      // Air is not smooth where it rushes: its hiss swells with every gulp.
      ca+=fq*cb;const ch=w-ca-1.2*cb;cb+=fq*ch;
      const pull=8*(gulp-rest)*(1+.5*hiss);let h=0;
      for(let m=0;m<hn;m++){const v=ha[m]*hy[m]+hb[m]*hz2[m]+hg[m]*pull;hz2[m]=hy[m];hy[m]=v;h+=v}
      // Hollow and a little rough: the crests are pressed flat.
      h=draw1*h/(1+.35*Math.abs(h));
      // Both ends of the engine sing the same notes. In the car they come from two places and never
      // cancel; here they would at some revs, so the part of one that opposes the other is turned round.
      same+=(pipeOut*pipeOut-same)*aW;cross+=(pipeOut*h-cross)*aW;
      y+=h+draw1*hush*cb*(.25+gulp)+(cross<0?Math.min(3,-2*cross/(same+1e-7))*pipeOut:0);
     }
    }
    if(blow){
     turn+=dt*turnBy;if(turn>TAU)turn-=TAU;
     rnd=Math.imul(rnd,1664525)+1013904223|0;const w2=rnd*4.6566e-10;wa+=fw*wb;const wh=w2-wa-T.width*wb;wb+=fw*wh;
     sa+=fs*sb;const sh=w2-sa-.8*sb;sb+=fs*sh;
     if(J){
      // Blade tones of both turbines over the deep roar of the air they move.
      ra+=fr*rb;const rh=w2-ra-1.1*rb;rb+=fr*rh;
      let s=0;for(let m=0;m<blades.length;m++){let a=blades[m]+dt*J.tones[m][0]*turnBy;if(a>TAU)a-=TAU;blades[m]=a;s+=J.tones[m][1]*Math.sin(a)}
      y+=whistle1*(wb*T.air+rb*rush+s*shimmer)+sigh1*sb;
     }else if(rush){
      // Two small turbos under a bonnet: mostly rushing air, with a breathy whistle on top. Neither
      // shaft holds its speed exactly, so there is never a clean tone or a regular beat.
      turn+=dt*(sway-turnBy);turn2+=dt*sway2;if(turn2>TAU)turn2-=TAU;
      ra+=fr*rb;const rh=w2-ra-1.1*rb;rb+=fr*rh;
      mild+=(whistle1*(wb*T.air+rb*rush+.5*(Math.sin(turn)+Math.sin(turn2))*shimmer)-mild)*aM;y+=mild+sigh1*sb;
     }else y+=whistle1*(wb*T.air+Math.sin(turn)*shimmer*(1-.35*tip))+sigh1*sb;
     if(coast&&tailGain>.0001){
      tailPhase+=tailStep;if(tailPhase>TAU)tailPhase-=TAU;
      tailLow+=tailFilter*tailBand;tailBand+=tailFilter*(w2-tailLow-.095*tailBand);
      y+=tailGain*(.58*tailBand+.6*Math.sin(tailPhase))*(1-.18*tip);
     }
     if(vent1>1e-4){
      // Wide-band hiss without its lows, a little fuller at the two resonances of the valve.
      vh1+=(w2-vh1)*aV;const jet=w2-vh1;
      va+=fv*vb;vb+=fv*(jet-va-1.1*vb);vc+=fv2*vd;vd+=fv2*(jet-vc-1.3*vd);
      y+=vent1*(vb+.7*vd+.12*jet);
     }
     if(W){
      // Meshing rotors: tones at fixed multiples of the crank speed, in step again every rotor turn.
      screw+=turnScrew;if(screw>rotor)screw-=rotor;
      let s=0;for(let m=0;m<wt.length;m++)s+=wl[m]*Math.sin(wt[m]*screw+.8*m);
      y+=scream1*s*(1+wander*.12-.2*tip);
     }
    }
    // Remove any offset, then a gentle ceiling just below full scale.
    dc+=(y-dc)*.0025;y-=dc;
    const y2=y*y;out[at]=y/Math.sqrt(Math.sqrt(1+y2*y2));
   }
  }
  keep[0]=phase;keep[1]=fired;keep[2]=opened;keep[3]=lateFire;keep[4]=lateOpen;keep[5]=main;keep[6]=kick;keep[7]=who;keep[8]=e1;keep[9]=e2;keep[10]=tip;keep[11]=shut;keep[12]=wide;keep[13]=smooth;keep[14]=hiss;keep[15]=hiss2;keep[16]=dc;keep[17]=burst;keep[18]=tail;keep[19]=snap;keep[20]=ringing;keep[21]=turn;keep[22]=ia;keep[23]=ib;keep[24]=wa;keep[25]=wb;keep[26]=sa;keep[27]=sb;keep[28]=va;keep[29]=vb;keep[30]=turn2;keep[31]=vc;keep[32]=vd;keep[33]=vh1;keep[34]=ra;keep[35]=rb;keep[36]=mild;keep[37]=sucked;keep[38]=g1;keep[39]=g2;keep[40]=rest;keep[41]=ca;keep[42]=cb;keep[43]=same;keep[44]=cross;seed=rnd;head=pos;
  if(!(Math.abs(dc)<9)){out.fill(0,at-n,at);restart()}
 };
 return core;
}

/** Feeds a core with timed states, so that sound follows audio time, not frames. */
export function engineTimeline(core){
 const points=[],edges=[];let from=null;
 return {
  point(p){if(points.length>240)points.length=0;points.push(p)}, // [time,rpm,load,boost]
  edge(p){edges.push(p)}, // [time,1 = fuel off]
  render(out,n,time){
   const {want,rate}=core;
   for(let at=0;at<n;at+=32){
    const t=time+at/rate;
    while(points.length&&points[0][0]<=t)from=points.shift();
    const to=points[0];
    if(from){
     const k=to?(t-from[0])/(to[0]-from[0]):0;
     want.rpm=to?from[1]+(to[1]-from[1])*k:from[1];want.load=to?from[2]+(to[2]-from[2])*k:from[2];want.boost=to?from[3]+(to[3]-from[3])*k:from[3];
    }
    while(edges.length&&edges[0][0]<=t+16/rate)want.fuel=1-edges.shift()[1];
    core.render(out,at,Math.min(32,n-at));
   }
  }
 };
}
