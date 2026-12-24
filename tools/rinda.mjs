// Pārlūka testi uz vienas videokartes traucē cits citam. Kas pirmais aizņem šo portu, tas testē,
// pārējie gaida, arī no citām mapēm un sesijām. Ja tests avarē, ports atbrīvojas pats.
import net from 'node:net';
const PORT=47613;
export async function turn(){
  for(let said=false;;){
    const server=net.createServer();
    const free=await new Promise(done=>{server.once('error',e=>done(e.code==='EADDRINUSE'?false:e));server.listen({port:PORT,host:'127.0.0.1',exclusive:true},()=>done(true))});
    if(free===true){server.unref();return}
    if(free)throw free;
    if(!said){console.log('Videokarti izmanto cits tests, gaidu rindā.');said=true}
    await new Promise(r=>setTimeout(r,500+Math.random()*500));
  }
}
