import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {DRACOLoader} from 'three/addons/loaders/DRACOLoader.js'
import model from '../assets/models/SprocketRobot.glb'
import decoder from '../vendor/model-viewer/draco/draco_decoder.js'
const stage=document.querySelector('#stage'),slider=document.querySelector('#explode')
const hint=document.querySelector('#hint'),film=document.querySelector('#film')
async function setup(){
 const renderer=new T.WebGLRenderer({alpha:true,antialias:true})
 renderer.setPixelRatio(Math.min(1.8,Math.max(1,devicePixelRatio)))
 const loader=new DRACOLoader().setDecoderConfig({type:'js'})
 loader._loadLibrary=async()=>decoder
 const {scene:cad}=await new GLTFLoader().setDRACOLoader(loader).loadAsync(model)
 loader.dispose()
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(34,1,.01,50)
 const parts=[],finishes=new Set()
 const bounds=new T.Box3().setFromObject(cad),center=bounds.getCenter(new T.Vector3())
 const size=bounds.getSize(new T.Vector3())
 cad.traverse(m=>{
  // Move the whole CAD occurrence, including all its material primitives.
  if(m.userData.offset){
   const {start,end,offset}=m.userData
   parts.push({m,origin:m.position.clone(),start,end,offset:new T.Vector3(...offset)})
  }
  if(!m.isMesh)return
  // Match the studio render while keeping the source CAD and build photos intact.
  if(!finishes.has(m.material)){
   finishes.add(m.material)
   const {r,g}=m.material.color
   const red=r>.16&&r>g*1.5
   m.material.color.setHex(red?0xcc0917:r<.15?0x1b1b1e:0x39393c)
   m.material.metalness=red ? .12 : .42
   m.material.roughness=red ? .36 : .31
  }
 })
 cad.position.sub(center)
 const pivot=new T.Group()
 pivot.add(cad);pivot.scale.setScalar(2/Math.max(...size.toArray()))
 scene.add(pivot,new T.HemisphereLight(0xffffff,0xdadadd,2.6))
 const rim=new T.DirectionalLight(0xfff8f5,4)
 rim.position.set(-3,2,-2);scene.add(rim)
 const light=new T.DirectionalLight(0xffffff,3)
 light.position.set(4,6,2);scene.add(light)
 stage.querySelector('img').replaceWith(renderer.domElement)
 hint.textContent='Drag to rotate'
 const inline=!!document.querySelector("#wipe")
 let yaw=inline ? .82 : .6,drag,start=0,job,progress=null,paused=false
 const ease=t=>t*t*t*(10+t*(-15+6*t))
 function render(){
  const x=+slider.value/100;slider.style.setProperty('--value',slider.value+'%')
  for(const {m,origin,offset,start,end} of parts){
   m.visible=progress===null||progress>=start
   const travel=progress===null?x:1-ease(T.MathUtils.clamp((progress-start)/(end-start),0,1))
   m.position.copy(origin).addScaledVector(offset,travel)
  }
  pivot.rotation.y=yaw
  camera.position.set(0,inline?2.2:1.68,4.32).multiplyScalar(progress===null?1+.35*x:1+.18*(1-ease(progress)))
  camera.lookAt(0,0,0)
  renderer.render(scene,camera)
 }
 function halt(){
  cancelAnimationFrame(job);paused=false;progress=null
  film.classList.remove('playing');film.textContent='Replay assembly'
  hint.textContent='Drag to rotate'
 }
 function tick(now){
  if(stage.offsetWidth===0){halt();return}
  progress=T.MathUtils.clamp((now-start)/6500,0,1)
  hint.textContent=progress<.4?'1 / 3   Metal frame':progress<.81?'2 / 3   Components':'3 / 3   Fasteners'
  render()
  if(progress<1)job=requestAnimationFrame(tick)
  else halt()
 }
 film.onclick=()=>{
  cancelAnimationFrame(job)
  if(progress!==null&&!paused){
   paused=true;film.textContent='Resume';return
  }
  slider.value=0;progress=progress??0
  start=performance.now()-progress*6500;paused=false
  film.classList.add('playing');film.textContent='Pause';job=requestAnimationFrame(tick)
 }
 slider.oninput=()=>{halt();render()}
 stage.onpointerdown=e=>{
  if(progress!==null&&!paused)film.click()
  else cancelAnimationFrame(job)
  drag=e.clientX;stage.setPointerCapture(e.pointerId)
 }
 stage.onpointermove=e=>{if(drag!=null){yaw+=(e.clientX-drag)*.012;drag=e.clientX;render()}}
 stage.onlostpointercapture=()=>drag=null
 new ResizeObserver(()=>{
  if(!stage.clientWidth)return
  camera.aspect=stage.clientWidth/stage.clientHeight;camera.updateProjectionMatrix()
  renderer.setSize(stage.clientWidth,stage.clientHeight,false);render()
 }).observe(stage)
 if(inline){
  stage.addEventListener('reset-view',()=>{halt();yaw=.82;slider.value=0;render()})
  stage.addEventListener('intro-turn',()=>{
   const start=performance.now()
   function sweep(now){
    const t=Math.min(1,(now-start)/1700)
    yaw=.82-.48*(1-Math.cos(Math.PI*t))
    render()
    if(t<1)job=requestAnimationFrame(sweep)
   }
   job=requestAnimationFrame(sweep)
  })
  stage.dispatchEvent(new Event('cad-ready'))
 }else if(!matchMedia('(prefers-reduced-motion:reduce)').matches)film.click()
}
setup().catch(()=>{stage.dispatchEvent(new Event('cad-error'));hint.textContent='CAD preview unavailable';slider.disabled=film.disabled=true})
