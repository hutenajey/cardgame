/* Eclipse Atlas: an illustrated horizon, a world-projected bronze astrolabe and optical duel effects. */
(() => {
  'use strict';
  const TAU = Math.PI * 2, W = 1000, H = 550;
  const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
  const mix = (a, b, t) => a + (b - a) * t;
  const smooth = t => t * t * (3 - 2 * t);
  function rng(seed) {
    return () => {
      let t = seed += 0x6d2b79f5;
      t = Math.imul(t ^ t >>> 15, t | 1);
      t ^= t + Math.imul(t ^ t >>> 7, t | 61);
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }
  const point = (x, y, r, a, squash = 1) => [x + r * Math.cos(a), y + r * Math.sin(a) * squash];
  function path(c, pts, closed = false) {
    c.beginPath(); c.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) c.lineTo(pts[i][0], pts[i][1]);
    if (closed) c.closePath();
  }
  function poly(c, pts, fill, outline, width = 1) {
    path(c, pts, true);
    if (fill) { c.fillStyle = fill; c.fill(); }
    if (outline) { c.strokeStyle = outline; c.lineWidth = width; c.stroke(); }
  }
  function line(c, pts, color, width = 1) {
    path(c, pts); c.lineWidth = width; c.strokeStyle = color; c.stroke();
  }
  function gradient(c, x, y, xx, yy, ...stops) {
    const g = c.createLinearGradient(x, y, xx, yy);
    for (let i = 0; i < stops.length; i += 2) g.addColorStop(stops[i], stops[i + 1]);
    return g;
  }
  function glow(c, x, y, rx, ry, center, mid = 'transparent') {
    c.save(); c.translate(x, y); c.scale(rx, ry);
    const g = c.createRadialGradient(0, 0, 0, 0, 0, 1);
    g.addColorStop(0, center); g.addColorStop(.32, mid); g.addColorStop(1, 'transparent');
    c.fillStyle = g; c.fillRect(-1, -1, 2, 2); c.restore();
  }
  function star(c, x, y, r, color, angle = 0, squash = 1) {
    const pts = [];
    for (let i = 0; i < 8; i++) pts.push(point(x, y, i % 2 ? r * .16 : r, angle + i * Math.PI / 4, squash));
    poly(c, pts, color);
  }
  function ellipse(c, x, y, rx, ry, color, width = 1, start = 0, end = TAU) {
    c.beginPath(); c.ellipse(x, y, Math.max(.01, rx), Math.max(.01, ry), 0, start, end);
    c.lineWidth = width; c.strokeStyle = color; c.stroke();
  }
  function offscreen(w, h) {
    if (typeof OffscreenCanvas === 'function') return new OffscreenCanvas(w, h);
    const el = document.createElement('canvas'); el.width = w; el.height = h; return el;
  }

  // A warped fractal dust lane, rather than a stack of circular gradients.
  let skyPlate;
  function nebula() {
    if (skyPlate) return skyPlate;
    const cw = 520, ch = 206, plate = offscreen(cw, ch), c = plate.getContext('2d');
    const rand = rng(71053), noise = new Float32Array(128 * 128);
    for (let i = 0; i < noise.length; i++) noise[i] = rand();
    function n(x, y) {
      const ix = Math.floor(x), iy = Math.floor(y), a = smooth(x - ix), b = smooth(y - iy);
      const i = ix & 127, j = (iy & 127) << 7, ii = (ix + 1) & 127, jj = ((iy + 1) & 127) << 7;
      return mix(mix(noise[i + j], noise[ii + j], a), mix(noise[i + jj], noise[ii + jj], a), b);
    }
    function fb(x, y) {
      return .53*n(x,y) + .27*n(1.91*x+.41*y+21, 1.91*y-.41*x+15) + .135*n(3.58*x+1.60*y+82, 3.58*y-1.60*x+60) + .065*n(7*x+4.2*y, 7*y-4.2*x+28);
    }
    const img = c.createImageData(cw, ch), buf = img.data;
    for (let yy = 0, j = 0; yy < ch; yy++) {
      const y = yy / ch;
      for (let xx = 0; xx < cw; xx++, j += 4) {
        const x = xx / cw, w = fb(x*6+43, y*3+9), sw = fb(x*5+31, y*3+70);
        const drift = y - (.68 - x*.90 + .075*Math.sin(7*x+.5)) + (w-.5)*.45;
        const lane = Math.exp(-drift*drift*26), fine = fb(x*17+sw*3, y*8+w*4);
        const dust = Math.max(0, (fine-.27) * 1.92) * lane;
        const ridge = Math.pow(Math.max(0, 1-Math.abs(drift+(fine-.5)*.16)*12), 2) * (.14+.86*fine);
        const violet = smooth(clamp((x-.29)*2.2 + .35*sw));
        const horizon = Math.exp(-Math.pow((y-.72)*5, 2))*(.4+.6*w);
        const light = dust * (.47+.53*sw), grain = (rand()-.5)*2.4;
        buf[j]   = 8 + y*6 + 17*horizon + light*(16+44*violet) + ridge*(10+24*violet) + grain;
        buf[j+1] = 12 + y*8 + 26*horizon + light*(45-15*violet) + ridge*(23-8*violet) + grain;
        buf[j+2] = 33 + y*15 + 40*horizon + light*(71+16*violet) + ridge*37 + grain;
        buf[j+3] = 255;
      }
    }
    c.putImageData(img,0,0); skyPlate = plate; return plate;
  }
  // Keep references only while the single local plate is loading. A preview may close or
  // change its field meanwhile; redraw only mounted canvases, with their latest field ID.
  const skies=new Map(), waitingForHorizon=new Map();
  let horizon=null, horizonState='idle';
  function requestHorizon(canvas,id){
    if(horizonState==='ready'||horizonState==='failed'||typeof Image!=='function')return;
    waitingForHorizon.set(canvas,id);if(horizonState==='loading')return;
    horizonState='loading';const image=new Image();image.decoding='async';
    function settle(ok){
      if(horizonState!=='loading')return;
      horizonState=ok?'ready':'failed';image.onload=image.onerror=null;
      if(ok){horizon=image;skies.clear();}
      const targets=[...waitingForHorizon];waitingForHorizon.clear();
      if(ok)for(const [el,field] of targets)if(el.isConnected&&el.width&&el.height)backdrop(el,field);
    }
    image.onload=()=>{if(typeof image.decode==='function')image.decode().then(()=>settle(true),()=>settle(false));else settle(true);};
    image.onerror=()=>settle(false);image.src='generated-images/星蚀天幕.png';
  }
  const isField=id=>id==='solar'||id==='glacier';
  function sunWheel(c,x,y,r,turn=0){
    glow(c,x,y,3.4*r,2.8*r,'#ffc16eab','#ef702e44');
    for(let i=0;i<16;i++){
      const a=turn+i*TAU/16;
      poly(c,[point(x,y,r*1.10,a-.055),point(x,y,r*(i%2?1.39:1.59),a+.055),point(x,y,r*1.10,a+.065)],i%2?'#ffc374a8':'#ffe2a9cc');
    }
    ellipse(c,x,y,r*1.25,r*1.25,'#ffd896a8',r*.04);ellipse(c,x,y,r*.97,r*.97,'#fff1b4',r*.11);
    disk(c,x,y,r*.84,gradient(c,x-r*.46,y-r,x+r*.46,y+r,0,'#fff5bb',.52,'#ffcb66',1,'#f07c35'));
    for(let i=0;i<3;i++)ellipse(c,x,y,r*(.45+i*.18),r*(.40+i*.18),'#fff2bb93',Math.max(.6,r*.028),i*1.94+turn,i*1.94+turn+1.35);
  }
  function gradeSky(c,id){
    const x=W*.701,y=H*.128,r=40;
    if(id==='solar'){
      c.fillStyle=gradient(c,0,0,W*.4,H,0,'#84432163',.52,'#f4a74b44',1,'#37281b85');c.fillRect(0,0,W,H);
      disk(c,x,y,r*.92,gradient(c,x-r,y-r,x+r,y+r,0,'#fff0ab',.32,'#edbd71',.68,'#d78f49',1,'#874b30'));
      ellipse(c,x,y,r,r*.96,'#ffdda596',1.5);ellipse(c,x,y,r*1.14,r*1.095,'#ffdb9287',.8,-2.82,-.51);
    }else if(id==='glacier'){
      c.fillStyle=gradient(c,0,0,W,H,0,'#11384e96',.44,'#24647c70',.73,'#4a99896b',1,'#14364188');c.fillRect(0,0,W,H);
      for(let i=0;i<3;i++){
        const edge=strip(t=>[W*t,78+22*i+16*Math.cos(t*7+i)+18*Math.sin(t*12+i*.7)],0,1,64);
        const top=edge.map(([xx,yy])=>[xx+24,yy-70]);poly(c,top.concat(edge.slice().reverse()),gradient(c,0,0,0,154,0,'#6fb3b300',.55,'#9de6d714',1,'#a3dbd643'));line(c,edge,'#b7e8dc54',.7);
      }
      ellipse(c,x,y,r*1.05,r*1.01,'#e0f2e9c2',1.2,2.9,5.5);
    }
  }
  function sky(c,fieldId) {
    if(horizon){c.drawImage(horizon,0,0,W,H);gradeSky(c,fieldId);return;}
    const rand = rng(81271);
    c.fillStyle = gradient(c,0,0,0,H,0,'#080e27',.49,'#172a45',.72,'#0a182e',1,'#030919'); c.fillRect(0,0,W,H);
    c.drawImage(nebula(),0,0,W,324);
    c.fillStyle=gradient(c,0,252,0,325,0,'#12203b00',1,'#12203b');c.fillRect(0,252,W,73);
    const palette = ['#b0d6ef','#b9b4f7','#83bbf5','#f7d3ae','#dbedfc'];
    for (let i = 0; i < 1040; i++) {
      const x = rand()*W, y = rand()*263, size = .32+Math.pow(rand(),4)*1.22;
      c.globalAlpha = (.22+rand()*.72) * (1-clamp((y-158)/138)*.75);
      c.fillStyle = palette[(rand()*palette.length)|0]; c.beginPath(); c.arc(x,y,size*.72,0,TAU); c.fill();
      if (size > 1.49 && y < 169) star(c,x,y,size*2.45,'#c0dcf6',0,1.26);
    }
    c.globalAlpha = 1;
    // Tiny stellar associations, far away from the playing surface.
    const clusters = [[[116,44],[139,60],[169,48],[185,68],[212,56]],[[789,40],[804,57],[828,49],[847,62]],[[375,39],[396,28],[411,39],[436,30]]];
    for (const pts of clusters) {
      line(c,pts,'#9cb6e13d',.56);
      for (const [x,y] of pts) { glow(c,x,y,3.5,3.5,'#e7efffe6','#9cc9e144'); c.fillStyle='#cbdff5'; c.fillRect(x-.64,y-.64,1.28,1.28); }
    }
    // An occulted sun, engraved horizon arcs and distant ridges remain fully offline.
    glow(c,701,70,106,99,'#f2c78c70','#c69a632b');disk(c,701,70,38,'#c6a482');
    disk(c,702.7,68.8,37,gradient(c,678,39,727,98,0,'#151d24',1,'#34434b'));
    ellipse(c,499,250,480,380,'#bc956152',3);ellipse(c,499,250,492,390,'#a88b6266',1.2);
    // Successive cut-paper mountain ranges, scattered lit faces near the horizon.
    function mountains(yBase, amp, fill, facet, step, seed) {
      const rr = rng(seed), pts = [];
      for (let x=-70; x<1090;) {
        const xnorm=x/W, valley=30*Math.exp(-Math.pow((xnorm-.52)*3.6,2));
        pts.push([x, yBase+valley-(.35+.65*rr())*amp+Math.sin(x*.018)*9]); x += step*(.48+rr());
      }
      poly(c,[...pts,[1110,355],[-80,355]],fill);
      for(let i=1;i<pts.length-1;i++) {
        const p=pts[i], a=pts[i-1], b=pts[i+1];
        if(p[1]<a[1] && p[1]<b[1]) {
          const q=[p[0]+(b[0]-p[0])*(.1+rr()*.38),Math.max(b[1],p[1])+11+rr()*17];
          poly(c,[p,[b[0]*.32+p[0]*.68,p[1]*.68+b[1]*.32],q,[p[0]-3,p[1]+6]],facet);
          line(c,[a,p,[p[0]+(b[0]-p[0])*.24,mix(p[1],b[1],.24)]],'#8da0dd26',.65);
        }
      }
    }
    mountains(203,79,'#3d4670','#7076a24d',29,74);
    mountains(221,62,'#293956','#485d804d',41,36);
    mountains(246,47,'#1c2a46','#52648b38',39,153);
    c.fillStyle=gradient(c,0,232,0,H,0,'#15284200',.25,'#101f34de',.39,'#091629',1,'#091428');c.fillRect(0,232,W,H-232);
    glow(c,511,205,465,44,'#7f9acb34','#7595b728');gradeSky(c,fieldId);
  }
  // Screen x/y are only obtained after projection. Horizontal stone UVs, creatures and
  // card bases use the same world plane; authored tier heights are in hundredths of a unit.
  const TEX=1024,extent=1.55, texUnit=TEX/(2*extent);
  const fieldStones=new Map();
  function deckPoint(u,v,h=0) {
    const p=ArenaCamera.project(u,v,h/350);return [p.x*W,p.y*H];
  }
  // A true circular, faceted instrument drum; every reserve at (±.56,±.77) fits inside.
  const rim=Array.from({length:48},(_,i)=>point(0,0,1.145,i*TAU/48));
  function stage(c,fieldId) {
    // Stepped load-bearing drum: face breaks, struts, gilded lips, recessed illuminated gutters.
    function tier(s0,h0,s1,h1,colors,detail) {
      const a=rim.map(([u,v])=>deckPoint(u*s0,v*s0,h0));
      const b=rim.map(([u,v])=>deckPoint(u*s1,v*s1,h1));
      poly(c,b,colors[0]);
      for(let i=0;i<a.length;i++) {
        const j=(i+1)%a.length;if(b[j][0]>b[i][0]+1) continue;
        const top=b[i],next=b[j],bot=a[i],other=a[j];
        const tone=colors[i%colors.length];
        poly(c,[top,next,other,bot],gradient(c,top[0],top[1],bot[0]+.1,bot[1],0,tone,1,colors[(i+1)%colors.length]));
        line(c,[top,next],i%5===0?'#edd5a38e':'#d6bc924d',.95);
        if(!detail)continue;
        const lp=(p,q,t)=>[mix(p[0],q[0],t),mix(p[1],q[1],t)];
        const at=(u,v)=>lp(lp(top,next,u),lp(bot,other,u),v);
        if(Math.abs(top[0]-next[0])<4)continue;
        poly(c,[at(.10,.19),at(.87,.19),at(.87,.82),at(.10,.82)],'#192020');line(c,[at(.12,.82),at(.87,.82)],'#bfa77d98',.85);
        if(i%4===0){for(const f of [.21,.77]){const p=at(f,.5);disk(c,...p,1.65,'#090e10');disk(c,p[0],p[1]-.4,.92,'#d6be8d');}}
        else for(let j=0;j<3;j++){const u=.19+j*.205;line(c,[at(u,.68),at(u+.11,.32)],'#706047',1.8);}
        line(c,[bot,top],'#100e0c85',1.2);
      }
    }
    tier(.912,-47,.968,-36,['#191b19','#282820','#151a18','#3a3428'],false);
    tier(.968,-36,.993,-30,['#514738','#7a6950','#3d3931','#5d503b'],false);
    tier(.988,-30,1.009,-12,['#524939','#685841','#504b3b','#756548'],true);
    tier(1.009,-12,1.013,-8,['#ae9467','#64523e','#b59b70','#78654b'],false);
    tier(1.013,-8,1,-2,['#1c2627','#49504a','#303830','#5a5747'],false);
    tier(1,-2,1,0,['#c5ad80','#867051','#c6b28a','#99805a'],false);
    const surface=rim.map(([u,v])=>deckPoint(u,v));
    // Undercoat the entire polygon (not a fixed screen rectangle). The top never opens up
    // when viewed from above, including along the fractional canvas-pixel clip boundary.
    poly(c,surface,'#40546b');
    c.save();path(c,surface,true);c.clip();textureDeck(c,surface,fieldId);c.restore();
    fittings(c,fieldId);
  }
  // Raised objects stay below figurines: a convex spindle and two brass transit sights,
  // placed between rows. Their world-space hoops are edge-on at the appropriate yaw.
  function fittings(c,id){
    const metal=id==='glacier'?'#bad3c6':id==='solar'?'#d2aa73':'#bfab85';
    const order=[-1,0,1].sort((a,b)=>ArenaCamera.project(a*.95,0).depth-ArenaCamera.project(b*.95,0).depth);
    for(const s of order){
      const u=s*.95,to=(x,z,h)=>deckPoint(u+x,z,h*350),loop=(r,h,n=16)=>Array.from({length:n},(_,i)=>to(r*Math.cos(i*TAU/n),r*Math.sin(i*TAU/n),h));
      const size=s?.064:.075,lower=loop(size,0),top=loop(size*.91,.016);
      poly(c,lower,'#191f1d');for(let j=0;j<top.length;j++){const k=(j+1)%top.length;if(top[k][0]<top[j][0])poly(c,[lower[j],lower[k],top[k],top[j]],j%3?'#5b513e':'#84765a');}poly(c,top,'#5c5c4c',metal,.85);
      if(!s){
        const p=to(0,0,.022),e=to(.063,0,.022),f=to(0,.063,.022),rad=Math.max(3,Math.hypot(e[0]-p[0],f[0]-p[0]));
        const glass=gradient(c,p[0]-rad,p[1]-rad*.4,p[0]+rad,p[1]+rad*.3,0,id==='solar'?'#c6a064':'#93aca2',.33,id==='solar'?'#baa47a':'#59766d',.63,'#334d48',1,'#152c2b');
        poly(c,loop(.060,.024,22),glass);line(c,strip(v=>to(.048*Math.cos(v),.048*Math.sin(v),.025),3.7,5.45,10),metal,.9);
        if(id==='solar'||id==='glacier'){const arms=id==='solar'?8:6;for(let i=0;i<arms;i++){const a=i*TAU/arms,r=id==='solar'?.021:0;line(c,[to(r*Math.cos(a),r*Math.sin(a),.026),to(.037*Math.cos(a),.037*Math.sin(a),.026)],'#e2d7b5',1.0);}}
        else{poly(c,loop(.031,.027,18),'#d3ba87');poly(c,loop(.027,.028,18).map(([x,y])=>[x+rad*.11,y-.35]),'#293f3c');}
      }else{
        const a=s*.50,hoop=t=>to(.052*Math.cos(t)*Math.cos(a),.052*Math.cos(t)*Math.sin(a),.019+.067*Math.sin(t));
        const pts=strip(hoop,0,Math.PI,20);line(c,pts,'#39372c',3.3);line(c,pts,metal,1.7);
        line(c,[to(-.066*s,-.021,.026),to(.064*s,.022,.039)],'#e5c598',1.55);
        const p=to(0,0,.086);disk(c,...p,1.45,'#d9c498');
      }
    }
  }
  // All engraving is painted once in ground UVs. Clipped metal laminations, stamped
  // graduations, mineral veins and the twelve sockets remain attached during free orbit.
  function fieldStone(id){
    const key=isField(id)?id:'eclipse';if(fieldStones.has(key))return fieldStones.get(key);
    const plate=offscreen(TEX,TEX),c=plate.getContext('2d'),o=TEX/2,R=texUnit,rand=rng(43228);
    const solar=key==='solar',ice=key==='glacier';
    const gem=solar?'#e5a25e':ice?'#a7dcd9':'#7da79f',bronze=gradient(c,90,120,915,820,0,'#776348',.17,'#c7ad7a',.39,'#78664a',.55,'#b3a178',.74,'#65513d',1,'#9f8b67');
    const arc=(r,color,w,a=0,b=TAU)=>ellipse(c,o,o,R*r,R*r,color,w,a,b);
    const at=(r,a)=>point(o,o,R*r,a),uv=(u,v)=>[o+u*R,o+v*R];
    function rivet(x,y,r){disk(c,x,y+.65,r+.55,'#17201e');disk(c,x,y,r,bronze);line(c,[[x-r*.57,y+r*.38],[x+r*.57,y-r*.38]],'#423e34',Math.max(.6,r*.26));}
    function facetBox(x,y,w,h,cut){return [[x-w+cut,y-h],[x+w-cut,y-h],[x+w,y-h+cut],[x+w,y+h-cut],[x+w-cut,y+h],[x-w+cut,y+h],[x-w,y+h-cut],[x-w,y-h+cut]];}
    c.save();c.lineJoin='round';c.lineCap='butt';
    c.fillStyle=gradient(c,90,60,894,948,0,ice?'#5a757b':solar?'#625447':'#485c59',.31,ice?'#3b5b65':solar?'#423a31':'#344847',.58,ice?'#293f49':solar?'#282c2a':'#253638',1,'#182423');c.fillRect(0,0,TEX,TEX);
    // Individually cut basalt sectors, with sparse diagonal cleavage and inclusions.
    for(let band=0;band<3;band++)for(let i=0,n=12+band*4;i<n;i++){
      const a=TAU*(i+band*.31)/n,b=a+TAU/n,r=.18+band*.31;
      const pts=[...strip(t=>at(r+.31,mix(a,b,t)),0,1,8),...strip(t=>at(r,mix(b,a,t)),0,1,7)];
      poly(c,pts,i%4===0?'#c0d4c90c':i%3?'#071c1a0d':'#0a10121c','#091a1840',.9);
    }
    for(let i=0;i<88;i++){
      const x=148+rand()*752,y=122+rand()*753,l=8+rand()*76,pts=[[x,y],[x-l*.29,y+l*.12],[x-l*.48,y+l*.10],[x-l*.66,y+l*.32],[x-l,y+l*.41]];
      line(c,pts,i%4?'#b2c5b322':'#0c171d65',.6+rand()*1.10);
      if(i%4===0){line(c,pts.slice(1,4).map(([a,b])=>[a,b-.8]),'#b3c9ba3a',.85);line(c,[pts[2],[pts[2][0]-l*.09,pts[2][1]-l*.07]],'#9cae9c2c',.72);}
    }
    for(let i=0;i<3800;i++){c.fillStyle=i%3?'#c1c9b61c':'#090e102b';c.fillRect(rand()*TEX,rand()*TEX,.6+rand()*1.4,.55+rand()*.8);}
    // The hour ring is a solid bronze chapter plate with a dark gear channel below it.
    arc(1.098,'#131b1b',R*.095);arc(1.105,bronze,R*.062);arc(1.136,'#dbc395',1.4);arc(1.072,'#242820',2);
    arc(1.053,'#30392f',R*.031);arc(1.035,'#b59c6e',2.2);arc(1.021,'#080e0c',2);
    for(let i=0;i<144;i++){
      const a=i*TAU/144,major=i%12===0,half=i%3===0;
      line(c,[at(1.128,a),at(major?1.088:half?1.102:1.114,a)],'#433b2d',major?2.8:half?1.6:.9);
      if(i%2===0)line(c,[at(1.064,a),at(1.043,a+.009)],'#817657',2.6);
      if(i%12===6){const [x,y]=at(1.10,a);rivet(x,y,2.35);}
    }
    c.textAlign='center';c.textBaseline='middle';c.font='bold 10px Georgia, serif';
    const hours=['XII','I','II','III','IV','V','VI','VII','VIII','IX','X','XI'];
    for(let i=0;i<12;i++){const a=i*TAU/12-Math.PI/2,p=at(1.092,a);c.save();c.translate(...p);c.rotate(a+Math.PI/2);c.fillStyle='#352e23';c.fillText(hours[i],0,0);c.restore();}
    // A copper ecliptic belt, meridians, and an eccentric silver orbit cut across the map.
    for(const [r,width,col] of [[.965,1.2,'#b9ad7a9c'],[.891,4.1,'#192824'],[.89,1.35,bronze],[.642,1.3,'#c4b58680'],[.623,2.2,'#172422'],[.353,1.05,'#a698739e']])arc(r,col,width);
    c.save();c.translate(o,o);c.rotate(-.37);ellipse(c,0,0,.987*R,.326*R,'#18221f',6);ellipse(c,0,-.4,.987*R,.326*R,bronze,2.9);ellipse(c,0,0,.964*R,.304*R,'#b0bdb264',.9);c.restore();
    for(let i=0;i<36;i++){const a=i*TAU/36;line(c,[at(.96,a),at(i%3?.943:.921,a)],'#b9aa828f',i%3?.95:1.6);}
    for(let i=0;i<8;i++){const a=i*TAU/8;line(c,[at(.15,a),at(.965,a)],'#c8c2a926',1);}
    // Engraved star charts are confined to the meridian and outer flanks, not the sockets.
    for(const [u,v] of [[-.72,0],[.72,0],[-.32,-.55],[.32,.55],[-.35,.56],[.35,-.55]]){
      const [x,y]=uv(u,v),pts=Array.from({length:5},(_,i)=>[x-24+i*11,y+(rand()-.5)*12]);line(c,pts,'#cdd4b255',.85);
      pts.forEach(([px,py],i)=>i===2?star(c,px,py,3.55,'#d6c59e',.2):disk(c,px,py,1.4,'#a7b6a5'));
    }
    for(const side of [0,1])for(let i=0;i<3;i++)for(const back of [false,true]){
      const v=(side?-1:1)*(back?.77:.35),[x,y]=uv((i-1)*.56,v),w=(back?.136:.202)*R,h=(back?.122:.159)*R,k=back?6.5:12;
      const casing=facetBox(x,y,w,h,k),bed=facetBox(x,y,w-5.1,h-5.1,k*.82);
      poly(c,casing.map(([u,v])=>[u,v+3.2]),'#111918');poly(c,casing,bronze,'#161f1d',1.8);
      poly(c,bed,gradient(c,x-w,y-h,x+w,y+h,0,ice?'#3b6065':solar?'#3d3d31':'#304744',.38,'#222e2b',.72,'#182524',1,'#3a4540'),'#c0aa7e9e',.95);
      const rails=facetBox(x,y,w-9.8,h-9.8,k*.62);poly(c,rails,null,side?'#a579647a':'#6b99937e',.95);
      for(const [sx,sy] of [[-1,-1],[1,-1],[1,1],[-1,1]]){
        const bx=x+sx*(w-3),by=y+sy*(h-3),e=back?8:13;
        line(c,[[bx-sx*e,by],[bx-sx*4,by],[bx,by-sy*4],[bx,by-sy*e]],'#d7bd8d',1.1);
      }
      const sy=side?-1:1,accent=side?'#c6987b':'#92b8a9';
      for(let n=0;n<=i;n++){const xx=x+(n-i*.5)*4;line(c,[[xx,y+sy*(h-3.3)],[xx,y+sy*(h-7.2)]],accent,1.55);}
      if(back){poly(c,[[x,y-9],[x+6,y],[x,y+9],[x-6,y]],null,'#a19d8073',1);line(c,[[x-14,y],[x-9,y]],accent,.9);line(c,[[x+9,y],[x+14,y]],accent,.9);}
      else {for(const sign of [-1,1]){ellipse(c,x,y,16,16,'#a1af9466',1,sign>0?-.71:2.43,sign>0?.71:3.85);}line(c,[[x-4,y],[x+4,y]],'#aeb79a84',1);}
    }
    // The spindle: hand-cut pointers, nested gear teeth, then a flush eclipse cabochon.
    for(let i=0;i<8;i++){
      const a=i*TAU/8,r=i%2?.183:.237,p=at(r,a),root=at(.064,a);
      poly(c,[at(.109,a-.16),p,root],i%2?'#81745a':'#b5a078');poly(c,[root,p,at(.109,a+.16)],'#655d49');
    }
    arc(.114,'#111716',9);arc(.112,bronze,6.4);for(let i=0;i<28;i++){const a=i*TAU/28;line(c,[at(.115,a),at(.127,a)],'#ab9870',2.6);}
    disk(c,o,o,R*.090,gradient(c,o-23,o-28,o+25,o+25,0,gem,.28,ice?'#81a9ad':solar?'#b77f4f':'#587b71',.7,'#263e3e',1,'#142422'));
    if(solar){for(let i=0;i<10;i++){const a=i*TAU/10;line(c,[at(.046,a),at(.076,a)],'#f5d399',1.5);}disk(c,o,o,R*.032,'#dfb879');}
    else if(ice){for(let i=0;i<6;i++){const a=i*TAU/6;line(c,[at(0,a),at(.061,a)],'#cceae1',1.8);for(const s of [-1,1])line(c,[at(.034,a),at(.052,a+s*.20)],'#cceae1',.9);}}
    else {disk(c,o,o,R*.052,'#cfb17c');disk(c,o+2.4,o-1.2,R*.050,'#182b2d');}
    // Glacial frost grows only along the flange. Solar mode opens twelve orange louvers.
    for(let i=0;i<12;i++){
      const a=(i+.5)*TAU/12;if(solar){arc(1.01,'#452f22',5,a-.102,a+.102);arc(1.01,'#e39a56',2.2,a-.087,a+.07);}
      if(ice){for(let j=0;j<4;j++){const b=a+j*.04,p=at(1.032,b),q=at(1.0-rand()*.057,b+.027);line(c,[p,q],'#b9deda96',1.2);line(c,[q,at(1.007,b+.046)],'#9abfc582',.8);}}
    }
    c.restore();fieldStones.set(key,plate);return plate;
  }
  function iceOutcrops(c){
    const clusters=[];
    for(let i=0;i<rim.length;i+=6){
      const [u,v]=rim[i],[u2,v2]=rim[(i+1)%rim.length];
      for(let n=0;n<3;n++){
        const f=.31+n*.045+.09*(i%3),x=mix(u,u2,f)*.967,z=mix(v,v2,f)*.967;
        const p=ArenaCamera.project(x,z,0);clusters.push({x,z,d:p.depth,i,n});
      }
    }
    clusters.sort((a,b)=>a.d-b.d);
    for(const {x,z,i,n} of clusters){
      const w=n===1?.020:.013,h=(n===1?.120:.067)*(1+(i%3)*.12),face=[];
      const tip=deckPoint(x+(n-1)*.019,z+.009,h*350),base=deckPoint(x,z);
      for(let j=0;j<5;j++){const a=j*TAU/5;face.push(deckPoint(x+w*Math.cos(a),z+w*Math.sin(a),h*90));}
      const colors=['#4184ad','#72c5da','#c9f7fa','#8cd9e9','#539ab9'];
      for(let j=0;j<5;j++){const k=(j+1)%5;if((face[k][0]-face[j][0])<0)continue;
        poly(c,[base,face[j],tip,face[k]],colors[(j+i)%5],'#baf6ff87',.55);}
    }
  }
  // Rotate the cached world-space texture into the camera's ground basis once per yaw.
  // Along each horizontal scanline a perspective ground plane is affine; only its
  // depth and horizontal span vary vertically. This avoids thousands of vector draws.
  let rotated,rotKey;
  function textureDeck(c,surface,fieldId){
    const yaw=ArenaCamera.get().yaw%360,key=(isField(fieldId)?fieldId:'base')+':'+Math.round(yaw*100);
    if(rotKey!==key){
      if(!rotated)rotated=offscreen(TEX,TEX);
      const rc=rotated.getContext('2d'),src=fieldStone(fieldId);rc.setTransform(1,0,0,1,0,0);rc.clearRect(0,0,TEX,TEX);
      rc.translate(TEX/2,TEX/2);rc.rotate(yaw*Math.PI/180);rc.drawImage(src,-TEX/2,-TEX/2);rotKey=key;
    }
    const top=Math.max(0,Math.floor(Math.min(...surface.map(p=>p[1])))),bottom=Math.min(H,Math.ceil(Math.max(...surface.map(p=>p[1]))));
    c.imageSmoothingEnabled=true;
    for(let y=top,a=ArenaCamera.scanline(top/H);y<bottom;y+=3){
      const next=Math.min(y+3,bottom),b=ArenaCamera.scanline(next/H),span=(a.span+b.span)*.5*W*extent;
      const sy=TEX/2+a.d*texUnit,sh=(b.d-a.d)*texUnit;
      if(sh>0&&span>0)c.drawImage(rotated,0,sy,TEX,sh+.18,a.cx*W-span,y-.18,span*2,next-y+.42);
      a=b;
    }
  }
  function backdrop(canvas,fieldId=null) {
    if(!canvas || !canvas.width || !canvas.height) return;
    const c=canvas.getContext('2d'); if(!c) return;
    c.save();c.setTransform(canvas.width/W,0,0,canvas.height/H,0,0);c.globalAlpha=1;c.globalCompositeOperation='source-over';
    c.lineJoin='round';c.lineCap='round';
    const id=isField(fieldId)?fieldId:null;requestHorizon(canvas,id);
    if(!skies.has(id)){const plate=offscreen(W,H);sky(plate.getContext('2d'),id);skies.set(id,plate);}
    // One coherent painting instead of tiling/doubling the eclipse. At opposing views the
    // architecture stays distant; the drum still rotates freely in real projected space.
    const plate=skies.get(id),view=ArenaCamera.get(),angle=(view.yaw-44)*Math.PI/180;
    const ratio=horizon?horizon.naturalWidth/horizon.naturalHeight:W/H,aspect=canvas.width/canvas.height;
    const scale=1.13+.025*(view.zoom-1),pw=W*scale*Math.max(1,ratio/aspect),ph=H*scale*Math.max(1,aspect/ratio);
    const dx=(W-pw)*.5-51*Math.sin(angle),dy=(H-ph)*.14-4-clamp((view.pitch-12)/64)*39;
    c.fillStyle='#152a2c';c.fillRect(0,0,W,H);c.drawImage(plate,dx,dy,pw,ph);
    c.fillStyle=gradient(c,0,0,0,H,0,'#10171416',.35,'#0b151519',.64,'#0c181b52',1,'#091212a6');c.fillRect(0,0,W,H);
    stage(c,id);if(id==='glacier')iceOutcrops(c);
    c.fillStyle=gradient(c,0,H*.78,0,H,0,'#09111100',1,'#09111132');c.fillRect(0,H*.78,W,H*.22);c.restore();
  }

  const weatherSeeds=(()=>{const r=rng(41179);return Array.from({length:60},()=>({x:r(),z:r(),y:r(),k:r(),a:r()*TAU}));})();
  const fract=v=>v-Math.floor(v);
  function weather(canvas,fieldId,seconds=0,reduced=false){
    if(!canvas||!canvas.width||!canvas.height)return;
    const c=canvas.getContext('2d');if(!c)return;
    c.save();c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,canvas.width,canvas.height);
    if(isField(fieldId)){
      c.setTransform(canvas.width/W,0,0,canvas.height/H,0,0);c.globalCompositeOperation='source-over';c.lineCap='round';
      const t=reduced||!Number.isFinite(seconds)?0:seconds,solar=fieldId==='solar';
      for(let i=0,n=reduced?13:solar?38:weatherSeeds.length;i<n;i++){
        const s=weatherSeeds[i],lift=fract(s.y+t*(solar?.08:.17)*(.6+s.k)),baseX=(s.x-.5)*3.4,baseZ=(s.z-.5)*3.4;
        const x=solar?baseX+.065*Math.sin(t*.8+s.a+lift*4):baseX+lift*.48,z=baseZ+lift*(solar?.08:.12);
        const y=solar?.009+lift*(.37+s.k*1.15):.03+(1-lift)*(1.12+s.k*.51),p=ArenaCamera.project(x,z,y);
        if(p.q<.33||p.x<-.02||p.x>1.02||p.y<-.03||p.y>1.03)continue;
        const xx=p.x*W,yy=p.y*H,size=(.75+s.k*1.12)/p.q;
        c.globalAlpha=(solar?.27+.63*s.k:.25+.52*s.k)*clamp(Math.min(lift,1-lift)*12);
        if(solar){
          const lean=Math.cos(s.a+t*.72)*size;
          poly(c,[[xx-lean,yy+size*1.7],[xx-size*.55,yy-size*.5],[xx+lean,yy-size],[xx+size*.5,yy]],i%3?'#d9ab77':'#695548');
          if(i%5===0)line(c,[[xx-lean,yy+size],[xx+lean,yy-size]],'#f4d59d',.85);
        }else{
          const p2=ArenaCamera.project(x-.008,z-.002,y+.017);
          if(i%4===0){const a=s.a+t*.2;for(let j=0;j<3;j++){const dir=a+j*Math.PI/3;line(c,[point(xx,yy,size*1.56,dir),point(xx,yy,size*1.56,dir+Math.PI)],'#def2e8',.7);}}
          else line(c,[[p2.x*W,p2.y*H],[xx,yy]],i%3?'#d4e7dd':'#abcace',Math.min(1.65,size*.69));
        }
      }
    }
    c.restore();
  }

  // One shared overlay and animation clock per board. Independent effects can overlap.
  const layers=new WeakMap();
  const defaults={summon:'#82e4ff',destroy:'#ffbc78',spell:'#a8a1ff',trap:'#dd91ff',attack:'#c3edff',damage:'#ff857e',heal:'#83f6c7',set:'#dabb87',tribute:'#f4cd91',pose:'#a5e4ff',fusion:'#e2bfff',ritual:'#ffe7aa',revive:'#92efca'};
  // The synthesis/altar is a complete prelude. The next summon event owns the result model.
  const preludes={fusion:{full:2300,short:720,release:.72},ritual:{full:2800,short:960,release:.68}};
  // [duration, card → grave, grave → monster soul], in ms. The actual summon follows duration.
  const reviveClocks={reborn:[[2450,710,1510],[920,270,555]],soulcall:[[2700,810,1660],[1030,300,630]]};
  // [lifetime, contact/release], in ms. The same contact drives rendering, audio and camera cues.
  const clocks={summon:[1220,420],destroy:[940,245],spell:[1150,480],trap:[1240,895],attack:[780,507],damage:[710,95],heal:[520,135],set:[680,200],tribute:[1020,836],pose:[920,490]};
  const kin={oracle:'knight',bastion:'golem',manta:'serpent',raptor:'phoenix',lynx:'wolf',wyrm:'dragon'};
  const poseClocks={dragon:[980,530],knight:[870,460],golem:[1040,595],serpent:[940,485],phoenix:[910,465],wolf:[820,395]};
  const summonClocks={dragon:[1540,990],phoenix:[1490,915],golem:[1510,860],serpent:[1380,835],knight:[1270,775],wolf:[1150,655],oracle:[1340,865],bastion:[1420,910],manta:[1390,820],raptor:[1120,650],lynx:[1090,610],wyrm:[1430,885],chimera:[1640,995],hierophant:[1770,1095]};
  const attackClocks={dragon:[1350,815],knight:[990,535],golem:[1300,800],serpent:[1210,785],phoenix:[1150,725],wolf:[860,435],oracle:[1250,751],bastion:[1190,703],manta:[1140,664],raptor:[890,462],lynx:[920,486],wyrm:[1080,618],chimera:[1470,895],hierophant:[1410,875]};
  const spellClocks={nova:[1340,840],heal:[1290,442],solar:[1440,684],glacier:[1530,745],sunblade:[1030,538],frostguard:[1120,610],insight:[1200,750],recall:[1280,825],eclipse:[1150,685],flare:[1070,645]};
  const trapClocks={rimewire:[1090,664],bulwark:[1230,740],cinders:[1160,844]};
  const elements={dragon:'#71cfff',knight:'#ffc658',golem:'#b781ff',serpent:'#51e9bc',phoenix:'#ff784b',wolf:'#98e6ff',oracle:'#f5df91',bastion:'#8bf1c6',manta:'#95d8ff',raptor:'#b1f2a4',lynx:'#d8a1fc',wyrm:'#dfc4ff',chimera:'#ffb77b',hierophant:'#ffe7a5'};
  function timing(kind,cardId,reduced=false){
    if(kind==='revive'){
      const [duration,graveAt,soulAt]=reviveClocks[cardId==='soulcall'?'soulcall':'reborn'][reduced?1:0];
      return {duration,impact:soulAt,graveAt,soulAt};
    }
    if(Object.hasOwn(preludes,kind)){const p=preludes[kind],duration=reduced?p.short:p.full;return {duration,impact:Math.round(duration*p.release)};}
    const table=kind==='attack'?attackClocks:kind==='spell'?spellClocks:kind==='trap'?trapClocks:kind==='summon'?summonClocks:kind==='pose'?poseClocks:null;
    if(kind==='pose'&&Object.hasOwn(kin,cardId))cardId=kin[cardId];
    const [full,hit]=table&&Object.hasOwn(table,cardId)?table[cardId]:Object.hasOwn(clocks,kind)?clocks[kind]:clocks.set;
    const duration=reduced?Math.min(260,Math.round(full*.26)):full;
    return {duration,impact:reduced?Math.round(duration*hit/full):hit};
  }
  // A cut lens throws two narrow facets rather than a screen-sized additive bloom.
  function burst(c,x,y,r,col){
    c.save();c.translate(x,y);c.rotate(-.26);c.globalAlpha*=.72;
    poly(c,[[-r*.77,0],[-r*.14,-1.2],[r*.80,0],[r*.13,1.2]],col);
    poly(c,[[0,-r*.33],[1.3,-1],[0,r*.32],[-1.3,1]],'#f3e7ca');c.restore();
  }
  function disk(c,x,y,r,col){c.beginPath(); c.arc(x,y,Math.max(.1,r),0,TAU); c.fillStyle=col; c.fill();}
  function rays(c,x,y,r,n,alpha,col,angle=0,squash=1){
    c.save(); c.globalAlpha*=clamp(alpha);
    for(let i=0;i<n;i++){const a=angle+i*TAU/n;line(c,[point(x,y,r*.76,a,squash),point(x,y,r,a,squash)],col,1.1);} c.restore();
  }
  // A three-jaw, engraved aperture. Only the rim carries highlights; the centre is
  // hollow, so a creature or an offering remains readable through the instrument.
  function arcSeal(c,x,y,r,sy,col,t){
    ellipse(c,x,y+1,r,r*sy,'#172523c9',3);ellipse(c,x,y,r,r*sy,'#c1ab81',1.2);
    for(let i=0;i<3;i++){
      const a=t+i*TAU/3;
      ellipse(c,x,y,r*.86,r*sy*.86,col,1.4,a+.18,a+1.69);
      const p=point(x,y,r,a,sy),p1=point(x,y,r*1.12,a-.095,sy),p2=point(x,y,r*1.12,a+.095,sy);
      poly(c,[p1,p,p2,point(x,y,r*1.19,a,sy)],'#625643','#e2c89a',.8);
      for(let j=1;j<4;j++){const at=a+.20*j;line(c,[point(x,y,r,at,sy),point(x,y,r*(j===2?.91:.95),at,sy)],'#f0dbb5',.85);}
    }
  }
  function beam(c,x,y,r,h,col){
    if(h<.1||r<.1)return;
    c.save();c.globalAlpha*=.17;
    poly(c,[[x-r*.76,y],[x-r*.39,y-h],[x+r*.42,y-h],[x+r*.74,y]],gradient(c,x,y,x,y-h,0,col,.57,col,1,'transparent')); c.restore();
    for(let i=-1;i<=1;i++){
      const k=i===0?1.65:.68,xx=x+i*r*.61;
      poly(c,[[xx-k,y],[xx+k,y],[xx+k*.21,y-h],[xx-k*.21,y-h]],gradient(c,xx,y,xx,y-h,0,'#edfcff',.47,col,1,'transparent'));
    }
  }
  const envelope=(t,attack=.13,release=.35)=>Math.min(1,t/attack,(1-t)/release);
  function shard(c,x,y,size,angle,col){
    c.save();c.translate(x,y);c.rotate(angle);c.scale(size,size);
    // Fractured smoked glass: a dark back face and one illuminated cleavage plane.
    poly(c,[[-.19,-1],[.45,-.28],[.31,.45],[-.28,.83],[-.49,.19]],'#263832');
    poly(c,[[-.19,-1],[.45,-.28],[.11,.11],[-.28,.83]],col);
    line(c,[[-.19,-1],[.11,.11],[-.28,.83]],'#f8e5bd',.10);c.restore();
  }
  const phase=(t,a,b)=>clamp((t-a)/(b-a));
  const strip=(at,from,to,n=20)=>Array.from({length:n+1},(_,i)=>at(mix(from,to,i/n)));
  function flight(x,y,xx,yy){
    const dx=xx-x,dy=yy-y,d=Math.hypot(dx,dy),angle=Math.atan2(dy,dx),nx=-Math.sin(angle),ny=Math.cos(angle);
    return {x,y,xx,yy,d,angle,at:(u,cross=0,height=0)=>[x+u*dx+nx*cross,y+u*dy+ny*cross-height]};
  }
  function stamp(c,p,angle,size,draw){
    c.save();c.translate(...p);c.rotate(angle);c.scale(size,size);draw();c.restore();
  }
  // A filled tapered strip stays legible at mobile scale, unlike a stack of hairlines.
  function ribbon(c,pts,halfWidth,color){
    const a=[],b=[],last=pts.length-1;
    for(let i=0;i<=last;i++){
      const p=pts[i],q=pts[Math.max(0,i-1)],s=pts[Math.min(last,i+1)],dx=s[0]-q[0],dy=s[1]-q[1],k=halfWidth(i/last)/(Math.hypot(dx,dy)||1);
      a.push([p[0]-dy*k,p[1]+dx*k]);b.push([p[0]+dy*k,p[1]-dx*k]);
    }poly(c,a.concat(b.reverse()),color);
  }
  function ringHit(c,x,y,q,col,squash=.48,size=47){
    const v=1-Math.pow(1-q,2.4),r=4+v*size;
    c.save();c.globalAlpha*=1-q;
    for(let i=0;i<3;i++){const a=i*TAU/3+.31;ellipse(c,x,y,r,r*squash,'#21302cbf',3*(1-v)+1.75,a,a+1.54);ellipse(c,x,y,r,r*squash,col,2*(1-v)+.8,a+.02,a+1.51);}
    if(q<.55){const k=1-q/.55;burst(c,x,y,25*k,'#fff2d2');}c.restore();
  }
  function bladeArc(c,x,y,angle,r,col,p=1){
    stamp(c,[x,y],angle,r,()=>{
      const edge=v=>[mix(-1,1,v),-Math.sin(Math.PI*v)*.36];
      const sweep=strip(edge,0,p,24);ribbon(c,sweep,v=>.114*Math.sin(Math.PI*v),'#ffbe46');
      line(c,sweep,col,.027);line(c,strip(v=>[mix(-.78,.80,v),-.18-.35*Math.sin(Math.PI*v)],0,p), '#ffcf806e',.018);
    });
  }
  function sword(c,p,angle,k){
    stamp(c,p,angle,k,()=>{poly(c,[[-11,-2],[13,-4],[29,0],[13,4],[-11,2]],'#ffedbd','#ffe38a',.8);
      line(c,[[-13,-9],[-10,-4],[-10,4],[-14,9]],'#ffc85a',3);line(c,[[-22,0],[-11,0]],'#c89e69',3);disk(c,-23,0,2.5,'#ffe499');});
  }
  function rock(c,p,k,a){
    stamp(c,p,a,k,()=>{c.globalCompositeOperation='source-over';const rim=[[-23,-6],[-14,-20],[7,-23],[23,-9],[19,10],[6,20],[-18,14]];
      poly(c,rim,'#312a46','#d7b8ff',1.4);const hues=['#696080','#71618d','#49415e','#2a253c','#473654','#514261','#655379'];
      rim.forEach((v,i)=>poly(c,[v,rim[(i+1)%rim.length],[-4,-2]],hues[i]));
      line(c,[[-14,-18],[-6,-5],[2,-4],[-1,3],[9,13]],'#cb90fb',1.7);line(c,[[-5,-5],[3,-13],[9,-14]],'#ab7fd5',1.1);});
  }
  function spire(c,x,y,w,h,lean=0){
    const tip=[x+lean,y-h],ridge=[x+w*.18,y-h*.22];
    c.save();c.globalCompositeOperation='source-over';poly(c,[[x-w,y],tip,ridge,[x+w*.18,y+2]],'#735196','#ceabeb',.65);
    poly(c,[ridge,tip,[x+w,y-2],[x+w*.18,y+2]],'#ab7adb');line(c,[tip,ridge],'#f2d1ff',1);c.restore();
  }
  function droplet(c,x,y,r,col='#91ffda'){
    poly(c,[[x,y-r*1.7],[x+r*.67,y-r*.25],[x+r*.78,y+r*.40],[x+r*.34,y+r*.89],[x-r*.34,y+r*.89],[x-r*.78,y+r*.40],[x-r*.67,y-r*.25]],col);
    line(c,[[x-r*.37,y+r*.32],[x-r*.24,y-r*.19]],'#f0fff7',.75);
  }
  function firebird(c,p,angle,k,beat){
    stamp(c,p,angle,k,()=>{
      c.globalCompositeOperation='source-over';const span=27+8*beat;
      for(const s of [-1,1]){
        const wing=[[7,0],[5,10*s],[-6,s*span],[-17,s*(span+6)],[-11,s*(span-6)],[-22,s*(span-1)],[-16,s*(span-12)],[-25,s*(span-13)],[-10,5*s],[-4,0]];
        poly(c,wing,'#f76939','#ffb768',1.3);poly(c,[[5,2*s],[-7,s*(span-5)],[-14,s*(span-1)],[-10,s*(span-11)],[-17,s*(span-11)],[-4,4*s]],'#ffba4b');
      }
      poly(c,[[18,0],[10,-4],[3,-3],[-6,-5],[-27,-8],[-19,-3],[-35,0],[-18,3],[-27,8],[-5,5],[6,3]],'#fff0ab','#ffb959',1);
    });
  }
  function wolfEcho(c,p,angle,k){
    stamp(c,p,angle,k,()=>{
      poly(c,[[25,-2],[17,3],[12,4],[6,10],[-4,15],[0,6],[-12,7],[-26,13],[-18,4],[-29,-4],[-13,-2],[-3,-8],[5,-8],[7,-17],[12,-10],[17,-14],[18,-7]],'#94dcff9c','#dcfaff',.9);
      line(c,[[19,-3],[14,-4]],'#f7ffff',1.4);});
  }
  function claws(c,x,y,p,r=37){
    for(let i=-1;i<=1;i++){
      const at=v=>[x+mix(-r,r*.8,v)+i*10,y+mix(r*.59,-r*.62,v)+i*5-7*Math.sin(v*Math.PI)];
      const pts=strip(at,0,p,15);ribbon(c,pts,v=>3*Math.sin(Math.PI*v),'#acdeff');line(c,pts,'#e9fdff',1.0);
    }
  }
  function dragonBreath(c,g,t,h){
    const load=phase(t,0,.35),f=smooth(phase(t,.32,h)),off=phase(t,h+.08,1),core=3+load*11;
    c.save();c.globalAlpha*=1-off;burst(c,g.x,g.y,core*2.5,'#75bbff');
    for(let i=0;i<3;i++){c.save();c.translate(g.x,g.y);c.rotate(t*1.8+i*Math.PI/3);
      ellipse(c,0,0,core+4+(1-load)*24,core*.38+3,i===1?'#ffcf74':'#94dcff',1.15);c.restore();}
    star(c,g.x,g.y,core*1.4,'#fff2c2',t*.6);c.restore();
    if(f>0&&off<1){
      const from=smooth(off),wave=v=>Math.sin(v*Math.PI),mid=v=>g.at(v,-7*wave(v));
      const pts=strip(mid,from,f);c.save();c.globalAlpha*=1-off;
      ribbon(c,pts,v=>(3+14*Math.sin(Math.PI*v*.82))*(1-off),'#4d9cffe6');
      ribbon(c,pts,v=>(1.4+5.6*Math.sin(Math.PI*v*.9))*(1-off),'#d5faff');
      for(const sign of [-1,1])line(c,strip(v=>g.at(v,-7*wave(v)+sign*Math.sin(v*19-t*10)*wave(v)*(4+12*v)),from,f,30),sign>0?'#ffca62':'#a6f4ff',2);
      const [px,py]=mid(f);star(c,px,py,11,'#ffeab0',g.angle);c.restore();
    }
    if(t>=h){const q=phase(t,h,1);ringHit(c,g.xx,g.yy,q,'#ffd278',.64,57);rays(c,g.xx,g.yy,24+30*q,8,1-q,'#9ef0ff',.24);}
  }
  function knightSlash(c,g,t,h){
    const u=smooth(phase(t,.17,h)),at=v=>g.at(v,-24*Math.sin(Math.PI*v));
    if(t<h){const p=at(u);if(u>0){const pts=strip(at,Math.max(0,u-.28),u);ribbon(c,pts,v=>v*4,'#ffbf537d');}
      sword(c,p,g.angle+mix(-1.05,.28,u),1.05);}
    if(t>.28&&t<h)bladeArc(c,...at(u),g.angle-1.07,13+13*u,'#fff3bc',phase(t,.28,h));
    if(t>=h){const q=phase(t,h,1);c.save();c.globalAlpha*=1-q*.8;
      bladeArc(c,g.xx,g.yy,-.64,48,'#ffefad',smooth(phase(q,0,.27)));
      if(q>.18)bladeArc(c,g.xx,g.yy,.78,45,'#fff7d5',smooth(phase(q,.18,.56)));
      if(q>.2)star(c,g.xx,g.yy,13*(1-q),'#fffbd1',.24);c.restore();}
  }
  function golemSmash(c,g,t,h){
    const u=phase(t,.15,h),loft=Math.min(97,30+g.d*.20),at=v=>g.at(smooth(v),0,Math.sin(Math.PI*v)*loft);
    if(t<h){const p=at(u);if(u>.5){for(let i=-1;i<=1;i++){const pts=strip(v=>{const b=at(v);return [b[0]+i*10,b[1]];},Math.max(.5,u-.13),u,7);line(c,pts,'#c9a4ef87',1.6);}}
      rock(c,p,.60+.54*smooth(phase(t,0,.36)),-.4+u*1.7);}
    if(t>=h){const q=phase(t,h,1);ringHit(c,g.xx,g.yy,q,'#cdb6ff',.39,66);
      for(let i=0;i<7;i++){
        const a=i*TAU/7+.24,v=smooth(phase(q,0,.55)),dist=29+(i%3)*10;
        const route=[[g.xx,g.yy],point(g.xx,g.yy,dist*.24*v,a+.2,.49),point(g.xx,g.yy,dist*.56*v,a-.1,.49),point(g.xx,g.yy,dist*v,a,.49)];
        line(c,route,'#5c347d',4);line(c,route,'#e5bbff',1.1);
        const b=route[3],rise=smooth(phase(q,.06+(i%3)*.05,.52));if(rise>0)spire(c,...b,3.8+(i%3)*1.5,(17+(i%4)*7)*rise,Math.cos(a)*9);
      }
    }
  }
  function tideStrike(c,g,t,h){
    const u=smooth(phase(t,.06,h)),fade=phase(t,h,.99),amp=Math.min(34,7+g.d*.09);
    const at=v=>g.at(v,amp*Math.sin(v*TAU*1.45)*Math.sin(v*Math.PI));
    if(t<h+.13){const from=Math.max(0,u-.64+fade*.55),pts=strip(at,from,u,34);
      c.save();c.globalAlpha*=1-fade;ribbon(c,pts,v=>(1+11*v)*Math.sin(Math.PI*v*.87),'#28debab8');
      ribbon(c,pts,v=>(.4+3.6*v)*Math.sin(Math.PI*v*.81),'#9af7de');
      line(c,strip(v=>g.at(v,amp*Math.sin(v*TAU*1.45)*Math.sin(v*Math.PI)+Math.sin(v*30-t*9)*5),from,u,30),'#baffde',1.3);
      if(u<1){const p=at(u),z=at(Math.max(0,u-.023)),angle=u>.02?Math.atan2(p[1]-z[1],p[0]-z[0]):g.angle;
        stamp(c,p,angle,1,()=>{poly(c,[[12,0],[5,-5],[-5,-7],[-13,-15],[-9,-4],[-14,0],[-9,4],[-13,15],[-5,7],[6,4]],'#67f7cf','#ceffdc',1);disk(c,4,-2,1.25,'#fff9c2');});}c.restore();}
    if(t>=h){const q=phase(t,h,1),r=8+37*smooth(phase(q,0,.66));
      for(let k=0;k<3;k++){const pts=strip(v=>point(g.xx,g.yy,1+r*v,k*TAU/3+q*3+v*4.8,.56),0,1,30);
        ribbon(c,pts,v=>Math.sin(Math.PI*v)*3.4,k===1?'#92f9ca':'#58e8d6');}ellipse(c,g.xx,g.yy,r+3,(r+3)*.54,'#b1ffe18c',1.1);}
  }
  function feather(c,p,a,k){stamp(c,p,a,k,()=>{poly(c,[[8,0],[1,-3],[-6,-3],[-4,-1],[-12,1],[-5,2],[0,2]],'#ffaa55');line(c,[[-10,1],[6,0]],'#ffe6a5',.7);});}
  function phoenixSwoop(c,g,t,h){
    const u=phase(t,.11,h),arc=Math.min(86,24+g.d*.16),at=v=>g.at(v,9*Math.sin(v*TAU),arc*Math.sin(Math.PI*v));
    if(t<h){const p=at(u),z=at(Math.max(0,u-.012)),a=u>.013?Math.atan2(p[1]-z[1],p[0]-z[0]):g.angle;
      for(let i=-1;i<=1;i++){const pts=strip(v=>{const b=at(v);return [b[0]+i*3,b[1]+i*5];},Math.max(0,u-.34),u);ribbon(c,pts,v=>v*(i===0?5:2),i===0?'#ff704d9c':'#ffd5759e');}
      firebird(c,p,a,.72+.22*Math.sin(u*Math.PI),Math.cos(u*TAU));}
    if(t>=h){const q=phase(t,h,1);for(let i=0;i<11;i++){const a=g.angle+(i-5)*.41,r=7+(1-(1-q)**2)*(34+i%3*14),p=point(g.xx,g.yy,r,a,.79);feather(c,p,a+q*.7,1.05-.32*q);}
      star(c,g.xx,g.yy,17*(1-q),'#ffcf73',g.angle);}
  }
  function wolfDash(c,g,t,h){
    const u=phase(t,.26,h),at=v=>g.at(v,-Math.sin(Math.PI*2*v)*Math.sin(Math.PI*v)*Math.min(21,g.d*.07));
    if(t<h){for(let i=2;i>=0;i--){const v=Math.max(0,u-i*.102);if(i&&v===0)continue;
      c.save();c.globalAlpha*=i?(.40-i*.09):.95;wolfEcho(c,at(v),g.angle,.88-i*.09);c.restore();}
      if(u>0){for(let i=-1;i<=1;i++){const a=g.at(Math.max(0,u-.31),i*6),b=at(u);line(c,[a,b],i?'#91deffa6':'#e4faff',i?1.1:2.45);}}}
    if(t>=h){const q=phase(t,h,1);claws(c,g.xx,g.yy,smooth(phase(q,0,.33)));for(let i=0;i<5;i++){const a=-1.2+i*.67,p=point(g.xx,g.yy,17+31*q,a,.8);shard(c,...p,2.6*(1-q)+.6,a+q,'#a5eaff');}}
  }
  // Each inlay doubles as a tiny, motion-free identifier and as the centre of its skill.
  const inlays={
    oracle(c,col){ellipse(c,0,0,9,9,col,1.4);ellipse(c,0,0,12,4,'#fff4c9',1,-2.9,2.6);star(c,0,0,7,col,.15);disk(c,9,-4,1.6,'#fffbe4');},
    bastion(c,col){for(const [x,h,w] of [[-6,9,3],[5,11,3.4],[0,16,4.2]]){const p=[x-1,5-h];poly(c,[[x-w,4],p,[x+w,1],[x+1,7]],'#277d686b',col,1.3);line(c,[p,[x+.7,3],[x+1,7]],'#d4ffe7',1);}},
    manta(c,col){poly(c,[[-13,-7],[-7,-1],[0,0],[7,-1],[13,-7],[10,1],[4,5],[0,6],[-5,5],[-11,1]],col);line(c,[[0,0],[0,6],[-3,10]],'#e0f6ff',1.4);},
    raptor(c,col){for(let i=0;i<3;i++)poly(c,[[8-i*3,-8+i*5],[-3-i*2,-4+i*4],[-12+i,-6+i*4],[-6-i,-1+i*4]],i===1?'#e2ffe1':col);},
    lynx(c,col){poly(c,[[-12,2],[-7,-4],[4,-6],[12,-2],[6,4],[-2,5]],'#492960',col,1.45);poly(c,[[0,-4],[2,0],[-1,4],[-2,0]],'#fff4be');},
    wyrm(c,col){poly(c,[[3,-12],[-8,1],[-1,0],[-5,11],[10,-5],[2,-3]],col,'#fbf5ff',.8);},
    chimera(c){poly(c,[[-12,-9],[-5,-6],[0,1],[0,6],[-8,2],[-5,1]],'#8ce5ff','#d8fbff',1);poly(c,[[12,-10],[11,-3],[6,1],[9,1],[1,7],[2,0]],'#ff9464','#ffe1a4',1);},
    hierophant(c,col){line(c,[[0,10],[0,-4]],col,2.4);poly(c,[[0,-12],[5,-6],[0,0],[-5,-6]],'#b6a7ff',col,1.25);ellipse(c,0,-5,9,3.8,col,1.1);}

  };
  // Curves meet at the actual target, even after the camera or anchor moves. The last few
  // centres of the crystal seam, forked lightning and the wind wake stay painted behind the tip.
  function elementalStrike(c,g,t,h,id){
    const col=elements[id],u=phase(t,h*.12,h),q=phase(t,h,1),wave=v=>Math.sin(Math.PI*v);
    const curve=v=>{const arc=wave(v);switch(id){
      case 'oracle':return g.at(v,0,34*arc);
      case 'bastion':return g.at(v,Math.sin(5*Math.PI*v)*arc*6,0);
      case 'manta':return g.at(v,37*arc,8*Math.sin(TAU*v));
      case 'raptor':return g.at(v,-13*arc,Math.min(94,32+g.d*.17)*arc*(1.35-v));
      case 'lynx':return g.at(v,35*arc*Math.sin(TAU*v));
      case 'wyrm':return g.at(v,((Math.round(v*10)%2)?-1:1)*arc*16);
    }};
    if(t<h){
      const p=curve(u),back=curve(Math.max(0,u-.035)),angle=u>.035?Math.atan2(p[1]-back[1],p[0]-back[0]):g.angle;
      if(id==='bastion'){for(let i=0;i<=8*u;i++){const v=i/8,k=1-Math.min(.8,u-v);sigil(c,id,...curve(v),-.13,k*1.55,col);}}
      else if(id==='wyrm'){const n=Math.ceil(10*u),pts=[g.at(0)];for(let i=1;i<=n;i++)pts.push(curve(Math.min(u,i/10)));if(n){line(c,pts,col+'73',7);line(c,pts,'#faf3ff',2);}}
      else{const tail=strip(curve,Math.max(0,u-(id==='oracle'?.62:.37)),u,24);
        ribbon(c,tail,v=>(id==='manta'?8:4)*v,col+'89');line(c,tail,col,1.45);
        if(id==='oracle'){for(let i=0;i<5*u;i++)star(c,...curve(i/5),3.7,col,.35);}
        if(id==='lynx'){for(const d of [.13,.27])if(u>d)sigil(c,id,...curve(u-d),angle,.70,col+'88');}
      }
      sigil(c,id,...p,id==='oracle'?u*TAU:angle,1.3+.3*wave(u),col);
    }else{
      const r=12+42*smooth(phase(q,0,.8));
      if(id==='oracle'){
        const stars=Array.from({length:5},(_,i)=>point(g.xx,g.yy,r,i*TAU/5-.7,.69));line(c,[0,2,4,1,3,0].map(i=>stars[i]),col,1.45);for(const p of stars)star(c,...p,4.5,col,.28);
      }else if(id==='bastion'){
        for(let i=-2;i<=2;i++)sigil(c,id,g.xx+i*(6+6*q),g.yy-Math.abs(i)*2,i*.18,2.1-.38*Math.abs(i),col);ringHit(c,g.xx,g.yy,q,col,.24);
      }else if(id==='manta'){
        for(let i=1;i<=3;i++)ellipse(c,g.xx,g.yy+3-i*2,r*i/3,r*i*.19,col,2.6-i*.48,-2.8+.16*i,.35+q*2.4);crescent(c,g.xx,g.yy-12,11);
      }else if(id==='raptor'){
        for(let i=-1;i<=1;i++){const a=g.angle+i*.48,p=point(g.xx,g.yy,r*.83,a);line(c,[point(g.xx,g.yy,r*.21,a+.22),p],col,2.4);sigil(c,id,...p,a,.90-.23*q,col);}
      }else if(id==='lynx'){
        for(const s of [-1,1]){const stroke=strip(v=>[g.xx+s*(22-36*v),g.yy+20-42*v-9*wave(v)],0,1);ribbon(c,stroke,v=>4*wave(v),col);}sigil(c,id,g.xx,g.yy-6,0,1.2,col);
      }else{
        for(let i=0;i<6;i++){const a=g.angle+i*TAU/6,joint=point(g.xx,g.yy,r*.62,a+.22);line(c,[[g.xx,g.yy],point(g.xx,g.yy,r*.33,a-.15),joint,point(g.xx,g.yy,r,a-.1)],col,2);line(c,[joint,point(g.xx,g.yy,r*.84,a+.45)],'#fff3bd',1);}
      }
    }
  }
  function frostfireStrike(c,g,t,h){
    const u=smooth(phase(t,.10,h)),q=phase(t,h,1);
    if(t<h){
      for(const s of [-1,1]){const at=v=>g.at(v,s*31*Math.sin(TAU*v)*Math.sin(Math.PI*v),13*Math.sin(Math.PI*v)),p=at(u),col=s<0?'#8fe8ff':'#ff995e';
        const pts=strip(at,Math.max(0,u-.28),u);ribbon(c,pts,v=>5*v,col);line(c,pts,'#fff3c7',1);
        if(s<0)icicle(c,p,g.angle,1.02);else firebird(c,p,g.angle,.58,Math.sin(TAU*u));}
    }else{const push=1-(1-q)**2;for(let i=0;i<8;i++){const a=g.angle+i*TAU/8,p=point(g.xx,g.yy,13+39*push,a,.73);
        if(i%2)feather(c,p,a,1.19-.4*q);else shard(c,...p,8-3*q,a,'#9cecff');}
      ringHit(c,g.xx,g.yy,q,'#ffbd89',.45,56);claws(c,g.xx,g.yy,smooth(phase(q,0,.37)),29);}
  }
  function sevenStarSeal(c,x,y,r,tilt=1,turn=-Math.PI/2){
    const pts=Array.from({length:7},(_,i)=>point(x,y,r,turn+i*TAU/7,tilt));
    line(c,[0,3,6,2,5,1,4,0].map(i=>pts[i]),'#f4d390',1.2);for(const p of pts)star(c,...p,Math.max(1.9,r*.105),'#fff3bd',.15);
  }
  function astralVerdict(c,g,t,h){
    const u=phase(t,0,h),q=phase(t,h,1);
    if(t<h){const radius=12+18*smooth(phase(u,0,.42));sevenStarSeal(c,g.x,g.y,radius,.72,-1.8+.48*u);
      for(let i=0;i<7;i++){const z=smooth(phase(u,.22+.05*i,1)),start=point(g.x,g.y,radius,-1.8+.48*u+i*TAU/7,.72),arc=(i-3)*9;
        const at=v=>[mix(start[0],g.xx,v),mix(start[1],g.yy,v)+arc*Math.sin(v*Math.PI)];if(z>0){line(c,strip(at,Math.max(0,z-.30),z,12),i%2?'#bca9ff':'#ffe6ab',1.7);star(c,...at(z),4.1,'#fff3d5');}}
    }else{const r=12+34*smooth(phase(q,0,.65));sevenStarSeal(c,g.xx,g.yy,r,.78);ellipse(c,g.xx,g.yy,r*1.13,r*.88,'#d8c8ff',1.45);beam(c,g.xx,g.yy,11*(1-q),64*(1-q),'#f6d795');}
  }
  const attacks={dragon:dragonBreath,knight:knightSlash,golem:golemSmash,serpent:tideStrike,phoenix:phoenixSwoop,wolf:wolfDash,chimera:frostfireStrike,hierophant:astralVerdict};
  for(const id of Object.keys(kin))attacks[id]=(c,g,t,h)=>elementalStrike(c,g,t,h,id);

  // A miniature heraldic inlay: readable at slot scale without spelling a glyph over the miniature.
  function sigil(c,id,x,y,a,k,col){
    stamp(c,[x,y],a,k,()=>{
      if(Object.hasOwn(inlays,id))inlays[id](c,col);
      else if(id==='dragon'){
        const stars=[[-9,3],[-4,-5],[2,-2],[9,-9]];line(c,stars,col,1.55);
        for(let i=0;i<4;i++)star(c,...stars[i],i===3?4.8:2.6,'#fff1bc',.15);
      }else if(id==='knight'){
        poly(c,[[-10,0],[0,-3],[9,0],[0,3]],col);line(c,[[-5,-4],[-3,0],[-5,4]],'#fff1bd',1.9);line(c,[[-10,0],[-4,0]],'#ffe8b2',1.5);
      }else if(id==='golem'){
        const p=[[0,-8],[8,-4],[8,4],[0,8],[-8,4],[-8,-4]];poly(c,p,col+'44',col,1.65);line(c,[p[5],[0,0],p[1]],col,1.25);line(c,[[0,0],p[3]],'#f2deff',1.2);
      }else if(id==='serpent'){
        for(const s of [-1,1])line(c,strip(v=>[mix(-9,8,v),s*2.4-3.3*Math.sin(TAU*v-.9)],0,1,12),s>0?col:'#dbffef',1.65);
      }else if(id==='phoenix'){
        feather(c,[0,0],-.56,1.05);feather(c,[0,4],-.08,.75);
      }else if(id==='wolf'){
        for(let i=0;i<3;i++)poly(c,[[-7+i*4,7-i],[i*4,-5-i],[3+i*4,-7-i],[i*4-1,-.8-i]],i===1?'#e1faff':col);
      }else poly(c,[[0,-7],[5,0],[0,7],[-5,0]],null,col,1.6);
    });
  }
  // Reinforce the skill's own projectile with an inward wind-up and a delayed, directional echo.
  function strikeAccents(c,g,id,t,h){
    const col=elements[id];
    if(t<h*.60){const u=phase(t,0,h*.60),r=40-19*smooth(u);
      c.save();c.globalAlpha*=Math.sin(u*Math.PI)*.86;
      for(const s of [-1,1]){const a=g.angle+Math.PI+s*.64,p=point(g.x,g.y,r,a,.83);
        const start=point(g.x,g.y,r+14,a+s*.19,.83);line(c,[start,p],col,1.3);sigil(c,id,...p,g.angle+s*.18,.65,col);}
      c.restore();
    }else if(t<h&&g.d>32){
      // A split brass rangefinder locks onto the path; never mark the defended target
      // after an intercept (the trap owns that entire contact).
      const u=smooth(phase(t,h*.60,h)),at=mix(.25,.92,u),gap=7+9*(1-u);
      c.save();c.globalAlpha*=Math.sin(u*Math.PI)*.86;
      for(const s of [-1,1]){const pts=[g.at(at-.08,s*(gap+4)),g.at(at,s*gap),g.at(at-.035,s*(gap+6))];poly(c,pts,'#c8ae7d','#342f29',.7);line(c,pts.slice(0,2),'#ffe6ae',1.1);}c.restore();
    }else if(t>=h){const q=phase(t,h,1),v=smooth(phase(q,.055,.93));
      if(q<.30){const snap=1-q/.30;
        c.save();c.globalAlpha*=.64*snap;stamp(c,[g.xx,g.yy],g.angle,1,()=>{
          burst(c,0,0,25+6*(1-snap),col);
          for(const s of [-1,1])poly(c,[[0,s*5],[-6,s*9],[-13-7*(1-snap),s*13],[-7,s*6]],col);});c.restore();}
      if(!v)return;c.save();c.globalAlpha*=Math.sin(Math.PI*v)*.82;
      for(const s of [-1,1]){const a=g.angle+s*(.78+.20*v),p=point(g.xx,g.yy,16+37*v,a,.78);
        const b=point(g.xx,g.yy,11+32*v,a-s*.11,.78);line(c,[b,p],col,1.1);sigil(c,id,...p,a+s*.3,(.54-.12*v),col);}
      c.restore();
    }
  }
  function meteor(c,p,a,k){
    stamp(c,p,a,k,()=>{
      poly(c,[[-3,-9],[-23,-10],[-19,-5],[-48,-6],[-31,-1],[-57,2],[-24,4],[-33,9],[-12,8],[-5,11]],'#ffb34dca');
      const rim=[[-9,-5],[-3,-11],[6,-9],[12,-2],[8,7],[0,10],[-10,5]];
      c.globalCompositeOperation='source-over';poly(c,rim,'#e79739','#fff0aa',1.5);
      rim.forEach((v,i)=>poly(c,[v,rim[(i+1)%rim.length],[2,-1]],['#ffc25a','#fff0a0','#ffe17a','#da8830','#eea64c','#ffa734','#b9753c'][i]));
      star(c,4,-3,4.8,'#fff9d9',-.2);
    });
  }
  function novaFall(c,g,t,h,bits){
    // The spell leaves the back row as a spark, climbs, then plunges like the illustrated comet.
    const u=phase(t,.09,h),arc=Math.min(115,48+g.d*.20),at=v=>g.at(v,0,4*arc*v*(1-v));
    const lock=t<h?smooth(phase(t,h*.40,h)):1-phase(t,h,h+.16);
    if(lock>0){c.save();c.globalAlpha*=.72*lock;const r=15+21*(1-lock);
      for(let i=0;i<3;i++){const a=i*TAU/3+lock*.42;
        line(c,[point(g.xx,g.yy,r+5,a-.30,.54),point(g.xx,g.yy,r,a,.54),point(g.xx,g.yy,r+5,a+.30,.54)],'#ffe29c',1.8);}
      c.restore();}
    if(t<h){const p=at(u),v=at(Math.max(0,u-.015)),a=u>.015?Math.atan2(p[1]-v[1],p[0]-v[0]):g.angle;
      for(let i=-1;i<=1;i++){
        const pts=strip(z=>{const q=at(z);return [q[0]+i*3*Math.sin(z*12),q[1]+i*5];},Math.max(0,u-.36),u,26);
        ribbon(c,pts,v=>(i?2.4:8)*v**1.5,i?'#ffdf8f':'#ff9938b8');}
      meteor(c,p,a,.5+u*.82);
    }else{const q=phase(t,h,1);ringHit(c,g.xx,g.yy,q,'#ffd57a',.47,78);
      if(q>.12)ringHit(c,g.xx,g.yy,phase(q,.12,1),'#ffac53',.43,53);
      for(const b of bits.slice(0,17)){const a=b.a*TAU,r=(16+45*b.b)*(1-(1-q)**2),p=point(g.xx,g.yy,r,a,.63);
        shard(c,p[0],p[1]-18*Math.sin(q*Math.PI)*b.d,1.3+3*b.c,a+q,'#ffdb83');}}
  }
  function chalice(c,x,y,k=1){
    stamp(c,[x,y],0,k,()=>{
      c.globalCompositeOperation='source-over';
      for(const s of [-1,1])line(c,[[s*14,-8],[s*22,-12],[s*24,-8],[s*22,-3],[s*13,2]],'#f4cf79',2.4);
      poly(c,[[-17,-10],[17,-10],[15,-2],[8,6],[3,8],[2,17],[11,19],[12,22],[-12,22],[-11,19],[-2,17],[-3,8],[-8,6],[-15,-2]],'#d1a458','#ffe194',1.2);
      poly(c,[[-15,-8],[15,-8],[11,0],[3,6],[-4,6],[-12,0]],'#329b95');
      for(const u of [-1,0,1])line(c,[[u*12,-8],[u*8,0],[u*2,6]],u?'#91dec0':'#f5d37d',1.4);
      ellipse(c,0,-10,16.5,4.0,'#ffe49b',2);ellipse(c,0,-10,12.5,2.4,'#8affda',1.9);
    });
  }
  function starSpring(c,g,t,h,bits){
    const open=smooth(phase(t,.03,h)),q=phase(t,h,1),water=open*(1-.44*q);
    const y=g.y+4-8*open;
    if(t>=h){const r=13+27*smooth(q);ellipse(c,g.x,y+19,r,r*.19,'#8ff8d7a6',1);
      // Pearly arcs land back in the source cup; the LP cue will mark the recipient separately.
      for(const s of [-1,1]){const at=v=>[g.x+s*(4+22*v),y-9-24*Math.sin(Math.PI*v)+3*v],end=smooth(phase(q,0,.78));
        const pts=strip(at,Math.max(0,end-.36),end,14);line(c,pts,'#c6ffe7',1.35);
        if(q<.81)droplet(c,...at(end),2.2,'#beffe3');}}

    chalice(c,g.x,y,.74+.35*open);
    if(open>0){
      const top=y-9,reach=22+35*water;glow(c,g.x,top-reach*.45,24,reach,'#75ffd268');
      for(let i=-2;i<=2;i++){
        const height=reach*(1-.17*Math.abs(i)),pts=strip(v=>[g.x+i*9*v,top-height*Math.sin(v*Math.PI*.79)],0,water,15);
        ribbon(c,pts,v=>(.7+1.7*(1-v))*(1-.12*Math.abs(i)),i%2?'#97f8ce':'#75dece');
      }
      for(const b of bits.slice(0,13)){
        const v=(t*1.23+b.a)%1,px=g.x+(b.b-.5)*(9+40*v),py=top-(15+51*b.c)*v*open;
        c.save();c.globalAlpha*=Math.sin(v*Math.PI)*open;droplet(c,px,py,1.5+b.d*2.3);c.restore();}
      const py=top-reach;poly(c,[[g.x,py-8],[g.x+4,py],[g.x,py+7],[g.x-4,py]],'#54dab8','#d0ffde',1.0);
    }
  }
  function mirrorGem(c,x,y,k,flip){
    stamp(c,[x,y],-.085,k,()=>{
      c.scale(flip,1);c.globalCompositeOperation='source-over';
      const rim=[[0,-40],[24,-15],[21,13],[0,39],[-21,13],[-24,-15]],inn=rim.map(p=>p.map(n=>n*.82)),hub=[-5,-5];
      poly(c,rim,'#ba7ad9','#ffe0ff',1.5);const colors=['#a674d1','#785fae','#9c68b9','#b585ca','#745799','#e6abdf'];
      for(let i=0;i<rim.length;i++){const j=(i+1)%rim.length;poly(c,[rim[i],rim[j],inn[j],inn[i]],i%2?'#ebabe6':'#875eb0');poly(c,[inn[i],inn[j],hub],colors[i],'#ffe4ff82',.6);}
      poly(c,[[0,-25],[3,-12],[-4,-3],[-6,-6]],'#ffe8f9');
      for(const s of [-1,1]){poly(c,[[s*22,5],[s*34,-10],[s*31,7],[s*22,18]],'#a779c8','#eeb2ef',1);line(c,[[s*31,-4],[s*25,10]],'#e9c8ff',.7);}
    });
  }
  function mirrorReturn(c,g,t,h){
    const turn=.38,open=smooth(phase(t,0,.29)),faceY=g.y-6*open;
    const path=flight(g.x,faceY,g.xx,g.yy);
    if(t<turn){const u=phase(t,.04,turn);if(u>0){const v=mix(.64,0,u),from=Math.min(.69,v+.19);
      const pts=strip(z=>path.at(z),from,v);ribbon(c,pts,z=>z*3+1,'#f2cd8ed6');star(c,...path.at(v),6,'#fff6d1',path.angle);}}
    if(t>=turn&&t<h+.05){const u=smooth(phase(t,.43,h)),from=Math.max(0,u-.42),bend=v=>path.at(v,Math.sin(v*Math.PI)*16);
      if(u>0){const pts=strip(bend,from,u);ribbon(c,pts,v=>1+v*6,'#b88aff');line(c,pts,'#ffdefd',2);
        const p=bend(u);stamp(c,p,path.angle,1,()=>poly(c,[[13,0],[-8,5],[-3,0],[-8,-5]],'#ffe6ff','#ebbdff',1));}}
    // A thin edge opens into a six-facet lilac mirror at the original face-down slot.
    c.save();c.globalAlpha*=1-.70*phase(t,.66,1);mirrorGem(c,g.x,faceY,.65+.46*open,.08+.92*open);c.restore();
    if(t>=turn&&t<.71){const q=phase(t,turn,.71);ringHit(c,g.x,faceY,q,'#ffd3ff',.84,40);
      // Light splits at the mirror frame rather than exploding at the defended monster.
      c.save();c.globalAlpha*=1-q;for(const s of [-1,1]){const x=g.x+s*(23+12*q),y=faceY-6;
        poly(c,[[x,y-20],[x+s*5,y-10],[x+s*2,y+9],[x-s*2,y+18]],s<0?'#9fccff83':'#ffc4ee97','#eedfff',.8);
        line(c,[[x,y-15],[x+s*(8+7*q),y-23-5*q]],s<0?'#c8f0ff':'#ffcbe1',1.45);}c.restore();}
    if(t>=h){const q=phase(t,h,1);ringHit(c,g.xx,g.yy,q,'#e9aaff',.68,46);
      for(let i=0;i<7;i++){const a=i*TAU/7+q*.3,p=point(g.xx,g.yy,12+22*q,a,.75);shard(c,...p,4.4*(1-q)+1,a,'#dab6ff');}}
  }
  function emberBlade(c,p,angle,k){
    stamp(c,p,angle,k,()=>{
      c.globalCompositeOperation='source-over';
      poly(c,[[-11,-3],[0,-6],[1,-3],[11,-9],[9,-5],[23,-10],[35,-14],[26,-1],[9,6],[-11,4]],'#df5b31','#ffd98d',1.1);
      poly(c,[[-10,2],[7,-1],[20,-4],[33,-13],[25,-1],[9,5]],'#ffc45f');
      line(c,[[-13,-10],[-10,-5],[-10,5],[-7,10]],'#ffd66d',2.7);line(c,[[-21,4],[-10,0]],'#a45c45',3.5);disk(c,-22,4,2.4,'#f8b753');
    });
  }
  function frostBuckler(c,p,k){
    stamp(c,p,0,k,()=>{
      c.globalCompositeOperation='source-over';
      const edge=[[0,-20],[8,-11],[19,-13],[16,4],[9,13],[0,21],[-12,12],[-18,2],[-17,-13],[-6,-10]],hub=[0,-1];
      for(let i=0;i<edge.length;i++)poly(c,[hub,edge[i],edge[(i+1)%edge.length]],['#b2f8ff','#509abb','#82c7dc','#426e9c','#6896c1'][i%5],'#d5faffaa',.65);
      line(c,[[0,-14],[0,12]],'#e5ffff',1.5);for(const s of [-1,1])line(c,[[6*s,-7],[0,-2],[6*s,3]],'#d1ffff',1.2);
    });
  }
  function icicle(c,p,angle,k){
    stamp(c,p,angle,k,()=>{
      poly(c,[[-14,0],[-9,-4],[2,-4],[22,0],[2,4],[-9,3]],'#75d3ef','#c9f7ff',.9);
      poly(c,[[-10,0],[22,0],[2,4],[-9,3]],'#a2c9ff');line(c,[[-10,0],[17,0]],'#e4ffff',.8);
    });
  }
  function flameSweep(c,g,t,h){
    // The wake curls away from the signature attack; its cutting edge still meets the exact target.
    const u=smooth(phase(t,h*.46,h)),at=v=>g.at(v,30*Math.sin(v*Math.PI));
    if(t<h&&u>0){
      const trail=strip(at,Math.max(0,u-.32),u);ribbon(c,trail,v=>7*v,'#fb623688');line(c,trail,'#ffc65b',1.2);
      emberBlade(c,at(u),g.angle+mix(-1.45,.55,u),.60+.15*u);
    }else if(t>=h){
      const q=phase(t,h,1);c.save();c.globalAlpha*=1-q;
      stamp(c,[g.xx,g.yy],g.angle-.94,1,()=>{
        const edge=v=>[mix(-45,43,v),-15*Math.sin(v*Math.PI)+15-3*v];
        const pts=strip(edge,0,1);ribbon(c,pts,v=>(5.5+q*2)*Math.sin(Math.PI*v),'#ff7036');line(c,pts,'#ffe088',1.7);
        for(let j=0;j<5;j++){const [x,y]=edge(.16+j*.15);poly(c,[[x-4,y],[x-8-8*q,y-9-13*q],[x+1,y-4],[x+3,y]],'#ffb64e');}
      });c.restore();
    }
  }
  function iceVolley(c,g,t,h){
    const u=smooth(phase(t,h*.30,h));
    if(t<h){
      c.save();c.globalAlpha*=1-u*.84;frostBuckler(c,[g.x,g.y+13],.60);c.restore();
      if(u>0)for(const s of [-1,1]){
        const at=v=>g.at(v,s*23*Math.sin(Math.PI*v)),p=at(u),b=at(Math.max(0,u-.02));
        line(c,strip(at,Math.max(0,u-.27),u),'#8fe4f6af',1.7);
        icicle(c,p,Math.atan2(p[1]-b[1],p[0]-b[0]),.76);
      }
    }else{
      const q=phase(t,h,1);c.save();c.globalAlpha*=1-q;
      for(let i=0;i<7;i++){
        const a=g.angle-.98+i*.33,p=point(g.xx,g.yy,10+36*smooth(q),a);
        icicle(c,p,a,.70-.36*q);
      }
      ellipse(c,g.xx,g.yy,8+q*33,4+q*18,'#b5f4ff',1.5,-1.1,1.25);c.restore();
    }
  }
  const gearAttacks={sunblade:flameSweep,frostguard:iceVolley};
  function newSpell(c,id,g,t,h){
    const u=smooth(phase(t,0,h)),q=phase(t,h,1),x=g.xx,y=g.yy;
    if(id==='solar'){
      const py=y-15-35*u;sunWheel(c,x,py,9+16*u,-.8+.65*u);arcSeal(c,x,y+10,20+33*u,.29,'#ffc06b',t);
      if(t>=h)for(let i=0;i<10;i++){const a=i*TAU/10+.22,r=20+64*smooth(q);
        line(c,[[x,y+8],point(x,y+8,r*.28,a+.12,.42),point(x,y+8,r*.57,a-.06,.42),point(x,y+8,r,a+.04,.42)],'#ffad56',2.1);}
    }else if(id==='glacier'){
      const draw=strip(v=>[x+(v-.5)*126*u,y-38-11*Math.sin(v*TAU*1.15+t*2)-10*v],0,1,32);
      poly(c,draw.map(([xx,yy])=>[xx+7,yy-22*u]).concat(draw.slice().reverse()),gradient(c,x,y-90,x,y-27,0,'transparent',.55,'#7bd9e15a',1,'#8dffdbb8'));line(c,draw,'#b1ffe7',1.4);
      for(let i=-2;i<=2;i++){const rise=7+(1-Math.abs(i)*.25)*33*u;icicle(c,[x+i*11,y+6-rise*.33],-Math.PI/2+i*.15,rise/27);}
      if(t>=h){for(let i=0;i<6;i++){const a=i*TAU/6,p=point(x,y+8,9+60*smooth(q),a,.46);
        line(c,[[x,y+8],p],'#c6f6ff',1.45);for(const s of [-1,1])line(c,[point(x,y+8,6+35*smooth(q),a,.46),point(p[0],p[1],10+7*q,a+s*1.8,.56)],'#c6f6ff',1);}}
    }else if(id==='sunblade'){
      const py=y-18*(1-u);emberBlade(c,[x,py],mix(-1.5,-.53,u),.8+.66*u);
      const r=14+23*u;for(let i=0;i<7;i++){const a=i*TAU/7-1.5*u,p=point(x,y,r*(1-.58*q),a,.68);feather(c,p,a+.5,.7);}
      if(t>=h)ringHit(c,x,y,q,'#ffaf55',.38,47);
    }else{
      for(let i=0;i<5;i++){const a=i*TAU/5-.5,p=point(x,y,45*(1-u)+17,a,.85);icicle(c,p,a+Math.PI,.6+.15*u);}
      frostBuckler(c,[x,y],.32+1.05*u);if(t>=h){const r=24+13*q;
        const hex=Array.from({length:6},(_,i)=>point(x,y,r,i*TAU/6-.51));poly(c,hex,null,'#a2e9ff',1.4);}
    }
  }
  const runes={insight:'#ffdc87',recall:'#9bf0ce',eclipse:'#bea1fa',flare:'#ff9b53',rimewire:'#aadfff',bulwark:'#83eddf',cinders:'#ff9f86'};
  function cardRune(c,x,y,a,k,col,spirit=false){stamp(c,[x,y],a,k,()=>{
    poly(c,[[-7,-11],[7,-11],[7,11],[-7,11]],'#2e4055cb',col,1.55);
    if(spirit){line(c,[[-5,-3],[-3,-6],[0,-3],[4,-6],[5,-1],[0,4],[-5,-3]],col,1.15);}
    else{star(c,0,0,4.3,col,.24);line(c,[[-3,7],[3,7]],col,.8);}
  });}
  function wardWave(c,x,y,k,col){stamp(c,[x,y],0,k,()=>{
    const rim=[[-23,-12],[-17,-16],[-9,-14],[0,-20],[9,-14],[17,-16],[23,-12],[19,3],[11,13],[0,19],[-11,13],[-19,3]];
    poly(c,rim,col+'30',col,1.9);for(const y of [-7,0,7])line(c,strip(v=>[mix(-12,12,v),y-2.8*Math.sin(v*TAU)],0,1,14),col,1.4);
  });}
  function emberRune(c,x,y,k,col){stamp(c,[x,y],0,k,()=>{
    poly(c,[[-8,7],[-11,0],[-5,-6],[-5,0],[1,-14],[4,-5],[9,-8],[10,1],[6,7],[0,11]],'#df583f',col,1.2);
    poly(c,[[-3,5],[1,-3],[2,1],[5,-1],[4,5],[1,8]],'#ffec9a');
  });}
  function lunarSeal(c,x,y,k,col){stamp(c,[x,y],0,k,()=>{
    c.globalCompositeOperation='source-over';disk(c,0,0,12,'#f4deb1');disk(c,3,-2,11,'#342a50');
    ellipse(c,0,0,17,7,col,1.2);for(const s of [-1,1])line(c,[[s*14,5],[s*11,10],[s*7,11]],col,1.5);
  });}
  function iceNet(c,x,y,w,z,col){
    for(const s of [-1,1])for(const i of [-1,0,1]){const dx=i*w*.34,a=[x+dx-s*w*.54,y-z*.54],b=[x+dx+s*w*.54,y+z*.54];line(c,[a,b],col,1.65);shard(c,...a,3.8,s*.4,col);}
    ellipse(c,x,y+z*.57,w*.85,z*.17,col,1.3);
  }
  function spellTrapMark(c,id,g){const col=runes[id],{x,y,xx,yy}=g;
    switch(id){
      case 'insight':cardRune(c,xx-7,yy,-.18,.90,col);cardRune(c,xx+5,yy-3,.13,.90,col);break;
      case 'recall':cardRune(c,xx,yy,0,1.0,col,true);ellipse(c,xx,yy+10,13,4,col,1.2,.1,2.85);break;
      case 'eclipse':lunarSeal(c,xx,yy,.92,col);break;
      case 'flare':emberRune(c,xx,yy,1.2,col);break;
      case 'rimewire':iceNet(c,xx,yy,16,21,col);break;
      case 'bulwark':wardWave(c,x,y,.83,col);healAfter(c,x,y+14,.15);break;
      case 'cinders':emberRune(c,x,y,.7,col);emberRune(c,xx,yy,1.05,col);break;
    }
  }
  // Contrasting visual grammar: spells rack a sextant arm over the caster, traps spring
  // two counterweighted latches shut. The card-specific glyph/target is still drawn last.
  function castingInstrument(c,g,t,h,trap){
    const u=smooth(phase(t,.03,h)),q=phase(t,h,1),env=t<h?Math.sin(Math.PI*u*.86):.42*(1-q);
    if(env<=0)return;c.save();c.translate(g.x,g.y);c.globalAlpha*=env;
    if(trap){
      for(const s of [-1,1]){const spread=28-17*u,pts=[[s*(spread+14),-13],[s*(spread+7),-11],[s*(spread+3),3],[s*spread,8],[s*(spread+11),4],[s*(spread+15),-3]];
        poly(c,pts,'#474440','#ceb293',1.1);line(c,[[s*(spread+12),-6],[s*(spread+7),1]],'#dcb6c2',1.25);disk(c,s*(spread+10),-8,1.6,'#d5b985');}
    }else{
      const a=-2.46+.87*u;ellipse(c,0,0,31,31,'#2e3433',3.3,-2.73,-.98);
      ellipse(c,0,0,31,31,'#c9b38b',1.2,-2.73,-.98);
      for(let i=0;i<8;i++){const b=-2.65+i*.217;line(c,[point(0,0,31,b),point(0,0,i%2?28:26,b)],'#e6d4ad',.85);}
      const p=point(0,0,34,a);poly(c,[p,point(0,0,25,a-.092),point(0,0,26,a+.079)],'#d2bb8e','#51493c',.65);
    }c.restore();
  }
  function spellTrap(c,id,g,t,h){
    const u=smooth(phase(t,0,h)),q=phase(t,h,1),col=runes[id],{x,y,xx,yy}=g;
    const bend=(v,cross,loft)=>g.at(v,cross*Math.sin(Math.PI*v),loft*Math.sin(Math.PI*v));
    if(id==='insight'){
      const nodes=[[-22,6],[-5,-15],[9,-3],[23,-21],[14,11]],count=1+Math.floor(4*u);
      const stars=nodes.slice(0,count).map(([a,b])=>[x+a,y+b]);line(c,stars,col,1.2);for(const p of stars)star(c,...p,4,col,.24);
      for(const s of [-1,1]){const v=smooth(phase(t,.16+(s+1)*.055,h)),p=bend(v,s*27,23);cardRune(c,p[0]+s*8*v,p[1]-q*(s+1)*2,s*(.08+.18*v),.55+.62*v,col);}
    }else if(id==='recall'){
      ellipse(c,x,y+4,23,7,col,1.6);const p=bend(u,12,42);
      for(let i=0;i<5;i++){const a=i*TAU/5+u,r=(1-u)*32+3,z=point(...p,r,a,.64);shard(c,...z,3*(1-u)+1,a,col);}
      line(c,strip(v=>bend(v,12,42),Math.max(0,u-.30),u),col+'83',1.7);cardRune(c,...p,-.24*(1-u),.35+.95*u,col,true);
      if(t>=h)ellipse(c,xx,yy+12,11+18*q,3+4*q,col,1.25,.22,2.95);
    }else if(id==='eclipse'){
      const r=40-17*u+6*q;lunarSeal(c,xx,yy-36*(1-u),.65+.7*u,col);
      for(const s of [-1,1]){const a=s<0?Math.PI:0;ellipse(c,xx,yy+5,r,r*.42,col,1.8,a-.79,a+.79);}
      if(t>=h)for(const s of [-1,1])line(c,[[xx+s*15,yy+10],[xx+s*12,yy+17],[xx+s*5,yy+19]],col,2.0);
    }else if(id==='flare'){
      const vein=v=>g.at(v,Math.sin(v*Math.PI*7)*Math.sin(Math.PI*v)*10);
      if(t<h){const pts=strip(vein,0,u,24);line(c,pts,col+'74',5);line(c,pts,'#ffe39a',1.5);emberRune(c,...vein(u),1.03,col);}
      else{for(let i=-2;i<=2;i++)emberRune(c,xx+i*(5+5*q),yy-(1-Math.abs(i)*.32)*24*Math.sin(Math.PI*q),1.4-Math.abs(i)*.33,col);ringHit(c,xx,yy,q,col,.41);}
    }else if(id==='rimewire'){
      for(const s of [-1,1]){const at=v=>bend(v,s*32,9);line(c,strip(at,Math.max(0,u-.49),u),col,1.55);shard(c,...at(u),5,s*.43,col);}
      iceNet(c,xx,yy,(38-17*u)*(1+.08*q),12+35*u,col);
    }else if(id==='bulwark'){
      // The outgoing point identifies the attacker, not a recipient of damage. Water and recovery stay on the defended side.
      const where=g.at(.12),p=[mix(x,where[0],u),mix(y,where[1],u)];wardWave(c,...p,.48+1.13*u-.24*q,col);
      if(t<h){const intake=strip(v=>bend(v,0,9),mix(.56,.12,u),mix(.62,.14,u));line(c,intake,'#f2e7bd',2.7);}
      else{ringHit(c,...p,q,col,.34,41);healAfter(c,x,y+2,q);}
    }else if(id==='cinders'){
      const charge=smooth(phase(t,0,.36)),rebound=smooth(phase(t,.36,h));
      for(let i=0;i<5;i++){const a=i*TAU/5,p=point(x,y,9+13*(1-charge)+4*q,a,.69);emberRune(c,...p,.49,col);}
      if(t<.36){const p=g.at(mix(.59,0,charge));star(c,...p,5,'#ffdeb1',g.angle);}
      else if(t<h){const at=v=>bend(v,0,14),p=at(rebound);line(c,strip(at,Math.max(0,rebound-.32),rebound),col,2.4);emberRune(c,...p,1.26,col);}
      else{ringHit(c,xx,yy,q,col,.53,43);for(let i=0;i<7;i++){const a=i*TAU/7,z=point(xx,yy,8+29*q,a,.62);shard(c,z[0],z[1]-12*Math.sin(q*Math.PI),3.7-q,a,col);}}
    }
  }
  function fracture(c,x,y,t,h,color,bits){
    if(t<h){const p=smooth(phase(t,0,h));burst(c,x,y,12+14*p,color);disk(c,x,y,1+3.5*p,'#ffeedb');
      for(let i=0;i<6;i++){const a=i*TAU/6+.32,r=(15+bits[i].b*14)*p;
        line(c,[[x,y],point(x,y,r*.41,a+.14,.84),point(x,y,r*.67,a-.09,.84),point(x,y,r,a+.05,.84)],color,1.35);}
      return;
    }
    const q=phase(t,h,1),speed=1-(1-q)**2.8;ringHit(c,x,y,q,color,.46,78);
    // The broken fault retains a dark bevel while the brighter fragments peel away from it.
    c.save();c.globalCompositeOperation='source-over';c.globalAlpha*=(1-q)*.86;
    for(let i=0;i<5;i++){const a=i*TAU/5+.12,b=bits[i],r=18+21*b.c,p=point(x,y,r*.35,a-.25,.54),v=point(x,y,r*(.65+.35*speed),a+.1,.54);
      poly(c,[p,point(x,y,r*.72,a-.12,.54),v,point(x,y,r*.62,a+.17,.54)],'#242538',color,.8);}
    c.restore();
    for(let i=0;i<18;i++){
      const b=bits[i],a=b.a*TAU,d=(14+b.b*61)*speed,px=x+Math.cos(a)*d,py=y+Math.sin(a)*d*.61-(15+b.b*36)*Math.sin(Math.PI*q)+24*q*q;
      if(i%4){shard(c,px,py,(3+b.c*6.5)*(1-q*.55),a+b.d*5*q,i%3?color:'#b19a75');}
      else {const rad=3+4*b.c,spin=a+q*(2+b.d);ellipse(c,px,py,rad,rad*.66,'#423b31',3,spin,spin+1.83);ellipse(c,px,py-.65,rad,rad*.66,'#d8ba83',1.1,spin,spin+1.83);}
    }
    if(q>.30){const v=phase(q,.30,1);for(const b of bits.slice(28,33)){
      const px=x+(b.b-.5)*57+5*Math.sin(v*3+b.a*TAU),py=y+(b.d-.5)*15-v*(11+28*b.c);
      c.save();c.globalAlpha*=Math.sin(v*Math.PI);line(c,[[px-1.8,py+.8],[px+1.5,py-.6]],'#d1b58c',1.1);c.restore();}}
  }
  function healAfter(c,x,y,t){
    const r=12+13*smooth(t);ellipse(c,x,y+4,r,r*.23,'#83dcb49c',.9);
    for(let i=0;i<3;i++){const p=[x+(i-1)*12,y-8-t*(8+i*3)-(i%2)*6],s=i===1?3.5:2;
      line(c,[[p[0]-s,p[1]],[p[0]+s,p[1]]],'#afffd9',1.6);line(c,[[p[0],p[1]-s],[p[0],p[1]+s]],'#afffd9',1.6);}
  }
  // Entrance scenery is drawn around the grounded slot; the app moves the actual 3D miniature.
  // Local +x is the direction of entry. u reaches 1 on the landing frame; q is the aftershock.
  function dragonEntry(c,u,q){
    const at=(v,lane=0)=>[-110*(1-v)+lane*6*Math.sin(Math.PI*v),-123*(1-v*v)+lane*(1-v)*7];
    if(q<.64){
      const tail=Math.min(1,Math.max(0,u-.54)+q/.64*.54);
      for(const lane of [-1,0,1]){
        const pts=strip(v=>at(v,lane),tail,u,20);
        ribbon(c,pts,v=>(lane?1.15:3.3)*Math.sin(Math.PI*v*.88)*(1-q),'#8ccfffbc');
      }
      for(let i=0;i<5;i++){
        const v=u-i*.095+q*.65;if(v<=0||v>1)continue;
        const [x,y]=at(v,i%2?1:-1);star(c,x,y,(i?2.6:7)*(1-q),'#fff1be',.28,1.16);
      }
    }
    if(u===1){
      ringHit(c,0,0,q,'#99dfff',.28,62);
      for(let i=0;i<7;i++){const a=i*TAU/7-.41,p=point(0,0,13+49*(1-(1-q)**2),a,.32);
        star(c,p[0],p[1]-14*Math.sin(q*Math.PI),2+4*(1-q),i%2?'#bce8ff':'#ffe3a4',.27);}
    }
  }
  function phoenixEntry(c,u,q){
    const turn=u*TAU*1.12+q*.62,spread=1-.46*u+.78*q;
    for(let i=0;i<5;i++){
      const a=turn+i*TAU/5,at=v=>{const z=a-(1-v)*(.54+.36*u),r=(36+12*v)*spread;return [r*Math.cos(z),-44*(1-u)-7+14*spread*Math.sin(z)-15*(1-v)-19*q];};
      const pts=strip(at,0,1,16);ribbon(c,pts,v=>3.5*Math.sin(Math.PI*v),'#ff7950b5');
      const p=at(1),b=at(.96);feather(c,p,Math.atan2(p[1]-b[1],p[0]-b[0]),.65+.46*u);
    }
    if(u===1){
      for(let i=0;i<7;i++){
        const x=(i-3)*8,z=1-Math.abs(i-3)*.14,ht=(16+26*Math.sin(Math.PI*q))*z*(1-q);
        const pts=strip(v=>[x*(.55+v*.68)+Math.sin(v*4+i)*3*v,-v*ht],0,1,12);
        ribbon(c,pts,v=>(3.4+2*z)*(1-v)**.66,'#ff8745c9');
      }
    }
  }
  function golemEntry(c,u,q,bits){
    const growth=.48*u+.52*(1-(1-q)**3);
    for(let i=0;i<7;i++){
      const a=i*TAU/7+.18,r=(46+16*bits[i].b)*growth,loc=(v,k)=>point(0,0,r*v,a+k,.40);
      const fracture=[loc(.12,0),loc(.33,.18),loc(.51,-.09),loc(.69,.06),loc(1,-.10)];
      c.save();c.globalCompositeOperation='source-over';line(c,fracture,'#32293a',4);c.restore();line(c,fracture,'#daa0f6',1.35);
      line(c,[fracture[2],loc(.69,-.36),loc(.91,-.41)],'#b988d8',.85);
    }
    if(u===1)for(let i=0;i<13;i++){
      const b=bits[i],a=i*TAU/13+b.a*.3,p=point(0,0,9+(17+33*b.c)*(1-(1-q)**2),a,.40);
      p[1]-=(19+30*b.b)*Math.sin(Math.PI*q);rock(c,p,(.066+.087*b.c)*(1-.38*q),b.d*TAU+1.7*q);
    }
  }
  function serpentEntry(c,u,q){
    for(let i=0;i<3;i++){
      const at=v=>point(0,0,(5+46*v)*(.65+.35*u+.42*q),i*TAU/3+u*4.5+q*1.2+v*4.7,.30);
      const pts=strip(at,0,1,28);ribbon(c,pts,v=>Math.sin(Math.PI*v)*(3.3-q),'#49d6b69c');
      line(c,pts.slice(10,26),'#b1ffde',1.3);
    }
    if(u===1){for(const side of [-1,1]){
      const at=v=>[side*(8+v*(22+28*q)),-(13+26*Math.sin(Math.PI*q))*Math.sin(v*Math.PI*.88)*(1-.52*q)+v*5];
      const pts=strip(at,0,1,18);ribbon(c,pts,v=>3.8*Math.sin(v*Math.PI),'#60e6cf');line(c,pts.slice(7,14),'#e1ffeb',1.6);
      for(let i=0;i<4;i++){const p=at(.39+i*.14);droplet(c,p[0]+side*(4+i*q*4),p[1]-(5+i*3)*Math.sin(Math.PI*q),1.4+(i%2)*.6);}
    }}
  }
  function oathSeal(c,x,y,r){
    const diamond=[[x-r,y],[x,y-r*.38],[x+r,y],[x,y+r*.38],[x-r,y]];
    line(c,diamond,'#ffcb75',2);line(c,diamond.map(([a,b])=>[mix(x,a,.78),mix(y,b,.78)]),'#ffe7a1',.85);
    // The blade is an engraving in the floor, not another weapon floating beside the miniature.
    poly(c,[[x-9,y+3],[x+1,y-2.5],[x+12,y-4.7],[x+4,y-.3],[x-8,y+4]],'#fff2bc');
    line(c,[[x-10,y+.1],[x-6,y+5.8]],'#ffd47b',2);line(c,[[x-13,y+6],[x-8,y+3]],'#ffcb75',1.7);
  }
  function knightEntry(c,u,q){
    for(let i=0;i<3;i++){
      const p=phase(u,i*.23,i*.23+.22);if(!p)continue;
      const x=-67+21*i,y=-8+(i%2)*8;
      c.save();c.globalAlpha*=p*(1-.74*q);line(c,[[x-7,y-3],[x+3,y],[x-6,y+3]],'#ffdc90',1.8);c.restore();
    }
    oathSeal(c,0,0,19+18*u);if(u===1){
      const r=37+19*q;for(let i=0;i<4;i++){
        const a=i*TAU/4,p=point(0,0,r,a,.38);star(c,...p,2+5*(1-q),'#fff1a7',.20);
        line(c,[point(0,0,r-5,a-.24,.38),p,point(0,0,r-5,a+.24,.38)],'#ffd373',1.35);
      }
    }
  }
  function crescent(c,x,y,r){
    c.save();c.translate(x,y);c.rotate(-.43);c.beginPath();c.arc(0,0,r,-Math.PI*.38,Math.PI*.72);
    c.quadraticCurveTo(r*.32,r*.22,r*Math.cos(-Math.PI*.38),r*Math.sin(-Math.PI*.38));c.closePath();c.fillStyle='#c1ebff';c.fill();c.restore();
  }
  function wolfEntry(c,u,q){
    crescent(c,-43,-44,11);star(c,-30,-47,2.8,'#e5fcff');
    for(let i=0;i<3;i++){
      const at=v=>[-82+82*v,-9+i*3.8-11*Math.sin(v*Math.PI)+3*Math.sin(v*6)];
      const pts=strip(at,Math.min(1,Math.max(0,u-.56)+q*.56),u,16);
      ribbon(c,pts,v=>(i===1?2.25:1.05)*Math.sin(v*Math.PI),'#aceaff');
    }
    for(let i=0;i<4;i++){
      if(u<(i+1)*.23)continue;const x=-56+i*17,y=(i%2)*5-4;
      for(let j=-1;j<=1;j++)line(c,[[x-4,y+j*2.3],[x+3,y+j*2-3]],'#d5f5ff',1.4);
    }
    if(u===1)for(let i=0;i<9;i++){
      const a=i*TAU/9+.16,p=point(0,0,6+34*(1-(1-q)**2),a,.35);
      shard(c,p[0],p[1]-19*Math.sin(q*Math.PI),2.4+(1-q)*2.2,a+q,'#96dcff');
    }
  }
  const entrances={dragon:dragonEntry,phoenix:phoenixEntry,golem:golemEntry,serpent:serpentEntry,knight:knightEntry,wolf:wolfEntry,
    chimera(c,u,q){ // The frost trail curls along the floor; hot pinions descend from the other side.
      for(let i=0;i<4;i++){const v=clamp((u-.11*i)*2),x=-57+i*14,y=i%2?-1:4;
        if(v>0)icicle(c,[x-4*q,y],-1.05+i*.11,(.48+.16*(i%2))*v);
        feather(c,[18+12*i-12*u+q*10,-44+32*u+i*4-12*q],.78-.65*u,.62+.18*i);}
      if(q>0){ringHit(c,0,0,q,'#9ee6ff',.28,47);for(const s of [-1,1])feather(c,[s*(18+32*q),3-16*Math.sin(Math.PI*q)],s*.72,1.1-.44*q);}
    },
    hierophant(c,u,q){ // The prism regalia settle behind the independently arriving model.
      const r=20+16*u+14*q;sevenStarSeal(c,0,1,r,.30);ellipse(c,0,1,r*1.17,r*.36,'#cbb7ff',1.4);
      for(let i=0;i<7;i++){const a=i*TAU/7,p=point(0,-12-40*(1-u)-9*q,r*.96,a,.34),h=4+7*u;
        line(c,[p,[p[0],p[1]-h]],'#c9b6f0',1);star(c,p[0],p[1]-h,3.6,'#fff2bb');}
    }
  };
  // Slot-local landmarks complement the body's world-space flight rather than drawing a second model.
  for(const id of Object.keys(kin))entrances[id]=(c,u,q)=>{
    const col=elements[id],r=20+12*u+10*q;
    if(id==='oracle'){
      for(let i=0;i<3;i++){const a=u*1.8+i*TAU/3,p=point(0,-43*(1-u),r,a,.43);star(c,...p,5,col,.14);}
      ellipse(c,0,-43*(1-u),r,r*.43,col,1.7);sigil(c,id,0,-29*(1-u),u*1.4,.9,col);
    }else if(id==='bastion'){
      for(let i=-2;i<=2;i++){const k=clamp(u*1.5-Math.abs(i)*.16)+.4*q;sigil(c,id,i*(9+5*q),3-Math.abs(i)*2,i*.16,.05+k*(1.4-.17*Math.abs(i)),col);}
    }else if(id==='manta'){
      for(const s of [-1,1]){const at=v=>[s*(9+v*(24+23*q)),-9-32*(1-u)-8*Math.sin(v*Math.PI)+v*7];ribbon(c,strip(at,0,1),v=>3.5*Math.sin(Math.PI*v),col);}
      crescent(c,-30+16*u,-52+39*u,10);ellipse(c,0,0,r,r*.26,col,1.45);
    }else if(id==='raptor'){
      for(let i=0;i<4;i++){const p=phase(u,i*.11,i*.11+.63),x=-(1-p)*(62+i*4)+i*4,y=-(1-p*p)*(79-i*8);line(c,[[x-8,y-11],[x,y]],col,1.8);sigil(c,id,x,y,.8,.75,col);}
    }else if(id==='lynx'){
      for(let i=0;i<4;i++){const v=clamp((u-i*.16)*4);if(!v)continue;const x=-61+16*i,y=-5-12*(i%2);sigil(c,id,x,y,-.2*(i%2),.83*v,col);}
      ellipse(c,0,0,r,r*.28,col,1.3,0,Math.PI);
    }else{
      for(let i=0;i<3;i++){const a=i*TAU/3+u;const tip=point(0,0,13+22*q,a,.34);line(c,[[tip[0]-18*(1-u),-68+20*i], [tip[0]+6,-47+i*11],[tip[0]-8,-28+i*6],tip],col,1.5);}
    }
  };
  function tributeDiamond(c,x,y,r,col){poly(c,[[x,y-r],[x+r*.64,y],[x,y+r],[x-r*.64,y]],null,col,1.45);}
  function summonScenery(c,g,fx,t,h){
    const u=smooth(phase(t,0,h)),q=phase(t,h,1),id=fx.cardId;
    c.save();c.translate(g.x,g.y);c.scale(fx.facing,1);
    if(Object.hasOwn(entrances,id)){
      const col=elements[id],r=28+9*(1-u)+17*smooth(q);
      // Six physical iris leaves retract under the socket instead of a luminous floor fill.
      c.save();c.globalAlpha*=.65+.28*u;const a0=.14+.42*u-.14*q;
      for(let i=0;i<6;i++){
        const a=a0+i*TAU/6,lip=r*(.49+.38*u),leaf=[point(0,1,r,a,.34),point(0,1,r,a+.74,.34),point(0,1,lip,a+1.21,.34),point(0,1,lip*.94,a+.64,.34)];
        poly(c,leaf,i%2?'#45423a':'#5e5847','#1c2626',.8);line(c,[leaf[0],leaf[1]],i%2?col:'#d7c096',1.1);
      }arcSeal(c,0,1,r+2,.34,col,a0);c.restore();entrances[id](c,u,q,fx.bits);
      if(t>=h){const v=1-(1-q)**2;
        for(const s of [-1,1]){const x=s*(r+5+7*v),y=3-10*Math.sin(Math.PI*q);
          line(c,[[s*r,2],[x,y]],col+'95',1.2);sigil(c,id,x,y,s*(-.22-.34*v),.55+.16*(1-q),col);}}
    }
    else arcSeal(c,0,0,23+13*u,.30,fx.color,.45*t);
    if(fx.tributeCount&&t>=h){
      const n=fx.tributeCount,r=22+16*q;
      ellipse(c,0,0,r+9,r*.31,'#f9d091ad',1.35);
      for(let i=0;i<n;i++){const x=n===1?0:(i?1:-1)*10;tributeDiamond(c,x,8-14*q,4.5*(1-.4*q),'#fff1b9');}
    }
    c.restore();
  }
  function offeringRite(c,g,fx,t,h){
    const {x,y,xx,yy}=g,col=Object.hasOwn(elements,fx.cardId)?elements[fx.cardId]:fx.color;
    const release=smooth(phase(t,.15,h)),after=phase(t,h,1),source=1-smooth(phase(t,.42,h));
    if(source>0){
      c.save();c.globalAlpha*=source;
      arcSeal(c,x,y,19+10*Math.sin(t*Math.PI*1.7),.31,'#f4cf91',-t*2.1);
      beam(c,x,y,11,19+34*release,col);
      // A pair of low reliquary clasps fold inward as the offering is lifted from its base.
      for(const s of [-1,1]){const px=x+s*(24-10*release),py=y-4-12*release;
        poly(c,[[px+s*5,py-8],[px+s*8,py+1],[px,py+5],[px-s*5,py+3],[px+s*2,py-1]],'#f3c47c30','#f4cb88',1.15);}
      tributeDiamond(c,x,y-10-25*release,5+3*release,'#ffecbe');c.restore();
    }
    // A sideways loop keeps the stream legible even when the offering and arrival share a slot.
    const nearSlot=1-clamp(g.d/77),loft=32+Math.min(41,g.d*.16)+14*nearSlot;
    for(const lane of [-1,1]){
      const at=v=>{const arc=Math.sin(Math.PI*v),ripple=Math.sin(TAU*v)*arc;
        return [mix(x,xx,v)+fx.facing*(8*arc+43*nearSlot*ripple)+lane*4*ripple,mix(y,yy,v)-loft*arc-4*lane*ripple];};
      const tail=Math.min(1,Math.max(0,release-.42)+.42*after),pts=strip(at,tail,release,25);
      ribbon(c,pts,v=>(lane===1?2.4:1.45)*Math.sin(v*Math.PI*.88),lane===1?'#ffd690b9':col);
      if(release>0&&t<h){const p=at(release);star(c,...p,lane===1?4:2.6,lane===1?'#fff2ca':col,.38);}
    }
    if(t>=h){ringHit(c,xx,yy,after,'#f5d79f',.31,26);tributeDiamond(c,xx,yy-4,6*(1-.6*after),'#fff0c0');
      for(const s of [-1,1]){const r=14+11*after;line(c,[[xx+s*r,yy-2],[xx+s*(r+4),yy+1],[xx+s*r,yy+4]],'#f2c883',1.5);}}
  }
  // Each offering has its own transparent sculpture canvas (including duplicate IDs at different UIDs).
  // Do not draw the resulting creature here: the subsequent summon event owns that entire entrance.
  function sculpture(c,fx,item,x,y,w,alpha=1,roll=0){
    if(w<1||alpha<=0||!globalThis.ArcArt)return;
    const view=globalThis.ArenaCamera?.model(item.side??fx.side)||{yaw:.74,pitch:.45};
    const key=Math.round(view.yaw*100)+'/'+Math.round(view.pitch*100);
    if(!item.sprite){item.sprite=fx.doc.createElement('canvas');item.sprite.width=288;item.sprite.height=224;}
    if(key!==item.view){
      ArcArt.draw(item.sprite,item.id,{scene:'field',...view,guard:item.guard,equipment:item.equipment});item.view=key;
      // The soul texture contains only the outside edge of the chosen model's alpha mask.
      // Never composite its original colours or its filled silhouette onto the field.
      if(item.soulColor){
        if(!item.outline){item.outline=fx.doc.createElement('canvas');item.outline.width=288;item.outline.height=224;}
        const a=item.outline.getContext('2d');a.save();a.clearRect(0,0,288,224);
        for(const [dx,dy] of [[4,0],[-4,0],[0,4],[0,-4]])a.drawImage(item.sprite,dx,dy);
        a.globalCompositeOperation='source-in';a.fillStyle=item.soulColor;a.fillRect(0,0,288,224);
        a.globalCompositeOperation='destination-out';a.drawImage(item.sprite,0,0);a.restore();
      }
    }
    const height=w*224/288,foot=.91-.39*Math.sin(view.pitch);
    c.save();c.globalCompositeOperation='source-over';c.globalAlpha*=alpha;c.translate(x,y);c.rotate(roll);
    c.drawImage(item.outline||item.sprite,-w/2,-height*foot,w,height);c.restore();
  }
  function offeringOrigin(fx,m,i,w,h,unit){
    const field=m.zone==='field',p=field&&Number.isInteger(m.slot)?globalThis.ArenaCamera?.footprint(fx.side,m.slot):null;
    const fan=(i+1)/(fx.materials.length+1),x=(m.x??p?.x??(.19+.62*fan))*w;
    let y=(m.y??p?.y??(fx.side?.18:.95))*h;
    const size=p?Math.min(p.w/unit,w*.94):126;
    if(!field)y=clamp(y,Math.min(h*.30,size*.61),h*.975);
    return {x,y,size};
  }
  function fuseFigures(c,fx,cx,ground,t,w,h,unit){
    const hit=preludes.fusion.release,u=smooth(phase(t,.24,hit)),q=phase(t,hit,1),cy=ground-30;
    if(t<hit){
      const ghosts=fx.materials.map((m,i)=>{
        const a=offeringOrigin(fx,m,i,w,h,unit),s=i%2?1:-1,angle=u*TAU;
        // First pull each figure to a distinct side of the gate, then let the pair trade depth twice.
        const at=v=>{const e=smooth(phase(v,0,.38)),turn=phase(v,.34,1),r=(1-turn)*Math.min(96,w*.17);
          return [mix(a.x,cx+s*r*Math.cos(turn*TAU*1.13),e),
            mix(a.y,cy+s*9*(1-turn),e)-18*Math.sin(e*Math.PI)-s*r*.47*Math.sin(turn*TAU*1.13)];};
        const [x,y]=fx.reduce?[a.x,a.y]:at(u),col=elements[m.id]||'#ffe7ae';
        if(!fx.reduce&&u>0){const pts=strip(at,Math.max(0,u-.27),u,24);ribbon(c,pts,v=>1+5*v,col+'9a');line(c,pts,col,1.25);}
        const radius=m.zone==='hand'?25:31;c.save();c.globalAlpha*=1-u;ellipse(c,a.x,a.y,radius,radius*.30,col,1.8);
        if(m.zone==='hand')poly(c,[[a.x-radius,a.y-6],[a.x+23,a.y-6],[a.x+radius,a.y+4],[a.x-22,a.y+4]],null,col,1.2);c.restore();
        const shrink=fx.reduce?1:1-.96*smooth(phase(u,.78,1)),size=(fx.reduce?a.size:mix(a.size,127,smooth(phase(u,0,.47))))*shrink;
        return {m,x,y,size,alpha:1-smooth(phase(u,.90,1)),roll:fx.reduce?0:s*.21*Math.sin(angle),depth:fx.reduce?a.y:y};
      });
      ghosts.sort((a,b)=>a.depth-b.depth);for(const g of ghosts)sculpture(c,fx,g.m,g.x,g.y,g.size,g.alpha,g.roll);
      if(u>0){c.save();c.globalAlpha*=u*.72;arcSeal(c,cx,ground,fx.reduce?27:39-12*u,.33,'#deb7ff',fx.reduce?0:u);c.restore();}
    }else if(fx.reduce){ellipse(c,cx,cy,29,14,'#a7efff',1.8);ellipse(c,cx,cy,18,24,'#ffc38e',1.8);star(c,cx,cy,12,'#fff4c8',.25);}
    else{
      const e=1-(1-q)**2;
      // The two reagent orbits lock into a physical armillary bearing, then open.
      for(const s of [-1,1])stamp(c,[cx,cy],s*(.62+.30*e),1,()=>{
        const a=20+49*e,b=9+19*e;ellipse(c,0,1,a,b,'#26302d',4.1);ellipse(c,0,0,a,b,s>0?'#a4c9c1':'#cba77a',2.25);
        for(let i=0;i<3;i++){const theta=i*TAU/3+.7*s,p=[a*Math.cos(theta),b*Math.sin(theta)];disk(c,...p,1.8,'#eed7ac');}
      });
      for(let i=0;i<8;i++){const a=i*TAU/8+.13,p=point(cx,cy,11+e*(i%2?56:69),a,.68);shard(c,...p,(1-q)*5+1,a,i%2?'#9ac9c7':'#d1a06e');}
      burst(c,cx,cy,34*(1-q),'#fff1ce');ringHit(c,cx,ground,q,'#d3b58f',.29,50);
    }
  }
  function altarRite(c,fx,cx,ground,t,w,h,unit){
    const quiet=fx.reduce,hit=preludes.ritual.release,open=quiet?1:smooth(phase(t,0,.235)),q=phase(t,hit,1);
    const r=43*open,cy=ground-22;
    // Physical stepped altar is the ritual spell's own sculpture, not a recoloured summoning circle.
    c.save();c.globalAlpha*=open;
    arcSeal(c,cx,ground,r+9,.30,'#bda888',quiet?0:.21*open);sevenStarSeal(c,cx,ground,r+1,.30);
    sculpture(c,fx,fx.altar,cx,ground+(quiet?0:14*(1-open)),155*(.80+.2*open));c.restore();
    for(let i=0,n=fx.materials.length;i<n;i++){
      const m=fx.materials[i],a=offeringOrigin(fx,m,i,w,h,unit),start=.26+.18*i/n,end=hit-.018-.08*(n-i-1)/n;
      if(t>=end)continue;
      if(t<start){if(m.zone==='field')sculpture(c,fx,m,a.x,a.y,a.size);continue;}
      const v=smooth(phase(t,start,end)),lift=quiet?0:23*Math.sin(v*Math.PI),col=elements[m.id]||'#e1c7ff';
      const burn=quiet?1-Number(v>.66):1-smooth(phase(v,.16,.82));
      c.save();c.globalAlpha*=1-v;arcSeal(c,a.x,a.y,27,.32,'#ffdf9b',quiet?0:v);c.restore();
      sculpture(c,fx,m,a.x,a.y-lift,quiet?a.size:a.size*(.36+.64*burn),burn);
      if(v>.20){const z=smooth(phase(v,.20,1)),s=i%2?1:-1,at=d=>[mix(a.x,cx,d)+s*25*Math.sin(d*Math.PI),mix(a.y-15,cy,d)-38*Math.sin(d*Math.PI)];
        if(quiet){tributeDiamond(c,cx+(i-(n-1)*.5)*10,cy,5,'#ffdf91');}
        else {const pts=strip(at,Math.max(0,z-.40),z);ribbon(c,pts,k=>1.2+3*k,col);star(c,...at(z),5.5,'#fff1c5',.28);}}
    }
    if(t>=hit){const rise=quiet?1:smooth(phase(q,0,.30));
      const top=cy-(quiet?73:112)*rise,rad=quiet?17:18+8*rise;
      beam(c,cx,cy,rad,cy-top,'#d0bd90');sevenStarSeal(c,cx,top,quiet?16:14+8*rise,.48);
      if(!quiet){for(let i=0;i<7;i++){const a=i*TAU/7+.35,p=point(cx,cy,35-12*rise,a,.34),yy=p[1]-(23+(i%3)*21)*rise;
          line(c,[[p[0],yy+3],[p[0],yy+10]],'#bfad8f',.85);shard(c,p[0],yy,3.4,a,'#e4cb91');}
        ellipse(c,cx,ground,47+15*q,13+5*q,'#c9ae85',1.65);}
    }
  }
  function spiritChain(c,at,from,to,count){
    for(let i=0;i<count;i++){
      const t=(i+.5)/count;if(t<from||t>to)continue;
      const a=at(t-.42/count),b=at(t+.42/count),dx=b[0]-a[0],dy=b[1]-a[1],r=Math.hypot(dx,dy)*.53;
      stamp(c,at(t),Math.atan2(dy,dx),1,()=>{ellipse(c,0,0,r,i%2?2.8:1.2,'#cca2ff',2);ellipse(c,0,-.45,r,i%2?2.8:1.2,'#fff0ff',.75,.16,2.25);});
    }
  }
  function openGrave(c,x,y,trap,open,alpha){
    if(alpha<=0||open<=0)return;
    c.save();c.translate(x,y);c.globalAlpha*=alpha;c.globalCompositeOperation='source-over';
    if(trap){
      // Two split slabs expose a deep angular vault; the bars slide away from one another.
      const r=8+24*open;poly(c,[[-r,0],[-r+10,-9],[r-7,-9],[r,0],[r-10,9],[-r+7,9]],'#170f2c','#db9dff',1.6);
      for(const s of [-1,1])stamp(c,[s*22*open,0],s*.14*open,1,()=>{
        const p=[[0,-12],[s*15,-10],[s*20,2],[s*13,10],[0,12],[s*4,4],[0,-2],[s*3,-6]];
        poly(c,p,'#3c324d','#a98fb1',1.4);line(c,[[s*10,-8],[s*13,-1],[s*10,7]],'#b39fbe',1.4);
      });
      for(let i=-2;i<=2;i++)line(c,[[i*r*.28,-3],[i*r*.28+1.6,3]],'#a18aab',1.05);
    }else{
      const r=5+35*open;c.save();c.translate(0,1);c.scale(1,.31);disk(c,0,0,r,'#142b29');c.restore();arcSeal(c,0,0,r,.30,'#a8c9b7',.24);
      for(let i=0;i<8;i++){
        const a=i*TAU/8-.16,leaf=[point(0,0,r*.44,a,.30),point(0,0,r*.77,a-.15,.40),point(0,-5*open,r*1.14,a,.38),point(0,0,r*.77,a+.15,.40)];
        poly(c,leaf,'#398d7f','#bbf9d7',1.1);
      }
      ellipse(c,0,0,r*.49,r*.14,'#ebffee',2);
    }c.restore();
  }
  function revival(c,fx,g,t,w,h){
    const trap=fx.cardId==='soulcall',quiet=fx.reduce,graveAt=fx.graveAt/fx.duration,soulAt=fx.contact;
    const gx=fx.gx*w,gy=fx.gy*h,base=Math.max(g.y,Math.min(90,h*.27)),col=trap?'#dfacff':'#b8ffe1';
    if(t<graveAt){
      const u=phase(t,0,graveAt),lit=quiet?1:smooth(phase(u,0,.25)),lift=quiet?0:(trap?5:12)*lit;
      c.globalAlpha*=.35+.65*lit;
      // A split meridian frames the reliquary like a plate in a specimen atlas.
      for(const s of [-1,1]){const a=s<0?Math.PI:0,rx=trap?33:38,ry=trap?27:34;
        ellipse(c,g.x,base-24,rx,ry,'#423f36',3.5,a-.8,a+.78);ellipse(c,g.x,base-24.7,rx,ry,trap?'#b8a0bc':'#b7b58c',1.25,a-.8,a+.78);}
      if(base>g.y+2)line(c,[[g.x,g.y],[g.x,base]],col,1);
      if(trap){
        for(const s of [-1,1]){const arm=quiet?31:25+10*lit;line(c,[[g.x+s*(arm-8),base+4],[g.x+s*arm,base-2],[g.x+s*arm,base-21]],'#d49cff',2.2);}
      }else{arcSeal(c,g.x,base,quiet?29:23+10*lit,.28,'#f0d599',quiet?0:u*.58);}
      sculpture(c,fx,fx.relic,g.x,base-lift,trap?137:143,.70+.30*lit,quiet?0:(trap?-.04:.1)*(1-lit));return;
    }
    if(t<soulAt){
      const u=phase(t,graveAt,soulAt),travel=quiet?1:smooth(phase(u,0,.60)),route=flight(g.x,base-11,gx,gy);
      const at=v=>route.at(v,0,Math.sin(Math.PI*v)*(trap?16:35));
      if(quiet){line(c,[at(0),at(1)],trap?'#c495df80':'#a8eccd86',1.35);}
      else if(trap){spiritChain(c,at,smooth(phase(u,.67,1)),travel,clamp(Math.round(route.d/12),5,36));}
      else{const tail=Math.min(travel,Math.max(0,travel-.55)+.55*smooth(phase(u,.68,1))),pts=strip(at,tail,travel);
        ribbon(c,pts,v=>.8+3.8*v,'#69e1beae');line(c,pts,'#ffeab7',1.15);if(u<.68)star(c,...at(travel),6,'#faffdc',.28);}
      openGrave(c,gx,gy,trap,quiet?1:smooth(phase(u,.46,.88)),1);return;
    }
    const u=phase(t,soulAt,1),leg=flight(gx,gy,g.xx,g.yy),up=smooth(phase(u,0,.21)),drift=smooth(phase(u,.16,.90));
    const move=trap?clamp(drift+.021*Math.sin(drift*TAU*3)):drift;
    const at=v=>leg.at(v,0,Math.sin(Math.PI*v)*(trap?14:37)),[px,py]=at(move);
    openGrave(c,gx,gy,trap,quiet?1:1-.43*move,1-smooth(phase(u,.20,.77)));
    if(quiet){
      // Two stationary exposures replace the journey; no flash, oscillation or screen-crossing motion.
      line(c,[[gx,gy],[g.xx,g.yy]],trap?'#b894d687':'#94d7be8c',1.25);
      sculpture(c,fx,fx.soul,gx,gy-4,87,1-smooth(phase(u,.32,.66)));
      sculpture(c,fx,fx.soul,g.xx,g.yy-3,59,smooth(phase(u,.32,.66))*(1-smooth(phase(u,.70,1))));
    }else{
      const tail=Math.max(0,move-.43),pts=strip(at,tail,move);
      if(trap){spiritChain(c,at,tail,move,clamp(Math.round(leg.d/12),5,36));}
      else{ribbon(c,pts,v=>1+3.4*v,'#78debdab');line(c,pts,'#f9e5ad',1.2);}
      const alpha=smooth(phase(u,0,.10))*(1-smooth(phase(u,.75,.96))),size=(68+41*up)*(1-.65*smooth(phase(u,.55,.96)));
      sculpture(c,fx,fx.soul,px,py-(trap?9:15)*up*(1-move),size,alpha,trap?-.08*Math.sin(move*TAU):.10*Math.sin(move*Math.PI));
    }
    // Even at the final frame the slot holds only a small landing mark, never the filled result model.
    const mark=quiet?1:smooth(phase(u,.48,.84));c.save();c.globalAlpha*=mark;
    if(trap){for(const s of [-1,1])line(c,[[g.xx+s*7,g.yy-6],[g.xx+s*19,g.yy],[g.xx+s*7,g.yy+6]],col,1.9);}
    else{ellipse(c,g.xx,g.yy,17,5,col,1.5);star(c,g.xx,g.yy,6,'#fff1b7',.21,.62);}c.restore();
  }
  // Profile coordinates run along the upper rim of a ward: crenels, basalt steps, surf,
  // flame vanes and frost tines change the silhouette itself, not just its colour.
  const wardRims={
    dragon:[[.20,-.09],[.33,-.29],[.46,-.08],[.71,-.02]],knight:[[.18,0],[.18,-.15],[.39,-.15],[.39,0],[.64,0],[.64,-.12],[.83,-.12],[.83,0]],
    golem:[[.14,-.14],[.48,-.14],[.48,-.04],[.76,-.04],[.76,.04]],serpent:[[.13,-.11],[.27,-.17],[.42,-.16],[.61,-.08],[.73,-.01],[.86,.01]],
    phoenix:[[.25,-.24],[.27,-.03],[.57,-.18],[.59,-.02],[.80,-.13]],wolf:[[.13,.02],[.26,-.26],[.35,.02],[.53,-.16],[.62,.02],[.78,-.12],[.83,.02]]
  };
  function wardPanels(c,id,w,z,closed,facing,col){
    const family=Object.hasOwn(kin,id)?kin[id]:id,open=1-closed,profile=Object.hasOwn(wardRims,family)?wardRims[family]:wardRims.dragon;
    for(const side of [-1,1]){
      c.save();c.scale(side,1);
      // The outer return sits behind the bright forward face. Never fill the space between the wings.
      for(const back of [true,false]){
        const left=back?.91:.46,right=back?1.19:.91;
        const at=(v,h)=>[w*(mix(left,right,v)+open*(.39+.46*(1-h))+.06*h),z*(h+v*(back?.17:-.13)+open*(.12+.20*v))];
        const top=v=>mix(back?-.52:-.35,back?-.22:-.52,v);
        const p=at(0,top(0)),end=at(1,top(1)),rim=[p,...profile.map(([v,b])=>at(v,top(v)+b)),end],heel=at(.43,back?.52:.84);
        const hull=[...rim,at(1,back?.32:.49),heel,at(0,back?.48:.62)];
        c.save();c.globalAlpha*=back?.46:.86;
        poly(c,hull,gradient(c,p[0],p[1],heel[0],heel[1],0,col+'73',.37,col+'19',.78,col+'35',1,col+'72'),col,back?1:1.65);
        poly(c,[p,at(.29,.27),heel,at(0,back?.48:.62)],col+'24');
        line(c,[at(.12,top(.12)+.13),at(.16,.24),heel],col,1);line(c,rim,'#e6fbff',back?.65:1.15);
        if(!back)sigil(c,id,...at(.50,.07),side*facing*-.38,.62,col);
        c.restore();
      }c.restore();
    }
  }
  function poseChange(c,g,fx,t,h){
    const id=fx.cardId,col=Object.hasOwn(elements,id)?elements[id]:elements.dragon,guard=fx.pose==='def';
    const u=smooth(phase(t,0,h)),q=phase(t,h,1),z=clamp(g.y-g.yy,25,72),w=clamp(21+z*.48,32,57),f=fx.facing;
    const closed=guard?u:1-.15*smooth(phase(u,.22,1))-.85*smooth(phase(q,0,.65));
    c.save();c.translate(g.xx,g.yy);c.globalAlpha*=guard?(.31+.69*u):1-.89*smooth(phase(q,.24,.81));
    wardPanels(c,id,w,z,closed,f,col);c.restore();
    c.save();c.translate(g.x,g.y);c.scale(f,1);
    const r=w*(1+.19*(1-closed));ellipse(c,0,0,r,r*.25,col+'9c',1.1,.06,Math.PI-.06);
    for(const s of [-1,1]){
      const clasp=guard?mix(w*.91,5,u):mix(5,w*.95,1-closed);
      line(c,[[s*(clasp+7),4],[s*clasp,8],[s*(clasp+7),11]],col,1.9);
    }
    if(guard&&t>=h){
      const seat=1-smooth(phase(q,0,.31)),y=8-7*seat;
      poly(c,[[0,y-6],[5,y-1],[4,y+4],[0,y+7],[-4,y+4],[-5,y-1]],col+'58','#fff1c9',1.6);line(c,[[0,y-3],[0,y+2]],'#ffedc0',1.2);
      c.save();c.globalAlpha*=1-q;for(const s of [-1,1]){const a=s===1?.45:Math.PI-.95;
        ellipse(c,0,0,r+3+10*q,(r+3+10*q)*.26,col,1.65,a,a+.50);}c.restore();
    }
    c.restore();
    if(!guard){
      // Release along the facing flank, never across the centre of the miniature.
      c.save();c.translate(g.xx,g.yy);c.scale(f,1);
      const launch=smooth(phase(q,0,.74)),hold=.22+.78*u;
      for(let i=-1;i<=1;i++){
        const a=-.22+i*.32,x=w*.90+(i?26:41)*launch,y=-z*.07+i*7,tail=4+launch*(i?12:17),tip=4+(i?3:7)*hold;
        stamp(c,[x,y],a,1,()=>{poly(c,[[-tail,-1],[1,-2.1],[tip,0],[1,2.1],[-tail,1]],col+'ab');line(c,[[1,0],[tip,0]],'#fff4cd',1.2);});
      }
      if(t>=h){const px=w*.97+43*launch,py=-z*.10-10*launch;sigil(c,id,px,py,-.22,.80-.26*q,col);}
      c.restore();
    }
  }
  function quietPose(c,g,fx){
    const id=fx.cardId,col=Object.hasOwn(elements,id)?elements[id]:elements.dragon,f=fx.facing;
    c.save();c.translate(g.xx,g.yy);c.scale(f,1);
    if(fx.pose==='def'){
      for(const s of [-1,1]){const hull=[[s*14,-11],[s*24,-7],[s*22,5],[s*16,12],[s*13,5]];poly(c,hull,col+'32',col,1.6);}
      sigil(c,id,19,-1,-.24,.54,col);
    }else {line(c,[[13,3],[23,-1],[17,-3],[29,-7]],col,1.7);sigil(c,id,23,-8,-.31,.62,col);}
    c.restore();
  }
  function quietEntrance(c,id){
    if(id==='dragon'){line(c,[[-23,-19],[-13,-14],[-9,-20],[0,-6]],'#83cfff',1);star(c,0,-6,8,'#ffdfa1',.31);}
    else if(id==='phoenix'){feather(c,[-3,-7],-.92,1.24);feather(c,[7,-3],-.44,.82);}
    else if(id==='golem'){for(let i=-1;i<=1;i++)spire(c,i*7,1,3.2,9+(1-Math.abs(i))*8,i*2);}
    else if(id==='serpent'){line(c,strip(v=>point(0,0,1+18*v,v*TAU*1.33,.39),0,1,24),'#75eece',2);droplet(c,7,-7,2.1);}
    else if(id==='knight')oathSeal(c,0,0,21);
    else if(id==='wolf'){crescent(c,-4,-9,9);star(c,7,-11,3,'#ddf8ff');}
    else if(Object.hasOwn(inlays,id))sigil(c,id,0,-5,-.12,1.30,elements[id]);
    else tributeDiamond(c,0,-4,7,'#ffeac0');
  }
  function quietMark(c,fx,g,t){
    // No travelling light, camera-sized fill or strobe: each card has a readable static emblem.
    c.globalAlpha=.74*Math.min(1,.20+t*5,(1-t)*5);const {x,y,xx,yy}=g,id=fx.cardId;
    if(fx.kind==='pose'){quietPose(c,g,fx);return;}
    if(fx.kind==='attack'&&fx.blocked){
      if(t<fx.contact)sigil(c,id,x,y,g.angle,.83,Object.hasOwn(elements,id)?elements[id]:elements.dragon);return;
    }
    if(fx.kind==='summon'||fx.kind==='tribute'){
      c.save();c.translate(x,y);c.scale(fx.facing,1);quietEntrance(c,id);c.restore();
      if(fx.kind==='tribute'){tributeDiamond(c,x,y+6,3.5,'#ffe9b7');tributeDiamond(c,xx,yy+3,6,'#ffe9b7');}
      else for(let i=0;i<fx.tributeCount;i++)tributeDiamond(c,x+(i-(fx.tributeCount-1)/2)*9,y+7,3.2,'#ffe9b7');
    }else if(fx.kind==='attack'&&Object.hasOwn(attacks,id)){
      if(id==='dragon'){ellipse(c,xx,yy,19,6,'#79cbff',1.2);star(c,xx,yy,13,'#ffe3a7',.4);}
      else if(id==='knight'){sword(c,[xx,yy],-.7,.79);bladeArc(c,xx,yy,.68,20,'#fff2ae');}
      else if(id==='golem'){for(let i=-1;i<=1;i++)spire(c,xx+i*9,yy+7,3.8,12+(1-Math.abs(i))*8,i*3);}
      else if(id==='serpent'){line(c,strip(v=>point(xx,yy,2+15*v,v*8,.58),0,1),'#76eaca',2.3);}
      else if(id==='phoenix')firebird(c,[xx,yy],-.32,.54,.4);
      else if(id==='wolf')claws(c,xx,yy,1,16);
      else sigil(c,id,xx,yy,-.18,1.5,elements[id]);
    }else if(fx.kind==='spell'&&id==='nova'){meteor(c,[xx,yy],.83,.58);ellipse(c,xx,yy+7,17,4,'#ffc86e',1);}
    else if(fx.kind==='spell'&&id==='heal'){chalice(c,x,y,.7);droplet(c,x,y-15,3);}
    else if(fx.kind==='spell'&&id==='solar')sunWheel(c,xx,yy,13,-.23);
    else if(fx.kind==='spell'&&id==='glacier'){for(let i=-1;i<=1;i++)icicle(c,[xx+i*7,yy+4],-Math.PI/2+i*.2,.62-.14*Math.abs(i));}
    else if(fx.kind==='spell'&&id==='sunblade')emberBlade(c,[xx,yy],-.62,.83);
    else if(fx.kind==='spell'&&id==='frostguard')frostBuckler(c,[xx,yy],.85);
    else if((fx.kind==='spell'||fx.kind==='trap')&&Object.hasOwn(runes,id))spellTrapMark(c,id,g);
    else if(fx.kind==='trap'&&id==='mirror'){mirrorGem(c,x,y,.50,1);star(c,xx,yy,7,'#eebeff',.54);}
    else if(fx.kind==='destroy'){const col=Object.hasOwn(elements,id)?elements[id]:fx.color;
      for(let i=0;i<5;i++){const a=i*TAU/5+.24;line(c,[[x,y],point(x,y,9,a-.1),point(x,y,16,a+.06)],col,1.3);}}
    else if(fx.kind==='heal')healAfter(c,x,y,.45);
    else {const px=fx.kind==='attack'?xx:x,py=fx.kind==='attack'?yy:y;ellipse(c,px,py,25,9,fx.color,1.25);star(c,px,py,6,fx.color);}
    if(fx.kind==='attack'&&fx.equipmentId==='sunblade')emberBlade(c,[xx+9,yy-4],-.68,.65);
    if(fx.kind==='attack'&&fx.equipmentId==='frostguard')icicle(c,[xx-8,yy+5],-.55,.57);
  }
  function paintEffect(c,fx,t,width,height,unit){
    const col=fx.color, x=fx.x*width/unit,y=fx.y*height/unit,xx=fx.tx*width/unit,yy=fx.ty*height/unit, bits=fx.bits;
    c.save();c.scale(unit,unit);c.lineJoin='round';c.lineCap='round';c.globalCompositeOperation='source-over';
    const g=flight(x,y,xx,yy),h=fx.contact,id=fx.cardId;
    if(fx.kind==='revive'){
      c.globalAlpha=Math.min(1,(1-t)/.08);revival(c,fx,g,t,width/unit,height/unit);c.restore();return;
    }
    if(Object.hasOwn(preludes,fx.kind)){
      c.globalAlpha=Math.min(1,(1-t)/.13);
      (fx.kind==='fusion'?fuseFigures:altarRite)(c,fx,xx,yy,t,width/unit,height/unit,unit);
      c.restore();return;
    }
    if(fx.reduce){quietMark(c,fx,g,t);c.restore();return;}
    c.globalAlpha=clamp(envelope(t,.1,.24));
    // An intercepting trap owns the contact and aftermath (including equipped weapons).
    if(fx.kind==='attack'&&fx.blocked&&t>=h){c.restore();return;}
    if(fx.kind==='spell'||fx.kind==='trap')castingInstrument(c,g,t,h,fx.kind==='trap');
    if(fx.kind==='pose')poseChange(c,g,fx,t,h);
    else if(fx.kind==='attack'&&Object.hasOwn(attacks,id)){
      strikeAccents(c,g,id,t,h);attacks[id](c,g,t,h);
    }else if(fx.kind==='spell'&&id==='nova')novaFall(c,g,t,h,bits);
    else if(fx.kind==='spell'&&id==='heal')starSpring(c,g,t,h,bits);
    else if(fx.kind==='spell'&&(isField(id)||Object.hasOwn(gearAttacks,id)))newSpell(c,id,g,t,h);
    else if((fx.kind==='spell'||fx.kind==='trap')&&Object.hasOwn(runes,id))spellTrap(c,id,g,t,h);
    else if(fx.kind==='trap'&&id==='mirror')mirrorReturn(c,g,t,h);
    else if(fx.kind==='destroy')fracture(c,x,y,t,h,Object.hasOwn(elements,id)?elements[id]:col,bits);
    else if(fx.kind==='summon')summonScenery(c,g,fx,t,h);
    else if(fx.kind==='tribute')offeringRite(c,g,fx,t,h);
    else if(fx.kind==='damage'){
      const speed=1-Math.pow(1-t,2.9),radius=57;
      c.save();c.globalAlpha*=1-t;ellipse(c,x,y,7+radius*speed,(6+radius*speed)*.73,col,1.5*(1-t)+.3);
      burst(c,x,y,Math.max(2,52*(1-t)),col);star(c,x,y,Math.max(1,(1-t)*23),'#fff5df',-.14,.72);c.restore();
      for(const b of bits.slice(0,19)){
        const a=b.a*TAU,dist=(.25+b.b*.84)*radius*speed,px=x+Math.cos(a)*dist,py=y+Math.sin(a)*dist*.78+8*t*t,v=(1-t)*9+1;
        c.save();c.globalAlpha*=clamp((1-t)*1.5+b.d*.25);line(c,[[px-Math.cos(a)*v,py-Math.sin(a)*v],[px,py]],b.d>.5?col:'#f4dfcd',.8+b.c*1.2);c.restore();
      }
      c.save();c.globalAlpha*=1-smooth(t);const l=10+40*speed;poly(c,[[x-l,y+l*.75],[x-3,y-5],[x+l,y-l*.75],[x+4,y+3]],'#fff2df');c.restore();
    } else if(fx.kind==='spell'){
      const r=34+18*smooth(Math.min(1,t*2));arcSeal(c,x,y+5,r,.47,col,-t*1.65);rays(c,x,y+5,r*.89,12,.8,col,-t*1.65,.47);
      const points=[];for(let i=0;i<=5;i++)points.push(point(x,y+5,r*.68,-Math.PI/2+i*TAU*2/5-t*.7,.47));line(c,points,'#d9d8ff9a',1.0);
      for(const b of bits.slice(0,19)){
        const p=clamp((t-b.a*.48)/(.32+b.d*.18));if(p<=0||p>=1)continue;
        const px=x+(b.b-.5)*78+(1-p)*45,py=y+(b.c-.5)*38-(1-p)*98;
        const g=gradient(c,px+10,py-22,px,py,0,'transparent',1,col);
        line(c,[[px+10,py-22],[px,py]],g,1+b.d*1.6);star(c,px,py,2+b.c*2.9,'#f3f5ff',.31,1.25);
      }
      c.save();c.globalAlpha*=.24;glow(c,x,y,68,38,col);c.restore();
    } else if(fx.kind==='trap'){
      const r=33+15*smooth(clamp(t*3)),py=y+8-7*t;
      c.save();c.translate(x,py);c.scale(1,.87);c.rotate(-.13);
      const shape=Array.from({length:6},(_,i)=>point(0,0,r,-Math.PI/2+i*TAU/6));
      c.save();c.globalAlpha*=.21;poly(c,shape,gradient(c,-r,-r,r,r,0,col,.34,'transparent',1,col));c.restore();poly(c,shape,null,col,1.75);
      for(let i=0;i<6;i++){
        const a=-Math.PI/2+i*TAU/6,p=point(0,0,r*.88,a),q=point(0,0,r*.63,a+.31),s=point(0,0,r*.48,a),n=point(0,0,r*.63,a-.31);
        poly(c,[p,q,s,n],null,col,.85);disk(c,...shape[i],1.8,'#eddbff');
      }
      c.restore();arcSeal(c,x,y+39,r*.92,.22,col,t);
      for(const b of bits.slice(0,12)){const a=b.a*TAU+t*.35;shard(c,x+Math.cos(a)*(44+b.b*15),py+Math.sin(a)*(32+b.b*13),2+b.c*4,a+t,col);}
    } else if(fx.kind==='attack'){
      const u=smooth(clamp(t/h)),d=Math.hypot(xx-x,yy-y),lift=Math.min(32,d*.15);
      const at=v=>[mix(x,xx,v),mix(y,yy,v)-4*v*(1-v)*lift];
      if(t<.74){
        for(let i=0;i<16;i++){
          const v1=Math.max(0,u-i*.016),v2=Math.max(0,u-(i+1)*.016);if(v1===v2)continue;
          c.save();c.globalAlpha*=(1-i/16)*.36;line(c,[at(v2),at(v1)],col,9-i*.38);c.restore();line(c,[at(v2),at(v1)],i<5?'#f3fcff':col,Math.max(.45,3.25-i*.18));
        }
        const [px,py]=at(u);burst(c,px,py,21,col);star(c,px,py,9,'#f1fbff',Math.atan2(yy-y,xx-x));
      }
      if(t>=h){const p=phase(t,h,1);c.save();c.globalAlpha*=1-p;ellipse(c,xx,yy,9+p*37,5+p*20,col,1.5);star(c,xx,yy,27*(1-p),'#effbff',-.28);rays(c,xx,yy,14+p*41,10,.85,col,.39,.75);c.restore();}
    } else if(fx.kind==='heal'){
      healAfter(c,x,y,t);
    } else {
      const r=(1-smooth(t))*23+19;
      for(let i=0;i<2;i++){const pts=[];for(let j=0;j<4;j++)pts.push(point(x,y,r*(i?.72:1),Math.PI*j/2+Math.PI/2+i*.16,.59));poly(c,pts,null,i?'#e3e7e1':col,i?.75:1.5);}
      rays(c,x,y,r*1.48,8,1-t,col,Math.PI/4,.58);star(c,x,y,4.5,col);
    }
    if(fx.kind==='attack'&&Object.hasOwn(gearAttacks,fx.equipmentId))gearAttacks[fx.equipmentId](c,g,t,h);
    c.restore();
  }
  const bounded=(v,fallback)=>Number.isFinite(v)?clamp(v):fallback;
  function cancel(layer){
    const s=layers.get(layer);if(!s)return;
    layers.delete(layer);if(s.frame!==null)cancelAnimationFrame(s.frame);
    s.canvas.remove();for(const fx of s.effects)fx.done();s.effects.clear();
  }
  function session(layer){
    let s=layers.get(layer);if(s&&s.canvas.parentNode===layer)return s;
    if(s)cancel(layer);
    const canvas=layer.ownerDocument.createElement('canvas');canvas.setAttribute('aria-hidden','true');
    canvas.style.cssText='position:absolute;inset:0;width:100%;height:100%;display:block;pointer-events:none;';
    layer.style.pointerEvents='none';layer.appendChild(canvas);
    const c=canvas.getContext('2d');if(!c){canvas.remove();return null;}
    s={canvas,effects:new Set(),frame:null,mounted:layer.isConnected};layers.set(layer,s);
    s.tick=now=>{
      if(layers.get(layer)!==s)return;
      if(canvas.parentNode!==layer||(s.mounted&&!layer.isConnected)){cancel(layer);return;}
      const {width:w,height:h}=layer.getBoundingClientRect(),dpr=Math.min(2,globalThis.devicePixelRatio||1);
      const pw=Math.max(1,Math.round(w*dpr)),ph=Math.max(1,Math.round(h*dpr));
      if(canvas.width!==pw)canvas.width=pw;if(canvas.height!==ph)canvas.height=ph;
      c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,pw,ph);
      if(w&&h)c.setTransform(pw/w,0,0,ph/h,0,0);
      const unit=Math.max(.42,Math.min(w/880,h/470,1.9));
      for(const fx of [...s.effects]){
        const t=clamp((now-fx.start)/fx.duration);if(t>=1){s.effects.delete(fx);fx.done();continue;}
        if(fx.anchor){
          // A redraw may temporarily remove an anchor. Keep the last valid point for that frame.
          try{const p=fx.anchor();if(p){
            for(const k of ['x','y','tx','ty'])fx[k]=bounded(p[k],fx[k]);
            if(fx.kind==='revive'){fx.gx=bounded(p.gx,fx.gx);fx.gy=bounded(p.gy,fx.gy);}
            if(p.facing===1||p.facing===-1)fx.facing=p.facing;
            if(fx.materials&&Array.isArray(p.materials))fx.materials.forEach((m,i)=>{const a=p.materials[i];if(a){m.x=bounded(a.x,m.x);m.y=bounded(a.y,m.y);}});
          }}catch{ /* stale slot */ }
          if(layers.get(layer)!==s)return;
        }
        if(w&&h)paintEffect(c,fx,t,w,h,unit);
      }
      if(s.effects.size)s.frame=requestAnimationFrame(s.tick);else {canvas.remove();layers.delete(layer);}
    };
    return s;
  }
  function play(layer,kind,options={}){
    if(!layer||!layer.ownerDocument||!layer.appendChild)return Promise.resolve();
    kind=Object.hasOwn(defaults,kind)?kind:'set';
    const s=session(layer);if(!s)return Promise.resolve();
    const side=options.side===1?1:0,slot=Number.isInteger(options.slot)?options.slot:1,prelude=Object.hasOwn(preludes,kind),revive=kind==='revive';
    const graveSide=options.graveSide===0||options.graveSide===1?options.graveSide:side;
    const center=kind==='fusion'?globalThis.ArenaCamera?.project(0,0):prelude||revive?globalThis.ArenaCamera?.slot(side,slot):null;
    const x=bounded(options.x,.5),y=bounded(options.y,.61),tx=bounded(options.tx,center?.x??(kind==='tribute'||kind==='pose'?x:.54)),ty=bounded(options.ty,center?.y??(kind==='tribute'?y:kind==='pose'?clamp(y-.09):.40));
    const materials=prelude&&Array.isArray(options.materials)?options.materials.map(m=>({id:m.id,uid:m.uid,zone:m.zone,slot:m.slot,
      x:bounded(m.x,undefined),y:bounded(m.y,undefined),guard:m.guard??Number(m.pose==='def'),equipment:m.equipment||m.equipmentId})):null;
    const pose=options.pose==='def'?'def':'atk',blocked=options.blocked===true;
    const facing=options.facing===-1?-1:1,tributeCount=Number.isFinite(options.tributeCount)?clamp(Math.trunc(options.tributeCount),0,2):0;
    const color=typeof options.color==='string'&&(!globalThis.CSS?.supports||CSS.supports('color',options.color))?options.color:defaults[kind];
    const reduce=options.reduced===true||!!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const cardId=options.cardId,{duration,impact,graveAt}=timing(kind,cardId,reduce),anchor=typeof options.resolve==='function'?options.resolve:null;
    const random=rng((Math.random()*0x7fffffff)|0),bits=Array.from({length:36},()=>({a:random(),b:random(),c:random(),d:random()}));
    return new Promise(done=>{
      s.effects.add({kind,cardId,equipmentId:options.equipmentId,pose,blocked,x,y,tx,ty,facing,tributeCount,color,reduce,bits,anchor,duration,contact:impact/duration,start:performance.now(),done,
        ...(prelude||revive?{side,doc:layer.ownerDocument}:{}),
        ...(prelude?{materials:materials||[],altar:kind==='ritual'?{id:'rite'}:null}:{}),
        ...(revive?{graveAt,gx:bounded(options.gx,graveSide?.82:.18),gy:bounded(options.gy,graveSide?.28:.76),
          relic:{id:cardId},soul:{id:options.monsterId,side:graveSide,soulColor:cardId==='soulcall'?'#edc2ff':'#baffdc'}}:{})});
      if(s.frame===null)s.frame=requestAnimationFrame(s.tick);
    });
  }
  globalThis.ArenaFX=Object.freeze({backdrop,weather,play,cancel,timing});
})();
