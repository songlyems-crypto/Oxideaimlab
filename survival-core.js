/* WILDLAND SURVIVAL: playable resource gathering + local inventory. */
(()=>{
'use strict';
const hud=document.createElement('section');hud.id='survivalHud';
hud.innerHTML='<b>ENVANTER</b><div id="shItems"></div><p id="shNear">Kaynak toplamak için yaklaş.</p><button id="shGather" disabled>TOPLA</button>';
const css=document.createElement('style');css.textContent='#survivalHud{position:fixed;z-index:14;left:12px;top:calc(12px + env(safe-area-inset-top));width:min(225px,54vw);padding:9px;background:#101b1de8;border:1px solid #c5a477;border-radius:8px;color:#f4ead7;font:600 12px system-ui;display:none;pointer-events:auto}#shItems{display:grid;grid-template-columns:1fr 1fr;gap:4px;margin-top:6px}#shItems span{padding:5px;background:#ffffff12}#shNear{margin:7px 0;font-size:11px}#shGather{width:100%;padding:9px;background:#8b552f;color:white;border:1px solid #d8b58b;font-weight:900;touch-action:manipulation}#shGather:disabled{opacity:.45}';document.head.append(css);document.body.append(hud);
const $=id=>hud.querySelector('#'+id),types=['wood','stone','metal','hqm'],names={wood:'Odun',stone:'Taş',metal:'Metal Cevheri',hqm:'HQM'},bag={wood:0,stone:0,metal:0,hqm:0};
try{const d=JSON.parse(localStorage.getItem('wildlandInventoryV1')||'{}');types.forEach(k=>bag[k]=Math.max(0,Math.floor(Number(d[k])||0)))}catch(_){}
function draw(){ $('shItems').innerHTML='';types.forEach(k=>{const e=document.createElement('span');e.textContent=names[k]+': '+bag[k];$('shItems').append(e)})}
function save(){try{localStorage.setItem('wildlandInventoryV1',JSON.stringify(bag))}catch(_){}}
draw();
let seed=(Number(localStorage.getItem('wildlandWipeSeed'))||84217)>>>0;const rnd=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296},nodes=[];
const mat={wood:new T.MeshLambertMaterial({color:0x68452d}),stone:new T.MeshLambertMaterial({color:0x858b88}),metal:new T.MeshLambertMaterial({color:0x927d68}),hqm:new T.MeshLambertMaterial({color:0x668c87,emissive:0x102a27})};
function node(type,x,z,size){const y=groundAt(x,z),g=new T.Group();g.position.set(x,y,z);
if(type==='wood'){const trunk=new T.Mesh(new T.CylinderGeometry(.22*size,.32*size,1.7*size,7),mat.wood);trunk.position.y=.85*size;g.add(trunk);const crown=new T.Mesh(new T.ConeGeometry(.95*size,2.1*size,7),new T.MeshLambertMaterial({color:activeBiome==='snow'?0x49636a:activeBiome==='desert'?0x77723b:activeBiome==='swamp'?0x354b32:0x315b3b}));crown.position.y=2.1*size;g.add(crown)}
else{const rock=new T.Mesh(new T.DodecahedronGeometry(.8*size,1),mat[type]);rock.scale.set(1.15,.8,.95);rock.position.y=.55*size;g.add(rock);if(type==='metal'||type==='hqm'){const fleck=new T.Mesh(new T.DodecahedronGeometry(.23*size,0),new T.MeshLambertMaterial({color:type==='hqm'?0x8bd4c5:0xd0a16d,emissive:type==='hqm'?0x235b50:0x33200c}));fleck.position.set(.25*size,.8*size,.25*size);g.add(fleck)}}
g.traverse(o=>{if(o.isMesh)o.castShadow=true});S.add(g);nodes.push({type,x,z,g,hp:type==='wood'?3:4,max:type==='wood'?3:4,respawn:0})}
for(let i=0;i<100;i++){const a=rnd()*Math.PI*2,r=25+Math.sqrt(rnd())*102,x=Math.cos(a)*r,z=Math.sin(a)*r;if(groundAt(x,z)<.25)continue;const q=rnd(),t=q<.48?'wood':q<.78?'stone':q<.95?'metal':'hqm';node(t,x,z,.8+rnd()*.7)}
let near=null;
function update(){const active=mode===5;hud.style.display=active?'block':'none';if(!active){near=null;$('shGather').disabled=true;return}let best=null,dist=4.2;for(const n of nodes){if(n.respawn||!n.g.visible)continue;const d=Math.hypot(px-n.x,pz-n.z);if(d<dist){best=n;dist=d}}near=best;if(best){$('shNear').textContent=names[best.type]+' · '+Math.ceil(dist)+' m · '+best.hp+'/'+best.max;$('shGather').disabled=false;$('shGather').textContent=best.type==='wood'?'ODUN TOPLA':'MADENİ KAZ'}else{$('shNear').textContent='Yakında toplanabilir kaynak yok.';$('shGather').disabled=true;$('shGather').textContent='TOPLA'}}
$('shGather').addEventListener('click',()=>{if(mode!==5||!near||!near.g.visible||Math.hypot(px-near.x,pz-near.z)>4.3){update();return}near.hp--;bag[near.type]+=near.type==='wood'?35:near.type==='stone'?22:near.type==='metal'?12:4;save();draw();if(near.hp<=0){near.g.visible=false;near.respawn=90;near=null}update()});
setInterval(()=>{nodes.forEach(n=>{if(n.respawn>0&&--n.respawn<=0){n.hp=n.max;n.g.visible=true}});update()},250);
window.WildlandSurvivalInventory={get:()=>({...bag}),save};
})();