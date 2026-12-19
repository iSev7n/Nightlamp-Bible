"""Build offline Bible vocabulary from OEWN 2025 JSON and Webster 1913 (dict.org web1913 StarDict edition).
Usage: python tools/build-lexicon.py WORDNET.zip WEBSTER.idx
No Scripture text is emitted, only vocabulary and source definitions.
"""
import collections, gzip, struct, html, json, pathlib, re, sys, unicodedata, xml.etree.ElementTree as ET, zipfile
ROOT=pathlib.Path(__file__).resolve().parents[1]
OUT=ROOT/'data/lexicon'
OUT.mkdir(exist_ok=True)
def normalize(s): return unicodedata.normalize('NFKC',s).strip().lower().replace('’',"'")
def dump(name,data):
    payload=json.dumps(data,ensure_ascii=False,separators=(',',':')).encode('utf-8')
    if name=='stats.json':(OUT/name).write_bytes(payload)
    else:(OUT/(name+'.gz')).write_bytes(gzip.compress(payload,compresslevel=9,mtime=0))
paths=list((ROOT/'data').glob('English*.xml'))+list((ROOT/'data').glob('en_*.xml'))
vocab=collections.Counter()
for p in paths:
    for _,el in ET.iterparse(p,events=('end',)):
        if el.tag.lower().split('}')[-1] in ('v','verse'):
            vocab.update(normalize(w) for w in re.findall(r"[A-Za-z]+(?:['’][A-Za-z]+)*",''.join(el.itertext())))
            el.clear()
# Candidates used only as an explicitly labeled alternate headword, not claimed exact senses.
def variants(w):
    out=set()
    if w.endswith("'s"): out.add(w[:-2])
    if len(w)>3 and w.endswith('s'): out.add(w[:-1])
    if len(w)>4 and w.endswith('es'): out.add(w[:-2])
    if len(w)>4 and w.endswith('ies'): out.add(w[:-3]+'y')
    for end in ('ed','ing','eth','est'):
        if len(w)>len(end)+2 and w.endswith(end):
            b=w[:-len(end)]; out.update((b,b+'e'))
            if len(b)>2 and b[-1]==b[-2]:out.add(b[:-1])
            if b.endswith('i'):out.add(b[:-1]+'y')
    return out
candidate=set(vocab)
for w in vocab:candidate.update(variants(w))
records=collections.defaultdict(lambda:{'modern':[],'historical':[]})
aliases=collections.defaultdict(set)
z=zipfile.ZipFile(sys.argv[1])
synsets={}
for f in z.namelist():
    if re.match(r'^(noun|verb|adj|adv)\.',f):synsets.update(json.loads(z.read(f)))
for f in z.namelist():
    if not f.startswith('entries-'):continue
    for raw,posdata in json.loads(z.read(f)).items():
        w=normalize(raw)
        if not re.fullmatch(r"[a-z]+(?:'[a-z]+)*",w):continue
        forms={normalize(form) for d in posdata.values() for form in d.get('form',[]) if isinstance(form,str)}
        if w not in candidate and not (forms & vocab.keys()):continue
        for pos,entry in posdata.items():
            for sense in entry.get('sense',[]):
                syn=synsets.get(sense['synset'],{})
                for definition in syn.get('definition',[]):
                    synonyms=[m for m in syn.get('members',[]) if normalize(m)!=w][:5]
                    row=[pos,definition,synonyms]
                    if row not in records[w]['modern']:records[w]['modern'].append(row)
        for form in forms & vocab.keys():
            if form!=w:aliases[form].add(w)
def clean(t):
    return ' '.join(html.unescape(re.sub(r'<[^>]*>','',t)).split())
# StarDict edition of dict.org web1913. Extract plain dictionary text only.
idx=pathlib.Path(sys.argv[2])
blob=gzip.open(next(idx.parent.glob('*.dict.dz')),'rb').read()
index=idx.read_bytes();offset=0
while offset<len(index):
    end=index.index(b'\0',offset)
    w=normalize(index[offset:end].decode())
    start,size=struct.unpack('>II',index[end+1:end+9])
    offset=end+9
    if w not in candidate:continue
    text=blob[start:start+size].decode('utf-8',errors='replace')
    # Each non-indented line starts a headword; source quotes are deeply indented.
    # Keep numbered definition paragraphs, skipping etymology and illustrative quotations.
    sections=re.split(r'\n(?=\S)',text)
    for block in sections:
        lines=block.splitlines()
        if not lines:continue
        # Preserve any nonnumbered body paragraphs; skip initial bracketed etymology.
        body='\n'.join(line for line in lines[1:] if not re.match(r'^ {8,}\S',line))
        # The source etymologies nest bracketed pronunciation markers.
        depth=lines[0].count('[')-lines[0].count(']')
        if depth>0:
            for j,ch in enumerate(body):
                if ch=='[':depth+=1
                if ch==']':depth-=1
                if depth<=0:body=body[j+1:];break
            else:body=''

        paragraphs=re.split(r'\n\s*\n|\n\s*(?=\d+\.\s)',body)
        definitions=[]
        for para in paragraphs:
            cleanpara=' '.join(para.split()).strip()
            cleanpara=re.sub(r'^\d+\.\s*','',cleanpara)
            if not cleanpara or cleanpara.startswith(('Syn:', 'Syn.', '{')) or len(cleanpara)>2200:continue
            if cleanpara.count(']')>cleanpara.count('[') and re.search(r'\b(?:fr\.|cf\.|akin to|L\.|Icel\.|Skr\.)',cleanpara,re.I):continue
            definitions.append(cleanpara.replace('{','').replace('}',''))
        # Some short entries have their definition on the header line itself.
        # Preserve the unmodified short entry if nothing usable was extracted.
        if not definitions and len(block)<1000:definitions=[' '.join(block.split()).replace('{','').replace('}','')]
        for definition in definitions:
            if definition not in records[w]['historical']:records[w]['historical'].append(definition)
records={w:r for w,r in records.items() if any(r.values())}
# Prefer explicit irregular forms; use suffix candidates only when no exact/explicit entry.
for w in vocab:
    if not aliases[w]:
        for v in variants(w):
            if v in records and (w not in records or w.endswith(('ed','ing','eth','est'))): aliases[w].add(v)
# A few documented historical spellings which are not modern WordNet inflections.
for w,v in {'hath':'have','doth':'do','saith':'say','shalt':'shall','wilt':'will','art':'be','wast':'be','wert':'be','spake':'speak','gat':'get','shew':'show','shewed':'show','sheweth':'show','cometh':'come','goeth':'go','taketh':'take','maketh':'make','knoweth':'know','liveth':'live','loveth':'love','giveth':'give','doeth':'do','didst':'do','hadst':'have','hast':'have'}.items():
    if w in vocab and v in records:aliases[w].add(v)
index={w:sorted(v for v in vs if v in records) for w,vs in aliases.items() if any(v in records for v in vs)}
heads=sorted(records)
dump('index.json',{'heads':heads,'aliases':index})
for letter in 'abcdefghijklmnopqrstuvwxyz':
    dump(letter+'.json',{w:records[w] for w in heads if w.startswith(letter)})
coverage=set(vocab)&(set(records)|set(index))
stats={'translations':len(paths),'surfaceWords':len(vocab),'headwords':len(heads),'wordnetHeadwords':sum(bool(r['modern']) for r in records.values()),'websterHeadwords':sum(bool(r['historical']) for r in records.values()),'aliases':len(index),'coveredSurfaceWords':len(coverage),'tokenCoverage':round(100*sum(vocab[w] for w in coverage)/sum(vocab.values()),2)}
dump('stats.json',stats)
print(stats)
