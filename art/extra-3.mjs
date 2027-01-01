// The sea sequence. Work in storyboard units and keep the original 2:1
// drawing scale inside paint.finish so the grain matches 5c.
import { begin, finish, bg, p, l, e, g, op, at, linear as L, glow, ink as b, clip, shape, times, rand } from './paint.mjs'
import { pipHead, moon, hand } from './rig.mjs'
import { bank, rain, drop, deep, blue } from './sea.mjs'

const I='#221933', brass='#bc581d', yolk='#ffdc32', butter='#fff7ac', glint='#fffeda', mint='#83ccbc', wet='#59afaf', rust='#6b2732'
export function picture(metadata,w,h,seed,draw) {
 const home=w===900&&h===330
 // On 6a the 6% allowance in paint rounds to (109,48) at 2x.
 // Inset the trim origin by (11,72) to make a 120-unit border on all sides.
 const W=home?1822:2*w,H=home?804:2*h,x=Math.round(.06*W),y=Math.round(.06*H)
 const dx=home?120-x:0,dy=home?120-y:0
 begin(W,H,seed)
 const svg=finish(g(at(dx,dy,2),draw()),.168,metadata)
 // The rig's anchors are in trim units. Carry them through the same group
 // transform as the art, then measure them against the sheet including bleed.
 const q=v=>+v.toFixed(5)
 for (let m of Object.values(metadata.marks)){
  m.mouth=[q(2*m.mouth[0]+(dx-x)/metadata.width),q(2*m.mouth[1]+(dy-y)/metadata.height)]
  m.head=q(m.head*2)
 }
 metadata.width=Math.round(.85*metadata.width)
 metadata.height=Math.round(metadata.height*metadata.width/(W+2*x))
 return svg
}
export function squall(w,h,lightX,lightY,radius,amount=.55,thin=false){
 const z=w>600 ? .65 : .77
 let s=bg(L(w*.31,-10,w*.44,h*.82,'#091632','#123259','#287091'))+
   op(.34,bank(-208,h*.21,z,'#10264b')+bank(w*.49,h*.17,z*.94,'#0c1d43')+
      bank(w*.06,h*.36,z*1.21,'#326184')+bank(-60,h*.56,z*1.45,'#154064'))
 s+=g(at(0,0,.5),rain(w*2,h*1.7,Math.round(w*h/(thin?3000:1190)),-.54))
 return s+glow(lightX,lightY,radius,'#ffd452',amount)+glow(lightX-34,lightY-18,radius*.64,'#ffdb6b',amount*.5)
}
export function lashes(d,k=.65){
 return op(k,l(d,'#a2dcce',1))
}
// Runnels come to a fat bead, followed by the detached drop.
export function trickle(x,y,s=1,a=0,flip=false){
 return g(at(x,y,flip?-s:s,a,s),
  p('M0 0Q-3 19 1 32C3 41-2 47 2 52Q7 57 9 50C10 44 5 39 4 31Q1 18 0 0Z',wet)+
  b(glint,[0,13,0],[2,30,1.3],[5,41,1],[5,46,0])+e(4.4,49.5,1.25,2,glint,9)+
  drop(5.4,75,.57))
}
export function shame(){
 return moon({name:'moon',x:185,y:346,s:1.74,flip:true,tilt:-15,brows:'worried',gaze:[.72,2.04],mouth:'worried',blush:true})+
  g(at(185,346,-1.74,-15,1.74),times(3,i=>b('#ef6253',[-24+i*5,17,0],[-23+i*5,13,1.1],[-21+i*5,10,0])))+
  p('M50 236Q64 216 87 202Q79 212 81 232L82 253Q81 263 77 258C73 252 77 222 70 224C64 226 68 241 64 243Q60 245 61 236Q62 226 50 236Z','#80c1ae')+
  b(glint,[84,206,0],[79,222,1.4],[79,248,1.4],[78,254,0])+drop(78,277,.55)+
  trickle(246,280,1.12,2,true)+trickle(33,367,.91,-8)+drop(51,469,.42)
}
function jacket(){
 return shape('M-54 62Q-84 80-82 129L-90 214Q-14 240 97 206Q91 156 71 100Q62 70 29 61Z',
  L(-90,121,77,103,'#cf5a1a','#ffac0d','#ffdf22','#fff286'),
  p('M-104 40L40 94Q-8 138-10 199L-76 238L-122 153Z','#df7117')+
  b('#fff69d',[58,81,0],[73,112,5],[86,174,4],[89,203,0])+
  l('M31 76Q46 142 49 219',brass,2.5)+times(4,i=>g(at(49+3*i,103+28*i),
    e(0,1,5,5,brass)+e(0,0,4,4,I)+e(1,-1,1.4,1.5,butter))),I,4)+
  p('M-46 61L37 70L66 58L61 92L39 88L19 107Q-14 108-46 61Z',yolk,I,3)
}
function cuff(d,x,y){
 return p(d,yolk,I,3)+e(x,y,4,4,I)+e(x+1,y-1,1.5,1.5,butter)
}
// A crooked index finger rests on the cheek. The thumb catches the chin.
export function thinking(x,y,s){
 let arm=shape('M-46 91C-75 68-99 99-91 135Q-79 184-56 193C-21 207-6 144 10 110L-31 89L-51 122',
   L(-73,161,-25,105,'#dd7019','#ffa713','#ffde26','#fff079'),
   p('M-104 115L-54 126L-68 143Q-62 176-28 181L-48 207L-126 154Z','#e77c15')+
   b(brass,[-71,155,0],[-59,129,3],[-50,119,1])+
   b(brass,[-55,124,0],[-63,119,2.2],[-74,118,0])+
   b(butter,[-48,180,0],[-29,164,4],[-11,126,5],[3,106,0]),I,4)
 let fist=shape('M-25 93C-27 84-22 74-16 71Q-15 64-8 64L10 42Q17 35 21 41C26 48 14 58 12 66Q11 75 15 80Q24 83 35 73C41 69 46 74 41 81Q32 96 15 99L1 110Z',
   L(-24,91,25,61,'#ad4833','#e47847','#ffbc6c'),
   b(rust,[-17,72,2],[-10,73,2],[-1,80,0])+b(rust,[-10,64,2],[-4,66,2],[4,74,0])+
   b(rust,[-24,81,1],[-16,82,2],[-10,87,0])+b(rust,[14,79,2],[10,82,1.8],[6,88,0])+
   b(butter,[9,48,0],[16,41,2.5],[20,44,1],[17,51,0]),I,2.8)
 return g(at(x,y,s),jacket()+
   shape('M66 98Q89 111 90 158L89 196L-19 207L-38 168L64 148Q70 122 66 98Z',L(10,183,78,119,'#ea7817','#ffb30d','#ffed62'),
     b(brass,[86,166,0],[72,153,3],[46,151,1])+b(butter,[70,100,0],[82,125,4],[85,153,0]),I,4)+
   hand(-29,173,14,1.06,true))+
   pipHead({name:'pip',x,y,s,hood:true,tilt:-10,brows:'curious',gaze:[2,-1.23],mouth:'pout',lipAngle:-10})+
   g(at(x,y,s),arm+fist+cuff('M-36 101L-25 83L13 103L6 122Z',-21,102)+
   b(butter,[-21,87,0],[-3,96,2],[10,103,0])+
   drop(-98,-9,.68)+drop(87,-48,.51)+trickle(-105,-64,.48,7))
}

// The bow, fittings and paintwork from the close view in 5c.
export function bow(x,y,k){
 let hull='M-113 759Q268 709 449 632Q458 802 304 957H-100Z'
 let s=shape(hull,L(276,903,417,631,'#211d39','#6b2a34','#bb4431'),
  p('M-58 764Q287 727 491 637L461 686Q234 754-68 806Z','#401d33')+
  p('M420 642Q431 738 329 911L395 895L512 700L511 616Z','#f36d32')+
  times(3,i=>g(at(-50,728+i*85,1,-2),b('#271b32',[0,43,1],[198,19,4],[387,-23,4],[555,-79,2])+
   b('#e8753b',[115,26,0],[240,12,2.5],[380,-19,1.5],[471,-51,0])))+
  times(13,i=>{
   let x=rand(-60,375),y=rand(808,960)-x*.22;return b('#9d4134',[x,y,0],[x+48,y-10,rand(1,4)],[x+103,y-25,0])
  })+
  times(3,i=>g(at(427-i*i*16,677+i*61),e(0,0,6,7,deep)+e(2,-2,4,3,'#ffac4a'))),deep,6)
 let rail='M-104 737Q264 699 445 614L462 619L455 650Q252 733-101 772Z'
 s+=shape(rail,L(-20,740,481,601,'#1c3e5b','#37818a','#ffcb62'),
  b('#fff49d',[-70,733,2],[137,701,5],[325,660,10],[446,617,9],[460,619,2])+
  b(blue,[-33,755,0],[160,713,3],[366,656,3],[509,604,1]),deep,4)
 return g(at(x,y,k),s)
}
// Head drawn back, fists still braced against the rail.
export function startled(){
 return p('M-38 346L88 317L141 319L90 382L-50 421Z',deep)+
  g(at(48,263,.535),
   jacket()+p('M45 90C75 72 80 101 88 112L123 98L143 137Q81 172 61 146Z',yolk,I,4)+
   cuff('M110 101L130 93L145 135L128 144Z',123,111)+
   shape('M-80 120Q-76 75-53 84Q-34 89-25 124L27 117L36 161Q-39 185-61 162L-76 137',
     L(-63,158,4,100,'#d56317','#ffb20d','#fff277'),
     b(brass,[-45,143,0],[-35,126,3],[-23,123,1])+b(butter,[-54,88,0],[-40,103,3],[-27,125,2],[9,121,0]),I,4)+
   cuff('M6 118L31 113L40 162L20 165Z',21,131))+
  pipHead({name:'pip',x:48,y:263,s:.535,tilt:-9,turn:'profile',hood:true,eyes:'shouting',brows:'worried',mouth:'oh',gaze:[1.4,.9]})+
  drop(92,233,.28)+drop(3,262,.33)+
  bow(-52,54,.43)+hand(119,331,-17,.555,true)+hand(68,349,-12,.606,true)
}
export function glub(){
 const jet='#74caca'
 // Round out both cheeks underneath the scrunched eyes.
 let s=moon({name:'moon',x:303,y:262,s:1.48,flip:true,tilt:7,eyes:'closed',brows:'shouting',mouth:'oh',blush:true})
 s+=g(at(303,262,-1.48,7,1.48),
   glow(-15,17,26,'#ff7862',.35,21)+
   b('#d58041',[-30,28,0],[-18,35,.9],[-8,36,1.3],[1,32,1.5],[6,24,0])+
   b('#d58041',[76,26,0],[66,32,.8],[54,32,1.2],[49,28,1.5],[47,22,0])+
   b('#fa7761',[-12,17,0],[-9,13,1.5],[-6,9,0])+b('#fa7761',[-7,18,0],[-4,14,1.5],[-1,10,0])+
   p('M24 20Q27 24 25 27Q30 27 33 29L34 18Q30 20 24 20Z','#efaa53')+
   e(33,23,4.1,5.4,'#532334')+
   b('#dc8242',[19,15,0],[23,20,1.7],[24,25,1.2],[22,29,0]))
 // Water sliding off the crown, wrapping round the dark side.
 s+=p('M191 167Q245 91 339 116C400 127 447 173 452 245L462 324Q462 349 450 320L441 283Q447 314 438 330Q426 347 429 306C439 201 416 183 413 222L413 245Q411 267 405 246C399 213 409 188 393 166Q377 145 369 169C364 177 371 195 362 196Q357 195 357 181Q360 141 345 137C315 121 313 141 303 135Q294 121 274 127Q249 127 238 141Q232 145 234 165C236 180 229 180 228 166Q226 132 191 167Z',
  L(226,148,418,232,'#afe7c6','#73c2b2','#459ea6'))+
  b(glint,[218,152,0],[256,127,2],[308,119,4],[362,131,2],[390,146,0])+
  b(glint,[381,141,0],[402,167,2],[408,193,1.5],[409,237,0])+
  b('#f8ffd8',[430,195,0],[439,233,3],[435,304,1.6],[433,324,0])+
  drop(231,193,.46)+drop(405,277,.63)+drop(363,213,.41)+
  trickle(168,206,.83,1)+trickle(371,280,.88,-5,true)
 s+=p('M254 286C213 247 158 257 131 297Q177 254 232 287Q247 295 254 290Z',jet,'#398b9c',1.1)+
  b(glint,[251,287,1],[222,271,2.8],[187,267,2.1],[152,281,1.5],[141,288,0])+
  b('#579fa8',[225,265,0],[204,258,1.6],[182,257,1],[166,262,0])+
  b('#9ae4ce',[238,291,0],[209,282,1.9],[194,282,0])+
  g(at(132,296,.72,40),drop(0,0))+drop(116,306,.38)+drop(149,300,.34)+
  e(149,271,3.9,2.2,jet,-38)+e(151,285,2.8,1.4,glint,-32)+e(159,266,1.6,1.6,jet)+e(111,293,2,1.6,glint,-15)
 return s
}

// A line with a pale ridge and darker marks following the lay of the strands.
export function line(d,w=5,lit=true){
 let src=d.match(/[MLQC]|-?[0-9]+(?:[.][0-9]+)?/g),read=()=>[+src.shift(),+src.shift()]
 let twists='',step=.55*w
 src.shift()
 let a=read(),prev=a
 while(src.length){
  const cmd=src.shift(),poly=[a,...Array.from({length:{L:1,Q:2,C:3}[cmd]},read)]
  for(let i=1;i<=96;i++){
   let t=i/96,q=poly
   while(q.length>1) q=q.slice(1).map(([x,y],j)=>[q[j][0]*(1-t)+t*x,q[j][1]*(1-t)+t*y])
   let [x,y]=q[0],dx=x-prev[0],dy=y-prev[1],dist=Math.hypot(dx,dy)
   step-=dist
   if(step<=0&&dist>0){
    twists+=g(at(x+dx*step/dist,y+dy*step/dist,w,Math.atan2(dy,dx)*180/Math.PI),
     b('#9c472b',[-.21,-.44,.09],[.1,-.22,.18],[.28,.19,.14],[.28,.44,.03])+
     b('#fffbb9',[-.27,-.36,0],[-.12,-.1,.16],[.03,.14,0]))
    step+=1.17*w
   }
   prev=q[0]
  }
  a=prev
 }
 return l(d,I,w*1.46)+l(d,lit?'#c56633':'#a8552f',w)+
  l(d,lit?'#ffcb66':'#e69842',w*.64)+twists
}
export function idea(){
 // The loop is behind the knuckles, the free end falls over the gunwale.
 const coils=line('M141 393C109 466 186 513 189 448C190 424 167 401 153 393',5.8,false)+
  line('M144 394C99 450 162 499 176 450Q185 418 150 393',5.6)+
  line('M143 393C117 430 135 469 158 456Q178 443 156 407L149 396',5.6)+
  line('M139 397C141 386 153 383 161 400L169 411',5.5)+
  line('M136 397C137 381 160 381 163 400',5.7)
 let s=p('M-62 443L44 451L126 464L170 452L149 522H-52Z',deep)+
  p('M6 488Q7 443 26 432L67 423Q95 425 105 477L91 500Z',L(13,471,87,431,'#db6316','#ffad0d','#ffdc39','#fff584'),I,2)+
  p('M66 443Q81 438 94 454L101 475L80 481L72 468Z','#ef8c12',I,1.7)+
  pipHead({name:'pip',hood:true,turn:'profile',x:56,y:401,s:.466,tilt:-27,mouth:'pleased',gaze:[.9,-1.45],brows:'pleased'})+
  drop(81,358,.27)+drop(4,409,.31)+coils+
  shape('M41 462Q41 441 54 438C65 435 74 450 88 449Q101 446 126 405L147 417Q117 487 88 480Q58 480 47 468',
    L(67,482,67,436,'#db6618','#ffae0e','#ffe338','#fff282'),
    b(brass,[76,443,0],[88,450,1.6],[93,464,0])+
    b(butter,[91,451,0],[110,433,2.5],[128,410,1]),I,2)+
  cuff('M120 413L128 397L152 409L145 424Z',130,411)+
  bow(-14,238,.336)+
  line('M150 395Q188 423 173 454C158 485 143 492 139 539',6.3)+
  hand(145,394,16,.607,true)+
  b(butter,[136,389,0],[143,383,1.5],[151,384,1.6],[158,390,0])+
  drop(188,471,.24)
 return s
}
export function affront(){
 return glow(181,249,253,'#ffcd37',.67)+glow(180,247,199,'#fff764',.93)+
   glow(180,247,165,'#fffec4',1)+
   op(.13,p('M149 222L-65 180L-58 229ZM202 193L268 61L232 174ZM115 192L-28 69L87 196ZM85 249L-27 314L105 276Z',butter))+
   op(.66,l('M34 181L7 228M94 109L72 150M117 118L105 140M44 274L26 307M237 108L228 125M290 83L267 123',glint,1.13))+

   moon({name:'moon',x:181,y:245,s:1.3,flip:true,tilt:16,expression:'shouting',gaze:[.74,1.3]})+
   g(at(181,245,-1.3,16,1.3),
    b(I,[-4.32,-19.79,0],[1.3,-21.45,2.85],[10,-18,3.45],[16,-10.5,.4])+
    b(I,[66.4,-21.61,0],[61.4,-23.05,2.55],[53.4,-20.04,3.12],[48.2,-13.3,.4])+
    b('#ae5c30',[19,-17,0],[19,-13,.92],[21,-10,0])+
    b('#ae5c30',[44,-19,0],[44,-15,.92],[42,-12,0])+
    b('#e09b49',[-28,24,0],[-17,29,1],[-6,27,0])+
    b('#e09b49',[84,19,0],[79,24,.96],[70,26,0]))+
   g(at(0,-15),p('M246 146Q266 155 280 176Q268 169 267 188Q264 199 261 190Q260 163 246 146Z',mint)+
   b(glint,[256,155,0],[265,167,1.4],[264,185,0])+
   drop(264,209,.46)+trickle(64,234,.81,-3)+trickle(235,278,.88,4,true)+
   b('#ffffe9',[59,227,0],[83,179,3],[143,139,2.7],[195,131,0]))
}

// Broadside of 5c's clinker-built dinghy. Origin on the near rail amidships.
// Reverse the stem on the return journey, keeping the light on the right.
function gunwales(home){
 const rail='M-184-24Q-80-2 19-5Q121-9 175-34L182-33L181-23Q116 2 22 5Q-77 9-183-14Z'
 const skin='M-178-18Q-12 19 178-28Q172 29 115 53Q9 82-128 58Q-164 35-178-18Z'
 let aft=shape('M-181-21Q-130-31 11-33Q117-36 177-32L133 15L-126 35Z',deep,
   p('M-176-20Q-109-30 92-33L142-25Q-5-30-103-12Z','#502038')+
   l('M-157-22L-68 4L-28 5L-61-29L-90-29L-49-15','#8b3b2f',3)+
   p('M40-23L87-29L143-26L128-18Z','#b45334')+
   b('#db793a',[-173,-20,0],[-90,-25,1],[73,-26,0]),deep,2.3)+
   b(home?'#ffe692':'#408597',[-183,-21,1],[-129,-29,3],[-36,-31,1],[72,-33,0])+
   b(home?'#459297':butter,[27,-31,0],[123,-33,2.6],[177,-32,1])
 const side=shape(skin,home?L(126,42,-174,-47,'#211d39','#6b2a34','#bb4431'):
    L(-84,68,164,-37,'#211d39','#6b2a34','#bb4431'),
   p('M-193-24Q-24 20 182-28L167-6Q-12 44-188-4Z','#401d33')+
   p('M167-30Q160 21 98 57L119 63L196 11L192-30Z',home?'#823137':'#f36d32')+
   p('M-169-20Q-155 35-122 62L-135 65L-184 17L-189-27Z',home?'#f36d32':'#76253a')+
   times(2,i=>g(at(0,i*21),b('#221a32',[-179,8,1],[-68,23,2.1],[40,23,2.1],[133,10,2.2],[181,-3,1])+
    b('#e8753b',[-157,13,0],[-48,26,1.1],[61,23,.9],[143,9,0])))+
   times(12,i=>{
    let a=rand(-161,80),v=rand(10,63)-a*a*.00083
    return b('#a84234',[a,v,0],[a+24,v-a*.04,rand(.5,1.2)],[a+58,v-a*.1-2,0])
   })+
   times(3,i=>g(at(169-5*i*(i+.4),-12+20*i),e(0,0,2.6,2.9,deep)+e(.9,-1.1,1.65,1.34,'#ffad43')))+
   times(3,i=>g(at(-166+3*i*(i+1),-6+19*i),e(0,0,2.3,2.8,deep)+e(.8,-.9,1.3,1.2,'#ffad43')))+
   (home?b('#ffb851',[-174,-15,1],[-162,18,2.2],[-141,51,0]):
     b('#ffc052',[138,34,0],[164,4,2.8],[173,-25,.7])),deep,2.7)
 const near=shape(rail,L(home?151:-125,9,home?-175:186,-29,'#1c3e5b','#37818a','#ffcb62'),
   b(home?'#74bab5':'#eda54d',[-179,-24,1],[-71,-7,2.4],[35,-6,2.2],[173,-33,2])+
   (home?b('#fff6a8',[-186,-24,1],[-148,-16,3],[-83,-8,2],[23,-5,0]):
     b('#fff7a5',[-33,-4,0],[58,-7,3],[132,-19,2.5],[178,-33,3]))+
   b(blue,[-195,-19,0],[-72,-2,1.2],[31,0,1],[147,-19,1.2],[187,-29,0]),deep,2)
 return [aft,side+near]
}
function oar(){
 return shape('M-14-3L105-4Q129-5 151-12Q159-14 199-14L203 11Q173 14 153 11Q119 5 104 5L-14 4Q-19 0-14-3Z',
   L(0,-12,0,11,'#ffb757','#c66330','#6e2830'),
   p('M144 0Q177 1 212-4V19H155Z','#8f372d')+
   b('#ffcc6e',[-16,-2,1],[108,-3,1.5],[151,-10,2.2],[205,-12,1])+
   b('#642630',[99,2,0],[155,5,1.25],[191,5,0])+
   p('M49-7L64-6L64 8L49 8Z','#522434')+l('M60-4L60 5M55-3L55 5','#9b4d32',1.2),I,2.2)
}
function crutch(x,y,k){
 return g(at(x,y,k,0,1),
   p('M-7-8Q-4-2 1-3Q8-3 8-11Q11-15 13-11Q14-3 6 1L5 11L-2 12L-2 1Q-10 1-11-8Z','#416680',deep,1.8)+
   b('#b8d9ba',[-9,-7,1],[-5,-2,1.4],[4,-2,1.4],[10,-10,.7])+
   e(1.5,7.5,1.6,1.9,deep))
}
function pull(home){
 if(!home) return shape('M-22-58Q-45-49-41-24L-39 7L28 5Q22-35 8-51Z',L(-40,-16,11,-46,'#cf5219','#ffb50e','#ffed42'),
  l('M11-47Q20-25 20-3',butter,2.5)+l('M-14-54L-15-4',brass,1.5),I,1.9)+
  p('M5-51Q26-41 26-22Q23-11 11-16L-29-32L-20-48Z',yolk,I,1.6)+
  g(at(-18,-39,.44,-7),cuff('M-3-26L17-26L21 18L-2 20Z',8,-8))+
  shape('M-15-42Q-8-51 2-47Q15-36 12-15Q10-3-4-3Q-23-4-44-17L-31-35L-10-25',
    L(-19,0,-10,-40,'#e06a18','#ffbe11','#fff573'),
    b(brass,[-14,-38,0],[-10,-25,1.6],[-5,-18,0]),I,1.8)+
  g(at(-33,-23,.44,21),cuff('M-4-24L19-22L14 23L-6 23Z',5,-8))
 return shape('M-72-55Q-68-26-42-3L-39 5L43 5Q30-17 0-47Z',L(-41,0,-12,-43,'#bf511b','#ffb80c','#ffea36'),
   p('M-78-59L-5-39L-29-29L-18 1L-58 13Z','#e37b1b'),I,1.8)+
   p('M-23-48Q14-42 23-35L48-29L43-12L5-16L-29-27Z','#ffbd12',I,1.6)+
   p('M-55-46C-71-35-50-15-24-11Q-1-10 23-20L20-39Q0-35-12-34L-40-49Z',L(-27,-5,-25,-40,'#da6719','#ffb70b','#fff76f'),I,1.9)+
   b(brass,[-22,-15,0],[-17,-27,1.8],[-20,-34,0])+
   b(butter,[-14,-32,0],[8,-34,1.9],[18,-37,0])+
   g(at(13,-28,.4,-12),cuff('M-5-24L17-24L17 24L-5 24Z',4,-9))
}
// Render the head in world space so rig.place also records the rotated mouth.
export function rowing(x,y,s,angle,home=false){
 let tr=at(x,y,s,angle),flip=home?'scale(-1 1)':''
 let [aft,near]=gunwales(home)
 let k=home?1:-1,dx=home?-51:9,dy=home?-77:-79,rad=angle*Math.PI/180
 let h=pipHead({name:'pip',x:x+s*(dx*Math.cos(rad)-dy*Math.sin(rad)),y:y+s*(dx*Math.sin(rad)+dy*Math.cos(rad)),
   hood:true,turn:'profile',s:s*(home ? .374 : .409),tilt:home?angle+15:angle+5,
   brows:'shouting',eyes:home?'closed':'calm',mouth:home?'worried':'shouting',gaze:home?[1,.25]:[1,-1]})
 return g(tr,g(flip,aft)+pull(home))+h+
  g(tr,g(flip,near)+
   g(at(home?22:-24,home?-31:-39,k,home?29:-35,1),oar())+
   (home?hand(43,-20,24,.447,true)+hand(23,-31,24,.465,true)+drop(-13,-75,.29)+drop(-78,-88,.25)+b(butter,[-15,-32,0],[2,-34,1.5],[11,-35,0]):
     hand(-24,-39,-30,.45)+hand(-42,-26,-31,.48)+drop(48,-87,.28))+
   (home?crutch(64,-1,k):crutch(-62,-4,k)))
}

// The tower, house and headland of 7a before the lamp is lit.
const night='#0b1833',dim='#142e50',gold='#6d9199',shine='#b0cabe',tile='#be4230'
function windowPane(x,y,w,h,a=0,c='#112443'){
 return g(at(x,y,1,a),p('M0 0h'+w+'v'+h+'h-'+w+'Z',c,night,3)+l('M0 0v'+h+'h'+w,'#88afae',3)+l('M-4 '+h+'l'+(w+8)+' 1',dim,6))
}
function tower(){
 // local origin at the lens, gallery seen slightly from below
 let d='M-87 160L94 159L157 763Q22 811-168 766Z'
 let stripe='M-134 374Q0 331 132 375L146 535Q-23 485-156 544Z'
 let s=shape(d,L(-133,466,129,492,'#2a4c67','#467594','#71a0ae','#8bb7b9','#bad1bc'),
  p('M-79 132L-28 154Q27 308-6 787L207 767L130 148Z','#80a4af')+
  p('M42 133L98 165L169 795L104 778Z','#a9c7b7')+
  shape(stripe,L(-119,458,125,480,'#462239','#752c36','#a33936','#d3442e','#ed5b2f'),p('M-131 344L-95 341L-113 541L-159 543Z','#392238'))+
  p('M-118 203L-101 255L-40 246L59 250L150 248L133 112L-123 113Z','#233857')+
  p('M-146 610L-95 579L-115 782L-170 794Z','#254263')+
  b(shine,[92,218,2],[114,370,6],[133,570,7],[155,740,2])+
  times(58,i=>{let x=rand(-142,96),y=rand(289,765);return op(rand(.08,.25),l('M'+x+' '+y+'l'+rand(6,37)+' '+(x*.018),i%3?night:shine,rand(2,6)))})+
  windowPane(-55,272,28,51,-4)+windowPane(-65,412,30,53,-4)+windowPane(-78,575,35,58,-5)+
  l('M-74 601L-44 598M-58 578L-55 629',night,5),night,6)
 s+=p('M-168 134L-143 103L152 108L177 134L98 220Q7 191-100 218Z',dim,night,6)+
  p('M-159 143L-92 211L-74 205L-117 137Z','#548099')+
  times(5,i=>p('M'+(-110+i*52)+' 133l'+(42-i*22)+' 65l-10 12l'+(-56+i*21)+'-78Z',night))
 // The lamp is out. A faint reflection in the glass.
 s+=p('M-128-103L129-105L138 110L-136 110Z',L(-134,-4,130,-4,night,dim,'#2c5877'),night,6)
 s+=p('M-90 80L10-107L48-102L-60 83ZM-38 82L56-104H73L-25 85Z','#305376')
 s+=times(2,i=>g(at(0,0,i?1:-1,0,1),
   p('M119-118L132-118L139 110L122 110Z',night)+l('M87-107L89 94',dim,6)+
   l('M115-81L117 54',gold,3)+p('M94-47L115-85L115-51L94-12Z',shine)))
 s+=p('M-158-110Q-146-120-133-132C-121-177-61-192-23-200L-16-222L14-223L24-201Q119-181 133-139L160-113L153-98Q-12-123-153-95Z',night,night,6)+
 shape('M-133-131Q-119-177-19-201L21-201Q108-180 132-135Q8-156-133-131Z',L(-124,-154,102,-155,'#e58c40','#b43429','#582239','#241b3a'),
  p('M-15-211Q-79-173-73-139L-97-136Q-86-182-15-211Z',tile)+
  l('M-12-215Q-35-186-39-134M7-213Q38-174 39-131M13-206Q84-175 88-135',night,5))+
  b('#8bb6ac',[-145,-122,0],[-58,-141,4],[51,-142,0])+
  p('M-8-204L-6-263L2-275L7-206Z',night)+e(0,-223,16,16,night)+e(-3,-226,11,12,'#bf4b29')+
  b(gold,[-146,-95,0],[-27,-111,6],[93,-104,1],[146,-95,0])
 // balcony overhang and rail
 s+=g(at(0,31),shape('M-190 117Q-174 77 1 75Q170 74 195 112L194 140Q175 168 0 171Q-157 165-190 142Z',night,
   p('M-193 115Q11 60 199 108L193 126Q9 84-193 138Z','#234566')+
   b('#a4c3b8',[-191,112,1],[-135,94,5],[-25,82,2],[96,91,0]))
 +times(13,i=>{let x=-179+i*30,y=76+x*x*.0011;return l('M'+x+' '+(y+3)+'l-2 -59',night,i%3?5:8)+e(x-2,y-55,i%3?4:6,i%3?4:6,night)})+
  l('M-181 56Q-5-14 180 56M-180 84Q0 14 182 84',night,6)+
  b(gold,[-182,56,0],[-108,32,3],[0,20,2],[82,27,0]))
 return g(at(1245,332),s)
}
function cottage(){
 let s=shape('M-111 31L61-38L164 24L163 125L-111 139Z','#8eb8b3',
 p('M-155 32L49 18L58 136L-110 157Z','#315679')+p('M52 14L164 32L162 137L111 137Z','#508097'))+
 p('M-102-34L-102-88L-69-87L-65-28Z','#5d6371',night,5)+p('M-108-78L-104-96L-61-93L-61-78Z',dim,night,4)+
 p('M-175 31L-109-48L73-57L185 23L161 32L64-28L18 36Z',night,night,5)+
 p('M-166 22L-107-45L63-52L10 21Z',L(0,-53,0,17,'#aa4032','#532537'))+
 times(5,i=>l('M'+(-94+i*30)+' -43l-49 62','#431e35',3))+
 windowPane(-76,55,37,42,-2,'#ffb737')+windowPane(74,28,32,43,-2)+
 p('M-14 121V48H19L24 121Z',night)+l('M-58 55V98M-76 78H-40M90 28V71M75 51H106',night,5)+
 glow(-61,78,116,'#ffa634',.71)
 return g(at(1431,948,1),s)
}

function island(){
 let d='M779 1308L945 1158L1041 1132L1106 1045L1166 1056L1220 1027L1389 1057L1496 1044L1555 1071L1622 1041L1745 1096L1802 1196L1883 1244L1881 1300L1985 1384L1782 1656L312 1612L499 1539L527 1473L698 1417Z'
 return shape(d,night,
 p('M840 1332L981 1173L1011 1194L1082 1144L1148 1064L1108 1040L947 1111Z','#39678a')+
 p('M1087 1150L1209 1066L1211 1046L1312 1064L1161 1104L1172 1128L1091 1182Z','#223a59')+
 p('M1232 1168L1352 1076L1500 1062L1444 1111L1417 1122L1334 1123Z',dim)+
 p('M1584 1203L1680 1089L1721 1134L1591 1238L1612 1200Z',dim)+
 p('M987 1272L1204 1161L1123 1236L1136 1203Z',blue)+
 b(mint,[988,1179,0],[1088,1097,4],[1117,1049,1])+
 times(35,()=>{let x=rand(976,1672),y=rand(1044,1289);return l('M'+x+' '+y+'l-30 14',dim,rand(2,5))}),night,6)
}

export function lighthouse(x,y,s){
 return g(at(x,y,s),g(at(-1245,-332),tower()+cottage()+island()))
}
export function surfer(){
 return line('M618 167Q601 166 601 182',3.8,false)+line('M787 165Q806 166 806 177',3.8,false)+
  moon({name:'moon',x:704,y:179,s:1.015,tilt:12,flip:true,brows:'worried',eyes:'worried',mouth:'oh',gaze:[1.08,.78]})+
  p('M791 125Q804 147 814 148Q829 151 817 155Q803 155 811 166Q821 179 829 177Q851 179 842 186Q837 192 821 186Q804 177 798 196Q790 207 793 191Q807 167 791 125Z','#72c4b5')+
  b(glint,[798,149,0],[809,171,2],[828,184,1.5],[840,184,0])+
  g(at(786,105,1,77),drop(32,-24,.41)+drop(69,-68,.44)+drop(40,-55,.23))+
  trickle(755,154,.6,-32)+trickle(622,130,.37,-18,true)
}
export function tow(){
 // A turn round the Moon and a small, tight knot on the windward side.
 return op(.52,l('M607 196C621 220 660 232 699 236Q785 244 801 196','#ebb344',5))+
  line('M601 182C601 207 637 223 684 230C756 241 795 223 804 194Q810 167 796 164',3.8)+
  p('M790 146Q797 163 813 169Q808 167 814 182Q803 174 799 175C797 183 789 186 792 173Q796 160 790 146Z','#72c4b5')+
  b(glint,[792,150,0],[796,160,1],[805,169,1],[815,175,0])+
  line('M490 220L608 196',3.7)+
  line('M610 201Q602 194 605 189',3.8)+line('M606 201L601 192',3.5)+
  line('M601 199L599 194',3.5)+
  line('M602 196Q593 199 590 210',3.2)
}

// The blade is on the near side of the long white wake.
export function dippedBlade(x,y,s,angle){
 return g(at(x,y,s,angle),g(at(22,-31,1,29),
  clip('M76-28H215V33H76Z',oar())))
}
