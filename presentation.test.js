'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
require('./camera');
require('./field');
require('./combat-audio');
const {cards,create,actions,act} = require('./engine');
const cam = globalThis.ArenaCamera, fx = globalThis.ArenaFX;
const near = (a,b) => assert.ok(Math.abs(a-b)<1e-8, `${a} ≠ ${b}`);

test('桌面、手机的可达镜头位置均使用同一世界投影，十二个场地锚点可见', () => {
  for (const [w,h] of [[997,406],[365,286]]) {
    cam.resize(w,h);
    for (const yaw of [-180,-95,-30,0,22,90,180,465]) for (const pitch of [12,32,68,76]) for (const zoom of [.75,1,1.35]) {
      cam.set({yaw,pitch,zoom});
      for (const side of [0,1]) for (const slot of [0,1,2]) for (const back of [false,true]) {
        const p=cam.slot(side,slot,back), ground=cam.project(p.u,p.v);
        near(p.x,ground.x);near(p.y,ground.y);assert.ok(p.x>0&&p.x<1&&p.y>0&&p.y<1&&p.scale>0);
      }
    }
  }
});

test('镜头可环绕一整圈，前后深度会互换，复位不积累误差', () => {
  cam.resize(920,405);cam.preset('duel');const original=cam.get(),first=cam.slot(0,1);
  const order=first.depth-cam.slot(1,1).depth;cam.set({yaw:original.yaw+180});assert.ok(order*(cam.slot(0,1).depth-cam.slot(1,1).depth)<0);
  cam.set({yaw:original.yaw+360});const wrap=cam.slot(0,1);near(first.x,wrap.x);near(first.y,wrap.y);
  cam.set({pitch:500,zoom:-1});assert.equal(cam.get().pitch,76);assert.equal(cam.get().zoom,.75);
  cam.preset('duel');assert.deepEqual(cam.get(),original);const a=cam.model(0),b=cam.model(1);near(Math.cos(a.yaw-b.yaw),-1);
});

test('每种卡的演出都提供命中点和尾音时间，并有更短的减弱动态版本', () => {
  const attackClocks=new Set();for(const c of Object.values(cards)) {
    const kind=c.type==='monster'?'attack':c.type, normal=fx.timing(kind,c.id),reduced=fx.timing(kind,c.id,true);
    for(const clock of [normal,reduced])assert.ok(clock.duration>clock.impact&&clock.impact>0);
    assert.ok(reduced.duration<normal.duration);if(kind==='attack')attackClocks.add(normal.impact);
  }
  assert.equal(attackClocks.size,Object.values(cards).filter(c=>c.type==='monster').length,'每种怪兽应有独立的命中时机');
});

test('攻守切换保留两端状态，动作与标记共用触点，减弱动态仍不跳过结算', () => {
  const s=create({practice:true}),old=s.players[0].monsters[1],uid=old.uid;
  const {events}=act(s,actions(s).find(a=>a.type==='pose'&&a.slot===1));
  assert.deepEqual(events.map(e=>[e.kind,e.id,e.uid,e.slot,e.pose]),[['pose','dragon',uid,1,'def']]);
  assert.equal(s.players[0].monsters[1].pose,'def');assert.ok(!actions(s).some(a=>a.type==='pose'&&a.slot===1));
  const impacts=new Set();for(const c of Object.values(cards).filter(c=>c.type==='monster')){
    const a=fx.timing('pose',c.id),b=fx.timing('pose',c.id,true);assert.ok(a.duration>a.impact&&a.impact>0);
    assert.ok(b.duration<=260&&b.duration>b.impact&&b.impact>0);impacts.add(a.impact);
  }assert.ok(impacts.size>1);
});

test('每种怪兽的独立登场路径从空中、地下或侧翼进入，落地帧和收式帧都对准原槽', () => {
  const ids=Object.values(cards).filter(c=>c.type==='monster').map(c=>c.id), paths=new Set();
  for(const id of ids){const {duration,impact}=fx.timing('summon',id),contact=impact/duration;
    for(const t of [contact,1]){const p=cam.entrance(id,t,contact);for(const k of ['u','v','y','roll']) near(p[k],0);near(p.scale,1);near(p.alpha,1);}
    const start=cam.entrance(id,0,contact),mid=cam.entrance(id,contact*.5,contact);near(start.alpha,0);
    if(['dragon','phoenix'].includes(id)) assert.ok(start.y>.5);
    if(['golem','serpent'].includes(id)) assert.ok(start.y<0 && start.buried);
    if(id==='wolf') assert.ok(mid.y>.2);
    paths.add(JSON.stringify(mid));
    for(const kind of ['summon','tribute']){const a=fx.timing(kind,id),b=fx.timing(kind,id,true);assert.ok(b.duration<a.duration && b.duration>b.impact && b.impact>0);}
  }
  assert.equal(paths.size,ids.length);
});

test('镜头和演出时钟不会改变决斗状态；场上怪兽ID跟随攻击和破坏事件', () => {
  const s=create({practice:true}),before=JSON.stringify(s);cam.preset('overhead');fx.timing('attack','dragon');assert.equal(JSON.stringify(s),before);
  act(s,actions(s).find(a=>a.type==='battle'));const {events}=act(s,actions(s).find(a=>a.type==='attack'));
  assert.deepEqual(events.map(e=>[e.kind,e.id]),[['attack','dragon'],['destroy','golem']]);
});

function project(id,equipment,yaw,entrance,guard){
  require('./art');let hash=2166136261,faces=0;
  const vertex=(...p)=>{for(const n of p){assert.ok(Number.isFinite(n));hash=Math.imul(hash^Math.round(n*128),16777619)>>>0;}};
  const noop=()=>{};const ctx=new Proxy({moveTo:vertex,lineTo:vertex,fill:()=>faces++,createRadialGradient:()=>({addColorStop:noop})},{get:(o,k)=>k in o?o[k]:noop});
  ArcArt.draw({width:180,height:144,getContext:()=>ctx},id,{scene:'field',equipment,yaw,pitch:.55,entrance,guard});
  assert.ok(faces>5,`${id} 没有可见模型面`);return hash;
}

test('登场时关节改变模型投影，收式后和标准战场模型完全一致', () => {
  for(const c of Object.values(cards).filter(c=>c.type==='monster'))for(const a of [.4,2.6]){
    const rest=project(c.id,null,a),states=[.12,.36,.62].map(t=>project(c.id,null,a,t));
    assert.ok(new Set([...states,rest]).size>=3,c.id);assert.equal(project(c.id,null,a,1),rest);
  }
});

test('全部怪兽在两侧视角和三种装备下均有连续攻守形变，守备召唤能落在同一终态', () => {
  for(const id of Object.keys(cards).filter(id=>cards[id].type==='monster'))for(const yaw of [.47,2.96])for(const gear of [null,'sunblade','frostguard']){
    const sample=(guard,entry)=>project(id,gear,yaw,entry,guard);
    const attack=sample(0),def=sample(1);
    assert.equal(sample(undefined),attack);assert.equal(new Set([attack,sample(.33),sample(.67),def]).size,4,`${id}/${gear}`);
    assert.equal(sample(1,1),def);assert.notEqual(sample(1,.24),def);assert.equal(sample(0),attack);
  }
});

test('全部怪兽换装会改变不同视角的网格投影，卸下后恢复原形', () => {
  for(const c of Object.values(cards).filter(c=>c.type==='monster'))for(const yaw of [.4,2.6]){
    const base=project(c.id,null,yaw),fire=project(c.id,'sunblade',yaw),ice=project(c.id,'frostguard',yaw);
    assert.equal(new Set([base,fire,ice]).size,3,c.id+' 不同装备应改变投影几何');assert.equal(project(c.id,null,yaw),base);
  }
  for(const id of ['solar','glacier','sunblade','frostguard','insight','recall','eclipse','flare','rimewire','bulwark','cinders','fusion','rite','reborn','soulcall'])assert.notEqual(project(id,null,.4),project(id,null,2.1));
});

test('攻守画布绘制方向不同，陷阱截断带装备攻击的命中层', async () => {
  let frame,ink=0;const gradient=()=>({addColorStop(){}}),noop=()=>{};
  const raf=Object.getOwnPropertyDescriptor(globalThis,'requestAnimationFrame'),caf=Object.getOwnPropertyDescriptor(globalThis,'cancelAnimationFrame');
  globalThis.requestAnimationFrame=fn=>{frame=fn;return 1;};globalThis.cancelAnimationFrame=noop;
  try{
    const ctx=new Proxy({createRadialGradient:gradient,createLinearGradient:gradient,fill:()=>ink++,stroke:()=>ink++,fillRect:()=>ink++},{get:(o,k)=>k in o?o[k]:noop});
    const layer={style:{},ownerDocument:{createElement:()=>({style:{},setAttribute:noop,getContext:()=>ctx,remove:noop})},appendChild(c){c.parentNode=this;},getBoundingClientRect:()=>({width:700,height:400})};
    const sample=async(kind,opts)=>{const playing=fx.play(layer,kind,{cardId:'knight',equipmentId:'sunblade',x:.4,y:.72,tx:.6,ty:.42,...opts});ink=0;frame(performance.now()+fx.timing(kind,'knight').impact+34);const paints=ink;fx.cancel(layer);await playing;return paints;};
    const shield=await sample('pose',{pose:'def'}),sword=await sample('pose',{pose:'atk'});assert.ok(shield>0&&sword>0);assert.notEqual(shield,sword);
    assert.ok(await sample('attack',{blocked:false})>0);assert.equal(await sample('attack',{blocked:true}),0);
  }finally{for(const [key,desc] of [['requestAnimationFrame',raf],['cancelAnimationFrame',caf]]){if(desc)Object.defineProperty(globalThis,key,desc);else delete globalThis[key];}}
});

test('特殊召唤前奏画出真实素材和祭坛，释放阶段不提前绘制结果怪兽', async () => {
  const previous=Object.fromEntries(['ArcArt','requestAnimationFrame','cancelAnimationFrame'].map(k=>[k,Object.getOwnPropertyDescriptor(globalThis,k)]));
  let raf,painted=[];const noop=()=>{},gradient=()=>({addColorStop:noop});
  const ctx=new Proxy({drawImage:image=>painted.push(image.model),createLinearGradient:gradient,createRadialGradient:gradient},{get:(o,k)=>k in o?o[k]:noop});
  const layer={style:{},ownerDocument:{createElement:()=>({style:{},setAttribute:noop,getContext:()=>ctx,remove:noop})},appendChild(c){c.parentNode=this;},getBoundingClientRect:()=>({width:800,height:440})};
  try{globalThis.ArcArt={draw:(canvas,id)=>{canvas.model=id;}};globalThis.requestAnimationFrame=fn=>{raf=fn;return 1;};globalThis.cancelAnimationFrame=noop;
    for(const reduced of [false,true])for(const kind of ['fusion','ritual']){
      const id=kind==='fusion'?'chimera':'hierophant',clock=fx.timing(kind,id,reduced),start=performance.now();
      const p=fx.play(layer,kind,{cardId:id,side:0,slot:0,reduced,materials:[{id:'wolf',uid:'one',zone:'field',slot:1},{id:'raptor',uid:'two',zone:'hand',x:.72,y:.88}]});
      const sample=t=>{painted=[];raf(start+clock.duration*t);assert.ok(!painted.includes(id));return painted;};
      assert.deepEqual(sample(.13).sort(),kind==='fusion'?['raptor','wolf']:['rite','wolf']);
      const middle=sample(.45);assert.ok(middle.includes('wolf')&&middle.includes('raptor'));
      assert.deepEqual(sample(.86),kind==='fusion'?[]:['rite']);raf(start+clock.duration+5);await p;
    }
  }finally{fx.cancel(layer);for(const [k,desc] of Object.entries(previous)){if(desc)Object.defineProperty(globalThis,k,desc);else delete globalThis[k];}}
});

test('墓地复苏前奏依次展示发动卡、墓地、所选怪兽的轮廓，不在落点提前画出实体', async () => {
  const saved=Object.fromEntries(['ArcArt','requestAnimationFrame','cancelAnimationFrame'].map(k=>[k,Object.getOwnPropertyDescriptor(globalThis,k)]));
  const noop=()=>{},gradient=()=>({addColorStop:noop});let raf,seen=[];
  const doc={createElement(){const canvas={style:{},setAttribute:noop,remove:noop};const ctx=new Proxy({createRadialGradient:gradient,createLinearGradient:gradient,drawImage(img){if(canvas.parentNode)seen.push(img.model??img.outline);else if(this.globalCompositeOperation==='destination-out')canvas.outline='outline:'+img.model;}},{get:(o,k)=>k in o?o[k]:noop});canvas.getContext=()=>ctx;return canvas;}};
  const layer={style:{},ownerDocument:doc,appendChild(c){c.parentNode=this;},getBoundingClientRect:()=>({width:800,height:440})};
  try{globalThis.ArcArt={draw:(canvas,id)=>{canvas.model=id;}};globalThis.requestAnimationFrame=fn=>{raf=fn;return 1;};globalThis.cancelAnimationFrame=noop;
    for(const reduced of [false,true])for(const cardId of ['reborn','soulcall']){const clock=fx.timing('revive',cardId,reduced),start=performance.now();assert.ok(0<clock.graveAt&&clock.graveAt<clock.soulAt&&clock.soulAt<clock.duration);
      const p=fx.play(layer,'revive',{cardId,monsterId:'dragon',graveSide:1,side:0,slot:1,reduced,gx:.24,gy:.35,tx:.72,ty:.63});const frame=t=>{seen=[];raf(start+t);return seen;};
      assert.deepEqual(frame(clock.graveAt*.5),[cardId]);assert.deepEqual(frame((clock.graveAt+clock.soulAt)/2),[]);const travel=frame(clock.soulAt+(clock.duration-clock.soulAt)*.44);assert.ok(travel.length&&travel.every(x=>x==='outline:dragon'));raf(start+clock.duration+5);await p;
    }
  }finally{fx.cancel(layer);for(const [k,desc] of Object.entries(saved)){if(desc)Object.defineProperty(globalThis,k,desc);else delete globalThis[k];}}
});

test('三种天文台先绘制可用战场，原画解码后只重绘仍打开的画布', async () => {
  const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
  let image,decodes=0;const painted=[],noop=()=>{},gradient=()=>({addColorStop:noop});
  class Surface {
    constructor(width,height){this.width=width;this.height=height;this.isConnected=true;this.ops=0;}
    getContext(){return this.ctx??=new Proxy({createLinearGradient:gradient,createRadialGradient:gradient,
      createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),
      drawImage:(src,...coords)=>{assert.ok(coords.every(Number.isFinite));this.ops++;if(src===image)painted.push(this);},fill:()=>this.ops++},{get:(o,k)=>k in o?o[k]:noop});}
  }
  const sandbox=vm.createContext({OffscreenCanvas:Surface,Image:class {constructor(){image=this;this.naturalWidth=2016;this.naturalHeight=1152;}decode(){decodes++;return Promise.resolve();}}});
  for(const file of ['camera.js','field.js'])vm.runInContext(fs.readFileSync(path.join(__dirname,file),'utf8'),sandbox);
  const {ArenaFX:scene,ArenaCamera:camera}=sandbox,live=new Surface(850,420),preview=new Surface(330,160);camera.resize(850,420);
  scene.backdrop(live);scene.backdrop(preview,'glacier');scene.backdrop(live,'solar');assert.ok(live.ops>100&&preview.ops>100);
  assert.ok(fs.statSync(path.join(__dirname,image.src)).size>0);preview.isConnected=false;const old=live.ops,closed=preview.ops;
  image.onload();await new Promise(setImmediate);assert.equal(decodes,1);assert.ok(painted.length>0&&live.ops>old);assert.equal(preview.ops,closed);
  for(const preset of ['low','overhead','duel']){camera.preset(preset);for(const id of [null,'glacier','solar'])assert.doesNotThrow(()=>scene.backdrop(live,id));}
});

test('静音回合、重开与图鉴预览均不请求音频设备', () => {
  let requested=0;const prev=globalThis.AudioContext;globalThis.AudioContext=class{constructor(){requested++;}};
  try {for(const id of Object.keys(cards))DuelAudio.play('attack',{cardId:id});DuelAudio.reset();DuelAudio.mute();assert.equal(requested,0);assert.ok(!DuelAudio.enabled);}
  finally {if(prev===undefined)delete globalThis.AudioContext;else globalThis.AudioContext=prev;}
});
