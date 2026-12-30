(()=> {
 const $=id=>document.getElementById(id);
 function start(){
  try{
   if(!window.THREE)throw new Error('Three.js yüklenmedi: ./three.min.js');
   const T=window.THREE,canvas=$('game');
   const renderer=new T.WebGLRenderer({canvas,antialias:false,alpha:false,powerPreference:'high-performance'});
   renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.5));
   renderer.setSize(innerWidth,innerHeight,false);
   if('outputColorSpace' in renderer)renderer.outputColorSpace=T.SRGBColorSpace;else if('outputEncoding' in renderer)renderer.outputEncoding=T.sRGBEncoding;
   const scene=new T.Scene(),camera=new T.PerspectiveCamera(72,innerWidth/innerHeight,.1,220);
   const world=WS.world.create(T,scene),player=WS.player.create(T,camera,canvas);
   camera.position.set(0,5,12);
   let last=performance.now(),frames=0,acc=0,running=true;
   function resize(){
    const w=Math.max(1,innerWidth),h=Math.max(1,innerHeight);
    renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();
   }
   addEventListener('resize',resize,{passive:true});\n   canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();running=false;WS.ui.reportError('WebGL bağlamı kayboldu. Uygulamayı yeniden açın.')});\n   canvas.addEventListener('webglcontextrestored',()=>WS.ui.debug('WebGL bağlamı geri yüklendi; sahne yeniden başlatılmalı.'));
   function frame(now){
    if(!running)return;
    requestAnimationFrame(frame);
    const dt=Math.min(.04,Math.max(0,(now-last)/1000));last=now;
    player.update(dt,world);
    try{renderer.render(scene,camera)}
    catch(e){running=false;WS.ui.reportError('WebGL render: '+(e.stack||e.message));return}
    frames++;acc+=dt;
    if(acc>=1){$('coords').textContent='X: '+player.x.toFixed(1)+' · Z: '+player.z.toFixed(1)+' · '+Math.round(frames/acc)+' FPS';frames=0;acc=0}
   }
   WS.runtime={renderer,scene,camera,world,player,stop(){running=false;renderer.dispose()}};
   WS.ui.debug('WebGL hazır · '+renderer.capabilities.maxTextureSize+' max texture · DPR '+renderer.getPixelRatio());
   requestAnimationFrame(frame);
  }catch(e){WS.ui.reportError('3D başlatma başarısız: '+(e.stack||e.message))}
 }
 function controls(){
  const joy=$('joystick'),stick=$('stick'),look=$('lookzone');
  let joyId=null,lookId=null,cx=0,cy=0;
  const reset=()=>{stick.style.transform='translate(0px,0px)';WS.runtime?.player.setMove(0,0)};
  function moveJoy(e){
   const r=joy.getBoundingClientRect(),dx=e.clientX-(r.left+r.width/2),dy=e.clientY-(r.top+r.height/2);
   const len=Math.hypot(dx,dy),k=Math.min(1,42/(len||1)),x=dx*k,y=dy*k;
   stick.style.transform='translate('+x+'px,'+y+'px)';WS.runtime?.player.setMove(x/42,-y/42);
  }
  joy.addEventListener('pointerdown',e=>{if(joyId!==null)return;joyId=e.pointerId;joy.setPointerCapture(e.pointerId);moveJoy(e)});
  joy.addEventListener('pointermove',e=>{if(e.pointerId===joyId)moveJoy(e)});
  function endJoy(e){if(e.pointerId===joyId){joyId=null;reset()}}
  joy.addEventListener('pointerup',endJoy);joy.addEventListener('pointercancel',endJoy);
  look.addEventListener('pointerdown',e=>{if(lookId!==null)return;lookId=e.pointerId;cx=e.clientX;cy=e.clientY;look.setPointerCapture(e.pointerId)});
  look.addEventListener('pointermove',e=>{if(e.pointerId!==lookId)return;const dx=e.clientX-cx,dy=e.clientY-cy;cx=e.clientX;cy=e.clientY;WS.runtime?.player.look(dx,dy)});
  const endLook=e=>{if(e.pointerId===lookId)lookId=null};
  look.addEventListener('pointerup',endLook);look.addEventListener('pointercancel',endLook);
  $('jump').onclick=()=>WS.runtime?.player.jump();
  $('sprint').onpointerdown=()=>WS.runtime?.player.setSprint(true);
  $('sprint').onpointerup=()=>WS.runtime?.player.setSprint(false);
  $('sprint').onpointercancel=()=>WS.runtime?.player.setSprint(false);
  $('crouch').onclick=()=>{const p=WS.runtime?.player;if(p)p.setCrouch(!p.crouch)};
  $('use').onclick=()=>WS.ui.panel('ETKİLEŞİM','Toplama ve etkileşim sistemi Aşama 2de eklenecek.');
  document.querySelectorAll('.hotbar button').forEach(b=>b.onclick=()=>{document.querySelectorAll('.hotbar button').forEach(x=>x.classList.remove('active'));b.classList.add('active')});
  $('online').onclick=()=>WS.ui.panel('ONLINE','Sunucu listesi ve gerçek bağlantı Aşama 4te etkinleştirilecek.');
 }
 function boot(){try{controls();start();WS.build.init();WS.network.connect()}catch(e){WS.ui.reportError(e.stack||e.message)}}
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot,{once:true});else boot();
})();