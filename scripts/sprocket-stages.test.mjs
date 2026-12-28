import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {presentationModel} from './sprocket-stages.mjs'

const source=readFileSync(new URL('../src/assets/models/SprocketRobot.glb',import.meta.url))
const decode=b=>JSON.parse(b.subarray(20,20+b.readUInt32LE(12)))
const {nodes}=decode(presentationModel(source))
const parts=nodes[0].children.map(i=>nodes[i])

test('the upright and both lower plates have matching opposite-side instances',()=>{
  for(const id of [511,583,1045]){
    const original=nodes[id]
    const [x,y,z]=original.translation
    const twin=parts.find(n=>n.translation[0]===-x&&nodes[n.children[0]].mesh===nodes[original.children[0]].mesh&&
      (id===511||n.translation[1]===y&&n.translation[2]===z))
    assert.deepEqual(twin.scale,[-1,1,1])
    if(id===511){
      // Rear shaft is inclined. The upright bores must follow its axis.
      const {rotation:[a,b,c,d],translation:base}=nodes[649]
      const axis=[2*(a*c+b*d),2*(b*c-a*d),1-2*(a*a+b*b)]
      for(const {translation:[u,v,w]} of [original,twin]){
        const t=(Math.sign(u)*.12664-base[0])/axis[0]
        assert.ok(Math.abs(v+.3556-base[1]-axis[1]*t)<1e-6)
        assert.ok(Math.abs(w-.00635-base[2]-axis[2]*t)<1e-6)
      }
    }
    assert.equal(twin.extras.start,original.extras.start)
  }
})
test('rear arm tips meet their standoffs',()=>{
  for(const [a,b] of [[319,969],[639,331]]){
    const [x,y,z,w]=nodes[a].rotation
    const [i,j,k,l]=nodes[b].rotation
    const shaft=[1-2*(y*y+z*z),2*(x*y+w*z),2*(x*z-w*y)]
    const post=[2*(i*j-l*k),1-2*(i*i+k*k),2*(j*k+l*i)]
    const gap=shaft.map((v,d)=>nodes[a].translation[d]-.1524*v-(nodes[b].translation[d]+.06985*post[d]))
    assert.ok(Math.hypot(...gap)<1e-6)
  }
})
test('all parts have a cue, frame precedes mechanisms, and screws finish last',()=>{
  const frames=[],components=[],fixings=[]
  for(const n of parts){
    const {start,end,offset}=n.extras
    assert.ok(start>=0 && end>start && end<=1 && offset.length===3 && offset.every(Number.isFinite))
    if(/aluminum/i.test(n.name))frames.push(end)
    if(/motor|gear|sprocket|wheel|chain|conveyor/i.test(n.name)||n.extras.plate)components.push({start,end})
    if(/screw|nut|washer|collar/i.test(n.name)&&!/retainer with bearing/i.test(n.name))fixings.push(start)
  }
  assert.ok(frames.length && components.length && fixings.length)
  assert.ok(Math.max(...frames)<Math.min(...components.map(c=>c.start)))
  assert.ok(Math.max(...components.map(c=>c.end))<Math.min(...fixings))
  assert.equal(parts.filter(n=>n.extras.plate).length,4)
})

test('supports, drivetrain, intake and chains assemble in order',()=>{
  const cue=id=>nodes[id].extras
  const before=(a,b)=>assert.ok(cue(a).end<=cue(b).start,a+' before '+b)
  before(923,511) // rear crossmember before upright
  before(511,649) // upright before rear axle
  before(37,547) // bearing before its axle
  for(const n of parts.filter(n=>/retainer with bearing/i.test(n.name))){
    assert.ok(n.extras.end<cue(547).start)
  }
  for(const [a,b] of [[319,969],[639,331],[107,1071],[417,819],[103,909],[139,869],[737,869]]){
    assert.deepEqual(cue(a),cue(b))
  }
  const belts=parts.filter(n=>/conveyor|base-link|high strength chain/i.test(n.name))
  assert.equal(belts.length,51)
  for(const n of belts){
    assert.deepEqual(n.extras,belts[0].extras)
    assert.ok(n.extras.start>=cue(963).end)
    assert.ok(n.extras.end<cue(597).start)
  }
})

test('added screws face outward and their matching nuts share a bore',()=>{
  const screws=parts.filter(n=>n.extras.turn)
  const additions=screws.filter(n=>n.extras.joint)
  assert.equal(new Set(additions.map(n=>n.extras.joint)).size,30)
  assert.equal(additions.length,30)
  assert.equal(parts.filter(n=>n.extras.joint&&!n.extras.turn).length,16)
  const axis=({rotation:[x,y,z,w]=[0,0,0,1]})=>[2*(x*y-z*w),1-2*(x*x+z*z),2*(y*z+x*w)]
  for(const n of screws){
    assert.ok(n.extras.start>=.825)
    const normal=axis(n)
    assert.ok(normal.every((v,i)=>Math.abs(v*.046-n.extras.offset[i])<1e-7))
    if(!n.extras.joint)continue
    const nut=parts.find(p=>p!==n&&p.extras.joint===n.extras.joint)
    if(!nut)continue
    const gap=n.translation.map((v,i)=>v-nut.translation[i])
    const length=Math.hypot(...gap)
    assert.ok(length>.003&&length<.01)
    assert.ok(normal.every((v,i)=>Math.abs(v*length-gap[i])<1e-7&&Math.abs(v+axis(nut)[i])<1e-7))
    assert.ok(nut.extras.end<=n.extras.start)
  }
})
