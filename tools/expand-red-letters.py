"""Project KJV speech markup onto existing English editions; no external text imported.
Run from project root with Python 3 + lxml. Existing annotations are retained.
Projection is not publisher-certified; unresolved references are reported for review.
"""
import re, json, pathlib, collections
from lxml import etree as E
P=pathlib.Path
files={'NIV':'EnglishNIVBible.xml','ESV':'EnglishESVBible.xml','NLT':'en_nlt.xml','NASB':'en_nasb.xml','CSB':'en_csb.xml'}
ids=dict((k,int(v)) for k,v in re.findall(r'"([^"]+)": (\d+)',P('js/importKJV.js').read_text().split('const BOOK_IDS = {')[1].split('};')[0]))
def verses(tree):
 for b in tree.xpath('//book|/bible/b'):
  compact=b.tag=='b'; n=ids.get(b.get('id')) if compact else int(b.get('number'))
  if n is None: continue
  for c in b.findall('c' if compact else 'chapter'):
   for v in c.findall('v' if compact else 'verse'):
    yield (n,int(c.get('n' if compact else 'number')),int(v.get('n' if compact else 'number'))),v

def plain(v):return ''.join(v.itertext())
def trim(t,a,b):
 while a<b and (t[a].isspace() or t[a] in '"“”'):a+=1
 while b>a and (t[b-1].isspace() or t[b-1] in '"“”'):b-=1
 return a,b
# Narration cues; comparison against source prevents transferring a whole verse when
# a modern edition inserts a new reporting clause. False positives are deferred.
reporting=re.compile(r'\b(?:jesus|he|she|they|john|peter|the lord|the angel)\s+(?:\*?said|saith|\*?replied|answered|asked|told|declared|continued|responded|added|cried|spoke|prayed|explained|began|turned|went on)\b',re.I)
verb=re.compile(r'\b(?:said|saith|replied|answered|asked|told|declared|continued|responded|added|cried|spoke|prayed|saying|explained|shouted|called|commanded|say|warned|instructed)\b',re.I)
# Short reporting tag only, not an independent clause.
tag=re.compile(r'^[\s,.;:!?—–*()-]*(?:(?:and|then|but)\s+)?(?:jesus|he|the lord)\s+\*?(?:said|replied|answered|asked|told|declared|continued|responded|added|cried|spoke)(?:\s+(?:to\s+)?(?:him|her|them|me|the disciples|his disciples))?[\s,.;:!?—–*()-]*$',re.I)
def punct(s):return not re.search(r'\w',s)
def project(s,v):
 t=plain(v); src=plain(s); q=[m.start() for m in re.finditer('["“”]',t)]
 if not t.strip() or len(v) or re.search(r'\[|\]|\(.*(?:manuscript|verse|omitted).*\)',t,re.I):return None
 if len(t)<len(src)*.35 or len(t)>len(src)*2.8:return None
 pre=(s.text or '').strip(); post=(s[-1].tail or '').strip(); middle=[(x.tail or '').strip() for x in s[:-1]]
 # Entire verse: source has no narration, target has no newly introduced reporting clause.
 if not pre and not post and not any(middle):
  if len(reporting.findall(t))>len(reporting.findall(src)):return None
  # Parenthetical editorial material may be narration.
  if re.search(r'\([^)]*\)',t) and not re.search(r'\([^)]*\)',src):return None
  return 'whole-verse', [trim(t,0,len(t))]
 if len(s)!=1:return None
 # Source prefix + target quoted speech. Require a reporting cue in the target prefix.
 if pre and len(q) in (1,2) and q[0]>0 and verb.search(t[:q[0]]) and re.search(r'\w',t[:q[0]]):
  if len(q)==1 and not post:return 'quote-prefix', [trim(t,q[0]+1,len(t))]
  if len(q)==2 and (post or punct(t[q[1]+1:]) or tag.fullmatch(t[q[1]+1:])):
   return 'quote-bounded',[trim(t,q[0]+1,q[1])]
 # Speech-first translation with a trailing reporting tag (e.g. Matt 14:18).
 if pre and not post and len(q)==2 and punct(t[:q[0]]) and tag.fullmatch(t[q[1]+1:]):
  return 'quote-reordered',[trim(t,q[0]+1,q[1])]
 # Split quotation interrupted only by a Jesus reporting tag.
 if pre and not post and len(q) in (3,4) and punct(t[:q[0]]) and tag.fullmatch(t[q[1]+1:q[2]]) and (len(q)==3 or punct(t[q[3]+1:])):
  return 'quote-interrupted',[trim(t,q[0]+1,q[1]),trim(t,q[2]+1,q[3] if len(q)==4 else len(t))]
 # Source speech then narration, target speech ends at a quote and narration follows.
 if not pre and post and len(q)==2 and punct(t[:q[0]]) and not punct(t[q[1]+1:]):
  return 'quote-suffix',[trim(t,q[0]+1,q[1])]
 return None

def embed(v,spans):
 raw=plain(v); assert not len(v); assert all(0<=a<b<=len(raw) for a,b in spans)
 v.text=raw[:spans[0][0]]; last=None
 for a,b in spans:
  if last is not None:last.tail=raw[end:a]
  last=E.SubElement(v,'wj');last.text=raw[a:b];end=b
 last.tail=raw[end:];assert plain(v)==raw

source={k:v for k,v in verses(E.parse('data/EnglishKJBible.xml')) if v.find('wj') is not None}
coverage=json.loads(P('tools/red-letter-coverage.json').read_text()); report={}
for tid,f in files.items():
 path=P('data')/f; tree=E.parse(str(path)); before={k:(dict(v.attrib),plain(v)) for k,v in verses(tree)}; methods=collections.Counter(); unresolved=[]; seen=set(); old=0
 for k,v in verses(tree):
  if k not in source:continue
  seen.add(k)
  if v.find('wj') is not None:old+=1;continue
  result=project(source[k],v)
  if result and all(a<b for a,b in result[1]):
   method,spans=result;embed(v,spans);methods[method]+=1
  else:unresolved.append(k)
 missing=sorted(set(source)-seen); tree.getroot().set("speechRevision","2"); tree.write(str(path),encoding='UTF-8',xml_declaration=True)
 reread=E.parse(str(path)); assert before=={k:(dict(v.attrib),plain(v)) for k,v in verses(reread)}
 n=sum(v.find('wj') is not None for k,v in verses(reread)); spans=sum(len(v.findall('wj')) for k,v in verses(reread)); coverage[tid]={'verses':n,'spans':spans}
 report[tid]={'previous':old,'added':sum(methods.values()),'total':n,'methods':dict(methods),'unresolved':unresolved,'missing':missing,'text_records_checked':len(before)}
 print(tid,old,n,dict(methods),'unresolved',len(unresolved),'missing',len(missing))
P('tools/red-letter-coverage.json').write_text(json.dumps(coverage,indent=2)+'\n');P('tools/red-letter-phase1-report.json').write_text(json.dumps(report,indent=2)+'\n')
