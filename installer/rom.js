import {NI,romRoot,crc,check,text,assemble} from './setup.js?v=panel-104'
import {file,folder,bytes} from './card.js?v=panel-104'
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
export async function prepare(root,name,inputs,t){
  const files=await unpack(inputs),out={}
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
  if(name==='MINI-JV'){
    const saved=await file(root,romRoot+'catalog.tsv')
    if(saved&&!inputs.length){
      for(const k of ['rom1','rom2','waverom1','waverom2','nvram'])check(await file(root,romRoot+'jv880_'+k+'.bin'),required+k)
      return out
    }
    check(!saved,t('Bestehende JV-Bänke geschützt. Für ein Update die Dateiauswahl leeren.','Existing JV banks protected. Clear the file selection to update.'))
    const list=[...files.values()].filter(f=>/^(jv880_|SR-JV80-|rd500_).*\.bin$/i.test(f.name))
    check(list.length,required+'JV-880')
    const built=await assemble([],list)
    for(const [p,b] of Object.entries(built))if(p.startsWith(romRoot))out[p]=b
  }else if(name==='NODALRED2X'){
    const dest=base(name)+'roms/'
    const installed=(await existing(root,dest)).filter(f=>/\.bin$/i.test(f.name)&&f.size===524288)
    const valid=async f=>text.decode(await bytes(f)).includes('nr2\x00nL2\x00')
    if(installed.length)check(await valid(installed[0]),required+'Nord Lead 2X')
    const matches=[...files.values()].filter(f=>/\.bin$/i.test(f.name)&&f.size===524288&&!/lead[-_ ]?[12][-_ ]|^ic\d+/i.test(f.name))
    if(!installed.length){
      const genuine=[]
      for(const f of matches)if(await valid(f))genuine.push(f)
      check(genuine.length===1,required+'Nord Lead 2X · 512 KiB')
      out[dest+'nord_lead_2x.bin']=await bytes(genuine[0])
    }
    for(const [key,f] of files){
      if(!/\.(syx|mid|midi)$/i.test(key)||/pf\.mid$/i.test(key))continue
      const data=await bytes(f)
      if(!data.some((x,i)=>x===240&&data[i+1]===51)&&text.decode(data.slice(0,4))!=='MThd')continue
      const p=base(name)+'banks/'+f.name.replace(/[^\w. +()-]/g,'_')
      out[p]=data
      const label=files.get(key.replace(/\.[^.]+$/,'.txt'))
      if(label)out[p.replace(/\.[^.]+$/,'.txt')]=await bytes(label)
    }
  }else if(name==='soniq-TS12'){
    const dir=base(name)+'roms/'
    const chips=[
      ['os/ts12_310h.bin',262144,0x99823433],
      ['os/ts12_310l.bin',524288,0x7e64a659],
      ['waves/901401_u41.bin',2097152,0xf98f2085],
      ['waves/901301_u43.bin',1048576,0xce864565],
      ['waves/901402_u45.bin',2097152,0x9dfc4dda],
      ['waves/901302_u46.bin',1048576,0xba5a9a95]
    ]
    const dumps=new Map()
    for(const f of files.values()){
      if(!chips.some(([,n])=>f.size===n))continue
      const data=await bytes(f)
      dumps.set(crc(data),data)
    }
    const missing=[]
    for(const [name,n,sum] of chips){
      const path=dir+name
      const saved=await file(root,path)
      if(saved){
        check(saved.size===n&&crc(await bytes(saved))===sum,required+name)
        continue
      }
      const data=dumps.get(sum)
      if(!data||data.length!==n)missing.push(name.split('/')[1])
      else out[path]=data
    }
    check(!missing.length,required+missing.join(', '))
  }else if(name==='D-FIFTY'){
    const r=base(name)+'ROMs/',disk=await existing(root,r)
    const banks=await existing(root,base(name)+'Banks/')
    let hasBank=false
    for(const f of banks){
      if(/\.(syx|mid|midi)$/i.test(f.name)&&f.size<=4194304&&d50Bank(await bytes(f))){hasBank=true;break}
    }
    const chips=new Map()
    const accept=(id,data,saved)=>{
      if(!chips.has(id))chips.set(id,data)
      if(!saved&&!out[r+id+'.bin']&&!disk.some(f=>f.name.toLowerCase()===id.toLowerCase()+'.bin'))out[r+id+'.bin']=data
    }
    for(const f of [...disk,...files.values()]){
      const saved=disk.includes(f)
      if(!saved&&/\.(syx|mid|midi)$/i.test(f.name)){
        check(f.size<=4194304,required+f.name)
        const data=await bytes(f)
        check(d50Bank(data),required+'D-50 DT1 · '+f.name)
        const path=base(name)+'Banks/'+f.name.replace(/[^\w. +()-]/g,'_')
        check(!out[path],required+f.name)
        hasBank=true
        out[path]=data
        continue
      }
      if(!/\.bin$/i.test(f.name))continue
      if(![65536,262144,524288].includes(f.size)){check(saved,required+f.name);continue}
      let data=await bytes(f)
      if(data.length===524288&&data.subarray(0,262144).every((v,i)=>v===data[i+262144]))data=data.slice(0,262144)
      const id=new Map([[0xccba4e46,'IC22'],[0x1461c0fb,'IC30'],[0xe50599bf,'IC29']]).get(crc(data))
      if(id==='IC22')continue
      if(id)accept(id,data,saved)
      else if(data.length===524288&&crc(data)===0xe2aed2d9){
        accept('IC30',data.slice(0,262144),saved)
        accept('IC29',data.slice(262144),saved)
      }else check(saved,required+f.name)
    }
    for(const id of ['IC30','IC29'])check(chips.has(id),required+id+'.bin')
    check(hasBank,required+'D-50 Factory Patches (.zip, .mid, .syx)')
  }else if(name==='M-ONE'){
    const r=base(name)+'ROMs/',disk=await existing(root,r)
    const all=[...disk,...files.values()]
    const ic=(n,size)=>all.find(f=>new RegExp('(?:^|[^a-z0-9])ic'+n+'(?:[^0-9]|$)','i').test(f.name)&&f.size===size)
    for(const n of [23,32,30,36,37,38,39,40,41,42,43]){
      const size=n>=36?524288:65536
      const f=ic(n,size)||(n===30&&(ic(20,size)||ic(26,size)))
      check(f,required+'IC'+n+'.bin')
      if(!disk.includes(f))out[r+'IC'+n+'.bin']=await bytes(f)
    }
    const os=await Promise.all([32,23].map(n=>bytes(ic(n,65536))))
    const piano='Piano     '
    check([...piano].every((x,i)=>os[i%2][(0x1df3c+i)>>1]===x.charCodeAt(0)),required+'M1 Rev 19')
    const syx=all.find(f=>/\.syx$/i.test(f.name)&&f.size>=31512)
    check(syx,required+'M1 ALL DATA .syx')
    const a=await bytes(syx)
    check(a[0]===240&&a[1]===66&&(a[2]&240)===48&&a[3]===25&&a[4]===80&&a.indexOf(247,8)>=31512,required+'M1 ALL DATA .syx')
    if(!disk.includes(syx))out[r+'M1preld.syx']=a
    if(Object.keys(board).some(k=>files.has(k))){
      check(Object.keys(board).every(k=>files.has(k)),required+Object.keys(board).filter(k=>!files.has(k)).join(', '))
      for(const [key,sum] of Object.entries(board)){
        const b=await bytes(files.get(key))
        check(crc(b)===sum,required+key)
        out[base(name)+'Plus1/'+key.replace(/^u/,'U')]=b
      }
    }
  }
  return out
}
