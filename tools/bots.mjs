// Test drivers for a room: node tools/bots.mjs ISTABA x z [seconds] [ziema|vasara] [url] [count]
// They circle around x, z so that one person can check how other cars look.
const [,,room,x='0',z='0',seconds='60',season='',base='http://127.0.0.1:8080',count='2']=process.argv,snow=season==='ziema';
if(!room){console.error('node tools/bots.mjs ISTABA x z [sekundes] [ziema|vasara] [url] [skaits 1-15]');process.exit(1)}
const names=['Jānis','Līga','Andris','Zane','Mārtiņš','Ilze','Kaspars','Dace','Edgars','Baiba','Gatis','Inese','Raivis','Sanita','Uldis'],kinds=['bmw','golf','golf3','classic'];
names.slice(0,Math.min(15,Math.max(1,Math.floor(count)||2))).forEach((name,i)=>{
  // Five rings with up to three cars each; cars on one ring keep the same speed.
  const ring=i%5,r=7+ring*4,speed=6+ring*2,phase=ring*2+Math.floor(i/5)*Math.PI*2/3,kind=kinds[i%3];
  const ws=new WebSocket(base.replace(/^http/,'ws')+'/ws',{headers:{origin:base}}),started=performance.now();
  ws.onopen=()=>{
    ws.send(JSON.stringify({t:'join',room,name,kind,snow}));
    setInterval(()=>{
      if(ws.readyState!==1)return;
      const a=(performance.now()-started)/1000*speed/r+phase;
      ws.send(JSON.stringify({t:'p',p:[+x+r*Math.sin(a),+z-r*Math.cos(a),Math.atan2(Math.sin(a+Math.PI/2),Math.cos(a+Math.PI/2)),speed,.3,snow?-.35:0,0]}));
    },66);
  };
  ws.onmessage=e=>{const m=JSON.parse(e.data);if(m.t==='hi'||m.t==='no')console.log(name,kind,m.t==='hi'?'id '+m.id:m.why)};
  ws.onclose=()=>console.log(name,'closed');
});
setTimeout(()=>process.exit(0),Number(seconds)*1000);
