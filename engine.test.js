'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const Duel = require('./engine.js');

function seeded(seed) {
  return () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
}
const start = (practice = true, seed = 25) => Duel.create({ practice, rng: seeded(seed) });
const handCard = (s, id) => s.players[s.active].hand.find(c => c.id === id);
const showcase = () => Duel.create({ practice: true, showcase: true, rng: seeded(25) });
function give(s, side, id) {
  const p = s.players[side];
  if (!p.hand.some(c => c.id === id)) {
    const i = p.deck.findIndex(c => c.id === id);
    assert.notEqual(i, -1, '牌堆中需要有 ' + id);
    p.hand.push(p.deck.splice(i, 1)[0]);
  }
}
function cast(s, id, target) {
  return run(s, { type: 'spell', uid: handCard(s, id).uid, ...(target === undefined ? {} : { target }) });
}
const creature = (id, pose = 'atk', uid = id) => ({ uid, id, pose, summonedTurn: 0, poseTurn: 0, attackTurn: 0 });
function run(s, action) {
  const r = Duel.act(s, action);
  assert.equal(r.ok, true, JSON.stringify(action));
  return r.events;
}
function invalid(s, action) {
  const before = structuredClone(s);
  assert.deepEqual(Duel.act(s, action), { ok: false, events: [] });
  assert.deepEqual(s, before, '非法操作不得有任何副作用');
}
function checkStock(s) {
  const uids = new Set(), ownerCounts = [0, 0];
  for (const [side, p] of s.players.entries()) {
    const all = [...p.hand, ...p.deck, ...p.extra, ...p.grave, ...p.monsters, ...p.back].filter(Boolean);
    if (s.field && s.field.side === side) all.push(s.field);
    for (const c of all) {
      const match = c.uid.match(/^p([01])-(x?)(\d+)$/);
      assert.ok(match, '实例须对应原主卡组');
      const owner = Number(match[1]), list = match[2] ? Duel.extraDeckList : Duel.deckLists[owner];
      assert.equal(list[Number(match[3])], c.id, '实例与原主配方必须对应');
      assert.equal(p.monsters.includes(c) ? (c.ownerSide ?? side) : side, owner, '只有场上怪兽可以由非原主控制');
      ownerCounts[owner]++;
    }
    assert.ok(p.extra.every(c => Duel.extraDeckList.includes(c.id)));
    assert.ok([...p.deck, ...p.hand].every(c => !Duel.extraDeckList.includes(c.id)));
    const attached = new Set();
    for (const c of p.back.filter(Boolean)) {
      if (!c.faceUp) { assert.equal(c.targetUid, undefined); continue; }
      assert.ok(p.monsters.some(m => m && m.uid === c.targetUid));
      const kind = Duel.cards[c.id].subtype;
      assert.ok(kind === 'equip' || c.id === 'soulcall');
      const key = kind + ':' + c.targetUid;
      assert.ok(!attached.has(key)); attached.add(key);
    }
    assert.equal(p.monsters.length, 3);
    assert.equal(p.back.length, 3);
    assert.ok(p.lp >= 0 && p.lp <= 4000);
    for (const c of all) {
      assert.ok(Duel.cards[c.id]);
      assert.ok(!uids.has(c.uid));
      uids.add(c.uid);
    }
  }
  assert.deepEqual(ownerCounts, Duel.deckLists.map(list => list.length + Duel.extraDeckList.length));
}

test('普通浏览器脚本与 CommonJS 均暴露相同的接口与中文卡片信息', () => {
  const ctx = vm.createContext({});
  vm.runInContext(fs.readFileSync(require.resolve('./engine.js'), 'utf8'), ctx);
  assert.deepEqual(Object.keys(ctx.Duel).sort(), Object.keys(Duel).sort());
  assert.equal(ctx.Duel.create().practice, true);
  for (const [id, c] of Object.entries(Duel.cards)) {
    assert.equal(c.id, id);
    for (const k of ['name', 'element', 'desc', 'flavor']) assert.ok(c[k]);
    if (c.type === 'monster') for (const k of ['level', 'atk', 'def']) assert.ok(c[k] > 0);
  }
});

test('练习局五张指定手牌和中场预部署均来自四十二张卡组', () => {
  const s = start();
  assert.deepEqual(s.players[0].hand.map(c => c.id), ['knight', 'serpent', 'nova', 'mirror', 'heal']);
  assert.equal(s.players[0].monsters[1].id, 'dragon');
  assert.equal(s.players[1].monsters[1].id, 'golem');
  for (const p of s.players) {
    assert.equal(p.lp, 4000);
    assert.equal(p.hand.length, 5);
    assert.equal(p.deck.length, 36);
  }
  checkStock(s);
  run(s, { type: 'battle' });
  assert.ok(Duel.actions(s).some(a => a.type === 'attack' && a.slot === 1 && a.target === 1));
});

test('标准开局洗牌可注入种子：双方五张起手、三十七张牌堆、先攻不战斗', () => {
  const s = start(false, 111);
  assert.deepEqual(s, start(false, 111));
  assert.notDeepEqual(s.players[0].hand, start(false, 222).players[0].hand);
  checkStock(s);
  for (const p of s.players) {
    assert.equal(p.hand.length, 5);
    assert.equal(p.deck.length, 37);
    assert.ok(p.monsters.every(c => c === null));
  }
  invalid(s, { type: 'battle' });
  invalid(s, { type: 'attack', slot: 0, target: -1 });
  const events = run(s, { type: 'end' });
  assert.deepEqual(events.map(e => e.kind), ['end', 'draw']);
  assert.equal(s.players[1].hand.length, 6);
  assert.equal(s.players[1].deck.length, 36);
  assert.equal(s.active, 1);
  assert.equal(s.turn, 2);
  run(s, { type: 'battle' });
});

test('魔法演练使用固定五张起手但不影响练习或洗牌模式', () => {
  const s = showcase();
  assert.equal(s.showcase, true);
  assert.equal(s.field, null);
  assert.deepEqual(s.players[0].hand.map(c => c.id), ['solar', 'sunblade', 'knight', 'glacier', 'frostguard']);
  assert.deepEqual(s.players.map(p => p.monsters[1].id), ['dragon', 'golem']);
  assert.deepEqual(s.players.map(p => [p.hand.length, p.deck.length]), [[5, 36], [5, 36]]);
  assert.equal(start().showcase, false);
  assert.deepEqual(Duel.create({ practice: false, showcase: true, rng: seeded(25) }), start(false));
  for (const [id, subtype] of [['solar', 'field'], ['glacier', 'field'], ['sunblade', 'equip'], ['frostguard', 'equip']]) {
    assert.equal(Duel.cards[id].type, 'spell');
    assert.equal(Duel.cards[id].subtype, subtype);
  }
  checkStock(s);
});

test('跨玩家替换唯一公共场地，旧卡归原主；未占后场且已下场怪兽立即受益', () => {
  const s = showcase(), solar = handCard(s, 'solar');
  invalid(s, { type: 'spell', uid: solar.uid, target: 1 });
  assert.deepEqual(cast(s, 'solar'), [{ kind: 'spell', side: 0, ...solar }]);
  assert.deepEqual(s.field, { ...solar, side: 0 });
  assert.deepEqual(Duel.stats(s, 0, 1), { atk: 3400, def: 2500 });
  assert.deepEqual(Duel.stats(s, 1, 1), { atk: 1500, def: 2100 });
  run(s, { type: 'summon', uid: handCard(s, 'knight').uid, pose: 'atk' });
  assert.deepEqual(Duel.stats(s, 0, 0), { atk: 2200, def: 1500 });
  run(s, { type: 'end' });
  give(s, 1, 'glacier');
  const glacier = handCard(s, 'glacier');
  cast(s, 'glacier');
  assert.deepEqual(s.field, { ...glacier, side: 1 });
  assert.deepEqual(s.players[0].grave, [solar]);
  assert.deepEqual(s.players[1].grave, []);
  assert.deepEqual(Duel.stats(s, 0, 1), { atk: 3000, def: 2500 });
  assert.deepEqual(Duel.stats(s, 1, 1), { atk: 1500, def: 2600 });
  assert.ok(s.players.every(p => p.back.every(c => c === null)));
  checkStock(s);
});

test('同一场地按属性对双方计算攻防，对姿态和施放者均无偏向', () => {
  for (const [field, affected, mod] of [['solar', ['光', '火'], [400, 0]], ['glacier', ['水', '冰', '地'], [0, 500]]]) {
    const s = showcase();
    cast(s, field);
    for (const side of [0, 1]) for (const c of Object.values(Duel.cards).filter(c => c.type === 'monster')) {
      s.players[side].monsters[0] = creature(c.id, side ? 'atk' : 'def');
      const [atk, def] = affected.includes(c.element) ? mod : [0, 0];
      assert.deepEqual(Duel.stats(s, side, 0), { atk: c.atk + atk, def: c.def + def + (c.id === 'bastion' && !side ? 400 : 0) });
    }
  }
});

test('装备只能选择己方实例；场地与装备叠加到直接伤害与攻击事件', () => {
  const s = showcase(), blade = handCard(s, 'sunblade');
  assert.equal(Duel.equipment(s, 0, 0), null);
  assert.equal(Duel.equipment(s, 0, 1), null);
  const host = s.players[0].monsters[1];
  s.players[0].monsters[2] = host;
  s.players[0].monsters[1] = null;
  invalid(s, { type: 'spell', uid: blade.uid });
  invalid(s, { type: 'spell', uid: blade.uid, target: 1 }); // 仅对方该位置有怪兽
  cast(s, 'solar');
  assert.deepEqual(cast(s, 'sunblade', 2), [{ kind: 'spell', side: 0, ...blade, target: 2, targetSide: 0 }]);
  const gear = Duel.equipment(s, 0, 2);
  assert.equal(gear, s.players[0].back[0]);
  assert.deepEqual(gear, { ...blade, faceUp: true, targetUid: host.uid });
  assert.deepEqual(Duel.stats(s, 0, 2), { atk: 4000, def: 2500 });
  assert.equal(Duel.cards.dragon.atk, 3000);
  give(s, 0, 'nova');
  cast(s, 'nova', 1);
  run(s, { type: 'battle' });
  const events = run(s, { type: 'attack', slot: 2, target: -1 });
  assert.equal(events[0].equipmentId, 'sunblade');
  assert.equal(events[1].amount, 4000);
  assert.equal(s.winner, 0);
  checkStock(s);
});

test('后场满时只有已装备的目标可换装，旧装备槽优先复用，场地仍可发动', () => {
  const s = showcase(), p = s.players[0];
  run(s, { type: 'summon', uid: handCard(s, 'knight').uid, pose: 'atk' });
  give(s, 0, 'mirror');
  run(s, { type: 'set', uid: handCard(s, 'mirror').uid });
  const blade = handCard(s, 'sunblade');
  cast(s, 'sunblade', 1);
  give(s, 0, 'mirror');
  run(s, { type: 'set', uid: handCard(s, 'mirror').uid });
  const guard = handCard(s, 'frostguard');
  assert.deepEqual(Duel.actions(s).filter(a => a.uid === guard.uid), [{ type: 'spell', uid: guard.uid, target: 1 }]);
  invalid(s, { type: 'spell', uid: guard.uid, target: 0 });
  cast(s, 'solar');
  cast(s, 'frostguard', 1);
  assert.deepEqual(p.back.map(c => [c.id, c.faceUp]), [['mirror', false], ['frostguard', true], ['mirror', false]]);
  assert.deepEqual(p.grave, [blade]);
  assert.deepEqual(Duel.stats(s, 0, 1), { atk: 3600, def: 3100 });
  checkStock(s);
  // 即使旧装备前面有空位，仍应留在原来的后场槽位。
  const t = showcase();
  give(t, 0, 'mirror'); run(t, { type: 'set', uid: handCard(t, 'mirror').uid });
  cast(t, 'sunblade', 1);
  t.players[0].grave.push(t.players[0].back[0]); t.players[0].back[0] = null;
  cast(t, 'frostguard', 1);
  assert.equal(t.players[0].back[0], null);
  assert.equal(t.players[0].back[1].id, 'frostguard');
  checkStock(t);
});

test('装备随祭品、星陨术和陷阱破坏送墓，不转移到相同槽位的新怪兽', () => {
  for (const reason of ['tribute', 'spell', 'trap']) {
    const s = showcase(), p = s.players[0];
    const blade = handCard(s, 'sunblade'), host = p.monsters[1];
    cast(s, 'sunblade', 1);
    if (reason === 'tribute') {
      run(s, { type: 'summon', uid: handCard(s, 'knight').uid, pose: 'atk' });
      run(s, { type: 'end' }); run(s, { type: 'end' });
      give(s, 0, 'serpent');
      run(s, { type: 'summon', uid: handCard(s, 'serpent').uid, pose: 'atk', tributes: [1] });
      assert.equal(p.monsters[1].id, 'serpent');
      assert.deepEqual(Duel.stats(s, 0, 1), { atk: 2200, def: 1700 });
    } else if (reason === 'spell') {
      run(s, { type: 'end' }); give(s, 1, 'nova');
      cast(s, 'nova', 1);
    } else {
      run(s, { type: 'end' }); give(s, 1, 'mirror');
      run(s, { type: 'set', uid: handCard(s, 'mirror').uid });
      run(s, { type: 'end' }); run(s, { type: 'battle' });
      assert.deepEqual(run(s, { type: 'attack', slot: 1, target: 1 }).map(e => e.kind), ['attack', 'trap', 'destroy']);
    }
    assert.ok(p.grave.some(c => c.uid === host.uid));
    assert.deepEqual(p.grave.find(c => c.uid === blade.uid), blade);
    assert.ok(p.back.every(c => c === null));
    assert.equal(Duel.equipment(s, 0, 1), null);
    checkStock(s);
  }
});

test('动态攻守参与战斗：冰域守备加成反伤，攻攻差值伤害与落败方装备脱落', () => {
  const s = showcase();
  cast(s, 'glacier');
  run(s, { type: 'end' });
  give(s, 1, 'frostguard');
  const guard = handCard(s, 'frostguard');
  assert.equal(cast(s, 'frostguard', 1)[0].targetSide, 1);
  run(s, { type: 'end' }); run(s, { type: 'battle' });
  assert.deepEqual(Duel.stats(s, 1, 1), { atk: 1700, def: 3200 });
  const [attack, damage] = run(s, { type: 'attack', slot: 1, target: 1 });
  assert.equal('equipmentId' in attack, false);
  assert.equal(damage.amount, 200);
  assert.equal(s.players[0].lp, 3800);
  assert.equal(Duel.equipment(s, 1, 1).uid, guard.uid);
  run(s, { type: 'end' }); run(s, { type: 'pose', slot: 1 }); run(s, { type: 'end' });
  cast(s, 'solar'); cast(s, 'sunblade', 1); run(s, { type: 'battle' });
  const events = run(s, { type: 'attack', slot: 1, target: 1 });
  assert.equal(events[0].equipmentId, 'sunblade');
  assert.deepEqual(events.map(e => e.kind), ['attack', 'destroy', 'damage']);
  assert.equal(events[2].amount, 2300);
  assert.deepEqual(s.players[1].grave.find(c => c.uid === guard.uid), guard);
  assert.equal(Duel.equipment(s, 1, 1), null);
  checkStock(s);
});

test('电脑部署有利场地和装备，优先突破威胁，不浪费手牌替换或强攻有效守备', () => {
  const s = showcase(), p = s.players[0];
  run(s, { type: 'summon', uid: handCard(s, 'knight').uid, pose: 'atk' });
  const steps = [];
  while (s.phase === 'main' && steps.length < 8) {
    const a = Duel.ai(s);
    const source = p.hand.find(c => c.uid === a.uid);
    steps.push(source ? source.id : a.type); run(s, a);
  }
  assert.ok(steps.includes('solar') && steps.includes('sunblade'));
  assert.ok(!steps.includes('glacier'));
  assert.equal(s.field.id, 'solar');
  assert.equal(p.grave.length, 0, '无益覆盖或换装不应发生');
  assert.equal(s.phase, 'battle');
  const t = showcase();
  t.players[0].monsters = [creature('dragon'), creature('knight'), null];
  t.players[0].hand = [{ id: 'sunblade', uid: 'b' }];
  assert.deepEqual(Duel.ai(t), { type: 'spell', uid: 'b', target: 1 }); // 为无法突破石像的骑士装备
  run(t, Duel.ai(t));
  run(t, { type: 'end' }); give(t, 1, 'frostguard'); cast(t, 'frostguard', 1);
  run(t, { type: 'end' }); run(t, { type: 'battle' });
  assert.deepEqual(Duel.ai(t), { type: 'attack', slot: 0, target: 1 });
  t.players[0].monsters[0].attackTurn = t.turn;
  assert.deepEqual(Duel.ai(t), { type: 'end' }); // 骑士虽持剑，2400 仍打不过装备后的 2700 守备
});

test('低星可用首个空位召唤，一回合仅一次，不得在召唤当回合换姿态', () => {
  const s = start();
  run(s, { type: 'summon', uid: handCard(s, 'knight').uid, pose: 'atk' });
  assert.equal(s.players[0].monsters[0].id, 'knight');
  assert.ok(!Duel.actions(s).some(a => a.type === 'summon'));
  invalid(s, { type: 'pose', slot: 0 });
  run(s, { type: 'pose', slot: 1 });
  invalid(s, { type: 'pose', slot: 1 });
  run(s, { type: 'battle' });
  invalid(s, { type: 'pose', slot: 0 });
  assert.deepEqual(Duel.actions(s).filter(a => a.type === 'attack'), [{ type: 'attack', slot: 0, target: 1 }]);
  run(s, { type: 'end' }); run(s, { type: 'end' });
  assert.equal(s.summoned, false);
  run(s, { type: 'pose', slot: 0 });
  checkStock(s);
});

test('五星至六星需一祭品、七星以上需两祭品，满场可祭品召唤，顺序无关', () => {
  const s = start();
  const serpent = handCard(s, 'serpent').uid;
  invalid(s, { type: 'summon', uid: serpent, pose: 'atk' });
  run(s, { type: 'summon', uid: serpent, pose: 'def', tributes: [1] });
  assert.equal(s.players[0].monsters[0].id, 'serpent');
  assert.equal(s.players[0].grave[0].id, 'dragon');
  checkStock(s);
  const t = start(), p = t.players[0];
  p.monsters = [creature('wolf'), creature('knight'), creature('golem')];
  p.hand = [{ uid: 'd', id: 'dragon' }, { uid: 'w', id: 'wolf' }, { uid: 'bird', id: 'phoenix' }];
  const dragon = { type: 'summon', uid: 'd', pose: 'atk' };
  assert.equal(Duel.actions(t).filter(a => a.uid === 'd').length, 6);
  assert.equal(Duel.actions(t).filter(a => a.uid === 'bird').length, 6);
  assert.equal(Duel.actions(t).filter(a => a.uid === 'w').length, 0);
  for (const tributes of [[], [1], [1, 1], [2, 3], [0, 1, 2]]) invalid(t, { ...dragon, tributes });
  const events = run(t, { ...dragon, tributes: [2, 1] });
  assert.deepEqual(events.map(e => e.kind), ['tribute', 'tribute', 'summon']);
  assert.deepEqual(p.monsters.map(c => c && c.id), ['wolf', 'dragon', null]);
});

test('星泉只恢复缺失 LP，星陨术需要合法敌方槽位；结算送墓', () => {
  const s = start(), me = s.players[0];
  const heal = { type: 'spell', uid: handCard(s, 'heal').uid };
  invalid(s, heal);
  me.lp = 3550;
  assert.deepEqual(run(s, heal).map(e => [e.kind, e.amount]), [['spell', undefined], ['heal', 450]]);
  assert.equal(me.lp, 4000);
  const nova = { type: 'spell', uid: handCard(s, 'nova').uid };
  invalid(s, nova);
  invalid(s, { ...nova, target: 0 });
  assert.equal(run(s, { ...nova, target: 1 })[1].kind, 'destroy');
  assert.equal(s.players[1].monsters[1], null);
  assert.deepEqual(me.grave.map(c => c.id), ['heal', 'nova']);
  checkStock(s);
});

test('盖放须置于首个空位且不能直接发动；跨回合自动翻开一张并拦截直接攻击', () => {
  const s = start();
  const me = s.players[0], foe = s.players[1];
  const uid = handCard(s, 'mirror').uid;
  invalid(s, { type: 'spell', uid });
  run(s, { type: 'set', uid });
  assert.equal(me.back[0].setTurn, 1);
  me.grave.push(me.monsters[1]); me.monsters[1] = null;
  run(s, { type: 'end' });
  run(s, { type: 'pose', slot: 1 });
  run(s, { type: 'battle' });
  const events = run(s, { type: 'attack', slot: 1, target: -1 });
  assert.deepEqual(events.map(e => e.kind), ['attack', 'trap', 'destroy']);
  assert.equal(events[1].side, 0);
  assert.equal(events[2].side, 1);
  assert.equal(me.lp, 4000);
  assert.equal(foe.monsters[1], null);
  assert.equal(me.back[0], null);
  checkStock(s);
});

test('同回合盖放尚未生效；多张陷阱只发动第一张已就绪的', () => {
  const s = start();
  s.players[1].back[0] = { id: 'mirror', uid: 'm0', setTurn: 1 };
  s.players[1].back[1] = { id: 'mirror', uid: 'm1', setTurn: 0 };
  s.players[1].back[2] = { id: 'mirror', uid: 'm2', setTurn: 0 };
  run(s, { type: 'battle' });
  const events = run(s, { type: 'attack', slot: 1, target: 1 });
  assert.equal(events[1].slot, 1);
  assert.deepEqual(s.players[1].back.map(c => c && c.uid), ['m0', null, 'm2']);
  assert.ok(s.players[1].monsters[1]);
});

for (const [title, attacker, defender, pose, removed, lp] of [
  ['攻高打攻低：破坏防方，差值伤害', 'dragon', 'wolf', 'atk', [false, true], [4000, 2600]],
  ['攻低打攻高：破坏攻方，差值反伤', 'wolf', 'dragon', 'atk', [true, false], [2600, 4000]],
  ['攻攻相等：双方破坏，无伤害', 'knight', 'knight', 'atk', [true, true], [4000, 4000]],
  ['攻高打守低：只破坏怪兽', 'dragon', 'golem', 'def', [false, true], [4000, 4000]],
  ['攻低打守高：只反伤，不破坏攻方', 'knight', 'golem', 'def', [false, false], [3700, 4000]],
  ['攻守相等：双方均保留，无伤害', 'wolf', 'phoenix', 'def', [false, false], [4000, 4000]]
]) {
  test(title, () => {
    const s = start();
    s.players[0].monsters[1] = creature(attacker);
    s.players[1].monsters[1] = creature(defender, pose);
    run(s, { type: 'battle' });
    invalid(s, { type: 'attack', slot: 1, target: -1 });
    run(s, { type: 'attack', slot: 1, target: 1 });
    for (const side of [0, 1]) {
      assert.equal(s.players[side].monsters[1] === null, removed[side]);
      assert.equal(s.players[side].lp, lp[side]);
    }
    assert.ok(!Duel.actions(s).some(a => a.type === 'attack'));
  });
}

test('直接攻击可降低 LP 至零；已结束对局禁用全部操作', () => {
  const s = start();
  s.players[1].monsters[1] = null;
  s.players[1].lp = 500;
  run(s, { type: 'battle' });
  const events = run(s, { type: 'attack', slot: 1, target: -1 });
  assert.equal(events.at(-1).reason, 'lp');
  assert.equal(s.players[1].lp, 0);
  assert.equal(s.winner, 0);
  assert.deepEqual(Duel.actions(s), []);
  assert.equal(Duel.ai(s), null);
  invalid(s, { type: 'end' });
});

test('抽走最后一张时不会输，仅在必须抽牌却无牌时判负', () => {
  const s = start();
  s.players[1].deck.length = 1;
  run(s, { type: 'end' });
  assert.equal(s.winner, null);
  run(s, { type: 'end' });
  const events = run(s, { type: 'end' });
  assert.equal(events.at(-1).reason, 'deck');
  assert.equal(s.winner, 0);
  invalid(s, { type: 'battle' });
});

test('非法、过期、跨玩家及错误阶段动作均原子拒绝', () => {
  const s = start();
  for (const a of [null, [], {}, { type: 'reset' }, { type: 'set', uid: s.players[1].hand[0].uid }, { type: 'set', uid: handCard(s, 'knight').uid }, { type: 'pose', slot: -1 }]) invalid(s, a);
  const stale = { type: 'set', uid: handCard(s, 'mirror').uid };
  run(s, stale);
  invalid(s, stale);
  run(s, { type: 'battle' });
  invalid(s, { type: 'battle' });
  invalid(s, { type: 'summon', uid: handCard(s, 'knight').uid, pose: 'atk' });
});

// 用真实实例摆放测试场面；牌库、手牌与墓地的 UID 在战斗测试中仍可逐步核对。
function withdraw(s, side, id) {
  give(s, side, id);
  const hand = s.players[side].hand;
  return hand.splice(hand.findIndex(c => c.id === id), 1)[0];
}
function place(s, side, id, pose = 'atk', slot = 0) {
  const card = withdraw(s, side, id);
  assert.equal(s.players[side].monsters[slot], null);
  s.players[side].monsters[slot] = creature(id, pose, card.uid);
  return card;
}
function combatReady() {
  const s = start(false);
  run(s, { type: 'end' }); run(s, { type: 'end' });
  return s;
}
const expansion = () => Duel.create({ practice: true, expansion: true, rng: seeded(25) });
const kinds = events => events.map(e => e.kind);

test('双方冻结的独立配方：主卡各 42 张、保留所有旧卡，融合怪另计，低星占怪兽多数', () => {
  const oldIds = 'dragon knight golem serpent phoenix wolf nova heal mirror solar glacier sunblade frostguard oracle bastion manta raptor lynx wyrm insight recall eclipse flare rimewire bulwark cinders'.split(' ');
  assert.equal(Object.keys(Duel.cards).length, 32);
  assert.deepEqual(Duel.extraDeckList, ['chimera']); assert.ok(Object.isFrozen(Duel.extraDeckList));
  assert.equal(Duel.deckLists.length, 2);
  assert.ok(Object.isFrozen(Duel.deckLists));
  for (const list of Duel.deckLists) {
    assert.ok(Object.isFrozen(list)); assert.equal(list.length, 42);
    assert.deepEqual(new Set(list), new Set([...oldIds, 'fusion', 'rite', 'hierophant', 'reborn', 'soulcall']));
    for (const id of list) assert.ok(list.filter(x => x === id).length <= 3);
    const monsters = list.map(id => Duel.cards[id]).filter(c => c.type === 'monster');
    assert.ok(monsters.filter(c => c.level < 5).length > monsters.length / 2);
  }
  assert.notDeepEqual([...Duel.deckLists[0]].sort(), [...Duel.deckLists[1]].sort());
  for (const [id, family, element] of [['oracle', 'knight', '光'], ['bastion', 'golem', '地'], ['manta', 'serpent', '水'], ['raptor', 'phoenix', '风'], ['lynx', 'wolf', '暗'], ['wyrm', 'dragon', '雷']]) {
    const c = Duel.cards[id]; assert.deepEqual([c.type, c.subtype, c.family, c.element], ['monster', 'effect', family, element]);
  }
  const s = expansion(); assert.equal(s.expansion, true);
  assert.deepEqual(s.players[0].hand.map(c => c.id), ['oracle', 'insight', 'recall', 'eclipse', 'rimewire']);
  assert.deepEqual(s.players.map(p => p.monsters[1].id), ['dragon', 'golem']);
  assert.deepEqual(Duel.create({ expansion: true, showcase: true, rng: seeded(25) }), showcase());
  assert.deepEqual(Duel.create({ expansion: true, practice: false, rng: seeded(25) }), start(false));
  checkStock(s);
});

test('星图推演至少需要两张牌；只公开抽牌张数，按牌顶顺序入手，保留原 UID', () => {
  for (const n of [0, 1, 2]) {
    const s = expansion(), p = s.players[0], card = handCard(s, 'insight');
    p.grave.push(...p.deck.splice(0, p.deck.length - n));
    const top = [...p.deck].reverse();
    const a = { type: 'spell', uid: card.uid };
    invalid(s, { ...a, target: 0 });
    if (n < 2) invalid(s, a);
    else {
      assert.deepEqual(run(s, a), [{ kind: 'spell', side: 0, ...card }, { kind: 'draw', side: 0, count: 2 }]);
      assert.deepEqual(p.hand.slice(-2), top);
      assert.equal(p.deck.length, 0); assert.equal(s.winner, null);
      assert.equal(p.grave.at(-1), card);
    }
    checkStock(s);
  }
});

test('术士必抽一张：无牌时召唤仍成立但牌库判负；月潮鳐在攻守任一姿态回复并封顶', () => {
  for (const empty of [false, true]) {
    const s = expansion(), p = s.players[0], oracle = handCard(s, 'oracle'), top = p.deck.at(-1);
    if (empty) p.grave.push(...p.deck.splice(0));
    const es = run(s, { type: 'summon', uid: oracle.uid, pose: 'def' });
    assert.equal(p.monsters[0].uid, oracle.uid);
    assert.deepEqual(es[1], empty ? { kind: 'win', side: 1, reason: 'deck' } : { kind: 'draw', side: 0, count: 1 });
    if (!empty) assert.equal(p.hand.at(-1), top);
    assert.equal(s.winner, empty ? 1 : null); checkStock(s);
  }
  for (const [lp, pose, amount] of [[2500, 'atk', 500], [3950, 'def', 50], [4000, 'def', 0]]) {
    const s = expansion(), p = s.players[0]; p.lp = lp; give(s, 0, 'manta');
    const es = run(s, { type: 'summon', uid: handCard(s, 'manta').uid, pose });
    assert.deepEqual(es[1], { kind: 'heal', side: 0, amount, lp: lp + amount });
    checkStock(s);
  }
});

test('回响只返回己方墓地最新怪兽，忽略魔陷，重新召唤仍为原实例', () => {
  const s = expansion(), p = s.players[0], spell = handCard(s, 'recall');
  const a = { type: 'spell', uid: spell.uid };
  const foe = withdraw(s, 1, 'oracle'); s.players[1].grave.push(foe);
  const oldSpell = withdraw(s, 0, 'heal'); p.grave.push(oldSpell);
  invalid(s, a);
  const first = withdraw(s, 0, 'knight'), last = withdraw(s, 0, 'golem'), trap = withdraw(s, 0, 'mirror');
  p.grave.push(first, last, trap);
  invalid(s, { ...a, target: 0 });
  assert.deepEqual(kinds(run(s, a)), ['spell']);
  assert.deepEqual(p.grave, [oldSpell, first, trap, spell]);
  assert.equal(p.hand.at(-1), last); assert.deepEqual(s.players[1].grave, [foe]);
  run(s, { type: 'summon', uid: last.uid, pose: 'def' });
  assert.equal(p.monsters[0].uid, last.uid); checkStock(s);
});

test('月蚀只指定敌方攻击表示，并发送标准 pose 事件；不消耗目标的手动变更权', () => {
  const s = expansion(), p = s.players[0], foe = s.players[1], spell = handCard(s, 'eclipse');
  const a = { type: 'spell', uid: spell.uid };
  invalid(s, a); invalid(s, { ...a, target: 1 });
  const host = place(s, 1, 'bastion');
  const es = run(s, { ...a, target: 0 });
  assert.deepEqual(es, [{ kind: 'spell', side: 0, ...spell, target: 0, targetSide: 1 }, { kind: 'pose', side: 1, ...host, slot: 0, pose: 'def' }]);
  assert.equal(foe.monsters[0].poseTurn, 0);
  assert.equal(p.grave.at(-1), spell);
  assert.equal(Duel.stats(s, 1, 0).def, Duel.cards.bastion.def + 400);
  run(s, { type: 'end' }); run(s, { type: 'pose', slot: 0 });
  assert.equal(Duel.stats(s, 1, 0).def, Duel.cards.bastion.def);
  invalid(s, { type: 'pose', slot: 0 }); checkStock(s);
});

test('焰脉迸发不要求怪兽，给予敌方效果伤害，可直接终结决斗', () => {
  const s = start(false), me = s.players[0], foe = s.players[1]; give(s, 0, 'flare');
  const card = handCard(s, 'flare'); foe.lp = 420;
  invalid(s, { type: 'spell', uid: card.uid, target: 1 });
  const es = cast(s, 'flare');
  assert.deepEqual(es, [{ kind: 'spell', side: 0, ...card }, { kind: 'damage', side: 1, amount: 500, lp: 0, reason: 'effect', source: 'flare' }, { kind: 'win', side: 0, reason: 'lp' }]);
  assert.equal(me.grave.at(-1), card); checkStock(s);
});

test('隼仅直接攻击追加 300 并合并一次伤害；山猫仅在胜过守备时贯穿', () => {
  for (const [attacker, defender, pose, amounts] of [
    ['raptor', null, null, [2000]], ['raptor', 'manta', 'atk', [400]], ['raptor', 'manta', 'def', []],
    ['lynx', 'wolf', 'def', [700]], ['lynx', 'wyrm', 'def', []], ['lynx', 'bastion', 'def', [500]], ['lynx', 'wolf', 'atk', [200]]
  ]) {
    const s = combatReady(); place(s, 0, attacker);
    if (defender) place(s, 1, defender, pose);
    run(s, { type: 'battle' });
    const es = run(s, { type: 'attack', slot: 0, target: defender ? 0 : -1 });
    assert.deepEqual(es.filter(e => e.kind === 'damage').map(e => e.amount), amounts);
    const hitSide = defender === 'bastion' ? 0 : 1;
    assert.equal(s.players[hitSide].lp, 4000 - (amounts[0] || 0)); checkStock(s);
  }
});

test('雷脊飞龙只在战斗破坏且存活时触发（含反击），收尾只发送一个胜利事件', () => {
  for (const [attacker, defender, pose, burns] of [
    ['wyrm', 'knight', 'atk', true], ['wyrm', 'bastion', 'def', true], ['knight', 'wyrm', 'atk', true],
    ['wyrm', 'phoenix', 'atk', false], ['wyrm', 'dragon', 'atk', false], ['knight', 'wyrm', 'def', false], ['wyrm', null, null, false]
  ]) {
    const s = combatReady(); place(s, 0, attacker);
    if (defender) place(s, 1, defender, pose);
    const victim = attacker === 'wyrm' ? 1 : 0;
    if (burns) s.players[victim].lp = 200;
    run(s, { type: 'battle' });
    const es = run(s, { type: 'attack', slot: 0, target: defender ? 0 : -1 });
    assert.equal(es.filter(e => e.kind === 'damage' && e.reason === 'effect').length, burns ? 1 : 0);
    if (burns) {
      assert.deepEqual(es.at(-2), { kind: 'damage', side: victim, amount: 400, lp: 0, reason: 'effect', source: 'wyrm' });
      assert.deepEqual(es.at(-1), { kind: 'win', side: 1 - victim, reason: 'lp' });
      assert.equal(es.filter(e => e.kind === 'win').length, 1);
      assert.deepEqual(Duel.actions(s), []);
    }
    checkStock(s);
  }
});

test('三种新陷阱盖放时保密、不能从手牌发动；直接攻击被无效，怪兽和 LP 效果准确', () => {
  for (const id of ['rimewire', 'bulwark', 'cinders']) {
    const s = start(false), me = s.players[0], foe = s.players[1]; me.lp = 3770;
    give(s, 0, id); const trap = handCard(s, id);
    invalid(s, { type: 'spell', uid: trap.uid });
    assert.deepEqual(run(s, { type: 'set', uid: trap.uid }), [{ kind: 'set', side: 0, slot: 0 }]);
    assert.ok(!s.log.at(-1).includes(Duel.cards[id].name));
    run(s, { type: 'end' }); const attacker = place(s, 1, 'raptor');
    if (id === 'cinders') foe.lp = 530;
    run(s, { type: 'battle' }); const es = run(s, { type: 'attack', slot: 0, target: -1 });
    assert.deepEqual(es[1], { kind: 'trap', side: 0, ...trap, slot: 0, target: 0, targetSide: 1 });
    assert.equal(me.back[0], null); assert.deepEqual(me.grave.at(-1), trap);
    assert.equal(me.lp, id === 'bulwark' ? 4000 : 3770);
    assert.equal(foe.monsters[0].uid, attacker.uid);
    if (id === 'rimewire') assert.deepEqual(es[2], { kind: 'pose', side: 1, ...attacker, slot: 0, pose: 'def' });
    if (id === 'bulwark') assert.deepEqual(es[2], { kind: 'heal', side: 0, amount: 230, lp: 4000 });
    if (id === 'cinders') {
      assert.deepEqual(es[2], { kind: 'damage', side: 1, amount: 600, lp: 0, reason: 'effect', source: id });
      assert.deepEqual(es[3], { kind: 'win', side: 0, reason: 'lp' });
    }
    assert.ok(!Duel.actions(s).some(a => a.type === 'attack')); checkStock(s);
  }
});

test('打怪跳过仅直接攻击触发的归潮之壁、同回合盖卡；每次仅首张满足条件者翻开', () => {
  const s = start(false), me = s.players[0];
  const ids = ['bulwark', 'rimewire', 'cinders'];
  for (const id of ids) { give(s, 0, id); run(s, { type: 'set', uid: handCard(s, id).uid }); }
  run(s, { type: 'end' });
  place(s, 0, 'manta'); place(s, 1, 'lynx'); place(s, 1, 'wyrm', 'atk', 1);
  me.back[1].setTurn = s.turn; // 刚设置的第二槽不就绪。
  run(s, { type: 'battle' });
  const es = run(s, { type: 'attack', slot: 0, target: 0 });
  assert.deepEqual(kinds(es), ['attack', 'trap', 'damage']);
  assert.equal(es[1].id, 'cinders'); assert.deepEqual(me.back.map(c => c && c.id), ['bulwark', 'rimewire', null]);
  me.back[1].setTurn = s.turn - 1;
  const next = run(s, { type: 'attack', slot: 1, target: 0 });
  assert.deepEqual(kinds(next), ['attack', 'trap', 'pose']); assert.equal(next[1].id, 'rimewire');
  assert.deepEqual(me.grave.map(c => c.id), ['cinders', 'rimewire']);
  assert.equal(me.monsters[0].id, 'manta'); checkStock(s);
});

test('AI会抽牌、复用墓地、封阵打开突破口、盖设后场并判断贯穿致命；不读取敌方私牌', () => {
  const s = combatReady(), me = s.players[0], foe = s.players[1];
  me.deck.push(...me.hand.splice(0)); give(s, 0, 'insight');
  assert.equal(Duel.ai(s).uid, handCard(s, 'insight').uid);
  me.deck.push(...me.hand.splice(0)); give(s, 0, 'recall');
  me.grave.push(withdraw(s, 0, 'lynx'));
  assert.equal(Duel.ai(s).uid, handCard(s, 'recall').uid); run(s, Duel.ai(s));
  assert.equal(Duel.ai(s).type, 'summon'); run(s, Duel.ai(s));
  place(s, 1, 'phoenix'); place(s, 1, 'golem', 'atk', 1);
  give(s, 0, 'eclipse'); give(s, 0, 'rimewire');
  assert.equal(Duel.ai(s).type, 'set'); run(s, Duel.ai(s));
  assert.deepEqual(Duel.ai(s), { type: 'spell', uid: handCard(s, 'eclipse').uid, target: 0 }); run(s, Duel.ai(s));
  foe.monsters[1].pose = 'def'; place(s, 1, 'wolf', 'def', 2); foe.lp = 600;
  run(s, { type: 'battle' }); checkStock(s);
  const secret = new Proxy({}, { get() { throw new Error('电脑读取了敌方私牌'); } });
  foe.hand = [secret]; foe.deck = [secret];
  foe.back[0] = new Proxy({ faceUp: false, setTurn: 1 }, { get(target, key) {
    if (key === 'id' || key === 'uid') throw new Error('电脑读取了盖牌身份'); return target[key];
  } });
  assert.deepEqual(Duel.ai(s), { type: 'attack', slot: 0, target: 2 });
});

const trial = method => Duel.create({ practice: true, summoning: method, rng: seeded(25) });
const specials = (s, method, pose = 'atk') => Duel.actions(s).filter(a => a.type === method && a.pose === pose);
const pickedNames = (p, a) => a.materials.map(uid => [...p.hand, ...p.monsters].find(c => c && c.uid === uid).id);

test('两种召唤试炼固定起手，额外卡组独立，不改变旧模式与标准开局', () => {
  for (const [method, starter, hand] of [
    ['fusion', 'wolf', ['fusion', 'phoenix', 'raptor', 'lynx', 'knight']],
    ['ritual', 'knight', ['rite', 'hierophant', 'wolf', 'golem', 'dragon']]
  ]) {
    const s = trial(method), [me, foe] = s.players;
    assert.equal(s.summoning, method); assert.equal(me.monsters[1].id, starter);
    assert.deepEqual(me.hand.map(c => c.id), hand); assert.equal(foe.monsters[1].id, 'golem');
    for (const p of s.players) { assert.deepEqual(p.extra.map(c => c.id), ['chimera']); assert.equal(p.deck.length, 36); }
    assert.notEqual(me.extra, foe.extra); assert.notEqual(me.extra[0].uid, foe.extra[0].uid);
    assert.ok(specials(s, method).length); assert.deepEqual(Duel.create({ practice: false, summoning: method, rng: seeded(25) }), start(false));
    checkStock(s);
  }
  assert.deepEqual(Duel.create({ summoning: '无此试炼', rng: seeded(25) }), start());
});

test('融合组合精确覆盖手/场的两族素材；装备随素材送墓，事件只公布使用的实例', () => {
  const s = trial('fusion'), [p, foe] = s.players, wolf = p.monsters[1], bird = handCard(s, 'phoenix');
  const spell = handCard(s, 'fusion'), result = p.extra[0];
  const options = specials(s, 'fusion', 'def');
  assert.equal(options.length, 4);
  assert.deepEqual(options.map(a => pickedNames(p, a)), [['lynx', 'phoenix'], ['lynx', 'raptor'], ['wolf', 'phoenix'], ['wolf', 'raptor']]);
  assert.equal(specials(s, 'fusion').length, options.length);
  give(s, 0, 'sunblade'); const gear = handCard(s, 'sunblade'); cast(s, 'sunblade', 1);
  const a = options.find(a => a.materials.includes(wolf.uid) && a.materials.includes(bird.uid));
  const es = run(s, { ...a, materials: [...a.materials].reverse() });
  assert.deepEqual(es, [
    { kind: 'fusion', side: 0, ...result, slot: 0, spellId: 'fusion', spellUid: spell.uid, materials: [
      { id: wolf.id, uid: wolf.uid, zone: 'field', slot: 1 }, { ...bird, zone: 'hand' } ] },
    { kind: 'summon', side: 0, ...result, slot: 0, pose: 'def', method: 'fusion' }
  ]);
  assert.deepEqual(p.back, [null, null, null]); assert.deepEqual(p.grave.map(c => c.uid), [spell.uid, gear.uid, wolf.uid, bird.uid]);
  assert.deepEqual(p.extra, []); assert.equal(foe.extra.length, 1); assert.equal(p.monsters[0].uid, result.uid);
  assert.equal(s.summoned, false); invalid(s, { type: 'pose', slot: 0 });
  run(s, { type: 'summon', uid: handCard(s, 'knight').uid, pose: 'atk' });
  give(s, 0, 'fusion'); assert.equal(specials(s, 'fusion').length, 0, '即使仍有一对素材也不能凭空再召唤');
  run(s, { type: 'end' }); give(s, 1, 'nova'); cast(s, 'nova', 0); run(s, { type: 'end' });
  assert.equal(p.grave.at(-1).uid, result.uid); give(s, 0, 'recall'); cast(s, 'recall');
  assert.deepEqual(p.extra, [result]); assert.ok(!p.hand.some(c => c.uid === result.uid));
  assert.equal(specials(s, 'fusion').length, 1); run(s, specials(s, 'fusion')[0]); checkStock(s);
});

test('仪式可用一只高星、两只合计恰好或超过 7 星；可在通常召唤后发动并当回合攻击', () => {
  for (const chosen of [['dragon'], ['wolf', 'knight'], ['golem', 'knight'], ['wolf', 'golem']]) {
    const s = trial('ritual'), p = s.players[0], result = handCard(s, 'hierophant'), spell = handCard(s, 'rite');
    const options = specials(s, 'ritual');
    assert.deepEqual(options.map(a => pickedNames(p, a)), [['wolf', 'golem'], ['wolf', 'knight'], ['golem', 'knight'], ['dragon']]);
    const a = options.find(a => assertNames(pickedNames(p, a), chosen));
    const inputs = a.materials.map(uid => {
      const slot = p.monsters.findIndex(c => c && c.uid === uid);
      return slot < 0 ? { ...p.hand.find(c => c.uid === uid), zone: 'hand' } : { id: p.monsters[slot].id, uid, zone: 'field', slot };
    });
    give(s, 0, 'bastion'); run(s, { type: 'summon', uid: handCard(s, 'bastion').uid, pose: 'def' });
    const slot = chosen.includes('knight') ? 1 : 2;
    assert.deepEqual(run(s, a), [
      { kind: 'ritual', side: 0, ...result, slot, spellId: 'rite', spellUid: spell.uid, materials: inputs },
      { kind: 'summon', side: 0, ...result, slot, pose: 'atk', method: 'ritual' }
    ]);
    assert.equal(p.monsters[slot].uid, result.uid); assert.equal(s.summoned, true); assert.equal(p.extra.length, 1);
    assert.deepEqual(p.grave.map(c => c.uid), [spell.uid, ...a.materials]); invalid(s, { type: 'pose', slot });
    run(s, { type: 'battle' }); run(s, { type: 'attack', slot, target: 1 }); assert.equal(s.players[1].monsters[1], null); checkStock(s);
  }
  function assertNames(ids, expected) { return ids.length === expected.length && expected.every(id => ids.includes(id)); }
});

test('仪式区分同名结果与素材 UID；三只低星仅在缺一不可时可用', () => {
  const s = trial('ritual'), p = s.players[0], first = handCard(s, 'hierophant');
  const second = p.deck.splice(p.deck.findIndex(c => c.id === 'hierophant'), 1)[0]; p.hand.push(second);
  const a = specials(s, 'ritual').find(a => a.monsterUid === first.uid && a.materials.includes(second.uid));
  assert.ok(a); invalid(s, { ...a, monsterUid: second.uid }); run(s, a);
  assert.equal(p.monsters[0].uid, first.uid); assert.equal(p.grave.at(-1).uid, second.uid); checkStock(s);
  const t = trial('ritual'), q = t.players[0];
  place(t, 0, 'manta'); place(t, 0, 'wolf', 'def', 2); give(t, 0, 'manta');
  const three = specials(t, 'ritual').find(a => a.materials.length === 3);
  assert.ok(three); assert.ok(pickedNames(q, three).every(id => Duel.cards[id].level === 3));
  run(t, three); checkStock(t);
});

test('满场只可选择会腾位的组合，两种召唤均可使用两只场上素材', () => {
  for (const method of ['fusion', 'ritual']) {
    const s = trial(method), p = s.players[0];
    place(s, 0, method === 'fusion' ? 'phoenix' : 'wolf'); place(s, 0, 'bastion', 'def', 2);
    const fieldUids = p.monsters.map(c => c.uid), options = specials(s, method);
    assert.ok(options.length); assert.ok(options.every(a => a.materials.some(uid => fieldUids.includes(uid))));
    const handOnly = method === 'fusion' ? ['lynx', 'raptor'] : ['dragon'];
    invalid(s, { ...options[0], materials: handOnly.map(id => handCard(s, id).uid) });
    const a = options.find(a => a.materials.includes(fieldUids[0]) && a.materials.includes(fieldUids[1]));
    assert.ok(a); const es = run(s, a);
    assert.ok(es[0].materials.every(c => c.zone === 'field')); assert.equal(es[0].slot, 0);
    assert.equal(p.monsters[0].uid, a.monsterUid); assert.equal(p.monsters[1], null); checkStock(s);
  }
});

test('非法阶段、重复/不足/多余/错系/敌方素材或错区结果都原子拒绝，不得通常召唤特殊怪兽', () => {
  for (const method of ['fusion', 'ritual']) {
    const s = trial(method), [p, foe] = s.players, a = specials(s, method)[0];
    const uid = id => handCard(s, id).uid;
    const skill = method === 'fusion' ? 'fusion' : 'rite';
    const badGroups = [undefined, 'invalid', [], [a.materials[0]], [a.materials[0], a.materials[0]], [a.materials[0], foe.monsters[1].uid], [a.materials[0], uid(skill)], [a.materials[0], p.deck[0].uid], [a.monsterUid]];
    badGroups.push(method === 'fusion' ? [uid('raptor'), uid('phoenix')] : [uid('dragon'), uid('wolf')]);
    for (const materials of badGroups) invalid(s, { ...a, materials });
    for (const monsterUid of [undefined, p.deck[0].uid, foe.extra[0].uid, a.uid]) invalid(s, { ...a, monsterUid });
    invalid(s, { type: 'spell', uid: a.uid }); invalid(s, { ...a, pose: 'bad' });
    invalid(s, { type: 'summon', uid: a.monsterUid, pose: 'atk', tributes: [1] });
    run(s, { type: 'battle' }); invalid(s, a); run(s, { type: 'end' }); invalid(s, a); run(s, { type: 'end' });
    run(s, a); invalid(s, a); checkStock(s);
  }
});

test('电脑为两种召唤选择合法素材及姿态，不查看敌方手牌、牌库和额外卡组', () => {
  for (const method of ['fusion', 'ritual']) {
    const s = trial(method); s.players.reverse(); s.active = 1; // 直接让电脑控制试炼起手。
    const [foe, me] = s.players, hidden = new Proxy({}, { get() { throw new Error('不应读取敌方私牌身份'); } });
    foe.hand = [hidden]; foe.deck = [hidden]; foe.extra = [hidden];
    const a = Duel.ai(s);
    assert.equal(a.type, method); assert.equal(a.pose, 'atk'); assert.ok(a.materials.every(uid => me.hand.some(c => c.uid === uid)));
    assert.deepEqual(kinds(run(s, a)), [method, 'summon']);
  }
});

const revivals = (s, uid) => Duel.actions(s).filter(a => a.type === 'revive' && (!uid || a.uid === uid));

test('复苏试炼从真实卡组摆场，预选可取消；同回合可复苏双方墓地怪兽再通常召唤', () => {
  const s = trial('revival'), [me, foe] = s.players, trap = me.back[1], spell = handCard(s, 'reborn');
  assert.deepEqual(Duel.create({ practice: false, summoning: 'revival', rng: seeded(25) }), start(false));
  assert.deepEqual(me.hand.map(c => c.id), ['reborn', 'knight', 'nova', 'sunblade', 'mirror']);
  assert.deepEqual(me.monsters, [null, null, null]); assert.equal(trap.id, 'soulcall'); assert.equal(trap.faceUp, false);
  assert.deepEqual(s.players.map(p => p.grave.map(c => c.id)), [['phoenix', 'bastion'], ['dragon', 'wyrm']]);
  assert.equal(foe.monsters[1].id, 'golem'); checkStock(s);
  const before = structuredClone(s), opts = revivals(s, spell.uid), traps = revivals(s, trap.uid);
  assert.equal(opts.length, 8); assert.equal(traps.length, 2);
  assert.ok(traps.every(a => a.pose === 'atk' && a.graveSide === 0));
  opts[0].pose = 'cancel'; assert.deepEqual(s, before, '枚举和弃选不消耗卡或翻开盖卡');
  const dragon = foe.grave[0], host = me.grave[0];
  const a = opts.find(a => a.monsterUid === dragon.uid && a.pose === 'def');
  assert.deepEqual(run(s, a), [
    { kind: 'revive', id: 'reborn', side: 0, slot: 0, graveSide: 1, monsterId: dragon.id, monsterUid: dragon.uid },
    { kind: 'summon', side: 0, ...dragon, slot: 0, pose: 'def', method: 'revive' }
  ]);
  assert.equal(me.monsters[0].uid, dragon.uid); assert.equal(me.monsters[0].ownerSide, 1); assert.deepEqual(me.grave.at(-1), spell);
  invalid(s, a); assert.deepEqual(run(s, traps.find(a => a.monsterUid === host.uid)), [
    { kind: 'revive', id: 'soulcall', side: 0, slot: 1, sourceSlot: 1, graveSide: 0, monsterId: host.id, monsterUid: host.uid },
    { kind: 'summon', side: 0, ...host, slot: 1, pose: 'atk', method: 'revive' }
  ]);
  assert.equal(s.summoned, false); assert.equal(trap.faceUp, true); assert.equal(trap.targetUid, host.uid);
  assert.deepEqual(revivals(s), []); invalid(s, { type: 'pose', slot: 0 }); invalid(s, { type: 'pose', slot: 1 });
  run(s, { type: 'summon', uid: handCard(s, 'knight').uid, pose: 'atk' }); run(s, { type: 'battle' });
  assert.ok(Duel.actions(s).some(a => a.type === 'attack' && a.slot === 1)); checkStock(s);
});

test('复苏按实体及墓地主匹配：满场、非主要阶段、仅有专用召唤怪兽、无目标时原子拒绝', () => {
  const s = trial('revival'), [me, foe] = s.players, trap = me.back[1], spell = handCard(s, 'reborn');
  const a = revivals(s, spell.uid)[0], b = revivals(s, trap.uid)[0];
  for (const graveSide of [undefined, null, -1, 1, 2, '0']) invalid(s, { ...a, graveSide });
  for (const monsterUid of [undefined, foe.grave[0].uid, me.hand[0].uid, me.extra[0].uid]) invalid(s, { ...a, monsterUid });
  invalid(s, { ...b, pose: 'def' }); invalid(s, { ...b, graveSide: 1, monsterUid: foe.grave[0].uid });
  invalid(s, { type: 'spell', uid: spell.uid }); invalid(s, { type: 'trap', uid: trap.uid });
  for (const p of s.players) { p.deck.push(...p.grave.splice(0)); }
  assert.deepEqual(revivals(s), []);
  for (const [i, p] of s.players.entries()) p.grave.push(p.extra.pop(), withdraw(s, i, 'hierophant'), withdraw(s, i, 'heal'), withdraw(s, i, 'cinders'));
  assert.deepEqual(revivals(s), []);
  for (const [i, p] of s.players.entries()) for (const c of p.grave) invalid(s, { ...a, graveSide: i, monsterUid: c.uid });
  const one = withdraw(s, 0, 'wolf'), two = withdraw(s, 0, 'wolf'); me.grave.push(one, two);
  const second = { ...a, monsterUid: two.uid };
  for (const i of [0, 1, 2]) place(s, 0, ['lynx', 'raptor', 'manta'][i], 'atk', i);
  assert.deepEqual(revivals(s), []); invalid(s, second);
  run(s, { type: 'battle' }); invalid(s, second); run(s, { type: 'end' }); invalid(s, second);
  give(s, 1, 'nova'); cast(s, 'nova', 1); run(s, { type: 'end' });
  run(s, second); assert.equal(me.monsters[1].uid, two.uid); assert.ok(me.grave.includes(one)); checkStock(s);
});

test('手牌呼死人的召唤只能暗盖，盖放当回合不能翻开；不会在敌方攻击时自行翻开或泄露', () => {
  const s = start(false), [me, foe] = s.players, target = withdraw(s, 0, 'raptor');
  me.grave.push(target); give(s, 0, 'soulcall'); const { uid } = handCard(s, 'soulcall');
  const a = { type: 'revive', uid, graveSide: 0, monsterUid: target.uid, pose: 'atk' };
  invalid(s, a); assert.deepEqual(run(s, { type: 'set', uid }), [{ kind: 'set', side: 0, slot: 0 }]);
  assert.ok(!s.log.at(-1).includes('呼死人的召唤')); invalid(s, a);
  run(s, { type: 'end' }); invalid(s, a); place(s, 1, 'wolf'); run(s, { type: 'battle' });
  assert.deepEqual(kinds(run(s, { type: 'attack', slot: 0, target: -1 })), ['attack', 'damage']);
  assert.equal(me.back[0].faceUp, false); assert.equal(me.back[0].uid, uid); assert.equal(foe.lp, 4000);
  run(s, { type: 'end' }); give(s, 0, 'knight'); run(s, { type: 'summon', uid: handCard(s, 'knight').uid, pose: 'def' });
  run(s, a); assert.equal(s.summoned, true); invalid(s, a); checkStock(s);
});

test('呼死人的召唤与装备独立绑定；后场满也不会被换装顶掉，攻击只翻拦截陷阱，怪兽离场一起清理', () => {
  const s = trial('revival'), [me, foe] = s.players, trap = me.back[1], host = me.grave[1];
  run(s, revivals(s, trap.uid).find(a => a.monsterUid === host.uid)); assert.equal(Duel.equipment(s, 0, 0), null);
  cast(s, 'sunblade', 0); run(s, { type: 'set', uid: handCard(s, 'mirror').uid });
  give(s, 0, 'frostguard'); cast(s, 'frostguard', 0); const gear = Duel.equipment(s, 0, 0);
  assert.deepEqual(me.back.map(c => c.id), ['frostguard', 'soulcall', 'mirror']); assert.equal(gear.targetUid, host.uid);
  assert.equal(trap.targetUid, host.uid); assert.deepEqual(Duel.stats(s, 0, 0), { atk: 1400, def: 2500 });
  run(s, { type: 'end' }); place(s, 1, 'phoenix'); run(s, { type: 'pose', slot: 1 }); run(s, { type: 'battle' });
  const intercept = run(s, { type: 'attack', slot: 1, target: 0 }); assert.deepEqual(kinds(intercept), ['attack', 'trap', 'destroy']);
  assert.equal(intercept[1].id, 'mirror'); assert.equal(me.back[1], trap); assert.equal(foe.monsters[1], null);
  assert.deepEqual(kinds(run(s, { type: 'attack', slot: 0, target: 0 })), ['attack', 'destroy', 'damage']);
  assert.deepEqual(me.back, [null, null, null]); assert.equal(me.monsters[0], null);
  for (const c of [gear, trap, host]) assert.deepEqual(me.grave.find(i => i.uid === c.uid), { uid: c.uid, id: c.id }); checkStock(s);
});

test('被借用的怪兽无论成为祭品、素材或被破坏，都回原主墓地；自己的装备留在己方墓地', () => {
  for (const reason of ['tribute', 'ritual', 'spell', 'mirror']) {
    const s = trial('revival'), [me, foe] = s.players, original = foe.grave[0];
    const spell = handCard(s, 'reborn'); run(s, revivals(s, spell.uid).find(a => a.monsterUid === original.uid && a.pose === 'atk'));
    const gear = handCard(s, 'sunblade'); cast(s, 'sunblade', 0);
    if (reason === 'tribute') {
      give(s, 0, 'serpent'); run(s, { type: 'summon', uid: handCard(s, 'serpent').uid, tributes: [0], pose: 'atk' });
    } else if (reason === 'ritual') {
      give(s, 0, 'rite'); give(s, 0, 'hierophant'); run(s, specials(s, 'ritual').find(a => a.materials.includes(original.uid)));
    } else if (reason === 'spell') {
      run(s, { type: 'end' }); give(s, 1, 'nova'); cast(s, 'nova', 0);
    } else {
      run(s, { type: 'end' }); give(s, 1, 'mirror'); run(s, { type: 'set', uid: handCard(s, 'mirror').uid });
      run(s, { type: 'end' }); run(s, { type: 'battle' }); run(s, { type: 'attack', slot: 0, target: 1 });
    }
    assert.deepEqual(foe.grave.at(-1), original); assert.ok(!me.grave.some(c => c.uid === original.uid));
    assert.deepEqual(me.grave.find(c => c.uid === gear.uid), gear); checkStock(s);
  }
});

test('复苏触发登场效果；电脑用公开墓地择优并翻开自己的持续陷阱，不探查私牌', () => {
  for (const [id, effect] of [['oracle', 'draw'], ['manta', 'heal']]) {
    const s = trial('revival'), [me, foe] = s.players, target = withdraw(s, 1, id); foe.grave.push(target); me.lp = 3000;
    const a = revivals(s).find(a => a.monsterUid === target.uid); const size = me.hand.length;
    assert.deepEqual(kinds(run(s, a)), ['revive', 'summon', effect]);
    assert.equal(me.hand.length, size - (id === 'oracle' ? 0 : 1)); assert.equal(me.lp, id === 'manta' ? 3500 : 3000); checkStock(s);
  }
  const s = trial('revival'), [me, foe] = s.players;
  const secret = new Proxy({}, { get() { throw new Error('不应读取私牌'); } }); foe.hand = [secret]; foe.extra = [secret]; foe.deck = [secret];
  foe.back[0] = new Proxy({ faceUp: false }, { get(c, k) { if (k !== 'faceUp') throw new Error('不应读取盖卡'); return c[k]; } });
  const first = Duel.ai(s); assert.deepEqual(first, { type: 'revive', uid: handCard(s, 'reborn').uid, graveSide: 1, monsterUid: foe.grave[0].uid, pose: 'atk' }); run(s, first);
  const second = Duel.ai(s); assert.deepEqual(second, { type: 'revive', uid: me.back[1].uid, graveSide: 0, monsterUid: me.grave[0].uid, pose: 'atk' }); run(s, second);
});

test('100 局不同种子的 AI 对战：决策只读、动作合法、全程牌数守恒且都能终局', () => {
  for (let seed = 1; seed <= 100; seed++) {
    const s = start(seed % 2 === 0, seed);
    let steps = 0;
    while (s.winner === null && steps++ < 350) {
      const before = JSON.stringify(s);
      const a = Duel.ai(s);
      assert.equal(JSON.stringify(s), before);
      assert.ok(a, '决策非空');
      run(s, a);
      checkStock(s);
      assert.ok(s.turn <= 2 * (Duel.deckLists[0].length - 5) + 2, '最迟应在牌库耗尽时结束');
    }
    assert.ok(s.winner === 0 || s.winner === 1, '未终局：种子 ' + seed);
  }
});
