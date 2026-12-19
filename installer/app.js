import {NI,romRoot,assets,assemble,zip,check,custom} from './setup.js?v=panel-104'
import {file,folder,bytes,sha,builtin,download,plan,commit} from './card.js?v=panel-104'
import {prepare} from './rom.js?v=panel-104'
const $=id=>document.getElementById(id)
const de=(new URLSearchParams(location.search).get('lang')||navigator.language).startsWith('de')
const t=(a,b)=>de?a:b
document.documentElement.lang=t('de','en')
const language=new URL(location.href);language.searchParams.set('lang',t('en','de'));$('language').href=language.href
const direct=()=>typeof window.showDirectoryPicker==='function'
let root=null,base=[],items=[],common=[],remove=false,busy=false
const selected=new Set(),uploads=new Map()
const optional=new Set(['SQ80','Profit-08'])
const personal=new Map([
 ['SQ80',t('Optional · SQ80-Archiv mit sq80rom.low und 2202–2205.bin für die Wellenformen. Für 80 Programme VSD-2.gz oder beide .bnk-Dateien hinzufügen. Ohne Dateien sind 6 Startklänge verfügbar.','Optional · Add the SQ80 ZIP with sq80rom.low and 2202–2205.bin for waveforms. Add VSD-2.gz or both .bnk files for 80 programs. Includes 6 starter sounds without files.')],
 ['Profit-08',t('Optional · Für 256 Programme die Prophet-08-Werks-ZIP von Sequential oder die vollständige .syx-Datei hinzufügen. Ohne Dateien sind 16 Startklänge verfügbar.','Optional · Add the Prophet-08 factory ZIP from Sequential or its full .syx for 256 programs. Includes 16 starter sounds without files.')],
 ['soniq-TS12',t('TS-12 OS 3.10 (High und Low) und die vier Wave-ROMs U41, U43, U45 und U46 hinzufügen. PANEL mitinstallieren. Neue Instanzen starten in ECO. Bleibt FX auf Seite 2, soniq in einen leeren Sound-Slot neu laden.','Add TS-12 OS 3.10 (high and low) and wave ROMs U41, U43, U45 and U46. Include PANEL. New instances use ECO. If FX stays on page 2, load a fresh instance in an empty Sound slot.')],
 ['D-FIFTY',t('IC30 und IC29 sowie eine D-50-Bank hinzufügen. Für die 64 Werksklänge die ZIP direkt bei Roland herunterladen und hier auswählen.','Add IC30 and IC29 plus a D-50 bank. For the 64 factory patches, download the ZIP from Roland and select it here.')],
 ['M-ONE',t('Rev 19 (IC23 und IC32), IC30, IC36–43 und M1 ALL DATA (.syx). Plus+1 ist optional.','Rev 19 (IC23 and IC32), IC30, IC36–43 and M1 ALL DATA (.syx). Plus+1 is optional.')],
 ['MINI-JV',t('Fünf JV-880-ROMs v1.0.0. SR-JV80-Karten und das RD-500-Paar sind optional. Nur für nicht kommerzielle Nutzung.','Five JV-880 v1.0.0 ROMs. SR-JV80 cards and the RD-500 pair are optional. Non-commercial use only.')],
 ['NODALRED2X',t('Nord Lead 2X Flash-Dump (512 KiB). MIDI- und SysEx-Bänke sind optional. Experimentelle Version.','Nord Lead 2X flash dump (512 KiB). Optional MIDI and SysEx banks. Experimental version.')]])
const copy={
 language:t('English','Deutsch'),title:t('SD-Karten-Installer','SD card installer'),
 lead:t('Instrumente für deine Maschine+ direkt auf die Karte kopieren. Eigene ROMs und Projekte bleiben auf deinem Rechner oder deiner Karte.','Install instruments directly on your Maschine+ card. Your ROMs and projects stay on your computer or card.'),
 one:t('SD-Karte verbinden','Connect your SD card'),two:t('Instrumente auswählen','Choose instruments'),three:t('Auswahl prüfen','Review selection'),
 how:t('Speichere dein Projekt und sichere die Karte. Für die grafischen Panels wähle einmal auf Maschine+ Settings → System → Advanced → Custom Resources → EXPORT. Verbinde die SD-Karte mit dem Computer und wähle darauf den Ordner „Native Instruments“.','Save your project and back up your card. For graphical panels, first use Settings → System → Advanced → Custom Resources → EXPORT on Maschine+. Connect the SD card to your computer and select its “Native Instruments” folder.'),
 pick:t('SD-Karte auswählen','Choose SD card'),offline:t('ZIP erstellen','Create ZIP'),
 switch:t('Zur SD-Karte wechseln','Switch to SD card'),copyURL:t('Link für Chrome kopieren','Copy link for Chrome'),
 easy:t('Alle ohne ROMs','All without ROMs'),clear:t('Auswahl leeren','Clear selection'),remove:t('Deinstallieren','Uninstall'),
 back:t('← Zur Galerie','← Gallery'),help:t('Anleitung & Lizenzen ↗','Guide & licenses ↗'),
 protect:t('Eigene Dateien kannst du als ZIP oder einzeln hinzufügen. Bereits installierte ROMs und Presets bleiben erhalten.','Add personal files as ZIPs or individual files. Installed ROMs and presets are preserved.'),
 save:t('ZIP speichern','Save ZIP'),finish:t('Weiter auf der Maschine+','Next on Maschine+')}
for(const [id,value] of Object.entries(copy))$(id).textContent=value
function report(id,msg,error=false){$(id).textContent=msg;$(id).classList.toggle('error',error)}
function lock(on){
 busy=on
 for(const el of ['step2','options','pick','offline','language','go','switch'])$(el).inert=on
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
 $('panel').checked=!!base.length
 $('export').hidden=!!root
 report('hint',base.length?t('Export 3.7.3 gefunden. Die grafische Bedienung wird automatisch eingerichtet.','3.7.3 export found. Graphical controls will be configured automatically.'):t('Optional für die grafische Bedienung. Ohne Export funktionieren die Standardregler. Für PANEL den Ordner Native Instruments/Maschine Resources/Built-in/3.7.3 '+(root?'exportieren und die Karte erneut wählen.':'unten auswählen.'),'Optional for graphical controls. Standard controls work without an export. For PANEL, '+(root?'export on Maschine+ and reconnect the card.':'choose Native Instruments/Maschine Resources/Built-in/3.7.3 below.')))
}
async function scan(dir=root,list=items){
 for(const i of list){
   const f=await file(dir,i.binary)
   i.state=!f?'new':f.size<16000000&&await sha(await bytes(f))===i.sha?'current':'other'
 }
}
function draw(){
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
  q('span').textContent=[i.version,i.state==='current'?t('Installiert','Installed'):i.state==='other'?t('Andere Version','Different version'):Math.ceil(i.chunks.reduce((a,c)=>a+c.size,0)/1e6)+' MB',personal.has(i.name)?t('Eigene ROMs','Own ROMs'):null,i.name==='MINI-JV'?t('Nur privat','Non-commercial'):null].filter(Boolean).join(' · ')
  const box=q('input')
  box.checked=selected.has(i.name)
  box.disabled=remove&&i.state!=='current'
  box.onchange=()=>{if(box.checked)selected.add(i.name);else selected.delete(i.name);details()}
  $('items').append(tile)
 }
 details()
}
function details(){
 $('private').replaceChildren()
 if(!remove)for(const [name,info] of personal)if(selected.has(name)){
   const box=document.createElement('div')
   box.className='rom'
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
   if(name==='D-FIFTY'){
     const link=guide.cloneNode(false)
     link.href='https://www.roland.com/us/support/by_product/all/general_apps_tools/24899a73-2733-4079-b91b-6f1015249f8b/'
     link.textContent=t('Werksbank bei Roland herunterladen ↗','Download factory bank from Roland ↗')
     box.append(' · ',link)
   }
   box.querySelector('strong').textContent=name+' · '+t('Eigene Dateien','Personal files')
   box.querySelector('p').textContent=info+' '+(root?t('Schon vorhanden? Dann frei lassen.','Already installed? Leave blank.'):'')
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
   $('private').append(box)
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
 $('go').disabled=!selected.size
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
   await scan(nextRoot,nextItems)
   // Commit the mode switch only after the new folder has been validated.
   if(root&&nextRoot&&!await root.isSameEntry(nextRoot))uploads.clear()
   root=nextRoot;base=nextBase;items=nextItems
   $('pick').textContent=root?t('SD-Karte wechseln','Change SD card'):copy.pick
   $('switch').hidden=!!root
   $('offline').disabled=!root
   $('offline').textContent=root?copy.offline:t('ZIP-Modus aktiv','ZIP mode active')
   $('offline').classList.toggle('link',!!root)
   $('pick').classList.remove('link')
   $('support').hidden=direct()
   $('copyURL').hidden=direct()
   report('card',root?t('Verbunden · ','Connected · ')+handle.name+' · '+items.filter(i=>i.state!=='new').length+t(' installiert',' installed'):t('ZIP-Modus · Kein Direktzugriff auf die SD-Karte','ZIP mode · No direct card access'))
   $('remove').hidden=!root||!items.some(i=>i.state==='current')
   $('step2').hidden=$('step3').hidden=false
   $('export').value=''
   const target=new URLSearchParams(location.search).get('instrument')
   if(first&&items.some(i=>i.name===target))selected.add(target)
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
$('offline').onclick=()=>connect(null)
$('export').onchange=()=>{base=[...$('export').files];panelInfo();summary()}
$('panel').onchange=summary
$('remove').onclick=()=>mode(!remove)
$('easy').onclick=()=>{for(const i of items)if(!personal.has(i.name)||optional.has(i.name))selected.add(i.name);draw()}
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
 if(!selected.size||busy)return
 reset();lock(true)
 $('progress').hidden=false
 try{
  if(remove&&!confirm(t('Ausgewählte Instrumente nach Sicherung deinstallieren?','Back up and uninstall the selected instruments?')+'\n'+[...selected].join(', ')))return
  if(root)check(await root.requestPermission({mode:'readwrite'})==='granted',t('Schreibzugriff fehlt. Wähle die Karte erneut.','Write access needed. Reconnect your card.'))
  const files=await collect()
  if(root){
    const checked=await plan(root,files,remove,(i,n)=>progress(t('Prüfen','Checking'),55+10*i/n))
    if(remove)for(const i of items)if(selected.has(i.name))check(checked.edits.some(e=>e.path===i.binary),t('Version geändert. Bitte neu verbinden.','Version changed. Reconnect your card.'))
    progress(t('Sicherung','Backup'),65)
    await commit(root,checked.edits,(i,n)=>progress(t('Schreiben und prüfen','Writing and verifying'),65+35*i/n),p=>report('backup',t('Sicherung · ','Backup · ')+p))
    await scan()
    const result=remove?t('Deinstalliert','Uninstalled'):checked.edits.length?t('Installation geprüft','Installation verified'):t('Bereits aktuell','Already up to date')
    const removing=remove,backup=$('backup').textContent
    uploads.clear();mode(false)
    $('remove').hidden=!items.some(i=>i.state==='current')
    $('summary').textContent=result
    $('explain').textContent=''
    report('backup',backup)
    $('step3').scrollIntoView({block:'nearest'})
    report('card',items.filter(i=>i.state!=='new').length+t(' installiert',' installed'))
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
 const r=await fetch('catalog.json',{cache:'no-cache'})
 check(r.ok,'Catalog · HTTP '+r.status)
 ;({items,common}=await r.json())
 $('pick').disabled=$('offline').disabled=false
 if(!direct())helpSD()
}catch(e){report('card',e.message,true);$('offline').disabled=true}
