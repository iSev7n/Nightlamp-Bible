import math, pathlib, urllib.request, concurrent.futures, time, json, io
import numpy as np
from PIL import Image
from scipy.ndimage import map_coordinates
import argparse
parser=argparse.ArgumentParser(description='Build Nightlamp offline terrain from Mapzen tiles (requires numpy, Pillow, scipy).')
parser.add_argument('--cache',type=pathlib.Path,required=True,help='Directory for downloaded Terrarium tiles')
args=parser.parse_args()
root=pathlib.Path(__file__).resolve().parent.parent
cache=args.cache.resolve();cache.mkdir(parents=True,exist_ok=True)
out=root/'assets/maps/detail';out.mkdir(parents=True,exist_ok=True)
# Coordinates aligned to 4x4 tile groups. Mapzen Terrarium tiles, web mercator source.
regions=[(8,25,25,46,39),(10,33.7,29.4,36.8,34.1),(12,34.9,31.3,35.65,32.05),(12,35.15,32.55,35.8,33.05)]
def xy(z,lon,lat):
 n=2**z
 return int((lon+180)/360*n),int((1-math.asinh(math.tan(math.radians(lat)))/math.pi)/2*n)
def lat(z,y):return math.degrees(math.atan(math.sinh(math.pi*(1-2*y/(2**z)))))
def lon(z,x):return x/(2**z)*360-180
groups=set()
for z,w,s,e,n in regions:
 x0,y0=xy(z,w,n);x1,y1=xy(z,e,s)
 # use 2x2 tile groups for closer clipping, 4x4 for wide
 step=4 if z==8 else 2
 for x in range(x0//step*step,x1+1,step):
  for y in range(y0//step*step,y1+1,step):groups.add((z,x,y,step))
tiles={(z,x+i,y+j) for z,x,y,k in groups for i in range(k) for j in range(k)}
print('groups',len(groups),'tiles',len(tiles),flush=True)
def fetch(t):
 z,x,y=t;p=cache/f'{z}-{x}-{y}.png'
 if p.exists():return
 for a in range(3):
  try:
   with urllib.request.urlopen(f'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png',timeout=18) as r: data=r.read()
   im=Image.open(io.BytesIO(data));im.verify();p.write_bytes(data);return
  except Exception as e:
   if a==2: return str(t)+': '+str(e)
   time.sleep(1+a)
with concurrent.futures.ThreadPoolExecutor(max_workers=10) as pool:
 for i,e in enumerate(pool.map(fetch,sorted(tiles))):
  if e:print('FAILED',e,flush=True)
  if i%40==0:print('fetched',i,'/',len(tiles),flush=True)
manifest=[]
for z,x,y,k in sorted(groups):
 paths=[cache/f'{z}-{x+i}-{y+j}.png' for i in range(k) for j in range(k)]
 if not all(p.exists() for p in paths):continue
 side=k*256; dem=np.zeros((side,side),dtype=np.float32)
 for i in range(k):
  for j in range(k):
   a=np.asarray(Image.open(cache/f'{z}-{x+i}-{y+j}.png').convert('RGB'),dtype=np.float32)
   dem[j*256:(j+1)*256,i*256:(i+1)*256]=a[:,:,0]*256+a[:,:,1]+a[:,:,2]/256-32768
 w,e,s,n=lon(z,x),lon(z,x+k),lat(z,y+k),lat(z,y)
 # convert Mercator rows to regular latitude grid, keeping samples native; no artificial detail.
 yy=np.linspace(n,s,side,endpoint=False)-(n-s)/side/2
 my=(1-np.arcsinh(np.tan(np.radians(yy)))/np.pi)/2*(2**z)
 row=(my-y)*256-.5
 ar=map_coordinates(dem,np.meshgrid(row,np.arange(side),indexing='ij'),order=1,mode='nearest')
 dx=(e-w)*111320*math.cos(math.radians((s+n)/2))/side;dy=(n-s)*111320/side
 gy,gx=np.gradient(ar,dy,dx)
 norm=np.sqrt(gx*gx+gy*gy+1);light=(.43*gx-.43*gy+.79)/norm
 shade=np.clip(.60+.46*light,.32,1.05)
 # light altitude colors, no inferred water or vegetation. Water drawn independently.
 t=np.clip((ar+70)/1000,0,1)
 base=np.stack([220+13*t,222-14*t,190-23*t],axis=-1)
 rgb=np.clip(base*shade[:,:,None],0,255).astype('uint8')
 name=f'{z}-{x}-{y}.webp';Image.fromarray(rgb).save(out/name,'WEBP',quality=87,method=4)
 manifest.append({'z':z,'bounds':[w,s,e,n],'file':'assets/maps/detail/'+name,'size':(out/name).stat().st_size})
 print('render',name,flush=True) if len(manifest)%30==0 else None
(out.parent/'detail-index.json').write_text(json.dumps(manifest,separators=(',',':')))
print('FINISHED',len(manifest),'/',len(groups),sum(a['size'] for a in manifest),flush=True)
