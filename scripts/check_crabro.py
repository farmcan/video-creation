"""Check the species-driven cast; attach --atlas to check the private photo index too."""
import argparse, json
from pathlib import Path
root=Path(__file__).resolve().parents[1]
family=root/'ip/crabro/family'
parser=argparse.ArgumentParser()
parser.add_argument('--atlas',action='store_true')
args=parser.parse_args()
def read(p):
    return json.loads(p.read_text())
cast=read(family/'registry.json')
def unique(rows,key):
    values=[r[key].casefold().strip() for r in rows]
    if not all(values) or len(set(values))!=len(values):
        raise ValueError(f'Empty or repeated {key}')
for field in ('id','scientific','taxonomy','silhouette','gesture','art'):
    unique(cast,field)
for r in cast:
    assert (family/r['art']).is_file() and r['source'].startswith('https://')
    assert all(r[x] for x in ('name','status','persona','shape','joke','scene'))
if args.atlas:
    atlas=root/'local/crab-atlas/family'
    photos=read(atlas/'species.json')
    characters=read(atlas/'characters.json')
    unique(photos,'sci')
    unique(characters,'id')
    assert {r['id'] for r in characters}=={r['id'] for r in cast}
    for s in photos:
        assert (atlas/s['img']).is_file() and all(s[x] for x in ('photo','author','license','licenseUrl','taxonomy'))
    for c in characters:
        reg=next(r for r in cast if r['id']==c['id'])
        s=photos[c['speciesIndex']-1]
        assert reg['scientific']==s['sci'] and s['sci'] in c['species'] and reg['taxonomy']==s['taxonomy']
        assert (atlas/c['src']).read_bytes()==(family/reg['art']).read_bytes()
    print(len(photos),'photo references,',len(photos)-len(cast),'unused')
print(len(cast),'characters, distinct species and signature actions')
