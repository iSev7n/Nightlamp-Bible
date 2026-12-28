"""Run from the site tree after bumping all production release identifiers."""
import pathlib,json,hashlib,zipfile
base=pathlib.Path(__file__).resolve().parents[1]
meta=json.loads((base/'release.json').read_text())
assert meta['channel']=='production' and meta['version']==json.loads((base/'version.json').read_text())['version']
out=base/'reader-ui.zip'
with zipfile.ZipFile(out,'w',zipfile.ZIP_DEFLATED) as z:
 for name in ['index.html','version.json','release.json',*sorted(str(p.relative_to(base).as_posix()) for pat in ['js/*.js','css/*.css'] for p in base.glob(pat))]:
  z.write(base/name,name)
(base/'reader-ui.json').write_text(json.dumps(dict(channel='production',version=meta['version'],api=44,sha256=hashlib.sha256(out.read_bytes()).hexdigest())))
