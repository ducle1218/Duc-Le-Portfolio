const $=id=>document.getElementById(id)
const reduced=matchMedia('(prefers-reduced-motion:reduce)')
const ctx=$('gears').getContext('2d'),tau=Math.PI*2
let running=!reduced.matches,trace=false,theta=0,previous=0,clock=0,view
for(const item of TIMELINE_ITEMS){
 const a=document.createElement('a'),img=new Image()
 img.src=item.image;img.loading='lazy';img.alt=''
 a.href='index.html?project='+item.id
 a.append(img,item.title+' ↗')
 $('projects').append(a)
}
function circle(r){const p=new Path2D();p.arc(0,0,r,0,tau);return p}
function metal(a,b){
 const g=ctx.createLinearGradient(-230,-200,205,260)
 ;[a,b,a,b,a].forEach((color,i)=>g.addColorStop(i/4,color))
 return g
}
function plate(p,fill,width=2){
 ctx.fillStyle=fill;ctx.shadowColor='#000b';ctx.shadowBlur=14;ctx.shadowOffsetY=8
 ctx.fill(p,'evenodd');ctx.shadowColor='transparent'
 ctx.strokeStyle='#ffffff80';ctx.lineWidth=width;ctx.stroke(p)
}
function gear(n,inside=false){
 const pitch=n*8,base=pitch*Math.cos(Math.PI/9)
 const path=new Path2D(),root=pitch+(inside?18:-18),tip=pitch+(inside?-15:15)
 const involute=r=>{const t=Math.acos(Math.min(1,base/r));return Math.tan(t)-t}
 const half=r=>Math.PI/(2*n)+(inside?-1:1)*(involute(pitch)-involute(r))-.002
 for(let i=0;i<n;i++){
  for(const sign of [-1,1])for(let j=0;j<=9;j++){
   const r=root+(tip-root)*(sign<0?j:9-j)/9
   const angle=i*tau/n+sign*half(r)
   path.lineTo(r*Math.cos(angle),r*Math.sin(angle))
  }
 }
 path.closePath()
 if(inside)path.addPath(circle(561))
 else for(let i=0;i<6;i++){
  const angle=tau*i/6
  path.addPath(circle(pitch*.171),new DOMMatrix().translate(pitch*.57*Math.cos(angle),pitch*.57*Math.sin(angle)))
 }
 return path
}
const sun=gear(24),planet=gear(18),ring=gear(60,true)
function hub(r){
 plate(circle(r),metal('#48494c','#cbd2d6'))
 plate(circle(r*.69),'#181a1c')
 plate(circle(r*.4),metal('#a77342','#ffebb7'))
}
function draw(){
 ctx.setTransform(1,0,0,1,650,650);ctx.clearRect(-650,-650,1300,1300)
 plate(circle(606),metal('#141517','#4e4e4c'))
 plate(circle(573),'#101113')
 plate(ring,metal('#454344','#a6a29a'))
 for(let i=0;i<120;i++){
  ctx.save();ctx.rotate(i*tau/120)
  ctx.fillStyle=i%10?'#fff8':'#ffcb84';ctx.fillRect(578,-1,i%10?9:20,2)
  if(i%10===0){ctx.translate(530,0);hub(17)}ctx.restore()
 }
 const orbit=theta*24/84
 ctx.save();ctx.rotate(theta)
 plate(sun,metal('#a15e22','#ffde91'));hub(68);ctx.restore()
 for(let i=0;i<3;i++){
  ctx.save();ctx.rotate(orbit+i*tau/3);ctx.translate(336,0)
  ctx.rotate(Math.PI/18-(theta-orbit)*24/18)
  plate(planet,metal('#666669','#eeeeec'));hub(46)
  ctx.restore()
 }
 ctx.save();ctx.rotate(orbit)
 for(let i=0;i<3;i++){
  ctx.rotate(tau/3)
  const bar=new Path2D();bar.roundRect(-18,-24,386,48,24)
  plate(bar,metal('#3b3530','#89735d'))
  ctx.save();ctx.translate(336,0);hub(34);ctx.restore()
 }
 hub(54);ctx.fillStyle='#ffbc61';ctx.fillRect(24,-4,26,8);ctx.restore()
 if(trace){
  ctx.strokeStyle='#79fff3';ctx.lineWidth=4;ctx.setLineDash([10,7])
  ctx.stroke(circle(480));ctx.stroke(circle(192))
  for(let i=0;i<3;i++){
   ctx.save();ctx.rotate(orbit+i*tau/3);ctx.translate(336,0);ctx.stroke(circle(144));ctx.restore()
  }
  ctx.setLineDash([])
 }
}
function update(){
 const speed=running?Number($('speed').value):0
 $('in').textContent=speed+' rpm';$('out').textContent=(speed/3.5).toFixed(1)+' rpm'
 $('pause').textContent=running?'Pause':'Run drive'
}
$('pause').onclick=()=>{running=!running;update()}
$('speed').oninput=()=>{running=true;update()}
$('trace').onclick=()=>{trace=!trace;$('trace').textContent=trace?'Hide pitch circles':'Show pitch circles';draw()}
const runs=[13.07,14.12,13.52,14.32,13.24]
runs.forEach((s,i)=>$('trial').add(new Option('Trial '+(i+1))))
runs.unshift(runs.reduce((x,y)=>x+y)/runs.length)
const boats=document.querySelectorAll('.lane i')
function race(){
 const t=runs[$('trial').selectedIndex]
 $('time').textContent=t.toFixed(2)+' s'
 boats.forEach((boat,i)=>boat.style.setProperty('--x',Math.min(100,clock*100/(i?t:33.07))+'%'))
}
$('play').onclick=()=>{clock=0}
$('trial').onchange=()=>{clock=reduced.matches?34:0;race()}
function frame(now){
 const dt=Math.min(.08,(now-previous)/1000)
 if(dt>=.033){
  previous=now
  if(view==='drive'&&running){theta+=dt*Number($('speed').value)*tau/60;draw()}
  if(view==='test'&&clock<34){clock+=dt*5;race()}
 }
 requestAnimationFrame(frame)
}
function switchView(){
 if(location.hash==='#projects'&&view)return
 view=['build','test'].includes(location.hash.slice(1))?location.hash.slice(1):'drive'
 document.body.dataset.view=view
 document.querySelectorAll('main section').forEach(s=>s.hidden=s.id!==view)
 document.querySelectorAll('nav a').forEach(a=>a.toggleAttribute('aria-current',a.hash==='#'+view))
 if(view==='build'&&!$('cad-script')){
  const script=document.createElement('script');script.id='cad-script';script.src='src/scripts/assembly.bundle.js';document.body.append(script)
 }
 if(view==='test')$('trial').onchange()
 if(location.hash!=='#projects')requestAnimationFrame(()=>scrollTo(0,0))
}
document.querySelectorAll('nav a').forEach(a=>a.onclick=e=>{if(location.hash===a.hash){e.preventDefault();switchView()}});window.addEventListener('hashchange',switchView)
switchView();update();draw();requestAnimationFrame(frame)

if(location.search==='?desk')document.body.classList.add('embedded')
