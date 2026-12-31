const http = require("node:http");
const crypto = require("node:crypto");
const { WebSocketServer, WebSocket } = require("ws");
const { rooms, createRoom, joinRoom, leaveRoom, joinQueue, removeFromQueues } = require("./rooms");
const database = require("./db");

const PORT = Number(process.env.PORT) || 3000;
const scrypt = (password, salt) => new Promise((resolve,reject) =>
  crypto.scrypt(password, salt, 64, { N: 16384, r: 8, p: 1, maxmem: 64 * 1024 * 1024 }, (error,key) => error ? reject(error) : resolve(key))
);
function sendJson(res,status,data) {
  res.writeHead(status,{"content-type":"application/json; charset=utf-8","access-control-allow-origin":"*","access-control-allow-headers":"content-type, authorization","access-control-allow-methods":"GET, POST, PUT, OPTIONS","cache-control":"no-store"});
  res.end(JSON.stringify(data));
}
function sendAdminJson(res,status,data) {
  res.writeHead(status,{"content-type":"application/json; charset=utf-8","cache-control":"no-store","x-content-type-options":"nosniff"});
  res.end(JSON.stringify(data));
}
function readJson(req) {
  return new Promise((resolve,reject)=>{
    let body="",size=0;
    req.on("data",chunk=>{size+=chunk.length;if(size>65536){reject(new Error("BODY_TOO_LARGE"));req.destroy();return;}body+=chunk;});
    req.on("end",()=>{try{resolve(body?JSON.parse(body):{});}catch{reject(new Error("INVALID_JSON"));}});
    req.on("error",reject);
  });
}
function bearer(req) {
  const match=/^Bearer ([a-f0-9]{64})$/i.exec(req.headers.authorization||"");
  return match?match[1]:null;
}
async function accountFromRequest(req) {
  const token=bearer(req); if(!token)return null;
  return database.getAccountSession(crypto.createHash("sha256").update(token).digest("hex"));
}
const auditHashSecret=process.env.AUDIT_HASH_SECRET||"";
function auditIp(req){const x=req.headers["x-forwarded-for"];const ip=typeof x==="string"?x.split(",")[0].trim():req.socket.remoteAddress||"";return ip.replace(/^::ffff:/,"").slice(0,64)}
function maskIp(ip){if(/^\d{1,3}(\.\d{1,3}){3}$/.test(ip))return ip.split(".").slice(0,3).join(".")+".0";if(ip.includes(":"))return ip.split(":").slice(0,4).join(":")+":*";return "unavailable"}
function digestAudit(v){return auditHashSecret?crypto.createHmac("sha256",auditHashSecret).update(v).digest("hex"):null}
async function recordAudit(req,event,playerId=null,email=null){const ip=auditIp(req);try{await database.writeSecurityAudit(event,playerId,email?digestAudit(email.toLowerCase()):null,maskIp(ip),digestAudit(ip))}catch(error){console.error("Security audit write failed:",error.message)}}
function safeTokenEqual(a,b){if(typeof a!=="string"||typeof b!=="string"||!a||!b)return false;const x=Buffer.from(a),y=Buffer.from(b);return x.length===y.length&&crypto.timingSafeEqual(x,y)}

const authAttempts = new Map(),saveAttempts=new Map();
function allowAuthRequest(ip){const now=Date.now(),recent=(authAttempts.get(ip)||[]).filter(t=>now-t<60000);if(recent.length>=12){authAttempts.set(ip,recent);return false;}if(!authAttempts.has(ip)&&authAttempts.size>=5000){for(const[key,times]of authAttempts)if(!times.some(t=>now-t<60000))authAttempts.delete(key);if(authAttempts.size>=5000)return false;}recent.push(now);authAttempts.set(ip,recent);return true;}
function allowSaveRequest(ip){const now=Date.now(),recent=(saveAttempts.get(ip)||[]).filter(t=>now-t<60000);if(recent.length>=20){saveAttempts.set(ip,recent);return false}if(!saveAttempts.has(ip)&&saveAttempts.size>=5000){for(const[key,times]of saveAttempts)if(!times.some(t=>now-t<60000))saveAttempts.delete(key);if(saveAttempts.size>=5000)return false}recent.push(now);saveAttempts.set(ip,recent);return true}
function sanitizeSaveData(input) {
  const out={}, itemKeys=new Set(['wood','stone','fiber','ore','metal','axe','pickaxe','campfire','torch','storage','cloth','food','cleanWater']);
  if(input.inventory&&typeof input.inventory==='object'&&!Array.isArray(input.inventory)){
    const items=input.inventory.items&&typeof input.inventory.items==='object'?input.inventory.items:{},clean={};
    for(const key of itemKeys)if(Number.isFinite(items[key]))clean[key]=Math.max(0,Math.min(9999,Math.floor(items[key])));
    const caps={wood:100,stone:100,fiber:100,ore:100,metal:50,axe:1,pickaxe:1,campfire:10,torch:20,storage:10,cloth:100,food:10,cleanWater:10},stacks={};
    for(const key of itemKeys){const raw=input.inventory.stacks?.[key],cap=caps[key]||100,valid=Array.isArray(raw)&&raw.length<=100&&raw.every(n=>Number.isInteger(n)&&n>0&&n<=cap)&&raw.reduce((sum,n)=>sum+n,0)===(clean[key]||0);if(valid)stacks[key]=raw.slice();else{let left=clean[key]||0;stacks[key]=[];while(left>0){const amount=Math.min(cap,left);stacks[key].push(amount);left-=amount}}}
    const selected=itemKeys.has(input.inventory.selected)&&clean[input.inventory.selected]>0?input.inventory.selected:null;
    out.inventory={items:clean,hotbar:Array.isArray(input.inventory.hotbar)?Array.from({length:6},(_,i)=>itemKeys.has(input.inventory.hotbar[i])&&clean[input.inventory.hotbar[i]]>0?input.inventory.hotbar[i]:null):[],stacks,selected,toolDurability:{axe:Number.isFinite(input.inventory.toolDurability?.axe)?Math.max(0,Math.min(100,input.inventory.toolDurability.axe)):100,pickaxe:Number.isFinite(input.inventory.toolDurability?.pickaxe)?Math.max(0,Math.min(100,input.inventory.toolDurability.pickaxe)):100}};
  }
  if(input.settings&&typeof input.settings==='object'&&!Array.isArray(input.settings)){const v=input.settings;out.settings={quality:['auto','low','medium','high'].includes(v.quality)?v.quality:'auto',shadows:typeof v.shadows==='boolean'?v.shadows:true,sensitivity:Number.isFinite(v.sensitivity)?Math.max(.5,Math.min(2,v.sensitivity)):1};}
  if(input.controls&&typeof input.controls==='object'&&!Array.isArray(input.controls)){const allowed=['joystick','jump','crouch','use','sprint',...Array.from({length:6},(_,i)=>'hotbar-'+(i+1))];out.controls={};for(const id of allowed){const p=input.controls[id];if(p&&Number.isFinite(p.x)&&Number.isFinite(p.y)&&Number.isFinite(p.scale))out.controls[id]={x:Math.max(3,Math.min(97,p.x)),y:Math.max(4,Math.min(96,p.y)),scale:Math.max(.65,Math.min(1.5,p.scale))};}}

  if(input.survival&&typeof input.survival==='object'){const s={};for(const key of ['health','hunger','thirst','temperature'])if(Number.isFinite(input.survival[key]))s[key]=Math.max(0,Math.min(100,input.survival[key]));out.survival=s;}
  if(Array.isArray(input.buildings))out.buildings=input.buildings.filter(v=>v&&typeof v==='object'&&!Array.isArray(v)&&typeof v.id==='string'&&v.id.length<=64&&['foundation','wall','door','floor','roof','storage'].includes(v.type)&&[v.x,v.y,v.z,v.rotation].every(Number.isFinite)&&Math.abs(v.x)<=75&&Math.abs(v.y)<=50&&Math.abs(v.z)<=75&&Number.isInteger(v.level)&&v.level>=1&&v.level<=3).slice(0,250);
  if(input.environment&&typeof input.environment==='object'){const e={};if(Number.isFinite(input.environment.clock))e.clock=((input.environment.clock%720)+720)%720;if(Number.isInteger(input.environment.weatherIndex))e.weatherIndex=Math.max(0,Math.min(3,input.environment.weatherIndex));if(Array.isArray(input.environment.fires))e.fires=input.environment.fires.filter(v=>v&&Number.isFinite(v.x)&&Number.isFinite(v.z)&&Math.abs(v.x)<=90&&Math.abs(v.z)<=90).slice(0,30);out.environment=e;}
  if(input.map&&typeof input.map==='object'){const m={};if(Array.isArray(input.map.explored))m.explored=input.map.explored.filter(v=>typeof v==='string'&&/^-?\d+,-?\d+$/.test(v)).slice(0,400);if(Array.isArray(input.map.markers))m.markers=input.map.markers.filter(v=>v&&Number.isFinite(v.x)&&Number.isFinite(v.z)&&Math.abs(v.x)<=90&&Math.abs(v.z)<=90&&typeof v.name==='string').slice(0,20).map(v=>({x:v.x,z:v.z,name:v.name.slice(0,32),type:['general','camp','resource','explore'].includes(v.type)?v.type:'general'}));out.map=m;}
  if(Array.isArray(input.resources))out.resources=input.resources.filter(v=>v&&typeof v.id==='string'&&v.id.length<=40&&Number.isFinite(v.amount)&&Number.isFinite(v.respawn)).slice(0,300).map(v=>({id:v.id,amount:Math.max(0,Math.min(100,Math.floor(v.amount))),respawn:Math.max(0,Math.min(Date.now()+120000,v.respawn))}));if(input.quests&&typeof input.quests==='object'&&!Array.isArray(input.quests)){out.quests={};for(const [key,value] of Object.entries(input.quests).slice(0,30))if(/^[a-z0-9_-]{1,32}$/i.test(key)&&value&&typeof value==='object')out.quests[key]={count:Math.max(0,Math.min(1000,Math.floor(Number(value.count)||0))),claimed:!!value.claimed}}if(input.character&&typeof input.character==='object')out.character={name:typeof input.character.name==='string'?input.character.name.replace(/[^a-zA-Z0-9_ -]/g,'').slice(0,18):'Gezgin',preset:['traveler','forest','explorer'].includes(input.character.preset)?input.character.preset:'traveler'};
  return out;
}
async function handleApi(req,res) {
  const path=new URL(req.url,"http://localhost").pathname;
  if(req.method==="OPTIONS"){res.writeHead(204,{"access-control-allow-origin":"*","access-control-allow-headers":"content-type, authorization","access-control-allow-methods":"GET, POST, PUT, OPTIONS"});res.end();return true;}
  if(path==="/admin/audit"&&req.method==="GET"){
    const expected=process.env.ADMIN_AUDIT_TOKEN||"",supplied=(req.headers.authorization||"").replace(/^Bearer /i,"");
    if(!safeTokenEqual(supplied,expected)){sendAdminJson(res,403,{error:"FORBIDDEN"});return true;}
    try{sendAdminJson(res,200,{logs:await database.readSecurityAudit(new URL(req.url,"http://localhost").searchParams.get("limit")),retentionDays:90})}
    catch(error){sendAdminJson(res,503,{error:error.message||"AUDIT_UNAVAILABLE"})}return true;
  }
  if(path.startsWith("/auth/")) {
    const ip=(req.headers["x-forwarded-for"]||req.socket.remoteAddress||"unknown").toString().split(",")[0].trim();
    if(!allowAuthRequest(ip)){sendJson(res,429,{error:"RATE_LIMITED",message:"Çok fazla deneme yapıldı. Bir dakika sonra tekrar dene."});return true;}
    try {
      if(path==="/auth/register"&&req.method==="POST") {
        const body=await readJson(req),username=typeof body.username==="string"?body.username.trim():"",email=typeof body.email==="string"?body.email.trim().toLowerCase():"",password=typeof body.password==="string"?body.password:"";
        if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)||email.length>254){await recordAudit(req,"register_rejected",null,email||null);sendJson(res,400,{error:"EMAIL_INVALID",message:"Geçerli bir e-posta adresi gir."});return true;}
        if(!/^[a-zA-Z0-9_]{3,18}$/.test(username)) {sendJson(res,400,{error:"USERNAME_INVALID",message:"Kullanıcı adı 3-18 karakter olmalı; harf, rakam ve alt çizgi kullan."});return true;}
        if(Buffer.byteLength(password,"utf8")<10||Buffer.byteLength(password,"utf8")>72) {sendJson(res,400,{error:"PASSWORD_INVALID",message:"Parola 10-72 bayt uzunluğunda olmalı."});return true;}
        const salt=crypto.randomBytes(16).toString("hex"),hash=(await scrypt(password,salt)).toString("hex");
        const account=await database.createAccount(username,email,hash,salt);await recordAudit(req,"register_success",account.playerId,email);
        const token=crypto.randomBytes(32).toString("hex"),expiresAt=new Date(Date.now()+7*24*60*60*1000);
        await database.createAccountSession(account.playerId,crypto.createHash("sha256").update(token).digest("hex"),expiresAt);
        sendJson(res,201,{token,playerKey:account.playerId,username,email,profile:account.profile,expiresAt});return true;
      }
      if(path==="/auth/login"&&req.method==="POST") {
        const body=await readJson(req),username=typeof body.login==="string"?body.login.trim().toLowerCase():typeof body.username==="string"?body.username.trim().toLowerCase():"",password=typeof body.password==="string"?body.password:"";
        if(!username||!password||Buffer.byteLength(password,"utf8")>72){sendJson(res,400,{error:"CREDENTIALS_INVALID",message:"Kullanıcı adı veya parola geçersiz."});return true;}
        const account=await database.findAccount(username);
        if(!account){await recordAudit(req,"login_failed");sendJson(res,401,{error:"LOGIN_FAILED",message:"E-posta/kullanıcı adı veya parola hatalı."});return true;}
        const candidate=await scrypt(password,account.password_salt),expected=Buffer.from(account.password_hash,"hex");
        if(candidate.length!==expected.length||!crypto.timingSafeEqual(candidate,expected)){await recordAudit(req,"login_failed",account.player_id,account.email);sendJson(res,401,{error:"LOGIN_FAILED",message:"E-posta/kullanıcı adı veya parola hatalı."});return true;}
        await recordAudit(req,"login_success",account.player_id,account.email);
        const token=crypto.randomBytes(32).toString("hex"),expiresAt=new Date(Date.now()+7*24*60*60*1000);
        await database.createAccountSession(account.player_id,crypto.createHash("sha256").update(token).digest("hex"),expiresAt);
        sendJson(res,200,{token,playerKey:account.player_id,username:account.username,email:account.email,profile:account.profile,expiresAt});return true;
      }
      if(path==="/auth/refresh"&&req.method==="POST") { const current=bearer(req);if(!current){sendJson(res,401,{error:'SESSION_INVALID'});return true;}const next=crypto.randomBytes(32).toString('hex'),expiresAt=new Date(Date.now()+7*24*60*60*1000),account=await database.rotateAccountSession(crypto.createHash('sha256').update(current).digest('hex'),crypto.createHash('sha256').update(next).digest('hex'),expiresAt);if(!account){sendJson(res,401,{error:'SESSION_INVALID'});return true;}sendJson(res,200,{token:next,playerKey:account.player_id,username:account.username,email:account.email,profile:account.profile,expiresAt});return true;}
      if(path==="/auth/me"&&req.method==="GET") {
        const account=await accountFromRequest(req);if(!account){sendJson(res,401,{error:"SESSION_INVALID"});return true;}
        sendJson(res,200,{playerKey:account.player_id,username:account.username,email:account.email,profile:account.profile});return true;
      }
      if(path==="/auth/profile"&&req.method==="PUT") {
        const account=await accountFromRequest(req);if(!account){sendJson(res,401,{error:"SESSION_INVALID"});return true;}
        const body=await readJson(req),name=typeof body.name==="string"?body.name.trim():"";
        const preset=["traveler","forest","explorer"].includes(body.preset)?body.preset:"traveler";
        if(!name||name.length>18){sendJson(res,400,{error:"PROFILE_INVALID"});return true;}
        const profile={name,preset};await database.updateAccountProfile(account.player_id,profile);
        sendJson(res,200,{profile});return true;
      }
      if(path==="/auth/logout"&&req.method==="POST") {
        const token=bearer(req),account=await accountFromRequest(req);if(token)await database.deleteAccountSession(crypto.createHash("sha256").update(token).digest("hex"));if(account)await recordAudit(req,"logout",account.player_id,account.email);
        sendJson(res,200,{ok:true});return true;
      }
      sendJson(res,404,{error:"NOT_FOUND"});return true;
    } catch(error) {
      const status=(error.message==="USERNAME_TAKEN"||error.message==="EMAIL_TAKEN")?409:error.message==="DATABASE_UNAVAILABLE"?503:error.message==="BODY_TOO_LARGE"?413:400;
      sendJson(res,status,{error:error.message||"REQUEST_FAILED"});return true;
    }
  }

  if(path==="/game/save"&&req.method==="POST") {
    const ip=(req.headers['x-forwarded-for']||req.socket.remoteAddress||'unknown').toString().split(',')[0].trim();if(!allowSaveRequest(ip)){sendJson(res,429,{error:'RATE_LIMITED'});return true}
    try {
      const account=await accountFromRequest(req);
      if(!account){sendJson(res,401,{error:"SESSION_INVALID"});return true;}
      const body=await readJson(req),serverId=typeof body.serverId==="string"?body.serverId:"official-1x";
      if(!SERVER_DEFS.some(item=>item.id===serverId)){sendJson(res,400,{error:"SERVER_INVALID"});return true;}
      if(!body.data||typeof body.data!=="object"||Array.isArray(body.data)){sendJson(res,400,{error:"SAVE_INVALID"});return true;}
      const data=sanitizeSaveData(body.data);
      const encoded=JSON.stringify(data);
      if(Buffer.byteLength(encoded,"utf8")>60000){sendJson(res,413,{error:"SAVE_TOO_LARGE"});return true;}
      await database.saveGameState(account.player_id,serverId,data);
      sendJson(res,200,{ok:true,serverId,savedAt:new Date().toISOString()});return true;
    } catch(error){sendJson(res,error.message==="DATABASE_UNAVAILABLE"?503:400,{error:error.message||"SAVE_FAILED"});return true;}
  }
  if(path==="/game/load"&&req.method==="GET") {
    try {
      const account=await accountFromRequest(req);
      if(!account){sendJson(res,401,{error:"SESSION_INVALID"});return true;}
      const serverId=new URL(req.url,"http://localhost").searchParams.get("serverId")||"official-1x";
      if(!SERVER_DEFS.some(item=>item.id===serverId)){sendJson(res,400,{error:"SERVER_INVALID"});return true;}
      const saved=await database.loadGameState(account.player_id,serverId);
      sendJson(res,200,{serverId,save:saved?saved.data:null,updatedAt:saved?saved.updatedAt:null,recovered:!!saved?.recovered});return true;
    } catch(error){sendJson(res,error.message==="DATABASE_UNAVAILABLE"?503:400,{error:error.message||"LOAD_FAILED"});return true;}
  }
  if(path==="/servers") {sendJson(res,200,{servers:getServerList()});return true;}
  if(path==="/health") {
    try{const db=await database.health();sendJson(res,200,{ok:true,service:"wildland-survival-server",database:db});}
    catch{sendJson(res,200,{ok:true,service:"wildland-survival-server",database:{configured:false,connected:false}});}
    return true;
  }
  return false;
}
const server = http.createServer(async (req,res) => {
  try { if(await handleApi(req,res))return;res.writeHead(404);res.end("Not found"); }
  catch(error){sendJson(res,500,{error:"INTERNAL_ERROR"});}
});

const wss = new WebSocketServer({ server, maxPayload: 8192 });
const clients = new Map();
const playerRooms = new Map();
const playerServers = new Map();
const serverPlayers = new Map();
const SERVER_DEFS = [
  { id: "official-1x", name: "Resmî 1X", category: "official", multiplier: 1, maxPlayers: 100, map: "Ada" },
  { id: "loot-2x", name: "2X Loot", category: "community", multiplier: 2, maxPlayers: 100, map: "Ada" },
  { id: "loot-3x", name: "3X Loot", category: "community", multiplier: 3, maxPlayers: 100, map: "Ada" },
  { id: "loot-5x", name: "5X Loot", category: "community", multiplier: 5, maxPlayers: 100, map: "Ada" },
  { id: "loot-10x", name: "10X Loot", category: "community", multiplier: 10, maxPlayers: 100, map: "Ada" },
  { id: "loot-50x", name: "50X Loot", category: "community", multiplier: 50, maxPlayers: 100, map: "Ada" }
];
for (const def of SERVER_DEFS) serverPlayers.set(def.id, new Set());
function getServerList() {
  return SERVER_DEFS.map(s => ({ ...s, players: serverPlayers.get(s.id).size, online: true }));
}
function broadcastServerList() { const payload={servers:getServerList()}; for(const client of clients.values()) send(client,'server_list',payload); }
const lastMessageAt = new Map();const lastStateAt=new Map();
const persistentIds = new Map();
const playerStates = new Map();
const lastPersistAt = new Map();
const sleepersByServer = new Map();
const buildsByServer = new Map();

const buildLoads = new Map();
const worldObjectsByServer = new Map();
const worldObjectLoads = new Map();
const resourceStatesByServer=new Map(),resourceStateLoads=new Map();
function validWorldObject(o) { return o && typeof o === 'object' && !Array.isArray(o) && typeof o.id === 'string' && /^[0-9a-f-]{36}$/i.test(o.id) && ['foundation','wall','door','floor','roof','storage'].includes(o.type) && [o.x,o.y,o.z,o.rotation].every(Number.isFinite) && Math.abs(o.x)<=75 && Math.abs(o.y)<=50 && Math.abs(o.z)<=75 && Number.isInteger(o.level) && o.level>=1 && o.level<=3 && typeof o.doorOpen==='boolean' && o.storage && ['wood','stone','fiber','ore','metal'].every(k=>o.storage[k]===undefined||(Number.isInteger(o.storage[k])&&o.storage[k]>=0&&o.storage[k]<=200)) && ['wood','stone','fiber','ore','metal'].reduce((sum,k)=>sum+(o.storage[k]||0),0)<=200; }
function sendWorldSnapshot(ws, serverId) { let pending=worldObjectLoads.get(serverId); if(!pending){ pending=database.loadWorldObjects(serverId).then(items=>{ const map=new Map(items.filter(validWorldObject).map(o=>[o.id,o])); for(const [id,o] of worldObjectsByServer.get(serverId)||[]) map.set(id,o); worldObjectsByServer.set(serverId,map); return [...map.values()]; }).catch(error=>{ console.error('World object restore failed:',error.message); return [...(worldObjectsByServer.get(serverId)||new Map()).values()]; }).finally(()=>worldObjectLoads.delete(serverId)); worldObjectLoads.set(serverId,pending); } pending.then(objects=>send(ws,'world_object_snapshot',{serverId,objects})); }

function sendWorldResourceSnapshot(ws,serverId){let pending=resourceStateLoads.get(serverId);if(!pending){pending=database.loadWorldResourceStates(serverId).then(items=>{const map=new Map(items.map(v=>[v.id,v]));for(const[id,v]of resourceStatesByServer.get(serverId)||[])map.set(id,v);resourceStatesByServer.set(serverId,map);return [...map.values()] }).catch(error=>{console.error('World resource restore failed:',error.message);return [...(resourceStatesByServer.get(serverId)||new Map()).values()] }).finally(()=>resourceStateLoads.delete(serverId));resourceStateLoads.set(serverId,pending)}pending.then(resources=>send(ws,'world_resource_snapshot',{serverId,resources}))}

function sendBuildSnapshot(ws, serverId) {
  if (buildsByServer.has(serverId)) {
    send(ws, "world_build_snapshot", { pieces: buildsByServer.get(serverId), serverId });
    return;
  }
  let pending = buildLoads.get(serverId);
  if (!pending) {
    pending = database.loadWorldStructures(serverId).then(pieces => {
      const merged = [...pieces];
      for (const piece of buildsByServer.get(serverId) || []) {
        if (!merged.some(existing => JSON.stringify(existing) === JSON.stringify(piece))) merged.push(piece);
      }
      buildsByServer.set(serverId, merged);
      return merged;
    }).catch(error => {
      console.error("World structure restore failed:", error.message);
      const current = buildsByServer.get(serverId) || [];
      buildsByServer.set(serverId, current);
      return current;
    }).finally(() => buildLoads.delete(serverId));
    buildLoads.set(serverId, pending);
  }
  pending.then(pieces => send(ws, "world_build_snapshot", { pieces, serverId }));
}

function validBuildPiece(piece) {
  return Array.isArray(piece) && piece.length >= 6 && piece.length <= 6 &&
    piece.every(Number.isFinite) && piece[0] >= 0 && piece[0] <= 10 &&
    Math.abs(piece[2]) <= 150 && Math.abs(piece[3]) <= 50 && Math.abs(piece[4]) <= 150;
}

function broadcastSleeping(serverId, playerId, state) { for (const otherId of serverPlayers.get(serverId) || []) { const other = clients.get(otherId); if (other) send(other, 'player_sleeping', { playerId, state, serverId }); } }
function broadcastAwake(serverId, playerId) { for (const otherId of serverPlayers.get(serverId) || []) { const other = clients.get(otherId); if (other) send(other, 'player_awake', { playerId, serverId }); } }

function send(ws, type, data = {}) {
  if (ws.readyState === WebSocket.OPEN) ws.send(JSON.stringify({ type, ...data }));
}
function broadcast(room, type, data = {}) {
  for (const id of room.players) {
    const client = clients.get(id);
    if (client) send(client, type, data);
  }
}
function validTeamSize(value) {
  return Number.isInteger(value) && [1, 2, 3, 4, 5].includes(value);
}
function assignRoom(room) {
  for (const id of room.players) playerRooms.set(id, room.code);
}
function removePlayer(id) {
  removeFromQueues(id);
  const serverId = playerServers.get(id), persistentId = persistentIds.get(id), lastState = playerStates.get(id);
  if (serverId) {
    const members = serverPlayers.get(serverId);
    if (members) members.delete(id);
    playerServers.delete(id); broadcastServerList();
    for (const otherId of (members || [])) { const other = clients.get(otherId); if (other) send(other, "server_player_left", { playerId: id, serverId }); }
    if (persistentId && lastState) {
      let sleepers = sleepersByServer.get(serverId); if (!sleepers) { sleepers = new Map(); sleepersByServer.set(serverId, sleepers); }
      sleepers.set(persistentId, { playerId: persistentId, state: lastState });
      broadcastSleeping(serverId, persistentId, lastState);
      database.savePlayerSnapshot(persistentId, serverId, lastState, true).catch(error => console.error('Sleep snapshot save failed:', error.message));
    }
  }
  const code = playerRooms.get(id);
  if (code) {
    const room = leaveRoom(code, id);
    playerRooms.delete(id);
    if (room) broadcast(room, "room_updated", { code, players: room.players.length });
  }
  clients.delete(id); lastMessageAt.delete(id); lastStateAt.delete(id); persistentIds.delete(id); playerStates.delete(id); lastPersistAt.delete(id);
}

wss.on("connection", ws => {
  const playerId = crypto.randomUUID();
  clients.set(playerId, ws);
  send(ws, "connected", { playerId });

  ws.on("message", async raw => {
    const now = Date.now();
    // Parse each WebSocket payload once, then rate-limit by its validated type.
    let msg;
    try { msg = JSON.parse(raw.toString()); }
    catch { send(ws, "error", { code: "INVALID_JSON" }); return; }
    if (!msg || typeof msg.type !== "string") {
      send(ws, "error", { code: "INVALID_MESSAGE" });
      return;
    }
    if (msg.type !== "identify" && msg.type !== "list_servers") {
      if (now - (lastMessageAt.get(playerId) || 0) < 80) {
        send(ws, "error", { code: "RATE_LIMITED" });
        return;
      }
      lastMessageAt.set(playerId, now);
    }

    try {
      if (msg.type === "identify") {
        const key = typeof msg.playerKey === 'string' ? msg.playerKey : '';
        if (!/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(key)) throw new Error('INVALID_PLAYER_KEY');
        let account=null;
        if(typeof msg.token==='string'&&/^[a-f0-9]{64}$/i.test(msg.token)){
          account=await database.getAccountSession(crypto.createHash('sha256').update(msg.token).digest('hex'));
          if(!account||account.player_id!==key)throw new Error('SESSION_INVALID');
        }
        if(account)persistentIds.set(playerId,key);else persistentIds.delete(playerId);
        send(ws,'identified',{playerKey:key,authenticated:!!account});return;
      }
      if (msg.type === "list_servers") { send(ws, "server_list", { servers: getServerList() }); return; }
      if (msg.type === "join_server") {
        const serverId = typeof msg.serverId === "string" ? msg.serverId : "";
        const def = SERVER_DEFS.find(s => s.id === serverId);
        if (!def) throw new Error("SERVER_NOT_FOUND");
        if (playerRooms.has(playerId)) throw new Error("LEAVE_CURRENT_ROOM_FIRST");
        const members = serverPlayers.get(serverId);
        if (playerServers.get(playerId) === serverId) { send(ws, "server_joined", { server: getServerList().find(s => s.id === serverId), players: Array.from(members) });
        for (const otherId of members) { if (otherId !== playerId) { const otherState = playerStates.get(otherId); if (otherState) send(ws, "player_state", { playerId: otherId, state: otherState, serverId }); } }
        sendBuildSnapshot(ws, serverId); sendWorldSnapshot(ws,serverId);sendWorldResourceSnapshot(ws,serverId); return; }
        if (members.size >= def.maxPlayers) throw new Error("SERVER_FULL");
        const previous = playerServers.get(playerId);
        if (previous) { const old = serverPlayers.get(previous); if (old) { old.delete(playerId); for (const otherId of old) { const other = clients.get(otherId); if (other) send(other, "server_player_left", { playerId, serverId: previous }); } } }
        const persistentId = persistentIds.get(playerId);
        if (persistentId) {
          const sleeping = sleepersByServer.get(serverId);
          const sleepingEntry = sleeping && sleeping.get(persistentId);
          if (sleepingEntry) {
            sleeping.delete(persistentId);
            broadcastAwake(serverId, persistentId);
            playerStates.set(playerId, sleepingEntry.state);
            send(ws, 'player_restore', { state: sleepingEntry.state, serverId });
          }
          database.loadPlayerSnapshot(persistentId, serverId).then(profile => {
            if (profile && profile.state) {
              playerStates.set(playerId, profile.state);
              send(ws, 'player_restore', { state: profile.state, serverId });
              database.savePlayerSnapshot(persistentId, serverId, profile.state, false).catch(error => console.error('Wake snapshot save failed:', error.message));
            }
          }).catch(error => console.error('Player state restore failed:', error.message));
        }
        members.add(playerId); playerServers.set(playerId, serverId); broadcastServerList();
        send(ws, "server_joined", { server: getServerList().find(s => s.id === serverId), players: Array.from(members) });
        sendBuildSnapshot(ws, serverId);sendWorldSnapshot(ws,serverId);sendWorldResourceSnapshot(ws,serverId);
        const sleepers = sleepersByServer.get(serverId) || new Map(); send(ws, 'sleeping_players', { players: Array.from(sleepers.values()) });
        database.getSleepingPlayers(serverId).then(rows => { const known = new Set(Array.from(sleepers.keys())); const extra = rows.filter(row => row.playerId !== persistentId && !known.has(row.playerId)); if (extra.length) send(ws, 'sleeping_players', { players: extra }); }).catch(error => console.error('Sleeping player lookup failed:', error.message));
        for (const otherId of members) { if (otherId !== playerId) { const other = clients.get(otherId); if (other) { send(other, "server_player_joined", { playerId, serverId }); const ownState = playerStates.get(playerId); if (ownState) send(other, "player_state", { playerId, state: ownState, serverId }); const otherState = playerStates.get(otherId); if (otherState) send(ws, "player_state", { playerId: otherId, state: otherState, serverId }); } } }
        return;
      }
      if (msg.type === "leave_server") {
        const serverId = playerServers.get(playerId);
        if (serverId) { const members = serverPlayers.get(serverId); if (members) { members.delete(playerId); for (const otherId of members) { const other = clients.get(otherId); if (other) send(other, "server_player_left", { playerId, serverId }); } } playerServers.delete(playerId); broadcastServerList(); }
        send(ws, "server_left"); return;
      }
      if (msg.type === "create_room") {
        if (!validTeamSize(msg.teamSize)) throw new Error("INVALID_TEAM_SIZE");
        if (playerRooms.has(playerId)) throw new Error("ALREADY_IN_ROOM");
        const room = createRoom(playerId, msg.teamSize, true);
        assignRoom(room);
        send(ws, "room_created", { code: room.code, teamSize: room.teamSize, players: room.players.slice() });
        return;
      }
      if (msg.type === "join_room") {
        if (playerRooms.has(playerId)) throw new Error("ALREADY_IN_ROOM");
        if (typeof msg.code !== "string" || msg.code.length > 12) throw new Error("INVALID_ROOM_CODE");
        const room = joinRoom(msg.code, playerId);
        playerRooms.set(playerId, room.code);
        const capacity = room.teamSize * 2;
        if (room.players.length >= capacity) room.started = true;
        const roster = room.players.slice();
        broadcast(room, "room_updated", { code: room.code, players: roster, capacity });
        send(ws, "room_joined", { code: room.code, teamSize: room.teamSize, players: roster });
        if (room.started) broadcast(room, "match_started", { code: room.code, players: roster });
        return;
      }
      if (msg.type === "leave_room") {
        const code = playerRooms.get(playerId);
        if (code) {
          const room = leaveRoom(code, playerId);
          playerRooms.delete(playerId);
          if (room) broadcast(room, "room_updated", { code, players: room.players.length });
        }
        send(ws, "left_room");
        return;
      }
      if (msg.type === "join_queue") {
        if (!validTeamSize(msg.teamSize)) throw new Error("INVALID_TEAM_SIZE");
        if (playerRooms.has(playerId)) throw new Error("ALREADY_IN_ROOM");
        const room = joinQueue(playerId, msg.teamSize);
        if (!room) { send(ws, "queue_joined", { teamSize: msg.teamSize }); return; }
        assignRoom(room);
        broadcast(room, "match_found", {
          code: room.code,
          teamSize: room.teamSize,
          players: room.players.map((id, index) => ({ id, team: index < room.teamSize ? 1 : 2 }))
        });
        return;
      }
      if (msg.type === "cancel_queue") {
        removeFromQueues(playerId);
        send(ws, "queue_cancelled");
        return;
      }
      if (msg.type === "ping") { send(ws, "pong", { at: now }); return; }
      if (msg.type === "player_hit") {
        const serverId = playerServers.get(playerId);
        const targetId = typeof msg.targetId === "string" ? msg.targetId : "";
        const targetServer = playerServers.get(targetId);
        if (!serverId || targetServer !== serverId || targetId === playerId) throw new Error("TARGET_NOT_IN_SERVER");
        const target = clients.get(targetId);
        if (!target) throw new Error("TARGET_OFFLINE");
        const damage = Number.isFinite(msg.damage) ? Math.max(1, Math.min(100, msg.damage)) : 10;
        send(target, "player_damaged", { playerId, damage, serverId });
        return;
      }
      if (msg.type === "build_update") {
        const serverId = playerServers.get(playerId);
        if (!serverId) throw new Error("NOT_IN_SERVER");
        const action = msg.action;
        const piece = msg.piece;
        if (!["place", "remove"].includes(action) || !validBuildPiece(piece)) throw new Error("INVALID_BUILD_UPDATE");
        let builds = buildsByServer.get(serverId);
        if (!builds) { builds = []; buildsByServer.set(serverId, builds); }
        const key = JSON.stringify(piece);
        if (action === "place") {
          if (builds.length >= 150) throw new Error("BUILD_LIMIT");
          if (!builds.some(p => JSON.stringify(p) === key)) {
            builds.push(piece);
            database.saveWorldStructure(serverId, piece, null)
              .catch(error => console.error("World structure save failed:", error.message));
          }
        } else {
          const index = builds.findIndex(p => JSON.stringify(p) === key);
          if (index >= 0) {
            builds.splice(index, 1);
            database.removeWorldStructure(serverId, piece)
              .catch(error => console.error("World structure removal failed:", error.message));
          }
        }
        for (const otherId of serverPlayers.get(serverId) || []) {
          if (otherId !== playerId) { const other = clients.get(otherId); if (other) send(other, "world_build_update", { playerId, action, piece, serverId }); }
        }
        return;
      }
      if (msg.type === "world_object_update") {
        const serverId=playerServers.get(playerId); if(!serverId) throw new Error("NOT_IN_SERVER");
        if(msg.action!=="upsert"||!validWorldObject(msg.object)) throw new Error("INVALID_WORLD_OBJECT");
        let objects=worldObjectsByServer.get(serverId); if(!objects){objects=new Map();worldObjectsByServer.set(serverId,objects);}
        if(!objects.has(msg.object.id)&&objects.size>=250) throw new Error("WORLD_OBJECT_LIMIT");
        const object={...msg.object,storage:{...msg.object.storage}}; objects.set(object.id,object);
        database.upsertWorldObject(serverId,null,object).catch(error=>console.error("World object save failed:",error.message));
        for(const otherId of serverPlayers.get(serverId)||[]){if(otherId!==playerId){const other=clients.get(otherId);if(other)send(other,"world_object_update",{serverId,playerId,object});}}
        return;
      }
      if(msg.type==='resource_gather'){const serverId=playerServers.get(playerId);if(!serverId)throw new Error('NOT_IN_SERVER');const r=msg.resource;if(!r||typeof r.id!=='string'||! /^(wood|stone|fiber|ore)-\d{1,4}$/.test(r.id)||!Number.isInteger(r.amount)||r.amount<0||r.amount>10||!Number.isFinite(r.respawn))throw new Error('INVALID_RESOURCE_STATE');const now=Date.now(),respawn=r.amount===0?Math.max(now,Math.min(now+120000,r.respawn)):0,resource={id:r.id,amount:r.amount,respawn};let map=resourceStatesByServer.get(serverId);if(!map){map=new Map();resourceStatesByServer.set(serverId,map)}map.set(resource.id,resource);database.saveWorldResourceState(serverId,resource).catch(error=>console.error('World resource save failed:',error.message));for(const otherId of serverPlayers.get(serverId)||[]){const other=clients.get(otherId);if(other)send(other,'world_resource_update',{serverId,resource})}return;}
      if (msg.type === "player_state") {
        const s = msg.state;
        if (!s || typeof s !== "object" || Array.isArray(s)) throw new Error("INVALID_STATE");
        const appearance = s.appearance && typeof s.appearance === "object" ? {
          skin: /^#[0-9a-fA-F]{6}$/.test(s.appearance.skin || "") ? s.appearance.skin : "#d9ad87",
          hair: /^#[0-9a-fA-F]{6}$/.test(s.appearance.hair || "") ? s.appearance.hair : "#68452c",
          outfit: /^#[0-9a-fA-F]{6}$/.test(s.appearance.outfit || "") ? s.appearance.outfit : "#526b54",
          hairStyle: ["short", "long", "shaved"].includes(s.appearance.hairStyle) ? s.appearance.hairStyle : "short",
          hat: s.appearance.hat === "yes" ? "yes" : "no"
        } : null;
        const displayName = typeof s.displayName === "string" ? s.displayName.replace(/[^a-zA-Z0-9_ -]/g, "").trim().slice(0,18) : "";
        const preset = ["traveler","forest","explorer"].includes(s.preset) ? s.preset : "traveler";
        const state = {
          x: Number.isFinite(s.x) ? Math.max(-1000, Math.min(1000, s.x)) : 0,
          y: Number.isFinite(s.y) ? Math.max(-1000, Math.min(1000, s.y)) : 0,
          z: Number.isFinite(s.z) ? Math.max(-1000, Math.min(1000, s.z)) : 0,
          yaw: Number.isFinite(s.yaw) ? s.yaw : 0,
          pitch: Number.isFinite(s.pitch) ? Math.max(-1.5, Math.min(1.5, s.pitch)) : 0,
          displayName: displayName || "Gezgin",
          preset,
          appearance
        };
        const serverId = playerServers.get(playerId),previous=playerStates.get(playerId),previousAt=lastStateAt.get(playerId)||now,elapsed=Math.max(.1,Math.min(2,(now-previousAt)/1000));if(previous&&serverId&&lastStateAt.has(playerId)&&Math.hypot(state.x-previous.x,state.z-previous.z)>Math.max(18,elapsed*14)){send(ws,'error',{code:'MOVEMENT_UPDATE_REJECTED'});return}lastStateAt.set(playerId,now);playerStates.set(playerId, state);
        const persistentId = persistentIds.get(playerId);
        if (serverId && persistentId && now - (lastPersistAt.get(playerId) || 0) >= 10000) { lastPersistAt.set(playerId, now); database.savePlayerSnapshot(persistentId, serverId, state, false).catch(error => console.error('Player snapshot save failed:', error.message)); }
        if (serverId) {
          for (const otherId of serverPlayers.get(serverId) || []) {
            if (otherId !== playerId) { const other = clients.get(otherId); if (other) send(other, "player_state", { playerId, state, serverId }); }
          }
          return;
        }
        const code = playerRooms.get(playerId);
        const room = code && rooms.get(code);
        if (!room || !room.started) throw new Error("NOT_IN_ACTIVE_MATCH");
        for (const otherId of room.players) {
          if (otherId !== playerId) {
            const other = clients.get(otherId);
            if (other) send(other, "player_state", { playerId, state });
          }
        }
        return;
      }
      send(ws, "error", { code: "UNKNOWN_MESSAGE_TYPE" });
    } catch (error) {
      send(ws, "error", { code: error.message || "REQUEST_FAILED" });
    }
  });

  ws.on("close", () => removePlayer(playerId));
  ws.on("error", () => removePlayer(playerId));
});

const heartbeat = setInterval(() => {
  for (const ws of wss.clients) {
    if (ws.readyState === WebSocket.OPEN) send(ws, "heartbeat");
  }
}, 25000);

database.initializeDatabase(SERVER_DEFS.map(server => server.id))
  .then(() => database.pruneSecurityAudit())
  .catch(error => console.error("PostgreSQL initialization failed:", error.message))
  .finally(() => server.listen(PORT, () => console.log("Wildland Survival server listening on " + PORT)));
const auditCleanup=setInterval(()=>database.pruneSecurityAudit().catch(error=>console.error("Audit retention cleanup failed:",error.message)),24*60*60*1000);
auditCleanup.unref?.();

function shutdown() {
  clearInterval(heartbeat);
  clearInterval(auditCleanup);
  wss.close();
  database.close().finally(() => server.close(() => process.exit(0)));
}
process.on("SIGTERM", shutdown);
process.on("SIGINT", shutdown);
