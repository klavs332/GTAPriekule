// The name of a rival, stamped on an oily receipt of a Latvian garage. Drawn once, shown over the frozen picture.
const dice=seed=>()=>(seed=(seed*16807)%2147483647)/2147483647;
/** A canvas of 900 x 560 with a see-through surround. */
export function receipt({name,trade,deed='',number='0003',firm='AUTOSERVISS “SVILPE”',lines=[['Čips “uz aci”','60,00'],['Diagnostika (paskatījos)','15,00'],['Alus','2 gab.']],seed=7}){
 const c=document.createElement('canvas');c.width=900;c.height=560;
 const g=c.getContext('2d'),r=dice(seed),x0=60,y0=36,w=780,h=486;
 // Torn at the bottom, a little crooked everywhere else.
 g.beginPath();g.moveTo(x0,y0);
 for(let x=0;x<=w;x+=26)g.lineTo(x0+x,y0+r()*3);
 for(let y=0;y<=h;y+=40)g.lineTo(x0+w-r()*4,y0+y);
 for(let x=w;x>=0;x-=13)g.lineTo(x0+x,y0+h-6+(x/13%2?13:0)+r()*7);
 for(let y=h;y>=0;y-=40)g.lineTo(x0+r()*4,y0+y);
 g.closePath();
 g.save();g.shadowColor='#000c';g.shadowBlur=26;g.shadowOffsetY=12;g.fillStyle='#d8cfb2';g.fill();g.restore();
 g.save();g.clip();
 const age=g.createLinearGradient(0,y0,w,y0+h);age.addColorStop(0,'#fff6dc55');age.addColorStop(.5,'#0000');age.addColorStop(1,'#6b4a1d66');g.fillStyle=age;g.fillRect(0,0,900,560);
 g.strokeStyle='#7c86a055';g.lineWidth=1.5;for(let y=y0+176;y<y0+h;y+=38){g.beginPath();g.moveTo(x0,y);g.lineTo(x0+w,y+2);g.stroke()}
 g.strokeStyle='#a5333366';g.beginPath();g.moveTo(x0+610,y0+138);g.lineTo(x0+606,y0+h);g.stroke();
 g.fillStyle='#23262b';g.textBaseline='alphabetic';g.font='bold 27px "Courier New",monospace';g.fillText(firm,x0+34,y0+52);
 g.font='20px "Courier New",monospace';g.fillText('Priekule · kvīts Nr. '+number,x0+34,y0+82);g.fillText('Čeku nedodam',x0+34,y0+108);
 g.strokeStyle='#23262b';g.lineWidth=2;g.beginPath();g.moveTo(x0+24,y0+134);g.lineTo(x0+w-24,y0+137);g.stroke();
 g.fillStyle='#243a86';g.font='italic 27px "Segoe Print","Comic Sans MS",cursive';lines.forEach(([what,sum],i)=>{g.save();g.translate(x0+38,y0+170+i*38);g.rotate(-.006+.008*r());g.fillText(what,0,0);g.fillText(sum,586,0);g.restore()});
 // Oil: thumbs, a ring of a mug, drops.
 const oil=(x,y,s,a)=>{const q=g.createRadialGradient(x,y,s*.1,x,y,s);q.addColorStop(0,`rgba(38,24,8,${a})`);q.addColorStop(.7,`rgba(44,28,10,${a*.75})`);q.addColorStop(1,'rgba(60,40,14,0)');g.fillStyle=q;g.beginPath();g.ellipse(x,y,s,s*(.7+.3*r()),r()*3,0,7);g.fill()};
 oil(770,470,120,.62);oil(700,90,62,.35);oil(120,480,74,.45);for(let i=0;i<26;i++)oil(x0+r()*w,y0+r()*h,3+r()*13,.25+r()*.4);
 g.strokeStyle='#3a24105c';g.lineWidth=9;g.beginPath();g.arc(720,170,64,.4,5.6);g.stroke();
 for(let k=0;k<2;k++){const px=165+k*50,py=430-k*20;for(let i=1;i<9;i++){g.strokeStyle='#22160a59';g.lineWidth=2.4;g.beginPath();g.ellipse(px,py,i*4,i*5.6,.4,r(),5+r());g.stroke()}}
 g.restore();
 // The stamp itself: red, worn, pressed harder on one side.
 const s=document.createElement('canvas');const tall=deed?376:300;s.width=760;s.height=tall;const q=s.getContext('2d');
 q.fillStyle=q.strokeStyle='#b3150e';q.textAlign='center';q.lineWidth=13;q.strokeRect(16,16,728,tall-32);q.lineWidth=4;q.strokeRect(33,33,694,tall-66);
 const fit=(text,size,y,wide)=>{q.font=`900 ${size}px Impact,"Arial Narrow",Arial,sans-serif`;const m=q.measureText(text).width;q.save();q.translate(380,y);q.scale(Math.min(1.25,wide/m),1);q.fillText(text,0,0);q.restore()};
 fit(name,162,176,610);fit(trade,66,248,520);if(deed){q.fillRect(74,266,612,5);fit(deed,58,327,620)}
 q.globalCompositeOperation='destination-out';
 for(let i=0;i<900;i++){q.globalAlpha=.25+.75*r();q.beginPath();q.arc(r()*760,r()*tall,.6+2.6*r()**3,0,7);q.fill()}
 for(let i=0;i<16;i++){q.globalAlpha=.16+.3*r();q.lineWidth=1+4*r();q.beginPath();const x=r()*760;q.moveTo(x,0);q.lineTo(x+60*r()-30,tall);q.stroke()}
 const worn=q.createLinearGradient(0,0,760,tall);worn.addColorStop(0,'#0000');worn.addColorStop(.7,'#0000');worn.addColorStop(1,'#000');q.globalAlpha=.45;q.fillStyle=worn;q.fillRect(0,0,760,tall);
 g.save();g.globalCompositeOperation='multiply';g.translate(456,deed?318:330);g.rotate(-.075);g.drawImage(s,-380,-tall/2);g.restore();
 return c;
}
