// Flat-face designs. Short alphabetic IDs also travel through cleanLook in multiplayer.
const silver='#ccd2db',graphite='#555c66',black='#25262a',gold='#d4a449';
const design=(id,name,color,count,root,tip,extra={})=>({id,name,color,count,root,tip,lip:.084,depth:.087,...extra});
const polished={lip:.166,depth:.17,polished:true,bolts:20};
export const selected=[
 design('lmgold','LM 01',gold,10,.093,.027,{...polished,branch:.32,spread:.134}),
 design('ccv','CCV',black,18,.076,.08,{...polished,bolts:0,band:[.47,.56],cover:.34,twist:.105}),
 design('cir','CI-R',graphite,5,.155,.066,{branch:.39,spread:.283,edge:true}),
 design('chr','CH-R','#81858e',7,.153,.063,{branch:.42,spread:.245,lip:.067}),
 design('tsten','TS10','#f6f7fc',10,.082,.056,{lip:.065}),
 design('vsxx','VS-XX',gold,8,.138,.036,{...polished,branch:.308,spread:.166,bolts:32,lip:.125}),
 design('lmdark','LM 19',black,10,.116,.044,{...polished,branch:.345,spread:.137,depth:.212,lip:.19}),
 design('ntm','NT03+M',silver,12,.065,.044,{band:[.447,.485],polished:true,depth:.12}),
 design('ozr','OZR','#656873',12,.102,.069,{band:[.748,.78],cover:.282,lip:.073,slots:true}),
 design('lct','LC104T',silver,5,.16,.086,{branch:.32,spread:.096,tilt:.267,edge:true,lip:.103}),
 design('csl','CS/CSL','#354461',5,.163,.07,{branch:.378,spread:.268,edge:true,diamond:true,lip:.062})
];
// The eighteen designs in the reference sheet, left to right and top to bottom.
export const collection=[
 design('plate','30.1',silver,5,.28,.29,{cover:.622,band:[.78,.89]}),
 design('penta','30.2',silver,5,.208,.186,{...polished,bolts:0}),
 design('shield','30.3',silver,3,.28,.38,{cover:.648,band:[.845,.903]}),
 design('orbit','30.4',silver,14,.06,.058,{cover:.733,band:[.829,.916]}),
 design('rays','30.5',silver,10,.097,.03,{branch:.34,spread:.185,lip:.06}),
 design('pentay','30.6',silver,5,.134,.045,{branch:.52,spread:.319,edge:true}),
 design('web','30.7',silver,7,.13,.048,{branch:.46,spread:.229,band:[.586,.61]}),
 design('cross','30.8',graphite,5,.092,.047,{split:.179,edge:true,lip:.06}),
 design('sun','30.9',silver,24,.042,.044,{cover:.27,lip:.077}),
 design('trident','30.10',graphite,5,.122,.054,{branch:.405,spread:.25,diamond:true,edge:true}),
 design('ice','30.11',silver,10,.081,.036,{...polished,branch:.315,spread:.226,lip:.123}),
 design('spider','30.12',graphite,6,.142,.077,{branch:.477,spread:.22,band:[.68,.707],edge:true}),
 design('starfive','30.13',silver,5,.193,.112,{...polished,bolts:24,lip:.185}),
 design('monoblock','30.14',silver,5,.234,.298,{cover:.27,polished:true,lip:.153}),
 design('lace','30.15',gold,16,.037,.026,{...polished,split:.237,bolts:32}),
 design('sixbar','30.16',silver,6,.14,.118,{...polished,bolts:0,lip:.142}),
 design('sixcast','30.17',graphite,6,.202,.167,{...polished,bolts:0,lip:.18}),
 design('rallysix','30.18',silver,6,.179,.157,{...polished,bolts:24,band:[.7,.747]})
];
