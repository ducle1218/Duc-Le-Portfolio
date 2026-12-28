"""Offline Sprocket studio render, Blender 5.3 with OptiX and the shared asset library.
node scripts/build-assembly.mjs --export sequence.glb
blender -b --python-exit-code 1 -P scripts/render-assembly.py -- sequence.glb frames
Use frame216.webp for the poster. Encode both sizes from the same source.
ffmpeg -framerate 24 -i frames/frame%03d.webp -frames:v 216 -vf format=yuva420p -c:v libvpx-vp9 -b:v 0 -crf 29 -row-mt 1 -threads 8 -cpu-used 3 -auto-alt-ref 0 sprocket-assembly-hd.webm
ffmpeg -framerate 24 -i frames/frame%03d.webp -frames:v 216 -vf scale=900:900:flags=lanczos,format=yuva420p -c:v libvpx-vp9 -b:v 0 -crf 29 -row-mt 1 -threads 8 -cpu-used 3 -auto-alt-ref 0 sprocket-assembly.webm
"""
import bpy,sys,os,math
from mathutils import Vector,Quaternion
from pathlib import Path
sys.path.insert(0,str(Path(os.environ['ASSET_LIBRARY_DIR'])/'tools'))
from asset_lib import AssetLibrary

model,output,*frames=sys.argv[sys.argv.index('--')+1:]
px,samples,yaw,pitch,roll=1560,8,-43,27,0
bpy.ops.wm.read_factory_settings(use_empty=True)
s=bpy.context.scene
bpy.ops.import_scene.gltf(filepath=str(Path(model).resolve()))

bpy.context.view_layer.update()
obs=[o for o in s.objects if o.type=='MESH']
corners=[o.matrix_world@Vector(v) for o in obs for v in o.bound_box]
dims=[(min(v[i] for v in corners),max(v[i] for v in corners)) for i in range(3)]
c=Vector([sum(x)/2 for x in dims])
print('geometry',len(obs),dims,flush=True)
for m in bpy.data.materials:
 if not m.node_tree:continue
 shader=m.node_tree.nodes.get('Principled BSDF')
 if not shader:continue
 a=shader.inputs
 r,g,b,_=a['Base Color'].default_value
 if r>g*1.5 and r>.16:
  a['Base Color'].default_value=(.55,.004,.009,1)
  a['Metallic'].default_value=.38
  a['Roughness'].default_value=.29
 else:
  k=.016 if r<.15 else .055
  a['Base Color'].default_value=(k*.98,k*.99,k,1)
  a['Metallic'].default_value=.69 if r>.15 else .34
  a['Roughness'].default_value=.29
graphite=AssetLibrary().append_material('brushed-graphite')
for o in obs:
 if 'spacer' in o.parent.name.lower() and o.data.materials:o.data.materials[0]=graphite
s.world=bpy.data.worlds.new('World')
s.world.color=(.08,.08,.08)
s.render.engine='CYCLES'
s.cycles.samples=int(samples)
s.cycles.use_denoising=True
s.cycles.max_bounces=5
pref=bpy.context.preferences.addons['cycles'].preferences
pref.compute_device_type='OPTIX'
pref.get_devices()
for d in pref.devices:
 d.use=d.type=='OPTIX'
 if d.use:s.cycles.device='GPU'
s.render.film_transparent=True
s.render.resolution_x=s.render.resolution_y=int(px)
s.render.resolution_percentage=100
s.view_settings.look='AgX - High Contrast'
s.render.image_settings.file_format='WEBP'
s.render.image_settings.color_mode='RGBA'
s.render.image_settings.quality=95

bpy.ops.object.camera_add()
cam=s.camera=bpy.context.object
a=math.radians(float(yaw));p=math.radians(float(pitch))
look=Vector((-math.sin(a)*math.cos(p),-math.cos(a)*math.cos(p),math.sin(p)))
cam.location=c+look*1.42
cam.rotation_euler=(-look).to_track_quat('-Z','Y').to_euler()
cam.rotation_euler.rotate_axis('Z',math.radians(float(roll)))
cam.data.lens=64
def light(offset,power,w,h,rgb):
 pos=cam.rotation_euler.to_matrix()@Vector(offset)
 bpy.ops.object.light_add(type='AREA',location=c+pos)
 o=bpy.context.object
 o.rotation_euler=(-pos).to_track_quat('-Z','Y').to_euler()
 o.data.energy=power;o.data.shape='RECTANGLE';o.data.size=w;o.data.size_y=h;o.data.color=rgb
light((-.63,.72,.41),22,.30,.77,(.96,.97,1))
light((.45,.34,-.56),50,.22,.78,(.94,.96,1))
light((-.45,-.21,-.42),30,.13,.48,(1,.92,.90))
light((.65,-.33,.52),10,.30,.52,(1,.98,.97))
light((0,.73,-.1),24,.54,.16,(1,.99,.98))
light((-.15,-.32,.65),6,.72,.23,(1,1,1))
# Imported GLB extras carry the same timing and travel used by the live viewer.
parts={}
for ob in obs:
 parent=ob
 while parent and 'offset' not in parent:parent=parent.parent
 assert parent,ob.name
 if parent not in parts:
  x,y,z=parent['offset']
  parts[parent]=(parent.location.copy(),Vector((x,-z,y)),parent['start'],parent['end'],[])
 parts[parent][-1].append(ob)
assert len(parts)>562,len(parts)
spins={o:o.rotation_quaternion.copy() for o in parts if 'turn' in o}
assert spins and all(o.rotation_mode=='QUATERNION' for o in spins)
print('Assembly groups',len(parts),flush=True)
# A very short dissolve at each cue keeps the next group legible.
materials={}
for parent,(_,_,start,end,objects) in parts.items():
 for ob in objects:
  for slot in ob.material_slots:
   source=slot.material
   if not source:continue
   key=(source,start)
   if key not in materials:materials[key]=source.copy()
   slot.link='OBJECT'
   slot.material=materials[key]
def ease(t):
 t=min(1,max(0,t))
 return t*t*t*(10+t*(-15+6*t))
s.render.use_persistent_data=True
s.cycles.denoiser='OPTIX'
folder=Path(output).resolve()
folder.mkdir(exist_ok=True)
count=217
previews=[216,0,25,48,69,100,129,147,165,192,205]
# Optionally render a half-open range for a retimed group of parts.
order=range(*map(int,frames)) if frames else previews+[i for i in range(count) if i not in previews]
for frame in order:
 t=frame/(count-1)
 for (source,start),mat in materials.items():
  bs=mat.node_tree.nodes.get('Principled BSDF')
  if bs:bs.inputs['Alpha'].default_value=ease((t-start)/.022) if start else 1
 for parent,(origin,dist,start,end,objects) in parts.items():
  for ob in objects:ob.hide_render=t<start
  progress=(t-start)/(end-start)
  parent.location=origin+dist*(1-ease(progress))
  if parent in spins:
   parent.rotation_quaternion=spins[parent] @ Quaternion((0,0,1),parent['turn']*(1-ease((progress-.42)/.58)))
 # Start slightly above the base and follow the frame as it grows.
 build=ease((t-.068)/.194)
 target=c-Vector((0,0,.137*(1-build)))
 ang=a+.19*(1-ease(t))
 elev=p+.34*(1-build)
 v=Vector((-math.sin(ang)*math.cos(elev),-math.cos(ang)*math.cos(elev),math.sin(elev)))
 cam.location=target+v*(1.34+.29*(1-ease((t-.65)/.345)))
 cam.rotation_euler=(-v).to_track_quat('-Z','Y').to_euler()
 s.cycles.samples=16 if frame==count-1 else int(samples)
 s.render.filepath=str(folder/f'frame{frame:03d}.webp')
 bpy.ops.render.render(write_still=True)
 print('Frame',frame,flush=True)
