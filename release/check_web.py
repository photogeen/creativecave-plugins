"""Verify all installer bytes against clean, public inputs, without a card."""
import gzip, json, hashlib, subprocess
from pathlib import Path
hub=Path(__file__).resolve().parents[1]
web=hub/'installer'
db=json.loads((web/'catalog.json').read_text())
sha=lambda b:hashlib.sha256(b).hexdigest()
catalog=json.loads((hub/'instruments.json').read_text())
assert len(catalog)==len(db['items'])
seen=set()
def check_chunks(chunks,expected):
    for chunk in chunks:
        path=web/'data'/(chunk['hash']+'.pack')
        seen.add(path)
        raw=path.read_bytes()
        assert sha(raw)==chunk['hash'] and len(raw)==chunk['size']
        raw=gzip.decompress(raw)
        pos=0
        for path,size,digest in chunk['files']:
            assert digest==expected.pop(path)==sha(raw[pos:pos+size]),path
            pos+=size
        assert pos==len(raw)
    assert not expected
prefix='Native Instruments/Maschine Resources/Custom/3.7.3/pictures/Maschine/HW/MH1071/'
check_chunks(db['common'],{prefix+'Panel/'+p.name:sha(p.read_bytes()) for p in (hub/'panel/pictures').glob('*.png')})
for entry,item in zip(catalog,db['items']):
    assert all(item[k]==v for k,v in entry.items())
    repo=hub.parent/item['url'].split('/')[-1]
    command=['git','-C',repo]
    checks=subprocess.check_output([*command,'show',item['commit']+':SHA256SUMS'],text=True)
    tracked=set(subprocess.check_output([*command,'ls-tree','-r','--name-only',item['commit']],text=True).splitlines())
    expected={}
    for line in checks.splitlines():
        digest,key=line.split('  ',1)
        assert key in tracked and not key.lower().endswith(('.bin','.rom','.pem','.tsv','.zip'))
        expected[prefix+key[6:] if key.startswith('panel/') else key[3:]]=digest
    assert expected[item['binary']]==item['sha']
    print(item['name'],len(expected),'files')
    check_chunks(item['chunks'],expected)
assert seen==set((web/'data').glob('*'))
print(len(seen),'packs verified')
