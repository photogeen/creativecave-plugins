import {file,bytes,sha} from './card.js?v=versions-1'
import {custom,enc} from './setup.js?v=versions-1'

// Compare numeric version components, so 0.1.10 follows 0.1.9.
export function compare(a,b){
  const next=b.split('.').map(Number)
  for(const [i,n] of a.split('.').entries())if(+n!==next[i])return +n-next[i]
  return 0
}
async function digest(f){
  return f&&f.size<=64*1024*1024?sha(await bytes(f)):null
}
function embedded(data){
  // Read only the factory marker in a 64-bit x86 ELF. Never run card code.
  if(![127,69,76,70,2,1].every((v,i)=>data[i]===v)||data[18]!==62||data[19]!==0)return null
  return new TextDecoder().decode(data).match(/CreativeCave(\d{1,5}\.\d{1,5}\.\d{1,5})VST 3/)?.[1]||null
}
export async function inspectPlugin(root,item){
  const f=await file(root,item.binary)
  if(!f)return {state:'new',installed:null,fingerprint:null}
  const data=f.size<=64*1024*1024?await bytes(f):null
  const fingerprint=data?await sha(data):null
  let matches=Object.keys(item.releases).filter(v=>item.releases[v].binary===fingerprint).sort(compare)
  if(!matches.length){
    const installed=data&&embedded(data)
    const state=installed&&compare(installed,item.version)>0?'newer':'custom'
    return {state,installed,fingerprint}
  }
  // Several releases changed only the browser image. Some later releases
  // restored identical files. Show both possible labels in that case.
  let art=null
  if(new Set(matches.map(v=>item.releases[v].art)).size>1){
    const image=item.chunks.flatMap(c=>c.files).find(([p])=>p.endsWith('/MST_artwork_v2.png'))
    art=await digest(await file(root,image[0]))
    const exact=matches.filter(v=>item.releases[v].art===art)
    if(exact.length)matches=exact
    else if(matches.includes(item.version))return {state:'custom',installed:matches.join(' / '),fingerprint,art}
  }
  const diff=compare(matches.at(-1),item.version)
  return {state:diff===0?'current':diff<0?'update':'newer',installed:matches.join(' / '),fingerprint,art}
}
export async function inspectPanel(root,panel){
  const lua=await file(root,custom+'Scripts/Maschine/MaschineMH1071/Pages/PanelPage.lua')
  const css=await file(root,custom+'stylesheets/Maschine/HW/MaschineMH1071/PanelPage.txt')
  if(!lua&&!css)return {state:'new'}
  if(!lua||!css||lua.size>3000000)return {state:'custom'}
  // Exclude the locally generated MINI-JV catalogue from the comparison.
  const source=(await lua.text()).replace(/^local catalog = .*$/m,'local catalog = __LOCAL_CATALOG__')
  const fingerprint=await sha(enc.encode(source)),style=await digest(css)
  const installed=Object.keys(panel.releases).find(v=>{
    const ref=panel.releases[v]
    return ref.lua===fingerprint&&ref.css===style
  })
  return {installed,state:!installed?'custom':installed===panel.version?'current':'update',fingerprint,style}
}
