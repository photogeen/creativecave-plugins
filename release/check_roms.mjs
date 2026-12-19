// Run with Node 22+ from the hub. No ROMs, device or network required.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {requirements,prepare,destination,checkJVExpansions} from '../installer/rom.js'
const en=(de,en)=>en
const catalog=JSON.parse(readFileSync(new URL('../installer/catalog.json',import.meta.url)))
const expected={'M-ONE':12,'D-FIFTY':3,'MINI-JV':5,'soniq-TS12':6,NODALRED2X:1}
for(const {name,needsROM} of catalog.items){
 const specs=requirements(name)
 assert.equal(needsROM,!!expected[name],name)
 assert.equal(specs.length,expected[name]||0,name)
 if(!needsROM){
  assert.deepEqual(await prepare(null,name,[],en),{})
  continue
 }
 const absent=[]
 await assert.rejects(prepare(null,name,[],en,(path,state)=>{assert.equal(state,'missing');absent.push(path)}),/Missing or invalid/)
 assert.deepEqual(absent,specs.map(s=>s.path))
 // Reject correct filenames and lengths filled with zeros, both on disk and in uploads.
 const invalid=specs.map(({path,size})=>new File([new Uint8Array(size||32768)],path.split('/').pop()||'bank.mid'))
 await assert.rejects(prepare(null,name,invalid,en),/Missing or invalid/)
 const card=prefix=>({
   getDirectoryHandle:async part=>card(prefix+part+'/'),
   async *values(){
     for(const [i,spec] of specs.entries()){
       if(!(destination(name)+spec.path).startsWith(prefix))continue
       const f=invalid[i]
       yield {kind:'file',name:f.name,getFile:async()=>f}
     }
   }
 })
 await assert.rejects(prepare(card('Native Instruments/'),name,[],en),/Missing or invalid/)
}
assert.equal(catalog.items.filter(i=>i.needsROM).length,Object.keys(expected).length)
console.log('ROM requirements, empty inputs, corrupt uploads and SD files verified')

// Both historical desktop imports and browser imports must update in place.
const rows=Array.from({length:23},()=>['Unavailable'])
rows[3]=['Pop']
const expansions=(...names)=>({
 getDirectoryHandle:async()=>expansions(...names),
 async *values(){
  for(const name of names)yield {kind:'file',name,getFile:async()=>({name,size:8388608})}
 }
})
for(const name of ['SR-JV80-01.bin','SR-JV80-01_Pop.bin','SR-JV80-01 Pop - CS 0x3F1CF705.BIN']){
 await checkJVExpansions(expansions(name),rows,en)
}
await assert.rejects(checkJVExpansions(expansions('SR-JV80-10.bin'),rows,en),/missing/)
await assert.rejects(checkJVExpansions(expansions('SR-JV80-01.bin','SR-JV80-01_Pop.bin'),rows,en),/Multiple/)
console.log('MINI-JV legacy, compact, sparse and duplicate expansion names verified')
