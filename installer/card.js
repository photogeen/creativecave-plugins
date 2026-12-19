import {NI,custom,zip,enc,check} from './setup.js?v=rom-check-1'
export const bytes=async f=>new Uint8Array(await f.arrayBuffer())
export const sha=async data=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',data)),x=>x.toString(16).padStart(2,'0')).join('')
const asBytes=x=>typeof x==='string'?enc.encode(x):x
export const builtin=NI+'Maschine Resources/Built-in/3.7.3/'
export const backupDir=NI+'CreativeCave Backups/'
export async function folder(handle,path,create=false){
  try{
    check(path.startsWith(NI),'Invalid root')
    for(const part of path.slice(NI.length).split('/').filter(Boolean)){
      check(!/[\\:\x00-\x1f]/.test(part)&&!['.','..'].includes(part),'Invalid path')
      handle=await handle.getDirectoryHandle(part,{create})
    }
    return handle
  }catch(e){if(!create&&e.name==='NotFoundError')return null;throw e}
}
export async function file(root,path){
  if(!root)return null
  const d=await folder(root,path.slice(0,path.lastIndexOf('/')+1))
  if(!d)return null
  try{return await (await d.getFileHandle(path.split('/').pop())).getFile()}
  catch(e){if(e.name==='NotFoundError')return null;throw e}
}
async function replace(root,path,data){
  const dir=await folder(root,path.slice(0,path.lastIndexOf('/')+1),true)
  const name=path.split('/').pop()
  if(data===null){if(await file(root,path))await dir.removeEntry(name);return}
  const dest=await dir.getFileHandle(name,{create:true})
  const stream=await dest.createWritable()
  try{await stream.write(data);await stream.close()}
  catch(e){await stream.abort().catch(()=>{});throw e}
  check(await sha(await bytes(await dest.getFile()))===await sha(data),'Verification failed · '+path)
}
export async function download(chunks,progress){
  const files=new Map()
  for(const c of chunks){
    let raw
    for(let i=0;i<3;i++){
      try{
        const r=await fetch('data/'+c.hash+'.pack',{credentials:'omit',cache:i?'reload':'default',redirect:'error'})
        check(r.ok,'HTTP '+r.status)
        raw=await bytes(r)
        check(raw.length===c.size&&await sha(raw)===c.hash,'SHA-256')
        break
      }catch(e){if(i===2)throw e;await new Promise(r=>setTimeout(r,700))}
    }
    const buf=await bytes(new Response(new Blob([raw]).stream().pipeThrough(new DecompressionStream('gzip'))))
    let off=0
    for(const [path,size,digest] of c.files){
      check(path.startsWith(NI+'VST/')||path.startsWith(custom+'pictures/'),'Invalid destination')
      const b=buf.subarray(off,off+size)
      check(b.length===size&&await sha(b)===digest,'Invalid file · '+path)
      files.set(path,b);off+=size
    }
    check(off===buf.length,'Unexpected data')
    progress(c.size)
  }
  return files
}
// Plan the complete change set before opening a single write handle.
// Private files and user-editable libraries never replace existing content.
export async function plan(root,files,remove,progress){
  const edits=[],kept=[]
  let count=0
  for(const [path,value] of files){
    const f=await file(root,path)
    const privateFile=path.startsWith(NI+'MINI-JV/')||path.includes('/Contents/Resources/')
    if(!f&&remove)continue
    if(f&&f.size>64*1024*1024)throw Error('Unexpected file size · '+path)
    const prev=f?await bytes(f):null
    const next=remove?null:asBytes(value)
    const hash=prev?await sha(prev):null
    if(remove){
      if(hash!==value){kept.push(path);continue}
    }else if(prev){
      if(hash===await sha(next))continue
      if(privateFile){kept.push(path);continue}
    }
    edits.push({path,prev,next,hash})
    if(++count%10===0)progress(count,files.size)
  }
  // Make a new instrument visible only after its resources are in place.
  edits.sort((a,b)=>(remove?-1:1)*(Number(a.path.endsWith('.so'))-Number(b.path.endsWith('.so'))))
  return {edits,kept}
}
export async function commit(root,edits,progress,onBackup){
  const originals=edits.filter(e=>e.prev)
  if(originals.length){
    const path=backupDir+new Date().toISOString().replaceAll(':','-')+'-'+crypto.randomUUID().slice(0,8)+'.zip'
    const backup=zip(Object.fromEntries(originals.map(e=>[e.path,e.prev])))
    await replace(root,path,await bytes(backup))
    onBackup(path)
  }
  const done=[]
  try{
    for(const e of edits){
      const f=await file(root,e.path)
      check((f?await sha(await bytes(f)):null)===e.hash,'File changed · '+e.path)
      done.push(e)
      await replace(root,e.path,e.next)
      progress(done.length,edits.length)
    }
  }catch(err){
    const failed=[]
    for(const e of done.reverse()){
      try{await replace(root,e.path,e.prev)}catch{failed.push(e.path)}
    }
    err.rollback=failed;throw err
  }
}
