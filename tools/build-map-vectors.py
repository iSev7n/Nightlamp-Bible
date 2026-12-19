import json, numpy as np, xml.etree.ElementTree as ET, math
from pathlib import Path
from svgpathtools import parse_path
import argparse
parser=argparse.ArgumentParser(description='Build Nightlamp territory and water vectors (requires numpy and svgpathtools).')
parser.add_argument('--source',type=Path,required=True,help='Directory with Natural Earth v5.1.2 land.geojson, lakes.geojson, rivers_lake_centerlines.geojson and Wikimedia tribes.svg')
args=parser.parse_args()
src=args.source.resolve()
app=Path(__file__).resolve().parent.parent
# Natural Earth features clipped by bounding box to avoid loading global data.
bounds=(-12,5,68,55)
def intersects(points):
 if not points:return False
 x=[p[0] for p in points];y=[p[1] for p in points]
 return max(x)>=bounds[0] and min(x)<=bounds[2] and max(y)>=bounds[1] and min(y)<=bounds[3]
def clip(poly):
 # clip rings to bounded map's rectangular extent.
 for axis,limit,sign in [(0,bounds[0],1),(0,bounds[2],-1),(1,bounds[1],1),(1,bounds[3],-1)]:
  if not poly:break
  result=[];last=poly[-1];old=(last[axis]-limit)*sign>=0
  for p in poly:
   inside=(p[axis]-limit)*sign>=0
   if inside!=old:
    t=(limit-last[axis])/(p[axis]-last[axis]);result.append([last[i]+(p[i]-last[i])*t for i in range(2)])
   if inside:result.append(p)
   last=p;old=inside
  poly=result
 if len(poly)<3:return []
 return [[round(a,5),round(b,5)] for a,b,*_ in poly]
world={}
for key,file in [('land','land'),('lakes','lakes')]:
 items=[]
 for f in json.loads((src/(file+'.geojson')).read_text())['features']:
  geom=f['geometry'];groups=[geom['coordinates']] if geom['type']=='Polygon' else geom['coordinates']
  for polygon in groups:
   if not intersects(polygon[0]):continue
   outer=clip(polygon[0]);holes=[r for p in polygon[1:] if (r:=clip(p))]
   if outer:items.append([outer,*holes])
 world[key]=items
world['rivers']=[]
for f in json.loads((src/'rivers_lake_centerlines.geojson').read_text())['features']:
 geom=f['geometry'];lines=[geom['coordinates']] if geom['type']=='LineString' else geom['coordinates']
 for line in lines:
  if intersects(line):world['rivers'].append([[round(a,5),round(b,5)] for a,b,*_ in line])
(app/'data/atlas/map-vectors.json').write_text(json.dumps(world,separators=(',',':')))
print('vectors',[(k,len(v)) for k,v in world.items()])
# Source artwork is an illustrative, non-survey historical map; affine control points
# tied to known modern proposed sites, not invented boundary coordinates.
places={p['id']:p for p in json.loads((app/'data/atlas/reference-places.json').read_text())}
controls=[('ob:a160272',959,482),('ob:a513646',1338,505),('ob:a6f33c5',1254,727),('ob:aa8edd2',290,2225),('ob:a85151a',838,2216),('ob:a075d61',633,2479),('ob:a112427',964,2017),('ob:a15257a',975,1958),('ob:a231f80',1162,1887),('ob:ae023a9',558,1703),('ob:a30c937',470,1978),('ob:ac87d4c',396,2093),('ob:a3cc590',621,2174),('ob:a8554e3',932,1160),('ob:aa4680a',1032,1697)]
# Fit only verified landmark dot matches; examine residuals.
A=np.array([[x,y,1] for _,x,y in controls]);B=np.array([places[i]['c'][0][1:3] for i,_,_ in controls]);coef=np.linalg.lstsq(A,B,rcond=None)[0]
err=np.sqrt(np.sum(((A@coef-B)*[95,111])**2,axis=1))
print('control errors',[(places[i]['n'],round(e,1)) for (i,_,_),e in zip(controls,err)],'rms',np.sqrt(np.mean(err**2)))
# extract SVG path groups and original stack order, sample curves at <= 8 source px; retain CC BY-SA.
r=ET.parse(src/'tribes.svg').getroot();pmap={x.get('id'):x for x in r.iter() if x.tag.endswith('path')}
def project(x,y):return [round(float(v),5) for v in np.array([x,y,1])@coef]
def rings(id):
 p=parse_path(pmap[id].get('d'));out=[]
 for sub in p.continuous_subpaths():
  points=[]
  for seg in sub:
   count=max(2,math.ceil(seg.length(error=.1)/8))
   for i in range(count):
    pt=seg.point(i/count);points.append(project(pt.real,pt.imag))
  if points:points.append(points[0]);out.append(points)
 return out
# labels placed at visible positions from source, not polygon centroid for irregular shapes.
entries=[('path2252','Reuben',1510,2115,'Joshua 13:15–23'),('path2250','Gad',1380,1700,'Joshua 13:24–28'),('path2248','Judah',900,2130,'Joshua 15'),('path6349','Benjamin',1000,1920,'Joshua 18:11–28'),('path6347','Dan',585,1770,'Joshua 19:40–48'),('path6345','Ephraim',925,1690,'Joshua 16'),('path6285','Zebulun',981,1020,'Joshua 19:10–16'),('path6287','Issachar',1130,1140,'Joshua 19:17–23'),('path4438','Naphtali',1150,780,'Joshua 19:32–39'),('path6301','Manasseh',1100,1350,'Joshua 17:1–18; 13:29–31'),('path5058','Asher',1020,650,'Joshua 19:24–31'),('path2246','Simeon',600,2600,'Joshua 19:1–9')]
data={'title':'Joshua-era tribal allotments','source':'12 Tribes of Israel Map.svg (Richardprins, Kordas, יוסי, Janz), CC BY-SA 3.0','sourceUrl':'https://commons.wikimedia.org/wiki/File:12_Tribes_of_Israel_Map.svg','license':'https://creativecommons.org/licenses/by-sa/3.0/','note':'Approximate allotments drawn from Joshua 13–19, not modern borders or proof of control. Georeferenced illustration; boundaries are schematic.','controlRmsKm':round(float(np.sqrt(np.mean(err**2))),1),'territories':[{'name':name,'color':pmap[id].get('fill'),'label':project(x,y),'reference':ref,'rings':rings(id)} for id,name,x,y,ref in entries]}
(app/'data/atlas/territories-joshua.json').write_text(json.dumps(data,separators=(',',':'),ensure_ascii=False))
# Preserve original SVG for further modification and the independent CC BY-SA data license.
(app/'data/atlas/territories-source.svg').write_bytes((src/'tribes.svg').read_bytes())
