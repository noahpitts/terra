"""Run after editing docs/terra.css or docs/terra.js, before committing.
It stamps their contents into index.html so browsers never mix old and new files."""
import hashlib, pathlib, re
d = pathlib.Path(__file__).parent / 'docs'
p = d / 'index.html'
s = p.read_bytes().decode('utf-8')
for f in ('terra.css', 'terra.js'):
    h = hashlib.sha1((d / f).read_bytes()).hexdigest()[:8]
    s, n = re.subn(re.escape(f) + r'(\?v=\w+)?"', f'{f}?v={h}"', s)
    assert n == 1, f
p.write_bytes(s.encode('utf-8'))
