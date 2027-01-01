// A little set of cut-paper and brush shapes. All distances are in trim coordinates.
// Each scene draws synchronously from begin to finish. Only rasterization runs in parallel.
let defs='', serial=0, seed=92
let sheet, cast
export const n=v=>+v.toFixed(2)
export function rand(a=0,b=1){ seed=(Math.imul(seed,1664525)+1013904223)>>>0; return a+(b-a)*seed/4294967296 }
export const times=(num,fn)=>Array.from({length:num},(_,i)=>fn(i)).join('')
export const rot=(a,x=0,y=0)=>'rotate('+[a,x,y].join(' ')+')'
export const at=(x=0,y=0,s=1,a=0,h=s)=>'translate('+n(x)+' '+n(y)+') rotate('+a+') scale('+s+' '+h+')'
export const g=(tr,body,attr='')=>'<g '+(tr?'transform="'+tr+'"':'')+' '+attr+'>'+body+'</g>'
export const op=(k,body)=>g('',body,'opacity="'+k+'"')
export const p=(d,c,stroke='none',w=1,attr='')=>'<path d="'+d+'" fill="'+c+'" stroke="'+stroke+'" stroke-width="'+w+'" '+attr+'/>'
export const l=(d,c,w=1,attr='')=>p(d,'none',c,w,attr)
export const e=(x,y,rx,ry,c,a=0,attr='')=>'<ellipse cx="'+n(x)+'" cy="'+n(y)+'" rx="'+n(rx)+'" ry="'+n(ry)+'" fill="'+c+'" '+(a?'transform="'+rot(n(a),n(x),n(y))+'"':'')+' '+attr+'/>'
export const r=(x,y,w,h,c)=>p('M'+[x,y].join(' ')+'h'+w+'v'+h+'h-'+w+'Z',c)
export const bg=c=>r(-200,-200,2100,2000,c)
const put=(tag,attr,body)=>{let id='a'+(++serial); defs+='<'+tag+' id="'+id+'" '+attr+'>'+body+'</'+tag+'>'; return 'url(#'+id+')'}
const stops=arr=>arr.map((a,i)=>{let [c,k=1,u=i/(arr.length-1)]=typeof a=='string'?[a]:a;return '<stop offset="'+u+'" stop-color="'+c+'" stop-opacity="'+k+'"/>'}).join('')
export const linear=(x1,y1,x2,y2,...cs)=>put('linearGradient','gradientUnits="userSpaceOnUse" x1="'+x1+'" y1="'+y1+'" x2="'+x2+'" y2="'+y2+'"',stops(cs))
export const rad=(x,y,r,...cs)=>put('radialGradient','gradientUnits="userSpaceOnUse" cx="'+x+'" cy="'+y+'" r="'+r+'"',stops(cs))
export const glow=(x,y,r,c,k=1,h=r)=>g(at(x,y,1,0,h/r),e(0,0,r,r,rad(0,0,r,[c,k],[c,k*.6,.34],[c,0])))
export const clip=(d,body)=>g('',body,'clip-path="'+put('clipPath','',p(d,'black'))+'"')
export const shape=(d,c,inside,line='none',w=1)=>p(d,c)+clip(d,inside)+(line!='none'?l(d,line,w):'')
// A brush passes through [x,y,diameter] knots. Offset both sides along the
// local normal, interpolating the pressure with the same spline as the path.
export function ink(c,...q){
 let left=[],right=[]
 for(let j=1;j<q.length;j++){
  let a=q[j-2]||q[0],b=q[j-1],d=q[j],f=q[j+1]||d
  let point=t=>b.map((v,i)=>v+.5*t*(d[i]-a[i]+t*(2*a[i]-5*v+4*d[i]-f[i]+t*(3*(v-d[i])+f[i]-a[i]))))
  for(let i=j==1?0:1;i<=12;i++){
   let t=i/12,[x,y,w]=point(t),[u,v]=point(t+.001),[h,k]=point(t-.001)
   let len=Math.max(.00001,Math.hypot(u-h,v-k)),sx=(v-k)*w*.5/len,sy=(u-h)*w*.5/len
   left.push(n(x+sx)+','+n(y-sy));right.push(n(x-sx)+','+n(y+sy))
  }
 }
 return p('M'+left.concat(right.reverse()).join(' ')+'Z',c)
}
export const dash=(d,c,w,pat)=>l(d,c,w,'stroke-dasharray="'+pat+'"')
export const specks=(x,y,rx,ry,num,c,size=1)=>times(num,()=>{let a=rand(0,6.283),b=Math.sqrt(rand());return e(x+rx*Math.cos(a)*b,y+ry*Math.sin(a)*b,rand(.3,1.4)*size,rand(.25,1)*size,c,rand(0,180))})
export function begin(w,h,noiseSeed=23){
 defs='';serial=0;seed=noiseSeed;cast={};sheet={w,h,x:Math.round(.06*w),y:Math.round(.06*h)}
}
export function mark(name,x,y,radius){
 const {w,h,x:ox,y:oy}=sheet, q=v=>+v.toFixed(5)
 cast[name]={mouth:[q((x+ox)/(w+2*ox)),q((y+oy)/(h+2*oy))],head:q(radius/(w+2*ox))}
}
export function finish(content,grain=.19,metadata={}){
 const {w,h,x,y}=sheet,W=w+x*2,H=h+y*2
 // Apply one layer of paper grain across background, figures and edges.
 let texture=put('filter','x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB"',
  '<feTurbulence type="fractalNoise" baseFrequency=".45" numOctaves="3" seed="17"/><feColorMatrix values="1.8 1.8 1.8 0 -2.18  1.8 1.8 1.8 0 -2.18  1.8 1.8 1.8 0 -2.18  0 0 0 0 1"/>')
 let paper=g('',r(-x,-y,W,H,'white'),'filter="'+texture+'" opacity="'+grain+'" style="mix-blend-mode:soft-light"')
 Object.assign(metadata,{width:W,height:H,marks:cast})
 return '<svg xmlns="http://www.w3.org/2000/svg" width="'+W+'" height="'+H+'" viewBox="'+[-x,-y,W,H].join(' ')+'" stroke-linejoin="round" stroke-linecap="round"><defs>'+defs+'</defs>'+content+paper+'</svg>'
}
