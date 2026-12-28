// Run with esbuild and three installed. The same presentationModel output
// can be written to a temporary GLB for the Blender film using --export.
import {readFile,writeFile} from 'node:fs/promises'
import {fileURLToPath} from 'node:url'
import {createRequire} from 'node:module'
import {delimiter} from 'node:path'
import {presentationModel} from './sprocket-stages.mjs'

const root=fileURLToPath(new URL('../',import.meta.url))
const bytes=presentationModel(await readFile(root+'src/assets/models/SprocketRobot.glb'))
if(process.argv[2]==='--export'){
  await writeFile(process.argv[3],bytes,{flag:'wx'})
}else{
  const {build}=createRequire(import.meta.url)('esbuild')
  await build({
    absWorkingDir:root,
    nodePaths:process.env.NODE_PATH?.split(delimiter),
    entryPoints:['src/scripts/assembly.js'],
    bundle:true,format:'iife',minify:true,legalComments:'eof',
    plugins:[{name:'sprocket',setup(builder){
      builder.onLoad({filter:/SprocketRobot\.glb$/},()=>({contents:bytes,loader:'dataurl'}))
      builder.onLoad({filter:/draco_decoder\.js$/},async ({path})=>({contents:await readFile(path,'utf8'),loader:'text'}))
    }}],
    outfile:'src/scripts/assembly.bundle.js'
  })
}
