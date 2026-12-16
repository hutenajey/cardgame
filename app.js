(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const paths = {
    crest:'<path d="M12 1 15.5 8.5 23 12l-7.5 3.5L12 23l-3.5-7.5L1 12l7.5-3.5Z"/><path d="m12 4 1.8 6.2L20 12l-6.2 1.8L12 20l-1.8-6.2L4 12l6.2-1.8Z" fill="currentColor" stroke="none"/><path d="m5 5 3 1-2 2zm14 0-1 3-2-2zM5 19l1-3 2 2zm14 0-3-1 2-2z" fill="currentColor"/>',
    arena:'<path d="m3 4 4 1 10 11-2 2L4 8Zm13 12 3 3m-2-1 3-3M20 4l-4 1-4 5m-4 4-3 3 2 2 4-4m-5 3-3 3"/>', cards:'<rect x="8" y="5" width="12" height="16" rx="2"/><path d="M5 17 3 5a2 2 0 0 1 2-2l9-1m0 7 2 4-2 4-2-4z"/>',book:'<path d="M12 6c-3-3-7-3-10-2v15c3-1 7-1 10 2 3-3 7-3 10-2V4c-3-1-7-1-10 2Zm0 0v15"/>', mute:'<path d="m3 9 4 0 5-4v14l-5-4H3zm13 1 5 5m0-5-5 5"/>',sound:'<path d="m3 9 4 0 5-4v14l-5-4H3Zm12-1c3 1 3 7 0 8m3-11c5 3 5 11 0 14"/>',restart:'<path d="M4 11a8 8 0 1 1 1 6M4 5v6h6"/>',compass:'<circle cx="12" cy="12" r="9"/><path d="m16 7-2.5 6.5L7 17l3.5-6.5ZM12 1v3m0 16v3M1 12h3m16 0h3"/>',scan:'<path d="M3 8V3h5m8 0h5v5m0 8v5h-5M3 16v5h5m4-15 5 6-5 6-5-6z"/>',arrow:'<path d="M4 12h15m-5-5 5 5-5 5"/>',next:'<path d="m4 6 7 6-7 6m8-12 7 6-7 6"/>',chev:'<path d="m9 5 7 7-7 7"/>',log:'<path d="M5 5h15M8 10h12M8 15h12M5 20h15M3 9v7l3-3Z"/>',close:'<path d="m5 5 14 14M19 5 5 19"/>',shield:'<path d="M12 2c3 2 6 3 9 3v6c0 5-4 9-9 11-5-2-9-6-9-11V5c3 0 6-1 9-3Z"/><path d="m8 12 3 3 5-6"/>',sword:'<path d="m6 17 12-13 3-1-1 4L8 19M4 14l6 6m-4-3-4 4"/>',star:'<path d="m12 2 2.6 7.2L22 12l-7.4 2.8L12 22l-2.6-7.2L2 12l7.4-2.8Z"/>',spell:'<path d="m3 21 12-12m-3-2 5 5m-1-9 1 3 3 1-3 1-1 3-1-3-3-1 3-1Zm3 11 1 2 2 1-2 1-1 2-1-2-2-1 2-1Z"/>',trap:'<path d="m12 2 9 6-3 11-6 3-6-3L3 8Zm0 4 5 4-5 8-5-8Z"/>',monster:'<path d="m3 4 5 4 4-5 4 5 5-4-2 12-7 5-7-5Zm4 8 3 1m7-1-3 1m-4 4h4"/>',orbit:'<ellipse cx="12" cy="12" rx="10" ry="4" transform="rotate(-30 12 12)"/><circle cx="12" cy="12" r="6"/>',turn:'<path d="m12 2 8 4v11l-8 5-8-5V6zm0 4 4 3-4 3-4-3Zm0 6v6"/>',eye:'<path d="M2 12s4-6 10-6 10 6 10 6-4 6-10 6-10-6-10-6Z"/><circle cx="12" cy="12" r="2.4"/>',rival:'<path d="m2 5 6 3 4-4 4 4 6-3-4 10-6 5-6-5Zm4 5 4 2m8-2-4 2m-4 4 2 2 2-2"/>',pilot:'<path d="M2 6 8 9l4-6 4 6 6-3-4 9-6 6-6-6Zm5 6 5 4 5-4m-5-5v9"/>'
  };
  Object.assign(paths,{pause:'<path d="M7 5h3v14H7zm7 0h3v14h-3z"/>',target:'<circle cx="12" cy="12" r="7"/><path d="M12 1v6m0 10v6M1 12h6m10 0h6"/>',compass:'<circle cx="12" cy="12" r="8"/><ellipse cx="12" cy="12" rx="11" ry="4" transform="rotate(-37 12 12)"/><path d="m13 4 1 7-3 9-1-7Z"/>',pilot:'<path d="m3 16 3-7 4-2 2-4 2 4 4 2 3 7-5-3-4 7-4-7z"/><path d="m7 11 5 3 5-3M12 7v7"/>',rival:'<path d="m3 4 6 5h6l6-5-2 11-7 6-7-6z"/><path d="m6 10 4 3m8-3-4 3m-4 3 2 2 2-2"/>',scan:'<path d="m12 2 8 5v9l-8 6-8-6V7z"/><path d="m12 5 5 5-5 8-5-8Zm-5 5h10"/>'});
  const icon = (id) => `<svg class="icon" viewBox="0 0 24 24" aria-hidden="true">${paths[id] || paths.star}</svg>`;
  document.querySelectorAll('[data-icon]').forEach(n => n.innerHTML = icon(n.dataset.icon));
  const names = {monster:'怪兽',spell:'魔法',trap:'陷阱'}, enType = {monster:'MONSTER',spell:'SPELL',trap:'TRAP'};
  const species = {dragon:'龙族',knight:'战士族',golem:'岩石族',serpent:'海龙族',phoenix:'鸟兽族',wolf:'兽族',oracle:'魔法师族',bastion:'岩石族',manta:'鱼族',raptor:'鸟兽族',lynx:'兽族',wyrm:'龙族',chimera:'兽族',hierophant:'魔法师族'};
  const ord = Object.keys(Duel.cards), pad = n => String(n).padStart(2,'0');
  const rnd = n => { const z=Math.sin(n*78.23+1.71)*16820.234;return z-Math.floor(z); };
  let state, sel, pick=null, moves=[], commands=[], aiTimer=0, tipTimer=0, isSound=false, aiPaused=false, yaw=0, viewYaw=0, lastArt=0, effects=[], version=0, playback=null;
  const skillNames={dragon:'星核龙息',knight:'曜金交叉斩',golem:'黑曜裂地',serpent:'碧潮旋涡',phoenix:'绯羽焚空',wolf:'霜牙疾袭',nova:'星陨坠击',heal:'星泉涌流',mirror:'棱镜折返',solar:'日曜熔庭展开',glacier:'极光冰域展开',sunblade:'曜焰铸刃',frostguard:'霜棘凝装'};
  Object.assign(skillNames,{oracle:'星盘连珠',bastion:'晶壁重槌',manta:'月潮涌流',raptor:'逐风穿击',lynx:'暮影裂爪',wyrm:'雷脊轰鸣',chimera:'霜焰合击',hierophant:'星坛降辉'});
  for(const [id,card] of Object.entries(Duel.cards))skillNames[id]??=card.name;
  const entranceNames={dragon:'星翼降临',knight:'曙光立誓',golem:'裂地苏醒',serpent:'潮门破浪',phoenix:'绯羽回旋',wolf:'霜原飞跃',oracle:'星仪归位',bastion:'晶壁升起',manta:'月潮浮升',raptor:'隼翼掠空',lynx:'暮影潜行',wyrm:'雷霆振翼',chimera:'霜焰展翼',hierophant:'星坛降临'};
  const entrances=new WeakMap();
  const isSpecial=kind=>['fusion','ritual','revive'].includes(kind);
  const methodName=kind=>({fusion:'融合召唤',ritual:'仪式召唤',revive:'墓地复苏',revival:'墓地复苏'})[kind];
  const sideName=side=>side?'对方':'我方';
  const typeText=d=>({chimera:'融合怪兽',hierophant:'仪式怪兽',fusion:'融合魔法',rite:'仪式魔法',reborn:'复苏魔法',soulcall:'持续陷阱'})[d.id]||({field:'场地魔法',equip:'装备魔法',effect:'效果怪兽'})[d.subtype]||names[d.type]+'卡';
  const isPersistent=d=>d?.subtype==='field'||d?.subtype==='equip';
  const modeName=()=>state.summoning?methodName(state.summoning)+'试炼':state.showcase?'场地与武装试炼':state.expansion?'新卡试炼':state.practice?'练习对局':'洗牌对局';
  const sculpturesOpen=new Set();
  let displayedField=null, previewField=null, resultPending=false;
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const me=()=>state.players[0], them=()=>state.players[1];
  function newGame(mode='practice'){pauseRequested=resultPending=false;sculpturesOpen.clear();++version;clearTimeout(aiTimer);clearTimeout(tipTimer);effects.forEach(clearTimeout);effects=[];ArenaFX.cancel($('fx'));DuelAudio.reset();playback=null;delete $('stage').dataset.playing;$('hand').inert=$('detail').inert=false;$('cinematic-label').replaceChildren();$('fx').replaceChildren();$('field-tip').textContent='';state=Duel.create({practice:mode!=='fresh',showcase:mode==='showcase',expansion:mode==='expansion',summoning:['fusion','ritual','revival'].includes(mode)?mode:null});
    const lead=me().hand.find(c=>c.id===({fusion:'fusion',ritual:'rite',revival:'reborn',expansion:'oracle'})[mode]);sel=lead?{area:'hand',side:0,uid:lead.uid}:null;pick=null;yaw=viewYaw=0;aiPaused=false;refreshField();render();}
  function current(){if(!sel)return null;if(sel.area==='field')return state.field;const p=state.players[sel.side];return sel.area==='hand'?p.hand.find(c=>c.uid===sel.uid):p[sel.area][sel.slot];}
  function ensureSelection(){if(current())return; const i=me().monsters.findIndex(Boolean);sel=i>=0?{side:0,area:'monsters',slot:i}:me().hand.length?{side:0,area:'hand',uid:me().hand[0].uid}:null;}
  const coords=(side,slot,back=false)=>ArenaCamera.slot(side,slot,back);
  function gravePoint(side){const p=ArenaCamera.project(side?-.91:.91,side?-.68:.68);return {x:Math.max(.10,Math.min(.90,p.x)),y:Math.max(.19,Math.min(.83,p.y))};}
  function layoutBoard(){for(const b of $('zones').children)ArenaCamera.layout(b,+b.dataset.side,+b.dataset.slot,b.dataset.area==='back');for(const b of $('graveyards').children){const p=gravePoint(+b.dataset.grave);b.style.left=p.x*100+'%';b.style.top=p.y*100+'%';}}
  function renderGraves(){for(const b of $('graveyards').children){const side=+b.dataset.grave,n=state.players[side].grave.length;b.innerHTML=`${sideName(side)}墓地 <b>${n}</b>`;b.setAttribute('aria-label',`${sideName(side)}墓地，${n} 张卡`);b.toggleAttribute('data-ready',pick?.kind==='revive'&&pick.options.some(a=>a.graveSide===side));delete b.dataset.channel;}}
  $('graveyards').onclick=e=>{const b=e.target.closest('[data-grave]');if(!b||playback)return;const side=+b.dataset.grave;if(pick?.kind==='revive'){if(pick.options.some(a=>a.graveSide===side)){pick.side=side;pick.uid=null;render();}else tip('这边墓地没有可供此卡召回的目标');return;}const cards=state.players[side].grave;modal(sideName(side)+'墓地','GRAVEYARD / '+pad(cards.length),cards.length?`<ol class="all-logs">${cards.slice().reverse().map(c=>`<li><b>${Duel.cards[c.id].name}</b> · ${typeText(Duel.cards[c.id])}</li>`).join('')}</ol>`:'<p class="modal-copy">墓地为空。</p>');};
  function updateCamera(){const {yaw,pitch,zoom}=ArenaCamera.get(),deg=((yaw+180)%360+360)%360-180;
    for(const [key,value,unit] of [['yaw',deg,'°'],['pitch',pitch,'°'],['zoom',zoom*100,'%']]){const input=$('cam-'+key);input.value=Math.round(value);input.nextElementSibling.value=input.value+unit;}
    const presets={duel:[111,27,.88],overhead:[0,68,.90],low:[38,16,.98]};for(const btn of $('camera-settings').querySelectorAll('[data-cam]')){const [a,b,c]=presets[btn.dataset.cam];btn.setAttribute('aria-pressed',String(Math.abs(deg-a)<.55&&Math.abs(pitch-b)<.55&&Math.abs(zoom-c)<.005));}
    layoutBoard();drawSky();drawAll($('zones'));}
  $('camera-toggle').onclick=()=>{const panel=$('camera-settings');panel.hidden=!panel.hidden;$('camera-toggle').setAttribute('aria-expanded',String(!panel.hidden));};
  $('camera-settings').onclick=e=>{const btn=e.target.closest('[data-cam]');if(btn)ArenaCamera.preset(btn.dataset.cam);};
  $('camera-settings').oninput=e=>{const i=e.target;if(i.tagName==='INPUT'){const key=i.id.slice(4);ArenaCamera.set({[key]:Number(i.value)/(key==='zoom'?100:1)});}};
  const stanceAnimations=new WeakMap();
  const stanceName=pose=>pose==='def'?'守备表示':'攻击表示';
  function canvasTag(id,scene,gear,pose){return `<canvas data-art="${id}" data-scene="${scene}" ${gear?`data-equipment="${gear}"`:''} ${pose?`data-pose="${pose}"`:''} aria-hidden="true"></canvas>`;}
  function plateContent(pose,stat,card,gear){return `${icon(pose==='def'?'shield':'sword')}<small>${pose.toUpperCase()}</small><b class="${stat!==card[pose]?'boosted':''}">${stat}</b>${gear?`<i class="equip-mark" title="${Duel.cards[gear.id].name}">✧</i>`:''}`;}
  function fit(canvas,limit=1.6){const d=Math.min(window.devicePixelRatio||1,limit),w=Math.max(1,Math.round(canvas.clientWidth*d)),h=Math.max(1,Math.round(canvas.clientHeight*d));if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;return true;}return false;}
  const printIndex=new Map();
  for(const [file,ids] of [['星兽图版','dragon knight golem serpent phoenix wolf oracle bastion manta raptor lynx wyrm chimera hierophant reborn soulcall'],['星器图版','nova heal mirror solar glacier sunblade frostguard insight recall eclipse flare rimewire bulwark cinders fusion rite']]){
    const sheet={file,image:null,pending:new Set()};ids.split(' ').forEach((id,i)=>printIndex.set(id,{sheet,i}));
  }
  function printCard(c){const entry=printIndex.get(c.dataset.art);if(!entry)return false;const {sheet,i}=entry;
    if(!sheet.image){const image=sheet.image=new Image();image.decoding='async';image.onload=()=>{for(const node of sheet.pending)if(node.isConnected)drawCanvas(node);sheet.pending.clear();};image.onerror=()=>{sheet.failed=true;sheet.pending.clear();};image.src='generated-images/'+sheet.file+'.png';}
    const img=sheet.image;if(!img.complete||!img.naturalWidth){if(!sheet.failed)sheet.pending.add(c);return false;}
    const cellX=img.naturalWidth/4,cellY=img.naturalHeight/4,ratio=c.width/c.height,sw=Math.min(cellX-4,(cellY-4)*ratio),sh=sw/ratio;
    const sx=(i%4+.5)*cellX-sw/2,sy=(i>>2)*cellY+(cellY-sh)*.37;
    const ctx=c.getContext('2d');ctx.drawImage(img,sx,sy,sw,sh,0,0,c.width,c.height);return true;}
  const studyCamera=new WeakMap(),radian=Math.PI/180;
  function studyDefaults(c){return {turn:0,tilt:c.dataset.art==='manta'||Duel.cards[c.dataset.art].subtype==='field'?22:12,scale:100,panX:0,panY:0};}
  function drawCanvas(c,t=0,angle=0){if(!c.isConnected||!c.clientWidth)return;const study=c.id==='study-model';fit(c,study?2:1.6);
    if(study){const v=studyCamera.get(c)||studyDefaults(c);ArcArt.draw(c,c.dataset.art,{scene:'portrait',inspect:true,t:0,yaw:v.turn*radian,pitch:v.tilt*radian,zoom:v.scale/100,panX:v.panX,panY:v.panY,guard:c.dataset.pose==='def'?1:0,equipment:c.dataset.equipment});return;}
    if(c.dataset.scene==='card'&&printCard(c))return;const b=c.closest('.zone');const pose=b?ArenaCamera.model(+b.dataset.side):c.id==='preview-stance'?{yaw:-.65,pitch:.43}:null,entry=entrances.get(c)?.progress;
    const landing=entry===undefined?1:Math.max(0,Math.min(1,(entry-.35)/.62));
    const guard=stanceAnimations.get(c)?.weight??(c.dataset.pose==='def'?landing:0);
    ArcArt.draw(c,c.dataset.art,{scene:c.dataset.scene,t,guard,entrance:entry,equipment:c.dataset.equipment,yaw:(pose?.yaw||0)+angle,...(pose?{pitch:pose.pitch}:{})});}
  function drawAll(parent=document){parent.querySelectorAll('canvas[data-art]').forEach(c=>drawCanvas(c,0,c.dataset.scene==='portrait'?yaw:0));}
  let galleryObserver;
  function drawModalArt(){galleryObserver?.disconnect();const dialog=$('modal');if(!window.IntersectionObserver){drawAll(dialog);return;}galleryObserver=new IntersectionObserver(entries=>{for(const {target,isIntersecting} of entries)if(isIntersecting&&target.isConnected){drawCanvas(target);galleryObserver.unobserve(target);}},{root:dialog,rootMargin:'120px'});for(const c of dialog.querySelectorAll('canvas[data-art]')){if(c.closest('.codex'))galleryObserver.observe(c);else drawCanvas(c);}}
  function drawSky(){const c=$('sky'),w=$('weather');fit(c);fit(w);ArenaFX.backdrop(c,displayedField);ArenaFX.weather(w,displayedField,performance.now()/1000,motion.matches);}
  function refreshField(){const field=state.field;displayedField=field?.id||null;const button=$('field-card');button.hidden=!field;button.dataset.field=displayedField||'';button.innerHTML=field?`${icon('compass')}${Duel.cards[field.id].name} · 全场`:'';button.title=field?Duel.cards[field.id].desc:'';drawSky();}
  $('field-card').onclick=()=>{if(state.field)changeSel({side:state.field.side,area:'field'},true);};
  function render(){moves=state.active===0&&state.winner===null?Duel.actions(state):[];ensureSelection();renderBoard();layoutBoard();renderHand();renderDetail();renderInfo();drawAll($('zones'));drawAll($('hand'));}
  function renderBoard(){let html='';for(const side of [1,0])for(const area of ['back','monsters'])state.players[side][area].forEach((c,i)=>{
      const back=area==='back',active=c&&sel?.side===side&&sel.area===area&&sel.slot===i,enemy=side===1,card=c&&Duel.cards[c.id];
      const gear=c&&!back?Duel.equipment(state,side,i):null,shownGear=back&&card?.subtype==='equip',link=back&&c?.faceUp&&card?.id==='soulcall',revealed=shownGear||link;
      const targetable=(!enemy&&!back&&materialAllowed(c?.uid))||!!(pick&&!back&&(pick.kind==='target'&&side===pick.side&&pick.options.some(a=>a.target===i)||pick.kind==='tribute'&&!enemy&&pick.options.some(a=>a.tributes.includes(i))));
      const cls=`zone ${back?'back':'mon'} ${enemy?'enemy':'ally'} ${c?'occupied':''} ${shownGear?'gear':link?'spirit-link':''} ${active?'chosen':''} ${targetable?'targetable':''}`;
      const label=`${enemy?'对方':'我方'}${back?'后场':'怪兽区'} ${i+1}：${!c?'空':back&&enemy&&!revealed?'盖卡':card.name}${c&&!back?' · '+stanceName(c.pose):link?' · 持续连接':''}`;
      let content='';if(c&&!back){content=canvasTag(c.id,'field',gear?.id,c.pose)+`<span class="statplate">${plateContent(c.pose,Duel.stats(state,side,i)[c.pose],card,gear)}</span>`;}else if(revealed)content=`<span class="gear-caption">${card.name}</span>`;
      html+=`<button type="button" class="${cls}" data-area="${area}" data-side="${side}" data-slot="${i}" ${shownGear?`data-gear="${card.id}"`:''} title="${label}" aria-label="${label}" ${c?'':'disabled tabindex="-1"'}><span class="base"></span>${content}</button>`;
    });$('zones').innerHTML=html;renderGraves();
    $('hud').innerHTML=[1,0].map(side=>{const p=state.players[side];return `<div class="duelist ${side?'opponent':'player'}" aria-label="${side?'对手':'我方'}生命值 ${p.lp}，牌组剩余 ${p.deck.length} 张，手牌 ${p.hand.length} 张"><span class="sigil">${icon(side?'rival':'pilot')}</span><div class="duelist-info"><div class="duelist-name">${side?'虚空使徒':'星轨决斗者'} <small>${side?'CPU':'YOU'}</small></div><div class="life"><small>LP</small>${p.lp}</div><div class="lifebar"><i style="width:${p.lp/40}%"></i></div></div></div>`;}).join('');
    $('turntag').innerHTML=`<b>TURN ${pad(state.turn)}</b><span>${state.winner!==null?'已结束':state.active?'对手回合':'我方回合'}</span>`;
  }
  function renderHand(){$('hand-count').textContent=pad(me().hand.length);$('hand').innerHTML=me().hand.map(c=>{const d=Duel.cards[c.id];return `<button class="handcard ${d.type} ${sel?.uid===c.uid?'selected':''} ${materialAllowed(c.uid)?'material-option':''} ${pick?.chosen?.includes(c.uid)?'material-selected':''}" data-uid="${c.uid}" aria-label="选择手牌：${d.name}"><span class="handcard-top"><b>${d.name}</b><i>${icon(d.type)}</i></span><span class="card-art t-${d.id}">${canvasTag(d.id,'card')}</span><span class="handcard-bottom"><span>${d.type==='monster'?'★ '+d.level:typeText(d)}</span><em>${d.type==='monster'?d.atk+' / '+d.def:enType[d.type]}</em></span></button>`;}).join('')||'<p class="empty">手牌为空，下个我方回合自动抽牌。</p>';}
  function cmd(label,fn,primary=false,symbol=''){const i=commands.push(fn)-1;return `<button class="${primary?'primary':'soft'}" data-command="${i}">${symbol?icon(symbol):''}${label}</button>`;}
  function materialAllowed(uid){return pick?.kind==='materials'&&pick.options.some(a=>a.materials.includes(uid)&&pick.chosen.every(x=>a.materials.includes(x)));}
  function toggleMaterial(uid){if(!uid||(!pick.chosen.includes(uid)&&!materialAllowed(uid))){tip('请选择标记的素材，或先取消已选素材');return;}pick.chosen=pick.chosen.includes(uid)?pick.chosen.filter(x=>x!==uid):[...pick.chosen,uid];render();}
  function materialPanel(){const {options,chosen}=pick,kind=options[0].type,fusion=kind==='fusion';
    const entries=[...me().monsters.flatMap((c,i)=>c?[{c,where:`场上 ${i+1}`}]:[]),...me().hand.map((c,i)=>({c,where:`手牌 ${i+1}`}))].filter(({c})=>options.some(a=>a.materials.includes(c.uid)));
    const level=entries.reduce((sum,{c})=>sum+(chosen.includes(c.uid)?Duel.cards[c.id].level:0),0),legal=options.filter(a=>a.materials.length===chosen.length&&chosen.every(x=>a.materials.includes(x)));
    const buttons=entries.map(({c,where})=>{const on=chosen.includes(c.uid),ok=on||materialAllowed(c.uid),i=commands.push(()=>toggleMaterial(c.uid))-1;return `<button class="soft" data-command="${i}" ${ok?'':'disabled'} aria-pressed="${on}">${on?'已选 · ':''}${where} · ${Duel.cards[c.id].name} ★${Duel.cards[c.id].level}</button>`;}).join('');
    const multiple=new Set(legal.map(a=>a.monsterUid)).size>1;
    const confirm=legal.map(a=>cmd((a.pose==='def'?'守备':'攻击')+'表示 · '+methodName(kind)+(multiple?'（手牌 '+(me().hand.findIndex(c=>c.uid===a.monsterUid)+1)+'）':''),()=>{if(matchMedia('(max-width:720px)').matches)$('stage').scrollIntoView({block:'center'});run(a);},a.pose==='atk',a.pose==='def'?'shield':'sword')).join('');
    return `<div class="material-panel"><p><b>${fusion?'霜焰翼兽 · 融合素材':'星坛大祭司 · 仪式祭品'}</b></p><p class="hint">${fusion?'选 1 只狼系与 1 只飞禽。':'选择合计至少 7 星且没有多余祭品的组合。'}从手牌或场上选取，再确认表示形式。</p><p aria-live="polite">已选 ${chosen.length}${fusion?' / 2 只':' 只 · '+level+' / 7 星'}</p><div class="material-list">${buttons}</div></div>${confirm}`+cmd('取消选材',()=>{pick=null;render();});}
  function graveActivation(c){const options=moves.filter(a=>a.type==='revive'&&a.uid===c.uid),trap=c.id==='soulcall';if(options.length)return {action:cmd(trap?'翻开陷阱 · 选择墓地怪兽':'发动魔法 · 选择墓地怪兽',()=>{pick={kind:'revive',options,side:options[0].graveSide,uid:null};render();},true,trap?'trap':'spell'),note:''};
    const note=state.phase!=='main'?'只能在己方主要阶段发动。':trap&&c.setTurn===state.turn?'本回合刚盖放，从下一个己方主要阶段起可以翻开。':!me().monsters.includes(null)?'己方怪兽区已满，没有可供复苏的空位。':(trap?'我方':'双方')+'墓地没有能以此方式特殊召唤的怪兽。';return {action:'',note};}
  function gravePanel(){const {side,uid,options}=pick,sides=[...new Set(options.map(a=>a.graveSide))],grave=state.players[side].grave,legal=options.filter(a=>a.graveSide===side);
    const button=(text,on,fn)=>`<button class="soft" aria-pressed="${on}" data-command="${commands.push(fn)-1}">${text}</button>`;
    const tabs=sides.map(s=>button(sideName(s)+'墓地',s===side,()=>{pick.side=s;pick.uid=null;render();})).join('');
    const targets=grave.map((c,i)=>{if(!legal.some(a=>a.monsterUid===c.uid))return '';const d=Duel.cards[c.id];return button(`#${i+1} ${d.name} · ★${d.level} · ${d.atk}/${d.def}`,uid===c.uid,()=>{pick.uid=c.uid;render();});}).reverse().join('');
    const chosen=grave.find(c=>c.uid===uid),confirm=legal.filter(a=>a.monsterUid===uid).map(a=>cmd((a.pose==='def'?'守备':'攻击')+'表示复苏',()=>{if(matchMedia('(max-width:720px)').matches)$('stage').scrollIntoView({block:'center'});run(a);},a.pose==='atk',a.pose==='def'?'shield':'sword')).join('');
    return `<div class="material-panel"><b>选择要复苏的怪兽</b><div class="grave-tabs">${tabs}</div><div class="material-list grave-list">${targets}</div><p class="hint" aria-live="polite">${chosen?'已选「'+Duel.cards[chosen.id].name+'」，确认表示形式后发动。':'只列出合法目标；确认前不会消耗卡牌。'}</p></div>${confirm}`+cmd('取消复苏',()=>{pick=null;render();});}
  function renderDetail(){const c=current();commands=[];if(!c){$('detail').innerHTML='<p class="empty">点选手牌或场上的怪兽，查看卡片与可用操作。</p>';return;}
    const d=Duel.cards[c.id],mon=d.type==='monster';if(sel.side===1&&sel.area==='back'&&!c.faceUp&&d.subtype!=='equip'){$('detail').innerHTML='<div class="detail-body"><h3>未知盖卡</h3><p class="desc">这张卡由对方盖放，发动前无法查看。</p></div>';return;}
    const placed=sel.area==='monsters',gear=placed?Duel.equipment(state,sel.side,sel.slot):null,stats=placed?Duel.stats(state,sel.side,sel.slot):d;
    const options=sel.area==='hand'?moves.filter(a=>a.uid===c.uid):sel.side===0&&placed?moves.filter(a=>a.slot===sel.slot):[];let action='',note='';
    if(pick?.kind==='revive')action=gravePanel();
    else if(pick?.kind==='materials')action=materialPanel();
    else if(pick){if(pick.kind==='target'){action=`<p class="hint">${pick.side===0?'装备给哪只己方怪兽？已有装备会被替换。':'请选择敌方目标。'} 可点击场上怪兽或下方名称。</p>`+pick.options.map(a=>cmd(a.target===-1?'直接攻击':Duel.cards[state.players[pick.side].monsters[a.target].id].name+' · '+(a.target+1),()=>run(a),true,'target')).join('');}else{action='<p class="hint">选择要作为祭品的怪兽（送入墓地）：</p>'+pick.options.map(a=>cmd(a.tributes.map(i=>Duel.cards[me().monsters[i].id].name+' '+(i+1)).join(' + '),()=>run(a),true)).join('');}action+=cmd('取消',()=>{pick=null;render();});}
    else if(state.winner!==null)action=cmd('查看对局结果',showResult,true);
    else if(state.active===1)note='对方正在行动，可以查看卡片。';
    else if(sel.area==='back'&&c.id==='soulcall'&&c.faceUp){const host=state.players[sel.side].monsters.find(m=>m?.uid===c.targetUid);note=host?'表侧持续连接「'+Duel.cards[host.id].name+'」；任一方离场，另一方也会送墓。':'连接已解除。';}
    else if(sel.side===0&&((sel.area==='hand'&&c.id==='reborn')||(sel.area==='back'&&c.id==='soulcall')))({action,note}=graveActivation(c));
    else if(sel.area==='hand'){
      if(d.id==='hierophant'){const spell=me().hand.find(x=>x.id==='rite');if(spell&&moves.some(a=>a.type==='ritual'&&a.monsterUid===c.uid))action=cmd('使用星坛祈仪',()=>changeSel({side:0,area:'hand',uid:spell.uid}),true,'spell');else note='只能通过「星坛祈仪」从手牌仪式召唤，不能通常召唤。';}
      else if(d.id==='fusion'||d.id==='rite'){const kind=d.id==='fusion'?'fusion':'ritual',legal=options.filter(a=>a.type===kind);if(legal.length)action=cmd(methodName(kind)+' · 选择素材',()=>{pick={kind:'materials',options:legal,chosen:[]};render();},true,'star');else note=state.phase!=='main'?'只能在己方主要阶段发动。':kind==='fusion'?'需要额外卡组中的霜焰翼兽、狼系和飞禽各一只，以及可用的怪兽区。':'需要手牌中的星坛大祭司、合计至少 7 星的其他怪兽，以及可用的怪兽区。';}
      else if(mon){for(const pose of ['atk','def']){const list=options.filter(a=>a.type==='summon'&&a.pose===pose);if(list.length)action+=cmd(pose==='atk'?'攻击召唤':'守备召唤',()=>list[0].tributes?choose('tribute',list):run(list[0]),pose==='atk',pose==='atk'?'sword':'shield');}if(!action)note=state.phase!=='main'?'召唤只在主要阶段进行。':state.summoned?'本回合已使用通常召唤。':d.level>=5?'场上没有足够的祭品。':'怪兽区域已满。';}
      else if(options.length){if(d.type==='trap')action=cmd('盖放陷阱',()=>run(options[0]),true,'trap');else action=cmd(d.subtype==='equip'?'选择装备对象':d.subtype==='field'?'展开场地':'发动魔法',()=>options[0].target!==undefined?choose('target',options,d.subtype==='equip'?0:1):run(options[0]),true,'spell');}
      else note=state.phase!=='main'?'魔法与陷阱盖放只在主要阶段使用。':d.subtype==='equip'&&!me().monsters.some(Boolean)?'请先召唤一只己方怪兽。':d.id==='heal'?'生命值已满，暂时无需恢复。':({nova:'对方场上没有可破坏的怪兽。',insight:'牌库不足 2 张，不能发动星图推演。',recall:'己方墓地里还没有可以回收的怪兽。',eclipse:'对方场上没有攻击表示的怪兽。'})[d.id]||'后场区域已满。';
    }else if(sel.side===0&&sel.area==='monsters'){const change=options.find(a=>a.type==='pose'),attacks=options.filter(a=>a.type==='attack');if(change)action+=cmd(c.pose==='atk'?'转为守备':'转为攻击',()=>run(change),false,c.pose==='atk'?'shield':'sword');if(attacks.length)action+=cmd(attacks[0].target===-1?'直接攻击':'宣言攻击',()=>attacks[0].target===-1?run(attacks[0]):choose('target',attacks),true,'sword');if(!action)note=state.phase==='battle'?(c.pose==='def'?'守备表示的怪兽不能攻击。':'本回合已攻击。'):c.summonedTurn===state.turn?'召唤当回合不能变更表示形式。':'本回合已变更过表示形式。';}
    else if(sel.area==='back'&&d.subtype==='equip'){const host=state.players[sel.side].monsters.find(m=>m?.uid===c.targetUid);note=host?'表侧装备于「'+Duel.cards[host.id].name+'」。':'';}
    else if(sel.area==='back')note='陷阱已盖放，对方攻击时将自动响应。';else if(sel.area==='field')note=(state.field.side?'对方':'我方')+'发动 · 持续作用于双方战场。';else note='对方场上的公开卡片。';
    const statsHtml=mon?`<div class="stats">${['atk','def'].map(k=>`<span class="stat" title="原始数值 ${d[k]}">${icon(k==='atk'?'sword':'shield')}<small>${k.toUpperCase()}</small><b class="${stats[k]!==d[k]?'boosted':''}">${stats[k]}</b></span>`).join('')}</div>`:'';
    const bound=placed&&state.players[sel.side].back.some(b=>b?.faceUp&&b.id==='soulcall'&&b.targetUid===c.uid);
    const publicOrigin=placed?[c.ownerSide!=null&&c.ownerSide!==sel.side?'原持有者：'+sideName(c.ownerSide)+'（离场送回该方墓地）':'',bound?'持续陷阱连接：呼死人的召唤':''].filter(Boolean).join(' · '):'';
    const effectsNote=placed&&(gear||stats.atk!==d.atk||stats.def!==d.def)?`<p class="effect-list">${gear?'已装备：'+Duel.cards[gear.id].name+' · ':''}原始 ATK ${d.atk} / DEF ${d.def}</p>`:'';
    const showSculpt=sculpturesOpen.has(c.uid);
    $('detail').innerHTML=`<div class="detail-body"><div class="artwell ${showSculpt?'sculpt-mode':'plate-mode'} t-${c.id}">${canvasTag(c.id,showSculpt?'portrait':'card',gear?.id,placed?c.pose:null)}<span class="plate-id">AD — ${String(ord.indexOf(c.id)+1).padStart(3,'0')}</span><button type="button" class="study-entry" aria-haspopup="dialog" aria-label="模型近观：${d.name}">${icon('scan')}模型近观</button><button type="button" class="orbit-tag" aria-pressed="${showSculpt}" title="${showSculpt?'查看典藏原画':'切换到可拖动旋转的立体模型'}">${icon(showSculpt?'cards':'orbit')} ${showSculpt?'典藏原画':'立体模型'}</button></div><div class="dt-heading"><h3>${d.name}</h3><span class="type-pill ${d.type}">${typeText(d)}</span></div><div class="subtype">${mon?`<span class="levelstars" aria-label="${d.level} 星">${'★'.repeat(d.level)}</span><span>${d.element} / ${species[d.id]}</span>${placed?`<span class="stance-badge" data-pose="${c.pose}">${stanceName(c.pose)}</span>`:''}`:`${d.element}属性 · ${isPersistent(d)||d.subtype==='continuous'?'持续生效':isSpecial(d.subtype)||d.id==='reborn'?'特殊召唤':d.type==='spell'?'通常魔法':'通常陷阱'}`}</div>${statsHtml}${effectsNote}${publicOrigin?`<p class="effect-list">${publicOrigin}</p>`:''}<p class="desc">${d.desc}${mon?' '+d.flavor:''}</p>${note?`<p class="detail-note">${note}</p>`:''}<div class="detail-actions">${action}</div></div>`;
    $('detail').querySelector('.study-entry').onclick=()=>{if(!playback)openStudy(d.id,{pose:placed?c.pose:null,gear:gear?.id,source:placed?sideName(sel.side)+'场上':sel.area==='hand'?'我方手牌':'公开卡片'});};
    const switcher=$('detail').querySelector('.orbit-tag');switcher.onclick=()=>{if(showSculpt)sculpturesOpen.delete(c.uid);else sculpturesOpen.add(c.uid);yaw=viewYaw=0;renderDetail();$('detail').querySelector('.orbit-tag').focus({preventScroll:true});};
    const portrait=$('detail').querySelector('canvas');let drag=null;portrait.onpointerdown=e=>{if(!showSculpt)return;drag=e.clientX;portrait.setPointerCapture(e.pointerId);};portrait.onpointermove=e=>{if(drag===null)return;yaw+=(e.clientX-drag)*.018;drag=e.clientX;viewYaw=yaw;drawCanvas(portrait,0,yaw);};portrait.onpointerup=portrait.onpointercancel=()=>{drag=null;};drawCanvas(portrait,0,yaw);
  }
  function renderInfo(){$('mode').textContent=modeName();const battle=state.phase==='battle';$('phase-en').textContent=state.winner!==null?'DUEL COMPLETE':battle?'BATTLE PHASE':'MAIN PHASE';$('phase-name').textContent=state.winner!==null?'决斗结束':battle?'战斗阶段':'主要阶段';$('phase-icon').innerHTML=icon(battle?'arena':'turn');$('battle').disabled=!moves.some(a=>a.type==='battle');$('battle').innerHTML=`${battle?'战斗阶段':'进入战斗'}${icon('arrow')}`;$('battle').title=state.turn===1&&!state.practice?'先攻第一回合不能战斗':'';$('end').disabled=!moves.some(a=>a.type==='end');$('log').innerHTML=state.log.slice(-4).reverse().map((l,i)=>`<li><span class="num">${pad(state.log.length-i)}</span><span>${l}</span></li>`).join('');}
  function choose(kind,options,side=1){pick={kind,options,side};render();tip(kind==='target'?(side?'请选择对方怪兽':'请选择己方装备对象'):'请选择祭品',2200);}
  function tip(message,ms=1350){clearTimeout(tipTimer);$('field-tip').textContent=message;tipTimer=setTimeout(()=>{$('field-tip').textContent='';},ms);}
  function changeSel(s,scroll=false){if(playback)return;sel=s;pick=null;yaw=viewYaw=0;render();if(scroll&&matchMedia('(max-width:720px)').matches)$('inspector').scrollIntoView({behavior:motion.matches?'instant':'smooth',block:'nearest'});}
  $('zones').onclick=e=>{const b=e.target.closest('.zone');if(!b||b.disabled)return;const side=+b.dataset.side,slot=+b.dataset.slot,area=b.dataset.area;if(playback)return;if(pick?.kind==='revive'){tip('请点墓地标记，或在卡片解析中选择要复苏的怪兽');return;}if(pick?.kind==='materials'){toggleMaterial(!side&&area==='monsters'?me().monsters[slot]?.uid:null);return;}if(pick){if(pick.kind==='target'){const a=side===pick.side&&area==='monsters'&&pick.options.find(x=>x.target===slot);if(a)run(a);else tip(pick.side?'请选择标记的敌方怪兽':'装备只能给标记的己方怪兽');}else{const list=side===0&&area==='monsters'?pick.options.filter(x=>x.tributes.includes(slot)):[];if(list.length===1)run(list[0]);else if(list.length){pick.options=list;render();tip('请选择另一只祭品或确认组合');}else tip('请选择己方祭品');}return;}changeSel({side,slot,area},true);};
  $('hand').onclick=e=>{const b=e.target.closest('[data-uid]');if(!b||playback)return;if(pick?.kind==='materials')toggleMaterial(b.dataset.uid);else changeSel({side:0,area:'hand',uid:b.dataset.uid},true);};$('detail').onclick=e=>{const b=e.target.closest('[data-command]');if(b)commands[+b.dataset.command]?.();};
  function queue(fn,delay){const v=version;const timer=setTimeout(()=>{effects=effects.filter(id=>id!==timer);if(v===version)fn();},delay);effects.push(timer);}
  const piece=(side,slot,back=false)=>$('zones').querySelector(`[data-side="${side}"][data-slot="${slot}"][data-area="${back?'back':'monsters'}"]`);
  function anchor(side,slot,back=false){const p=coords(side,slot,back),figure=piece(side,slot,back)?.querySelector('canvas[data-art]');if(!figure)return {x:p.x,y:p.y-(back?.008:.045)};const box=figure.getBoundingClientRect(),stage=$('stage').getBoundingClientRect();return {x:(box.left+box.width*.5-stage.left)/stage.width,y:(box.top+box.height*.55-stage.top)/stage.height};}
  function endpoints(e,trap){const player=side=>{const box=$('hud').querySelector(side?'.opponent':'.player').getBoundingClientRect(),stage=$('stage').getBoundingClientRect();return {x:(box.left+box.width*.72-stage.left)/stage.width,y:(box.top+box.height*.57-stage.top)/stage.height};};
    const from=e.slot!==undefined?anchor(e.side,e.slot,e.kind==='set'||e.kind==='trap'):e.kind==='spell'?anchor(e.side,1,true):player(e.side);
    const to=trap?anchor(trap.side,trap.slot,true):e.target>=0?anchor(e.targetSide,e.target):e.target===-1?player(e.targetSide):e.kind==='spell'&&e.id==='heal'?player(e.side):from;
    return {x:from.x,y:from.y,tx:to.x,ty:to.y};}
  function shatterModel(e){const b=piece(e.side,e.slot),source=b?.querySelector('[data-art]');if(!source)return;
    b.dataset.ghost='';b.querySelector('.statplate')?.remove();if(motion.matches){source.style.opacity='0';return;}
    const w=source.width,h=source.height,ghost=document.createElement('canvas'),g=ghost.getContext('2d');ghost.width=w*2;ghost.height=h*2;ghost.className='fragment-sheet';b.append(ghost);source.style.visibility='hidden';
    const shards=[];for(let row=0;row<4;row++)for(let col=0;col<5;col++)for(let half=0;half<2;half++){
      const x=col*w/5,y=row*h/4,r=x+w/5,bt=y+h/4,pts=half?[[x,y],[r,bt],[x,bt]]:[[x,y],[r,y],[r,bt]],n=shards.length+1;
      const cx=(pts[0][0]+pts[1][0]+pts[2][0])/3,cy=(pts[0][1]+pts[1][1]+pts[2][1])/3;
      shards.push({pts,cx,cy,dx:(cx/w-.5)*w*(.8+rnd(n)),dy:-h*(.12+.52*rnd(n+30)),spin:(rnd(n+60)-.5)*4});}
    const start=performance.now(),v=version;function frame(now){if(v!==version||!ghost.isConnected)return;const t=Math.max(0,(now-start)/630);if(t>=1){ghost.remove();return;}
      ghost.style.top=((parseFloat(source.style.top)||0)-50)+'%';g.clearRect(0,0,2*w,2*h);g.save();g.translate(w/2,h/2);g.globalAlpha=(1-t)**.8;for(const s of shards){g.save();g.translate(s.cx+s.dx*t,s.cy+s.dy*t+h*.85*t*t);g.rotate(s.spin*t);g.scale(1-.38*t,1-.46*t);g.translate(-s.cx,-s.cy);g.beginPath();s.pts.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.closePath();g.clip();g.drawImage(source,0,0);g.restore();}g.restore();requestAnimationFrame(frame);}frame(start);
  }
  function attackPose(e,points,{duration,impact}){if(motion.matches)return;const c=piece(e.side,e.slot)?.querySelector('canvas');if(!c)return;const {x,y,tx,ty}=points,dx=(tx-x)*$('stage').clientWidth,dy=(ty-y)*$('stage').clientHeight,dir=Math.sign(dx)||1;
    const pose={dragon:[.055,-7,6],knight:[.32,-8,-12],golem:[.14,-24,8],serpent:[.18,5,-16],phoenix:[.40,-28,-14],wolf:[.48,-6,-8],chimera:[.36,-19,-10],hierophant:[.08,-9,4]}[Duel.cards[e.id].family||e.id];if(!pose)return;
    const hit=impact/duration,aim=(n,y,r)=>`translate(${dx*n}px,${dy*n+y}px) rotate(${dir*r}deg)`;
    c.animate([{transform:'none',offset:0},{transform:aim(-.045,pose[1],pose[2]),offset:hit*.56,easing:'ease-in'},{transform:aim(pose[0],0,-pose[2]*.6),offset:hit},{transform:aim(pose[0]*.92,0,-pose[2]*.5),offset:hit+.08,easing:'ease-out'},{transform:'none',offset:1}],{duration});}
  function strikeReaction(e,trap,points){if(motion.matches||trap||e.target<0)return;
    const target=piece(e.targetSide,e.target)?.querySelector('canvas');if(!target)return;
    const dx=(points.tx-points.x)*$('stage').clientWidth,dy=(points.ty-points.y)*$('stage').clientHeight,len=Math.hypot(dx,dy)||1;
    const weight={golem:1.35,dragon:1.12,serpent:.86,phoenix:.95,knight:.86,wolf:.74}[e.id]||1;
    const dist=Math.min(14,target.clientHeight*.095)*weight*(target.dataset.pose==='def'?.54:1);
    target.animate([{transform:'none'},{offset:.20,transform:`translate(${dx/len*dist}px,${dy/len*dist}px) rotate(${Math.sign(dx)*3}deg)`},{offset:.62,transform:`translate(${-dx/len*dist*.18}px,${-dy/len*dist*.18}px)`},{transform:'none'}],{duration:225,easing:'ease-out'});
  }
  function entranceFacing(side,slot){const p=coords(side,slot),from=ArenaCamera.project(p.u-(side?-1:1)*.25,p.v+(side?-1:1)*.65);return Math.sign(p.x-from.x)||1;}
  function entranceModel(c,id,clock,location){
    if(!c)return;
    const zone=c.closest('.zone'),plate=zone?.querySelector('.statplate'),stage=location?$('stage'):c.parentElement;
    const contact=clock.impact/clock.duration,token={progress:0},start=performance.now();let lastDraw=-Infinity;
    entrances.set(c,token);if(plate)plate.style.visibility='hidden';
    function frame(now){
      if(!c.isConnected||entrances.get(c)!==token)return;
      const t=Math.min(1,Math.max(0,(now-start)/clock.duration)),reduced=motion.matches;
      const body=ArenaCamera.entrance(id,t,contact),side=location?.side||0,sign=side?-1:1;
      const w=stage.clientWidth,h=stage.clientHeight,ch=c.clientHeight;
      let dx,dy,s=body.scale,dir=1,pitch=.5;
      if(location){const p=coords(side,location.slot),q=ArenaCamera.project(p.u+sign*body.u,p.v+sign*body.v,body.y);
        dx=(q.x-p.x)*w;dy=(q.y-p.y)*h;s*=p.q/q.q;pitch=ArenaCamera.model(side).pitch;dir=entranceFacing(side,location.slot);
      }else{const unit=Math.min(w*.55,h*1.1);dx=(body.u-.65*body.v)*unit;dy=(.26*body.v-body.y)*unit;}
      const foot=.91-.39*Math.sin(pitch),roll=body.roll*dir;
      c.style.transformOrigin=`50% ${foot*100}%`;
      c.style.transform=reduced?'none':`translate(${dx}px,${dy}px) rotate(${roll}deg) scale(${s})`;
      c.style.opacity=String(reduced?Number(t>=contact):body.alpha);
      const cut=!reduced&&body.buried&&dy>0?(1-foot)*ch+dy/s:0;
      c.style.clipPath=cut?`inset(0 0 ${cut}px 0)`:'none';
      if(plate&&t>=contact)plate.style.visibility='';
      token.progress=reduced?1:t;
      if(t===1){entrances.delete(c);for(const k of ['transform','transformOrigin','opacity','clipPath'])c.style[k]='';drawCanvas(c);return;}
      if(now-lastDraw>=55){lastDraw=now;drawCanvas(c);}requestAnimationFrame(frame);
    }
    frame(start);
  }
  function offerModel(e,clock){
    const zone=piece(e.side,e.slot),c=zone?.querySelector('canvas');if(!c)return;
    zone.querySelector('.statplate')?.remove();zone.classList.remove('chosen','targetable');
    if(motion.matches){queue(()=>{c.style.visibility='hidden';},clock.impact*.55);return;}
    c.animate([{offset:0,opacity:1,transform:'none',filter:'brightness(1)'},{offset:.32,opacity:1,transform:'translateY(-5%) scale(.97)',filter:'brightness(1.65) sepia(.5)'},{offset:.74,opacity:.6,transform:'translateY(-20%) scale(.60,.94)',filter:'brightness(2.2) sepia(.75)'},{offset:1,opacity:0,transform:'translateY(-28%) scale(.06,.45)',filter:'brightness(2.4)'}],{duration:clock.impact*.82,fill:'forwards',easing:'ease-in-out'});
  }
  function shiftStance(c,to,clock,onContact){
    if(!c)return;
    const from=stanceAnimations.get(c)?.weight??Number(c.dataset.pose==='def'),end=Number(to==='def');
    const token={weight:from},start=performance.now();let contacted=false,last=-Infinity;
    stanceAnimations.set(c,token);
    function frame(now){
      if(!c.isConnected||stanceAnimations.get(c)!==token)return;
      const elapsed=now-start,u=Math.max(0,Math.min(1,(elapsed/clock.impact-.10)/.90));
      const blend=motion.matches?Number(elapsed>=clock.impact):u*u*(3-2*u);
      token.weight=from+(end-from)*blend;
      if(!contacted&&elapsed>=clock.impact){contacted=true;c.dataset.pose=to;onContact?.();}
      if(elapsed>=clock.duration){stanceAnimations.delete(c);drawCanvas(c,0,c.dataset.scene==='portrait'?yaw:0);return;}
      if(now-last>=45){last=now;drawCanvas(c,0,c.dataset.scene==='portrait'?yaw:0);}requestAnimationFrame(frame);
    }
    frame(start);
  }
  function revivalPrelude(e,clock){
    const spell=e.id==='reborn',marker=$('graveyards').querySelector(`[data-grave="${e.graveSide}"]`),label=$('cinematic-label'),name=Duel.cards[e.monsterId].name;
    const resolve=()=>{const from=spell?ArenaCamera.project(0,e.side?-.58:.58):coords(e.side,e.sourceSlot,true),grave=gravePoint(e.graveSide),to=coords(e.side,e.slot);return {x:from.x,y:from.y,gx:grave.x,gy:grave.y,tx:to.x,ty:to.y};};
    const opt={...clock,...resolve(),resolve,cardId:e.id,monsterId:e.monsterId,side:e.side,graveSide:e.graveSide,reduced:motion.matches};
    const title=text=>{label.innerHTML=`<small>${spell?'REVIVAL SPELL':'CONTINUOUS TRAP'}</small><strong>${text}</strong>`;};
    title(Duel.cards[e.id].name+' · 发动');if(!spell)piece(e.side,e.sourceSlot,true)?.classList.add('revealing');
    queue(()=>{marker.dataset.channel=e.id;title(sideName(e.graveSide)+'墓地开启');},clock.graveAt);
    queue(()=>{title(name+' · 魂影回场');tip(`从${sideName(e.graveSide)}墓地召回「${name}」`,clock.duration-clock.soulAt);},clock.soulAt);
    DuelAudio.play('revive',opt);return ArenaFX.play($('fx'),'revive',opt);
  }
  function specialPrelude(e,clock){
    if(e.kind==='revive')return revivalPrelude(e,clock);
    const fusion=e.kind==='fusion',stage=$('stage'),label=$('cinematic-label');
    const items=e.materials.map((m,i)=>{const zone=m.zone==='field'?piece(e.side,m.slot):null,hand=!zone&&!e.side?$('hand').querySelector(`[data-uid="${m.uid}"]`):null,model=zone?.querySelector('canvas');
      if(zone){if(model)model.style.visibility='hidden';const plate=zone.querySelector('.statplate');if(plate)plate.style.visibility='hidden';}if(hand)hand.style.visibility='hidden';
      const location=()=>{if(zone)return coords(e.side,m.slot);const box=hand?.getBoundingClientRect(),arena=stage.getBoundingClientRect();return {x:box?Math.max(.09,Math.min(.91,(box.left+box.width/2-arena.left)/arena.width)):.23+.54*(i+.5)/e.materials.length,y:e.side?.16:.93};};
      return {data:{...m,guard:Number(model?.dataset.pose==='def'),equipment:model?.dataset.equipment},location};});
    const resolve=()=>{const p=fusion?ArenaCamera.project(0,0):coords(e.side,e.slot);return {x:p.x,y:p.y,tx:p.x,ty:p.y,materials:items.map(({data,location})=>({...data,...location()}))};};
    const opt={...clock,...resolve(),side:e.side,slot:e.slot,cardId:e.id,resolve,reduced:motion.matches};
    const title=text=>{label.innerHTML=`<small>${fusion?'FUSION':'RITUAL'} SUMMON</small><strong>${text}</strong>`;};
    title(fusion?'融合素材现身':'星坛升起');tip(e.materials.map(m=>Duel.cards[m.id].name).join(' ＋ '),clock.duration*.67);
    queue(()=>title(fusion?'双体交织':'祭品献上'),clock.duration*(fusion?.24:.26));queue(()=>title(fusion?'融合成功':'仪式显形'),clock.duration*(fusion?.72:.68));
    DuelAudio.play(e.kind,opt);return ArenaFX.play($('fx'),e.kind,opt);
  }
  function playCue(e,clock,trap,ritual){const kind=e.kind,cardId=e.id||(kind==='heal'?'heal':undefined);
    if(isSpecial(kind)){specialPrelude(e,clock);return;}
    const resolve=()=>{if(kind!=='summon'&&kind!=='tribute'&&kind!=='pose')return endpoints(e,trap);
      const p=coords(e.side,e.slot),q=kind==='pose'?anchor(e.side,e.slot):ritual?coords(ritual.side,ritual.slot):p;return {x:p.x,y:p.y,tx:q.x,ty:q.y,facing:entranceFacing(e.side,e.slot)};};
    const pts=resolve(),opt={...clock,...pts,cardId,pose:e.pose,equipmentId:e.equipmentId,blocked:!!trap,resolve,tributeCount:ritual?.count||0};
    if(kind==='spell'&&isPersistent(Duel.cards[cardId]))queue(()=>{if(Duel.cards[cardId].subtype==='field')refreshField();renderBoard();layoutBoard();drawAll($('zones'));},clock.impact);
    if(kind==='summon'||kind==='set'){renderBoard();layoutBoard();drawAll($('zones'));}
    const label=$('cinematic-label');if(['attack','spell','trap','destroy'].includes(kind)){label.innerHTML=`<small>${({attack:'SIGNATURE ATTACK',spell:'SPELL ACTIVATE',trap:'TRAP RESPONSE',destroy:'BREAK'})[kind]}</small><strong>${kind==='destroy'?Duel.cards[e.id].name+' · 击破':skillNames[e.id]}</strong>`;}
    if(kind==='pose'){
      const zone=piece(e.side,e.slot),name=Duel.cards[e.id].name;
      shiftStance(zone?.querySelector('canvas'),e.pose,clock,()=>{
        zone.querySelector('.statplate').innerHTML=plateContent(e.pose,Duel.stats(state,e.side,e.slot)[e.pose],Duel.cards[e.id],Duel.equipment(state,e.side,e.slot));
        zone.title=`${e.side?'对方':'我方'}怪兽区 ${e.slot+1}：${name} · ${stanceName(e.pose)}`;zone.setAttribute('aria-label',zone.title);
      });
      if(sel?.area==='monsters'&&sel.side===e.side&&sel.slot===e.slot)shiftStance($('detail').querySelector('canvas'),e.pose,clock,()=>{
        const badge=$('detail').querySelector('.stance-badge');if(badge){badge.dataset.pose=e.pose;badge.textContent=stanceName(e.pose);}
      });
      label.innerHTML=`<small>${e.pose==='def'?'GUARD STANCE':'ASSAULT STANCE'}</small><strong>${name} · ${stanceName(e.pose)}</strong>`;tip(`${name}转为${stanceName(e.pose)}`);
    }
    if(kind==='tribute'){offerModel(e,clock);label.innerHTML=`<small>TRIBUTE RITUAL</small><strong>${ritual?.count===2?'双重献祭':'献祭仪式'}</strong>`;}
    if(kind==='summon'){entranceModel(piece(e.side,e.slot)?.querySelector('canvas'),e.id,clock,e);label.innerHTML=`<small>${isSpecial(e.method)?e.method.toUpperCase()+' SUMMON':ritual?.count?'TRIBUTE SUMMON':'SUMMON'}</small><strong>${entranceNames[e.id]}</strong>`;}
    if(kind!=='tribute'||!ritual||e===ritual.first)DuelAudio.play(kind,opt);ArenaFX.play($('fx'),kind,opt);
    if(kind==='attack'){attackPose(e,pts,clock);if(!trap&&e.target>=0)queue(()=>strikeReaction(e,trap,resolve()),clock.impact);}
    if(kind==='trap')piece(e.side,e.slot,true)?.classList.remove('occupied');
    if(kind==='destroy'){queue(()=>{shatterModel(e);if(!motion.matches)$('stage').animate([{translate:'0 0'},{translate:'2px -2px'},{translate:'-2px 1px'},{translate:'1px 0'},{translate:'0 0'}],{duration:180});},clock.impact);}
    if(kind==='damage'||kind==='heal'){const hud=$('hud').querySelector(e.side?'.opponent':'.player');hud.dataset.impact=kind;hud.querySelector('.life').innerHTML=`<small>LP</small>${e.lp}`;hud.querySelector('.lifebar i').style.width=e.lp/40+'%';tip(`${e.side?'对方':'我方'} LP ${kind==='heal'?'+':'−'}${e.amount}`);}
    if(kind==='set'||kind==='summon')tip(kind==='set'?`${e.side?'对方':'我方'}盖放了一张卡`:`${e.side?'对方':'我方'}${isSpecial(e.method)?methodName(e.method):ritual?'祭品召唤':'召唤'} · ${Duel.cards[e.id].name}`);}
  function sequence(events){let end=0,hit=0;const trap=events.find(e=>e.kind==='trap'),summon=events.find(e=>e.kind==='summon'),offers=events.filter(e=>e.kind==='tribute');
    const ritual=summon&&offers.length?{side:summon.side,slot:summon.slot,count:offers.length,first:offers[0]}:null;
    for(const e of events){if(['draw','end','battle','win'].includes(e.kind))continue;
      const clock=ArenaFX.timing(e.kind,e.id,motion.matches),start=e.kind==='tribute'?0:e.kind==='trap'?Math.max(0,hit-clock.duration*.36):hit;
      const queueAt=Math.round(start);queue(()=>playCue(e,clock,e.kind==='attack'?trap:null,ritual),queueAt);
      if(e.kind!=='damage')hit=Math.max(hit,start+(isSpecial(e.kind)?clock.duration:clock.impact));
      end=Math.max(end,start+clock.duration);
    }return Math.ceil(end);}
  function finishAction(a,r){playback=null;delete $('stage').dataset.playing;$('cinematic-label').replaceChildren();$('detail').inert=false;$('hand').inert=false;const placed=r.events.find(e=>e.side===0&&(e.kind==='summon'||e.kind==='set'));if(placed){sel={side:0,area:placed.kind==='summon'?'monsters':'back',slot:placed.slot};yaw=viewYaw=0;}
    const equipped=r.events.find(e=>e.side===0&&e.kind==='spell'&&Duel.cards[e.id].subtype==='equip');if(equipped){sel={side:0,area:'monsters',slot:equipped.target};yaw=viewYaw=0;}
    if(a.type==='battle'&&state.active===0){const legal=Duel.actions(state).find(x=>x.type==='attack');if(legal)sel={side:0,area:'monsters',slot:legal.slot};tip(legal?'选择攻击怪兽，在解析面板宣言攻击':'本阶段没有可攻击的怪兽');}
    render();if(r.events.some(e=>e.kind==='battle'))DuelAudio.play('battle');if(state.winner!==null){DuelAudio.play('win');if($('modal').open)resultPending=true;else showResult();return;}if(pauseRequested){pauseRequested=false;pauseDialog();}else if(state.active===1)scheduleAI(600);else if(a.type==='end')tip('我方回合 · 已抽一张牌');}
  function run(a){if(!a||playback||state.winner!==null)return;const r=Duel.act(state,a);if(!r.ok){tip('当前无法执行此操作');return;}pick=null;
    const token=playback={a,r};$('stage').dataset.playing=isSpecial(a.type)?a.type:'';$('detail').inert=$('hand').inert=true;$('end').disabled=$('battle').disabled=true;
    const present=events=>{const elapsed=sequence(events);if(elapsed)queue(()=>finishAction(a,r),elapsed+20);else finishAction(a,r);};
    const [prelude,...rest]=r.events;if(prelude&&isSpecial(prelude.kind)){specialPrelude(prelude,ArenaFX.timing(prelude.kind,prelude.id,motion.matches)).then(()=>{if(playback===token)present(rest);});}else present(r.events);
  }
  $('skip-summon').onclick=()=>{if(!playback||!isSpecial(playback.a.type))return;const {a,r}=playback;++version;effects.forEach(clearTimeout);effects=[];clearTimeout(tipTimer);$('field-tip').textContent='';ArenaFX.cancel($('fx'));DuelAudio.reset();finishAction(a,r);};
  function scheduleAI(delay=850){clearTimeout(aiTimer);if(aiPaused||state.active!==1||state.winner!==null)return;aiTimer=setTimeout(()=>{if(!aiPaused&&state.active===1)run(Duel.ai(state));},delay);}
  $('battle').onclick=()=>run(moves.find(a=>a.type==='battle'));$('end').onclick=()=>run(moves.find(a=>a.type==='end'));
  $('sound').onclick=async()=>{const button=$('sound');button.disabled=true;try{if(isSound){DuelAudio.mute();isSound=false;}else{if(await DuelAudio.enable()===false)throw Error();isSound=true;DuelAudio.play('battle');}button.setAttribute('aria-pressed',String(isSound));button.title=isSound?'关闭音效':'开启音效';button.setAttribute('aria-label',button.title);button.innerHTML=icon(isSound?'sound':'mute');}catch{tip('此浏览器无法播放音效');}finally{button.disabled=false;}};
  function navState(key='arena'){for(const b of document.querySelectorAll('[data-nav]')){const on=b.dataset.nav===key;b.classList.toggle('active',on);if(on)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current');}}
  function modal(title,en,html){const dialog=$('modal');stopPreview();aiPaused=true;clearTimeout(aiTimer);dialog.dataset.view=en.split(/[ /]/)[0].toLowerCase();$('modal-en').textContent=en;$('modal-title').textContent=title;$('modal-content').innerHTML=html;navState(/CARD ARCHIVE|DECK RECIPES/.test(en)?'archive':en==='FIELD MANUAL'?'rules':'arena');if(!dialog.open)dialog.showModal();dialog.scrollTop=0;const focus=$('modal-content').querySelector('[data-autofocus]')||$('close-modal');focus.focus({preventScroll:true});drawModalArt();}
  function openStudy(id,{pose,gear,source='图鉴样本',back}={}){
    const d=Duel.cards[id];if(!d)return;
    const caption=[source,pose?stanceName(pose):typeText(d),gear?Duel.cards[gear].name:''].filter(Boolean).join(' · ');
    const sliders=[['turn','环绕',-180,180,'°'],['tilt','俯仰',-35,72,'°'],['scale','倍率',100,250,'%']];
    modal('模型近观 · '+d.name,'MODEL STUDY / '+pad(ord.indexOf(id)+1),`<div class="study-layout"><div class="study-frame"><div class="study-viewport"><canvas id="study-model" data-art="${id}" data-scene="portrait" ${gear?`data-equipment="${gear}"`:''} ${pose?`data-pose="${pose}"`:''} tabindex="0" role="group" aria-label="${d.name}，可旋转的三维模型" aria-describedby="study-help" data-autofocus></canvas></div><div class="study-caption"><span>${caption}</span><button type="button" class="study-backdrop" aria-pressed="false">深色背景</button></div></div><div class="study-controls"><span class="study-index">CAMERA / 01</span><h3>观察角度</h3>${sliders.map(([key,label,min,max])=>`<label for="study-${key}">${label}<output id="study-out-${key}" for="study-${key}"></output><input id="study-${key}" type="range" min="${min}" max="${max}" aria-label="${label}"></label>`).join('')}<div class="study-tools"><button type="button" id="study-focus">${icon('eye')}拉近细看</button><button type="button" id="study-reset">${icon('restart')}重置</button></div><p class="study-help" id="study-help">拖动或按方向键转动，滚轮、双指开合或 ＋/－ 缩放。放大后可用双指、Shift + 拖动或 Shift + 方向键平移。Home 重置。</p></div></div>${back?`<button type="button" class="study-return" data-archive="${id}" data-scene="${back}">返回图鉴预演</button>`:''}`);
    const c=$('study-model'),v=studyDefaults(c),pointers=new Map();let pending=0;studyCamera.set(c,v);
    const backdrop=c.closest('.study-frame').querySelector('.study-backdrop');backdrop.onclick=()=>backdrop.setAttribute('aria-pressed',String(c.parentElement.classList.toggle('dark-studio')));
    function sync(){for(const [key,,,,unit] of sliders){const value=Math.round(v[key]),input=$('study-'+key);input.value=value;input.setAttribute('aria-valuetext',value+unit);$('study-out-'+key).textContent=value+unit;}}
    const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
    function update(changes){Object.assign(v,changes);if(v.turn>180||v.turn< -180)v.turn=((v.turn+180)%360+360)%360-180;v.tilt=clamp(v.tilt,-35,72);v.scale=clamp(v.scale,100,250);const free=(v.scale/100-1)*.5;v.panX=clamp(v.panX,-free,free);v.panY=clamp(v.panY,-free,free);sync();if(!pending)pending=requestAnimationFrame(()=>{pending=0;if(c.isConnected&&$('modal').open)drawCanvas(c);});}
    for(const [key] of sliders)$('study-'+key).oninput=e=>update({[key]:Number(e.target.value)});
    $('study-focus').onclick=()=>update({scale:200});$('study-reset').onclick=()=>update(studyDefaults(c));
    const shift=(x,y)=>({panX:v.panX+x/c.clientWidth,panY:v.panY+y/c.clientHeight});
    // Keep the detail under the cursor (or between the fingers) fixed as the lens moves.
    function zoomAt(scale,from,to=from){const r=c.getBoundingClientRect(),x=(from.x-r.left)/r.width-.5,y=(from.y-r.top)/r.height-.41;scale=clamp(scale,100,250);const factor=scale/v.scale;
      return {scale,panX:x-(x-v.panX)*factor+(to.x-from.x)/r.width,panY:y-(y-v.panY)*factor+(to.y-from.y)/r.height};}
    const pair=()=>{const [a,b]=pointers.values();return b?{x:(a.x+b.x)/2,y:(a.y+b.y)/2,span:Math.hypot(a.x-b.x,a.y-b.y)}:null;};
    c.onpointerdown=e=>{if(e.button!==0||pointers.size>=2)return;c.focus({preventScroll:true});pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});c.setPointerCapture(e.pointerId);};
    c.onpointermove=e=>{const prev=pointers.get(e.pointerId);if(!prev)return;const before=pair(),dx=e.clientX-prev.x,dy=e.clientY-prev.y;pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
      if(before){const after=pair();update(zoomAt(before.span>5?v.scale*after.span/before.span:v.scale,before,after));}
      else update(e.shiftKey?shift(dx,dy):{turn:v.turn+dx*240/c.clientWidth,tilt:v.tilt+dy*110/c.clientHeight});};
    c.onpointerup=c.onpointercancel=c.onlostpointercapture=e=>pointers.delete(e.pointerId);
    c.addEventListener('wheel',e=>{e.preventDefault();const dy=e.deltaY*(e.deltaMode===1?16:e.deltaMode===2?c.clientHeight:1);update(zoomAt(v.scale*Math.exp(-clamp(dy,-250,250)*.0018),{x:e.clientX,y:e.clientY}));},{passive:false});
    c.onkeydown=e=>{if(e.ctrlKey||e.metaKey||e.altKey)return;const dx=e.key==='ArrowLeft'?-1:e.key==='ArrowRight'?1:0,dy=e.key==='ArrowUp'?-1:e.key==='ArrowDown'?1:0;
      if(dx||dy)update(e.shiftKey?shift(dx*c.clientWidth*.06,dy*c.clientHeight*.06):{turn:v.turn+dx*10,tilt:v.tilt-dy*6});else if(['+','=','-','_'].includes(e.key))update({scale:v.scale+('=+'.includes(e.key)?10:-10)});else if(e.key==='Home')update(studyDefaults(c));else return;e.preventDefault();};
    sync();}
  function frontispiece(){modal('星穹决斗','FRONTISPIECE / VOL. I',`<div class="cover-scene"><div class="cover-lettering"><span class="eyebrow">THE ECLIPSE ATLAS</span><strong>星蚀天文台</strong><p>在日冕熄灭之前，召唤你的星兽。</p></div><span class="cover-index">I  ～  VII</span></div><div class="cover-strip"><div><small>OBSERVATORY EDITION</small><b>星轨决斗者手册 · 第一卷</b></div><div class="modal-actions"><button class="primary" data-dialog="close" data-autofocus>进入决斗场 ${icon('arrow')}</button><button class="secondary" data-dialog="new">选择试炼</button></div></div>`);}
  function pauseDialog(){if($('modal').open||state.winner!==null)return;if(playback){pauseRequested=true;tip('演出结束后暂停');return;}modal('对局暂停','INTERMISSION',`<div class="intermission"><img src="astrolabe.svg" alt=""><span>TURN ${pad(state.turn)} · ${modeName()}</span><p>${state.active?'对手的行动已暂停。':'牌局已保留，可从当前阶段继续。'}</p></div><div class="modal-actions"><button class="primary" data-dialog="close" data-autofocus>继续决斗 ${icon('arrow')}</button><button class="secondary" data-dialog="new">新决斗</button></div>`);}
  let pauseRequested=false;
  const close=()=>$('modal').close();$('close-modal').onclick=close;$('modal').addEventListener('click',e=>{if(e.target===$('modal')){const r=$('modal').getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)close();}});$('modal').addEventListener('close',()=>{if($('modal').open)return;galleryObserver?.disconnect();stopPreview();aiPaused=false;navState();if(resultPending&&state.winner!==null){resultPending=false;showResult();}else if(!playback)scheduleAI();});
  $('pause').onclick=pauseDialog;$('title-screen').onclick=frontispiece;document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!e.repeat&&!$('modal').open){e.preventDefault();pauseDialog();}});
  function newDialog(){const modes=[['revival','墓地复苏试炼','双方墓地已有怪兽。我方手持死者苏生，中央后场的呼死人的召唤也已就绪。'],['fusion','融合召唤试炼','以场上的银狼和手牌飞禽为素材，召唤额外卡组的霜焰翼兽。'],['ritual','仪式召唤试炼','升起星坛，献上合计至少 7 星的怪兽，迎接星坛大祭司。'],['expansion','新卡试炼','固定起手星盘术士、星图推演等五张新卡。'],['showcase','场地与武装试炼','固定起手两种场地和两件装备，体验全场变化与实体换装。'],['practice','练习对局','星辉龙对阵黑曜石像，首回合即可体验战斗。'],['fresh','洗牌对局','双方空场，各抽五张牌；融合、仪式和墓地复苏均可使用。']];const seals={revival:'eye',fusion:'orbit',ritual:'star',expansion:'book',showcase:'shield',practice:'compass',fresh:'cards'};modal('开始新决斗','NEW DUEL / SEVEN PLATES','<p class="modal-copy">选择一项观测课题。只有选定开局，才会替换当前对局。</p><div class="mode-grid">'+modes.map(([key,title,desc])=>`<button class="mode-choice" data-start="${key}"><i>${icon(seals[key])}</i><b>${title}</b><small>${desc}</small></button>`).join('')+'</div>');}
  function showResult(){const won=state.winner===0;modal(won?'决斗胜利':'决斗落败','VERDICT / DUEL RESULT',`<div class="verdict ${won?'victory':'defeat'}"><img src="astrolabe.svg" alt=""><small>THE OBSERVATORY CHRONICLES</small><strong>${won?'VICTORY':'DEFEAT'}</strong><p>${state.log.at(-1)}</p></div><div class="scoreline"><div><small>我方 · LP</small><b>${me().lp}</b></div><span>第 ${state.turn} 回合<br>${modeName()}</span><div><small>对方 · LP</small><b>${them().lp}</b></div></div><div class="modal-actions"><button class="primary" data-dialog="new">再来一局 ${icon('arrow')}</button><button class="secondary" data-dialog="close">回看战场</button></div>`);}
  let previewTimer=0,previewSerial=0;
  function stopPreview(){++previewSerial;clearTimeout(previewTimer);previewField=null;const model=$('preview-arrival'),stance=$('preview-stance');if(model)entrances.delete(model);if(stance)stanceAnimations.delete(stance);const layer=$('preview-fx');if(!layer)return;ArenaFX.cancel(layer);if(layer.dataset.sounding==='true')DuelAudio.reset();}
  const revivalCard=id=>id==='reborn'||id==='soulcall';
  function previewRevival(id,layer){const token=previewSerial,model=$('preview-arrival'),trap=id==='soulcall',monsterId=trap?'phoenix':'dragon',clock=ArenaFX.timing('revive',id,motion.matches),opt={...clock,cardId:id,monsterId,side:0,graveSide:trap?0:1,x:.22,y:.8,gx:.78,gy:.55,tx:.5,ty:.78,reduced:motion.matches};model.style.visibility='hidden';$('preview-caption').textContent=Duel.cards[id].name+' · 墓地复苏';layer.dataset.sounding=String(isSound);DuelAudio.play('revive',opt);
    ArenaFX.play(layer,'revive',opt).then(()=>{if(token!==previewSerial||!layer.isConnected||!$('modal').open)return;const arrival=ArenaFX.timing('summon',monsterId,motion.matches),end={...arrival,cardId:monsterId,x:opt.tx,y:opt.ty,tx:opt.tx,ty:opt.ty};model.style.visibility='';$('preview-caption').textContent=entranceNames[monsterId];entranceModel(model,monsterId,arrival);DuelAudio.play('summon',end);ArenaFX.play(layer,'summon',end);});}
  function preview(id){const layer=$('preview-fx'),d=Duel.cards[id];if(!layer||!d)return;stopPreview();if(revivalCard(id)){previewRevival(id,layer);return;}const model=$('preview-arrival'),stance=$('preview-stance'),kind=stance?'pose':model?'summon':d.type==='monster'?'attack':d.type,clock=ArenaFX.timing(kind,id,motion.matches),opt={cardId:id,x:model||stance ? .5 : .25,y:model||stance ? .74 : .63,tx:stance ? .5 : .75,ty:stance ? .41 : .50,...clock};
    if(model)entranceModel(model,id,clock);
    if(stance){opt.pose=stance.dataset.pose==='def'?'atk':'def';const toggle=$('modal-content').querySelector('[data-preview]');toggle.disabled=true;
      shiftStance(stance,opt.pose,clock,()=>{toggle.disabled=false;toggle.textContent=opt.pose==='def'?'转为攻击':'转为守备';$('preview-caption').textContent=stanceName(opt.pose);});}
    if(d.subtype==='field'){const sky=$('preview-sky'),w=$('preview-weather');previewField=id;fit(sky);fit(w);ArenaFX.backdrop(sky,id);ArenaFX.weather(w,id,0,motion.matches);}
    if(d.subtype==='equip'){const host=$('preview-host');delete host.dataset.equipment;drawCanvas(host);previewTimer=setTimeout(()=>{if(!host.isConnected)return;host.dataset.equipment=id;drawCanvas(host);},clock.impact);}
    layer.dataset.sounding=String(isSound);DuelAudio.play(kind,opt);ArenaFX.play(layer,kind,opt);}
  function archive(id='',mode='attack'){const d=Duel.cards[id],monster=d?.type==='monster',solo=monster&&['arrival','stance'].includes(mode);let scene='';if(d){const field=d.subtype==='field',equip=d.subtype==='equip';scene=revivalCard(id)?`<canvas id="preview-arrival" data-art="${id==='reborn'?'dragon':'phoenix'}" data-pose="atk" data-scene="field" style="visibility:hidden" aria-hidden="true"></canvas>`:solo?`<canvas id="preview-${mode}" data-art="${id}" data-pose="atk" data-scene="field" aria-hidden="true"></canvas>`:field?'<canvas id="preview-sky" class="preview-landscape" aria-hidden="true"></canvas><canvas id="preview-weather" class="preview-weather" aria-hidden="true"></canvas>':canvasTag(id,'portrait')+(equip?'<canvas data-art="knight" data-scene="portrait" id="preview-host" aria-hidden="true"></canvas>':canvasTag(id==='heal'?'dragon':id==='golem'?'knight':'golem','portrait'));}
    modal('卡牌图鉴','CARD ARCHIVE / '+pad(ord.length),`<button class="soft recipe-toggle" data-dialog="recipes">卡组构筑</button>${d?`<div class="codex-info"><b>${d.name}</b> · ${typeText(d)}${d.type==='monster'?` · ★${d.level} · ATK ${d.atk} / DEF ${d.def}`:''}<br>${d.desc}</div><div class="archive-preview">${scene}<div class="preview-fx" id="preview-fx"></div></div><div class="preview-tools"><span id="preview-caption">${mode==='stance'?'攻击表示':mode==='arrival'?entranceNames[id]:skillNames[id]}</span><button type="button" class="study-archive" data-study="${id}" data-return="${mode}" aria-haspopup="dialog">${icon('scan')}模型近观</button>${monster?Object.entries({attack:'预演攻击',arrival:'预演登场',stance:'预演攻守'}).filter(([key])=>key!==mode).map(([key,text])=>`<button data-archive="${id}" data-scene="${key}">${text}</button>`).join(''):''}<button data-preview="${id}">${icon('orbit')}${mode==='stance'?'转为守备':'重播演出'}</button></div>`:'<p class="modal-copy" style="margin-bottom:12px">选择卡片预演怪兽登场、攻守变形、专属攻击、场地环境或实体换装。预演不影响决斗。</p>'}<div class="codex">${ord.map(key=>{const k=Duel.cards[key];return `<button class="codex-card ${k.type}" data-archive="${key}" aria-pressed="${key===id}"><span class="codex-art t-${key}">${canvasTag(key,'card')}</span><strong>${k.name}</strong><small>${typeText(k)}</small></button>`;}).join('')}</div>`);if(d)preview(id);}
  function recipes(){const body=Duel.deckLists.map((list,i)=>{const counts=new Map();for(const id of list)counts.set(id,(counts.get(id)||0)+1);return `<h3>${i?'对方':'我方'} · 主卡组 ${list.length} 张</h3><div class="recipe-list">${[...counts].map(([id,n])=>`<span>${Duel.cards[id].name} <b>×${n}</b></span>`).join('')}</div>`;}).join('');modal('卡组构筑','DECK RECIPES',body+`<p>双方额外卡组各 ${Duel.extraDeckList.length} 张：${Duel.extraDeckList.map(id=>Duel.cards[id].name).join('、')}（不计入主卡组）。</p><button class="secondary" data-dialog="archive">返回图鉴</button>`);}
  function rules(){modal('简化决斗规则','FIELD MANUAL',`<p class="modal-copy">原创简化对战，不使用连锁或主要阶段二。</p><ol class="rules-list"><li><b>准备：</b>双方各 4000 LP、42 张主卡和 1 张额外卡，起手 5 张；各有 3 个怪兽区与 3 个后场区。洗牌局从空场开始；练习局从各自牌组额外部署 1 只怪兽。</li><li><b>主要阶段：</b>从第二回合起，回合开始自动抽 1 张牌。每回合通常召唤 1 次，可正面攻击或守备召唤。5–6 星需献祭 1 只，7 星以上需 2 只。融合、仪式怪兽不能通常召唤。</li><li><b>融合召唤：</b>主要阶段发动「星焰合契」，从己方手牌或场上选择霜牙银狼／暮影山猫之一，加上绯焰灵鸟／逐风隼之一。素材送墓，从额外卡组召唤霜焰翼兽。</li><li><b>仪式召唤：</b>主要阶段发动「星坛祈仪」，从手牌或场上献上合计至少 7 星的其他怪兽，从手牌召唤星坛大祭司。不能多献去掉后仍够星数的素材。</li><li><b>特殊召唤：</b>两者均可选攻击或守备表示，不占通常召唤次数。场上满员时须使用场上素材腾出位置，素材携带的装备一并送墓。</li><li><b>墓地复苏：</b>「死者苏生」可从双方墓地选一只怪兽，在己方空怪兽区以攻击或守备表示特殊召唤；离场时送回原持有者墓地。「呼死人的召唤」则须先盖放，在之后的己方主要阶段主动翻开，只能从己方墓地以攻击表示召回怪兽。它留在后场，与该怪兽任一方离场，另一方也送墓。两者均不占通常召唤次数，不能召回仅限融合或仪式召唤的怪兽。</li><li><b>魔法与陷阱：</b>魔法在己方主要阶段发动；攻击响应型陷阱须先盖放，从下一回合起遇到符合条件的攻击才会自动发动并送墓。</li><li><b>场地与装备：</b>全场共用一张场地魔法，双方满足属性条件的怪兽都受益。新场地替换旧场地，旧牌送回持有者墓地。装备指定一只己方怪兽，表侧占用一个后场位，每只限一件；换装或宿主离场时，旧装备送墓。场地与装备加成可以叠加。</li><li><b>战斗阶段：</b>每只攻击表示的怪兽每回合可攻击 1 次；敌方有怪兽时必须选择怪兽，否则可直接攻击。先攻首回合不可战斗，练习局例外。</li><li><b>伤害：</b>攻击对攻击比较 ATK，较弱者破坏，控制者承受差额；相等时双方破坏。攻击对守备比较 ATK 与 DEF，攻击更高仅破坏守备怪兽，攻击更低仅由攻击方承受差额；相等则无事发生。</li><li><b>回合与胜负：</b>召唤回合不能变更表示，之后每个己方主要阶段可切换 1 次。LP 归零或轮到抽牌时无牌可抽即告负。</li></ol>`);}
  $('new-game').onclick=newDialog;$('all-log').onclick=()=>modal('完整决斗记录','DUEL HISTORY',`<p class="modal-copy">我方：牌组 ${me().deck.length} / 手牌 ${me().hand.length} / 墓地 ${me().grave.length}<br>对方：牌组 ${them().deck.length} / 手牌 ${them().hand.length} / 墓地 ${them().grave.length}</p><ol class="all-logs">${state.log.map(l=>`<li>${l}</li>`).join('')}</ol>`);
  document.querySelector('nav').onclick=e=>{const n=e.target.closest('[data-nav]')?.dataset.nav;if(n==='rules')rules();else if(n==='archive')archive();else if(n==='arena')$('stage').scrollIntoView({block:'nearest'});};
  $('modal-content').onclick=e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.start){close();newGame(b.dataset.start);}else if(b.dataset.dialog==='recipes')recipes();else if(b.dataset.dialog==='archive')archive();else if(b.dataset.study)openStudy(b.dataset.study,{pose:$('preview-stance')?.dataset.pose,back:b.dataset.return});else if(b.dataset.archive)archive(b.dataset.archive,b.dataset.scene||'attack');else if(b.dataset.preview)preview(b.dataset.preview);else if(b.dataset.dialog==='new')newDialog();else if(b.dataset.dialog==='close')close();};
  function tick(t){requestAnimationFrame(tick);if(document.hidden||motion.matches||t-lastArt<75)return;lastArt=t;const seconds=t/1000;if($('modal').open){if(previewField)ArenaFX.weather($('preview-weather'),previewField,seconds);return;}if(displayedField)ArenaFX.weather($('weather'),displayedField,seconds);for(const c of $('zones').querySelectorAll('canvas[data-art]'))if(!entrances.has(c)&&!stanceAnimations.has(c))drawCanvas(c,seconds);}
  let resizeFrame=0;
  window.addEventListener('resize',()=>{cancelAnimationFrame(resizeFrame);resizeFrame=requestAnimationFrame(()=>{drawAll($('detail'));drawAll($('hand'));if($('modal').open){drawModalArt();if(previewField){const sky=$('preview-sky'),w=$('preview-weather');fit(sky);fit(w);ArenaFX.backdrop(sky,previewField);ArenaFX.weather(w,previewField,performance.now()/1000,motion.matches);}}});});
  ArenaCamera.bind($('stage'),updateCamera);newGame();updateCamera();frontispiece();requestAnimationFrame(tick);
})();
