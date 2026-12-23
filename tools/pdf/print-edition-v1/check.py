"""Verify approved edition assets and all primary entry points. Run from repo root."""
from pathlib import Path
from html.parser import HTMLParser
from urllib.parse import urlsplit
import hashlib,json,re
root=Path(__file__).resolve().parents[3]
m=json.loads((root/'curriculum/print-edition-v1.json').read_text())
class Parse(HTMLParser):
 def __init__(self):super().__init__();self.links=[];self.images=[]
 def handle_starttag(self,tag,attrs):
  a=dict(attrs)
  if tag=='a' and a.get('href'):self.links.append(a)
  if tag=='img' and a.get('src'):self.images.append(a)
parser=Parse();parser.feed((root/'library/index.html').read_text())
edition=[x for x in parser.links if x.get('data-print-edition')=='v1']
assert len(edition)==7
assert len({urlsplit(x['href']).path for x in edition})==7
for f in m['files']:
 path=root/f['url'].lstrip('/')
 assert path.read_bytes().startswith(b'%PDF')
 assert hashlib.sha256(path.read_bytes()).hexdigest()==f['sha256']
 assert path.stat().st_size==f['bytes']
 assert any(a['href']==f['url']+'?edition=1' for a in edition)
 assert any(a['href']==f['previous'] for a in parser.links)
 assert (root/f['preview'].lstrip('/')).read_bytes().startswith(b'\xff\xd8')
 assert any(a['src']==f['preview'] for a in parser.images)
assert len([a for a in parser.links if a.get('data-cat')=='kids'])==9
assert len([a for a in parser.links if a.get('data-cat')=='path'])==17
h=(root/'learn/horizon/index.html').read_text()
c=(root/'learn/horizon/chapter.html').read_text()
assert 'Lesson-1-1.pdf?edition=1' in h
assert "'Lesson-1-'+(i+1)+'.pdf?edition=1'" in h
assert "'Lesson-1-'+(i+2)+'.pdf?edition=1'" in c
assert '6 pages' in h and '6 pages' in c
assert h.count('18 pages')==2 and '4 pages ↓' not in h and '10 pages ↓' not in h
assert 'bookPages=(lessonNo*3)' in h and 'solutionPage=13+lessonNo' in h
print('PASS: seven PDFs and previews, published SHA-256s, chapter links, earlier editions, Kids and practice catalog.')
try:
 import fitz
except ImportError:
 print('PyMuPDF unavailable: optional landscape/page checks skipped.')
else:
 for f in m['files']:
  with fitz.open(root/f['url'].lstrip('/')) as d:
   assert len(d)==f['pages']
   assert all(abs(p.rect.width-841.89)<1 and abs(p.rect.height-595.28)<1 and p.get_text().strip() for p in d)
 print('PASS: all page counts, extractable text and landscape sizes.')
