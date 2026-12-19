"""Generate browser assets from public, tracked release inputs only. Run after package.py."""
from pathlib import Path
import gzip, hashlib, json, subprocess, sys
import package
root=package.hub
web=root/'installer'
data=web/'data'
data.mkdir(exist_ok=True)
sha=lambda b:hashlib.sha256(b).hexdigest()
catalog=json.loads((root/'instruments.json').read_text())
ni='Native Instruments/'
pic=ni+'Maschine Resources/Custom/3.7.3/pictures/Maschine/HW/MH1071/'
def packs(files):
    chunks=[]
    block=bytearray()
    entries=[]
    def flush():
        if not block:return
        payload=gzip.compress(block,compresslevel=5,mtime=0)
        digest=sha(payload)
        (data/(digest+'.pack')).write_bytes(payload)
        chunks.append(dict(hash=digest,size=len(payload),files=entries.copy()))
        block.clear()
        entries.clear()
    for path,b in files:
        if len(block)+len(b)>28*1024*1024:flush()
        entries.append([path,len(b),sha(b)])
        block.extend(b)
    flush()
    return chunks
def inputs(item):
    repo=root.parent/item['url'].split('/')[-1]
    git=lambda *a: subprocess.check_output(['git','-C',repo,*a])
    assert not git('status','--porcelain')
    item['commit']=git('rev-parse','HEAD').decode().strip()
    tracked=set(git('ls-files').decode().splitlines())
    for line in (repo/'SHA256SUMS').read_text().splitlines():
        checksum,key=line.split('  ',1)
        assert key in tracked and '..' not in Path(key).parts
        b=(repo/key).read_bytes()
        assert sha(b)==checksum
        if key.startswith('panel/') and key.endswith('.png'):dest=pic+key[6:]
        else:
            assert key.startswith('SD/'+ni+'VST/'+item['name']+'.vst3/Contents/')
            assert (key.endswith('.so') or
                    (item['name']=='DEXED' and key.endswith('.syx') and b==(repo/'upstream/carts'/Path(key).name).read_bytes()) or
                    (item['name']=='OxZygen' and key.endswith(('.flac','manifest.txt'))) or
                    (item['name']=='M-ONE' and key.endswith('/Preview.m1b') and b==(repo/'upstream/Preview.m1b').read_bytes()))
            dest=key[3:]
            if key.endswith('.so'):
                item['binary']=dest
                item['sha']=checksum
        yield dest,b
# Retain known fingerprints when rolling the web installer forward. Historical
# entries include binaries released before the web installer was available.
previous=json.loads((web/'catalog.json').read_text())
history={item['name']:item['releases'] for item in previous['items']}
for item in catalog:
    item['chunks']=packs(inputs(item))
    assert item['binary']
    art=next(h for c in item['chunks'] for path,_,h in c['files'] if path.endswith('/MST_artwork_v2.png'))
    versions=item['releases']=history.get(item['name'],{})
    current=dict(binary=item['sha'],art=art)
    if versions.setdefault(item['version'],current)!=current:
        raise ValueError('Bump version for '+item['name'])
    print(item['name'],sum(c['size'] for c in item['chunks']))
panel=previous['panel']
panel['version']='1.0.4'
current=dict(lua=sha((root/'panel/PanelPage.lua.in').read_bytes()),css=sha((root/'panel/PanelPage.txt').read_bytes()))
if panel['releases'].setdefault(panel['version'],current)!=current:
    raise ValueError('Bump PANEL version')
common=packs((pic+'Panel/'+p.name,p.read_bytes()) for p in sorted((root/'panel/pictures').glob('*.png')))
# Share the offline setup code. Exclude its UI and all original NI export files.
script=package.setup(Path(sys.argv[1])).split('<script>\n',1)[1].split('if(typeof document',1)[0]
(web/'setup.js').write_text(script+'\nexport {NI,custom,romRoot,assets,assemble,zip,crc,enc,text,check};\n')
(web/'catalog.json').write_text(json.dumps(dict(items=catalog,common=common,panel=panel),ensure_ascii=False,separators=(',',':'))+'\n')
