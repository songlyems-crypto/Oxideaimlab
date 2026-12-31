(()=>{
'use strict';
const KEY='ws-v2-game-settings';
const defaults={quality:'auto',shadows:true,sensitivity:1};
let state={...defaults};
function load(){try{const saved=JSON.parse(localStorage.getItem(KEY)||'{}');if(['auto','low','medium','high'].includes(saved.quality))state.quality=saved.quality;if(typeof saved.shadows==='boolean')state.shadows=saved.shadows;if(Number.isFinite(saved.sensitivity))state.sensitivity=Math.max(.5,Math.min(2,saved.sensitivity))}catch(_){state={...defaults}}}
function save(){try{localStorage.setItem(KEY,JSON.stringify(state));WS.account?.queueSave?.()}catch(e){WS.ui?.debug('Ayarlar kaydedilemedi: '+e.message)}}
function apply(){WS.runtime?.applyGraphics?.(state.quality,state.shadows);WS.runtime?.player?.setSensitivity?.(state.sensitivity)}
function snapshot(){return {...state}}
function restore(v){if(!v||typeof v!=='object')return;if(['auto','low','medium','high'].includes(v.quality))state.quality=v.quality;if(typeof v.shadows==='boolean')state.shadows=v.shadows;if(Number.isFinite(v.sensitivity))state.sensitivity=Math.max(.5,Math.min(2,v.sensitivity));save();apply()}
function open(){
 const body=document.getElementById('panelBody');body.replaceChildren();
 const note=document.createElement('p');note.className='settings-note';note.textContent='Değişiklikler otomatik kaydedilir. Düşük grafik ayarı daha akıcı çalışmaya yardımcı olabilir.';body.append(note);
 const graphics=document.createElement('section');graphics.className='settings-group';const gh=document.createElement('h3');gh.textContent='GRAFİK';graphics.append(gh);
 const qLabel=document.createElement('label');qLabel.textContent='Grafik kalitesi';const q=document.createElement('select');for(const [value,label] of [['auto','Otomatik'],['low','Düşük'],['medium','Orta'],['high','Yüksek']]){const option=document.createElement('option');option.value=value;option.textContent=label;q.append(option)}q.value=state.quality;q.onchange=()=>{state.quality=q.value;save();apply()};qLabel.append(q);graphics.append(qLabel);
 const shadowLabel=document.createElement('label');shadowLabel.textContent='Gölgeler';const shadow=document.createElement('input');shadow.type='checkbox';shadow.checked=state.shadows;shadow.onchange=()=>{state.shadows=shadow.checked;save();apply()};shadowLabel.append(shadow);graphics.append(shadowLabel);body.append(graphics);
 const controls=document.createElement('section');controls.className='settings-group';const ch=document.createElement('h3');ch.textContent='KONTROLLER';controls.append(ch);
 const row=document.createElement('label');row.textContent='Kamera hassasiyeti';const range=document.createElement('input');range.type='range';range.min='.5';range.max='2';range.step='.1';range.value=String(state.sensitivity);const value=document.createElement('output');value.className='settings-value';value.textContent=Math.round(state.sensitivity*100)+'%';range.oninput=()=>{state.sensitivity=Number(range.value);value.textContent=Math.round(state.sensitivity*100)+'%';save();apply()};row.append(range,value);controls.append(row);body.append(controls);
 const layout=document.createElement('section');layout.className='settings-group';const lh=document.createElement('h3');lh.textContent='DOKUNMATİK DÜZENİ';layout.append(lh);
 const layoutNote=document.createElement('p');layoutNote.textContent='Joystick, zıplama, çömelme, toplama, koşma ve altı hızlı yuvayı sürükleyerek taşıyabilir, boyutlarını ayrı ayrı değiştirebilirsin.';layout.append(layoutNote);
 const edit=document.createElement('button');edit.className='recipe';edit.textContent='KONTROLLERİ DÜZENLE';edit.onclick=()=>{document.getElementById('panel').hidden=true;WS.controlLayout?.beginEdit?.()};layout.append(edit);
 const resetLayout=document.createElement('button');resetLayout.className='recipe';resetLayout.textContent='KONTROL YERLEŞİMİNİ SIFIRLA';resetLayout.onclick=()=>{WS.controlLayout?.reset?.();open()};layout.append(resetLayout);body.append(layout);
 const reset=document.createElement('button');reset.className='recipe';reset.textContent='VARSAYILAN AYARLARA DÖN';reset.onclick=()=>{state={...defaults};save();apply();open()};body.append(reset);
 const close=document.createElement('button');close.className='recipe';close.textContent='DEVAM ET';close.onclick=()=>{document.getElementById('panel').hidden=true};body.append(close);
 document.getElementById('panelTitle').textContent='OYUN AYARLARI';document.getElementById('panel').hidden=false;
}
window.addEventListener('ws-back-button',()=>{const panel=document.getElementById('panel'),welcome=document.getElementById('welcome');if(panel&&!panel.hidden){panel.hidden=true;return}if(welcome?.hidden)open();else if(welcome)welcome.hidden=false});
load();WS.settings={open,apply,snapshot,restore,get state(){return {...state}}};
})();