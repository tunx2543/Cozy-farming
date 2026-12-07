import React, { useEffect, useRef } from 'react';
import type { AnimalEntity, OnlinePlayer, PlayerProgress, RoomState } from '../game/types';
import { VILLAGERS } from '../game/catalog';

export interface Farm3DCanvasProps {
  room: RoomState | null; player: PlayerProgress; onlinePlayers: OnlinePlayer[]; paused: boolean;
  timeOfDay: number; isRunning?: boolean; cameraZoom?: number;
  onPlayerMove: (x:number,y:number,dir:'down'|'up'|'left'|'right')=>void;
  onTileInteract: (tx:number,ty:number)=>void; onAnimalInteract:(animal:AnimalEntity)=>void;
  onVillagerInteract:(villagerId:string)=>void; onBuildingInteract:(buildingId:string)=>void;
}

type V3=[number,number,number];
type MeshPart={data:number[];color:V3};
const VERT = `
attribute vec3 position;
uniform vec2 resolution;
uniform vec2 camera;
uniform float zoom;
uniform float angle;
uniform float time;
varying float shade;
void main(){
  vec3 p=position;
  float dx=p.x-camera.x, dz=p.z-camera.y;
  float c=cos(angle), s=sin(angle);
  float sx=dx*c-dz*s;
  float depth=dx*s+dz*c;
  float tilt=0.72;
  float sy=p.y*cos(tilt)-depth*sin(tilt);
  float d=p.y*sin(tilt)+depth*cos(tilt)+18.0;
  float aspect=resolution.x/max(1.0,resolution.y);
  gl_Position=vec4(sx*zoom/(d*0.72*aspect), sy*zoom/(d*0.72), (d-4.0)/55.0, 1.0);
  shade=0.72+0.28*clamp(p.y*0.2+0.7,0.0,1.0);
  gl_PointSize=3.0;
}`;
const FRAG=`precision mediump float; uniform vec3 tint; varying float shade; void main(){gl_FragColor=vec4(tint*shade,1.0);}`;
function shader(gl:WebGLRenderingContext,type:number,src:string){const s=gl.createShader(type)!;gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(s)||'shader');return s;}
function box(out:number[],x:number,y:number,z:number,w:number,h:number,d:number){
 const x0=x-w/2,x1=x+w/2,y0=y,y1=y+h,z0=z-d/2,z1=z+d/2;
 const faces=[[x0,y0,z1,x1,y0,z1,x1,y1,z1,x0,y0,z1,x1,y1,z1,x0,y1,z1],
 [x1,y0,z0,x0,y0,z0,x0,y1,z0,x1,y0,z0,x0,y1,z0,x1,y1,z0],
 [x0,y0,z0,x0,y0,z1,x0,y1,z1,x0,y0,z0,x0,y1,z1,x0,y1,z0],
 [x1,y0,z1,x1,y0,z0,x1,y1,z0,x1,y0,z1,x1,y1,z0,x1,y1,z1],
 [x0,y1,z1,x1,y1,z1,x1,y1,z0,x0,y1,z1,x1,y1,z0,x0,y1,z0],
 [x0,y0,z0,x1,y0,z0,x1,y0,z1,x0,y0,z0,x1,y0,z1,x0,y0,z1]];
 for(const f of faces)out.push(...f);
}
function segment(out:number[],a:V3,b:V3,width:number,depth:number){
 const dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2],len=Math.hypot(dx,dy,dz)||1;
 const ux=dx/len,uy=dy/len,uz=dz/len;
 let rx=-uy,ry=ux,rz=0;const rl=Math.hypot(rx,ry)||1;rx/=rl;ry/=rl;
 const sx=uy*rz-uz*ry,sy=uz*rx-ux*rz,sz=ux*ry-uy*rx;
 const corners:number[][]=[];
 for(const t of [-1,1])for(const w of [-1,1])for(const d of [-1,1]){
  const along=t*len/2,side=w*width/2,deep=d*depth/2;
  corners.push([(a[0]+b[0])/2+ux*along+rx*side+sx*deep,(a[1]+b[1])/2+uy*along+ry*side+sy*deep,(a[2]+b[2])/2+uz*along+rz*side+sz*deep]);
 }
 const faces=[[0,1,3,0,3,2],[4,6,7,4,7,5],[0,4,5,0,5,1],[2,3,7,2,7,6],[0,2,6,0,6,4],[1,5,7,1,7,3]];
 for(const face of faces)for(const i of face)out.push(...corners[i]);
}
const MATERIALS:Record<string,V3>={boots:[.20,.12,.07],pants:[.28,.35,.52],shirt:[.35,.62,.40],skin:[.93,.67,.48],hair:[.22,.12,.07],straw:[.91,.69,.25],plaster:[.91,.79,.60],roof:[.58,.22,.16],wood:[.43,.24,.12],glass:[.32,.65,.76],feather:[.94,.88,.70],beak:[.95,.56,.12]};
function villagerPosition(v:{homeX:number;homeY:number},index:number,now:number,width:number,height:number){const phase=now/4200+index*2.17,radius=1.05+(index%3)*.22;return{x:Math.max(.5,Math.min(width-.5,v.homeX+Math.cos(phase)*radius)),y:Math.max(.5,Math.min(height-.5,v.homeY+Math.sin(phase*.83)*radius))};}
function parseObj(text:string):MeshPart[]{
 const verts:V3[]=[],parts:MeshPart[]=[];let material='shirt',data:number[]=[];
 const flush=()=>{if(data.length)parts.push({data,color:MATERIALS[material]||[.75,.72,.64]});data=[];};
 for(const line of text.split(/\r?\n/)){const p=line.trim().split(/\s+/);if(p[0]==='v')verts.push([+p[1],+p[2],+p[3]]);else if(p[0]==='usemtl'){flush();material=p[1]||'shirt';}else if(p[0]==='f'){const ids=p.slice(1).map(v=>Number(v.split('/')[0])).map(i=>i<0?verts.length+i:i-1);for(let i=1;i<ids.length-1;i++)for(const n of [ids[0],ids[i],ids[i+1]]){const v=verts[n];if(v)data.push(v[0],v[1],v[2]);}}}
 flush();return parts;
}
export const Farm3DCanvas:React.FC<Farm3DCanvasProps>=({room,player,onlinePlayers,paused,isRunning=false,timeOfDay,cameraZoom=1,onPlayerMove,onTileInteract,onAnimalInteract,onVillagerInteract,onBuildingInteract})=>{
 const canvasRef=useRef<HTMLCanvasElement>(null),interactRef=useRef<()=>void>(()=>{}),pos=useRef({x:7.5,y:8.5,dir:'down' as 'down'|'up'|'left'|'right'}),keys=useRef(new Set<string>()),model=useRef<MeshPart[]>([]),houseModel=useRef<MeshPart[]>([]),chickenModel=useRef<MeshPart[]>([]);
 const props=useRef({room,player,onlinePlayers,paused,isRunning,timeOfDay,cameraZoom,onPlayerMove,onTileInteract,onAnimalInteract,onVillagerInteract,onBuildingInteract});
 props.current={room,player,onlinePlayers,paused,isRunning,timeOfDay,cameraZoom,onPlayerMove,onTileInteract,onAnimalInteract,onVillagerInteract,onBuildingInteract};
 useEffect(()=>{const load=async(path:string,target:React.MutableRefObject<MeshPart[]>)=>{try{const response=await fetch(path);if(!response.ok)throw Error(path);target.current=parseObj(await response.text());}catch{target.current=[];}};void load('/assets/models/farmer_lowpoly.obj',model);void load('/assets/models/farmhouse_lowpoly.obj',houseModel);void load('/assets/models/chicken_lowpoly.obj',chickenModel);},[]);
 useEffect(()=>{
  const canvas=canvasRef.current;if(!canvas)return;const gl=canvas.getContext('webgl',{antialias:true,alpha:false}) as WebGLRenderingContext | null;if(!gl)return;const context:WebGLRenderingContext=gl;
  let program:WebGLProgram,buffer:WebGLBuffer;
  try{program=gl.createProgram()!;gl.attachShader(program,shader(gl,gl.VERTEX_SHADER,VERT));gl.attachShader(program,shader(gl,gl.FRAGMENT_SHADER,FRAG));gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error('link');buffer=gl.createBuffer()!;}catch(e){console.error('3D renderer:',e);return;}
  const loc={position:gl.getAttribLocation(program!,'position'),resolution:gl.getUniformLocation(program!,'resolution'),camera:gl.getUniformLocation(program!,'camera'),zoom:gl.getUniformLocation(program!,'zoom'),angle:gl.getUniformLocation(program!,'angle'),tint:gl.getUniformLocation(program!,'tint')};
  const resize=()=>{const r=canvas.getBoundingClientRect(),d=Math.min(2,window.devicePixelRatio||1);canvas.width=Math.max(320,Math.floor(r.width*d));canvas.height=Math.max(240,Math.floor(r.height*d));gl.viewport(0,0,canvas.width,canvas.height);};resize();const ro=new ResizeObserver(resize);ro.observe(canvas);
  const down=(e:KeyboardEvent)=>{const target=e.target as HTMLElement|null;if(target&&['INPUT','TEXTAREA','SELECT'].includes(target.tagName))return;const k=e.key.toLowerCase();if(['w','a','s','d','arrowup','arrowdown','arrowleft','arrowright'].includes(k)){e.preventDefault();keys.current.add(k);}if((k==='e'||k===' ')&&!e.repeat){e.preventDefault();interact();}};
  const up=(e:KeyboardEvent)=>keys.current.delete(e.key.toLowerCase());window.addEventListener('keydown',down);window.addEventListener('keyup',up);window.addEventListener('blur',()=>keys.current.clear());
  let raf=0,last=performance.now(),lastMove=0,insideHouse=false;
  const interact=()=>{const p=pos.current,r=props.current.room;if(!r)return;if(insideHouse){insideHouse=false;return;}const tx=Math.floor(p.x+(p.dir==='right'?1:p.dir==='left'?-1:0)),ty=Math.floor(p.y+(p.dir==='down'?1:p.dir==='up'?-1:0));const tile=r.tiles.find(t=>t.x===tx&&t.y===ty);if(tile?.buildingId){if(tile.buildingId==='farmhouse'){insideHouse=true;}else{props.current.onBuildingInteract(tile.buildingId);}return;}const villager=Object.values(VILLAGERS).find((v,index)=>{const q=villagerPosition(v,index,performance.now(),r.width,r.height);return Math.hypot(q.x-tx,q.y-ty)<1.2;});if(villager){props.current.onVillagerInteract(villager.id);return;}const animal=r.animals.find(a=>Math.hypot(a.x-tx,a.y-ty)<1.2);if(animal)props.current.onAnimalInteract(animal);else props.current.onTileInteract(tx,ty);};interactRef.current=interact;
  const frame=(now:number)=>{const dt=Math.min(.05,(now-last)/1000);last=now;const p=props.current,r=p.room;
   if(r&&!p.paused&&!insideHouse){const k=keys.current;let dx=Number(k.has('d')||k.has('arrowright'))-Number(k.has('a')||k.has('arrowleft')),dy=Number(k.has('s')||k.has('arrowdown'))-Number(k.has('w')||k.has('arrowup'));if(dx||dy){const len=Math.hypot(dx,dy);dx/=len;dy/=len;const moveSpeed=p.isRunning?5.0:3.1;const nx=Math.max(.25,Math.min(r.width-.25,pos.current.x+dx*dt*moveSpeed)),ny=Math.max(.25,Math.min(r.height-.25,pos.current.y+dy*dt*moveSpeed));const tile=r.tiles.find(t=>t.x===Math.floor(nx)&&t.y===Math.floor(ny));if(tile&&tile.kind!=='water'&&tile.kind!=='building'){pos.current.x=nx;pos.current.y=ny;}pos.current.dir=Math.abs(dx)>Math.abs(dy)?(dx>0?'right':'left'):(dy>0?'down':'up');if(now-lastMove>100){lastMove=now;p.onPlayerMove(pos.current.x,pos.current.y,pos.current.dir);}}}
   const calls:{data:number[];color:V3}[]=[];let verts:number[]=[];const addMesh=(mesh:MeshPart[],x:number,y:number,z:number,scale:number,color:V3)=>{for(const part of mesh){const data:number[]=[];for(let i=0;i<part.data.length;i+=3)data.push(part.data[i]*scale+x,part.data[i+1]*scale+y,part.data[i+2]*scale+z);calls.push({data,color:part.color||color});}};const draw=(x:number,y:number,z:number,w:number,h:number,d:number)=>{verts=[];box(verts,x,y,z,w,h,d);};const submit=(color:V3)=>{calls.push({data:verts,color});};
   const person=(x:number,z:number,phase:number,shirt:V3,skin:V3,hair:V3,walking:boolean)=>{
    const swing=walking?Math.sin(phase)*.22:Math.sin(phase*.25)*.015;
    const bob=walking?Math.abs(Math.sin(phase*2))*.045:Math.sin(phase*.4)*.008;
    const part=(a:V3,b:V3,w:number,d:number,color:V3)=>{const data:number[]=[];segment(data,a,b,w,d);calls.push({data,color});};
    draw(x,.48+bob,z,.38,.48,.28);submit(shirt);
    draw(x,.91+bob,z-.015,.34,.34,.32);submit(skin);
    draw(x,1.105+bob,z-.015,.35,.12,.34);submit(hair);
    draw(x-.075,.96+bob,z-.177,.035,.045,.018);submit([.10,.08,.06]);
    draw(x+.075,.96+bob,z-.177,.035,.045,.018);submit([.10,.08,.06]);
    part([x-.105,.30+bob,z],[x-.12+swing,.08,z],.115,.14,[.22,.28,.38]);
    part([x+.105,.30+bob,z],[x+.12-swing,.08,z],.115,.14,[.22,.28,.38]);
    part([x-.12+swing,.08,z],[x-.14+swing,.035,z-.045],.14,.20,[.20,.12,.07]);
    part([x+.12-swing,.08,z],[x+.14-swing,.035,z-.045],.14,.20,[.20,.12,.07]);
    part([x-.22,.69+bob,z],[x-.25-swing,.43+bob,z-.015],.105,.12,shirt);
    part([x+.22,.69+bob,z],[x+.25+swing,.43+bob,z-.015],.105,.12,shirt);
    part([x-.25-swing,.43+bob,z-.015],[x-.26-swing,.34+bob,z-.045],.09,.10,skin);
    part([x+.25+swing,.43+bob,z-.015],[x+.26+swing,.34+bob,z-.045],.09,.10,skin);
   };
   const px=pos.current.x,pz=pos.current.y;
   if(insideHouse){
    // A self-contained cozy cabin interior; gameplay state remains untouched.
    const cx=px,cz=pz;
    draw(cx,.0,cz,5.8,.18,5.8);submit([.48,.29,.16]);
    draw(cx,1.65,cz-2.8,5.8,3.2,.16);submit([.83,.69,.49]);
    draw(cx-2.8,1.65,cz, .16,3.2,5.8);submit([.78,.62,.43]);
    draw(cx+2.8,1.65,cz,.16,3.2,5.8);submit([.78,.62,.43]);
    draw(cx,1.65,cz+2.8,5.8,3.2,.16);submit([.83,.69,.49]);
    // Warm timber beams, window, rug, bed, bedside table and dining set.
    for(const z of [-2.65,2.65]){draw(cx,3.12,cz+z,5.7,.16,.16);submit([.35,.19,.10]);}
    draw(cx-1.9,1.65,cz-2.69,1.15,1.05,.035);submit([.34,.59,.69]);
    draw(cx, .12,cz+.65,2.35,.08,1.55);submit([.72,.28,.22]);
    draw(cx-1.05,.20,cz-1.35,1.65,.35,2.05);submit([.40,.22,.13]);
    draw(cx-1.05,.42,cz-1.35,1.58,.24,1.95);submit([.92,.87,.72]);
    draw(cx-.60,.58,cz-1.92,.55,.18,.48);submit([.82,.73,.58]);
    draw(cx+1.35,.12,cz-.85,.95,.24,.72);submit([.38,.22,.12]);
    draw(cx+1.35,.42,cz-.85,.86,.42,.64);submit([.65,.42,.23]);
    draw(cx+1.35,.88,cz-.85,.12,.62,.12);submit([.38,.22,.12]);
    draw(cx+.95,.12,cz+1.15,.85,.18,.85);submit([.52,.32,.18]);
    draw(cx+1.35,.48,cz+1.15,.12,.72,.12);submit([.37,.23,.13]);
    draw(cx,1.0,cz+2.68,.9,1.5,.08);submit([.48,.25,.13]);
    draw(cx,.12,cz+2.48,.55,.08,.24);submit([.72,.48,.22]);
   }else{
   const tiles=r?.tiles||[];const season=r?.season||'spring';const weather=r?.weather||'sunny';const grass:V3=weather==='snow'?[.76,.82,.81]:season==='autumn'?[.52,.47,.25]:season==='winter'?[.40,.51,.48]:season==='summer'?[.31,.55,.27]:[.35,.57,.29];for(const t of tiles){const x=t.x,z=t.y;let color:V3=t.kind==='water'?[.24,.55,.69]:t.kind==='path'?[.66,.52,.34]:t.kind==='farmable'?[.43,.29,.17]:t.kind==='plaza'?[.67,.59,.42]:grass;draw(x+.5,-.12,z+.5,.98,.18,.98);submit(color);
    if(t.tilled||t.crop){draw(x+.5,.015,z+.5,.72,.04,.72);submit(t.watered?[.20,.16,.12]:[.34,.22,.13]);}
    if(t.crop){
      const stage=Math.max(0,Math.min(3,t.crop.stage)),cropId=t.crop.cropId;
      const leaf:V3=cropId==='moonflower'?[.25,.62,.42]:cropId==='corn'?[.30,.57,.20]:[.24,.55,.25];
      const stemH=.20+stage*.18;
      for(const side of [-1,1]){const d:number[]=[];segment(d,[x+.5,.04,z+.5],[x+.5+side*.10,.04+stemH,z+.5],.075,.075);calls.push({data:d,color:leaf});}
      draw(x+.5,.08+stemH,z+.5,.09,.10,.09);submit([.35,.66,.29]);
      if(stage>=2){const fruit:V3=cropId==='tomato'?[.86,.19,.12]:cropId==='strawberry'?[.90,.22,.30]:cropId==='pumpkin'?[.96,.53,.12]:cropId==='corn'?[.94,.76,.22]:cropId==='moonflower'?[.94,.82,.36]:[.91,.89,.78];draw(x+.5,.10+stemH,z+.5,.19,.19,.19);submit(fruit);}
      if(cropId==='corn'&&stage>=1){draw(x+.5,.10+stemH*.6,z+.5,.11,stemH,.11);submit([.27,.48,.16]);}
      if(t.crop.wilted){draw(x+.5,.12+stemH,z+.5,.22,.06,.22);submit([.57,.43,.23]);}
    }
    if(t.buildingId){
      if(t.buildingId==='farmhouse'&&houseModel.current.length){addMesh(houseModel.current,x+.5,0,z+.5,.48,[.77,.61,.39]);}
      else{
        const palette:Record<string,{wall:V3;roof:V3}>={shop:{wall:[.86,.72,.48],roof:[.48,.22,.17]},barn:{wall:[.72,.34,.25],roof:[.39,.18,.14]},guild_market:{wall:[.72,.66,.84],roof:[.32,.28,.49]},fountain:{wall:[.48,.66,.72],roof:[.36,.53,.62]},shipping_bin:{wall:[.48,.31,.17],roof:[.58,.39,.20]}};
        const style=palette[t.buildingId]||{wall:[.77,.61,.39],roof:[.57,.25,.18]};
        draw(x+.5,.32,z+.5,.92,.78,.88);submit(style.wall);
        draw(x+.5,.88,z+.5,1.12,.38,1.08);submit(style.roof);
        draw(x+.5,.22,z+.045,.22,.42,.055);submit([.25,.16,.10]);
        if(t.buildingId==='fountain'){draw(x+.5,.20,z+.5,.62,.22,.62);submit([.43,.63,.70]);draw(x+.5,.52,z+.5,.18,.52,.18);submit([.38,.58,.68]);}
        if(t.buildingId==='shipping_bin'){draw(x+.5,.28,z+.5,.52,.32,.48);submit([.42,.25,.12]);}
      }
    }
    if(t.kind==='tree'){draw(x+.5,.08,z+.5,.24,1.1,.24);submit([.34,.22,.12]);draw(x+.5,1.0,z+.5,.9,.95,.9);submit([.19,.43,.22]);draw(x+.18,1.22,z+.22,.48,.48,.48);submit([.23,.49,.24]);draw(x+.78,1.18,z+.72,.52,.54,.52);submit([.25,.53,.26]);}
    if(t.weed){draw(x+.28,.12,z+.28,.08,.25,.08);submit([.28,.48,.20]);draw(x+.68,.10,z+.62,.07,.20,.07);submit([.32,.54,.22]);}
    if(t.rock){draw(x+.5,.06,z+.5,.26,.13,.22);submit([.48,.49,.46]);}
    if(t.gadget==='hay_bale'){draw(x+.5,.12,z+.5,.62,.35,.42);submit([.82,.65,.28]);}
    if(t.gadget==='flower_bed'){for(const [ox,oz,col] of [[-.18,-.15,[.92,.38,.58]],[.16,-.10,[.94,.77,.31]],[0,.18,[.68,.48,.84]]] as [number,number,V3][]){draw(x+.5+ox,.34,z+.5+oz,.12,.12,.12);submit(col);}}
    if(t.gadget==='fence'||t.gadget==='gate'){draw(x+.5,.36,z+.5,.82,.58,.10);submit([.48,.29,.15]);for(const ox of [-.34,.34]){draw(x+.5+ox,.38,z+.5,.10,.72,.14);submit([.38,.22,.12]);}}
   }
   if(r)for(const a of r.animals){
     const ax=a.x+.5,az=a.y+.5,bob=Math.sin(now/260+a.x)*.025;
     const fur:Record<string,V3>={cow:[.88,.85,.76],sheep:[.91,.88,.79],pig:[.91,.55,.57],duck:[.91,.78,.35],rabbit:[.86,.82,.75],dog:[.62,.39,.23],cat:[.42,.43,.48],chicken:[.91,.84,.68]};
     const coat=fur[a.kind]||[.78,.72,.62];
     if(a.kind==='chicken'&&chickenModel.current.length){addMesh(chickenModel.current,ax,0,az,.55,coat);continue;}
     const large=a.kind==='cow'||a.kind==='sheep'||a.kind==='pig';
     const bodyW=a.kind==='cow'?.72:a.kind==='sheep'?.58:large?.55:.42;
     const bodyH=large?.55:.36;
     draw(ax,.16+bob,az,bodyW,bodyH,.72);submit(coat);
     draw(ax,.43+bob,az-.31,large?.32:.25,large?.30:.23,.28);submit(coat);
     draw(ax-.09,.50+bob,az-.45,.045,.05,.025);submit([.12,.10,.09]);
     draw(ax+.09,.50+bob,az-.45,.045,.05,.025);submit([.12,.10,.09]);
     if(a.kind==='cow'){draw(ax+.12,.22+bob,az+.02,.22,.34,.16);submit([.20,.18,.15]);draw(ax-.12,.22+bob,az-.08,.18,.30,.15);submit([.91,.88,.80]);}
     if(a.kind==='pig'){draw(ax,.36+bob,az-.48,.18,.12,.08);submit([.75,.30,.34]);}
     if(a.kind==='sheep'){for(const ox of [-.2,0,.2]){draw(ax+ox,.43+bob,az+.12,.25,.24,.25);submit([.96,.94,.87]);}}
     if(a.kind==='duck'){draw(ax,.40+bob,az-.48,.13,.08,.22);submit([.95,.48,.08]);}
     if(a.kind==='rabbit'){draw(ax-.08,.76+bob,az-.32,.09,.34,.10);submit(coat);draw(ax+.08,.76+bob,az-.32,.09,.34,.10);submit(coat);}
     if(a.kind==='dog'||a.kind==='cat'){draw(ax+.27,.32+bob,az+.22,.14,.13,.14);submit(coat);}
     for(const ox of [-.18,.18])for(const oz of [-.22,.22]){draw(ax+ox,.025+bob,az+oz,.10,.24,.11);submit([.32,.25,.20]);}
   }
   const moving=keys.current.size>0&&!insideHouse;person(px,pz,now/(p.isRunning?88:135),[.30,.55,.78],[.91,.69,.51],[.24,.14,.09],moving);
   if(r){for(const other of p.onlinePlayers){if(other.id===p.player.playerId)continue;person(other.x,other.y,now/155+other.x,[.22,.48,.72],[.88,.69,.51],[.18,.12,.09],false);}
    for(const [index,villager] of Object.values(VILLAGERS).entries()){
      // Each villager follows a gentle, deterministic daily walking loop around their home.
      const phase=now/4200+index*2.17;
      const wander=villagerPosition(villager,index,now,r.width,r.height),vx=wander.x,vz=wander.y;
      const walking=Math.abs(Math.sin(phase))>.22;
      const near=Math.hypot(vx-px,vz-pz);
      person(vx,vz,now/145+index*2.4,[.72,.42,.30],[.91,.73,.56],[.28,.17,.12],walking);
      if(near<1.6){/* interaction key targets the villager's current home area */ }
    }}
   }
   gl.useProgram(program!);gl.uniform2f(loc.camera,px,pz);gl.uniform1f(loc.zoom,Math.max(.65,Math.min(1.8,p.cameraZoom||1)));gl.uniform1f(loc.angle,0);gl.uniform2f(loc.resolution,canvas.width,canvas.height);
   const hour=((p.timeOfDay%1)+1)%1;const night=Math.max(0,Math.min(1,(hour<.20?(0.20-hour)/.08:hour>.78?(hour-.78)/.12:0)));const dusk=Math.max(0,1-Math.abs(hour-.72)/.10)*.35;gl.clearColor(.55-night*.36+dusk*.10,.72-night*.43-dusk*.20,.48+night*.18+dusk*.02,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.enable(gl.DEPTH_TEST);
   for(const call of calls){gl.uniform3fv(loc.tint,call.color);uploadDraw(call.data);}
   // Scene is rebuilt each frame to keep tile edits and multiplayer state live.
   raf=requestAnimationFrame(frame);
  };
  function uploadDraw(data:number[]){if(!data.length)return;const ctx=gl as WebGLRenderingContext;ctx.useProgram(program!);ctx.bindBuffer(ctx.ARRAY_BUFFER,buffer!);ctx.bufferData(ctx.ARRAY_BUFFER,new Float32Array(data),ctx.DYNAMIC_DRAW);ctx.enableVertexAttribArray(loc.position);ctx.vertexAttribPointer(loc.position,3,ctx.FLOAT,false,0,0);ctx.drawArrays(ctx.TRIANGLES,0,data.length/3);}
  // Render after all uniforms are set; draw callback updates the current mesh color.
  raf=requestAnimationFrame(frame);
  const tap=(e:PointerEvent)=>{const r=props.current.room;if(!r||props.current.paused)return;const rect=canvas.getBoundingClientRect();const x=pos.current.x+(e.clientX-rect.left-rect.width/2)/Math.max(20,rect.width/5);const y=pos.current.y+(e.clientY-rect.top-rect.height/2)/Math.max(20,rect.height/5);const tx=Math.max(0,Math.min(r.width-1,Math.floor(x))),ty=Math.max(0,Math.min(r.height-1,Math.floor(y)));const villager=Object.values(VILLAGERS).find((v,index)=>{const q=villagerPosition(v,index,performance.now(),r.width,r.height);return Math.hypot(q.x-tx,q.y-ty)<1.2;});if(villager){props.current.onVillagerInteract(villager.id);return;}const tile=r.tiles.find(t=>t.x===tx&&t.y===ty);if(tile?.buildingId){if(tile.buildingId==='farmhouse'){insideHouse=true;}else{props.current.onBuildingInteract(tile.buildingId);}}else{const a=r.animals.find(v=>Math.hypot(v.x-tx,v.y-ty)<1.1);if(a)props.current.onAnimalInteract(a);else props.current.onTileInteract(tx,ty);}};
  canvas.addEventListener('pointerdown',tap);
  return()=>{cancelAnimationFrame(raf);ro.disconnect();window.removeEventListener('keydown',down);window.removeEventListener('keyup',up);canvas.removeEventListener('pointerdown',tap);gl.deleteBuffer(buffer!);gl.deleteProgram(program!);};
 },[]);
 return <div className="relative h-full w-full overflow-hidden bg-[#8caf78]" data-testid="farm-3d-container">
  <canvas ref={canvasRef} className="block h-full w-full touch-none select-none" aria-label="โลกฟาร์มสามมิติ" />
  <div className="pointer-events-none absolute left-3 top-3 rounded-xl bg-black/40 px-3 py-2 text-xs font-semibold text-white">3D FARM · WASD / E เข้า-ออกบ้าน</div>
  <div className="absolute bottom-4 right-4 grid grid-cols-3 gap-1 sm:hidden">
   <span/><button className="h-11 w-11 rounded-xl bg-black/45 text-white" onPointerDown={()=>keys.current.add('arrowup')} onPointerUp={()=>keys.current.delete('arrowup')} onPointerLeave={()=>keys.current.delete('arrowup')} onPointerCancel={()=>keys.current.delete('arrowup')}>▲</button><span/>
   <button className="h-11 w-11 rounded-xl bg-black/45 text-white" onPointerDown={()=>keys.current.add('arrowleft')} onPointerUp={()=>keys.current.delete('arrowleft')} onPointerLeave={()=>keys.current.delete('arrowleft')} onPointerCancel={()=>keys.current.delete('arrowleft')}>◀</button>
   <button className="h-11 w-11 rounded-xl bg-black/45 text-white" onClick={()=>interactRef.current()}>E</button>
   <button className="h-11 w-11 rounded-xl bg-black/45 text-white" onPointerDown={()=>keys.current.add('arrowright')} onPointerUp={()=>keys.current.delete('arrowright')} onPointerLeave={()=>keys.current.delete('arrowright')} onPointerCancel={()=>keys.current.delete('arrowright')}>▶</button>
   <span/><button className="h-11 w-11 rounded-xl bg-black/45 text-white" onPointerDown={()=>keys.current.add('arrowdown')} onPointerUp={()=>keys.current.delete('arrowdown')} onPointerLeave={()=>keys.current.delete('arrowdown')} onPointerCancel={()=>keys.current.delete('arrowdown')}>▼</button><span/>
  </div>
 </div>;
};
