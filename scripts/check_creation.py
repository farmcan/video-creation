"""Validate the standalone public allowlist, hashes, local targets and privacy markers."""
import hashlib,json
from pathlib import Path
from html.parser import HTMLParser
from urllib.parse import urlparse,unquote
from stickers import render_stickers
from beach import render_beach
out=Path(__file__).resolve().parents[1]/'dist'
expected={'compare/index.html','index.html','ai-music/index.html','yungu/index.html','style.css','favicon.svg'}
expected.update(['shorts/index.html', 'shorts/shorts.css', 'first-three/index.html', 'after-dark/index.html', 'after-dark/album.css', 'after-dark/1.jpg', 'after-dark/2.jpg', 'after-dark/3.jpg', 'after-dark/4.jpg', 'after-dark/5.jpg', 'after-dark/6.jpg'])
from pig_lab import CODES, FILES as pig_files
from hok_atlas import FILES as atlas_files
expected.update(atlas_files)
expected.update(pig_files)
manifest=json.loads((out/'build-manifest.json').read_text())
assert set(manifest['files'])==expected
assert {str(f.relative_to(out)) for f in out.rglob('*') if f.is_file()}==expected|{'build-manifest.json'}
class Check(HTMLParser):
    def __init__(self):
        super().__init__()
        self.ids=set()
        self.urls=[]
        self.pngs=[]
    def handle_starttag(self,tag,attrs):
        for k,v in attrs:
            if k=='id':
                assert v not in self.ids,v
                self.ids.add(v)
            if k in ('src','href'):
                if tag=='img' and k=='src' and v.startswith('data:image/png;base64,'):
                    self.pngs.append(hashlib.sha256(v.encode()).digest())
                    continue
                self.urls.append(v)
approved=Check()
approved.feed(render_stickers(out.parent/'ip/crabro/stickers'))
assert len(set(approved.pngs))==len(approved.pngs)==100
beach=Check()
beach.feed(render_beach())
assert len(set(beach.pngs))==len(beach.pngs)==3
approved.pngs.extend(beach.pngs)
for item in expected:
    f=out/item
    assert not f.is_symlink() and hashlib.sha256(f.read_bytes()).hexdigest()==manifest['files'][item]
    if f.suffix == '.jpg':
        assert f.read_bytes().startswith(b'\xff\xd8') and b'Exif' not in f.read_bytes()
        continue
    t=f.read_text()
    for marker in ('/Users/','/home/','file://','library/','localhost','127.0.0.1','local/vault','private.json','Video-Creation-Archive','X-Amz-Signature','x-oss-signature','id="files"'):
        assert marker not in t,(f,marker)
    if item.endswith('html'):
        parser=Check();parser.feed(t)
        assert parser.pngs==(approved.pngs if item=='index.html' else []), 'Unexpected embedded sticker data'
        if item=='pig-lab/index.html':
            assert {url for url in parser.urls if url.endswith('.jpg')} == {f'{code}.jpg' for code in CODES}
            assert len(set(manifest['files'][f'pig-lab/{c}.jpg'] for c in CODES))==len(CODES)
            assert all(mark not in t.lower() for mark in ('<script','<iframe','data:', '<video', 'onload='))
        if item=='yungu/index.html':
            assert f.read_bytes()==(out.parent/'projects/yungu/index.html').read_bytes()
            assert '云谷园区' in t
        if item=='shorts/index.html':
            assert {'ducks','dog','sneeze','ride','study','posts'} <= parser.ids
            assert len({u for u in parser.urls if u.startswith('https://www.douyin.com/video/')}) == 27
            assert all(x not in t for x in ('{{', 'data:', '<video', '<script', '<iframe', '<img'))
        if item=='first-three/index.html':
            import re
            assert 'https://farmcan.pages.dev/creation/first-three/gallery/' in parser.urls
            assert '/api/creation/hook-shots/' not in t and 'hook-jpeg-v1-' not in t
            assert len(set(re.findall(r'https://www.douyin.com/video/[0-9]{19}', t))) == 100
            assert all(x not in t for x in ('data:image/jpeg','data:image/png','data:video','file://','<iframe','<video'))
        if item=='compare/index.html':
            assert t == (out.parent/'site/garden/compare.html').read_text()
            assert t.count('<script>') == t.count('<style>') == 1
            assert 'sample.mp4' in t and '../' in parser.urls
            assert not any(x in t for x in ('<iframe', 'data:video', 'oss://', 'https://', 'http://'))
        if item=='index.html':
            assert parser.urls.count('https://farmcan.pages.dev/creation/pig-motion/')==1
            assert parser.urls.count('https://farmcan.pages.dev/creation/pet-ip/') == 1
            assert parser.urls.count('compare/') == 1
            assert {'first-three/', 'shorts/', 'pig-lab/'} <= set(parser.urls)
            assert parser.urls.count('https://farmcan.pages.dev/creation/yungu/#walk')==1
            assert t.count('class="plot"')==6 and t.count('class="item"')>=26
            assert {'island','catalog','aquarium','screen','seeds','cast','stickers','wang','animation','anim-reuse','entry-hachiware','entry-animethod'} <= parser.ids
            assert 'entry-ying' in parser.ids and parser.urls.count('https://farmcan.pages.dev/creation/ying/') == 2
            assert '/api/creation/play/ying' not in t
            assert '#wang' in parser.urls
            assert {'entry-lihenyan','play-lihenyan'} <= parser.ids and '#play-lihenyan' in parser.urls
            assert parser.urls.count('#animation')>=2 and '#anim-reuse' in parser.urls
            assert '只带一个家属' not in t and 'entry-guest' not in parser.ids
            assert not {'entry-costume','entry-rig','files'}.intersection(parser.ids)
            assert t.count('class="actor"')>=18 and t.count('class="startFrom"')>=20
        for url in parser.urls:
            u=urlparse(url)
            if url.startswith('data:image/svg+xml;base64,'):
                import base64
                svg=base64.b64decode(url.split(',')[1],validate=True).decode()
                assert svg.startswith('<svg') and all(x not in svg.lower() for x in ('<script','href=','onload=','file://','/users/'))
                continue
            if u.scheme:
                assert u.scheme=='https',url[:64]
                continue
            if not u.path:
                assert u.fragment in parser.ids,(f,url)
            else:
                assert str((f.parent/unquote(u.path)/('index.html' if u.path.endswith('/') else '')).resolve().relative_to(out)) in expected,url
print('Public allowlist, hashes, local URLs, IDs and privacy markers passed')
