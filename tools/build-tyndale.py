import zipfile,xml.etree.ElementTree as E,json,re,collections,pathlib
p=pathlib.Path('data/study');p.mkdir(exist_ok=True)
canon=json.load(open('data/canon.json')); ab='Gen Exod Lev Num Deut Josh Judg Ruth 1Sam 2Sam 1Kgs 2Kgs 1Chr 2Chr Ezra Neh Esth Job Ps Pr Eccl Song Isa Jer Lam Ezek Dan Hos Joel Amos Obad Jon Mic Nah Hab Zeph Hagg Zech Mal Matt Mark Luke John Acts Rom 1Cor 2Cor Gal Eph Phil Col 1Thes 2Thes 1Tim 2Tim Titus Phlm Heb Jas 1Pet 2Pet 1Jn 2Jn 3Jn Jude Rev'.split(); books=dict(zip(ab,canon)); assert len(books)==66
z=zipfile.ZipFile('/mnt/data/tyndale_open-studynotes.zip'); dz=zipfile.ZipFile('/mnt/data/TyndaleOpenBibleDictionary.zip')
def write(n,x): (p/n).write_text(json.dumps(x,ensure_ascii=False,separators=(',',':')),encoding='utf8')
def root(z,n):return E.fromstring(z.read(n))
def entry(e):
 b=e.find('body'); blocks=[]
 if b is not None:
  for x in b:
   t=' '.join(''.join(x.itertext()).split())
   if t:blocks.append([x.get('class',''),t])
 return {'title':e.findtext('title') or e.get('name',''),'ref':e.findtext('refs',''),'blocks':blocks}
by=collections.defaultdict(lambda:collections.defaultdict(list)); counts={}; coverage=set()
for f,kind in [('StudyNotes','notes'),('BookIntros','intros'),('BookIntroSummaries','summaries'),('Profiles','profiles'),('ThemeNotes','themes')]:
 rows=root(z,'Tyndale Open Study Notes/'+f+'.xml'); counts[kind]=len(rows)
 for e in rows:
  a=entry(e); m=re.fullmatch(r'(\w+)\.(\d+)\.(\d+)(?:-(?:(\d+)\.)?(\d+))?',a['ref']);
  if not m: raise ValueError(a['ref'])
  b,c,v,ec,ev=m.groups(); start=[int(c),int(v)];end=[int(ec or c),int(ev or v)];a['start']=start;a['end']=end;by[b][kind].append(a)
  if kind=='notes':
   for ch,vs in canon[books[b]].items():
    if start[0]<=int(ch)<=end[0]:
     coverage.update((b,int(ch),vv) for vv in vs if start<=[int(ch),vv]<=end)
for b,data in by.items():write(b+'.json',data)
idx=[]
for n in dz.namelist():
 if re.fullmatch(r'Articles/\w+\.xml',n):
  letter=pathlib.Path(n).stem; rows=[]
  for e in root(dz,n):
   if e.get('typename')!='Article':continue
   a=entry(e);idx.append([a['title'],letter,len(rows)]);rows.append(a)
  write('dict-'+letter+'.json',rows)
write('dictionary-index.json',idx);counts['dictionary']=len(idx);counts['numericVerseCoverage']=len(coverage)
files=sorted(x.name for x in p.glob('*.json'));write('manifest.json',{'books':books,'counts':counts,'files':files});
(p/'ATTRIBUTION.txt').write_text(z.read('Tyndale Open Study Notes/_README.txt').decode('utf8')+'\n\n'+dz.read('_README.txt').decode('utf8')+'\n\nAdapted from Tyndale Open Study Notes. The original work by Tyndale House Publishers is available for free at http://www.tyndaleopenresources.com.\nAdapted from Tyndale Open Bible Dictionary. The original work by Tyndale House Publishers is available for free at http://www.tyndaleopenresources.com.\nChanges: XML converted to JSON, markup flattened to plain text, whitespace normalized, article text indexed by book and title. Adapted datasets licensed CC BY-SA 4.0. Supplemental images, maps and charts are not included.\n',encoding='utf8');print(counts, len(files))
