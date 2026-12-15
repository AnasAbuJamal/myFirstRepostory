import json, numpy as np, trimesh
from pathlib import Path
p=Path(__file__).parent
D=json.loads((p/'academy-kit.json').read_text()); dest=p/'models';dest.mkdir(exist_ok=True)
def populate(scene,name,transform,prefix):
 for i,(color,mesh) in enumerate(D['kit'][name].items()):
  v=np.asarray(mesh['p'],dtype=float).reshape(-1,3); f=np.asarray(mesh['i'],dtype=int).reshape(-1,3)
  m=trimesh.Trimesh(vertices=v,faces=f,process=False)
  m.visual=trimesh.visual.TextureVisuals(material=trimesh.visual.material.PBRMaterial(name=color,baseColorFactor=[int(color[j:j+2],16) for j in (1,3,5)]+[255],roughnessFactor=.86,metallicFactor=0))
  scene.add_geometry(m,node_name=f'{prefix}-{i}',geom_name=f'{prefix}-{i}',transform=transform)
for name in D['kit']:
 scene=trimesh.Scene();populate(scene,name,np.eye(4),name);scene.export(dest/f'{name}.glb')
scene=trimesh.Scene()
for i,n in enumerate(D['layout']):
 T=trimesh.transformations.translation_matrix([n['x'],n['y'],n['z']])@trimesh.transformations.rotation_matrix(n['ry'],[0,1,0])@trimesh.transformations.scale_matrix(n['scale']);populate(scene,n['name'],T,f'{n["name"]}-{i}')
scene.export(dest/'academy-complete.glb')
for file in dest.glob('*.glb'):
 m=trimesh.load(file,force='scene');assert len(m.geometry)>0 and np.isfinite(m.bounds).all();print(file.name,file.stat().st_size,len(m.geometry),m.bounds.tolist())
