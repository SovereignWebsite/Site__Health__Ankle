import * as T from './vendor/three/0.180.0/three.module.min.js'
import { pivots, groupOf, axesOf } from './ankle-rig.mjs'
const $=id=>document.getElementById(id)
async function start(){
 const [foot,rig]=await Promise.all(['foot','rig'].map(async name=>{
   const res=await fetch('/assets/models/'+name+'.json',{credentials:'omit'})
   if(!res.ok)throw Error('Missing model')
   return res.json()
 }))
 const canvas=$('stage'), scene=new T.Scene(), camera=new T.OrthographicCamera(-1,1,1,-1,.01,5)
 const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:true})
 renderer.setPixelRatio(Math.min(2,devicePixelRatio))
 scene.add(new T.HemisphereLight(0xfffbf1,0x7993b3,1.6))
 for(const [x,y,z,c,p] of [[1,2,1,0xffedce,2],[-1,0,-1,0x9ceaff,2]]){
  const light=new T.DirectionalLight(c,p);light.position.set(x,y,z);scene.add(light)
 }
 const ankle=new T.Group(),heel=new T.Group()
 scene.add(ankle);ankle.add(heel)
 // Atlas meshes have a different origin: the pivots are refitted in ankle-rig.mjs (tested there).
 const piv=pivots(foot,rig)
 const origin=new T.Vector3(...piv.ankle), sub=new T.Vector3(...piv.subtalar)
 ankle.position.copy(origin)
 heel.position.subVectors(sub,origin)
 const bones=[]
 for(const [key,bone] of Object.entries(foot)){
   const geo=new T.BufferGeometry()
   geo.setAttribute('position',new T.Float32BufferAttribute(bone.xyz.map(x=>x*.00001),3))
   geo.setIndex(bone.index);geo.computeVertexNormals()
   const mesh=new T.Mesh(geo,new T.MeshStandardMaterial({color:key==='FJ3280'?0x2ca3af:0xecd6ac,roughness:.61,side:T.DoubleSide}))
   mesh.name=bone.name
   const group={shin:scene,ankle,heel}[groupOf(bone.body)]
   if(group!==scene)mesh.position.copy(group===ankle?origin:sub).negate()
   group.add(mesh);bones.push(mesh)
 }
 const inputs=[$('bend'),$('roll')]
 const axes=axesOf(rig).map(a=>new T.Vector3(...a))
 let yaw=1.25, pitch=.15
 function draw(){
   const w=canvas.clientWidth,h=canvas.clientHeight
   if(!w||!h)return
   const r=.19*Math.max(1,h/w)
   Object.assign(camera,{left:-r*w/h,right:r*w/h,top:r,bottom:-r})
   camera.updateProjectionMatrix()
   camera.position.setFromSphericalCoords(1,Math.PI/2-pitch,yaw).add(origin)
   camera.lookAt(origin)
   for(const [i,input] of inputs.entries()){
    ;[ankle,heel][i].quaternion.setFromAxisAngle(axes[i],T.MathUtils.degToRad(input.valueAsNumber))
    $(input.id+'-out').value=input.value+'°'
   }
   renderer.render(scene,camera)
 }
 new ResizeObserver(()=>{renderer.setSize(canvas.clientWidth,canvas.clientHeight,false);draw()}).observe(canvas)
 let startX,startY,a,b
 canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);startX=e.clientX;startY=e.clientY;a=yaw;b=pitch}
 canvas.onpointermove=e=>{
   if(!canvas.hasPointerCapture(e.pointerId))return
   yaw=a-(e.clientX-startX)*.012
   pitch=T.MathUtils.clamp(b+(e.clientY-startY)*.012,-1.4,1.4);draw()
 }
 canvas.onpointerup=e=>{
   if(Math.hypot(e.clientX-startX,e.clientY-startY)>5)return
   const bounds=canvas.getBoundingClientRect(),ray=new T.Raycaster()
   ray.setFromCamera({x:(e.clientX-bounds.left)*2/bounds.width-1,y:1-(e.clientY-bounds.top)*2/bounds.height},camera)
   const hit=ray.intersectObjects(bones)[0]?.object
   for(const mesh of bones)mesh.material.emissive.setHex(mesh===hit?0x92441c:0)
   $('picked').textContent=hit?.name||'Tap a bone to identify it.'
   draw()
 }
 for(const input of inputs){input.disabled=false;input.oninput=draw}
 for(const button of document.querySelectorAll('[data-angle]')){
  button.disabled=false
  button.onclick=()=>{yaw=Number(button.dataset.angle);pitch=.15
   if(button.id==='reset')for(const input of inputs)input.value=0
   draw()}
 }
 $('picked').textContent='Tap a bone to identify it. Drag to turn.'
 draw()
}
start().catch(()=>{$('picked').textContent='The model could not load. Check WebGL or reload the page.'})
