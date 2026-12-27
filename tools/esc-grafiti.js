// Pauzes skiču fons. Vienāds raksts visos izmēros, bez spēles resursiem.
(()=>{
 const menu=document.getElementById('menu');
 let seed=812;
 const rand=()=>((seed=seed*16807%2147483647)/2147483647);
 const fire='#ff5918',paper='#f7efdb',black='#0c0b0b';
 function texture(name,w,h,paint){
   const c=document.createElement('canvas'),g=c.getContext('2d');
   c.width=w*1.5;c.height=h*1.5;g.scale(1.5,1.5);
   paint(g);
   menu.style.setProperty('--'+name,'url('+c.toDataURL()+')');
 }
 function stroke(g,color,width,points){
   g.beginPath();
   for(const [x,y] of points)g.lineTo(x,y);
   g.lineWidth=width;g.strokeStyle=color;g.stroke();
 }
 function dot(g,x,y,r){
   g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fill();
 }
 // Asimetriskas šļakatas, daži smagi pilieni.
 function spray(g,x,y,size,color){
   g.fillStyle=color;
   for(let i=0;i<350;i++){
     const a=rand()*Math.PI*2,d=rand()**2;
     dot(g,x+Math.cos(a)*d*size,y+Math.sin(a)*d*size,.4+size*(1-d)*rand()**6*.095);
   }
   for(let i=0;i<5;i++){
     const left=x+(rand()-.5)*size*.6,r=1+rand()*2.2,bottom=y+rand()*size*1.35;
     stroke(g,color,r,[[left,y],[left,bottom]]);dot(g,left,bottom,r*.85);
   }
 }
 texture('wall',820,1000,g=>{
   const edge=y=>669-y*.21+Math.sin(y*.037)*13;
   for(const [offset,color] of [[35,black],[31,fire],[6,paper],[0,black]]){
     g.fillStyle=color;g.beginPath();g.moveTo(0,0);
     for(let y=0;y<=1000;y+=3)g.lineTo(edge(y)+offset+rand()**5*38,y);
     g.lineTo(0,1000);g.fill();
   }
   for(let i=0;i<190;i++){
     const y=rand()*1060,x=edge(y)+rand()*72;
     stroke(g,[black,fire,paper][i%3],.3+rand()**4*5,[[x,y],[x+rand()*57,y-rand()*194]]);
   }
   for(const y of [15,280,605,980]){
     spray(g,edge(y)+27,y,116,black);spray(g,edge(y)+18,y,86,fire);
   }
   spray(g,5,170,137,fire);spray(g,430,200,76,paper);
   spray(g,35,915,108,paper);
   for(let y=0;y<1000;y+=10)for(let x=0;x<edge(y)-10;x+=10){
     g.fillStyle='#edddbd30';dot(g,x,y,Math.max(0,3.8-Math.min(x,edge(y)-x)*.027));
   }
 });
 texture('crown',172,118,g=>{
   g.lineCap='round';g.lineJoin='round';
   const outline=[[34,83],[13,26],[63,59],[82,9],[103,57],[156,21],[127,87],[70,80],[28,86]];
   stroke(g,black,15,outline);stroke(g,fire,8,outline);
   stroke(g,fire,6,[[42,102],[74,94],[119,100]]);
   g.fillStyle=fire;for(const [x,y] of [[9,14],[162,10],[82,62]])dot(g,x,y,5);
 });
 // Papīrs plīst šķērsām un atstāj gaišu malu.
 texture('poster',730,1000,g=>{
   for(const [offset,color] of [[48,black],[31,fire],[8,'#fffae9'],[0,'#e1d6b7']]){
     let x=567+offset;
     g.fillStyle=color;g.beginPath();g.moveTo(0,0);
     for(let y=0;y<=1000;y+=2){
       x+=(567+offset-x)*.04+(rand()-.5)*10;
       g.lineTo(x+Math.sin(y*.028)*7+rand()*6,y);
     }
     g.lineTo(0,1000);g.fill();
   }
   for(let i=0;i<12000;i++){
     g.fillStyle=i%3?'#1e140d2a':'#fff9';
     g.fillRect(rand()*555,rand()*1000,rand()*1.8,rand()*2.5);
   }
   for(const y of [178,534,833]){
     stroke(g,'#0002',2,[[0,y],[370,y-5],[543,y+4]]);
     stroke(g,'#fff6',3,[[0,y+3],[370,y-3],[543,y+7]]);
   }
 });
 texture('circle',600,160,g=>{
   for(let i=0;i<9;i++){
     g.strokeStyle=i<2?black:fire;g.lineWidth=i<2?5:1+rand()*6;
     g.beginPath();g.ellipse(300+rand()*10,79,268+rand()*15,52+rand()*13,-.04,rand()*.65,Math.PI*2-rand()*.72);g.stroke();
   }
 });
 texture('dial',690,1000,g=>{
   g.translate(78,0);
   const point=(angle,r)=>[r*Math.cos(angle),504+r*Math.sin(angle)];
   const angle=n=>(4-n)*.245;
   function arc(r,from,to,color,width){
     g.strokeStyle=color;g.lineWidth=width;
     g.beginPath();g.arc(0,504,r,angle(from),angle(to));g.stroke();
   }
   const bg=g.createRadialGradient(0,504,350,0,504,605);
   bg.addColorStop(0,'#0b0b0af0');bg.addColorStop(.8,'#10100ff5');bg.addColorStop(1,'#1110');
   g.fillStyle=bg;g.fillRect(-78,0,768,1000);
   arc(554,8.2,0,'#000c',67);arc(584,8.2,0,'#fff9',2);
   arc(584,8.2,6.45,fire,8);arc(526,8.2,0,'#ffffff50',1);
   arc(595,6.35,1,'#ffffff60',1);arc(601,4.7,2.1,fire,3);
   for(let i=0;i<=82;i++){
     const t=angle(i/10),major=i%10===0,col=i>=65?fire:paper;
     stroke(g,col,major?7:2,[point(t,major?534:i%5===0?548:560),point(t,578)]);
     if(major){
       const [x,y]=point(t,504);
       g.fillStyle=col;g.font='italic 900 29px sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText(i/10,x,y);
     }
   }
   const a=angle(6.42);
   g.shadowColor=fire;g.shadowBlur=14;
   g.fillStyle=fire;g.beginPath();
   for(const p of [point(a-.03,356),point(a,627),point(a+.023,356)])g.lineTo(...p);
   g.fill();g.shadowBlur=0;stroke(g,paper,2,[point(a,398),point(a,597)]);
 });
 menu.insertAdjacentHTML('beforeend','<div class="art" aria-hidden="true"></div>');
})();
