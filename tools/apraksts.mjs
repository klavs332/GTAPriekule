// "Kas jauns" ieraksts no savienoto PR aprakstiem, bez mākslīgā intelekta. Pārbauda tools/apraksts_test.mjs.
// PR aprakstā raksta:
//   ## Kas jauns
//   ### Sadaļas virsraksts
//   - rinda, ko redz spēlētājs
//   | kas | bija | ir |
//   |---|---|---|
//   | 0-100 km/h | 9,4 s | 8,1 s |
//   Padoms: kā to izmēģināt
// Ja spēlētājam nekas nemainās, sadaļā ir viens vārds "nav". Ja sadaļas nav vispār, rindas ņem no apraksta sākuma.

const TITLE=70,LINE=180,LINES=4,PLAIN='Sīki uzlabojumi un labojumi';
// No šādas rindas apraksts vairs nav par to, ko redz spēlētājs.
const TECH=/^(?:nav |ne|kā )?(?:pārbaudīt|pārbaudes?(?!\p{L})|test(?:i|s|u|ēts)(?!\p{L})|tehnisk|mērījum|izmērīt|mērīt|drošība(?!\p{L}))/iu;
const CREDIT=/^[^\p{L}]*(?:generated (?:with|by)|co-authored-by)(?!\p{L})/iu;
// Rindā ir tikai saite, piemēram, uz sesiju, kas taisīja PR. Spēlētājam tā neko nesaka.
const LINK=/^<?https?:\/\/\S+$/i;
const TIP=/^(?:padoms|pamēģini)\s*:\s*/i,NONE=/^(?:nav|nav nekā|nekas)$/i;

export const nextVersion=version=>String(version).trim().replace(/\d+$/,n=>+n+1);

// Pirmo reizi pārnumurē arī vēsturi. Kad tajā jau ir 0.x, nākamās sērijas neaiztiek.
export function renumber(history){
  if(/^\s*\{version:'0\./m.test(history))return history;
  return history.replace(/^(\s*\{version:')1\.(\d+)'/gm,(_,start,n)=>start+"0."+n+"'");
}

/** Markdown par tīru tekstu. Spēle to liek ar textContent, tāpēc HTML zīmes nav bīstamas, bet birkas spēlētājam nav jāredz. */
function clean(text){
  const code=[];
  return text.replace(/[\uE000\uE001]/g,'')
    .replace(/(`+)(.+?)\1/g,(_,q,c)=>'\uE000'+(code.push(c.trim())-1)+'\uE001')
    .replace(/!\[[^\]]*\]\((?:[^()]|\([^()]*\))*\)/g,'').replace(/\[([^\]]*)\]\((?:[^()]|\([^()]*\))*\)/g,'$1')
    .replace(/<br\s*\/?>/gi,' ').replace(/<\/?[a-z][^<>]*>/gi,'')
    .replace(/(\*\*|__|~~)(?=\S)(.*?\S)\1/g,'$2')
    .replace(/(?<![\p{L}\d_*\\])([*_])(?=\S)([^*_]*?[^\s*_\\])\1(?![\p{L}\d_*])/gu,'$2')
    .replace(/\\([\\`*_{}[\]()#+.!|<>~-])/g,'$1')
    .replace(/&(nbsp|lt|gt|quot|amp);/g,(_,e)=>({nbsp:' ',lt:'<',gt:'>',quot:'"',amp:'&'})[e])
    .replace(/\uE000(\d+)\uE001/g,(_,i)=>code[i])
    .replace(/<!--/g,' ').replace(/(?<!\d)"(\S[^"]*)"/g,'“$1”')
    .replace(/[\s\x00-\x1f\x7f]+/g,' ').trim();
}
const line=text=>clean(text).replace(/(^|[^.])\.$/,'$1').trim();
const heading=text=>line(text).replace(/\s*:$/,'');

/** Apraksts pa gabaliem: h virsraksts, li punkts, p rindkopa, tr tabulas rinda, hr svītra. Pārnesta rinda pieder iepriekšējai. */
function parts(body){
  const out=[];let open=null,m;
  // Koda bloks var būt formāta piemērs, tas nav jālasa.
  const text=String(body??'').replace(/\r\n?/g,'\n').replace(/[\u2028\u2029]/g,' ').replace(/^ {0,3}(`{3,}|~{3,}).*\n(?:[^]*?\n)?? {0,3}\1[`~]*[ \t]*$/gm,'').replace(/<!--[^]*?-->/g,'');
  for(const raw of text.split('\n')){
    const row=raw.replace(/^\s*>\s?/,'');
    if(!row.trim()){open=null;continue}
    if(m=/^ {0,3}(#{1,6})\s+(.*?)[\s#]*$/.exec(row)){out.push({is:'h',level:m[1].length,text:heading(m[2])});open=null}
    else if(/^\s*([-*_])(?:\s*\1){2,}\s*$/.test(row)){out.push({is:'hr'});open=null}
    else if(/^\s*\|/.test(row)){out.push({is:'tr',text:row.trim()});open=null}
    else{
      m=/^(\s*)(?:[-*+•]|\d+[.)](?=\s+\p{Lu}))\s+(?:\[[ xX]\]\s+)?(.*)$/u.exec(row);
      const words=m?m[2]:row.trim(),plain=clean(words);
      if(CREDIT.test(plain)||LINK.test(words.trim())){open=null;continue}
      if(!m&&open&&!TECH.test(plain)&&!TIP.test(plain))open.text+=' '+words;
      else out.push(open=m?{is:'li',deep:m[1].replace(/\t/g,'    ').length>1,text:words}:{is:'p',text:words});
    }
  }
  return out;
}
const cells=row=>row.replace(/^\||(?<!\\)\|$/g,'').split(/(?<!\\)\|/).map(clean);
const ruler=part=>part?.is==='tr'&&cells(part.text).every(c=>/^:?-+:?$/.test(c));

/** Saīsina teikuma beigās. Ja jau pirmais teikums ir par garu, tad pie komata ārpus iekavām. */
function shorten(text,max){
  if(text.length<=max)return text;
  const last=re=>[...text.matchAll(re)].map(m=>m.index).filter(i=>i>0&&i<=max).pop();
  const end=last(/(?<=[.!?…][”)]?)\s+(?=[\p{Lu}“(])/gu);
  // "Bija: ..." beigās bez sava "Ir: ..." izklausītos pēc jaunuma.
  if(end)return line(text.slice(0,end).replace(/(?<=[.!?…])\s+Bija: (?:(?![.!?…]\s).)*$/u,''));
  const level=s=>s.split('(').length===s.split(')').length;
  const comma=[...text.matchAll(/[;,]\s/g)].map(m=>m.index).filter(i=>i>max/3&&i<=max&&level(text.slice(0,i))).pop();
  if(comma)return text.slice(0,comma);
  return text.slice(0,last(/\s/g)??max).replace(/[\s,;:(–-]+$/,'')+'…';
}

/** Viens PR: {title,changes,numbers,tip}. Tukšs `changes` nozīmē, ka spēlētājam nav ko stāstīt. */
export function news({title,body}){
  title=line(String(title??'').replace(/\s*\(#\d+\)\s*$/,''))||'Uzlabojumi';
  const all=parts(body),numbers=[],tips=[];let changes=[],none=false;
  const at=all.findIndex(p=>p.is==='h'&&/^kas jauns[^\p{L}]*$/iu.test(p.text));
  if(at>=0){
    let group=[title];changes.push(group);
    for(let i=at+1;i<all.length;i++){
      const p=all[i];
      if(p.is==='hr'||p.is==='h'&&p.level<=all[at].level)break;
      if(p.is==='h'){changes.push(group=[p.text||title]);continue}
      if(p.is==='tr'){
        const row=cells(p.text);
        if(row.length===3&&row[0]&&!ruler(p)&&!ruler(all[i+1]))numbers.push(row.map(c=>c||'–'));
        continue;
      }
      const text=line(p.text);
      // Aizmirsts virsraksts: "Pārbaudīts: ..." spēlētājam nav domāts.
      if(p.is==='p'&&TECH.test(text))break;
      if(NONE.test(text))none=true;
      else if(TIP.test(text)){const tip=text.replace(TIP,'');if(tip)tips.push(/[.!?…]$/.test(tip)?tip:tip+'.')}
      else if(text)group.push(text);
    }
    changes=changes.filter(g=>g.length>1);
    if(!changes.length&&(numbers.length||tips.length))changes=[[title,title]];
  }
  if(!changes.length&&!none){
    const group=[title];
    for(const p of all){
      if(p.is==='tr'||p.is==='hr')continue;
      const text=line(p.text);
      if(TECH.test(text)||group.length>LINES)break;
      if(p.is==='li'&&!p.deep&&text)group.push(shorten(text,LINE));
    }
    changes=[group.length>1?group:[title,title]];
  }
  return {title,changes,numbers,tip:tips.join(' ')};
}

/** Virsraksts no vairākiem PR: pilni nosaukumi, ja satilpst, citādi to sākumi un "un vēl 2 jaunumi". */
function headline(list){
  const and=t=>t.length<2?t.join(''):t.slice(0,-1).join(', ')+(t.some(x=>/,| un /.test(x))?', un ':' un ')+t.at(-1);
  // "Jauns auto: Audi S4" svarīgākais ir aiz kola, "BMW 540i: jauns auto ar V8" pirms tā.
  const head=t=>{const [a,...rest]=t.split(': ');return rest.length&&/^(?:jaun|labo|uzlabo)\S*(?: \S+)?$/i.test(a)?rest.join(': '):a};
  // Teikuma vidū mazais burts, ja šo vārdu ar mazo lieto arī pats apraksts. Tā vārdi un markas paliek ar lielo.
  const inside=(t,i)=>{
    const word=/^\p{L}+/u.exec(t)?.[0]??'',low=word.toLowerCase();
    return i&&/^\p{Lu}\p{Ll}/u.test(word)&&list.some(n=>n.words.has(low))?low+t.slice(word.length):t;
  };
  const full=list.map(n=>n.title);
  if(full.length===1)return full[0].length<=TITLE+5?full[0]:shorten(head(full[0]),TITLE);
  if(and(full.map(inside)).length<=TITLE)return and(full.map(inside));
  const heads=full.map(head);
  if(and(heads.map(inside)).length<=TITLE)return and(heads.map(inside));
  const more=n=>' un vēl '+n+(n%10===1&&n%100!==11?' jaunums':' jaunumi'),take=[];
  for(const h of heads)if([...take,h].map(inside).join(', ').length+more(heads.length).length<=TITLE)take.push(h);
  if(!take.length)take.push(shorten(heads[0],TITLE-more(heads.length).length));
  return take.map(inside).join(', ')+more(heads.length-take.length);
}

const quote=text=>"'"+text.replace(/[\\']/g,'\\$&').replace(/[\x00-\x1f\x7f\u2028\u2029]/g,c=>'\\u'+c.charCodeAt(0).toString(16).padStart(4,'0'))+"'";
const array=list=>'['+list.map(quote).join(',')+']';

/** Gatavs ieraksta teksts, ko ielikt src/updates.js uzreiz aiz `export const updates=[` rindas. */
export function entry(prs,{version,date}){
  const list=prs.map(pr=>({...news(pr),words:new Set(String(pr.body??'').replace(/https?:\S+|`[^`]*`/g,' ').match(/\p{L}+/gu))})).filter(n=>n.changes.length);
  // Divi PR par vienu un to pašu nonāk vienā sadaļā.
  const groups=new Map();
  for(const [name,...lines] of list.flatMap(n=>n.changes))groups.set(name,[...new Set([...groups.get(name)??[],...lines])]);
  if(!list.length)groups.set('Spēle',[PLAIN]);
  const day=Object.fromEntries(new Intl.DateTimeFormat('en-GB',{timeZone:'Europe/Riga',day:'2-digit',month:'2-digit',year:'numeric'}).formatToParts(date).map(p=>[p.type,p.value]));
  const numbers=list.flatMap(n=>n.numbers),tip=list.map(n=>n.tip).filter(Boolean).join(' ');
  return ' {version:'+quote(version)+',date:'+quote(`${day.day}.${day.month}.${day.year}.`)+',title:'+quote(list.length?headline(list):PLAIN)+',changes:[\n'
    +[...groups].map(([name,lines])=>'  ['+[name,...lines].map(quote).join(',\n   ')+']').join(',\n')+'\n ]'
    +(numbers.length?',numbers:['+numbers.map(array).join(',')+']':'')
    +(tip?(numbers.length?',\n ':',')+'tip:'+quote(tip):'')+'},\n';
}
