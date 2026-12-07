# Run against pristine v2.6.3 XML files from the project root; argument is the extracted annotation ZIP.
import json,zipfile,re,unicodedata,collections,pathlib
from lxml import etree as E
z=zipfile.ZipFile(__import__('sys').argv[1]); records=json.loads(z.read('KJV.json'))['records']; unmatched=json.loads(z.read('unmatched.json'))
books=re.findall(r'"([^"]+)"',pathlib.Path('js/importKJV.js').read_text().split('const BOOKS = [')[1].split('];')[0]); ids={k:int(v) for k,v in re.findall(r'"([^"]+)": (\d+)',pathlib.Path('js/importKJV.js').read_text().split('const BOOK_IDS = {')[1].split('};')[0])}
manual={'Acts|9|11':'Arise,','John|16|19':'Do ye enquire','Mark|15|2':'Thou sayest','Matthew|26|39':'O my Father'}
def norm(s):return ' '.join(s.split())
def words(s):return list(re.finditer(r'[^\W_]+(?:-[^\W_]+)*',s,re.UNICODE))
def wordkey(x):return x.group().casefold().replace('æ','ae').replace('-','')
def align(src,spans,t):
 a,b=words(src),words(t)
 if [wordkey(x) for x in a]!=[wordkey(x) for x in b]:return []
 out=[]
 for start,end in spans:
  ix=[i for i,x in enumerate(a) if x.start()>=start and x.end()<=end]
  if not ix or any(x.start()<start<x.end() or x.start()<end<x.end() for x in a):return []
  l,r=b[ix[0]].start(),b[ix[-1]].end()
  if start==0:l=0
  if end==len(src):r=len(t)
  else:
   # Include punctuation immediately following the last spoken word, not next narration.
   while r<len(t) and t[r] in '.,;:!?':r+=1
  out.append([l,r])
 return out
report={}; canonical={}
meta=re.findall(r'id: "([^"]+)".*?xml: "\./([^\"]+)"',pathlib.Path('js/translations.js').read_text())
for tid,file in meta:
 tree=E.parse(file); root=tree.getroot(); compact=root.find('b') is not None; n=0; spans_n=0
 for book in root.xpath('./b' if compact else './/book'):
  num=ids.get(book.get('id'),0) if compact else int(book.get('number','0'))
  if num not in (40,41,42,43,44,46,47,66):continue
  for ch in book.findall('c' if compact else 'chapter'):
   for v in ch.findall('v' if compact else 'verse'):
    key=f'{books[num-1]}|{ch.get("n" if compact else "number")}|{v.get("n" if compact else "number")}'
    if key not in records or len(v):continue
    raw=v.text or ''; t=norm(raw); rec=records[key]; ss=[]
    if tid=='KJV':
     ss=rec['nightlampSpans']
     if key in unmatched:
      assert t==unmatched[key]['nightlamp']
      ss=[[t.index(manual[key]) if key in manual else 0,len(t)]]
     canonical[key]=(t,ss)
    elif tid in ['KJVA','ESV','NIV','AMP','AMPC','ASV','CSB','ENGRV','GNT','NASB','NLT','WEB']:
     src,rs=canonical[key]; ss=rs if t==src else align(src,rs,t)
     if tid=='KJVA' and not ss:
      ss=align(rec['text'],rec['spans'],t)
      if not ss and key in unmatched and key in manual:
       start=manual[key].replace('enquire','inquire'); ss=[[t.index(start),len(t)]] if start in t else []
    if not ss:continue
    # Map normalized offsets back to original text without changing a single character.
    positions=[]
    for m in re.finditer(r'\S+',raw):
     if positions:positions.append(m.start()-1)
     positions.extend(range(m.start(),m.end()))
    assert len(positions)==len(t),(key,t,raw)
    v.text=raw[:positions[ss[0][0]]]; last=None
    for a,b in ss:
     assert 0<=a<b<=len(t),(key,a,b,len(t))
     start,end=positions[a],positions[b-1]+1
     if last is not None:last.tail=raw[prev:start]
     last=E.SubElement(v,'wj');last.text=raw[start:end];prev=end
    last.tail=raw[prev:];assert ''.join(v.itertext())==raw
    n+=1;spans_n+=len(ss)
 if n:tree.write(file,encoding='UTF-8',xml_declaration=True)
 report[tid]={'verses':n,'spans':spans_n}
print(report);assert report['KJV']['verses']==2029
pathlib.Path('tools/red-letter-coverage.json').write_text(json.dumps(report,indent=2)+'\n')
