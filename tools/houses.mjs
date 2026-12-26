import fs from 'node:fs';
import {limits,notes} from './house-notes.mjs';
const all=JSON.parse(fs.readFileSync('data/corridor_views.json','utf8'));
const get=name=>JSON.parse(fs.readFileSync('data/'+name+'.json','utf8'));
const roofs=get('corridor_roofs'),dormers=get('corridor_dormers'),porches=get('corridor_porches');
const photos={...get('visual_matches'),...get('corridor_photos'),...get('extra_corridor_photos')};
const refs={
  '-64150080012001':'https://commons.wikimedia.org/wiki/File:Priekules_slimn%C4%ABca.jpg',
  663984062:'https://commons.wikimedia.org/wiki/File:Priekules_maizes_ceptuve.jpg'
};
const files=['bildes/Baznicas-majas.png','bildes/Aizputes-majas.png'];
const records=all.filter(a=>!a.extra);
const sort=(a,b)=>a.name.localeCompare(b.name,'lv',{numeric:true});
const rows=[['Adrese','Skats no ielas','Spēles modelis','Jauns galvenā jumta aprēķins','Papildu jumta daļas','Piebūves, lieveņi vai pakāpieni','Neatkarīgs foto avots']];
function section(index){
  const letter=index?'A':'B',name=index?'Aizputes iela':'Baznīcas iela';
  const list=records.filter(a=>a.name.startsWith(letter)).sort(sort);
  const items=list.map(a=>{
    const i=all.filter(b=>b.street===a.street).indexOf(a),key=letter+a.name.split(' ').pop();
    const id=a.id,high=dormers[id]?.length||0,low=porches[id]?1+(porches[id].extra?.length||0):0;
    const link=photos[id]?.source||refs[id],note=notes[key];
    if(!note||i<0)throw Error('Missing house '+key);
    rows.push([a.name,limits[key]||'Redzama ielas puse',note,roofs[id]?'Jā':'',high||'',low||'',link||'']);
    const src='Priekule.html#adrese='+encodeURIComponent(a.name);
    const img='<div class="frame"><img alt="'+a.name+' spēlē" src="'+files[index]+'" style="left:-'+(i%3)*100+'%;top:-'+(Math.floor(i/3)*21200/190)+'%"></div>';
    return '<article><a href="'+src+'">'+img+'</a><div class="info"><h3>'+a.name+'</h3><span class="'+(limits[key]?'limited':'seen')+'">'+(limits[key]||'Redzama ielas puse')+'</span><p>'+note+'</p><footer><a href="'+src+'">Braukt tuvumā →</a>'+(link?'<a class="source" href="'+link+'">Foto avots ↗</a>':'')+'</footer></div></article>';
  });
  return '<section id="'+letter+'"><h2>'+name+' <small>'+list.length+' adreses</small></h2><div class="grid">'+items.join('')+'</div></section>';
}
const html=`<!doctype html><html lang="lv"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>NFS Priekule · Mājas no ielas</title><style>
*{box-sizing:border-box}body{margin:0;color:#16332f;background:#f2f1e9;font:16px/1.5 system-ui,sans-serif}
main,nav{max-width:1170px;margin:auto;padding:0 24px}header{position:sticky;z-index:4;top:0;background:#13382f}
nav{display:flex;align-items:center;gap:22px;min-height:56px;font-size:14px}nav a{color:white}nav a:last-child{margin-left:auto;color:#f8d278}
a{color:#175b49;font-weight:650;text-decoration:none}a:hover{text-decoration:underline}h1,h2,h3{letter-spacing:-.03em;line-height:1.13}
h1{font:normal clamp(38px,6.6vw,78px)/1.02 Georgia,serif;margin:48px 0 16px}main>p{max-width:780px}h2{font-size:30px;margin:42px 0 18px}
small{font-size:15px;letter-spacing:0;font-weight:450;margin-left:10px}h3{font-size:21px;margin:0 0 7px}
section{scroll-margin:74px}.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,302px),1fr));gap:22px}
article{overflow:hidden;background:#fff;border-radius:8px;display:flex;flex-direction:column;border:1px solid #e0dfd6}
.frame{aspect-ratio:336/190;position:relative;overflow:hidden;background:#d9e3da}.frame img{position:absolute;width:300%;height:auto}
.info{padding:18px;display:flex;flex-direction:column;flex:1}.info p{font-size:15px;margin:9px 0 18px;color:#374744}
.info span{font-size:13px;font-weight:620}.limited{color:#9e4b19}.seen{color:#276455}
footer{display:flex;justify-content:space-between;margin-top:auto;border-top:1px solid #e6e8df;padding-top:12px;font-size:14px}.source{font-weight:500}
aside{padding:16px 21px;border-left:3px solid #b9742b;margin:24px 0 54px;background:#fff9eb}
@media(max-width:570px){main,nav{padding:0 13px}nav{gap:12px;font-size:12px}}
</style>
<header><nav><a href="#B">Baznīcas iela</a><a href="#A">Centrs – aplis</a><a href="Priekule.html">Spēlēt ↗</a></nav></header>
<main><h1>Priekule no ielas</h1>
<p>Šie ir spēles skati. Apbraucot abas ielas, salīdzināju modeļus ar Google Street View panorāmām. Ēku izmēri balstās uz VZD, LĢIA un OpenStreetMap datiem. Logu vietas, krāsojums un dažas jumtu daļas ir aptuvenas.</p>
<p>Dažām mājām priekšā ir koki vai citas ēkas. Uz attēla var redzēt tikai pagalma pusi vai pat blakus māju. Izvēloties attēlu, spēle novietos auto uz tuvākā pieejamā ceļa.</p>
${section(0)}<aside><strong>Baznīcas iela 3</strong> · ${notes.B3}<br><strong>Baznīcas iela 26A</strong> · ${notes.B26A}</aside>${section(1)}
<aside>Posms no Galvenās ielas krustojuma līdz aplim. Torni un Zviedru vārtus var apskatīt arī <a href="Skati.html">brauciena galerijā</a>. <a href="docs/parskati/Maju_parbaude.csv">Lejupielādēt adrešu pārskatu</a></aside></main></html>`;
fs.writeFileSync('Majas.html',html);
rows.push(['Baznīcas iela 3',limits.B3,notes.B3,'','','','']);
rows.push(['Baznīcas iela 26A','Būve nav droši identificēta',notes.B26A,'','','','']);
fs.writeFileSync('docs/parskati/Maju_parbaude.csv','\ufeff'+rows.map(row=>row.map(v=>'"'+String(v).replaceAll('"','""')+'"').join(';')).join('\r\n')+'\r\n');
console.log(records.length,'addresses',records.filter(v=>roofs[v.id]).length,'new roof fits',records.filter(v=>dormers[v.id]).length,'with dormers');
