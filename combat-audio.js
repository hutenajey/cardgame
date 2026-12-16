/* Astral Duel · 自包含拟音合成器。仅在用户开启声音后才取得音频设备。 */
(() => {
  'use strict';
  let ctx = null, mixer = null, noiseBuffer = null, enabled = false, epoch = 0;
  const voices = new Set();
  const clamp = (x, lo, hi) => Math.min(hi, Math.max(lo, x));
  const finite = (x, fallback) => Number.isFinite(x) ? x : fallback;
  const lerp = (a, b, t) => a + (b - a) * t;

  function makeMixer() {
    if (mixer) return mixer.input;
    const input = ctx.createDynamicsCompressor(), output = ctx.createGain();
    input.threshold.value = -19; input.knee.value = 12; input.ratio.value = 5;
    input.attack.value = .003; input.release.value = .13; output.gain.value = .72;
    input.connect(output); output.connect(ctx.destination);
    mixer = { input, output };
    return input;
  }
  async function enable() {
    const ticket = epoch;
    if (!ctx || ctx.state === 'closed') {
      const AC = globalThis.AudioContext || globalThis.webkitAudioContext;
      if (!AC) return false;
      reset(); noiseBuffer = null; enabled = false;
      ctx = new AC();
    }
    if (ctx.state !== 'running') await ctx.resume();
    if (ticket !== epoch) return false; // 播放许可等待期间可能已再次静音。
    enabled = ctx.state === 'running';
    return enabled;
  }
  function reset() {
    // 压缩器有前瞻缓冲：同时拆下旧总线，不能只停止声源。
    if (mixer) { mixer.output.disconnect(); mixer.input.disconnect(); mixer = null; }
    for (const v of voices) {
      v.source.onended = null;
      try { v.source.stop(); } catch { /* 已自然结束，回调尚未派发。 */ }
      v.release();
    }
  }
  function mute() { ++epoch; enabled = false; reset(); }

  function noise() {
    if (!noiseBuffer) {
      noiseBuffer = ctx.createBuffer(1, Math.round(ctx.sampleRate * 1.73), ctx.sampleRate);
      const data = noiseBuffer.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    }
    return noiseBuffer;
  }

  // 一束声音由独立包络、可选共振滤波和移动声像组成；没有永久振荡器或反馈回路。
  function voice(isNoise, shape, f0, f1, at, length, volume, attack, p0, p1, q = .8, hold = 0) {
    if (length < .008) return;
    const t1 = at + length, a = Math.min(length * .8, Math.max(.002, attack));
    const source = isNoise ? ctx.createBufferSource() : ctx.createOscillator();
    const nodes = [source], amp = ctx.createGain();
    let freq;
    if (isNoise) {
      source.buffer = noise(); source.loop = true;
      const filter = ctx.createBiquadFilter(); filter.type = shape; filter.Q.value = q;
      nodes.push(filter); freq = filter.frequency;
    } else { source.type = shape; freq = source.frequency; }
    freq.setValueAtTime(f0, at); freq.exponentialRampToValueAtTime(f1, t1);
    amp.gain.setValueAtTime(0, at); amp.gain.linearRampToValueAtTime(volume, at + a);
    if (hold > 0) amp.gain.setValueAtTime(volume, Math.max(at + a, at + length * hold));
    amp.gain.exponentialRampToValueAtTime(.00004, t1 - .001); amp.gain.linearRampToValueAtTime(0, t1);
    nodes.push(amp);
    if (ctx.createStereoPanner) {
      const pan = ctx.createStereoPanner(); pan.pan.setValueAtTime(p0, at); pan.pan.linearRampToValueAtTime(p1, t1); nodes.push(pan);
    }
    nodes.slice(1).forEach((node, i) => nodes[i].connect(node)); nodes[nodes.length - 1].connect(makeMixer());
    const v = { source, release() { voices.delete(v); for (const node of nodes) node.disconnect(); } };
    voices.add(v); source.onended = v.release;
    if (isNoise) source.start(at, Math.random() * source.buffer.duration); else source.start(at);
    source.stop(t1);
  }

  // 局部乐句采用 0..1 的相对时间，攻前乐句严格截于 impact；受阻时不创建任何命中声源。
  function phrase(at, seconds, from, to) {
    const pan = u => clamp(lerp(from, to, u), -.93, .93);
    function emit(noise, shape, start, len, f, endF, vol, rise, q, spread, hold) {
      const d = Math.min(len, 1 - start);
      voice(noise, shape, f, endF, at + start * seconds, d * seconds, vol, rise * seconds,
        clamp(pan(start) + spread, -.95, .95), clamp(pan(start + d) + spread, -.95, .95), q, hold);
    }
    return {
      tone(s, l, f, end, v, shape = 'sine', rise = .009, spread = 0, hold = 0) { emit(false, shape, s, l, f, end, v, rise, 0, spread, hold); },
      air(s, l, f, end, v, type = 'bandpass', q = .8, rise = .018, spread = 0, hold = 0) { emit(true, type, s, l, f, end, v, rise, q, spread, hold); }
    };
  }
  function ring(p, at, len, hz, vol, partials, spread = 0) {
    partials.forEach(([ratio, level, decay], i) => p.tone(at, len * decay, hz * ratio * 1.007, hz * ratio, vol * level, 'sine', .006, spread + (i % 2 ? .035 : -.035)));
  }
  const glass = [[1, 1, 1], [2.68, .28, .65], [4.17, .12, .36]];
  const bronze = [[1, 1, 1], [1.52, .51, .69], [2.82, .22, .48], [4.09, .10, .25]];
  function drops(p, start, count, step, hz, vol) {
    for (let i = 0; i < count; i++) {
      const r = [1, 1.47, .82, 1.86, 1.22][i % 5];
      p.tone(start + i * step, .13, hz * r, hz * r * 1.78, vol * (1 - i / (count + 2)), 'sine', .008, i % 2 ? .15 : -.12);
    }
  }
  const attacks = {
    dragon(p, h) { // 胸腔低鸣、展开的双翼、逐渐张开的蓝金龙息。
      p.tone(0, .77, 72, 124, .16, 'triangle', .15, 0, .56);
      p.air(.04, .52, 480, 230, .41, 'lowpass', .7, .14, -.09);
      p.air(.23, .77, 440, 2350, .47, 'bandpass', .7, .24, 0, .72);
      p.tone(.36, .64, 198, 441, .063, 'triangle', .22, .08, .72);
      if (!h) return;
      h.tone(0, .87, 138, 46, .27); h.air(0, .68, 1740, 275, .48, 'lowpass');
      ring(h, .04, .92, 441, .08, glass);
    },
    knight(p, h) { // 护手一响，随即是狭窄、带金属余振的刃风。
      ring(p, .02, .33, 695, .073, bronze, -.09);
      p.air(.26, .71, 640, 3720, .48, 'bandpass', 1.45, .35, 0, .7);
      p.tone(.56, .42, 460, 1250, .055, 'triangle', .13);
      if (!h) return;
      h.air(0, .21, 3300, 720, .53, 'bandpass', .65, .004);
      ring(h, 0, .97, 532, .167, bronze); h.tone(.008, .38, 179, 72, .11, 'triangle');
    },
    golem(p, h) { // 两次沉重的机关咬合，再扬起黑曜石重拳。
      [0, .32].forEach((t, i) => { p.tone(t, .3, 120 - i * 12, 46, .19, 'triangle'); p.air(t, .24, 670, 190, .49, 'lowpass'); });
      p.air(.52, .48, 175, 630, .55, 'lowpass', 1.4, .27, 0, .75);
      if (!h) return;
      h.tone(0, .95, 114, 36, .38); h.air(0, .54, 1250, 130, .7, 'lowpass');
      [.08, .19, .34].forEach((t, i) => h.air(t, .28, 980 - 140 * i, 216, .37 - .065 * i, 'bandpass', .8, .004, i % 2 ? .18 : -.16));
    },
    serpent(p, h) { // 潮汐弯折的共振峰与海面浮泡。
      p.air(0, .65, 270, 1150, .50, 'bandpass', 2.0, .19, -.1, .64);
      p.air(.36, .64, 740, 1960, .48, 'bandpass', 1.35, .18, .09, .65);
      drops(p, .08, 4, .16, 270, .10);
      if (!h) return;
      h.air(0, .77, 2350, 490, .55, 'lowpass', .82); h.tone(0, .48, 164, 68, .15);
      drops(h, .12, 5, .14, 350, .14);
    },
    phoenix(p, h) { // 双音鸟鸣穿过两次扑翼，落点散作火星。
      p.air(0, .32, 830, 280, .41, 'lowpass', .9, .055); p.air(.33, .38, 1180, 365, .44, 'lowpass', .86, .055);
      p.tone(.14, .39, 580, 1140, .107, 'sine', .08); p.tone(.51, .46, 900, 1460, .091, 'triangle', .075);
      p.air(.66, .34, 900, 2600, .32, 'bandpass', .75, .12);
      if (!h) return;
      h.air(0, .78, 1960, 430, .59, 'lowpass', .72); h.tone(0, .5, 230, 85, .15, 'triangle');
      [.07, .19, .34, .53].forEach((t, i) => h.air(t, .085, 2400 + 166 * i, 990, .4 - i * .055, 'bandpass', 1.15, .004, i % 2 ? -.2 : .17));
    },
    wolf(p, h) { // 狼嚎的基音和泛音，在扑跃时让位给冰刃掠过的气声。
      p.tone(0, .71, 243, 459, .13, 'triangle', .135, 0, .57);
      p.tone(.035, .62, 499, 899, .052, 'sine', .16, .06, .55);
      p.air(.48, .52, 1780, 3070, .35, 'bandpass', 1.15, .20, 0, .7);
      if (!h) return;
      h.air(0, .28, 3040, 1150, .45, 'bandpass'); ring(h, 0, .90, 820, .133, glass, -.07);
      ring(h, .10, .58, 1160, .079, glass, .10); h.tone(0, .42, 156, 73, .13);
    }
  };
  // Each attack has a wind-up and a separate contact phrase; an intercepted attack never opens the latter.
  Object.assign(attacks, {
    oracle(p,h){[392,494,587].forEach((f,i)=>ring(p,.18*i,.48,f,.083,glass));if(h){ring(h,0,.88,784,.13,bronze);ring(h,.16,.72,1175,.075,glass);}},
    bastion(p,h){for(let i=0;i<3;i++){p.air(i*.27,.19,600+i*140,180,.34,'lowpass');ring(p,.07+i*.27,.19,279+i*62,.08,glass);}if(h){h.tone(0,.83,118,39,.29);ring(h,.03,.87,463,.14,glass);}},
    manta(p,h){p.air(0,.96,260,950,.35,'bandpass',2,.30);p.tone(.19,.77,530,330,.11,'sine',.23);if(h){h.tone(0,.85,330,580,.105,'sine',.13);drops(h,.08,4,.17,385,.14);}},
    raptor(p,h){p.tone(0,.42,1450,950,.09,'sine',.06);p.air(.19,.81,440,2800,.46,'highpass',.75,.24);if(h){h.air(0,.59,3800,720,.39,'bandpass',1.5);h.tone(.08,.57,1390,630,.08,'sine');}},
    lynx(p,h){[0,.34,.69].forEach((s,i)=>p.tone(s,.21,142+i*32,79,.15,'triangle'));p.air(.64,.36,620,1540,.27,'bandpass');if(h){[0,.17].forEach(s=>h.air(s,.19,2260,390,.33,'bandpass'));h.tone(.09,.81,185,69,.14,'sine');}},
    wyrm(p,h){p.tone(.04,.93,84,203,.12,'sawtooth',.31);for(let i=0;i<4;i++)p.air(i*.21,.08,1950+i*200,750,.23,'highpass');if(h){h.air(0,.27,4600,420,.53,'lowpass');h.tone(0,.89,125,35,.28);h.air(.14,.39,1700,190,.37,'lowpass');}},
    chimera(p,h){ // Frost howl on the left crosses the fire wing's downstroke on the right.
      p.tone(0,.78,185,560,.145,'triangle',.13,-.23,.54);p.tone(.12,.63,554,920,.073,'sine',.13,-.19);
      p.air(.28,.72,490,2840,.44,'bandpass',.95,.13,.2,.6);
      if(h){h.air(0,.38,2600,255,.49,'lowpass');ring(h,.04,.81,759,.10,glass,-.19);h.tone(.10,.71,155,49,.23,'triangle');}
    },
    hierophant(p,h){ // Three measured strikes of the staff; the prism answers in a fourth higher register.
      [262,392,523].forEach((f,i)=>ring(p,i*.27,.39,f,.092,bronze,(i-1)*.13));
      p.air(.59,.40,660,1860,.19,'bandpass',1.6,.15);
      if(h){ring(h,0,.93,784,.12,glass);h.tone(.04,.77,196,131,.14,'triangle',.04);ring(h,.18,.77,1046,.073,glass,.18);}
    }
  });
  const materials = {
    dragon: [126, 1250, 399, 'glass'], knight: [106, 2380, 519, 'metal'], golem: [82, 670, 127, 'stone'],
    serpent: [101, 995, 280, 'water'], phoenix: [132, 1660, 620, 'ember'], wolf: [114, 2730, 843, 'glass'],
    oracle:[130,1840,660,'metal'], bastion:[76,930,379,'glass'], manta:[93,740,305,'water'],
    raptor:[158,2230,1084,'wind'], lynx:[87,540,183,'shade'], wyrm:[136,2870,494,'storm'],
    chimera:[127,2190,759,'frostfire'], hierophant:[152,1680,523,'chant']
  };
  // 用一次性的短录音缓冲合成裂纹和碎片群，而不是为每片玻璃长期占用一个振荡器。
  const fractures = new Map();
  function fractureBuffer(full, variant) {
    const sr = Math.min(32000, ctx.sampleRate), key = `${sr}/${full}/${variant}`;
    if (fractures.has(key)) return fractures.get(key);
    const length = full ? .74 : .16, buf = ctx.createBuffer(2, Math.ceil(length * sr), sr);
    const L = buf.getChannelData(0), R = buf.getChannelData(1);
    let seed = 81731 + 811 * variant;
    const random = () => ((seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296);
    function grain(start, len, pan, sample) {
      const at = Math.floor(start * sr), count = Math.min(Math.ceil(len * sr), L.length - at);
      const a = Math.sqrt((1-pan)*.5), b = Math.sqrt((1+pan)*.5);
      for (let i=0;i<count;i++) { const v = sample(i/sr); L[at+i] += a*v; R[at+i] += b*v; }
    }
    // 先是靠拢的断裂脉冲，随后每片玻璃以不成和弦的频率振动、弹跳。
    const cracks = full ? [0,.007,.016,.032,.052,.079,.102] : [0,.008,.022];
    cracks.forEach((s,i)=>{let prev=0;const decay=.0028+random()*.0036;
      grain(s, decay*6, (random()-.5)*.38, t=>{const n=random()*2-1, hp=n-prev;prev=n;return hp*(.55/(1+i*.26))*Math.exp(-t/decay)*Math.min(1,t/.0004);});
    });
    const count=full?27:5;
    for(let i=0;i<count;i++){
      const u=i/(count-1),at=.011+(full?.57:.072)*(u**1.65)+random()*.009;
      const hz=1150+random()*1870+u*570, overtone=hz*(1.55+random()*.42),tail=.010+random()*.017;
      const gain=(.12+random()*.12)*(1-.55*u),pan=(i%2?1:-1)*(.14+random()*.72);
      const chip=(t,g)=>g*Math.min(1,t/.0008)*(Math.sin(2*Math.PI*hz*t)*Math.exp(-t/tail)+.43*Math.sin(2*Math.PI*overtone*t)*Math.exp(-1.9*t/tail));
      grain(at,tail*5,pan,t=>chip(t,gain));
      if(full&&i%3===0)grain(at+.041+random()*.052,tail*4,pan*.88,t=>chip(t,gain*.34));
    }
    fractures.set(key,buf);return buf;
  }
  function fractureHit(at, length, pan, full, level) {
    if(length<.02)return;
    const source=ctx.createBufferSource(), amp=ctx.createGain(), nodes=[source,amp];
    source.buffer=fractureBuffer(full,Math.floor(Math.random()*4));
    const rate=clamp(source.buffer.duration/length,.95,1.65),len=Math.min(length,source.buffer.duration/rate);
    source.playbackRate.value=rate; amp.gain.setValueAtTime(level,at);
    amp.gain.setValueAtTime(level,at+len*.80);amp.gain.linearRampToValueAtTime(0,at+len);
    source.connect(amp);let out=amp;if(ctx.createStereoPanner){const p=ctx.createStereoPanner();p.pan.value=pan*.65;amp.connect(p);nodes.push(p);out=p;}out.connect(makeMixer());
    const v={source,release(){voices.delete(v);for(const n of nodes)n.disconnect();}};
    voices.add(v);source.onended=v.release;source.start(at);source.stop(at+len);
  }
  function shatter(pre, hit, material) {
    const [weight, grit, pitch, type] = material;
    pre.air(.06, .94, 220, grit, .26, 'bandpass', 1.4, .53, 0, .68);
    hit.tone(0, .44, weight * 1.65, 42, .39, 'sine', .003);
    hit.tone(.012, .22, 262, 83, .16, 'triangle', .004);
    hit.air(0, .42, Math.min(3600, grit * 1.8), 248, .64, 'lowpass', .82, .004);
    for (const [i, t] of [.055, .14, .265, .42, .63].entries()) {
      const hz = pitch * [1.42, 1, 1.81, .82, 1.2][i], v = .15 / (1 + i * .33), side = (i % 2 ? 1 : -1) * (.06 + i * .06);
      if (type === 'metal' || type === 'glass') ring(hit, t, .31 / (1 + i * .18), hz, v, type === 'metal' ? bronze : glass, side);
      else if (type === 'water') { hit.tone(t, .20, hz, hz * 1.8, v, 'sine', .009, side); hit.air(t, .21, 820, 320, v * 2, 'bandpass', 1.5, .014, side); }
      else if (type === 'ember') hit.air(t, .125, hz * 3, 580, v * 3.4, 'bandpass', .9, .004, side);
      else { hit.air(t, .19, hz * 5, hz * 1.5, v * 3.5, 'lowpass', 1.3, .006, side); hit.tone(t, .14, hz, hz * .49, v * .66, 'triangle', .01, side); }
    }
  }
  function nova(p, h) { // 金色轨道鼓起，陨星啸声俯冲，最后是金属星尘。
    ring(p, 0, .49, 523, .12, bronze); p.tone(.09, .57, 265, 612, .08, 'sine', .18);
    p.air(.28, .72, 2350, 490, .53, 'bandpass', 1.4, .26, 0, .84);
    p.tone(.39, .61, 780, 95, .15, 'triangle', .17, 0, .78);
    h.tone(0, .86, 150, 42, .34); h.air(0, .52, 1900, 265, .61, 'lowpass');
    ring(h, .04, .92, 659, .11, bronze); ring(h, .23, .65, 990, .06, glass, .18);
  }
  function fountain(p, h) {
    ring(p, 0, .85, 523, .14, glass); p.air(.19, .81, 450, 1090, .3, 'bandpass', 1.7, .22, -.05, .65);
    drops(p, .23, 4, .16, 410, .092); h.air(0, .72, 1180, 530, .34, 'bandpass', 1.4, .12);
    drops(h, .03, 5, .14, 530, .13); ring(h, .21, .75, 784, .085, glass, .10);
  }
  function prism(p, h) {
    p.air(0, .98, 380, 2460, .42, 'bandpass', 1.9, .3, 0, .75); p.tone(.05, .92, 277, 554, .097, 'sine', .18, 0, .78);
    h.air(0, .19, 2700, 650, .48, 'bandpass'); ring(h, 0, .75, 622, .15, glass);
    // 分光的两侧回声分别上折和下折，不使用可能在重开后漏响的延迟器。
    h.tone(.075, .50, 740, 1180, .085, 'triangle', .02, -.34); h.tone(.13, .53, 950, 465, .078, 'sine', .018, .34);
    ring(h, .37, .62, 932, .074, glass, -.13);
  }
  const incantations={
    insight(p,h){ring(p,0,.89,440,.1,glass);[660,880].forEach((f,i)=>{h.air(i*.28,.18,1150,530,.21,'highpass');ring(h,.04+i*.28,.59,f,.09,glass);});},
    recall(p,h){p.tone(0,.95,184,366,.13,'triangle',.44);p.air(.17,.82,320,960,.22,'bandpass',1.9,.27);ring(h,0,.95,550,.11,glass);h.tone(.12,.75,275,366,.085,'sine',.12);},
    eclipse(p,h){p.tone(0,.99,340,127,.13,'sine',.26);p.tone(.18,.73,510,190,.07,'triangle',.22);h.tone(0,.8,160,95,.16);ring(h,.05,.72,279,.084,bronze);},
    flare(p,h){p.air(0,.98,190,1300,.39,'lowpass',1.1,.38);p.tone(.14,.84,76,173,.11,'triangle',.23);h.air(0,.66,2350,274,.48,'lowpass');h.tone(0,.82,145,43,.23);},
    rimewire(p,h){[0,.31,.61].forEach((t,i)=>p.tone(t,.28,410+120*i,830+220*i,.074,'triangle'));h.air(0,.23,3350,930,.32,'bandpass');[640,963].forEach((f,i)=>ring(h,i*.10,.79,f,.085,glass));},
    bulwark(p,h){p.air(0,.98,290,1010,.45,'bandpass',1.7,.26);h.air(0,.6,820,245,.33,'lowpass');drops(h,.02,3,.19,410,.10);ring(h,.32,.65,660,.087,glass);},
    cinders(p,h){[0,.19,.39].forEach(t=>p.air(t,.14,1900,580,.24,'bandpass'));p.tone(.47,.5,109,215,.10,'triangle');h.tone(0,.86,167,47,.23);[0,.12,.32].forEach(t=>h.air(t,.26,2250,520,.30,'lowpass'));}
  };
  function summon(p, h, m) {
    const [, grit, pitch, type] = m;
    if(type==='frostfire'){
      p.air(0,.37,1200,310,.37,'lowpass',.85,.09,.22);p.air(.39,.49,800,2100,.32,'bandpass',1.1,.14,-.17);
      p.tone(.19,.76,260,550,.11,'triangle',.13);h.tone(0,.71,128,48,.23,'triangle');ring(h,.07,.89,pitch,.10,glass);return;
    }
    if(type==='chant'){
      [174.6,261.6,349.2].forEach((f,i)=>p.tone(i*.12,.97-i*.12,f*.995,f,.086,'sine',.25,(i-1)*.15,.67));
      ring(h,0,.96,pitch,.125,bronze);ring(h,.17,.80,784,.095,glass,-.13);return;
    }
    p.air(0, 1, 260, Math.min(1800, grit), .34, 'bandpass', 1.25, .40, 0, .72);
    p.tone(.07, .9, 131, 262, .11, 'sine', .21, 0, .6); h.tone(0, .67, 132, 131, .14, 'triangle');
    if (type === 'stone') { h.tone(0, .78, 106, 47, .21); h.air(.03, .48, 760, 230, .43, 'lowpass'); }
    else if (type === 'water') { h.air(0, .63, 460, 1390, .34, 'bandpass', 1.55, .08); drops(h, .07, 4, .17, pitch, .12); }
    else if (type === 'ember') { h.tone(0, .63, 550, 971, .115, 'sine', .07); h.air(.13, .62, 1700, 480, .33, 'lowpass'); }
    else if(type==='wind'){p.air(.34,.66,420,1930,.22,'highpass');h.tone(0,.69,pitch,pitch*.63,.10,'sine');}
    else if(type==='shade'){p.tone(.27,.6,pitch,pitch*.65,.12,'triangle');h.air(0,.58,610,165,.29,'lowpass');}
    else if(type==='storm'){p.air(.54,.22,2600,690,.22,'highpass');h.tone(0,.76,145,54,.21);ring(h,.09,.57,pitch,.07,bronze);}
    else ring(h, .018, .94, pitch, .13, type === 'metal' ? bronze : glass);
  }
  function revival(card,quiet,light,gate,soul) {
    if(card==='soulcall'){
      // A dull latch at the trap, iron links travelling to the vault, then a low tug towards the vacant slot.
      light.tone(0,.93,139,98,quiet?.067:.115,'triangle',.18);
      gate.tone(0,.52,210,94,quiet?.056:.095,'triangle',.06);
      soul.tone(0,.87,138.6,207.7,quiet?.073:.108,'triangle',.21);
      if(quiet)return;
      ring(light,.18,.68,221,.105,bronze);ring(light,.50,.43,312,.06,bronze);
      for(const [i,t] of [0,.15,.30,.42].entries())ring(gate,t,.145,518-i*53,.088,bronze);
      gate.air(.55,.44,1160,184,.32,'lowpass',1.2,.09);gate.tone(.57,.40,99,48,.17);
      soul.air(.04,.78,240,780,.29,'bandpass',2,.24);
      [.12,.38,.61].forEach((t,i)=>ring(soul,t,.20,341-i*36,.072-i*.013,bronze));
    }else{
      // Crystal staff and wing chimes, a watery opening, then a rising two-part flute carrying the soul.
      light.tone(0,.93,523,659,quiet?.073:.10,'sine',.10);
      gate.tone(0,.66,392,587,quiet?.057:.097,'sine',.20);
      soul.tone(0,.88,523,784,quiet?.078:.108,'sine',.22);
      if(quiet)return;
      ring(light,.09,.79,784,.088,glass);ring(light,.43,.51,988,.07,glass);
      gate.air(.08,.51,460,1460,.28,'bandpass',1.8,.17);drops(gate,.58,3,.12,370,.085);
      ring(gate,.60,.39,659,.082,glass);
      soul.tone(.11,.83,659,988,.072,'sine',.21);ring(soul,.61,.37,1046,.08,glass);
    }
  }
  // 时长与触点默认值，调用方可直接用镜头表中的毫秒值覆盖。
  const cues = Object.freeze({ fusion:[2300,.72], ritual:[2800,.68], attack: [920, .59], destroy: [800, .10], spell: [1060, .56], trap: [830, .31], summon: [850, .48], pose: [900, .60], heal: [430, 0], set: [260, 0], damage: [340, 0], tribute: [520, 0], battle: [440, 0], win: [1340, 0] });
  function play(kind, { cardId, equipmentId, pose, x, gx, tx, graveSide, graveAt, soulAt, impact, duration, blocked, reduced, materials:offers } = {}) {
    if (!enabled || ctx.state !== 'running' || (kind!=='revive'&&!Object.hasOwn(cues, kind))) return;
    const quiet=reduced===true||!!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if(kind==='revive'){
      const clock=globalThis.ArenaFX?.timing('revive',cardId,quiet);if(!clock)return;
      const ms=clamp(finite(duration,clock.duration),25,8000),now=ctx.currentTime;
      const gate=clamp(finite(graveAt,ms*clock.graveAt/clock.duration),0,ms),soul=clamp(finite(soulAt,ms*clock.soulAt/clock.duration),gate,ms);
      const pan=(v,alt)=>(clamp(finite(v,alt),0,1)-.5)*1.55,src=pan(x,.5),grave=pan(gx,graveSide===1?.82:.18),dst=pan(tx,.5);
      revival(cardId,quiet,phrase(now,gate/1000,src,src),phrase(now+gate/1000,(soul-gate)/1000,src,grave),phrase(now+soul/1000,(ms-soul)/1000,grave,dst));return;
    }
    const [ms, ratio] = cues[kind], len = clamp(finite(duration, ms) / 1000, .025, 8);
    const touch = clamp(finite(impact, len * ratio * 1000) / 1000, 0, len), now = ctx.currentTime;
    const pos = n => (clamp(n, 0, 1) - .5) * 1.55;
    const from = pos(finite(x, .5)), to = pos(finite(tx, finite(x, .5)));
    const destination=kind==='trap'&&cardId==='bulwark'?from:to;
    const p = phrase(now, touch, from, destination), h = phrase(now + touch, len - touch, destination, destination);
    const all = phrase(now, len, from, to);
    const mat = Object.hasOwn(materials, cardId) ? materials[cardId] : materials.dragon;
    const newer=Object.hasOwn(incantations,cardId)||['oracle','bastion','manta','raptor','lynx','wyrm','chimera','hierophant'].includes(cardId);
    if(kind==='fusion'){
      if(quiet){p.tone(0,.8,262,330,.073,'sine',.1,-.12);p.tone(.12,.68,494,392,.067,'sine',.1,.12);h.tone(0,.91,523,523,.095,'sine',.07);}
      else{ring(p,0,.41,330,.10,glass,-.30);ring(p,.09,.42,494,.10,bronze,.30);
        p.tone(.34,.66,262,587,.13,'triangle',.25,-.24,.77);p.tone(.34,.66,988,587,.085,'sine',.26,.24,.77);
        h.air(0,.70,2650,270,.43,'lowpass');h.tone(0,.93,154,55,.22);ring(h,.08,.88,784,.10,glass);}
      return;
    }
    if(kind==='ritual'){
      ring(all,0,quiet?.22:.33,220,quiet?.052:.098,quiet?[[1,1,1]]:bronze);
      const count=clamp(Array.isArray(offers)?offers.length:2,1,7);for(let i=0;i<count;i++){const f=[349,392,440,494,523,587,659][i];all.tone(.29+i*.25/count,.16,f*1.5,f,(quiet?.053:.094)/Math.sqrt(count), 'sine',.035,(i-(count-1)/2)*.1);}
      if(!quiet){p.air(.77,.23,390,1460,.27,'bandpass',1.7,.12);h.tone(0,.95,175,350,.105,'triangle',.20);}
      h.tone(0,.94,523,quiet?523:659,quiet?.085:.115,'sine',.15);return;
    }
    if(newer&&quiet&&['attack','pose','summon','trap','spell'].includes(kind)){
      // One brief cue per end of the action instead of compressing dense particle sounds into 260 ms.
      const notes={insight:660,recall:366,eclipse:174,flare:208,rimewire:963,bulwark:415,cinders:246},f=Object.hasOwn(notes,cardId)?notes[cardId]:mat[2];
      p.tone(0,.76,f*.82,f,.064,'sine',.15);
      if(kind!=='attack'||!blocked){const end=kind==='pose'&&pose==='def'?f*.65:f,fall=cardId==='flare'||cardId==='cinders';
        h.tone(0,.88,end,end*(fall?.52:1.12),.083,cardId==='bastion'||cardId==='flare'?'triangle':'sine',.045);
        if(kind==='attack'&&(equipmentId==='sunblade'||equipmentId==='frostguard'))h.tone(.13,.59,equipmentId==='sunblade'?535:942,end*1.38,.035,'sine');
      }
      return;
    }
    if (kind === 'destroy') fractureHit(now+touch, len-touch, to, true, .87);
    else if ((kind === 'trap' && !newer) || (kind === 'spell' && cardId === 'nova') || (kind === 'attack' && !blocked)) {
      fractureHit(now+touch, len-touch, to, false, kind==='trap' ? .69 : kind==='spell' ? .51 : .30);
    }
    switch (kind) {
      case 'attack':
        (Object.hasOwn(attacks, cardId) ? attacks[cardId] : attacks.knight)(p, blocked ? null : h);
        if(newer&&!blocked){if(equipmentId==='sunblade'){h.air(.03,.38,1600,260,.22,'lowpass');ring(h,.09,.48,535,.055,bronze);}
          else if(equipmentId==='frostguard')ring(h,.07,.72,942,.073,glass);}
        break;
      case 'destroy': shatter(p, h, mat); break;
      case 'spell':
        if(Object.hasOwn(incantations,cardId))incantations[cardId](p,h);
        else if(cardId==='solar'){p.air(0,1,120,960,.39,'lowpass',.8,.32);h.tone(0,.82,135,59,.2);ring(h,.08,.75,330,.10,bronze);}
        else if(cardId==='glacier'){p.air(0,.96,410,1900,.32,'bandpass',1.3,.27);[554,831,1176].forEach((f,i)=>ring(h,i*.14,.63,f,.07,glass,(i-1)*.25));}
        else if(cardId==='sunblade'){p.air(.03,.92,540,2380,.28,'bandpass');ring(h,0,.82,535,.14,bronze);}
        else if(cardId==='frostguard'){ring(p,.12,.73,695,.09,glass);h.tone(0,.42,193,77,.13,'triangle');ring(h,.04,.88,942,.10,glass);}
        else (cardId === 'heal' ? fountain : nova)(p,h);
        break;
      case 'trap': (Object.hasOwn(incantations,cardId)?incantations[cardId]:prism)(p,h); break;
      case 'summon': summon(p, h, mat); break;
      case 'pose': {
        const guard=pose==='def',f=mat[2];
        p.air(.03,.93,guard?1550:310,guard?380:2150,.23,'bandpass',1.35,.22);
        h.tone(0,.52,guard?150:200,guard?62:310,.13,'triangle');
        ring(h,.03,.79,guard?f*.70:f*1.32,.085,guard?glass:bronze);break;
      }
      case 'set': all.air(0, .53, 1700, 570, .34, 'bandpass'); all.tone(.28, .57, 152, 94, .14, 'triangle'); break;
      case 'heal': [659, 784, 988].forEach((f, i) => all.tone(i * .15, .66, f, f, .09, 'sine', .04)); break;
      case 'damage': all.tone(0, .9, 108, 48, .22, 'triangle'); all.air(0, .32, 760, 230, .35, 'lowpass'); break;
      case 'tribute': all.air(0, .85, 1430, 330, .31, 'bandpass', 1.15, .12); all.tone(.12, .88, 415, 174, .12, 'sine', .14); break;
      case 'battle': [196, 294].forEach((f, i) => ring(all, i * .31, .64, f, .13, bronze)); break;
      case 'win': [392, 494, 587, 784].forEach((f, i) => { ring(all, i * .135, .52, f, .115, glass, (i - 1.5) * .1); }); all.tone(.39, .60, 196, 196, .11, 'triangle', .065); break;
    }
  }
  globalThis.DuelAudio = Object.freeze({ enable, mute, reset, play, get enabled() { return enabled && ctx?.state === 'running'; } });
})();
