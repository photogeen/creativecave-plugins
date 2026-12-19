import {NI,romRoot,crc,check,text,assemble} from './setup.js?v=versions-1'
import {file,folder,bytes,sha} from './card.js?v=versions-1'
const limit=260*1024*1024
// Process only recognized data in memory. Never use ZIP paths as SD paths.
export async function unpack(inputs){
  const files=new Map()
  let total=0
  function add(f){
    if(!/\.(bin|syx|mid|midi|txt|bnk|pcb|gz|low)$/i.test(f.name)||f.name.startsWith('.'))return
    check((total+=f.size)<=limit,'Max. 260 MiB')
    const key=f.name.toLowerCase()
    if(['readme.txt','nl2soundcards.txt'].includes(key))return
    check(!files.has(key),'Duplicate · '+f.name)
    files.set(key,f)
  }
  for(const input of inputs){
    if(!/\.zip$/i.test(input.name)){add(input);continue}
    check(input.size<=limit,'Max. 260 MiB')
    const buf=await bytes(input),v=new DataView(buf.buffer)
    const u=i=>v.getUint16(i,true),n=i=>v.getUint32(i,true)
    let e=buf.length-22
    while(e>=0&&e>buf.length-65558&&n(e)!==0x06054b50)e--
    check(e>=0&&n(e)===0x06054b50&&u(e+10)<4096,'Invalid ZIP')
    let p=n(e+16)
    for(let j=0;j<u(e+10);j++){
      check(n(p)===0x02014b50,'Invalid ZIP entry')
      const q=p
      const path=text.decode(buf.subarray(p+46,p+46+u(p+28)))
      const name=path.split('/').pop()
      p+=46+u(q+28)+u(q+30)+u(q+32)
      if(!/\.(bin|syx|mid|midi|txt|bnk|pcb|gz|low)$/i.test(name)||name.startsWith('.')||path.includes('__MACOSX'))continue
      const h=n(q+42),start=h+30+u(h+26)+u(h+28),size=n(q+24)
      check(n(h)===0x04034b50&&!(u(q+8)&1)&&[0,8].includes(u(q+10))&&size<=16*1024*1024&&total+size<=limit,'Unsupported ZIP · '+name)
      let data=buf.subarray(start,start+n(q+20))
      if(u(q+10)===8){
        const stream=new Blob([data]).stream().pipeThrough(new DecompressionStream('deflate-raw'))
        data=new Uint8Array(size);let offset=0
        for await(const part of stream){check(offset+part.length<=size,'ZIP size');data.set(part,offset);offset+=part.length}
        check(offset===size,'ZIP size')
      }
      check(data.length===size&&crc(data)===n(q+16),'ZIP checksum · '+name)
      add(new File([data],name))
    }
  }
  return files
}
const base=name=>NI+'VST/'+name+'.vst3/Contents/Resources/'
const board={'u201.bin':0x19fc1c37,'u202.bin':0xbb272f7e,'u203.bin':0x65eb825d,'u204.bin':0xff8d6307,'plus+1_lsb.bin':0x13a2add2,'plus+1_msb.bin':0xce6d8473,'plus+1_prog_card.bin':0xc31b3bce}
async function existing(root,path){
  const arr=[]
  const d=root&&await folder(root,path)
  if(d)for await(const h of d.values())if(h.kind==='file'&&!h.name.startsWith('.'))arr.push(await h.getFile())
  return arr
}
// Mirror D-FIFTY's DT1 memory writes. Require a complete 448-byte patch.
function d50Bank(b){
  const memory=new Uint8Array(64*448).fill(255)
  const midi=b.length>14&&text.decode(b.subarray(0,4))==='MThd'
  for(let i=0;i<b.length;i++){
    if(b[i]!==240)continue
    let j=i+1,end=j
    if(midi){
      let len=0
      while(j<b.length&&j-i<=4){
        const c=b[j++];len=len*128+(c&127)
        if(c<128)break
      }
      end=j+len
    }else{
      while(end<b.length&&b[end]<128)end++
      end++
    }
    if(end>b.length||end<j+10||b[end-1]!==247||b[j]!==65||b[j+2]!==20||b[j+3]!==18)continue
    let sum=0
    for(let k=j+4;k<end-1;k++){
      if(b[k]>127){sum=1;break}
      sum+=b[k]
    }
    if(sum&127)continue
    const offset=(b[j+4]-2)*16384+b[j+5]*128+b[j+6]
    if(offset>=0&&offset<memory.length)memory.set(b.subarray(j+7,Math.min(end-2,j+7+memory.length-offset)),offset)
    i=end-1
  }
  for(let i=0;i<memory.length;i+=448){
    if(memory[i+138]<=6&&memory[i+330]<=6&&memory[i+402]<=8&&memory[i+414]<=31&&!memory.subarray(i,i+448).includes(255))return true
  }
  return false
}
// Required inputs and the UI checklist use the same paths and validators.
// A card file takes precedence because the writer preserves personal files.
const m1=[0x5a3adc4c,0xfe15f7ca,0x14554a91,0xef8324c4,0x77ac122b,0xe0dce6ad,0xbf404899,0x77c39278]
const chip=(path,size,sum)=>({path,size,sum})
const requiredSets={
 'M-ONE':[
  chip('ROMs/IC23.bin',65536,0x397bce2d),chip('ROMs/IC32.bin',65536,0x4e33fc09),
  chip('ROMs/IC30.bin',65536,0x8b23ba0f),
  ...m1.map((sum,i)=>chip('ROMs/IC'+(36+i)+'.bin',524288,sum)),
  {path:'ROMs/M1preld.syx',kind:'m1bank',label:'M1 ALL DATA · .syx'}
 ],
 'MINI-JV':[
  chip('jv880_rom1.bin',32768,0xb3d611b1),chip('jv880_rom2.bin',262144,0xb266efe9),
  chip('jv880_waverom1.bin',2097152,0x1348c0dc),chip('jv880_waverom2.bin',2097152,0xd55fcf90),
  {path:'jv880_nvram.bin',size:32768,kind:'nvram'}
 ],
 'soniq-TS12':[
  chip('roms/os/ts12_310h.bin',262144,0x99823433),chip('roms/os/ts12_310l.bin',524288,0x7e64a659),
  chip('roms/waves/901401_u41.bin',2097152,0xf98f2085),chip('roms/waves/901301_u43.bin',1048576,0xce864565),
  chip('roms/waves/901402_u45.bin',2097152,0x9dfc4dda),chip('roms/waves/901302_u46.bin',1048576,0xba5a9a95)
 ],
 'D-FIFTY':[chip('ROMs/IC30.bin',262144,0x1461c0fb),chip('ROMs/IC29.bin',262144,0xe50599bf),
  {path:'Banks/',kind:'d50bank',label:'D-50 DT1 · .mid / .midi / .syx'}],
 NODALRED2X:[{path:'roms/nord_lead_2x.bin',size:524288,kind:'nord'}]
}
export const requirements=name=>requiredSets[name]||[]
export const destination=name=>name==='MINI-JV'?romRoot:base(name)
const leaf=path=>path.split('/').pop()
const clean=name=>name.replace(/[^\w. +()-]/g,'_')
function validM1(b){
 const end=b.indexOf(247,8)
 return b[0]===240&&b[1]===66&&(b[2]&240)===48&&b[3]===25&&b[4]===80&&end>=31512&&b.subarray(8,end).every(v=>v<128)
}
// Older MINI-JV imports kept descriptive names such as SR-JV80-01_Pop.bin.
// Match the two-digit slot exactly. RD-500 uses a literal filename in the engine.
export async function checkJVExpansions(root,rows,t){
 const cards=new Map()
 for(const f of await existing(root,romRoot+'expansions/')){
   const id=f.name==='SR-JV80-RD500.bin'?'RD500':/^SR-JV80-(0[1-9]|1[0-9])(?:[ _].*)?\.[bB][iI][nN]$/.exec(f.name)?.[1]
   if(!id)continue
   if(!cards.has(id))cards.set(id,[])
   cards.get(id).push(f)
 }
 for(let i=3;i<23;i++){
   if(rows[i].length===1&&rows[i][0]==='Unavailable')continue
   const id=i===22?'RD500':String(i-2).padStart(2,'0')
   const found=cards.get(id)||[]
   const path='expansions/SR-JV80-'+id+'.bin'
   check(found.length<=1,t('Mehrere Dateien für denselben Steckplatz','Multiple files for the same slot')+' · '+found.map(f=>f.name).join(', '))
   check(found.length,t('In catalog.tsv eingetragen, auf der SD-Karte fehlt','Listed in catalog.tsv but missing from the SD card')+' · '+path)
   check(found[0].size===8388608,found[0].name+' · '+t('Erwartete Größe','Expected size')+' 8 MiB')
   if(i===22)check((await file(root,romRoot+'rd500_patches.bin'))?.size===131072,t('Fehlt oder ungültig','Missing or invalid')+' · rd500_patches.bin · 128 KiB')
 }
}
async function requiredFiles(root,name,files,t,report){
 const dir=destination(name),out={},jv=[],problems=[]
 const specs=requirements(name)
 const disk=new Map()
 const cache=new Map()
 async function read(f){
   if(!cache.has(f))cache.set(f,await bytes(f))
   return cache.get(f)
 }
 async function match(spec,f){
   const {kind,size,sum}=spec
   if(kind==='m1bank'||kind==='d50bank'){
     if(f.size>4194304||!(kind==='m1bank'?/\.syx$/i:/\.(syx|mid|midi)$/i).test(f.name))return
     const data=await read(f)
     if(kind==='m1bank'?validM1(data):d50Bank(data))return data
     return
   }
   if(!/\.bin$/i.test(f.name)||f.size!==size&&!(name==='D-FIFTY'&&f.size===524288))return
   if(name==='MINI-JV'&&f.name.toLowerCase()!==spec.path)return
   const data=await read(f)
   if(kind==='nord'){
     if(text.decode(data).includes('nr2\x00nL2\x00')&&new Set(data).size>=128)return data
   }else if(kind==='nvram'){
     if(data.some(x=>x!==data[0]))return data
   }else if(data.length===size&&crc(data)===sum)return data
   else if(name==='D-FIFTY'&&data.length===524288){
     if(crc(data)===0xe2aed2d9)return spec.path.endsWith('30.bin')?data.slice(0,size):data.slice(size)
     if(data.subarray(0,size).every((v,i)=>v===data[i+size])&&crc(data.subarray(0,size))===sum)return data.slice(0,size)
   }
 }
 for(const spec of specs){
   const {path,kind}=spec,sub=path.slice(0,path.lastIndexOf('/')+1)
   if(!disk.has(sub))disk.set(sub,await existing(root,dir+sub))
   const present=disk.get(sub)
   const target=leaf(path).toLowerCase()
   let candidates=present.filter(f=>f.name.toLowerCase()===target)
   if(name==='D-FIFTY'||kind==='m1bank'||kind==='nord')candidates=present
   if(target==='ic30.bin'&&name==='M-ONE'){
     for(const id of ['ic30.bin','ic26.bin','ic20.bin']){
       const f=present.find(x=>x.name.toLowerCase()===id)
       if(f){candidates=[f];break}
     }
   }
   let data,source,saved=false
   for(const f of candidates){
     data=await match(spec,f)
     if(data){source=f;saved=true;break}
   }
   // Ignore unrelated files in the same folder, but never silently keep
   // an invalid existing file under a required destination name.
   const conflict=candidates.find(f=>f.name.toLowerCase()===target||
     (name==='M-ONE'&&target==='ic30.bin')||(kind==='m1bank'&&/\.syx$/i.test(f.name)))
   if(!data&&!conflict){
     for(const f of files.values()){
       data=await match(spec,f)
       if(data){source=f;break}
     }
   }
   if(!data){
     const wrong=files.get(target)||[...files.values()].find(f=>kind==='m1bank'?/\.syx$/i.test(f.name):kind==='d50bank'?/\.(mid|midi|syx)$/i.test(f.name):kind==='nord'?/\.bin$/i.test(f.name):false)
     report(path,conflict?'conflict':wrong?'invalid':'missing',conflict?.name||wrong?.name)
     problems.push(spec.label||leaf(path))
     continue
   }
   report(path,saved?'sd':'ready',source.name)
   if(name==='MINI-JV')jv.push(source)
   if(!saved&&kind!=='d50bank')out[dir+path]=data
 }
 check(!problems.length,t('Fehlt oder ungültig','Missing or invalid')+' · '+problems.join(', '))
 if(name==='MINI-JV'){
   const saved=await file(root,romRoot+'catalog.tsv')
   const extras=[...files.values()].filter(f=>/^(SR-JV80-|rd500_).*\.bin$/i.test(f.name))
   const issue=t('Für ein Update die Dateiauswahl leeren. Bereits installierte JV-Bänke bleiben erhalten.','Clear the file selection for an update. Existing JV banks will be preserved.')
   if(saved){
     check(!extras.length,issue)
     await assemble([],[saved])
     const rows=(await saved.text()).trimEnd().split(/\r?\n/).map(x=>x.split('\t'))
     check(rows.slice(0,3).every(row=>row.length===64),t('Ungültige Basisbänke in catalog.tsv','Invalid base banks in catalog.tsv'))
     await checkJVExpansions(root,rows,t)
   }else{
     const built=await assemble([],[...jv,...extras])
     for(const [p,b] of Object.entries(built))if(p.startsWith(romRoot)&&!specs.some(s=>romRoot+s.path===p))out[p]=b
   }
 }else if(name==='D-FIFTY'){
   for(const f of files.values()){
     if(!/\.(syx|mid|midi)$/i.test(f.name))continue
     check(f.size<=4194304&&d50Bank(await read(f)),t('Ungültige D-50-Bank','Invalid D-50 bank')+' · '+f.name)
     const path=dir+'Banks/'+clean(f.name)
     check(!out[path],path)
     out[path]=await read(f)
   }
 }
 return out
}

export async function prepare(root,name,inputs,t,report=()=>{}){
  const files=await unpack(inputs),out=requirements(name).length?await requiredFiles(root,name,files,t,report):{}
  const required=t('Fehlt oder ungültig','Missing or invalid')+' · '
  if(name==='Profit-08'&&inputs.length){
    const src=[...files.values()].filter(f=>/\.syx$/i.test(f.name)&&f.size===256*446)
    check(src.length===1,required+"Prophet '08 · 256 programs (.syx)")
    const data=await bytes(src[0]),dest=new Uint8Array(256*384),seen=new Set()
    for(let i=0;i<data.length;i+=446){
      const id=data[i+4]*128+data[i+5]
      check(data[i]===240&&data[i+1]===1&&data[i+2]===35&&data[i+3]===2&&data[i+4]<2&&data[i+5]<128&&data[i+445]===247&&!seen.has(id)&&data.subarray(i+6,i+445).every(v=>v<128),required+"Prophet '08 SysEx")
      seen.add(id)
      let k=id*384
      for(let j=i+6;j<i+445;j+=8){
        for(let l=0;l<7&&j+l+1<i+445;l++)dest[k++]=data[j+l+1]|(((data[j]>>l)&1)<<7)
      }
    }
    out[base(name)+'factory.dat']=dest
  }
  if(name==='SQ80'&&inputs.length){
    const dir=base(name)+'sq80/'
    const dumps=new Map()
    for(const f of files.values())if(f.size===65536||f.size===32768){
      const b=await bytes(f)
      dumps.set(crc(b),b)
    }
    if(dumps.size){
      const os=dumps.get(0x97ecd9a0)
      check(os,required+'sq80rom.low')
      const sums=[0xdffd538c,0x9be8cceb,0x4937c6f7,0x0f917d40]
      sums.forEach((sum,i)=>{
        const wave=dumps.get(sum)
        check(wave&&wave.length===65536,required+(2202+i)+'.bin')
        out[dir+'wave'+i+'.bin']=wave
      })
      // Convert the owner's OS table to the DOC register layout used by ESQUE80.
      let map=''
      for(let w=0;w<75;w++){
        map+='W '+w+'\n'
        for(let k=0;k<16;k++){
          const p=0x14b0+4*os[0x1000+w*16+k],r=os[p+1]
          const reg=(r&63)|((r&64)<<1)|((r&128)>>1)
          map+=['K',k,os[p],reg,(os[p+2]<<24)>>24,os[p+3]].join(' ')+'\n'
        }
      }
      out[dir+'waves.txt']=new TextEncoder().encode(map)
    }
    const disk=[...files.values()].find(f=>/\.gz$/i.test(f.name))
    if(disk){
      const b=new Uint8Array(901130)
      let i=0
      for await(const chunk of disk.stream().pipeThrough(new DecompressionStream('gzip'))){
        check(i+chunk.length<=b.length,required+'VSD-2')
        b.set(chunk,i);i+=chunk.length
      }
      check(i===b.length&&crc(b)===0xdbd51927,required+'VSD-2')
      const patches=new Uint8Array(8160),start=10+64*11264
      patches.set(b.subarray(start+4096,start+5120))
      patches.set(b.subarray(start+11264,start+11264+3056),1024)
      patches.set(b.subarray(start,start+4080),4080)
      out[dir+'presets.pcb']=patches
    }else if(files.has('presets.pcb')){
      const data=await bytes(files.get('presets.pcb'))
      check(data.length===8160,required+'presets.pcb')
      out[dir+'presets.pcb']=data
    }else if(files.has('internals.bnk')||files.has('essntial_1.bnk')){
      const patches=new Uint8Array(8160)
      for(const [j,key] of ['internals.bnk','essntial_1.bnk'].entries()){
        const f=files.get(key)
        check(f?.size===4080,required+key)
        patches.set(await bytes(f),4080*j)
      }
      out[dir+'presets.pcb']=patches
    }
    check(Object.keys(out).length,required+'SQ80')
  }
  if(name==='NODALRED2X'){
    for(const [key,f] of files){
      if(!/\.(syx|mid|midi)$/i.test(key)||/pf\.mid$/i.test(key))continue
      const data=await bytes(f)
      if(!data.some((x,i)=>x===240&&data[i+1]===51)&&text.decode(data.slice(0,4))!=='MThd')continue
      const p=base(name)+'banks/'+f.name.replace(/[^\w. +()-]/g,'_')
      out[p]=data
      const label=files.get(key.replace(/\.[^.]+$/,'.txt'))
      if(label)out[p.replace(/\.[^.]+$/,'.txt')]=await bytes(label)
    }
  }else if(name==='M-ONE'){
    if(Object.keys(board).some(k=>files.has(k))){
      check(Object.keys(board).every(k=>files.has(k)),required+Object.keys(board).filter(k=>!files.has(k)).join(', '))
      for(const [key,sum] of Object.entries(board)){
        const b=await bytes(files.get(key))
        check(crc(b)===sum,required+key)
        out[base(name)+'Plus1/'+key.replace(/^u/,'U')]=b
      }
    }
  }
  // The SD writer preserves private files. Reject conflicting inputs here
  // so a new bank cannot silently depend on a file that will be skipped.
  if(root&&requirements(name).length)for(const [path,value] of Object.entries(out)){
    const old=await file(root,path)
    if(!old)continue
    const next=typeof value==='string'?new TextEncoder().encode(value):value
    check(old.size===next.length&&await sha(await bytes(old))===await sha(next),
      t('Datei auf SD weicht ab. Sichere und verschiebe sie vor dem Ersetzen.','Different file on SD. Back it up and move it before replacing it.')+' · '+path)
  }
  return out
}
