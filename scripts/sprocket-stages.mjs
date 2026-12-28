// Produce a display-only assembly from the Onshape export. The original GLB,
// including its mesh buffers and the engineering record, stays untouched.
import assert from 'node:assert/strict'

function rotate([x,y,z,w]=[0,0,0,1],[a,b,c]) {
  const u=2*(y*c-z*b),v=2*(z*a-x*c),t=2*(x*b-y*a)
  return [a+w*u+y*t-z*v,b+w*v+z*u-x*t,c+w*t+x*v-y*u]
}
const plus=(a,b)=>a.map((n,i)=>n+b[i])
const times=(a,s)=>a.map(n=>n*s)
const along=(n,v)=>plus(n.translation,rotate(n.rotation,v))

// One normalized timeline for the WebGL viewer and Blender film.
// Offsets are in the occurrence's parent space (glTF, metres, Y up).
function stage(n,[x,y,z],mesh) {
  const side=Math.sign(x)||1
  const cue=(start,end,offset)=>({start,end,offset})
  const lift=(a,b,d)=>cue(a,b,[0,d,0])
  const pair=(a,b,d)=>cue(a,b,[side*d,0,0])
  // Keep both sides in step. Build the ladder frame from its inner rails out.
  switch(mesh){
    case 42113:return pair(0,.07,.055)
    case 70193:return lift(.04,.11,.059)
    case 3625:return Math.abs(x)>.1?pair(.05,.12,.069):lift(.09,.15,.062)
    case 40:case 262:case 55032:return lift(.115,.175,.045)
    case 49890:return lift(.145,.218,.068)
    case 25795:case 21287:return pair(.15,.217,.045)
    case 67048:return lift(.19,.255,.08)
    case 54913:case 58458:return pair(.215,.275,.054)
    case 49616:return lift(.24,.295,.042)
    case 7266:if(y<0)return lift(.073,.125,y<-.04?-.027:.028)
      break
    case 3590:return lift(.11,.17,.036)
  }
  // The two front pillow blocks ride on the moving linkage.
  if(mesh===15146&&y>.1)return cue(.505,.568,[0,.022,.051])
  // Fit chassis bearings (including captive nut retainers) before the drive.
  if([677,21673,15146,21976].includes(mesh))return y<-.05?lift(.3,.35,-.032):pair(.3,.35,.038)
  if(/screw/i.test(n.name)){
    const start=y<-.023?.825:y<.015?.855:y<.17?.885:.915
    // Local +Y points out of the screw head. Wind in over the last few mm.
    return {...cue(start,start+.082,times(rotate(n.rotation,[0,1,0]),.046)),turn:Math.PI*3}
  }
  if(/nut|washer|collar/i.test(n.name)){
    const axis=rotate(n.rotation,/nut/i.test(n.name)?[0,1,0]:[0,0,1])
    const outward=axis.reduce((s,v,i)=>s+v*[x,y-.14,z][i],0)
    const start=y<0?.767:.785
    return cue(start,start+.055,times(axis,(n.extras?.joint||outward>=0?1:-1)*.022))
  }
  // Keep the arm tips with their shafts, and raise the front linkage as
  // a unit so the crossbars never hang unsupported above the intake.
  if(mesh===42093||(mesh===22031&&Math.abs(x)>.2))return pair(.535,.597,.061)
  if((/standoff/i.test(n.name)&&z>.1&&y>.09)||mesh===10294||mesh===68658||mesh===68709)
    return cue(.505,.568,[0,.022,.051])
  // Raise the drive modules into their bays from below, then insert axles.
  switch(mesh){
    case 15467:case 43896:case 58986:case 3596:case 7286:return lift(.345,.41,-.074)
    case 10633:return pair(.325,.39,-.056)
    case 14322:case 25727:case 42072:case 50565:return lift(.35,.41,-.041)
    case 0:case 50551:case 58966:case 25753:return pair(.398,.45,.063)
    case 50599:return lift(.445,.5,y<-.03?-.038:.039)
    case 29440:case 55324:return lift(.45,.515,.061)
    case 22095:return pair(.453,.515,-.046)
    case 10266:case 43511:return pair(.505,.568,.053)
    case 50493:case 49884:return cue(.47,.535,[0,0,.059])
    case 70173:case 22081:case 68695:
      return cue(.535,.597,[.078,0,0])
    // Bring in the three full conveyor loops with their attached fins.
    case 112:case 496:case 50701:return cue(.625,.692,[0,.048,.051])
    case 9202:case 47280:return pair(.6,.662,.041)
    case 5304:case 48472:case 68729:return pair(.655,.714,.046)
    case 54883:case 70131:return pair(.69,.753,.064)
    case 54893:case 22051:return cue(.682,.747,[0,0,.057])
    case 50662:return lift(.7,.76,.049)
    case 43413:return lift(.91,.988,.058) // game piece
  }
  if(/standoff/i.test(n.name))return y<.07?lift(.297,.35,.042):lift(.34,.411,.043)
  if(y<.012)return lift(.345,.41,-.074)
  if(y<.1)return cue(.47,.535,[0,0,.059])
  return lift(.481,.545,.05)
}

// Head seats in mm, measured on the display assembly. Reuse the actual
// #8-32 CAD meshes. A joint without a grip threads directly into a standoff.
function dressJoints(part,duplicate){
  const short=part(429,43838),medium=part(133,14285),long=part(17,162)
  const lock=part(3,14),hex=part(75,8550)
  const up=[0,1,0],down=[0,-1,0]
  function mount(template,seat,[x,y,z],joint){
    const n=duplicate(template)
    n.translation=times(seat,.001)
    n.rotation=y===-1?[1,0,0,0]:[z,0,-x,1+y].map(v=>v/Math.sqrt(2+2*y))
    n.extras={joint}
  }
  function bolt(seat,axis,screw,grip,nut=lock){
    const joint=seat.join(',')
    mount(screw,seat,axis,joint)
    if(grip)mount(nut,plus(seat,times(axis,-grip-(nut===hex?1.55:0))),times(axis,-1),joint)
  }
  for(const side of [-1,1]){
    const inner=side<0?-133.29:133.41,outer=side<0?-184.09:184.05
    for(const z of [-166.6,-179.3])bolt([inner,-18.93,z],up,medium,3.15)
    for(const z of [112.8,150.9]){
      bolt([outer,-49.08,z],down,long,4.75)
      // The top right front hole already carries a collar.
      if(z!==150.9||side<0)bolt([outer,-17.33,z],up,long,4.75)
    }
    for(const z of [62,87.4])bolt([inner,-64.975,z],down,long)
    bolt([inner,-44.33,62],up,short)
    bolt([side<0?-140.91:141.03,-33.21,30.25],[side,0,0],long,7.92,hex)
  }
  bolt([-133.29,-49.08,125.5],down,medium)
  bolt([-133.29,-17.33,125.5],up,medium)
  for(const z of [112.8,138.2]){
    bolt([-133.45,-3.045,z],up,short)
    bolt([-133.45,z===112.8?-22.08:-20.505,z],down,short)
  }
  bolt([92.66,135.38,-97.2],[1,0,0],short)
  bolt([-87.47,135.47,-97.37],[-1,0,0],short)
  bolt([6.41,-4.33,-34.94],[0,0,-1],medium,3.35)
  bolt([57.63,-4.4,-153.90],[1,0,0],medium,3.35)
  bolt([5.99,-17.10,-153.90],[-1,0,0],medium,3.35)
}

export function presentationModel(source) {
  const length=source.readUInt32LE(12)
  const g=JSON.parse(source.subarray(20,20+length))
  const {nodes}=g,ids=nodes[0].children
  // Blender also imports detached nodes. Drop the unused sizing envelope.
  assert(!ids.includes(521) && nodes[522].mesh===75)
  delete nodes[522].mesh
  function part(id,mesh){
    const n=nodes[id]
    assert.equal(g.meshes[nodes[n.children[0]].mesh].name,'mesh'+mesh+'_mesh','Unexpected Sprocket export at '+id)
    return n
  }
  function duplicate(node){
    const copy=structuredClone(node)
    copy.children=[nodes.push(structuredClone(nodes[node.children[0]]))-1]
    ids.push(nodes.push(copy)-1)
    return copy
  }
  function mirror(node){
    const other=duplicate(node)
    const [x,y,z,w]=node.rotation
    other.translation[0]*=-1
    other.rotation=[x,-y,-z,w]
    other.scale=[-1,1,1]
    return other
  }

  part(931,54883).translation[0]-=.00654275 // clear the adjacent side sheet
  for(const id of [583,1045]){
    const plate=part(id,50599)
    plate.extras={plate:true}
    mirror(plate)
  }
  const right=part(511,49890),left=mirror(right)
  const axle=part(649,22081)
  const axis=rotate(axle.rotation,[0,0,1])
  // Seat both uprights on the rear crossmember. Match their second top
  // holes to the slightly inclined axle. Sleeve its short end using existing
  // half- and eighth-inch spacer geometry instead of stretching the shaft.
  for(const upright of [left,right]){
    const sign=Math.sign(upright.translation[0])
    const at=x=>plus(axle.translation,times(axis,(x-axle.translation[0])/axis[0]))
    const bore=at(sign*.12664)
    upright.translation[1]=bore[1]-.3556
    upright.translation[2]=bore[2]+.00635
    for(const [id,mesh,d] of [[9,106,0],[45,3619,.0127]]){
      const spacer=duplicate(part(id,mesh))
      spacer.translation=at(sign*(.12664-d))
      spacer.rotation=sign>0?axle.rotation:[axle.rotation[2],axle.rotation[3],-axle.rotation[0],-axle.rotation[1]]
    }
  }
  // Close the visible gaps at both upper shaft/standoff joints.
  for(const [a,b] of [[319,969],[639,331]]){
    const shaft=part(a,42093),post=part(b,22031)
    const end=along(shaft,[-.1524,0,0])
    post.translation=plus(end,rotate(post.rotation,[0,-.06985,0]))
  }

  // The export has two overlapping instances of the same right omni wheel.
  part(339,15467)
  assert(ids.includes(339))
  ids.splice(ids.indexOf(339),1)
  delete nodes[nodes[339].children[0]].mesh
  dressJoints(part,duplicate)
  for(const id of ids){
    const n=nodes[id]
    const mesh=g.meshes[nodes[n.children[0]].mesh]
    const bounds=mesh.primitives.map(p=>g.accessors[p.attributes.POSITION])
    const mid=[0,1,2].map(k=>(Math.min(...bounds.map(b=>b.min[k]))+Math.max(...bounds.map(b=>b.max[k])))/2)
    const center=along(n,mid.map((v,i)=>v*(n.scale?.[i]??1)))
    n.extras={...n.extras,...stage(n,center,Number(mesh.name.slice(4,-5)))}
  }
  const json=Buffer.from(JSON.stringify(g))
  const pad=Buffer.alloc((4-json.length%4)%4,32)
  const out=Buffer.concat([source.subarray(0,20),json,pad,source.subarray(20+length)])
  out.writeUInt32LE(out.length,8)
  out.writeUInt32LE(json.length+pad.length,12)
  return out
}
