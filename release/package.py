"""Build the SD releases from clean sibling checkouts and a local Built-in/3.7.3 export."""
import argparse, difflib, hashlib, json, subprocess, sys, tempfile, zipfile, zlib
from pathlib import Path
hub = Path(__file__).resolve().parents[1]
sys.path.insert(0,str(hub))
import install

def setup(builtin):
    # Ship our added lines and positions only. Original host files stay on the user's computer.
    patches = {}
    with tempfile.TemporaryDirectory() as tmp:
        install.resources(builtin, Path(tmp))
        for file in sorted(Path(tmp).rglob('*')):
            if not file.is_file():
                continue
            path = file.relative_to(tmp)
            src = (builtin / path).read_text(encoding="utf-8")
            lines = file.read_text(encoding="utf-8").splitlines(True)
            delta = difflib.SequenceMatcher(None, src.splitlines(True), lines, autojunk=False)
            edits = [[i,j-i,''.join(lines[x:y])] for op,i,j,x,y in delta.get_opcodes() if op!='equal']
            patches[path.as_posix()] = dict(crc=zlib.crc32(src.encode()), edits=edits[::-1])
    assert len(patches)==5
    assets = dict(patches=patches, lua=(hub/'panel/PanelPage.lua.in').read_text(), css=(hub/'panel/PanelPage.txt').read_text())
    return Path(__file__).with_name('setup.html').read_text().replace('__ASSETS__',json.dumps(assets).replace('</','<\\/'))

def release(item, html, output):
    name = item['name']
    repo = hub.parent / item['url'].split('/')[-1]
    path = output / f"{name}-{item['version']}-MaschinePlus.zip"
    version = subprocess.check_output(['git','-C',repo,'rev-parse','HEAD'],text=True).strip()
    if subprocess.check_output(['git','-C',repo,'status','--porcelain']):
        raise ValueError(f'Commit changes in {repo} before packaging')
    jv = name=='MINI-JV'
    instructions = f"""{name} {item['version']}  /  CreativeCave  /  Maschine+ 3.7.3 on NativeOS 2.4

1. Save your project and back up your SD card. Merge the included Native Instruments
   folder into the SD root. Keep unrelated files. On macOS, choose Merge, never
   Replace on a shared folder. If Merge is unavailable, copy the contents manually.
2. On Maschine+, enable Settings > System > Advanced > Custom VSTs and RESCAN.
   Choose Instrument > VST3 > CreativeCave > {name} in the first Sound slot.
{'''   MINI-JV requires your own JV-880 v1.0.0 ROMs. Use Setup.html to prepare them
   before playing. Select the five base files and any subset of SR-JV80 cards.
   Skip ROM setup if your card already has the CreativeCave ROMs and index.
   Non-commercial use only. Never share the generated files.
''' if jv else ''}
{'''   Experimental reduced-rate playback. Copy your own 512 KiB Nord Lead 2X .bin to
   Native Instruments/VST/NODALRED2X.vst3/Contents/Resources/roms/ before use.
   Keep the ROM private. Optional Nord Lead 2 programs go directly in the
   sibling Resources/banks/ folder. See Source/README.md for official downloads
   and naming rules. Use this Setup.html once for dynamic BANK and PRESET lists.
   Restart after changing banks. Keep custom .txt name files in the same order
   as the corresponding sounds. Remove obsolete labels before swapping files.
''' if name=='NODALRED2X' else ''}
{'''   M-ONE requires your own M1 Rev 19 OS pair, IC36 through IC43, IC30 or
   equivalent and a complete ALL DATA .syx. Copy to the ROMs folder inside
   M-ONE.vst3/Contents/Resources and see Source/README.md. Without these
   files the instrument remains silent. Keep your ROMs and dumps private.
   Optional Plus+1 board files go in the separate Resources/Plus1 folder.
   See Source/README.md for the seven filenames. Restart after adding files.
''' if name=='M-ONE' else ''}
{'''   D-FIFTY requires PCM and a D-50 bank. Get the factory bank from Roland.
   https://www.roland.com/us/support/by_product/all/general_apps_tools/24899a73-2733-4079-b91b-6f1015249f8b/
   Extract D50_ORIG.MID into Resources/Banks. Place your
   IC30 and IC29 files in D-FIFTY.vst3/Contents/Resources/ROMs.
   See Source/README.md for details.
''' if name=='D-FIFTY' else ''}
{'''   soniq-TS12 requires TS-12 OS 3.10 (two files) and four wave ROMs.
   See Source/README.md for filenames under Contents/Resources/roms.
   Update PANEL for the FX page. ECO bypasses the TS-12 effects. Older projects
   load with Original effects. Select ECO and save to reduce CPU use.
''' if name=='soniq-TS12' else ''}
{'''   Optional SQ80 waves and banks or Prophet 08 programs can be added in the
   Chrome installer. See Source/README.md. Starter sounds need no extra files.
''' if name in ('SQ80','Profit-08') else ''}
PANEL / once per card for all instruments
For shared PANEL updates see https://photogeen.github.io/creativecave-plugins/
Choose Custom Resources > EXPORT. Open Setup.html locally in a desktop browser,
select the exported Built-in/3.7.3 folder and prepare the setup ZIP.
With MINI-JV, also choose your ROMs or existing catalog.tsv to keep patch names.
Unpack the private ZIP and merge Native Instruments onto your SD card as above.
The setup patches five host files. Back up or manually merge any other overlays.
Enable Custom Resources and press RELOAD. Button 4 opens PANEL.
On page 1, press the 4D encoder left for BANK or right for PATCH. Turn one
click per entry. The green bar marks the active selector.

Source, documentation and original licences are included in Source.
{item['url']}/tree/{version}
Original project: {item['src']}
Panel installer: https://github.com/photogeen/creativecave-plugins
"""
    base = 'Native Instruments/Maschine Resources/Custom/3.7.3/pictures/Maschine/HW/MH1071/'
    with zipfile.ZipFile(path,'w',zipfile.ZIP_DEFLATED,compresslevel=5,strict_timestamps=False) as z:
        z.writestr('START HERE.txt',instructions)
        z.writestr('Setup.html',html)
        if name=='soniq-TS12':
            for folder in ('os','waves'):
                z.writestr(f'Native Instruments/VST/soniq-TS12.vst3/Contents/Resources/roms/{folder}/',b'')
        if name=='D-FIFTY':
            for folder in ('ROMs','Banks'):
                z.writestr(f'Native Instruments/VST/D-FIFTY.vst3/Contents/Resources/{folder}/',b'')
        if name=='M-ONE':
            for folder in ('ROMs','Plus1'):
                z.writestr(f'Native Instruments/VST/M-ONE.vst3/Contents/Resources/{folder}/',b'')
        if name=='NODALRED2X':
            for folder in ('roms','banks'):
                z.writestr(f'Native Instruments/VST/NODALRED2X.vst3/Contents/Resources/{folder}/',b'')
        z.write(hub/'panel/LICENSE.txt','Panel-LICENSE.txt')
        for f in (hub/'panel/pictures').glob('*.png'):
            z.write(f,base+'Panel/'+f.name)
        for line in (repo/'SHA256SUMS').read_text().splitlines():
            sha,key = line.split('  ',1)
            assert hashlib.sha256((repo/key).read_bytes()).hexdigest()==sha
            if key.startswith('SD/Native Instruments/VST/') and key.endswith('.so'):
                z.write(repo/key,key[3:])
            elif name=='M-ONE' and key=='SD/Native Instruments/VST/M-ONE.vst3/Contents/Resources/Banks/Fullban/Preview.m1b':
                assert (repo/'upstream/Preview.m1b').read_bytes()==(repo/key).read_bytes()
                z.write(repo/key,key[3:])
            elif name=='DEXED' and key.startswith('SD/Native Instruments/VST/DEXED.vst3/Contents/Resources/carts/') and key.endswith('.syx'):
                assert (repo/'upstream/carts'/Path(key).name).read_bytes()==(repo/key).read_bytes()
                z.write(repo/key,key[3:])
            elif name=='OxZygen' and key.startswith('SD/Native Instruments/VST/OxZygen.vst3/Contents/Resources/data/'):
                assert '..' not in Path(key).parts and (key.endswith('.flac') or key.endswith('/manifest.txt'))
                z.write(repo/key,key[3:])
            elif key.startswith('panel/') and key.endswith('.png'):
                z.write(repo/key,base+key[6:])
            else:
                raise ValueError(key)
        paths = subprocess.check_output(['git','-C',repo,'ls-files','-z']).decode().split('\0')[:-1]
        for key in paths:
            if key.startswith(('SD/','panel/')):
                continue
            assert Path(key).suffix.lower() not in {'.bin','.rom','.tsv','.pem','.key'}
            z.write(repo/key,'Source/'+key)
    with zipfile.ZipFile(path) as z:
        assert not z.testzip() and len(set(z.namelist()))==len(z.namelist())
        assert len([n for n in z.namelist() if n.endswith('.so')])==1
    print(path,hashlib.sha256(path.read_bytes()).hexdigest())

if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('builtin',type=Path)
    parser.add_argument('output',type=Path)
    args=parser.parse_args()
    args.output.mkdir(parents=True,exist_ok=True)
    html=setup(args.builtin)
    for item in json.loads((hub/'instruments.json').read_text()):
        release(item,html,args.output)
