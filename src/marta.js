// What Marta tells a new player after her tour: she calls or leaves a voice message, one thing at a time, while he
// drives about. Only the words and when each of them comes, without any drawing; marta-phone.js shows and
// marta-voices.js speaks them. Every text is recorded. A changed one needs a new recording, see marta-voices.js.

/** Seconds of free driving before the first one, between two, before one that fits the moment, and how long she rings or a message waits on the screen. */
export const WAIT={first:20,next:75,apt:15,ring:14,note:14};
/**
 * In the order they come. `call`: she rings, the others are voice messages. `go`: the shops the button leads to, the
 * nearest of them. `apt`: this moment asks for it, so it comes before the others. `only`: never without that moment.
 * `known`: he has found it out himself. All of them look at the same picture of the game:
 * {won: ordinary races, ready: a boss waits, beaten, cars, tuned, fuel and shape 0 to 1, heat of the police, winter}.
 */
export const messages=[
 {id:'nauda',call:true,title:'Kā pelnīt naudu',known:n=>n.won>2,
  text:'Čau, te Marta! Īsumā par naudu. Vislabāk maksā sacīkstes: atver karjeru vai uz ielas iebrauc gaismas aplī. Par pirmo uzvaru dod visvairāk, bet arī zaudētājs kaut ko nopelna. Vēl vari pildīt misijas un vākt Mežpils korķus, par katru simt piecdesmit eiro.'},
 {id:'uzlabot',title:'Kur uzlabot auto',go:['gatis','turbo'],known:n=>n.tuned,
  text:'Te Marta. Ja auto ir par lēnu, sāc pie Gata Čipotāja. Čips maksā četrsimt piecdesmit eiro, un jauda ir uzreiz. Turbīnu, sprauslas un piekari liek “Svilpe”. Riepas maina “Ašās riepas”, ar tām auto labāk turas līkumos.'},
 {id:'pirkt',title:'Kur pirkt auto',go:['placis1'],known:n=>n.cars>1,
  text:'Gribi citu auto? Priekulē ir trīs auto plači, bet sākumā tie ir ciet. Pirmais ir “Pie Kvantas”. Lētākais auto tur maksā deviņsimt eiro. Dažus auto nopirkt nevar, tos var tikai laimēt no bosiem.'},
 {id:'bosi',call:true,title:'Kā tikt pie bosiem',apt:n=>n.ready,known:n=>n.beaten>0,
  text:'Klau, par bosiem! Uzvari parastās sacīkstēs, un nākamais boss tevi pieņems. Katrs jāuzvar divreiz: vienreiz aplī, otrreiz dragā vai driftā. Ja neiet, uzlabo auto vai iestatījumos izvēlies vieglākus pretiniekus.'},
 {id:'degviela',title:'Kur uzpildīt degvielu',go:['degviela'],apt:n=>n.fuel<.25,
  text:'Paskaties uz degvielas rādītāju! Kad bāka ir tukša, auto tikai velkas. Uzpildi to “Kings”, pilsētas dienvidos, kamēr vēl ir ar ko aizbraukt.'},
 {id:'garazas',title:'Garāžas un auto pārdošana',go:['garazas'],
  text:'Par garāžām. Sākumā vietas ir četriem auto. Tur tu maini auto, un tur vari veco pārdot, ja vajag naudu. Kad vietas pietrūkst, par tūkstoš eiro izbūvē vēl vienu.'},
 {id:'remonts',title:'Remonts, rūsa un krāsa',go:['turbo','krasotava'],apt:n=>n.shape<.8,
  text:'Ja auto ir sadauzīts, to salabos “Svilpe” vai krāsotava “Pulveris”. Rūsu izgriež un jaunu krāsu uzliek tikai “Pulveris”. Un ziemā sāls ēd auto trīsreiz ātrāk.'},
 {id:'policija',title:'Kā tikt galā ar policiju',apt:n=>n.heat>0,
  text:'Par policiju. Brīvajā braukšanā ātrums viņus neinteresē, bet par nogāztiem kokiem gan izsauc. Arī nakts sacīkstēs viņi var parādīties. Ja noķers, būs sods. Tāpēc tiec tālu prom, un viņi tevi pazaudēs.'},
 {id:'ziema',title:'Braukšana ziemā',go:['riepas'],apt:n=>n.winter,only:true,
  text:'Ziema klāt! Sniegā bremzē agrāk un stūrē maigāk. “Ašās riepas” pārdod radžotās riepas, un ziemā tās uzliekas pašas. Par smukiem driftiem sniegā dod naudu, līdz simt piecdesmit eiro dienā.'}
];
const known=ids=>messages.map(m=>m.id).filter(id=>Array.isArray(ids)&&ids.includes(id));

/**
 * Which one comes when. `saved` is what `save(text)` got the last time. `sent` have come and `unheard` still wait to be
 * played. step(dt,{free, ...the picture}) returns the message that arrives now, or null: `free` is true
 * while he only drives about, and whatever is on the way waits until then.
 */
export function inbox(saved=null,save=()=>{}){
 let old=null;try{old=JSON.parse(saved)}catch{}
 let left=WAIT.first,since=1e9;
 const s={sent:known(old?.sent),unheard:known(old?.unheard),off:old?.off===true,ringing:null,
  /** Nothing has ever been kept here. */
  fresh:!old,
  store(){save(JSON.stringify({sent:s.sent,unheard:s.unheard,off:s.off}))},
  /** Whoever has played for long needs none of it told. All of it can still be played. */
  settle(){s.sent=messages.map(m=>m.id);s.store()},
  switch(){s.off=!s.off;s.store();return !s.off},
  step(dt,now){
   if(s.off||s.ringing||!now.free)return null;
   left-=dt;since+=dt;
   const due=messages.filter(m=>!s.sent.includes(m.id)&&!m.known?.(now)),apt=due.find(m=>m.apt?.(now));
   const m=left<=0?s.sent.length&&apt||due.find(m=>!m.only):since>=WAIT.apt&&s.sent.length?apt:null;
   if(!m)return null;
   s.ringing=m;return m;
  },
  /** Something else has begun before he could answer: she tries again later. */
  later(){s.ringing=null;left=Math.max(left,WAIT.apt);since=0},
  /** It has come, and whoever has not `heard` it finds it in the list. */
  arrive(heard){
   const {id}=s.ringing;s.ringing=null;left=WAIT.next;since=0;
   s.sent=known([...s.sent,id]);if(!heard)s.unheard=known([...s.unheard,id]);s.store();
  },
  /** Played to its end or hung up, also out of the list before it has come. */
  heard(id){s.unheard=s.unheard.filter(x=>x!==id);s.sent=known([...s.sent,id]);s.store()}
 };
 return s;
}

/** Two lines at a time. Prefer punctuation near the end of a line, and leave
 * even a short final page on screen long enough to read. */
export function subtitles(text,fits){
 const words=text.split(' '),lines=[],pages=[];
 for(let i=0;i<words.length;){
  let j=i+1,stop=i;
  while(j<words.length&&fits(words.slice(i,j+1).join(' '))){
   if(/[.!?,:]$/.test(words[j]))stop=j+1;
   j++;
  }
  if(j<words.length&&stop-i>=(j-i)/2)j=stop;
  lines.push(words.slice(i,j).join(' '));i=j;
 }
 let total=0;
 for(let i=0;i<lines.length;i+=2){
  const words=lines.slice(i,i+2).join('\n');
  total+=Math.max(24,words.length);
  pages.push({words,end:total});
 }
 return part=>(pages.find(p=>part*total<p.end)||pages.at(-1)).words;
}
