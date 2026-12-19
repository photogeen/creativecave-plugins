import {inspectPlugin,inspectPanel} from './versions.js?v=versions-1'
import {NI,romRoot,assets,assemble,zip,check,custom} from './setup.js?v=versions-1'
import {file,folder,bytes,sha,builtin,download,plan,commit} from './card.js?v=versions-1'
import {prepare,requirements,destination} from './rom.js?v=jv-legacy-1'
const $=id=>document.getElementById(id)
const de=(new URLSearchParams(location.search).get('lang')||navigator.language).startsWith('de')
const t=(a,b)=>de?a:b
document.documentElement.lang=t('de','en')
const language=new URL(location.href);language.searchParams.set('lang',t('en','de'));$('language').href=language.href
const direct=()=>typeof window.showDirectoryPicker==='function'
let root=null,base=[],items=[],common=[],remove=false,busy=false
const selected=new Set(),uploads=new Map()
const personal=new Map([
 ['SQ80',t('Optional · SQ80-Archiv mit sq80rom.low und 2202–2205.bin für die Wellenformen. Für 80 Programme VSD-2.gz oder beide .bnk-Dateien hinzufügen. Ohne Dateien sind 6 Startklänge verfügbar.','Optional · Add the SQ80 ZIP with sq80rom.low and 2202–2205.bin for waveforms. Add VSD-2.gz or both .bnk files for 80 programs. Includes 6 starter sounds without files.')],
 ['Profit-08',t('Optional · Für 256 Programme die Prophet-08-Werks-ZIP von Sequential oder die vollständige .syx-Datei hinzufügen. Ohne Dateien sind 16 Startklänge verfügbar.','Optional · Add the Prophet-08 factory ZIP from Sequential or its full .syx for 256 programs. Includes 16 starter sounds without files.')],
 ['soniq-TS12',t('1. Beide Ensoniq TS-12 OS 3.10-Dateien (High und Low) hinzufügen.\n2. Alle vier Wave-ROMs U41, U43, U45 und U46 hinzufügen. Die OS-ZIP allein enthält diese oft nicht. Die Prüfsummen bestimmen den Zielordner. OS und Waves benötigen die Endung .bin.','1. Add both Ensoniq TS-12 OS 3.10 files (high and low).\n2. Add all four wave ROMs U41, U43, U45 and U46. The OS ZIP often omits them. Checksums determine the correct folders. Use .bin files for the OS and waves.')],
 ['D-FIFTY',t('1. Roland D-50 PCM-ROMs IC30 und IC29 hinzufügen. Auch ein kombinierter 512-KiB-Dump ist möglich. Die Firmware IC22 allein reicht nicht.\n2. Mindestens eine Bank mit vollständigen D-50-Patches hinzufügen, z. B. die Werks-ZIP von Roland. Der Dateiname der Bank bleibt im Ordner Banks erhalten.','1. Add Roland D-50 PCM chips IC30 and IC29 or a combined 512 KiB dump. IC22 firmware alone is insufficient.\n2. Add at least one bank containing complete D-50 patches, such as the Roland factory ZIP. The bank filename is retained in Banks.')],
 ['M-ONE',t('1. Beide Hälften der Korg M1-Firmware Rev 19 hinzufügen. Die Firmware-ZIP allein enthält keine PCM-Samples. Die ROMs müssen .bin-Dateien sein.\n2. IC30 (auch IC20 oder IC26) und alle acht PCM-Chips IC36 bis IC43 hinzufügen.\n3. Korg M1 Factory Preload als ZIP oder einen M1 ALL DATA Dump (.syx) auswählen. Eine .mid-Datei reicht nicht. Plus+1 ist optional.','1. Add both Korg M1 Rev 19 firmware halves. The firmware ZIP alone contains no PCM samples. Use .bin files for the ROMs.\n2. Add IC30 (or IC20 or IC26) plus all eight PCM chips IC36 through IC43.\n3. Select the Korg M1 Factory Preload ZIP or an M1 ALL DATA dump (.syx). A .mid file alone will not work. Plus+1 is optional.')],
 ['MINI-JV',t('Alle fünf Dateien mit den unten aufgeführten Namen auswählen. Nur JV-880 v1.0.0, kein v1.0.1. Der Installer erzeugt catalog.tsv automatisch. SR-JV80-01 bis -19 sind einzeln optional. Für RD-500 beide Dateien rd500_expansion.bin und rd500_patches.bin hinzufügen. Nur für nicht kommerzielle Nutzung.','Select all five files with the names below. Only JV-880 v1.0.0 is supported. The installer builds catalog.tsv. Each SR-JV80 card from 01 to 19 is optional. For RD-500 add both rd500_expansion.bin and rd500_patches.bin. Non-commercial use only.')],
 ['NODALRED2X',t('Einen vollständigen Flash-Dump des Nord Lead 2X (.bin, 524.288 Bytes) auswählen. Der Dateiname darf abweichen. Nord Lead 1 und 2 sind inkompatibel. MIDI- oder SysEx-Bänke sind optional und kommen in Resources/banks/. Experimentelle Version.','Select a full Nord Lead 2X flash dump (.bin, 524,288 bytes). The filename may differ. Nord Lead 1 and 2 are incompatible. Optional MIDI or SysEx banks go in Resources/banks/. Experimental build.')]])
const copy={
 language:t('English','Deutsch'),title:t('SD-Karten-Installer','SD card installer'),
 lead:t('Instrumente für deine Maschine+ direkt auf die Karte kopieren. Eigene ROMs und Projekte bleiben auf deinem Rechner oder deiner Karte.','Install instruments directly on your Maschine+ card. Your ROMs and projects stay on your computer or card.'),
 one:t('SD-Karte verbinden','Connect your SD card'),two:t('Instrumente auswählen','Choose instruments'),three:t('Auswahl prüfen','Review selection'),
 how:t('Speichere dein Projekt und sichere die Karte. Für die grafischen Panels wähle einmal auf Maschine+ Settings → System → Advanced → Custom Resources → EXPORT. Verbinde die SD-Karte mit dem Computer und wähle darauf den Ordner „Native Instruments“.','Save your project and back up your card. For graphical panels, first use Settings → System → Advanced → Custom Resources → EXPORT on Maschine+. Connect the SD card to your computer and select its “Native Instruments” folder.'),
 pick:t('SD-Karte auswählen','Choose SD card'),offline:t('ZIP erstellen','Create ZIP'),
 switch:t('Zur SD-Karte wechseln','Switch to SD card'),copyURL:t('Link für Chrome kopieren','Copy link for Chrome'),
 rescan:t('SD-Karte erneut prüfen','Rescan SD card'),easy:t('Alle ohne ROMs','All without ROMs'),clear:t('Auswahl leeren','Clear selection'),remove:t('Deinstallieren','Uninstall'),
 back:t('← Zur Galerie','← Gallery'),help:t('Anleitung & Lizenzen ↗','Guide & licenses ↗'),
 protect:t('Eigene Dateien kannst du als ZIP oder einzeln hinzufügen. Bereits installierte ROMs und Presets bleiben erhalten.','Add personal files as ZIPs or individual files. Installed ROMs and presets are preserved.'),
 save:t('ZIP speichern','Save ZIP'),finish:t('Weiter auf der Maschine+','Next on Maschine+')}
for(const [id,value] of Object.entries(copy))$(id).textContent=value
function report(id,msg,error=false){$(id).textContent=msg;$(id).classList.toggle('error',error)}
function lock(on){
 busy=on
 for(const el of ['step2','options','pick','offline','language','go','switch','rescan'])$(el).inert=on
 document.body.classList.toggle('busy',on)
 window.onbeforeunload=on?e=>{e.preventDefault();e.returnValue=''}:null
}
function reset(){
 if($('save').href){URL.revokeObjectURL($('save').href);$('save').removeAttribute('href')}
 for(const id of ['save','done','progress'])$(id).hidden=true
 report('status','');report('backup','')
}
function panelInfo(){
 $('panel').disabled=!base.length
 $('panel').checked=!!base.length&&installedPanel.state!=='custom'
 $('export').hidden=!!root
 report('hint',base.length?t('Export 3.7.3 gefunden. Mit gesetztem Häkchen wird das gemeinsame PANEL installiert.','3.7.3 export found. Leave the box checked to install the shared PANEL.'):t('Optional für die grafische Bedienung. Ohne Export funktionieren die Standardregler. Für PANEL den Ordner Native Instruments/Maschine Resources/Built-in/3.7.3 '+(root?'exportieren und die Karte erneut wählen.':'unten auswählen.'),'Optional for graphical controls. Standard controls work without an export. For PANEL, '+(root?'export on Maschine+ and reconnect the card.':'choose Native Instruments/Maschine Resources/Built-in/3.7.3 below.')))
}
let panel,installedPanel={state:'new'}
async function scan(dir,list){
 for(const i of list)Object.assign(i,await inspectPlugin(dir,i))
 return inspectPanel(dir,panel)
}
const updates=()=>items.filter(i=>i.state==='update')
const panelOnly=()=>root&&!remove&&!selected.size&&installedPanel.state==='update'&&$('panel').checked
function description(i){
 const v=i.version
 switch(i.state){
   case 'current':return t('Installiert','Installed')+' '+i.installed+' · '+t('Aktuell','Up to date')
   case 'update':return t('Update verfügbar','Update available')+' · '+i.installed+' → '+v
   case 'newer':return t('Neuere Version auf SD','Newer version on SD')+' · '+i.installed+' · '+t('Katalog','Catalog')+' '+v
   case 'custom':return t('Eigener oder unbekannter Build','Custom or unknown build')+(i.installed?' · '+i.installed:'')+' · '+t('Katalog','Catalog')+' '+v
   default:return v+' · '+Math.ceil(i.chunks.reduce((a,c)=>a+c.size,0)/1e6)+' MB'
 }
}
function inventory(){
 const count=items.filter(i=>i.state!=='new').length
 const available=updates()
 if(root)report('card',t('SD-Karte verbunden','SD card connected')+' · '+count+' '+t('installiert','installed')+' · '+available.length+' '+t('Plugin-Updates','plug-in updates'))
 $('rescan').hidden=!root
 $('updates').hidden=!root||remove||!available.length
 $('updates').textContent=t('Alle Updates auswählen','Select all updates')+' ('+available.length+')'
 $('panelState').hidden=!root||installedPanel.state==='new'
 $('panelState').textContent='PANEL · '+description({...installedPanel,version:panel.version,chunks:[]})
 $('panelState').classList.toggle('available',installedPanel.state==='update')
}
async function recheck(){
 for(const i of items)if(selected.has(i.name)){
   const now=await inspectPlugin(root,i)
   check(now.fingerprint===i.fingerprint&&now.art===i.art&&now.state===i.state,i.name+' · '+t('Datei geändert. Bitte SD-Karte erneut prüfen.','File changed. Rescan the SD card.'))
 }
 if(!remove&&$('panel').checked){
   const now=await inspectPanel(root,panel)
   check(now.fingerprint===installedPanel.fingerprint&&now.style===installedPanel.style&&now.state===installedPanel.state,t('PANEL geändert. Bitte SD-Karte erneut prüfen.','PANEL changed. Rescan the SD card.'))
 }
}
function draw(){
 inventory()
 $('items').replaceChildren()
 for(const i of items){
  const tile=document.createElement('div')
  tile.className='tile'
  tile.innerHTML='<label><img alt=""><b></b><input type="checkbox"></label><span></span><a target="_blank" rel="noopener"></a>'
  const q=s=>tile.querySelector(s)
  q('img').src='../images/instruments/'+i.name+'@2x.png'
  q('b').textContent=i.name
  q('a').href=i.url+'/tree/'+i.commit
  q('a').textContent=t('Quellcode ↗','Source ↗')
  q('a').title=i.license
  tile.dataset.state=i.state
  q('span').textContent=[description(i),requirements(i.name).length?t('ROM erforderlich','ROM required'):personal.has(i.name)?t('Optionaler Import','Optional import'):null,i.name==='MINI-JV'?t('Nur privat','Non-commercial'):null].filter(Boolean).join(' · ')
  if(requirements(i.name).length&&!remove){
    const link=document.createElement('a')
    link.className='checklink'
    link.href='#files-'+i.name
    link.dataset.name=i.name
    tile.append(link)
  }
  const box=q('input')
  box.checked=selected.has(i.name)
  box.disabled=remove?i.state!=='current':i.state==='newer'
  if(i.state==='update'&&!remove){
    const button=document.createElement('button')
    button.className='link upgrade'
    button.textContent=t('Update auswählen','Select update')
    button.hidden=box.checked
    button.onclick=()=>box.click()
    tile.append(button)
  }
  box.onchange=()=>{if(q('.upgrade'))q('.upgrade').hidden=box.checked;if(box.checked)selected.add(i.name);else selected.delete(i.name);details()}
  $('items').append(tile)
 }
 details()
}
let revision=0
const checks=new Map()
function gate(){
 const blocked=[...checks].filter(([,state])=>state!=='ready')
 $('go').disabled=(!selected.size&&!panelOnly())||!!blocked.length
 for(const link of document.querySelectorAll('.checklink')){
   const state=checks.get(link.dataset.name)
   link.hidden=!state
   link.dataset.state=state||''
   link.textContent=state==='ready'?t('Dateien geprüft ✓','Files verified ✓'):state==='pending'?t('Prüfe Dateien …','Checking files …'):t('Pflichtdateien ergänzen ↓','Add required files ↓')
 }
 const notice=$('requirements')
 notice.replaceChildren()
 notice.hidden=!blocked.length
 if(!blocked.length)return
 const waiting=blocked.some(([,s])=>s==='pending')
 notice.append(t('Dateien prüfen','Check files')+' · ')
 for(const [name,state] of blocked){
   const a=document.createElement('a')
   a.href='#files-'+name
   a.textContent=name+(state==='pending'?' …':'')
   notice.append(a,' ')
 }
 notice.append(document.createElement('br'),waiting?t('Prüfung läuft …','Checking files …'):t('Ergänze die Dateien oder wähle das Instrument ab. Bis dahin bleibt die gesamte Auswahl gesperrt.','Add the missing files or deselect the instrument. The entire selection is paused until then.'))
}
async function inspect(box,name,inputs,token){
 const specs=requirements(name)
 const table=box.querySelector('ul'),result=box.querySelector('output')
 const rows=new Map()
 const describe={
  pending:t('Prüfe …','Checking …'),missing:t('Fehlt','Missing'),invalid:t('Ungültig','Invalid'),
  conflict:t('SD prüfen','Check SD'),ready:t('Ausgewählt ✓','Selected ✓'),sd:t('Auf SD ✓','On SD ✓')
 }
 let conflicts=false
 function status(path,state,source){
   const row=rows.get(path)
   row.dataset.state=state
   row.querySelector('b').textContent=describe[state]
   row.querySelector('small').textContent=source&&source!==path.split('/').pop()?source:''
   if(state==='conflict')conflicts=true
 }
 for(const spec of specs){
   const li=document.createElement('li')
   li.innerHTML='<div><code></code><small></small></div><b></b>'
   li.querySelector('code').textContent=spec.path+(spec.label?' · '+spec.label:'')+(spec.size?' · '+spec.size/1024+' KiB':'')
   table.append(li)
   rows.set(spec.path,li)
   status(spec.path,'pending')
 }
 try{
   await prepare(root,name,inputs,t,status)
   if(token!==revision)return
   checks.set(name,'ready')
   result.textContent=specs.length?t('Alle Pflichtdateien geprüft.','All required files verified.'):t('Zusatzdateien geprüft.','Optional files verified.')
   box.classList.add('valid')
 }catch(e){
   if(token!==revision)return
   checks.set(name,'error')
   for(const row of rows.values())if(row.dataset.state==='pending')row.querySelector('b').textContent=t('Ungeprüft','Unchecked')
   result.classList.add('error')
   if(!conflicts&&e.message.startsWith(t('Fehlt oder ungültig','Missing or invalid'))&&box.querySelector('[data-state=missing],[data-state=invalid]')){
     result.textContent=t('Ergänze die markierten Dateien oder wähle das Instrument ab.','Supply the marked files or deselect this instrument.')
   }else result.textContent=conflicts?t('Die markierten Dateien auf der SD-Karte sind ungültig. Sichere sie, verschiebe sie aus dem Zielordner und wähle die Karte erneut.','Invalid files on the SD card. Back them up, move them out of the destination folder and reconnect the card.'):e.message
 }
 gate()
}

function details(){
 const token=++revision
 checks.clear()
 $('private').replaceChildren()
 if(!remove)for(const [name,info] of personal)if(selected.has(name)){
   const box=document.createElement('div')
   box.className='rom'
   box.id='files-'+name
   box.innerHTML='<strong></strong><p></p><button class="link"></button> <input type="file" multiple hidden><span></span> <button class="link"></button>'
   const guide=document.createElement('a')
   guide.href=items.find(i=>i.name===name).url
   guide.target='_blank';guide.rel='noopener';guide.textContent=t('Dateiliste ↗','File guide ↗')
   box.append(' ',guide)
   if(name==='Profit-08'){
     const link=guide.cloneNode(false)
     link.href='https://sequential.com/support/download/prophet-08-sounds/'
     link.textContent=t('Werksbänke bei Sequential ↗','Factory banks at Sequential ↗')
     box.append(' · ',link)
   }
   if(name==='M-ONE'){
     const link=guide.cloneNode(false)
     link.href='https://www.korg.com/us/support/download/software/1/139/3374/'
     link.textContent=t('Werksbank bei Korg ↗','Factory bank from Korg ↗')
     box.append(' · ',link)
   }
   if(name==='D-FIFTY'){
     const link=guide.cloneNode(false)
     link.href='https://www.roland.com/us/support/by_product/all/general_apps_tools/24899a73-2733-4079-b91b-6f1015249f8b/'
     link.textContent=t('Werksbank bei Roland herunterladen ↗','Download factory bank from Roland ↗')
     box.append(' · ',link)
   }
   const mandatory=requirements(name).length>0
   box.querySelector('strong').textContent=name+' · '+(mandatory?t('Pflichtdateien','Required files'):t('Optionaler Import','Optional import'))
   box.querySelector('p').textContent=info
   if(mandatory){
     const note=document.createElement('p')
     note.textContent=t('Wähle unten Dateien oder ZIPs aus oder ziehe sie in dieses Feld. Die Prüfung läuft lokal, ohne Upload. Der Installer ordnet sie automatisch zu.','Choose files or ZIPs below or drop them here. Files are checked locally without uploading. The installer places each file automatically.')+' '+(root?t('Grüne SD-Einträge sind bereits vorhanden.','Green SD entries are already present.'):t('Im ZIP-Modus musst du alle Pflichtdateien auswählen.','In ZIP mode, select every required file.'))
     const dest=document.createElement('code')
     dest.className='dest'
     dest.textContent=(root?t('SD-Ziel','SD destination'):t('Ziel in der ZIP','ZIP destination'))+' · '+destination(name)
     box.querySelector('p').after(note,dest)
   }
   const table=document.createElement('ul'),result=document.createElement('output')
   result.setAttribute('aria-live','polite')
   box.append(table,result)
   const input=box.querySelector('input'),[add,clear]=box.querySelectorAll('button')
   add.textContent=t('Dateien oder ZIP hinzufügen','Add files or ZIPs')
   clear.textContent=t('Leeren','Clear')
   add.onclick=()=>input.click()
   clear.onclick=()=>{uploads.delete(name);details()}
   function append(list){
     const map=new Map((uploads.get(name)||[]).map(f=>[f.name,f]))
     for(const f of list)map.set(f.name,f)
     uploads.set(name,[...map.values()]);details()
   }
   input.onchange=()=>append(input.files)
   box.ondragover=e=>{e.preventDefault();box.classList.add('over')}
   box.ondragleave=()=>box.classList.remove('over')
   box.ondrop=e=>{e.preventDefault();append(e.dataTransfer.files)}
   const list=uploads.get(name)||[]
   clear.hidden=!list.length
   box.querySelector('span').textContent=list.map(f=>f.name).join(', ')
   input.setAttribute('aria-label',name+' · '+add.textContent)
   $('private').append(box)
   if(mandatory||list.length){
     checks.set(name,'pending')
     inspect(box,name,list,token)
   }
 }
 $('protect').hidden=!$('private').children.length
 summary()
}
function summary(){
 $('go').hidden=false
 reset()
 const chosen=items.filter(i=>selected.has(i.name))
 const size=[...common,...chosen.flatMap(i=>i.chunks)].reduce((s,c)=>s+c.size,0)
 $('summary').textContent=selected.size?[...selected].join(' · ')+(remove?'':'  /  '+Math.ceil(size/1e6)+' MB Download'):t('Noch keine Auswahl','No instruments selected')
 $('explain').textContent=remove?t('Nur unveränderte Dateien der aktuellen Version werden entfernt. Eigene ROMs, zusätzliche Presets und das gemeinsame PANEL bleiben.','Only unmodified files of the current version will be removed. Personal ROMs, additional presets and shared PANEL files stay.'):root?t('Geänderte Dateien werden vor dem Ersetzen unter Native Instruments/CreativeCave Backups gesichert.','Files to be replaced are backed up in Native Instruments/CreativeCave Backups.')+(selected.size&&$('panel').checked?t(' Das gemeinsame PANEL wird aktualisiert. Andere eigene Anpassungen der gleichen Systemdateien können dabei ersetzt werden.',' The shared PANEL will be updated. Other customizations of the same host files may be replaced.'):''):t('ZIP entpacken und „Native Instruments“ mit dem Ordner auf der SD-Karte zusammenführen. Niemals den gesamten Ordner ersetzen.','Unzip and merge Native Instruments with the folder on your SD card. Never replace the entire folder.')
 $('go').textContent=remove?t('Sichern und deinstallieren','Back up and uninstall'):root?t('Auf SD-Karte installieren','Install on SD card'):t('ZIP erstellen','Build ZIP')
 if(panelOnly()){
   $('summary').textContent='PANEL '+installedPanel.installed+' → '+panel.version
   $('go').textContent=t('Nur PANEL aktualisieren','Update PANEL only')
 }else if(root&&!remove&&chosen.length&&chosen.every(i=>i.state==='update')){
   $('go').textContent=t('Auswahl aktualisieren','Update selection')
 }
 gate()
 if(!root&&$('panel').checked&&!selected.has('MINI-JV'))$('explain').textContent+=t(' Bestehende MINI-JV-Namensliste? Nutze den direkten SD-Zugriff, damit sie erhalten bleibt.',' Already use MINI-JV? Use direct SD access to keep its patch names.')
}
function mode(del,keep=false){
 remove=del;if(!keep)selected.clear()
 $('remove').textContent=remove?t('Zurück zur Installation','Back to installation'):copy.remove
 $('remove').classList.toggle('active',remove)
 $('easy').hidden=remove
 $('options').hidden=remove
 $('two').textContent=remove?t('Aktuelle Installationen entfernen','Remove current installations'):copy.two
 draw()
}
async function connect(handle){
 lock(true)
 try{
   const first=$('step2').hidden
   const nextBase=[],nextItems=items.map(i=>({...i}))
   let nextRoot=null
   if(handle){
     nextRoot=handle.name===NI.slice(0,-1)?handle:await handle.getDirectoryHandle(NI.slice(0,-1)).catch(()=>null)
     check(nextRoot,t('Wähle den Ordner „Native Instruments“ auf der SD-Karte.','Choose the Native Instruments folder on the SD card.'))
     for(const path of Object.keys(assets.patches)){
       const f=await file(nextRoot,builtin+path)
       if(!f){nextBase.length=0;break}
       nextBase.push({webkitRelativePath:builtin+path,size:f.size,text:()=>f.text()})
     }
   }
   const nextPanel=await scan(nextRoot,nextItems)
   // Commit the mode switch only after the new folder has been validated.
   if(root&&nextRoot&&!await root.isSameEntry(nextRoot)){uploads.clear();selected.clear()}
   installedPanel=nextPanel
   root=nextRoot;base=nextBase;items=nextItems
   $('pick').textContent=root?t('SD-Karte wechseln','Change SD card'):copy.pick
   $('switch').hidden=!!root
   $('offline').disabled=!root
   $('offline').textContent=root?copy.offline:t('ZIP-Modus aktiv','ZIP mode active')
   $('offline').classList.toggle('link',!!root)
   $('pick').classList.remove('link')
   $('support').hidden=direct()
   $('copyURL').hidden=direct()
   if(!root)report('card',t('ZIP-Modus · Kein Direktzugriff auf die SD-Karte','ZIP mode · No direct card access'))
   $('remove').hidden=!root||!items.some(i=>i.state==='current')
   $('step2').hidden=$('step3').hidden=false
   $('export').value=''
   const target=new URLSearchParams(location.search).get('instrument')
   if(first&&items.some(i=>i.name===target&&i.state!=='newer'))selected.add(target)
   for(const i of items)if(i.state==='newer')selected.delete(i.name)
   panelInfo();mode(false,!remove)
 }catch(e){report('card',e.message,true);$('card').scrollIntoView({block:'center'})}finally{lock(false)}
}
function helpSD(){
 report('support',t('Dieser Browser erlaubt hier keinen direkten Ordnerzugriff. Öffne den Link direkt in Google Chrome auf deinem Mac oder PC. Du kannst auch hier eine ZIP erstellen.','Direct folder access is unavailable here. Open this link directly in Google Chrome on your Mac or PC, or create a ZIP here.'))
 $('support').hidden=$('copyURL').hidden=false
}
$('copyURL').onclick=async()=>{
 try{await navigator.clipboard.writeText(location.href);$('copyURL').textContent=t('Link kopiert','Link copied')}
 catch{report('support',location.href)}
}
$('switch').onclick=$('pick').onclick=async()=>{
 if(!direct()){helpSD();$('support').scrollIntoView({block:'center'});return}
 try{
   const handle=await window.showDirectoryPicker({id:'creativecave',mode:'readwrite'})
   await connect(handle)
   if(root)$('card').scrollIntoView({block:'center'})
 }catch(e){
   if(e.name==='AbortError')return
   if(e.name==='SecurityError'||e.name==='NotAllowedError')helpSD()
   report('card',e.message,true);$('card').scrollIntoView({block:'center'})
 }
}
$('rescan').onclick=()=>connect(root)
$('updates').onclick=()=>{
 selected.clear()
 for(const i of updates())selected.add(i.name)
 draw()
 $('step3').scrollIntoView({block:'nearest'})
}
$('offline').onclick=()=>connect(null)
$('export').onchange=()=>{base=[...$('export').files];panelInfo();summary()}
$('panel').onchange=summary
$('remove').onclick=()=>mode(!remove)
$('easy').onclick=()=>{for(const i of items)if(!requirements(i.name).length&&!['custom','newer'].includes(i.state))selected.add(i.name);draw()}
$('clear').onclick=()=>mode(remove)
function progress(label,n){$('progress').value=n;report('status',label+' · '+Math.round(n)+' %')}
async function collect(){
 const files=new Map()
 const add=o=>Object.entries(o).forEach(([p,b])=>files.set(p,b))
 const chunks=items.filter(i=>selected.has(i.name)).flatMap(i=>i.chunks)
 if(remove){
   for(const c of chunks)for(const [path,,hash] of c.files)files.set(path,hash)
   return files
 }
 for(const name of selected)if(personal.has(name)){
   progress(name+' · ROMs',1)
   try{add(await prepare(root,name,uploads.get(name)||[],t))}
   catch(e){throw Error(name+' · '+e.message)}
 }
 if($('panel').checked){
   check(base.length,t('Export fehlt','Export missing'))
   const saved=await file(root,romRoot+'catalog.tsv')
   const created=files.get(romRoot+'catalog.tsv')
   const catalog=created?new File([created],'catalog.tsv'):saved
   if(root&&!catalog&&await file(root,items.find(i=>i.name==='MINI-JV').binary))throw Error(t('MINI-JV · catalog.tsv fehlt. PANEL abwählen oder JV-Daten ergänzen.','MINI-JV · missing catalog.tsv. Deselect PANEL or supply JV data.'))
   add(await assemble(base,catalog?[catalog]:[]))
 }
 chunks.push(...common)
 const total=chunks.reduce((n,c)=>n+c.size,0)
 let n=0
 progress('Download',3)
 const data=await download(chunks,size=>{n+=size;progress('Download',3+52*n/total)})
 for(const [path,b] of data)files.set(path,b)
 return files
}
function finish(removing=remove){
 const steps=[]
 if(!root)steps.push($('explain').textContent)
 steps.push(t('Karte sicher auswerfen, in die Maschine+ einsetzen und neu starten.','Safely eject the card, insert it into Maschine+ and restart.'))
 steps.push(t('Settings → System → Advanced → Custom VSTs aktivieren und RESCAN drücken.','Enable Settings → System → Advanced → Custom VSTs and press RESCAN.'))
 if(!removing&&$('panel').checked)steps.push(t('Custom Resources aktivieren und RELOAD drücken. Auf der ersten PANEL-Seite den 4D-Encoder nach links für BANK oder rechts für PATCH drücken. Pro Rastung wechselst du einen Eintrag.','Enable Custom Resources and press RELOAD. On the first PANEL page, press the 4D encoder left for BANK or right for PATCH. Turn one click per entry.'))
 if(!removing)steps.push(t('Im ersten Sound-Slot Instrument → VST3 → CreativeCave wählen.','In the first Sound slot choose Instrument → VST3 → CreativeCave.')+($('panel').checked?t(' Taste 4 öffnet PANEL.',' Button 4 opens PANEL.'):''))
 $('after').replaceChildren(...steps.map(s=>{const el=document.createElement('li');el.textContent=s;return el}))
 $('done').hidden=false
}
$('go').onclick=async()=>{
 if(busy||$('go').disabled||(!selected.size&&!panelOnly()))return
 reset();lock(true)
 $('progress').hidden=false
 try{
  if(remove&&!confirm(t('Ausgewählte Instrumente nach Sicherung deinstallieren?','Back up and uninstall the selected instruments?')+'\n'+[...selected].join(', ')))return
  if(root&&!remove){
    const customBuilds=items.filter(i=>selected.has(i.name)&&i.state==='custom').map(i=>i.name)
    if($('panel').checked&&installedPanel.state==='custom')customBuilds.push('PANEL')
    if(customBuilds.length&&!confirm(t('Diese Dateien weichen von den bekannten Versionen ab. Nach Sicherung durch die Katalogversion ersetzen?','These files differ from known releases. Back up and replace with the catalog version?')+'\n'+customBuilds.join(', ')))return
  }
  if(root)check(await root.requestPermission({mode:'readwrite'})==='granted',t('Schreibzugriff fehlt. Wähle die Karte erneut.','Write access needed. Reconnect your card.'))
  const files=await collect()
  if(root){
    const checked=await plan(root,files,remove,(i,n)=>progress(t('Prüfen','Checking'),55+10*i/n))
    await recheck()
    if(!remove)for(const path of checked.kept){
      for(const name of selected)if(requirements(name).length&&path.startsWith(destination(name))){
        throw Error(t('Abweichende Datei auf SD. Bitte sichern und vor dem Ersetzen aus dem Zielordner verschieben.','Conflicting file on SD. Back it up and move it out of the destination folder first.')+' · '+path)
      }
    }
    if(remove)for(const i of items)if(selected.has(i.name))check(checked.edits.some(e=>e.path===i.binary),t('Version geändert. Bitte neu verbinden.','Version changed. Reconnect your card.'))
    progress(t('Sicherung','Backup'),65)
    await commit(root,checked.edits,(i,n)=>progress(t('Schreiben und prüfen','Writing and verifying'),65+35*i/n),p=>report('backup',t('Sicherung · ','Backup · ')+p))
    installedPanel=await scan(root,items)
    const result=remove?t('Deinstalliert','Uninstalled'):checked.edits.length?t('Installation geprüft','Installation verified'):t('Bereits aktuell','Already up to date')
    const removing=remove,backup=$('backup').textContent
    uploads.clear();mode(false)
    $('remove').hidden=!items.some(i=>i.state==='current')
    $('summary').textContent=result
    $('explain').textContent=''
    report('backup',backup)
    $('step3').scrollIntoView({block:'nearest'})
    report('status',checked.edits.length+t(' Dateien geändert',' files changed')+(checked.kept.length?' · '+checked.kept.length+t(' eigene Dateien beibehalten',' existing files preserved'):''))
    $('go').hidden=true
    finish(removing)
  }else{
    $('save').href=URL.createObjectURL(zip(Object.fromEntries(files)))
    $('save').download='CreativeCave-SD.zip';$('save').hidden=false
    report('status',t('ZIP bereit. Mit eigenen ROMs nur privat verwenden.','ZIP ready. Keep it private if it contains personal ROMs.'))
    finish()
  }
 }catch(e){
   let msg=e.message
   if(e.rollback)msg+=e.rollback.length?t(' · Wiederherstellung unvollständig. Sicherung prüfen.',' · Recovery incomplete. Check your backup.'):t(' · Änderungen zurückgenommen.',' · Changes rolled back.')
   if(['NotAllowedError','SecurityError','NoModificationAllowedError'].includes(e.name))msg+=t(' Nutze alternativ den ZIP-Modus.',' Try ZIP mode instead.')
   report('status',msg,true)
 }finally{$('progress').hidden=true;lock(false)}
}
try{
 check(window.isSecureContext&&window.DecompressionStream,t('Bitte in aktuellem Chrome über HTTPS öffnen.','Open in current Chrome over HTTPS.'))
 const r=await fetch('catalog.json?v=versions-1',{cache:'no-cache'})
 check(r.ok,'Catalog · HTTP '+r.status)
 ;({items,common,panel}=await r.json())
 for(const item of items)check(panel?.releases?.[panel.version]&&item.releases?.[item.version]?.binary===item.sha&&item.needsROM===(requirements(item.name).length>0),t('Katalog geändert. Bitte neu laden.','Catalog changed. Please reload.'))
 $('pick').disabled=$('offline').disabled=false
 if(!direct())helpSD()
}catch(e){report('card',e.message,true);$('offline').disabled=true}
