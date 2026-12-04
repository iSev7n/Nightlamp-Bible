"""Convert supplied STEP archive to Nightlamp JSON. No guessed alignments."""
import sys,zipfile,re,json,collections, pathlib,html
root=pathlib.Path(__file__).resolve().parents[1]; out=root/'data/original'; out.mkdir(exist_ok=True)
z=zipfile.ZipFile(sys.argv[1]); names=z.namelist()
def lines(prefix,folder):
 for n in names:
  if '/'+folder+'/' in n and n.rsplit('/',1)[-1].startswith(prefix) and n.endswith('.txt'):
   yield from z.read(n).decode('utf-8-sig').splitlines()
def write(name,obj):
 p=out/name;p.write_text(json.dumps(obj,ensure_ascii=False,separators=(',',':')),encoding='utf8');return p.stat().st_size
books=list(json.loads((root/'data/canon.json').read_text())); codes='Gen Exo Lev Num Deu Jos Jdg Rut 1Sa 2Sa 1Ki 2Ki 1Ch 2Ch Ezr Neh Est Job Psa Pro Ecc Sng Isa Jer Lam Ezk Dan Hos Jol Amo Oba Jon Mic Nam Hab Zep Hag Zec Mal Mat Mrk Luk Jhn Act Rom 1Co 2Co Gal Eph Php Col 1Th 2Th 1Ti 2Ti Tit Phm Heb Jas 1Pe 2Pe 1Jn 2Jn 3Jn Jud Rev'.split(); mapping=dict(zip(codes,books)); verses=collections.defaultdict(lambda:collections.defaultdict(list)); occ=collections.defaultdict(lambda:collections.defaultdict(set)); lex={}; morph={}; counts=collections.Counter(); skipped=collections.Counter()
def plain(s):return html.unescape(re.sub(r'<[^>]+>','',re.sub(r'<br\s*/?>','\n',s,flags=re.I))).strip()
def ids(s):return list(dict.fromkeys(x.upper() for x in re.findall(r'[HG]\d{4,5}[A-Za-z]*(?:_[A-Za-z]+)?',s)))
for lang,prefix in [('H','TAHOT'),('G','TAGNT')]:
 for line in lines(prefix,'Translators Amalgamated OT+NT'):
  r=line.split('\t'); m=re.match(r'^(\w+)\.(\d+)\.(\d+)(.*?)#([^=]+)=(.*)$',r[0]);
  if not m or m[1] not in mapping or len(r)<6:continue
  b,c,v,alt,position,variant=m.groups(); ref=f'{int(c)}:{int(v)}';
  if lang=='H':
   word,tr,gloss,tag,grammar=r[1:6]; ii=ids(tag); lemma=r[11] if len(r)>11 else ''; editions='';
   for match in re.finditer(r'([H]\d{4,5}[A-Za-z]*(?:_[A-Za-z]+)?)=([^=/{}\\]+)=([^/{}\\]+)',lemma):
    key,form,meaning=match.groups(); lex.setdefault(key.upper(),[form,'',plain(meaning.split('»')[0]),'', 'TAHOT tagged gloss'])
  else:
   word,gloss,tag,lemma,editions=r[1:6]; a=re.match(r'^(.*?)\s+\(([^()]*)\)\s*$',word); word,tr=(a[1],a[2]) if a else (word,''); ii=ids(tag); grammar=tag.split('=',1)[1] if '=' in tag else ''; 
  if not word.strip():continue
  # retain every source row and its edition / variant designation, not a fabricated eclectic text
  verses[b][ref].append([word,tr,gloss,ii,grammar,variant,editions,alt,position]); counts[lang]+=1
  for key in ii:occ[key[:2]][key].add(f'{b}.{c}.{v}')
for line in lines('TBESG','Lexicons'):
 r=line.split('\t');
 if len(r)>=8 and re.fullmatch(r'G\d{4,5}[A-Za-z]*',r[0]):
  key=r[0].upper(); lex[key]=[r[3],r[4],plain(r[6]),plain(r[7]),'TBESG'];
  if re.fullmatch(r'G\d{4,5}[A-Za-z]*',r[2]):lex.setdefault(r[2].upper(),lex[key])
for prefix in ['TEHMC','TEGMC']:
 for line in lines(prefix,'Morphology codes'):
  r=line.split('\t');
  if len(r)>1 and re.fullmatch(r'[A-Za-z0-9:-]+',r[0]) and 'Function=' in r[1]:morph[r[0]]=r[1]
files=[]
for b,vs in verses.items():
 name=f'{b}.json';files.append([name,write(name,vs)])
for prefix in sorted(set(k[:2] for k in lex)|set(occ)):
 name=f'lex-{prefix}.json';files.append([name,write(name,{k:v for k,v in lex.items() if k.startswith(prefix)})]);name=f'occ-{prefix}.json';files.append([name,write(name,{k:sorted(v,key=lambda s:(codes.index(s.split('.')[0]),*map(int,s.split('.')[1:]))) for k,v in occ[prefix].items()})])
files.append(['morph.json',write('morph.json',morph)])
# Compact searchable lexicon index, with exact extended IDs kept.
files.append(['search.json',write('search.json',[[k,*v[:3]] for k,v in sorted(lex.items())])])
manifest={'version':1,'books':mapping,'files':files,'counts':dict(counts),'verses':sum(map(len,verses.values())),'lexicon':len(lex),'morphology':len(morph),'bytes':sum(x[1] for x in files)};write('manifest.json',manifest);print(manifest | {'files':len(files),'books':len(mapping)})
