(() => {
const byId=id=>document.getElementById(id)
const stage=byId('stage'),wipe=byId('wipe'),viewer=document.querySelector('.viewer')
let failed=false,ready=false,loading=false,anim,pending=0,position=0
const motion=matchMedia('(prefers-reduced-motion:reduce)')
let opening=false,interacted=false
function interrupt(){
 interacted=true
 if(opening){opening=false;cancelAnimationFrame(anim)}
}
viewer.addEventListener('pointerdown',interrupt)
viewer.addEventListener('keydown',interrupt)
function show(value){
 wipe.value=value;position=Number(wipe.value)
 const n=Number(wipe.value)
 viewer.style.setProperty('--mix',n+'%')
 viewer.classList.toggle('comparing',n>0&&n<100)
 byId('mode').textContent=n===100?'3D CAD':n?'Compare':'Photo'
 byId('reveal').hidden=n!==0
 document.querySelector('.tools').hidden=n!==100
 const hint=n===100?'Drag to rotate':n?'Slide to compare':'';if(byId('hint').textContent!==hint)byId('hint').textContent=hint
 stage.inert=n!==100
}
function load(){
 if(loading||ready)return
 loading=true
 byId('hint').textContent='Loading assembly…'
 const script=document.createElement('script')
 script.src='src/scripts/assembly.bundle.js?v=staged'
 script.onerror=()=>stage.dispatchEvent(new Event('cad-error'))
 document.body.append(script)
}
function reveal(target,smooth=true){
 cancelAnimationFrame(anim)
 pending=target
 if(!ready){
  if(target)load()
  else show(0)
  return
 }
 const start=performance.now(),from=position
 if(!stage.inert&&target!==100)stage.dispatchEvent(new Event('reset-view'))
 if(!smooth||matchMedia('(prefers-reduced-motion: reduce)').matches)return show(target)
 function tick(now){
  const t=Math.min(1,(now-start)/1250)
  show(from+(target-from)*(.5-.5*Math.cos(Math.PI*t)))
  if(t<1)anim=requestAnimationFrame(tick)
  else if(opening){
   opening=false
   if(!motion.matches&&!interacted)stage.dispatchEvent(new Event('intro-turn'))
  }
 }
 anim=requestAnimationFrame(tick)
}
stage.addEventListener('cad-ready',()=>{
 ready=true;show(0);if(!inspector.open)return
 if(!interacted&&!motion.matches&&viewer.getBoundingClientRect().bottom>0){
  opening=true;reveal(100)
 }else if(pending) reveal(pending)
})
stage.addEventListener('cad-error',()=>{
 failed=true
 show(0)
 byId('hint').textContent='3D unavailable · See case study'
 wipe.disabled=byId('cad').disabled=byId('reveal').hidden=true
})
byId('reveal').onclick=byId('cad').onclick=()=>reveal(100)
byId('photo').onclick=()=>reveal(0)
wipe.oninput=()=>reveal(Number(wipe.value),false)
show(0)


const inspector=byId('inspector'), experiment=byId('experiment')
for(const b of document.querySelectorAll('[data-inspect]')){
 b.onclick=()=>{
  byId('sequence')?.pause()
  inspector.showModal()
  if(failed)return
  if(ready)reveal(100)
  else {pending=100;load()}
 }
}
inspector.onclose=()=>{
 interrupt()
 cancelAnimationFrame(anim)
 if(ready)stage.dispatchEvent(new Event('reset-view'))
 if(!failed)show(0)
}
for(const b of document.querySelectorAll('[data-demo]')){
 b.onclick=()=>{
  experiment.querySelector('iframe').src='lab.html?desk#'+b.dataset.demo
  experiment.showModal()
 }
}
if(experiment)experiment.onclose=()=>experiment.querySelector('iframe').src='about:blank'
for(const dialog of [inspector,experiment].filter(Boolean)){
 dialog.querySelector('.close').onclick=()=>dialog.close()
 dialog.onclick=e=>{if(e.target===dialog)dialog.close()}
}
motion.addEventListener('change',()=>{if(motion.matches){interrupt();if(ready)stage.dispatchEvent(new Event('reset-view'))}})

const menu=byId('menu-toggle')
document.addEventListener('click',e=>{
 menu.setAttribute('aria-expanded',menu.contains(e.target)&&menu.getAttribute('aria-expanded')!=='true')
})
document.addEventListener('keydown',e=>{
 if(e.key==='Escape'&&menu.getAttribute('aria-expanded')==='true'){
  menu.setAttribute('aria-expanded','false')
  menu.focus()
 }
})
if(new URLSearchParams(location.search).has('project')){
 byId('menu').querySelector('a').removeAttribute('aria-current')
 byId('menu').querySelector('[href="projects.html"]').setAttribute('aria-current','page')
}
const theme=byId('theme')
function updateTheme(){
 const dark=document.documentElement.classList.contains('dark')
 theme.querySelector('span').textContent=dark?'Dark mode':'Light mode'
 theme.setAttribute('aria-label',dark?'Switch to light mode':'Switch to dark mode')
}
theme.onclick=()=>{
 const dark=document.documentElement.classList.toggle('dark')
 try{localStorage.setItem('folio-theme',dark?'dark':'light')}catch{}
 updateTheme()
}
updateTheme()

const copy=byId('copy-email')
let feedback
copy.onclick=async e=>{
 e.stopPropagation()
 const address=document.querySelector('#contact a[href^="mailto:"]').href.slice(7)
 try{
  await navigator.clipboard.writeText(address)
  copy.textContent='Copied!'
 }catch{
  const temp=document.createElement('input')
  temp.value=address
  copy.after(temp)
  temp.select()
  if(document.execCommand('copy'))copy.textContent='Copied!'
  else window.prompt('Copy email address',address)
  temp.remove()
  copy.focus()
 }
 clearTimeout(feedback)
 feedback=setTimeout(()=>copy.textContent='Copy email',1900)
}
for(const figure of document.querySelectorAll('.comparison')){
 const buttons=figure.querySelectorAll('button')
 const photos=figure.querySelectorAll('img')
 buttons.forEach((button,i)=>button.onclick=()=>{
  buttons.forEach((item,j)=>{
   item.setAttribute('aria-pressed',i===j)
   photos[j].hidden=i!==j
  })
 })
}

// Keep the normal scroll and link behavior. Only capture a deliberate drag.
const lead=document.querySelector('.lead')
const next=byId('selected-work')
if(lead && next){
 let drag=null
 lead.addEventListener('pointerdown',event=>{
  if(!event.isPrimary || event.button!==0 || drag)return
  if(event.target.closest('input,button:not(.render),a:not(.next-screen),label,.story,.transport'))return
  drag={id:event.pointerId,x:event.clientX,y:event.clientY,top:scrollY,
   handle:!!event.target.closest('.next-screen'),distance:0}
 })
 lead.addEventListener('pointermove',event=>{
  if(event.pointerId!==drag?.id)return
  const up=drag.y-event.clientY, left=drag.x-event.clientX
  if(!drag.axis){
   if(Math.max(Math.abs(left),Math.abs(up))<9)return
   drag.axis=Math.abs(left)>Math.abs(up)?'x':'y'
   // Native vertical touch panning stays available outside the grab handle.
   if(event.pointerType==='touch' && !drag.handle && drag.axis==='y'){drag=null;return}
   lead.setPointerCapture(event.pointerId)
   lead.classList.add('dragging')
  }
  const travel=drag.axis==='x'?left:up
  drag.distance=drag.handle?Math.abs(travel):Math.max(0,travel)
  const offset=Math.min(drag.distance,next.getBoundingClientRect().top+scrollY-drag.top)
  window.scrollTo({top:drag.top+offset,behavior:'instant'})
 })
 function endDrag(event){
  if(!drag || event.pointerId!==drag.id)return
  const {axis,top,distance}=drag
  drag=null
  if(!axis)return
  lead.classList.remove('dragging')
  const behavior=motion.matches?'instant':'smooth'
  if(event.type==='pointerup' && distance>=54){
   next.scrollIntoView({block:'start',behavior})
  }else{
   window.scrollTo({top,behavior})
  }
 }
 for(const type of ['pointerup','pointercancel'])window.addEventListener(type,endDrag)
 lead.addEventListener('lostpointercapture',event=>{
  if(event.target===lead)endDrag(event)
 })
 window.addEventListener('blur',()=>{if(drag)endDrag({pointerId:drag.id})})
}

const video=byId('sequence')
if(!video||new URLSearchParams(location.search).has('project')||!video.canPlayType('video/webm; codecs="vp9"'))return
const progress=byId('progress'),play=byId('play'),transport=play.parentElement
const render=video.parentElement
let started=false
function updatePlayer(){
 const finished=!started||video.ended||video.currentTime>=video.duration
 const playing=!video.paused&&!finished
 play.setAttribute('aria-label',playing?'Pause assembly':finished?'Replay assembly':'Play assembly')
 play.querySelector('path').setAttribute('d',playing?'M5 4H10V20H5ZM14 4H19V20H14Z':'M6 4 20 12 6 20Z')
 render.classList.toggle('animating',!finished&&video.readyState>=2)
 progress.value=finished?100:Math.round(100*video.currentTime/video.duration)||0
 const phase=finished?'Assembly':progress.value<40?'Metal frame':progress.value<81?'Components':'Fasteners'
 transport.querySelector('label').textContent=phase
 progress.setAttribute('aria-valuetext',phase+', '+progress.value+'%')
 progress.style.setProperty('--pct',progress.value+'%')
}
function playFilm(){
 started=true
 if(video.ended||video.currentTime>=video.duration)video.currentTime=0
 video.play().catch(error=>{
  if(error.name==='NotAllowedError')started=false
  if(video.paused)updatePlayer()
 })
}
play.onclick=()=>video.paused?playFilm():video.pause()
progress.oninput=()=>{
 started=true
 const time=progress.valueAsNumber*video.duration/100
 video.pause()
 video.currentTime=time
 updatePlayer()
}
for(const event of ['playing','pause','timeupdate','ended','seeked'])video.addEventListener(event,updatePlayer)
video.onloadedmetadata=()=>{
 transport.hidden=false
 if(!motion.matches&&!navigator.connection?.saveData&&!inspector.open&&render.getBoundingClientRect().bottom>0)playFilm()
}
video.onerror=()=>{
 render.classList.remove('animating')
 transport.hidden=true
}
motion.addEventListener('change',()=>{
 if(motion.matches){
  video.pause()
  if(Number.isFinite(video.duration))video.currentTime=video.duration
 }
})
video.preload=motion.matches||navigator.connection?.saveData?'metadata':'auto'
video.src='src/assets/video/sprocket-assembly.webm?v=staged'
})()
