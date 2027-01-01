import { begin, finish, bg, p, l, e, r, at, rot, g, op, linear as L, rad, glow, ink as b, rand, times, shape, dash, specks, clip, mark } from './paint.mjs'
import { pipHead, hand, boot } from './rig.mjs'
import { rain, bank, breaker, ripple, spray, deep } from './sea.mjs'

export const night='#09152e', iron='#142945', teal='#397389', mint='#8ccabe',
  I='#221933', honey='#ffab12', gold='#ffd555', sun='#fff7ac', yolk='#ffdd32', brass='#bf5c20', copper='#aa4824'

// Preserve the rig's trim coordinates, including in the slanted page-six panels.
export function panel(w,h,seed,meta,draw,bleed=0,grain=.17){
 begin(w,h,seed)
 const x=Math.round(.06*w),y=Math.round(.06*h),X=bleed||x,Y=bleed||y
 let svg=finish(draw(),grain,meta)
 const W=w+2*X,H=h+2*Y
 if(bleed){
   for(let m of Object.values(meta.marks)){
     m.mouth=m.mouth.map((v,j)=>+((v*(j?meta.height:meta.width)+(j?Y-y:X-x))/(j?H:W)).toFixed(5))
     m.head=+(m.head*meta.width/W).toFixed(5)
   }
   svg=svg.replace(r(-x,-y,meta.width,meta.height,'white'),r(-X,-Y,W,H,'white'))
 }
 meta.width=Math.round(W*1.7)
 meta.height=Math.round(H*meta.width/W)
 // Keep single rain strokes out of offscreen group buffers in resvg.
 return svg.replace(/<g  opacity=("[^"]+")>(<path [^>]+\/>)<\/g>/g, '<g fill-opacity=$1 stroke-opacity=$1>$2</g>')
   .replace('baseFrequency=".45"', 'baseFrequency=".73"')
   .replace(/width="[^"]+" height="[^"]+" viewBox="[^"]+"/,'width="'+W+'" height="'+H+'" viewBox="'+[-X,-Y,W,H].join(' ')+'"')
}

export function bolt(x,y,s=1,c=gold){
 return g(at(x,y,s),e(0,1,4.8,5,night)+e(.4,-.5,3.8,3.7,'#89513a')+e(-.2,-1,3.5,2.6,c)+e(-1,-2,1.5,.9,sun,-16))
}

// A filament lamp. The contact is at (0,0) and the crown is 244 units above it.
export function lampBase(){
 let bronze=L(-67,-23,70,-13,'#733436','#d36a2c','#ffc665','#ac4722','#4f2533','#2c2037')
 return p('M-78-3C-70-18-38-16-41-48L43-49Q36-19 74-10L78 4Q2 20-78 4Z',bronze,night,3.4)+
   p('M-50-48L50-49L51-22Q5-13-49-21Z',L(-53,-22,48,-22,'#316076','#1b354f',night),night,3)+
   p('M-56-54Q-8-63 55-55L54-44Q2-35-55-43Z',bronze,night,2.8)+
   b('#ffb75a',[-54,-52,1],[-34,-49,3],[1,-47,2],[45,-51,0])+
   b('#ffbc59',[-74,-5,1],[-41,-.5,3],[12,1,0])+bolt(-33,-31,.84)+bolt(21,-30,.8)
}
export function shard(x,y,s,a,light=mint,h=s){
 return g(at(x,y,s,a,h),p('M-9-13L11-6L4 17L1 3Z','#346481',night,1.3)+p('M-9-13L11-6L4 17L5-4Z',light)+l('M-8-13L10-6','#ecffdd',1.5))
}
export function bulb(burst=false){
 const d='M-38-68C-36-105-91-116-90-166C-90-212-51-244 1-244C49-244 89-213 90-169C92-116 41-110 38-68Q4-61-38-68Z'
 let broken='M-38-68C-36-105-91-116-90-166Q-90-192-74-211L-76-175L-56-188L-62-151L-75-133L-43-141L-48-110L-23-118L-8-85L4-96L17-88L22-110L33-102L50-123L53-101Q40-86 38-68Q4-61-38-68Z'
 const glass=burst?d:broken, gleam=burst?'#fffce2':'#b2f9d9'
 let s=shape(glass,burst?rad(8,-164,110,'#ffffc8','#ffda4e','#ec7021','#7c2e2e'):
   L(-82,-137,46,-151,['#fdb958',.77],['#74afb7',.53],['#0c3762',.7],['#3598ab',.76]),
   op(.23,p('M-9-252L-104-107L-78-86L31-245ZM55-242L-43-78L-30-66L64-235Z',gleam)),night,3)
 let wire=burst?'#9a3920':night
 s+=p('M-22-65Q-13-73-13-115Q-29-129-4-129Q22-130 13-118Q11-80 23-65Z',burst?'#fea02b':'#275574',wire,2.8)+
  l('M-7-74L-7-117L-41-155L-36-169M7-75L7-119L39-152L36-169',wire,3.3)+
  b(burst?sun:mint,[-18,-72,0],[-11,-86,2],[-11,-107,0])+
  b(burst?sun:mint,[-15,-124,1],[-6,-127,1.8],[13,-125,0])+
  l('M-36-169l3-5 2 8 4-8 2 7 4-7 3 7 3-6 3 7 5 3M36-169l-3-4-2 7-4-8-3 7-3-7-4 7-3-5-4 7-3-11',burst?'#fffdd3':I,2.7)
 if(burst)s+=b('#fffde1',[-83,-187,0],[-63,-218,6],[-19,-237,4],[22,-239,0])+
   b('#fff496',[77,-199,0],[85,-170,5],[79,-141,2],[57,-111,0])+
   b('#fffbc4',[-58,-206,0],[-65,-191,8],[-69,-172,0])+e(-52,-214,4,7,'#fff6a1',39)
 else s+=l('M-74-210L-76-175L-56-188L-62-151L-75-133L-43-141L-48-110L-23-118L-8-85L4-96L17-88L22-110L33-102L50-123L53-101',gleam,2.3)+
   b('#fff1a1',[-74,-210,1],[-87,-173,5],[-83,-143,3],[-64,-117,0])+
   b('#ffd476',[-79,-161,0],[-75,-147,4],[-69,-143,0])
 s+=b(burst?'#ffe07b':'#ffd980',[-80,-144,0],[-69,-121,4],[-47,-93,1],[-44,-84,0])+
   p('M-42-72Q-5-77 41-71L38-49Q3-41-39-48Z',L(-37,-63,40,-63,'#764341','#ffaf44','#99452a','#37203b'),night,3)+
   times(3,i=>g(at(0,-69+i*7),l('M-41 0Q-1 6 40-4',night,3)+b('#ffc766',[-36,-1,0],[-19,0,3],[12,-1,0])))+
   lampBase()
 return s
}

// The lantern room. The curved double rail is outside the glass.
export function gallery(x,y,s=1){
 let a=l('M-760 78Q0-78 760 78M-760 109Q0-47 760 109',night,5.3)
 for(let i=-12;i<=12;i++){
   const x=i*64, y=x*x*.000135, big=i%3===0
   a+=g(at(x,y),l('M0-1L-1 109',night,big?7:4.3)+e(0,0,big?6:4,big?6:4,night)+
     b('#3e7284',[-1,-3,0],[0,-4,big?2:1.2],[3,-3,0]))
 }
 return g(at(x,y,s),a+b('#467c8b',[-630,50,0],[-344,13,2],[-124,-1,1.7],[232,4,0]))
}
export function mullion(x,y,s=1,a=0,side=1){
 return g(at(x,y,s*side,a,s),p('M-10-720H8L12 32H-13Z',night)+
  p('M-5-675L2-671L4-25L-5-22Z',iron)+
  b(teal,[7,-486,0],[9,-223,2],[10,-46,1.8],[10,5,0])+
  p('M-23 15L-20-21Q-9-24-10-42H12Q10-27 21-21L23 21Z',iron,night,3)+
  l('M-11-40H11M-21-19L21-19',night,5)+bolt(0,-7,.86,mint))
}
export function wetGlass(w,h,drops=40){
 let s=times(drops,()=>{
  let x=rand(-45,w+50),y=rand(-40,h),m=rand(.28,.94)
  return g(at(x,y,m,rand(8,32)),e(0,0,2.3,4.6,'#236083')+e(-.6,1,1.3,2.4,'#87cfc6')+
   (m>.83?b('#6aa8b4',[0,1,2],[0,-9,1.2],[-2,-14,1.4],[0,-35,0]):''))
 })
 return op(.79,s)
}
export function panes(x,y,s=1,posts=[-516,-286,0,288,516],railY=-89){
 const sill='M-750 56Q-6-58 750 56L750 97Q0-19-750 97Z'
 let glass=posts.map(u=>mullion(u,u*u*.0001,1,-u*.009,u>=0?-1:1)).join('')
 return g(at(x,y,s),gallery(0,railY)+glass+
  p(sill,iron,night,4)+b(teal,[-665,41,0],[-282,6,4],[128,0,2],[565,29,0])+
  l('M-750 68Q0-41 750 68',night,4)+
  p('M-750 91Q0-29 750 91V444H-750Z',L(0,29,0,191,'#244566','#102241',night),night,4)+
  times(11,i=>{let x=i*125-625;return l('M'+[x,32+x*x*.000107]+'l'+[x*.87,184],night,2)})+
  op(.35,times(52,()=>{let x=rand(-555,555),y=rand(53,144)+x*x*.00009
    return b(teal,[x,y,0],[x+10,y-1,rand(1,2.6)],[x+rand(12,56),y-1,0])})))
}
export function weather(w,h,storm=1){
 let y=h*.58
 let s=bg(L(0,-60,0,h*.91,'#071330','#122e56','#1e5179','#458c9b'))+
  op(.64,bank(-211,y-102,1.06,'#14335a')+bank(w*.44,y-134,1.25,'#18375f')+bank(-111,y-41,1.49,'#296589')+bank(w*.59,y-31,1.2,'#306f8b'))+
  p('M-100 '+y+'q314 3 636-2l550-3v300H-100Z',L(0,y,0,y+120,'#275a7f','#173459',night))
 s+=times(82,i=>ripple(rand(-126,w+20),rand(y+3,y+105),rand(10,102),i%4?'#16375f':'#6ba5ac',rand(.09,.28)))+
  op(.68,breaker(91,y+37,.57,'#32778d','#13345c','#74b9b4',.39)+breaker(w*.55,y+21,.51,'#307391','#174568','#6fb8b2',.31)+breaker(w*.91,y+44,.74,'#317993','#13385e','#77c3b9',.44))
 if(storm)s+=rain(w,h,Math.round(.0007*w*h*storm),-.61)+wetGlass(w,h,Math.round(.00019*w*h*storm))
 return s
}
export function plinth(x,y,s=1,lit=false){
 let bronze=L(-143,0,147,0,'#98402b','#f4a141','#974528','#5c3134','#b96138')
 let top=lit?L(-160,0,146,3,'#e28343','#fffab0','#ffe269','#ce6230'):L(-160,0,146,3,'#f9b450','#96563a','#423348','#234261')
 let side=L(-125,66,108,66,'#a65338','#45687a','#214363','#10223f','#0a1733')
 let d='M-122 9L123 7Q110 48 136 70L138 81Q12 116-139 82L-136 70Q-112 56-122 9Z'
 return g(at(x,y,s),e(7,81,169,28,night)+
   shape(d,side,p('M-137 12Q2 50 148 13L136 42Q-13 76-145 39Z',night)+
    times(10,i=>{let x=-115+i*25;return g(at(x,62-.00058*x*x),l('M0-13V13',night,9)+b('#418194',[5,-11,0],[5,9,1.7],[0,14,1]))})+
    l('M-142 71Q0 100 152 66',night,5)+b('#ffbd63',[-143,72,1],[-109,78,2.6],[-18,86,0]),night,3.7)+
   p('M-152 0C-154-26 153-32 153-2L152 18C145 40-148 45-151 18Z',bronze,night,3.4)+
   l('M-149 15Q-9 48 151 14','#552336',2.5)+
   e(0,-1,152,21,top,0,'stroke="'+night+'" stroke-width="3"')+
   b(sun,[-151,0,1],[-108,12,4],[-36,18,3],[113,12,0])+
   times(6,i=>{let x=-136+i*54;return bolt(x,27-x*x*.00059,.73)})+
   e(0,0,94,11,lit?'#d08941':'#31273a'))
}

// Lantern suspended by its bail. The origin is at the hand.
export function lantern(x,y,s=1,a=0,halo=true){
 let flame=p('M-14 109Q-28 91-6 68Q-7 83 1 84Q13 73 9 54Q33 84 15 108Z','#fffeda')+
   glow(1,95,40,'#fff779',.65)+e(-2,94,9,15,'#ffffea',8)
 return g(at(x,y,s,a),(halo?glow(0,84,161,'#ffbb28',.46)+glow(0,86,107,'#ffd749',.53):'')+
   l('M-32 59C-55-14 58-23 32 59',I,5)+l('M-30 34Q-31 6 0 5','#ffb13e',1.8)+
   shape('M-29 52H29Q37 92 29 119L-30 117Q-38 86-29 52Z',rad(0,90,44,'#ffffbd','#ffe23a','#ff9823'),flame,I,4)+
   p('M-39 54L-35 46Q-18 44-17 29L15 28Q17 41 34 45L39 55Z',L(-32,34,35,58,'#bd5028','#652737','#261831'),I,4)+
   l('M-18 29H15M-39 56H38',I,6)+l('M-32 58L29 58',sun,2.4)+l('M-15 35H7',honey,2.6)+
   p('M-35 116Q0 109 34 116L39 133Q3 142-39 134Z',L(-29,127,23,127,'#de5629','#832934','#351d30'),I,4)+
   l('M-32 60L-25 114M32 58L24 115M-38 116H34',I,5)+b(gold,[-36,120,1],[-9,119,3],[29,120,0])+
   b('#ffffca',[-21,67,0],[-23,81,4],[-21,105,0])+glow(0,86,57,'#fff4a3',.26))
}
const coatPaint=()=>L(-89,168,73,115,'#da601a','#ffa20c','#ffdc28','#ffef71')
export function coatFront(){
 let d='M-46 65Q-77 90-68 135L-94 207Q-25 243 87 210Q76 162 71 105Q62 78 24 65Z'
 return shape(d,coatPaint(),p('M-75 70L-32 93Q-38 112 3 138L-11 133Q-32 186-35 232L-101 225Z','#ec7817')+
   l('M16 83Q35 162 31 230',brass,2.5)+
   times(4,i=>g(at(33+2*i,109+i*29),e(0,2,5,5,brass)+e(0,0,4.2,4.2,I)+e(1,-1,1.5,1.6,sun)))+
   dash('M-91 201Q-25 235 88 204',brass,1.3,'5 5')+
   b(sun,[59,87,0],[72,124,4],[78,171,4],[86,210,2]),I,4)
}
export function hoodFold(){
 return p('M-31 49Q-93 50-98 73Q-106 93-66 108Q-37 109-13 88Z',honey,I,3.5)+
 b(brass,[-96,75,0],[-84,84,3],[-53,88,0])+
 p('M-51 58L31 69L62 55L55 91L27 89L2 104Q-25 96-51 58Z',yolk,I,3.3)+
 l('M23 88Q12 90 15 118',sun,3.2)+e(15,118,3.4,5,I)
}
export function exploring(x,y,s,climb=false,above=false){
 const legs=climb?
    p('M-78 176L-98 262L-56 273L4 208L37 200L46 224L88 215Q104 153 60 151Z',iron,I,4)+
    boot(-73,254,25)+boot(61,203,-2,.95):
    p('M-59 192L-63 249L-26 250L-3 204L20 245L53 239L58 194Z',night,I,4)+
    boot(38,234,-3)+boot(-46,239,4,1,true)
 const arm=p('M22 89Q80 90 95 40L137-25L165-1Q128 101 90 125L38 129Z',coatPaint(),I,4)+
   p('M126-15L141-34L174-13L163 6Z',yolk,I,3.2)+e(142,-18,4,4,I)
 let near=hand(-74,193,21,1,true,false)+
   shape('M-28 92C-64 59-89 95-86 125L-105 169L-54 183Q-11 119-28 92Z',coatPaint(),
   b(brass,[-84,129,1],[-79,114,3],[-71,108,0])+b(sun,[-33,89,0],[-26,119,4],[-34,142,0]),I,4)+
   p('M-102 155L-54 172L-60 192L-110 172Z',honey,I,3.4)+e(-91,168,4,4,I)
 let held=g(rot(climb?4:0,52,91),arm+lantern(185,-26,1.06,climb?3:4,!above)+hand(180,-28,11,1.04,true))
 if(above)return g(at(x,y,s),clip('M125-80H350V207H125Z',held))
 return g(at(x,y,s),legs+held+coatFront()+hoodFold()+g(rot(climb?36:0,-55,102),near))+
   pipHead({name:'pip',x,y,s,tilt:climb?-10:-13,gaze:[1.8,-1.3],brows:'curious',mouth:climb?'calm':'oh'})
}

// A palm turned away, fingertips spread on the pane.
export function flatHand(x,y,s,a=0,flip=false){
 let d='M-13 15Q-15 5-22-3L-30-16C-34-24-27-26-23-21L-14-11L-22-33C-24-40-16-42-13-36L-7-18L-9-44C-10-52 0-51 0-45L4-20L8-37C10-44 20-42 18-34L15-9Q15-4 19-9L25-15C31-20 36-14 31-7L21 9Q17 15 12 18L9 27L-10 27Z'
 return g(at(x,y,flip?-s:s,a,s),shape(d,L(16,10,-18,-36,'#9e3930','#df663b','#f59750'),
  b('#ffe89a',[-12,13,0],[-20,-3,3],[-30,-19,2],[-27,-23,0])+
  b('#ffce79',[-19,-37,0],[-19,-31,2],[-14,-16,0])+
  b('#ffcd82',[-6,-47,1],[-5,-40,2],[-4,-22,0])+
  b('#9c3730',[12,3,0],[14,-3,1.7],[16,-7,0]),I,2.85))
}
export function rearPip(x,y,s){
 mark('pip',x,y,94*s)
 let body=shape('M-84 165Q-95 77-46 61L57 65Q103 82 110 179L128 247H-104Z',L(-84,112,87,87,'#ffe731','#ffb50b','#d85520'),
  b(brass,[64,88,0],[81,124,5],[87,164,2])+p('M-78 76L42 75L81 137L67 121L70 173Q45 120-23 143Z','#d4691d'),I,4)+
  shape('M-89 51Q-120 93-79 115Q-33 110 7 126Q43 125 77 88Q92 67 68 52Z',L(-91,75,74,96,'#fff456','#ffbb0d','#f26f14'),
   dash('M-97 88Q-85 105-71 106Q-31 103 6 117Q44 112 69 89',brass,1.7,'4 4'),I,3.6)
 let arm=flatHand(-147,-17,.94,-19)+
  shape('M-44 105C-50 78-85 76-100 80L-117 20L-167 33Q-167 82-149 116Q-137 144-73 140',coatPaint(),
   p('M-168 30Q-148 107-126 108L-112 97Q-121 122-72 121L-75 152L-171 138Z','#ea7516')+
   b(brass,[-126,97,0],[-105,81,3],[-83,80,0])+b(sun,[-119,25,1],[-111,52,5],[-102,76,0]),I,4)+
  p('M-167 41L-172 20L-116 2L-109 26Z',yolk,I,3)+e(-151,24,4,4,I)+
  b(sun,[-169,20,0],[-141,11,4],[-118,5,0])
 let head=shape('M-90-57Q-120-22-106 17Q-119 31-108 31Q-99 65-52 70L-12-11Z',L(-102,20,-34,31,'#f79148','#ad4230'),
   glow(-94,43,37,'#fe5036',.8)+e(-100,39,1.4,1.4,I)+e(-96,36,1.1,1.2,I)+e(-96,42,1,1,I),I,3.2)+
   shape('M-104-29C-98-101-49-117 6-108C70-106 107-53 99 7Q95 39 108 50Q105 60 90 65L96 70Q76 83 48 82Q-5 101-61 74L-55 81Q-90 77-94 55L-88 57Q-97 20-88-1L-98 3L-93-24Z',
    '#301c31',p('M-116-104L2-129Q-74-90-62-12Q-57 38-29 62L-2 70Q40 80 87 52L81 71L46 106L-124 89Z','#472236')+
    b('#793438',[-80,-32,0],[-59,-71,6],[-23,-90,5],[41,-81,0])+
    b('#a44435',[-88,9,0],[-82,47,4],[-65,64,0])+
    b('#61303a',[72,20,0],[70,44,4],[56,63,0])+b('#974234',[-31,70,0],[-3,81,4],[23,78,0]),I,4)+
   b('#ffbf51',[-99,-49,0],[-70,-89,3],[-19,-108,2],[14,-108,0])+
   b('#7da6b0',[-2,-109,0],[57,-90,2],[91,-50,3],[99,-7,0])+
   g(at(-79,-32,1,22),l('M-9 1L9 1',I,8)+l('M-10-2H9','#ff4e34',5)+l('M-8-3H-3','#ffaf38',1.8))
 return g(at(x,y,s),body+g(rot(-7,-61,104),arm)+g(rot(-9),head))
}
export function star(x,y,s,c='#fbfed5'){
 return g(at(x,y,s),p('M-6 0Q0-1 0-9Q0-1 6 0Q0 1 0 9Q0 1-6 0Z',c)+glow(0,0,18,c,.18))
}

// Low view through the glass. Light climbs underneath the fringe and jaw.
export function downward(x,y,s,tilt){
 let back=p('M-126 115Q-102 54-60 56L46 36Q137 54 156 123L170 216H-153Z',L(27,47,-65,151,'#d7571f','#ff9d10','#ffeb4d'),I,4)+
   p('M55 46Q113 31 123 69Q107 93 71 99Z',honey,I,3.6)+
   b(brass,[115,65,0],[102,76,3],[81,76,0])+
   p('M-99 129Q-100 96-127 91Q-157 93-165 132L-128 150Z',yolk,I,4)
 let head=pipHead({name:'pip',x,y,s,flip:true,light:-1,tilt,eyes:'shouting',brows:'curious',mouth:'oh',gaze:[1.5,5.2]})
 let light=clip('M-54 6Q-20-53 83-28L84 1C93 37 65 73 23 79Q-59 87-71 21Z',
  p('M-94-20H95V105H-94Z',L(27,28,38,86,['#ffdc54',0],['#ffc749',.34],['#ffe88a',.9]))+
  b('#fff09a',[-39,69,0],[-2,78,6],[34,77,9],[65,61,6],[82,34,0])+
  b('#ffca62',[29,13,0],[34,17,2],[40,15,0])+
  b('#ffcb58',[-1,15,0],[2,18,1.6],[6,17,0])+b('#ffcb58',[57,11,0],[60,14,1.5],[64,13,0]))
 return g(at(x,y,s),back)+head+g(at(x,y,-s,tilt,s),light+
   b('#ffba43',[-102,45,0],[-85,61,2],[-64,78,2.7],[-36,83,0]))
}
export function restingHand(x,y,s,a,flip){
 return g(at(x,y,flip?-s:s,a,s),hand(0,0,0)+
   b('#ffe288',[-26,10,0],[-21,13,2.5],[-16,9,0])+
   b('#ffbc53',[-14,12,0],[-10,17,2.3],[-6,18,2],[-4,17,0])+
   b('#ffe580',[-2,19,0],[2,20.5,2],[7,20,0])+
   b('#ffbc53',[10,18,0],[14,18,2],[17,13,0]))
}

// Each half-turn is twenty steps. A brass collar marks every fourth baluster.
export function finial(x,y,s=1,warm=false){
 return g(at(x,y,s),e(0,0,5,5,night)+e(0,-.7,3.9,3.7,warm?'#c46933':'#366686')+
   e(-.8,-2,2.7,2,warm?gold:'#6ea9ac')+e(-1.3,-2.6,1.25,.75,warm?sun:'#a0d6c0'))
}
export function wallLight(x,y,s=1,flip=1){
 const aperture='M-22-45L21-48L24 41L-23 44Z'
 return g(at(x,y,s*flip,0,s),glow(0,0,116,'#5ea9b3',.32,181)+
  p('M-31-57L30-58L36 51L-34 55Z','#123055')+
  p('M-29-53L28-54L32 47L-32 49Z',night)+
  shape(aperture,L(0,-43,0,44,'#18375b','#3983a0','#77cabb'),bank(-111,22,.38,'#296087')+
   g(at(0,-50),rain(38,87,60,-.54,'#c9ffd4'))+
   op(.18,p('M-26-51H-9L26 39L15 47Z','#d8ffe6')))+
  p('M-31 49L-22 42L23 40L34 48Z','#45829a')+
  b(mint,[-24,40,1],[-13,42,2],[23,40,0])+
  p('M-37 48L38 46L38 54L-38 57Z',deep)+
  b(teal,[-36,49,1],[-6,49,2],[35,47,0]))
}
export function spindle(){
 let s=p('M136-106L168-106L172 1560H130Z',L(135,251,172,253,'#122745','#214263','#102342',night),night,3)+
   b('#497b83',[139,91,0],[137,284,3],[137,636,1],[135,948,0])
 for(let y=-112;y<=1520;y+=220){
   s+=g(at(152,y),p('M-23-12H22L22-4L18 1V19L24 20L23 29H-24L-24 22L-20 18V1L-24-4Z',iron,night,3)+
     l('M-20 0L20 1M-22 20H20',night,3)+l('M-20-10L13-10','#366081',2)+bolt(-11,10,.62,teal))
 }
 return s
}
export function flight(y,front,lit=false,guard=false){
 const X=t=>152+(front?132:-132)*Math.cos(Math.PI*t),Y=t=>t*220
 const xy=(i,h=0)=>[X(i/20),Y(i/20)+h]
 const curve=(offset,reverse=false)=>Array.from({length:61},(_,i)=>{
   let t=reverse?1-i/60:i/60
   return [X(t),Y(t)+offset].join(',')
 }).join(' ')
 let s='',base=front?'#08142e':'#122849',edge=front?'#2b5977':'#1b4164'
 if(guard){
   if(front)s+=l('M284-46L284 8M20 174L20 224',base,6)
   for(let i=0;i<=20;i+=2){
     let [x,h]=xy(i),heavy=i%8===0,warm=lit&&i>=6&&i<=14
     s+=g(at(x,h),l('M0 2V-46',base,heavy?4.4:3)+
      l('M-2-4H2M-2-39H2',base,4)+
      (heavy?l('M-1-32L-1-12',warm?'#de8b45':edge,1.5):''))
   }
   s+=l('M'+curve(-46),base,7.2)+l('M'+curve(-48),edge,1.7)
   if(lit)s+=b(gold,[266,-13,0],[214,27,2],[158,59,3],[94,94,1],[64,112,0])
   for(let i=0;i<=20;i+=4)s+=finial(...xy(i,-46),i%8===0?1.13:.8,lit&&i>=6&&i<=14)
 }else{
   let path='M'+curve(1)+'L'+curve(28,true)+'Z'
   s+=p(path,base)+l('M'+curve(23),edge,2.15)
   for(let i=0;i<20;i++){
    let x=X(i/20),z=X((i+1)/20),t=i*11,warm=lit&&i>=6&&i<15
    let hi=warm?'#e7a449':edge,dx=front?2:-2
    s+=p('M'+[x+dx,t]+'H'+(z-dx)+'v15L'+[x+dx,t+15]+'Z',base)+
      l('M'+[x+dx,t]+'H'+(z-dx),hi,2.5)+
      l('M'+[z-dx,t+2]+'v7',warm?'#8b4833':edge,1.6)
    if(i%2===1)s+=e((x+z)*.5,t+15,1.6,1.6,hi)
   }
   if(front)s+=p('M285 6L285 29Q285 42 279 50L281 19ZM20 204L24 232L20 255Q17 216 20 204',base)
   if(lit)s+=b('#8c4b35',[257,70,0],[186,113,3],[126,145,1.4],[53,192,0])
 }
 return g(at(0,y),s)
}

// Foreshortened view down the same iron staircase from the next landing.
export function stairWell(){
 const pt=(t,d=1,h=0)=>[302-321*d*Math.cos(t*.15708),196+230*d*Math.sin(t*.15708)+7*t+h]
 let s=bg(rad(180,157,369,'#45768a','#193959',night,'#050f28'))
 let rail='',line=[],shine=[]
 for(let i=14;i>=-15;i--){
  let a=pt(i),z=pt(i+1),c=pt(i,.095),d=pt(i+1,.095)
  let k=Math.sin(Math.PI*i*.05),light=i<6&&i>-7
  let side=light?'#20324c':'#0b1b37',lip=light?'#f2ad51':'#3a7291'
  let tread='M'+a+'L'+c+'L'+d+'L'+z+'Z'
  let riser='M'+z+'L'+d+'l-1 11L'+[z[0],z[1]+12]+'Z'
  s+=p(riser,side,night,1.9)+shape(tread,light?L(...a,...c,'#31617a','#37627b','#203756','#112344'):L(...a,...c,'#21466b','#102542','#0a1935'),
   times(5,j=>{let [x,y]=pt(i+rand(.07,.75),rand(.21,.95))
    return op(.57,b('#427591',[x,y,0],[x+11,y-9*k,1.6],[x+29,y-21*k,0]))}),night,1.7)+
   b(lip,[...z,.7],[...pt(i+1,.8),3.2],[...pt(i+1,.3),1.8],[...d,0])+
   bolt(...pt(i+.63,.91),.68,light?gold:teal)
  let [x,y]=pt(i,.96,0),[u,v]=[x+(.003*i-0.11)*(302-x),y-57+36*Math.max(0,Math.sin(i*.15708))]
  if(i%2===0)rail+=l('M'+[x,y]+'L'+[u,v],night,7)+l('M'+[x+1,y-1]+'L'+[u+1,v],light?'#a66e47':'#275071',2)+finial(u,v,1.66,light)
  line.push([u,v,11])
  shine.push([u-1,v-3,2.4])
 }
 s+=p('M302 217L327 245L498 380V-94H380Z',L(305,216,469,144,'#18375b','#0a1532','#07122b'))+
   p('M345-85L246 304Q245 327 283 328Q303 327 318 306L445-78Z',L(266,142,386,172,'#22506a','#193653',night),night,4)+
   b(teal,[276,218,0],[312,64,3],[349,-69,0])+
   g(at(322,186,1,16),p('M-50-18Q-4-9 43-23L42 9Q7 32-52 13Z',iron,night,4)+
    b(teal,[-50,-16,2],[-19,-12,3],[35,-19,0])+bolt(-29,1,1.13))+
   g(at(390,-56,1,16),p('M-59-29H58L57 13Q1 40-60 15Z',iron,night,4)+bolt(-31,6,1.17))+
   r(278,-80,223,630,L(273,0,425,0,[night,0],[night,.48],[night,.77]))
 return [s,b(night,...line)+b(L(0,77,120,434,'#edab54','#734e43','#56979c',iron),...shine)+rail]
}
export function shove(){
 const sleeve=L(187,354,140,267,'#da5d16','#ffb909','#ffff7b')
 let s=e(248,427,21,7,night,-12)+e(171,401,28,7,night,10)+
   p('M192 339Q168 337 167 355L171 385L189 388L193 362L239 397L260 396L247 356Z',iron,I,2.5)+
   boot(180,369,10,.41,true)+boot(250,390,-23,.47,true)+
   flatHand(218,222,.43,17,true)+
   shape('M193 330Q218 308 205 233L231 233Q249 293 225 334Z',sleeve,
    b(sun,[231,247,0],[234,272,2],[225,303,0]),I,2)+
   p('M205 240L204 231L231 230L233 240Z',yolk,I,1.7)+
   shape('M171 305Q202 282 225 302Q243 317 264 361Q239 386 192 381L193 361L169 334Z',L(242,313,186,368,'#ef791a','#ffae09','#ffdf24'),
    p('M184 343Q219 364 253 360L240 386H181Z','#f47c15')+
    dash('M193 377Q237 379 264 356',brass,1,'2 3')+
    p('M232 347L246 340L254 353L238 361Z',honey,brass,1.2)+l('M235 350L248 343',brass,1.1),I,2.1)+
   p('M192 293Q220 269 238 306Q237 315 220 325L204 317Z',honey,I,2)+
   b(brass,[222,289,0],[230,301,1.6],[228,313,0])
 s+=pipHead({name:'pip',x:180,y:295,s:.432,tilt:19,flip:true,turn:'profile',light:-1,gaze:[1,-2],mouth:'pout',brows:'shouting',eyes:'closed'})+
   b('#ffbd57',[145,267,0],[164,253,1.9],[195,253,1.3],[215,269,0])+
   flatHand(105,244,.45,-12)+
   shape('M201 325Q179 315 132 307L123 255L98 259Q100 329 126 334L188 347Q218 349 201 325Z',sleeve,
    b(brass,[122,322,0],[128,313,1.5],[132,307,0])+
    b(sun,[122,257,1],[127,289,2],[132,306,2],[185,317,0]),I,2)+
   p('M95 254L123 248L125 260L97 265Z',yolk,I,1.6)+e(110,257,1.9,2,I)
 return s
}

function indexFinger(){
 let d='M-12-19Q-2-26 9-21L51-20C64-19 62-6 51-6L21-5Q30 2 23 8Q25 14 17 19Q16 27 6 27L-6 26Q-15 25-21 17L-33 19L-36-12Z'
 return shape(d,L(-34,-23,15,25,'#ffcd76','#e17b43','#b64a32'),
    b('#ffec9b',[-26,-14,0],[-6,-21,3.8],[15,-19,3],[54,-18,0])+
    b('#792a31',[22,7,1],[16,8,2.7],[7,7,2],[5,2,0])+
    b('#792a31',[17,18,1],[9,18,2.6],[4,15,0])+
    b('#792a31',[-17,-9,0],[-9,-12,2.5],[8,-5,3],[4,3,2.6],[-6,2,0]),I,3.3)
}
export function pointing(x,y,s){
 let legs=p('M-57 197L-60 251L-25 250L-1 206L31 249L64 239L55 192Z',iron,I,3)+
   boot(49,239,-8)+boot(-44,239,5,1,true)
 let coat=g(at(4,-2,-1,-5,1),coatFront()+hoodFold())
 let arm=g(rot(-16,43,93),shape('M26 107Q18 71 55 68Q99 68 134 73L214 68L215 115Q163 122 125 121L51 123Z',
   L(42,64,165,134,'#fff778','#ffdf24','#ffad0b','#f17c19'),
   b(brass,[117,75,0],[124,79,3],[132,93,0])+
   b(sun,[51,70,1],[82,71,5],[127,75,4],[164,73,2],[201,71,0]),I,4)+
   g(at(235,86,1.02),indexFinger())+
   p('M190 66L214 66L216 118L191 118Z',yolk,I,3)+bolt(200,103,.88))
 let hip=hand(-70,170,-25,.94)+
   shape('M-47 85Q-84 78-110 118Q-124 147-89 177L-56 143L-65 133Q-29 115-47 85Z',L(-108,107,-69,155,'#fffdae','#ffdf2c','#ffaf0c'),
    b(sun,[-112,137,0],[-106,114,4],[-81,94,3],[-67,88,0])+
    b(brass,[-91,135,0],[-76,129,3],[-64,133,0]),I,3.6)+
   p('M-101 168L-70 135L-56 147L-88 181Z',yolk,I,3)+e(-80,156,4,4,I)
 return g(at(x,y,s),legs+arm+coat+hip)+
   pipHead({name:'pip',x,y,s,flip:true,light:-1,tilt:7,gaze:[1.9,-.4],mouth:'pleased',eyes:'calm',brows:'shouting'})
}

// Resting lids are the rig's shut eyes with the arcs turned down.
export function dozingMoon(figure){
 return figure.replaceAll(b('#66322b',[-10,2,0],[-5,-2,2.7],[2,-3,3],[10,1,0]),
   b('#66322b',[-11,-1,0],[-5,3,2.8],[3,4,2.6],[10,0,0]))
}
export function dozingPip(x,y,k=1){
 let s=e(298,382,48,10,'#8b4734',3)+
   p('M302 342Q339 342 365 335C394 330 401 340 405 371L396 392L363 395L350 372L298 383Z',iron,I,2.3)+
   boot(391,366,-32,.6)+
   p('M304 357Q326 348 347 352Q369 351 367 381L364 402L334 406L329 387L289 388Z','#193450',I,2.6)+
   b('#52728a',[323,355,0],[348,354,2],[363,363,0])+boot(347,392,-13,.61)+
   shape('M274 300Q309 277 342 307Q352 319 352 333L371 354Q341 388 310 391Q266 382 269 352Z',
    L(269,300,361,358,'#fff757','#ffc310','#f78316'),
    p('M306 327L344 335L339 340L319 350L326 377L286 385Z','#ea7516')+
    dash('M307 386Q339 380 367 351',brass,1,'3 3')+
    l('M306 315L348 372',brass,1.7)+
    times(3,i=>bolt(322+i*10,324+i*14,.55)),I,2.5)+
   p('M294 303Q319 279 344 279Q359 281 353 294Q349 307 333 311Z',honey,I,2.1)+
   b(brass,[348,293,0],[338,302,1.8],[326,303,0])+
   hand(360,348,-8,.63,true,false)+
   shape('M324 303Q350 293 368 319L371 332L345 341L327 329Z',L(336,323,369,301,'#ffb00c','#f58019'),
    b(brass,[357,314,0],[356,321,2],[352,327,0]),I,2.1)+
   p('M344 332L370 324L374 337L347 344Z',yolk,I,2)+e(364,333,2,2,I)+
   hand(253,394,24,.68,true,false)+
   shape('M303 314Q314 340 286 369L269 392L244 378Q260 320 277 310Z',
    L(254,340,293,374,'#fff79a','#ffdd16','#fb9911'),
    b(sun,[246,375,0],[258,342,3],[274,318,2],[292,312,0])+
    b(brass,[294,343,0],[289,360,1.8],[282,367,0]),I,2.4)+
   p('M245 368L274 384L268 395L240 380Z',yolk,I,2)+e(257,382,2.2,2.2,I)
 let head=pipHead({name:'pip',x:x+289*k,y:y+269*k,s:.622*k,tilt:-33,flip:true,light:-1,eyes:'closed',mouth:'calm',brows:'curious'})
 head=head.replaceAll(b(I,[-8,1,0],[-3,-4,4],[2,-5,4.5],[8,0,1]),
    b(I,[-10,-2,0],[-4,3,4.5],[4,4,4],[10,0,0]))
 return g(at(x,y,k),s)+head
}

// The broken lamp, the tower walls, and the views through the panes.

export function lastFlash(){
 let s=glow(0,-170,206,'#fea122',.73)+bulb(true)
 // The cracks cut through the yellow shell as the last strand lets go.
 s+=p('M0-168L-24-212L-20-220L-39-236L-32-239L-13-223L-17-213ZM4-169L47-197L42-207L72-210L75-205L52-204L55-194ZM0-167L-49-138L-55-143L-75-125L-68-123L-54-137L-49-134Z','#8d442c')+
   p('M9-167L67-144L79-151L96-139L99-124L81-141L67-136Z',night)+
   p('M-2-168L-30-191L-51-184L-78-196L-82-189L-51-179L-30-186ZM0-166L17-139L13-129L32-92L21-129L24-139Z','#b4471d')+
   p('M39-237L52-223L41-219L62-215L63-224Q51-233 39-237Z',night)+
   b('#fffa9f',[-83,-172,0],[-81,-151,4],[-72,-130,1],[-60,-119,0])+b('#ffec6d',[80,-186,0],[84,-163,3],[81,-148,0])+
   shard(59,-244,.89,18,sun)+shard(-102,-183,1.26,125,'#ffde72')+
   shard(102,-132,1.1,-36,'#fff393')+
   glow(0,-168,73,'#fffe68',.99)
 let fire=p('M-12-9L-76-58L-22-30L-27-52L-8-19L3-85L6-26L23-54L15-20L67-55L24-13L90-10L34-4L56 4L19 6L50 32L11 15L14 42L-2 22L-30 70L-16 17L-64 41L-27 9L-93 10L-31 0L-52-11Z','#ffffd6')+
   e(0,0,22,22,'#ffffed')+glow(0,0,39,'#ffffff',.92)
 fire+=times(24,i=>{
   let a=i*15+rand(-6,6),u=rand(43,83),v=u+rand(17,65)
   return g(rot(a),b(i%3?'#fffdd2':gold,[u,0,0],[(u+v)*.5,0,rand(1,3)],[v,-3,0]))
 })
 s+=g(at(0,-168),fire)+op(.78,specks(0,-162,127,93,64,'#fffada',1.12))
 return s
}

export function masonry(){
 let s=bg(L(-16,642,324,642,'#0a1631','#1d4366','#275477','#1c4062','#08152f'))
 s+=times(45,i=>{
  let y=-91+i*38,x=-97+rand(-12,12)+i%2*37
  return g(at(x,y),op(.48,times(7,j=>g(at(j*78,0),p('M1 0Q24-1 77-1L77 35L0 37Z',j%3?'#19395b':'#204669')+
    b('#122b4b',[1,31,0],[1,37,1.3],[31,37,1.4],[75,36,0])))))
 })
 s+=times(148,i=>{let x=rand(-20,300),y=rand(-56,1410)
  return op(.46,b(i%2?'#315e78':'#132843',[x,y,0],[x+9,y-2,rand(1,4)],[x+rand(17,43),y-1,0]))})
 s+=wallLight(69,468,1.08)+wallLight(230,769,1,-1)+wallLight(61,1070,.91)
 s+=op(.18,p('M46 421L90 419L299 645L297 811L45 512Z',L(75,444,213,697,'#7cd4c6',['#4485a6',0]))+
  p('M240 728L213 727L-19 879L-21 1052L253 802Z',L(247,765,77,954,'#9df6d1',['#4889a9',0])))
 return s
}

export function fallenGlass(){
 let s=p('M480 337L490 318L515 326Q525 343 496 345L450 344L472 340Z','#1e314e',night,1.6)+
  p('M451 344L486 321L474 327L509 335L468 337Z','#539697')+
  b(mint,[451,344,1],[486,320,2],[513,326,1],[510,340,0])+
  luster(486,321,5)+b('#6eb6b7',[476,342,0],[505,342,1.8],[515,337,0])
 for(let [x,y,w,a] of [[315,333,1.1,70],[352,344,.57,72],[542,336,.68,77],[535,425,1.6,99],[280,420,1.3,102],[329,427,.74,77],[233,398,.65,98],[193,420,.38,-100],[573,399,.62,-84],[498,428,.51,80]]){
   s+=e(x+5,y+5,14*w,3*w,night)+shard(x,y,.57*w,a,x<400?sun:mint,w)
 }
 return s+luster(265,417,5)+luster(321,331,4)
}
function luster(x,y,s){
 return g(at(x,y,s),p('M-1 0Q0 0 0-2Q0 0 1 0Q0 0 0 2Q0 0-1 0',sun))
}

export function cloudOpening(){
 let s=bg(rad(197,159,409,'#7dcab9','#387e97','#1b436d','#0b1b3b'))+
   bank(-128,26,1.3,'#1c466d')+bank(234,104,1.03,'#245077')+
   p('M-120 179Q-8 167 28 141Q23 123 63 105Q73 66 127 69Q141 48 171 55C99 72 95 128 113 151Q42 160-120 179Z','#488e9d')+
   p('M-98 123Q-9 115 32 92Q44 78 69 76Q109 41 182 33Q161 40 154 46Q103 55 89 88Q57 87 39 105Z','#346888')+
   p('M139 86Q171 36 237 54Q267 53 283 70Q320 76 333 104Q363 104 397 129L505 144Q359 142 297 131Z','#5babae')+
   b('#8bcdb7',[100,130,0],[125,85,5],[172,60,10],[229,63,0])+
   b('#68a9ae',[317,110,0],[349,134,6],[418,143,0])+
   b('#5e9fab',[-31,139,0],[42,128,4],[68,118,0])
 let cut='M-94 4C-97-51-54-93-2-94C48-97 97-49 94-4C99 48 55 93 4 94C-50 96-94 60-94 4Z'
 s+=g(at(201,160,1.03),shape(cut,L(-13,-85,23,106,'#050f29','#0a1e41','#103158'),
    times(41,i=>e(rand(-94,94),rand(-90,91),rand(.5,1.36),rand(.55,1.4),i%4?'#749bac':'#d1f8cc'))+
     star(-29,-25,1.05)+star(39,-56,.64,mint)+star(24,39,.8)+star(65,-5,.44)+star(-59,27,.5,mint))+
   b('#a5d4b9',[-93,-16,0],[-75,-59,3],[-33,-89,3],[13,-94,0])+
   b('#42778b',[54,-77,0],[89,-41,6],[95,6,3],[82,37,0])+
   b('#82c6b2',[-87,44,0],[-51,82,5],[-2,96,7],[37,90,0]))
 return s+
   p('M-75 201Q9 179 52 187Q78 171 112 195Q75 192 81 206Q95 225 131 231Q139 249 185 256Q101 242 50 289L-83 269Z','#35688c')+
   p('M185 257Q270 249 286 201Q310 189 333 195Q363 165 415 188Q447 159 519 180L667 180V393H30Z','#286086')+
   b('#5397a5',[275,224,0],[304,204,6],[349,203,3],[387,210,0])+
   b('#6cb2aa',[13,207,0],[86,215,3],[115,234,8],[171,255,0])+
   bank(-230,320,1.17,'#1c466d')+bank(225,296,1.4,'#123259')+
   p('M-95 316Q67 290 164 311Q220 281 278 292Q303 269 358 277Q482 313 692 234V513H-95Z',L(0,302,0,410,'#122e55','#0a1b3b'))+
   rain(586,440,159,-.64)+wetGlass(586,428,43)
}

export function outerSill(){
 return p('M-74 430Q250 379 698 390L683 572H-74Z',L(300,390,302,511,'#153657','#0c1a39','#121b34'),night,6)+
   p('M-69 413Q305 366 673 375L673 401Q317 393-74 442Z',L(480,361,60,457,'#284064','#61949a','#ffdd6e'),night,5)+
   b(sun,[-65,413,1],[167,388,5],[382,375,3],[605,375,0])+
   b('#ffba48',[-49,440,2],[119,420,4],[378,403,0])+
   b('#427082',[99,455,0],[405,429,4],[683,429,2])+
   bolt(64,455,2)+bolt(378,439,2)+bolt(606,432,2,mint)
}

export function shoal(){
 return p('M669 216L702 185L720 189L760 138L765 177L784 162L801 200L815 190L838 217Z',night)+
   p('M706 202L719 188L761 138L745 177L731 183L736 180Z','#4d90a0')+
   p('M760 198L782 162L771 185L780 184Z','#366f8b')+
   breaker(755,195,.55,'#2c778b','#123458',mint,.36)+
   breaker(825,212,.48,'#1f5576','#102649','#66b8b4',.39)+spray(749,188,42,27,mint,12,.65)
}

export function clearingSky(){
 return bg(L(0,13,0,396,'#091532','#16416b','#388595'))+
   op(.6,bank(-195,174,.78,'#204a71')+bank(76,205,.88,'#183a61')+bank(-228,261,1.27,'#31698e'))+
   times(26,i=>e(rand(-32,485),rand(-15,168),rand(.45,1),rand(.55,1.22),i%2?'#528098':'#90c6bc'))+
   star(287,93,.65,mint)+star(394,139,.48)+star(60,81,.43,mint)+
   p('M-60 290Q174 293 561 288V500H-60Z',L(0,290,0,374,'#23527a','#0e2752'))+
   times(55,i=>ripple(rand(-93,487),rand(290,382),rand(24,90),i%4?'#153b61':'#63a0aa',rand(.12,.46)))
}
