"""Rebuild from Skeleton e55d0e9b site/assets/models/body.glb.gz. Pass that path as the only argument."""
import gzip,json,struct,sys,pathlib,hashlib
root=pathlib.Path(__file__).resolve().parents[1]/'site/assets/models'
f=pathlib.Path(sys.argv[1]).read_bytes()
want=json.loads((root/'LICENCES.json').read_text())['source_sha256']
assert hashlib.sha256(f).hexdigest()==want,'input is not the body.glb.gz recorded in LICENCES.json (source_sha256)'
b=gzip.decompress(f)
L=struct.unpack_from('<I',b,12)[0]
doc=json.loads(b[20:20+L])
rig=json.loads((root/'rig.json').read_text())
parts={item['fj']:body['id'] for body in rig['bodies'] for item in body['bones']}
def array(i):
 a=doc['accessors'][i]
 v=doc['bufferViews'][a['bufferView']]
 size=3 if a['type']=='VEC3' else 1
 return struct.unpack_from('<'+str(size*a['count'])+{5123:'H',5125:'I',5126:'f'}[a['componentType']],b,28+L+v.get('byteOffset',0)+a.get('byteOffset',0))
out={}
for n in doc['nodes']:
 key=n['extras']['key']
 if key not in parts:continue
 p=doc['meshes'][n['mesh']]['primitives'][0]
 vertices=array(p['attributes']['POSITION'])
 out[key]=dict(name=n['name'],body=parts[key],xyz=[round(x*100000) for x in vertices],index=array(p['indices']))
assert set(out)==set(parts),set(parts)-set(out)
(root/'foot.json').write_text(json.dumps(out,separators=(',',':'))+'\n')
print(hashlib.sha256(f).hexdigest(),len(out))
