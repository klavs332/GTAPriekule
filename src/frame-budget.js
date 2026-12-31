// Ultra+ has two ways to shed work without allocating a new picture: spend
// fewer samples on contact shadows and refresh the paint's reflection less often.
// Seconds throughout. A single hitch or a pause is not a heavy street.
export function frameBudget(rate){
 const tick=1/rate;
 let slices=5,late=0,hot=0,cool=0,steady=0,hold=0,retry=4;
 let sampleAge=0,boosted=0;
 const clear=()=>{late=hot=cool=steady=0};
 return {
  get slices(){return slices},
  get reflectionDelay(){return slices===3?1/24:slices===4?1/36:slices===6?1/140:1/75},
  rest(){clear();slices=5;hold=0},
  // gpu is the duration of a completed sample, or zero when none is available.
  frame(dt,gpu=0,full=true){
   if(!(dt>0&&dt<.25)){clear();return}
   hold=Math.max(0,hold-dt);
   if(!full&&slices===6){slices=5;clear()}
   if(slices===6)boosted+=dt;
   const missed=dt>tick*1.14;
   late=((late<<1)|Number(missed))&255;
   if(++sampleAge>20){hot=cool=0;if(slices===6)slices=5}
   if(gpu>0){
    sampleAge=0;
    hot=gpu>tick*.92?hot+1:0;
    cool=gpu<tick*.72?cool+1:0;
   }
   // Three misses in eight frames, or two GPU samples already near the limit.
   const fewer=late&(late-1); // clear one set bit and check whether at least two remain
   if((fewer&(fewer-1))||hot>=2){
    if(hold===0&&slices>3){
     if(slices===6&&boosted<1)retry=Math.min(32,retry*2);
     slices--;hold=.15;
    }
    clear();return;
   }
   if(missed||gpu>tick*.86||slices===5&&!full)steady=0;
   else steady+=dt;
   // Return cautiously. Only go beyond the ordinary five directions at full
   // resolution with measured GPU headroom, never just from the refresh rate.
   if((slices<5&&steady>=3)||(slices===5&&full&&steady>=retry&&cool>=6)){
    slices++;boosted=0;clear(); // allow an immediate retreat if the new level is too much
   }
  }
 };
}

// At most one asynchronous timer query. Never wait for the GPU or open a
// second timer while the performance journal is recording the whole frame.
// `rest` is how many frames go without one after each.
export function gpuSample(gl,rest=4){
 const ext=gl.getExtension('EXT_disjoint_timer_query_webgl2');
 if(!ext)return null;
 const query=gl.createQuery();
 if(!query)return null;
 let pending=false,active=false,age=0,skip=0,discard=false;
 return {
  read(){
   if(!pending||++age<3||!gl.getQueryParameter(query,gl.QUERY_RESULT_AVAILABLE))return 0;
   pending=false;
   const broken=gl.getParameter(ext.GPU_DISJOINT_EXT);
   if(broken||discard||age>14)return 0;
   return gl.getQueryParameter(query,gl.QUERY_RESULT)*1e-9;
  },
  rest(){discard=true},
  begin(){
   if(pending)return;
   if(skip>0){skip--;return}
   gl.beginQuery(ext.TIME_ELAPSED_EXT,query);active=true;
  },
  end(){
   if(!active)return;
   gl.endQuery(ext.TIME_ELAPSED_EXT);
   active=false;pending=true;discard=false;age=0;skip=rest;
  }
 };
}

/**
 * Chrome on Android has no such timer. There a fence behind every `rest`th frame tells how long the card went on after the game had sent all of it.
 * It is asked between the frames only, so the answer lies between the last time it was still at work and the first time it was done: tell() gets the middle.
 */
export function gpuFence(gl,tell,rest=240){
 let skip=rest,waiting=false;
 return ()=>{
  if(waiting||skip-->0)return;
  const done=gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE,0);skip=rest;if(!done)return;
  gl.flush();waiting=true;
  const from=performance.now();let busy=from;
  const ask=()=>{
   const now=performance.now(),ready=gl.getSyncParameter(done,gl.SYNC_STATUS)===gl.SIGNALED;
   if(!ready&&now-from<500&&!gl.isContextLost()){busy=now;setTimeout(ask,1);return}
   gl.deleteSync(done);waiting=false;if(ready)tell((busy+now)/2-from);
  };
  setTimeout(ask,1);
 };
}
