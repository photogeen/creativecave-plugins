"""Generate the README and static project page from the same catalogue."""
import json, os
from html import escape
from pathlib import Path
os.chdir(Path(__file__).resolve().parent)
items=json.loads(Path('instruments.json').read_text())
cards=[]
rows=['# CreativeCave Plugins','CreativeCave ports instruments by [Lichthaus](https://github.com/lichthaus), [eldontyrellcorp](https://github.com/eldontyrellcorp), [sunskiefer](https://github.com/sunskiefer), [rommix0](https://github.com/rommix0), [Michi71](https://github.com/Michi71), [sd88me](https://github.com/sd88me), [3dthc](https://github.com/3dthc/OxZygen), [Fullban](https://github.com/fullbann), [GreasyCratez](https://github.com/GreasyCratez) and [saustin2010](https://github.com/saustin2010) to **standalone Maschine+**. Each Linux VST3 has a panel designed for two displays, eight touch-sensitive encoders and the buttons above them.','[Install with Chrome](https://photogeen.github.io/creativecave-plugins/installer/) · [Open the gallery](https://photogeen.github.io/creativecave-plugins/) · [Installation](#installation)']
for n,item in enumerate(items,1):
    name=item['name']
    image=f'images/{name}.png'
    instrument=f'images/instruments/{name}.png'
    retina=f'images/instruments/{name}@2x.png'
    srcset=f' srcset="{instrument} 1x, {retina} 2x"' if Path(retina).is_file() else ''
    assert Path(image).is_file() and Path(instrument).is_file()
    url=item['url']
    download=f"{url}/releases/download/v{item['version']}/{name}-{item['version']}-MaschinePlus.zip"
    rows.extend([f'## [{name}]({url})', f'[![{name} panel]({image})]({url})', item['desc'], f"**{item['spec']}** · {item['license']} · [Download SD ZIP]({download}) · [Original project]({item['src']})"])
    data={k:escape(v) for k,v in item.items() if isinstance(v,str)}
    if item['needsROM']:
        data['kind']+=' · Own ROMs required'
    cards.append(('''<article><div class="info"><small>{index:02} / {kind}</small><h2><a href="{url}">{name}</a></h2>
<p>{desc}</p><b>{spec}</b></div>
<a class="screen" href="{url}">
<img class="instrument" width="480" height="172" src="{instrument}"{srcset} alt="{name} instrument">
<img width="960" height="237" src="{image}" alt="{name} dual-display panel"></a>
<footer><span>v{version} · {license}</span><div><a href="{src}">Source ↗</a><a href="{url}">Guide ↗</a><a href="{download}">SD ZIP ↓</a><a class="zip" href="installer/?instrument={name}">Install →</a></div></footer></article>''').format(index=n,image=image,srcset=srcset,instrument=instrument,download=download,**data))
Path('index.html').write_text(Path('template.html').read_text().replace('<!-- instruments -->','\n'.join(cards)))
Path('README.md').write_text('\n\n'.join(rows)+'\n\n'+Path('INSTALL.md').read_text())
