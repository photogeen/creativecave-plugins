// Run with Node 22+. Uses only public installer assets and in-memory files.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {inspectPlugin,inspectPanel,compare} from '../installer/versions.js'
import {custom,assets} from '../installer/setup.js'
import {sha} from '../installer/card.js'
const read=p=>readFileSync(new URL('../installer/'+p,import.meta.url))
const {items,panel}=JSON.parse(read('catalog.json'))
function card(files,prefix='Native Instruments/'){
 return {
  getDirectoryHandle:async d=>card(files,prefix+d+'/'),
  getFileHandle:async n=>{
    if(!(prefix+n in files))throw new DOMException('missing','NotFoundError')
    return {getFile:async()=>new File([files[prefix+n]],n)}
  }
 }
}
assert(compare('0.1.10','0.1.9')>0)
for(const i of items){
 assert.equal((await inspectPlugin(null,i)).state,'new')
 const files={}
 for(const c of i.chunks){
   if(!c.files.some(([p])=>p===i.binary||p.endsWith('/MST_artwork_v2.png')))continue
   const raw=gunzipSync(read('data/'+c.hash+'.pack'))
   let offset=0
   for(const [path,size] of c.files){
     if(path===i.binary||path.endsWith('/MST_artwork_v2.png'))files[path]=raw.subarray(offset,offset+size)
     offset+=size
   }
 }
 const found=await inspectPlugin(card(files),i)
 assert.equal(found.state,'current',i.name)
 assert(found.installed.split(' / ').includes(i.version))
 const older=new Uint8Array([1,2,3])
 const prev={...i,releases:{...i.releases,'0.0.1':{binary:await sha(older)}}}
 assert.equal((await inspectPlugin(card({[i.binary]:older}),prev)).state,'update')
 assert.equal((await inspectPlugin(card({[i.binary]:older}),i)).state,'custom')
}
const elf=new Uint8Array(100)
elf.set([127,69,76,70,2,1])
elf[18]=62
elf.set(new TextEncoder().encode('CreativeCave99.0.0VST 3'),32)
assert.equal((await inspectPlugin(card({[items[0].binary]:elf}),items[0])).state,'newer')
const actual=await inspectPanel(card({
 [custom+'Scripts/Maschine/MaschineMH1071/Pages/PanelPage.lua']:assets.lua.replace('__LOCAL_CATALOG__','{{"Example"}}'),
 [custom+'stylesheets/Maschine/HW/MaschineMH1071/PanelPage.txt']:assets.css
}),panel)
assert.equal(actual.state,'current')
console.log(items.length,'instruments, update detection, unknown builds, newer builds and personalized PANEL verified')
