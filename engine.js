/* 原创双人决斗规则。无需 DOM，可在浏览器及 Node 中直接运行。 */
(function (root, factory) {
  'use strict';
  const duel = factory();
  if (typeof module === 'object' && module.exports) module.exports = duel;
  root.Duel = duel;
})(globalThis, function () {
  'use strict';
  const MAX_LP = 4000;
  const cards = Object.freeze(Object.fromEntries([
    ['dragon', '星辉龙', 'monster', 8, 3000, 2500, '光', '需要两只怪兽作为祭品。', '它展开珠白的双翼，蓝金色的流光点亮沉睡的星图。'],
    ['knight', '曜金骑士', 'monster', 4, 1800, 1500, '光', '无需祭品即可召唤。', '他将黎明封入铠甲，只为照亮归途。'],
    ['golem', '黑曜石像', 'monster', 4, 1500, 2100, '地', '无需祭品即可召唤，守备力出众。', '群星坠落之夜，山脉第一次睁开双眼。'],
    ['serpent', '碧潮海蛇', 'monster', 5, 2200, 1700, '水', '需要一只怪兽作为祭品。', '深海的潮汐，随它的鳞片一明一灭。'],
    ['phoenix', '绯焰灵鸟', 'monster', 6, 2400, 1600, '火', '需要一只怪兽作为祭品。', '一片落羽，就能让寒夜想起盛夏。'],
    ['wolf', '霜牙银狼', 'monster', 3, 1600, 1100, '冰', '无需祭品即可召唤。', '月下的雪原上，只留下一行闪烁的银印。'],
    ['nova', '星陨术', 'spell', 0, 0, 0, '星', '指定并破坏对方场上的一只怪兽。', '星盘上熄灭的一点，化为天际璀璨的弧光。'],
    ['heal', '星泉', 'spell', 0, 0, 0, '水', '恢复己方 1000 LP，最多恢复至 4000 LP。', '泉眼收藏着每一滴流星的倒影。'],
    ['mirror', '棱镜屏障', 'trap', 0, 0, 0, '光', '盖放后从下一回合起生效：对方攻击时，自动无效该次攻击，并破坏攻击怪兽。', '一束光投向镜面，千重星芒应声而起。'],
    ['solar', '日曜熔庭', 'spell', 0, 0, 0, '火', '场地：双方所有光、火属性怪兽的攻击力 +400。新场地替换旧场地。', '金红色的熔流在日晷的刻度间奔涌。', 'field'],
    ['glacier', '极光冰域', 'spell', 0, 0, 0, '冰', '场地：双方所有水、冰、地属性怪兽的守备力 +500。新场地替换旧场地。', '极光坠入永冻之湖，冰晶结成群山的形状。', 'field'],
    ['sunblade', '曜焰圣刃', 'spell', 0, 0, 0, '火', '装备：己方目标怪兽的攻击力 +600。每只怪兽仅能装备一件，离场时装备送墓。', '锋刃将第一缕曙光锻成了永不熄灭的火焰。', 'equip'],
    ['frostguard', '霜棘武装', 'spell', 0, 0, 0, '冰', '装备：己方目标怪兽的攻击力 +200，守备力 +600。每只怪兽仅能装备一件，离场时装备送墓。', '雪原的霜棘在铠甲上开出蓝白的结晶。', 'equip'],
    ['oracle', '星盘术士', 'monster', 4, 1500, 1200, '光', '召唤成功时，从己方牌库抽 1 张卡。', '他拨动黄铜星盘，将未至的晨光折入掌中。', 'effect', 'knight'],
    ['bastion', '晶垒守卫', 'monster', 4, 1200, 1900, '地', '这只怪兽在守备表示时，自身守备力 +400。', '晶壁层层合拢，连风也须在门前停步。', 'effect', 'golem'],
    ['manta', '月潮鳐', 'monster', 3, 1300, 1600, '水', '召唤成功时，己方恢复 500 LP（上限 4000）。', '月光沿着它宽大的双翼，流回干涸的潮池。', 'effect', 'serpent'],
    ['raptor', '逐风隼', 'monster', 4, 1700, 1000, '风', '直接攻击成功时，此次造成的战斗伤害额外增加 300。', '看见羽影时，乘风的猎手早已越过山巅。', 'effect', 'phoenix'],
    ['lynx', '暮影山猫', 'monster', 4, 1800, 1000, '暗', '攻击守备表示怪兽时，攻击力超过其守备力的差值作为贯穿战斗伤害给予对方。', '岩壁遮住最后一缕暮光，却遮不住它无声的锋爪。', 'effect', 'wolf'],
    ['wyrm', '雷脊飞龙', 'monster', 6, 2400, 1800, '雷', '需要一只祭品。战斗破坏对方怪兽并存活时，额外给予对方 400 点效果伤害。', '贯穿雷云的脊棘，在沉寂的天际留下第二声轰鸣。', 'effect', 'dragon'],
    ['insight', '星图推演', 'spell', 0, 0, 0, '光', '己方牌库至少有 2 张卡时才能发动：抽 2 张卡。', '从两条相交的星轨，读出下一步的可能。'],
    ['recall', '星骸回响', 'spell', 0, 0, 0, '星', '将己方墓地中最近送入的一只怪兽加入手牌；融合怪兽则返回额外卡组。', '破碎的星石里，仍有熟悉的声音回应。'],
    ['eclipse', '月蚀封阵', 'spell', 0, 0, 0, '暗', '指定对方一只攻击表示怪兽，将其变为守备表示。', '月影掠过阵环，将躁动的力量封在静寂之中。'],
    ['flare', '焰脉迸发', 'spell', 0, 0, 0, '火', '给予对方 500 点效果伤害。', '炽红的光芒从石缝中迸射，映亮决斗场。'],
    ['rimewire', '霜锁绊阵', 'trap', 0, 0, 0, '冰', '盖放后从下一回合起：对方攻击时，无效该次攻击并将攻击怪兽转为守备表示。', '霜线隐于雪面，只待猎物的足音。'],
    ['bulwark', '归潮之壁', 'trap', 0, 0, 0, '水', '盖放后从下一回合起：对方直接攻击时，无效该次攻击，己方恢复 500 LP（上限 4000）。', '退去的海水骤然回头，在岸前筑起高墙。'],
    ['cinders', '余烬反震', 'trap', 0, 0, 0, '火', '盖放后从下一回合起：对方攻击时，无效该次攻击并给予对方 600 点效果伤害。', '余烬并未沉睡，它只是在等候下一次震动。'],
    ['fusion', '星焰合契', 'spell', 0, 0, 0, '星', '将手牌或场上的霜牙银狼／暮影山猫与绯焰灵鸟／逐风隼各一只送墓，从额外卡组融合召唤霜焰翼兽。', '两道相交的星轨，在冰与火的交界缔结永约。', 'fusion'],
    ['rite', '星坛祈仪', 'spell', 0, 0, 0, '光', '解放手牌或场上合计至少 7 星的怪兽，从手牌仪式召唤星坛大祭司。不得解放多余素材。', '星坛上的七盏灯，将散落的祈声聚拢。', 'ritual'],
    ['chimera', '霜焰翼兽', 'monster', 8, 3100, 2500, '火', '融合怪兽：仅能以星焰合契从额外卡组特殊召唤，不占用通常召唤。', '银霜在爪下凝结，绯红双翼自肩后舒展。', 'fusion'],
    ['hierophant', '星坛大祭司', 'monster', 7, 2600, 3000, '光', '仪式怪兽：仅能以星坛祈仪从手牌特殊召唤，不占用通常召唤。', '他高举七芒星盘，每一道刻痕都映着一盏不灭的灯。', 'ritual'],
    ['reborn', '死者苏生', 'spell', 0, 0, 0, '光', '己方主要阶段：从任一方墓地选一只非融合、非仪式怪兽，以攻击或守备表示特殊召唤到己方空怪兽区。不占通常召唤；离场回原持有者墓地。', '一道翠光探入沉寂的星海，牵回那颗仍在闪烁的星。'],
    ['soulcall', '呼死人的召唤', 'trap', 0, 0, 0, '暗', '持续陷阱。盖放后的己方主要阶段（盖放回合除外），从己方墓地选一只非融合、非仪式怪兽，以攻击表示特殊召唤到空怪兽区，不占通常召唤。此卡留在后场，此卡与该怪兽任一离场，另一张也送墓。', '紫铃在寂静中轻摇，一缕魂光循着铃声归来。', 'continuous']
  ].map(([id, name, type, level, atk, def, element, desc, flavor, subtype, family]) => [id, Object.freeze({ id, name, type, level, atk, def, element, desc, flavor, ...(subtype ? { subtype } : {}), ...(family ? { family } : {}) })])));

  // 融合怪兽只在额外卡组；主卡组保留全部 31 种主卡并各自配置 11 个复本。
  const extraDeckList = Object.freeze(['chimera']);
  const mainIds = Object.keys(cards).filter(id => !extraDeckList.includes(id));
  const deckLists = Object.freeze([
    ['knight', 'oracle', 'lynx', 'wolf', 'golem', 'manta', 'raptor', 'mirror', 'fusion', 'rite', 'hierophant'],
    ['golem', 'bastion', 'manta', 'oracle', 'raptor', 'lynx', 'wolf', 'rimewire', 'rite', 'hierophant', 'fusion']
  ].map(duplicates => Object.freeze([...mainIds, ...duplicates])));
  const sideName = side => side === 0 ? '我方' : '对方';
  const cost = level => level >= 7 ? 2 : level >= 5 ? 1 : 0;
  const bare = ({ uid, id }) => ({ uid, id });
  const occupied = slots => slots.flatMap((card, index) => card ? [index] : []);
  const unrestrictedMonster = card => card.type === 'monster' && card.subtype !== 'fusion' && card.subtype !== 'ritual';

  function equipment(s, side, slot) {
    const p = s.players[side], target = p.monsters[slot];
    if (!target) return null;
    return p.back.find(c => c && c.faceUp && c.targetUid === target.uid && cards[c.id].subtype === 'equip') || null;
  }

  // 实战数值与 AI 的装备/场地收益预测共用同一计算，不改写卡片基础值。
  function effective(id, field, gear, pose) {
    const card = cards[id];
    let atk = card.atk, def = card.def;
    if (id === 'bastion' && pose === 'def') def += 400;
    if (field && field.id === 'solar' && ['光', '火'].includes(card.element)) atk += 400;
    if (field && field.id === 'glacier' && ['水', '冰', '地'].includes(card.element)) def += 500;
    if (gear && gear.id === 'sunblade') atk += 600;
    if (gear && gear.id === 'frostguard') { atk += 200; def += 600; }
    return { atk, def };
  }

  function stats(s, side, slot) {
    const monster = s.players[side].monsters[slot];
    return monster ? effective(monster.id, s.field, equipment(s, side, slot), monster.pose) : { atk: 0, def: 0 };
  }
  const battleValue = (s, side, slot) => stats(s, side, slot)[s.players[side].monsters[slot].pose];

  function shuffle(list, rng) {
    for (let i = list.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [list[i], list[j]] = [list[j], list[i]];
    }
  }

  function create({ practice = true, showcase = false, expansion = false, summoning = null, rng = Math.random } = {}) {
    summoning = practice && ['fusion', 'ritual', 'revival'].includes(summoning) ? summoning : null;
    showcase = Boolean(practice && !summoning && showcase);
    expansion = Boolean(practice && !summoning && !showcase && expansion);
    const players = [0, 1].map(side => {
      const deck = deckLists[side].map((id, i) => ({ uid: 'p' + side + '-' + i, id }));
      const extra = extraDeckList.map((id, i) => ({ uid: 'p' + side + '-x' + i, id }));
      const hand = [], grave = [], monsters = [null, null, null], back = [null, null, null];
      const take = id => deck.splice(deck.findIndex(c => c.id === id), 1)[0];
      if (practice) {
        const starter = side === 1 ? 'golem' : summoning === 'fusion' ? 'wolf' : summoning === 'ritual' ? 'knight' : 'dragon';
        if (summoning !== 'revival' || side === 1) {
          monsters[1] = { ...take(starter), pose: side === 0 ? 'atk' : 'def', summonedTurn: 0, poseTurn: 0, attackTurn: 0 };
        }
        if (summoning === 'revival') {
          for (const id of side === 0 ? ['phoenix', 'bastion'] : ['dragon', 'wyrm']) grave.push(take(id));
          if (side === 0) back[1] = { ...take('soulcall'), faceUp: false, setTurn: 0 };
        }
        if (side === 0) {
          const opening = summoning === 'revival' ? ['reborn', 'knight', 'nova', 'sunblade', 'mirror'] : summoning === 'fusion' ? ['fusion', 'phoenix', 'raptor', 'lynx', 'knight'] : summoning === 'ritual' ? ['rite', 'hierophant', 'wolf', 'golem', 'dragon'] : showcase ? ['solar', 'sunblade', 'knight', 'glacier', 'frostguard'] : expansion ? ['oracle', 'insight', 'recall', 'eclipse', 'rimewire'] : ['knight', 'serpent', 'nova', 'mirror', 'heal'];
          opening.forEach(id => hand.push(take(id)));
        }
      }
      shuffle(deck, rng);
      while (hand.length < 5) hand.push(deck.pop());
      return { lp: MAX_LP, hand, deck, extra, monsters, back, grave };
    });
    return { practice, showcase, expansion, summoning, players, field: null, active: 0, turn: 1, phase: 'main', summoned: false, winner: null,
      log: [summoning === 'revival' ? '复苏试炼开始。死者苏生可从双方墓地召唤怪兽；我方中央盖卡现可翻开，从己方墓地召唤另一只怪兽。' : summoning === 'fusion' ? '融合试炼开始。发动星焰合契，选择一只狼系和一只飞禽怪兽，从额外卡组召唤霜焰翼兽。' : summoning === 'ritual' ? '仪式试炼开始。发动星坛祈仪，解放合计至少 7 星的素材，从手牌召唤星坛大祭司。' : showcase ? '魔法演练开始。我方星辉龙与对方黑曜石像已就位，可从手牌体验场地与装备。' : expansion ? '新卡演练开始。我方星辉龙与对方黑曜石像已就位，可召唤星盘术士或发动星图推演补充手牌。' : practice ? '练习决斗开始。我方星辉龙与对方黑曜石像已就位，本回合可以战斗。' : '标准决斗开始。我方先攻，双方各抽五张起手牌；先攻首回合不可战斗。'] };
  }

  function lastGraveMonster(player) {
    for (let i = player.grave.length - 1; i >= 0; i--) if (cards[player.grave[i].id].type === 'monster') return i;
    return -1;
  }

  // 只枚举实际能完成召唤的 UID 组合。仪式达到等级便停止，不允许多解放无关怪兽。
  function specialActions(p, spell) {
    const method = cards[spell.id].subtype, fusion = method === 'fusion';
    const results = (fusion ? p.extra : p.hand).filter(c => c.id === (fusion ? 'chimera' : 'hierophant'));
    const pool = [...p.hand, ...p.monsters].filter(c => c && cards[c.id].type === 'monster');
    const free = p.monsters.includes(null), onField = new Set(p.monsters.filter(Boolean).map(c => c.uid));
    const out = [];
    for (const result of results) {
      function offer(group) {
        if (!free && !group.some(c => onField.has(c.uid))) return;
        const materials = group.map(c => c.uid);
        for (const pose of ['atk', 'def']) out.push({ type: method, uid: spell.uid, monsterUid: result.uid, materials, pose });
      }
      if (fusion) {
        const family = c => cards[c.id].family || c.id;
        const birds = pool.filter(c => family(c) === 'phoenix');
        for (const wolf of pool.filter(c => family(c) === 'wolf')) for (const bird of birds) offer([wolf, bird]);
      } else {
        const available = pool.filter(c => c.uid !== result.uid), required = cards[result.id].level;
        function combine(start, group, total) {
          if (total >= required) {
            if (group.every(c => total - cards[c.id].level < required)) offer(group);
            return;
          }
          for (let i = start; i < available.length; i++) {
            const c = available[i];
            combine(i + 1, [...group, c], total + cards[c.id].level);
          }
        }
        combine(0, [], 0);
      }
    }
    return out;
  }

  function actions(s) {
    if (s.winner !== null) return [];
    const me = s.players[s.active], opp = s.players[1 - s.active];
    const own = occupied(me.monsters), enemy = occupied(opp.monsters);
    const out = [];
    if (s.phase === 'main') {
      const offerRevival = source => {
        if (own.length === me.monsters.length) return;
        const trap = source.id === 'soulcall';
        for (const graveSide of trap ? [s.active] : [s.active, 1 - s.active]) {
          for (const target of s.players[graveSide].grave) if (unrestrictedMonster(cards[target.id])) {
            for (const pose of trap ? ['atk'] : ['atk', 'def']) out.push({ type: 'revive', uid: source.uid, graveSide, monsterUid: target.uid, pose });
          }
        }
      };
      for (const c of me.back) if (c && c.id === 'soulcall' && !c.faceUp && c.setTurn < s.turn) offerRevival(c);
      for (const c of me.hand) {
        const card = cards[c.id];
        if (c.id === 'reborn') offerRevival(c);
        else if (c.id === 'fusion' || c.id === 'rite') out.push(...specialActions(me, c));
        else if (unrestrictedMonster(card) && !s.summoned) {
          const required = cost(card.level);
          let choices = [];
          if (required === 0 && own.length < 3) choices = [[]];
          if (required === 1) choices = own.map(i => [i]);
          if (required === 2) choices = own.flatMap((i, k) => own.slice(k + 1).map(j => [i, j]));
          for (const tributes of choices) {
            for (const pose of ['atk', 'def']) {
              out.push({ type: 'summon', uid: c.uid, pose, ...(tributes.length ? { tributes } : {}) });
            }
          }
        } else if (card.type === 'trap' && me.back.includes(null)) out.push({ type: 'set', uid: c.uid });
        else if (c.id === 'heal' && me.lp < MAX_LP) out.push({ type: 'spell', uid: c.uid });
        else if (c.id === 'nova' || c.id === 'eclipse') enemy.forEach(target => {
          if (c.id === 'nova' || opp.monsters[target].pose === 'atk') out.push({ type: 'spell', uid: c.uid, target });
        });
        else if (c.id === 'flare' || (c.id === 'insight' && me.deck.length >= 2) || (c.id === 'recall' && lastGraveMonster(me) >= 0)) out.push({ type: 'spell', uid: c.uid });
        else if (card.subtype === 'field') out.push({ type: 'spell', uid: c.uid });
        else if (card.subtype === 'equip') own.forEach(target => {
          if (me.back.includes(null) || equipment(s, s.active, target)) out.push({ type: 'spell', uid: c.uid, target });
        });
      }
      own.forEach(slot => {
        const c = me.monsters[slot];
        if (c.summonedTurn !== s.turn && c.poseTurn !== s.turn && c.attackTurn !== s.turn) out.push({ type: 'pose', slot });
      });
      if (s.practice || s.turn > 1) out.push({ type: 'battle' });
    } else if (s.phase === 'battle') {
      own.forEach(slot => {
        const c = me.monsters[slot];
        if (c.pose === 'atk' && c.attackTurn !== s.turn) (enemy.length ? enemy : [-1]).forEach(target => out.push({ type: 'attack', slot, target }));
      });
    }
    out.push({ type: 'end' });
    return out;
  }

  // 与可枚举的合法动作对照，而不是在执行过程中分散检查；失败时状态完全不变。
  function matches(a, b) {
    if (a.type !== b.type || a.uid !== b.uid || a.pose !== b.pose || a.slot !== b.slot || a.target !== b.target || a.monsterUid !== b.monsterUid || a.graveSide !== b.graveSide) return false;
    for (const key of ['tributes', 'materials']) {
      const x = a[key] === undefined ? [] : a[key], y = b[key] || [];
      if (!Array.isArray(x) || x.length !== y.length || !y.every(i => x.includes(i))) return false;
    }
    return true;
  }

  function act(s, request) {
    const a = request && typeof request === 'object' && actions(s).find(action => matches(request, action));
    if (!a) return { ok: false, events: [] };
    const side = s.active, other = 1 - side;
    const me = s.players[side], opp = s.players[other], events = [];
    const say = text => s.log.push(text);
    const emit = (kind, owner, fields = {}) => events.push({ kind, side: owner, ...fields });
    const takeUid = (zone, uid) => zone.splice(zone.findIndex(c => c.uid === uid), 1)[0];
    const takeHand = () => takeUid(me.hand, a.uid);
    // 先清槽再处理关联牌，避免双向离场重复结算；离场的怪兽回原主墓地，而非控制方墓地。
    function sendBackToGrave(controller, slot) {
      const p = s.players[controller], c = p.back[slot];
      p.back[slot] = null;
      p.grave.push(bare(c));
      if (c.id === 'soulcall' && c.faceUp) {
        const host = p.monsters.findIndex(m => m && m.uid === c.targetUid);
        if (host >= 0) {
          const left = sendFieldToGrave(controller, host);
          say('「呼死人的召唤」离场，连接的「' + cards[left.id].name + '」也送入墓地。');
        }
      }
    }
    function sendFieldToGrave(controller, slot) {
      const p = s.players[controller], c = p.monsters[slot];
      p.monsters[slot] = null;
      p.back.forEach((link, index) => {
        if (link && link.faceUp && link.targetUid === c.uid) {
          sendBackToGrave(controller, index);
          say('「' + cards[c.id].name + '」离场，关联的「' + cards[link.id].name + '」送入' + sideName(controller) + '墓地。');
        }
      });
      s.players[c.ownerSide ?? controller].grave.push(bare(c));
      return bare(c);
    }
    const remove = (owner, slot, reason) => {
      const c = sendFieldToGrave(owner, slot);
      emit(reason === 'tribute' ? 'tribute' : 'destroy', owner, { slot, ...c, reason });
      say(sideName(owner) + '的「' + cards[c.id].name + '」' + (reason === 'tribute' ? '成为祭品。' : '被破坏。'));
    };
    const win = (winner, reason) => {
      s.winner = winner;
      emit('win', winner, { reason });
      say(sideName(winner) + '获胜：' + (reason === 'deck' ? '另一方无牌可抽。' : '另一方 LP 归零。'));
    };
    const draw = (owner, count) => {
      const p = s.players[owner];
      if (p.deck.length < count) { win(1 - owner, 'deck'); return; }
      for (let i = 0; i < count; i++) p.hand.push(p.deck.pop());
      emit('draw', owner, { count });  // 公共事件不含抽到的卡名或实例 ID。
      say(sideName(owner) + '抽了' + (count === 1 ? '一' : '两') + '张卡。');
    };
    const heal = (owner, points) => {
      const p = s.players[owner], amount = Math.min(points, MAX_LP - p.lp);
      p.lp += amount;
      emit('heal', owner, { amount, lp: p.lp });
      say(amount ? sideName(owner) + '恢复 ' + amount + ' LP，当前 ' + p.lp + ' LP。' : sideName(owner) + '的 LP 已满。');
    };
    const damage = (owner, amount, source) => {
      if (amount <= 0) return;
      const p = s.players[owner];
      p.lp = Math.max(0, p.lp - amount);
      emit('damage', owner, { amount, lp: p.lp, ...(source ? { reason: 'effect', source } : {}) });
      say((source ? '「' + cards[source].name + '」：' : '') + sideName(owner) + '受到 ' + amount + (source ? ' 点效果伤害' : ' 点战斗伤害') + '，剩余 ' + p.lp + ' LP。');
    };
    const changePose = (owner, slot, pose) => {
      const c = s.players[owner].monsters[slot];
      c.pose = pose;
      emit('pose', owner, { ...bare(c), slot, pose });
      say(sideName(owner) + '的「' + cards[c.id].name + '」转为' + (pose === 'atk' ? '攻击' : '守备') + '表示。');
    };
    const arrive = (c, slot, method, owner = side) => {
      me.monsters[slot] = { ...c, ...(owner !== side ? { ownerSide: owner } : {}), pose: a.pose, summonedTurn: s.turn, poseTurn: s.turn, attackTurn: 0 };
      emit('summon', side, { ...c, slot, pose: a.pose, ...(method ? { method } : {}) });
    };
    const arrivalEffect = c => {
      if (c.id === 'oracle') draw(side, 1);
      if (c.id === 'manta') heal(side, 500);
    };
    switch (a.type) {
      case 'revive': {
        const sourceSlot = me.back.findIndex(c => c && c.uid === a.uid);
        const source = sourceSlot >= 0 ? me.back[sourceSlot] : takeHand();
        const target = takeUid(s.players[a.graveSide].grave, a.monsterUid), slot = me.monsters.indexOf(null);
        if (sourceSlot >= 0) {
          source.faceUp = true;
          source.targetUid = target.uid;
        } else me.grave.push(source);
        emit('revive', side, { id: source.id, slot, ...(sourceSlot >= 0 ? { sourceSlot } : {}), graveSide: a.graveSide, monsterId: target.id, monsterUid: target.uid });
        arrive(target, slot, 'revive', a.graveSide);
        say(sideName(side) + '发动「' + cards[source.id].name + '」，从' + sideName(a.graveSide) + '墓地以' + (a.pose === 'def' ? '守备' : '攻击') + '表示特殊召唤「' + cards[target.id].name + '」。');
        arrivalEffect(target);
        break;
      }
      case 'fusion':
      case 'ritual': {
        const fusion = a.type === 'fusion', name = fusion ? '融合' : '仪式';
        const spell = takeHand(), result = takeUid(fusion ? me.extra : me.hand, a.monsterUid);
        me.grave.push(spell);
        say(sideName(side) + '发动「' + cards[spell.id].name + '」。');
        const materials = a.materials.map(uid => {
          const slot = me.monsters.findIndex(c => c && c.uid === uid);
          if (slot >= 0) return { ...sendFieldToGrave(side, slot), zone: 'field', slot };
          const c = takeUid(me.hand, uid);
          me.grave.push(c);
          return { ...c, zone: 'hand' };
        });
        const slot = me.monsters.indexOf(null);
        emit(a.type, side, { ...result, slot, spellId: spell.id, spellUid: spell.uid, materials });
        arrive(result, slot, a.type);
        say(sideName(side) + '将' + materials.map(c => '「' + cards[c.id].name + '」').join('、') + '送墓，从' + (fusion ? '额外卡组' : '手牌') + name + '召唤「' + cards[result.id].name + '」。');
        break;
      }
      case 'summon': {
        const c = takeHand();
        (a.tributes || []).forEach(slot => remove(side, slot, 'tribute'));
        const slot = me.monsters.indexOf(null);
        arrive(c, slot);
        s.summoned = true;
        say(sideName(side) + '以' + (a.pose === 'atk' ? '攻击' : '守备') + '表示召唤「' + cards[c.id].name + '」。');
        arrivalEffect(c);
        break;
      }
      case 'set': {
        const c = takeHand(), slot = me.back.indexOf(null);
        me.back[slot] = { ...c, setTurn: s.turn, faceUp: false };
        emit('set', side, { slot });  // 直到翻开，双方看到的公共事件都只标记盖卡槽。
        say(sideName(side) + '在后场盖放了一张卡。');
        break;
      }
      case 'spell': {
        const c = takeHand(), subtype = cards[c.id].subtype;
        emit('spell', side, { ...c, ...(a.target !== undefined ? { target: a.target, targetSide: subtype === 'equip' ? side : other } : {}) });
        say(sideName(side) + '发动魔法「' + cards[c.id].name + '」。');
        if (subtype === 'field') {
          const old = s.field;
          if (old) {
            s.players[old.side].grave.push(bare(old));
            say('旧场地「' + cards[old.id].name + '」被替换，送入' + sideName(old.side) + '墓地。');
          }
          s.field = { ...c, side };
        } else if (subtype === 'equip') {
          const monster = me.monsters[a.target], old = equipment(s, side, a.target);
          const index = old ? me.back.indexOf(old) : me.back.indexOf(null);
          if (old) {
            sendBackToGrave(side, index);
            say('旧装备「' + cards[old.id].name + '」被替换，送入' + sideName(side) + '墓地。');
          }
          me.back[index] = { ...c, faceUp: true, targetUid: monster.uid };
          say('「' + cards[monster.id].name + '」装备了「' + cards[c.id].name + '」。');
        } else {
          me.grave.push(c);
          if (c.id === 'nova') remove(other, a.target, 'spell');
          else if (c.id === 'heal') heal(side, 1000);
          else if (c.id === 'insight') draw(side, 2);
          else if (c.id === 'recall') {
            const recovered = me.grave.splice(lastGraveMonster(me), 1)[0];
            const extraMonster = cards[recovered.id].subtype === 'fusion';
            (extraMonster ? me.extra : me.hand).push(recovered);
            say(sideName(side) + '将墓地的「' + cards[recovered.id].name + '」' + (extraMonster ? '送回额外卡组。' : '加入手牌。'));
          } else if (c.id === 'eclipse') changePose(other, a.target, 'def');
          else if (c.id === 'flare') damage(other, 500, c.id);
        }
        break;
      }
      case 'pose': {
        const c = me.monsters[a.slot];
        c.poseTurn = s.turn;
        changePose(side, a.slot, c.pose === 'atk' ? 'def' : 'atk');
        break;
      }
      case 'battle':
        s.phase = 'battle';
        emit('battle', side);
        say(sideName(side) + '进入战斗阶段。');
        break;
      case 'attack': {
        const c = me.monsters[a.slot], gear = equipment(s, side, a.slot);
        const target = a.target === -1 ? null : opp.monsters[a.target];
        c.attackTurn = s.turn;
        emit('attack', side, { ...bare(c), slot: a.slot, target: a.target, targetSide: other, ...(gear ? { equipmentId: gear.id } : {}) });
        say(sideName(side) + '的「' + cards[c.id].name + '」' + (target ? '攻击「' + cards[target.id].name + '」。' : '发起直接攻击。'));
        const trapSlot = opp.back.findIndex(t => t && !t.faceUp && cards[t.id].type === 'trap' && t.id !== 'soulcall' && t.setTurn < s.turn && (t.id !== 'bulwark' || !target));
        if (trapSlot !== -1) {
          const t = opp.back[trapSlot];
          sendBackToGrave(other, trapSlot);
          emit('trap', other, { ...bare(t), slot: trapSlot, target: a.slot, targetSide: side });
          say(sideName(other) + '的「' + cards[t.id].name + '」翻开，攻击无效！');
          if (t.id === 'mirror') remove(side, a.slot, 'trap');
          else if (t.id === 'rimewire') changePose(side, a.slot, 'def');
          else if (t.id === 'bulwark') heal(other, 500);
          else if (t.id === 'cinders') damage(side, 600, t.id);
        } else if (!target) {
          const bonus = c.id === 'raptor' ? 300 : 0;
          if (bonus) say('「逐风隼」的直接攻击伤害额外增加 300。');
          damage(other, stats(s, side, a.slot).atk + bonus);
        } else {
          const diff = stats(s, side, a.slot).atk - battleValue(s, other, a.target);
          if (target.pose === 'atk') {
            if (diff >= 0) remove(other, a.target, 'battle');
            if (diff <= 0) remove(side, a.slot, 'battle');
            damage(diff < 0 ? side : other, Math.abs(diff));
          } else if (diff > 0) {
            remove(other, a.target, 'battle');
            if (c.id === 'lynx') {
              say('「暮影山猫」发动贯穿攻击。');
              damage(other, diff);
            }
          } else if (diff < 0) damage(side, -diff);
          else say('攻守数值相等，双方怪兽均保留。');
          if (diff > 0 && c.id === 'wyrm') damage(other, 400, c.id);
          if (diff < 0 && target.pose === 'atk' && target.id === 'wyrm') damage(side, 400, target.id);
        }
        break;
      }
      case 'end': {
        emit('end', side);
        s.active = other;
        s.turn++;
        s.phase = 'main';
        s.summoned = false;
        say('第 ' + s.turn + ' 回合：' + sideName(other) + '的主要阶段。');
        draw(other, 1);
        break;
      }
    }
    // 一次动作的战斗伤害和后续效果均已结算，再统一判定一次胜负。
    if (s.winner === null) {
      if (!me.lp) win(other, 'lp');
      else if (!opp.lp) win(side, 'lp');
    }
    return { ok: true, events };
  }

  // 只考虑自己手牌和场上公开信息。分数表达优先顺序，不试探/修改真实状态。
  function ai(s) {
    const legal = actions(s);
    if (!legal.length) return null;
    const side = s.active, other = 1 - side, me = s.players[side], opp = s.players[other];
    const theirs = occupied(opp.monsters), ours = occupied(me.monsters);
    const threat = Math.max(0, ...theirs.map(i => stats(s, other, i).atk));
    const strongest = Math.max(0, ...ours.map(i => stats(s, side, i).atk));
    const canBattle = s.practice || s.turn > 1;
    // 只比较改变带来的净收益：场地也会帮助对手，换装也会失去原装备。
    function value(owner, slot, n) {
      return s.players[owner].monsters[slot].pose === 'atk' ? n.atk + n.def * 0.15 : n.def + n.atk * 0.25;
    }
    function fieldDelta(owner, slots, field) {
      return slots.reduce((sum, slot) => {
        const m = s.players[owner].monsters[slot];
        const next = effective(m.id, field, equipment(s, owner, slot), m.pose);
        return sum + value(owner, slot, next) - value(owner, slot, stats(s, owner, slot));
      }, 0);
    }
    function score(a) {
      const inHand = a.uid && me.hand.find(c => c.uid === a.uid);
      if (a.type === 'revive') {
        const target = s.players[a.graveSide].grave.find(c => c.uid === a.monsterUid);
        if (target.id === 'oracle' && !me.deck.length) return -1;
        const power = effective(target.id, s.field, null, a.pose);
        const preferred = threat > power.atk && power.def > power.atk ? 'def' : 'atk';
        const benefit = target.id === 'oracle' && me.deck.length > 1 ? 6 : target.id === 'manta' && me.lp <= MAX_LP - 500 ? 4 : 0;
        return 116 + power[a.pose] / 160 + (a.pose === preferred ? 7 : 0) + benefit + (inHand ? 0 : 1);
      }
      if (a.type === 'fusion' || a.type === 'ritual') {
        const result = (a.type === 'fusion' ? me.extra : me.hand).find(c => c.uid === a.monsterUid);
        const power = effective(result.id, s.field, null, a.pose);
        let fieldLoss = 0, handLoss = 0;
        for (const uid of a.materials) {
          const i = ours.find(slot => me.monsters[slot].uid === uid);
          if (i !== undefined) fieldLoss += Math.max(stats(s, side, i).atk, battleValue(s, side, i));
          else {
            const card = cards[me.hand.find(c => c.uid === uid).id];
            handLoss += 3 + Math.max(card.atk, card.def) / 450;
          }
        }
        // 已在场的打点和装备比手牌更珍贵；不为召唤动画白白牺牲更强的战线。
        if (fieldLoss >= Math.max(power.atk, power.def) && strongest > threat) return -1;
        const preferred = threat > power.atk && power.def > power.atk ? 'def' : 'atk';
        return 131 + (a.pose === preferred ? 8 : 0) - fieldLoss / 130 - handLoss;
      }
      if (a.type === 'spell') {
        if (inHand.id === 'heal') return me.lp <= MAX_LP - 1000 ? 140 : (me.lp <= MAX_LP - 500 ? 40 : -1);
        if (inHand.id === 'insight') return me.deck.length > 2 ? 145 : -1;
        if (inHand.id === 'recall') return 119;
        if (inHand.id === 'flare') return opp.lp <= 500 ? 220 : 65;
        if (inHand.id === 'eclipse') {
          const slot = a.target, enemy = opp.monsters[slot];
          const atk = stats(s, other, slot).atk;
          const def = effective(enemy.id, s.field, equipment(s, other, slot), 'def').def;
          const opensTarget = canBattle && ours.some(i => me.monsters[i].pose === 'atk' && stats(s, side, i).atk <= atk && stats(s, side, i).atk > def);
          return opensTarget ? 97 + (atk - def) / 1000 : -1;
        }
        const subtype = cards[inHand.id].subtype;
        if (subtype === 'field') {
          const gain = fieldDelta(side, ours, inHand) - fieldDelta(other, theirs, inHand);
          return gain > 0 ? 62 + Math.min(gain / 100, 10) : -1;
        }
        if (subtype === 'equip') {
          const slot = a.target, monster = me.monsters[slot], old = equipment(s, side, slot);
          const before = stats(s, side, slot), after = effective(monster.id, s.field, inHand, monster.pose);
          const gain = value(side, slot, after) - value(side, slot, before);
          if (gain <= (old ? 200 : 0)) return -1;
          const breaksThrough = monster.pose === 'atk' && theirs.some(i => {
            const defense = battleValue(s, other, i);
            return before.atk <= defense && after.atk > defense;
          });
          return 60 + gain / 100 + (breaksThrough ? 6 : 0) - (old ? 5 : 0);
        }
        const enemy = opp.monsters[a.target], defense = battleValue(s, other, a.target);
        // 优先移除战斗难以通过的敌人；能在一次攻击中清掉时，尽量保留魔法。
        if (strongest > defense && (theirs.length > 1 || enemy.pose === 'atk') && me.hand.length < 7) return -1;
        return 105 + defense / 1000;
      }
      if (a.type === 'set') return inHand.id === 'mirror' ? 132 : inHand.id === 'bulwark' && ours.length ? 57 : 130;
      if (a.type === 'summon') {
        if (inHand.id === 'oracle' && !me.deck.length) return -1;
        const c = effective(inHand.id, s.field, null, a.pose);
        const used = a.tributes || [], lostPowers = used.map(i => stats(s, side, i).atk);
        const lost = lostPowers.reduce((sum, atk) => sum + atk, 0);
        // 已占优时不牺牲更多的有效打点；否则可集中资源突破守备。
        if (used.length && c.atk <= Math.max(...lostPowers)) return -1;
        if (used.length > 1 && strongest > threat && lost >= c.atk) return -1;
        const wantDef = threat > c.atk && c.def > c.atk;
        const benefit = inHand.id === 'oracle' && me.deck.length > 1 ? 5 : inHand.id === 'manta' && me.lp <= MAX_LP - 500 ? 4 : inHand.id === 'wyrm' ? 3 : 0;
        return 70 + (c.atk - lost * 0.74) / 150 + benefit + (a.pose === (wantDef ? 'def' : 'atk') ? 7 : 0);
      }
      if (a.type === 'pose') {
        const c = me.monsters[a.slot], n = stats(s, side, a.slot);
        const canBeat = theirs.some(i => battleValue(s, other, i) < n.atk);
        if (c.pose === 'def' && (!threat || n.atk >= threat || canBeat)) return 58;
        if (c.pose === 'atk' && threat > n.atk && n.def > n.atk && !canBeat) return 55;
        return -1;
      }
      if (a.type === 'battle') return canBattle && ours.some(i => me.monsters[i].pose === 'atk') ? 10 : -1;
      if (a.type === 'attack') {
        const id = me.monsters[a.slot].id, power = stats(s, side, a.slot).atk;
        // 已看到覆盖卡时先以最弱的攻击者试探，不读取盖卡内容。
        const caution = opp.back.some(c => c && !c.faceUp) ? -power / 65 : 0;
        if (a.target === -1) {
          const points = power + (id === 'raptor' ? 300 : 0);
          return 180 + points / 220 + caution + (points >= opp.lp ? 40 : 0);
        }
        const enemy = opp.monsters[a.target], diff = power - battleValue(s, other, a.target);
        if (diff < 0 || (diff === 0 && enemy.pose === 'def')) return -1;
        const pressure = stats(s, other, a.target).atk / 160;
        const points = (enemy.pose === 'atk' || id === 'lynx' ? diff : 0) + (id === 'wyrm' && diff > 0 ? 400 : 0);
        return (diff === 0 ? 45 : 105) + pressure - power / 1200 + caution + points / 180 + (points >= opp.lp ? 80 : 0);
      }
      return 0;
    }
    let best = legal[0], high = -Infinity;
    for (const a of legal) {
      const val = score(a);
      if (val > high) { high = val; best = a; }
    }
    return best;
  }

  return Object.freeze({ cards, deckLists, extraDeckList, create, actions, act, ai, equipment, stats });
});
