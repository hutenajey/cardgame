/* Eclipse Atlas · shadow-cut sculpture and engraved cabinet plates. No external assets. */
(() => {
  'use strict';
  const TAU = 2 * Math.PI;
  const plus=(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]], minus=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]], times=(a,v)=>[a[0]*v,a[1]*v,a[2]*v];
  const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2], cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]], unit=a=>times(a,1/(Math.hypot(...a)||1));
  const mix=(a,b,u)=>plus(times(a,1-u),times(b,u)), mean=a=>times(a.reduce(plus,[0,0,0]),1/a.length), lim=(n,l,h)=>Math.max(l,Math.min(h,n));
  // Four presses' worth of colour: lampblack, verdigris, ochre and vermilion. Bone,
  // hammered brass, enamel and basalt intentionally have very different value ranges.
  const palette={
    pearl:'#d0bfa0',white:'#f0e6c9',ice:'#9cbaac',shadowIce:'#486e70',frost:'#c6d6be',teal:'#368c80',dark:'#182c2b',steel:'#757f77',ivory:'#e8cd98',gold:'#bf9056',bronze:'#85583c',sun:'#edbc72',sapphire:'#307268',deep:'#213f40',black:'#212727',obsidian:'#383b37',slate:'#57605a',amethyst:'#887b72',lilac:'#c4b5ad',violet:'#585055',jade:'#357e69',sea:'#519787',mint:'#b9ccb0',pine:'#294d43',coral:'#c4543b',ruby:'#913c32',wine:'#572f30',orange:'#dd8651',ember:'#eaba7c',silver:'#c4c8b9',fur:'#a1aba1',night:'#434f4f',aqua:'#89ccb5',rose:'#d29e85',pink:'#936e66',gilt:'#e3c58c',eye:'#b9e6c9',core:'#f9e7b0',ink:'#141d20',
    cinder:'#483833',magma:'#cb5438',solarGold:'#d5964e',flare:'#ffe2a0',rimeIron:'#2d4748',glacial:'#507d7d',polar:'#a0c6b9',icefire:'#e9ead0',aurora:'#90c9a3',
    vellum:'#e4cd9e',indigo:'#3d5052',lapis:'#273c40',moon:'#dfd7c2',kelp:'#36605a',lagoon:'#5d9b87',umber:'#543d35',dusk:'#90664d',sand:'#c99e70',cloud:'#c5ccb4',copper:'#a96644',storm:'#445450',volt:'#f5d47e',topaz:'#ca9c5b'
  };
  const metals=new Set(['copper','topaz','gold','bronze','sun','gilt','steel','silver','rimeIron','solarGold']);
  const lamps=new Set(['eye','core','flare','icefire','aurora','volt']);
  const materials=Object.create(null);
  for(const [name,hex] of Object.entries(palette))materials[name]={name,rgb:[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)),metal:metals.has(name),lit:lamps.has(name)};
  const finishes=new Map();
  function finish(kind,name){const key=kind+':'+name;if(!finishes.has(key))finishes.set(key,{...materials[name],kind});return finishes.get(key);}
  let model=null;
  function vert(p){let n=model.vi.get(p);if(n===undefined){n=model.v.length;model.vi.set(p,n);model.v.push(p);}return n;}
  // Tag contiguous authored geometry, not a screen-space region. Join before changing joints.
  function joint(name,side=0){
    const m=model;if(m.active){m.active.ve=m.v.length;m.active.fe=m.f.length;m.joints.push(m.active);}
    m.active=name?{name,side,v:m.v.length,f:m.f.length}:null;
  }
  function face(points,mat,inside=null,double=false){
    let n=cross(minus(points[1],points[0]),minus(points[2],points[0])); if(dot(n,n)<1e-12)return;
    n=unit(n);const mid=mean(points),flip=inside&&dot(n,minus(mid,inside))<0;if(flip)n=times(n,-1);
    model.f.push({ix:points.map(vert),n,mid,flip:!!flip,m:mat?.rgb?mat:(materials[mat]||materials.pearl),two:double||!inside,k:(Math.sin(mid[0]*37.9+mid[1]*84.1+mid[2]*19.9)*.5+.5)});
  }
  function matAt(mat,i,j){return typeof mat==='function'?mat(i,j):mat;}
  function tube(st,mat='pearl',sides=8,twist=0){
    const pts=st.map(v=>v.slice(0,3)), rings=[];let last=null;
    for(let i=0;i<st.length;i++){
      const tang=unit(minus(pts[Math.min(i+1,pts.length-1)],pts[Math.max(i-1,0)]));
      let a=last||((Math.abs(tang[2])<.88)?[0,0,1]:[1,0,0]);a=minus(a,times(tang,dot(a,tang)));if(dot(a,a)<.0001)a=cross(tang,[0,1,0]);a=unit(a);last=a;
      const b=unit(cross(tang,a)), r=st[i][3], h=st[i][4]??r;
      rings.push(Array.from({length:sides},(_,j)=>{let u=TAU*j/sides+twist;return plus(pts[i],plus(times(a,Math.cos(u)*r),times(b,Math.sin(u)*h)));}));
    }
    for(let i=0;i<rings.length-1;i++){const o=mix(pts[i],pts[i+1],.5);for(let j=0;j<sides;j++){
      const k=(j+1)%sides,c=matAt(mat,i,j),a=rings[i][j],b=rings[i][k],d=rings[i+1][j],e=rings[i+1][k];
      if((i+j)%2){face([a,b,d],c,o);face([b,e,d],c,o);}else{face([a,b,e],c,o);face([a,e,d],c,o);}
    }}
    for(const i of [0,rings.length-1]){const near=pts[i===0?1:i-1],c=matAt(mat,i===0?0:i-1,0);face(rings[i],c,near);}
  }
  function oval(c,s,mat='pearl',segs=10,bands=6,rot=0){
    const rings=[],cb=Math.cos(rot),sb=Math.sin(rot);
    for(let i=0;i<=bands;i++){const lat=Math.PI*i/bands-Math.PI/2;const ring=[];for(let j=0;j<segs;j++){
      const u=TAU*(j+(i%2)*.32)/segs, x=Math.cos(lat)*Math.cos(u)*s[0],y=Math.sin(lat)*s[1],z=Math.cos(lat)*Math.sin(u)*s[2];ring.push(plus(c,[cb*x-sb*y,sb*x+cb*y,z]));}rings.push(ring);}
    for(let i=0;i<bands;i++)for(let j=0;j<segs;j++){const k=(j+1)%segs,a=rings[i][j],b=rings[i][k],d=rings[i+1][j],e=rings[i+1][k],m=matAt(mat,i,j);face([a,b,d],m,c);face([b,e,d],m,c);}
  }
  function spike(base,tip,r,mat,mid=null,sides=6){const c=mid||mix(base,tip,.47);tube([[...base,r],[...c,r*.63],[...tip,.005]],mat,sides);}
  function ridge(a,b,r,mat,c){tube([[...a,r],[...(c||mix(a,b,.5)),r*.84],[...b,r*.39]],mat,5);}
  function blade(a,b,w,thick,mat,edge,wide=[1,0,0]){
    const axis=unit(minus(b,a));let u=unit(minus(wide,times(axis,dot(wide,axis))));if(dot(u,u)<.01)u=unit(cross(axis,[0,0,1]));const v=unit(cross(axis,u));
    const p=mix(a,b,.28),q=plus(p,times(u,w)),r=minus(p,times(u,w)),f=plus(p,times(v,thick)),h=minus(p,times(v,thick));
    const inside=mix(a,b,.29);for(const [tri,color] of [[[a,q,f],mat],[[q,b,f],mat],[[b,r,f],edge||mat],[[r,a,f],edge||mat],[[q,a,h],edge||mat],[[b,q,h],mat],[[r,b,h],mat],[[a,r,h],edge||mat]])face(tri,color,inside);
  }
  const pos=(p,x,y,z)=>plus(p,[x,y,z]);
  // Hermite stations round silhouettes as well as highlights: skin, long bones and horns
  // keep their authored joint centres, with no smoothing pass over unrelated mesh islands.
  function sections(st){const out=[];for(let i=0;i<st.length-1;i++){
    const a=st[Math.max(0,i-1)],b=st[i],c=st[i+1],d=st[Math.min(i+2,st.length-1)];out.push(b,b.map((v,j)=>{const k=(v+c[j])*.5+(c[j]-(a[j]??v)+v-(d[j]??c[j]))/16;return j<3?k:Math.max(.004,k);}));
  }out.push(st[st.length-1]);return out;}
  function flesh(st,mat,n=12,twist=0){const full=st.map(v=>[...v.slice(0,4),v[4]??v[3]]);tube(sections(full),typeof mat==='function'?(i,j)=>mat(i>>1,j):mat,n,twist);}
  function patch(rows,mat,inside=null){for(let i=0;i<rows.length-1;i++)for(let j=0;j<rows[i].length-1;j++){const a=rows[i][j],b=rows[i][j+1],c=rows[i+1][j],d=rows[i+1][j+1],m=matAt(mat,i,j);face([a,b,d],m,inside);face([a,d,c],m,inside);}}
  // Dorsal ridge, thin asymmetric vanes and swept tips. Rows share vertices along
  // the rachis; the flex is in the feather geometry, not drawn onto a planar fan.
  function feather(a,b,w,thick,mat,wide=[1,0,0],curl=[.10,.10,0],edge=mat){
    const axis=unit(minus(b,a)),u=unit(minus(wide,times(axis,dot(wide,axis)))),v=unit(cross(axis,u));
    const lift=v[1]<0?times(v,-1):v,rows=[],profile=[.12,.79,1,.83,.47,.025];
    for(let i=0;i<6;i++){const t=i/5,k=profile[i],q=plus(mix(a,b,t),times(curl,Math.sin(t*Math.PI)));rows.push([plus(q,times(u,-w*k*.72)),plus(q,times(lift,thick*k)),plus(q,times(u,w*k*1.14))]);}
    const vane=finish('feather',mat),barb=finish('feather',edge);patch(rows,(i,j)=>j===0?vane:barb);return rows;
  }
  // Two membranes meeting along the same bowed finger have identical edge vertices.
  // The scallop lives in the trailing hem; the panel between the joints billows in 3D.
  function flightSkin(w,tips,s,skin,bone,notch){
    skin=finish('membrane',skin);if(bone==='ivory')bone=finish('bone',bone);
    // Long fingers extend first away from the wrist, then sweep aft at the knuckle.
    // Each ray has a different sweep; a folded inner panel is shorter than the outer one.
    const digits=tips.map((end,i)=>{const k=i/(tips.length-1),a=mix(w,end,.36),b=mix(w,end,.75);return [w,pos(a,-.09*(1-k),.17-.055*k,s*(.08+.10*Math.sin(k*Math.PI))),pos(b,.09*k,.10-.065*k,s*.09),end];});
    const along=(i,t)=>{const [a,b,c,d]=digits[i],v=1-t;return [0,1,2].map(j=>a[j]*v*v*v+3*b[j]*v*v*t+3*c[j]*v*t*t+d[j]*t*t*t);};
    const seams=tips.map((_,i)=>Array.from({length:6},(_,j)=>along(i,j/5)));
    for(let i=0;i<tips.length-1;i++){
      const rows=[];for(let j=0;j<=5;j++){const t=j/5,row=[seams[i][j]];for(let k=1;k<4;k++){
        const u=k/4,arc=Math.sin(u*Math.PI),hem=t*(1-notch*arc*t*t),q=mix(along(i,hem),along(i+1,hem),u);
        row.push(pos(q,.028*arc*t,-arc*t*(.11+.11*Math.sin(Math.PI*t)),s*arc*t*.025));}row.push(seams[i+1][j]);rows.push(row);}
      patch(rows,skin);
    }
    for(let i=0;i<tips.length;i++){const r=i===0?.07:.034,line=seams[i];tube(line.map((p,j)=>[...p,r*((1-j/5)**.82)+.004]),bone,i===0?7:5);}
  }
  // Sculpt an axial skull using a flattened palate, pronounced cheekbones and broad
  // cranial roof rather than revolving a circular cone. x runs from nape to nostrils.
  function skull(st,hide,underside){const rows=sections(st).map(([x,y,z,w,h])=>{
    const ring=[[0,1],[.48,.98],[.80,.77],[.96,.44],[1,.02],[.91,-.40],[.71,-.73],[.39,-.90],[0,-.95],[-.39,-.90],[-.71,-.73],[-.91,-.40],[-1,.02],[-.96,.44],[-.80,.77],[-.48,.98]].map(([a,b])=>[x,y+b*h,z+a*w]);ring.push(ring[0]);return ring;});
    for(let i=0;i<rows.length-1;i++){const a=rows[i],b=rows[i+1];patch([a,b],(_,j)=>j>=6&&j<10?underside:hide,mean([a[0],a[8],b[0],b[8]]));}
    face(rows[0].slice(0,-1),hide,mean(rows[1]));face(rows.at(-1).slice(0,-1),hide,mean(rows.at(-2)));}
  function drape(st,mat,folds=7){mat=finish('cloth',mat);const n=folds*4,rows=st.map(([x,y,rx,rz,amp,phase])=>{const rim=Array.from({length:n},(_,j)=>{const t=j*TAU/n,k=1+amp*(Math.cos(t*folds+phase)+.20*Math.cos(t*2*folds+phase));return [x+rx*k*Math.cos(t),y+amp*.20*Math.cos(t*folds+phase),rz*k*Math.sin(t)];});rim.push(rim[0]);return rim;});for(let i=0;i<rows.length-1;i++)patch([rows[i],rows[i+1]],mat,[st[i][0],st[i][1],0]);face(rows[0].slice(0,-1),mat,[st[1][0],st[1][1],0]);}
  function mammalEar(a,b,tip,s,coat,lining){const c=pos(mix(a,b,.55),-.032,.015,s*.065),mid=pos(mix(c,tip,.5),-.035,.007,s*.025),back=pos(mix(a,b,.62),.035,.064,-s*.047),l=mix(a,tip,.48),r=mix(b,tip,.48);
    face([a,l,tip,mid,c],coat);face([c,mid,tip,r,b],coat);face([a,back,l],coat);face([l,back,tip],coat);face([tip,back,r],coat);face([r,back,b],coat);
    const i=pos(mix(a,c,.38),-.007,.018,s*.007),j=pos(mix(b,c,.40),-.006,.014,s*.006),k=pos(mix(mid,tip,.54),-.008,0,s*.006);face([i,k,mid],lining);face([i,mid,j],lining);face([j,mid,k],lining);}
  function mane(a,b,w,thick,s,mat){tube([[...a,.034,w*.43],[...pos(mix(a,b,.29),-.01,.03,.023*s),thick,w],[...pos(mix(a,b,.65),.02,.005,.031*s),thick*.71,w*.66],[...b,.007,.009]],mat,7);}
  function flank(front,s,coat,large=1){const k=large,st=front?[[-.33,1.78,.23,.035,.046],[-.47,1.60,.25,.125,.19],[-.56,1.41,.25,.153,.20],[-.53,1.17,.255,.10,.14],[-.44,.99,.258,.040,.063]]:[[.84,1.60,.18,.084,.12],[.68,1.48,.24,.189,.25],[.55,1.28,.27,.176,.22],[.44,1.06,.27,.115,.14],[.41,.92,.27,.054,.073]];tube(st.map(([x,y,z,r,h])=>[x,y,z*k*s,r*k,h*k]),coat,10);}
  function visage(x,y,z,k,stone,eyeMat){stone=finish('skin',stone);const P=(a,b,c)=>pos([x,y,z],a*k,b*k,c*k);skull([[...P(.080,-.06,0),.138*k,.162*k],[...P(.025,-.020,0),.158*k,.181*k],[...P(-.032,-.012,0),.139*k,.151*k],[...P(-.067,-.049,0),.092*k,.103*k]],stone,stone);
    for(const s of [-1,1]){const inner=P(-.075,.034,.021*s),outer=P(-.047,.042,.120*s);ridge(inner,outer,.017*k,'ink');ridge(P(-.077,.034,.029*s),P(-.053,.042,.104*s),.008*k,eyeMat);flesh([[...P(-.066,.061,.010*s),.019*k],[...P(-.063,.075,.073*s),.023*k],[...P(-.030,.060,.126*s),.009*k]],stone,6);}
    tube([[...P(-.064,.065,0),.020*k],[...P(-.084,.014,0),.019*k],[...P(-.107,-.018,0),.028*k],[...P(-.074,-.033,0),.018*k]],stone,7);ridge(P(-.073,-.066,-.047),P(-.073,-.066,.047),.007*k,'umber',P(-.083,-.063,0));}
  function cuirass(){const rows=[],stations=[[2.00,.159,-.263,.026],[2.13,.275,-.308,.052],[2.27,.356,-.337,.078],[2.40,.380,-.317,.088],[2.49,.295,-.226,.068],[2.53,.18,-.145,.031]];for(const [y,width,front,keel] of stations){const row=[];for(let j=-5;j<=5;j++){const t=j/5,a=Math.abs(t);row.push([front+.20*t*t-keel*(1-a)**4,y+.055*a*a,width*t]);}rows.push(row);}patch(rows,'gold');for(const s of [-1,1]){const arc=rows.map(r=>r[s<0?0:10]);tube(arc.map(p=>[...p,.016]),'gilt',5);}}
  // Basalt fails along planes. A superellipsoidal core with offset bedding planes
  // gives a cliff-like silhouette without the perfectly round 'snowman' shoulders.
  function basalt(c,size,mat,seed=0){const rings=[],power=v=>Math.sign(v)*Math.abs(v)**.71;for(let i=0;i<6;i++){const lat=(i/5-.5)*2.70,ring=[];for(let j=0;j<9;j++){const a=j*TAU/9+.13*Math.sin(i*.83+seed),k=1+.060*Math.sin(3*a+seed)+.045*Math.cos(i*4+j*7+seed),r=power(Math.cos(lat))*k;ring.push(pos(c,size[0]*(r*power(Math.cos(a))+.085*Math.sin(i+seed)),size[1]*(power(Math.sin(lat))+.075*Math.cos(a*2+seed)),size[2]*r*power(Math.sin(a))));}ring.push(ring[0]);rings.push(ring);}patch(rings,mat,c);face(rings[0].slice(0,-1),'obsidian',c);face(rings[5].slice(0,-1),'slate',c);}
  function eye(c,s,scale=1,iris='eye'){
    // Slanted almond aperture tapering to lachrymal and outer canthus. The iris is
    // convex, with a dark limbal ring, slit pupil and a separate pinpoint reflection.
    const P=(x,y,z)=>pos(c,x*scale,(y+x*.13)*scale,s*z*scale),q=[P(-.115,-.006,.001),P(-.071,.033,.018),P(-.012,.049,.025),P(.048,.038,.021),P(.109,.015,.002),P(.061,-.023,.017),P(-.012,-.037,.026),P(-.072,-.026,.013)],centre=P(-.012,.003,.034);
    for(let i=0;i<q.length;i++)face([q[i],q[(i+1)%q.length],centre],'ink');
    oval(P(-.021,.003,.035),[.043*scale,.033*scale,.014*scale],finish('iris',iris),9,4,.08);
    oval(P(-.025,.004,.048),[.010*scale,.028*scale,.006*scale],'ink',6,3);
    oval(P(-.039,.019,.051),[.010*scale,.009*scale,.004*scale],'white',6,3);
  }
  function claw(foot,sgn,scale=1,mat='pearl',tipMat='gold'){
    for(const j of [-1,0,1]){const a=pos(foot,-.03*scale,.025*scale,j*.072*scale),b=pos(foot,(-.18+.035*Math.abs(j))*scale,.025*scale,j*.12*scale),c=pos(foot,(-.30+.035*Math.abs(j))*scale,-.01*scale,j*.145*scale);
      tube([[...a,.063*scale],[...b,.045*scale]],mat,6);spike(b,c,.044*scale,tipMat);}
  }
  function dragon(){
    const body=(i,j)=>j>=2&&j<=5?'pearl':(j===6?'white':'ice');
    flesh([[-.94,1.45,0,.27,.37],[-.69,1.51,0,.44,.57],[-.30,1.48,0,.55,.64],[.06,1.49,0,.54,.57],[.42,1.48,0,.45,.41],[.82,1.42,0,.46,.43],[1.05,1.36,0,.34,.35],[1.25,1.40,-.02,.23,.27]],body,14,.16);
    tube([[1.00,1.41,0,.32,.34],[1.47,1.36,-.02,.27,.27],[1.88,1.24,-.08,.20,.21],[2.32,1.25,-.21,.14,.16],[2.77,1.45,-.28,.10,.11],[3.04,1.73,-.22,.073,.078],[3.11,1.97,-.04,.045,.046],[3.03,2.08,.08,.007]],(i,j)=>j===3||j===4?'white':i>3?'ice':'pearl',8);
    blade([3.04,1.71,-.22],[3.00,2.27,.12],.13,.045,'ice','gold');
    joint('dragonNeck');flesh([[-.59,1.50,0,.42,.46],[-.92,1.70,.01,.39,.43],[-1.07,1.98,.035,.31,.35],[-1.13,2.25,.065,.25,.29],[-1.29,2.51,.10,.212,.25],[-1.55,2.64,.13,.25,.23]],(i,j)=>j>=7&&j<=10?'ivory':'pearl',14);
    for(const s of [-1,1])flesh([[-1.63,2.60,.14+s*.15,.078,.105],[-1.33,2.46,.11+s*.17,.071,.096],[-1.18,2.20,.06+s*.205,.060,.082],[-1.06,1.92,.04+s*.245,.068,.115],[-.82,1.68,.02+s*.28,.048,.11],[-.57,1.57,s*.29,.012,.045]],'ice',8);
    const scutes=[[-1.43,2.42,.11,.152],[-1.35,2.24,.09,.194],[-1.28,2.05,.071,.234],[-1.18,1.85,.035,.251],[-1.07,1.63,.012,.268],[-.91,1.42,0,.281],[-.70,1.24,0,.253]];
    for(const [x,y,z,r] of scutes){const rows=[];for(const [dy,k,rise] of [[.075,.76,.019],[.016,1,.052],[-.080,.89,.038]])rows.push([-1,-.65,-.32,0,.32,.65,1].map(t=>[x+.074*t*t-.118-rise*(1-t*t),y+dy+.058*Math.abs(t),z+r*k*t]));patch(rows,'ivory');}
    joint();for(const s of [-1,1])for(let i=0;i<5;i++){const x=-.45+i*.241,z=([.465,.505,.491,.453,.403][i])*s,y=1.65-i*.018;const rows=[];for(const [u,w,relief] of [[-.14,.044,-.006],[-.075,.101,.024],[.039,.12,.055],[.132,.083,.035],[.195,.006,.015]])rows.push([-1,0,1].map(q=>[x+u,y-u*.36+q*w,z+s*(relief*(1-.71*Math.abs(q)))]));patch(rows,'pearl');}
    // Sculpted muzzle and a separated mandible; eyes and brow plates sit on both sides.
    joint('dragonHead');skull([[-1.32,2.68,.13,.18,.16],[-1.53,2.77,.15,.285,.227],[-1.68,2.75,.17,.326,.231],[-1.84,2.73,.19,.29,.177],[-1.99,2.675,.206,.201,.137],[-2.14,2.663,.22,.164,.105],[-2.26,2.68,.232,.158,.092],[-2.36,2.67,.238,.090,.061]],'pearl','ivory');
    skull([[-1.57,2.57,.16,.205,.11],[-1.76,2.55,.176,.23,.103],[-1.94,2.47,.20,.169,.066],[-2.12,2.459,.216,.129,.047],[-2.27,2.488,.23,.106,.047],[-2.33,2.516,.235,.066,.035]],'ivory','pearl');
    // The palate, tongue and dental arcade are separate from both jaws. At the hinge
    // the masseter rises into the zygoma and the brow passes over a recessed eye.
    oval([-1.994,2.554,.206],[.293,.070,.164],'wine',12,5,.06);oval([-2.10,2.51,.215],[.19,.038,.103],'rose',10,4,-.02);
    for(const s of [-1,1]){let z=.165;
      oval([-1.68,2.645,.17+s*.225],[.199,.145,.092],'pearl',10,5,.19);
      eye([-1.835,2.788,.188+s*.272],s,1.32,'aqua');
      flesh([[-2.015,2.766,.21+s*.185,.018,.024],[-1.906,2.833,.20+s*.251,.044,.040],[-1.789,2.872,.185+s*.286,.057,.054],[-1.647,2.89,.168+s*.284,.060,.054],[-1.46,2.925,.15+s*.229,.012,.022]],'white',8);
      flesh([[-2.02,2.662,.206+s*.186,.011],[-1.91,2.70,.195+s*.251,.023],[-1.79,2.705,.18+s*.286,.035],[-1.65,2.727,.171+s*.303,.047],[-1.49,2.779,.151+s*.255,.016]],'ice',7);
      oval([-2.27,2.707,.232+s*.142],[.056,.029,.026],'ice',8,4,.19);oval([-2.284,2.713,.233+s*.16],[.035,.017,.013],'ink',8,4,.19);
      for(let j=0;j<6;j++){const t=j/5,xx=-1.91-.36*t,y=2.577+.031*t,w=.201-.072*t,len=(j===3?.098:.048+.022*(1-t));tube([[xx,y,.20+.03*t+s*w,.017+len*.065],[xx+.004,y-len*.50,.20+.03*t+s*(w-.005),.013],[xx+.015,y-len,.20+.03*t+s*(w-.014),.003]],finish('bone','ivory'),6);}
      for(let j=0;j<3;j++){const xx=-2.021-j*.091;spike([xx,2.495,.212+s*(.141-j*.009)],[xx+.012,2.54,.212+s*(.136-j*.009)],.013,'white',null,5);}
      const h=[[-1.55,2.91,z+s*.214,.120],[-1.46,3.045,z+s*.257,.11],[-1.27,3.175,z+s*.321,.077],[-1.06,3.305,z+s*.363,.045],[-.97,3.485,z+s*.377,.006]];
      tube(h,(i,j)=>j===1||j===2?'gilt':i===0?'bronze':'gold',8,.1);
      spike([-1.54,2.76,z+s*.235],[-1.03,2.89,z+s*.46],.109,'ice',[-1.31,2.79,z+s*.366]);
      spike([-1.57,2.64,z+s*.217],[-1.23,2.58,z+s*.50],.095,'white');
      blade([-1.58,2.70,z+s*.21],[-1.14,2.72,z+s*.50],.093,.034,'ice','shadowIce',[0,1,0]);
      ridge([-1.99,2.615,.20+s*.193],[-2.26,2.63,.224+s*.108],.015,'dark');
    }
    spike([-1.75,2.962,.16],[-1.62,3.24,.16],.072,'gold');
    joint('dragonNeck');for(const [x,y,z,r,h] of [[-1.19,2.54,-.01,.11,.30],[-.99,2.33,-.02,.10,.25],[-.84,2.11,-.03,.10,.23],[-.53,1.99,0,.11,.24],[-.23,2.03,0,.12,.26],[.10,2.05,0,.12,.23],[.45,1.94,0,.11,.22],[.77,1.80,0,.10,.20],[1.06,1.69,-.015,.09,.16],[1.40,1.61,-.04,.07,.16],[1.72,1.50,-.07,.064,.13],[2.04,1.42,-.13,.05,.12]])spike([x,y,z],[x+.14,y+h,z],r,'ice');
    joint();for(const s of [-1,1]){
      let zz=s*.34,op=s>0?0:.18;
      let foot=[-1.02+op,.16,zz+s*.115];tube([[-.57,1.50,zz,.22,.27],[-.62,1.19,zz+s*.09,.19,.21],[-.53,.91,zz+s*.095,.115,.14],[-.76+op,.68,zz+s*.11,.092,.10],[-.88+op,.35,zz+s*.115,.066,.080],[...foot,.088,.078]],(i)=>i<2?'pearl':i===3?'ice':'white',8);
      oval(foot,[.152,.075,.108],'pearl',8,4);claw(foot,s,.81,'pearl','bronze');
      let hind=[.63+op,.15,zz+s*.15];tube([[.66,1.40,zz,.258,.35],[.61,1.13,zz+s*.10,.22,.29],[.44,.91,zz+s*.11,.165,.17],[.69,.72,zz+s*.125,.115,.128],[.94+op,.58,zz+s*.135,.083,.095],[.81+op,.28,zz+s*.15,.058,.066],[...hind,.081,.069]],(i)=>i<2?'pearl':i===4?'ice':'white',8);
      oval(hind,[.146,.067,.109],'pearl',8,4);claw(hind,s,.85,'white','bronze');
    }
    // Fan of finger bones and scalloped, two-sided glacial membranes; far wing opens slightly forward.
    for(const s of [-1,1]){
      joint('dragonWing',s);
      const P=(x,y,z)=>[x+(s<0?(z-.4)*-.18:0),y+(s<0?(z-.4)*-.05:0),s*z];
      const root=P(-.25,1.73,.33),elbow=P(.35,2.29,.88),wrist=P(-.20,3.02,1.57);
      const tips=[P(-1.18,4.08,2.10),P(-.23,3.79,2.95),P(.93,3.27,3.16),P(2.10,2.58,2.81),P(2.24,2.08,2.11),P(1.51,1.96,1.16),P(.79,1.73,.51)];
      flightSkin(wrist,tips,s,'ice','ivory',.215);
      const back=tips.at(-1);patch([[root,elbow,wrist],[mix(root,back,.48),pos(mix(elbow,back,.54),0,.07,0),mix(wrist,back,.48)],[back,back,back]],'ice');
      flesh([[...root,.178,.207],[...P(.04,1.98,.58),.151,.169],[...elbow,.123,.133],[...P(.17,2.58,1.15),.092,.114],[...wrist,.086,.075]],'pearl',10);
      spike(wrist,P(-.38,3.29,1.64),.054,'gold');
    }
  }
  function knight(){
    // Green-black undersuit, gilt fluted armour, heraldic plume and indigo cloak.
    const mantle=[];for(let i=0;i<8;i++){const t=i/7,row=[];for(let j=0;j<=16;j++){const v=j/16,fold=Math.cos(v*Math.PI*6+.55*t),z=(v-.54)*(.77+.55*t)-.26*t;row.push([.135+.91*t*t+.25*t*v+.088*fold*(.27+.73*t),2.56-1.94*t+.135*t*fold+.19*t*v+.085*Math.cos((v-.5)*Math.PI),z]);}mantle.push(row);}patch(mantle,'sapphire');
    tube(mantle.at(-1).map(p=>[...p,.015]),'bronze',5);
    for(const s of [-1,1]){const d=s>0?-.08:.19;
      tube([[.08,1.59,.25*s,.19,.23],[d+.02,1.20,.30*s,.19,.22],[d-.09,.89,.34*s,.17],[d+.13,.54,.39*s,.134],[d+.14,.21,.42*s,.128]],(i,j)=>i===1?'night':j%4===1?'bronze':'gold',8);
      oval([d-.09,.89,.35*s],[.17,.18,.165],'gilt',8,4);tube([[d+.17,.22,.42*s,.14,.16],[d-.01,.14,.42*s,.145,.105],[d-.27,.105,.42*s,.10,.065]],'bronze',7);
      const a=[-.13,1.68,.31*s],b=[-.04,.99,.53*s];blade(a,b,.245,.11,'gold','bronze',[1,0,0]);
    }
    tube([[.07,1.42,0,.34,.24],[.06,1.69,0,.32,.26],[.06,1.91,0,.37,.30],[.04,2.25,0,.48,.36],[.02,2.48,0,.425,.26],[.02,2.59,0,.23,.20]],(i,j)=>i===1?'night':j%5===2?'gilt':'gold',10);
    for(let i=0;i<3;i++)tube([[-.015,1.65+i*.108,0,.33+i*.016,.26+i*.014],[-.005,1.71+i*.108,0,.335+i*.018,.273+i*.014]],i===0?'bronze':'gold',9);
    cuirass();blade([-.385,2.40,.075],[-.326,1.90,.06],.084,.032,'sapphire','teal',[0,0,1]);
    for(const s of [-1,1])for(let j=0;j<3;j++){const a=[-.279,2.37-j*.075,.035*s],b=[-.242,2.45-j*.058,(.28-j*.029)*s];blade(a,b,.054,.035,j%2?'gold':'gilt','bronze',[0,1,0]);}
    for(const s of [-1,1]){oval([.025,2.39,.44*s],[.335,.235,.31],(i)=>i<2?'bronze':'gold',8,5);spike([.08,2.50,.50*s],[.20,2.72,.74*s],.085,'gilt');}
    tube([[.015,2.50,0,.21],[0,2.72,0,.19]],'steel',8);
    oval([-.01,2.88,0],[.281,.341,.239],(i,j)=>i>2?'gold':j%3?'steel':'bronze',10,7,-.05);
    const visor=[[-.253,3.008,-.177],[-.323,2.986,0],[-.25,3.006,.179],[-.183,2.833,.204],[-.326,2.752,0],[-.20,2.841,-.196]];
    for(let i=0;i<visor.length;i++)face([visor[i],visor[(i+1)%6],[-.35,2.897,0]],'ink');
    for(const s of [-1,1]){const rows=[];for(const [y,front,side,width] of [[3.045,-.302,-.19,.181],[2.998,-.337,-.20,.192],[2.954,-.356,-.209,.193],[2.916,-.367,-.222,.186],[2.878,-.370,-.21,.182],[2.824,-.362,-.19,.168],[2.754,-.325,-.17,.138]]){rows.push([0,.32,.67,1].map(t=>[front+(side-front)*t*t,y+.032*t,s*width*t]));}
      patch(rows.slice(0,3),'gold');patch(rows.slice(3),'steel');tube(rows[2].map(p=>[...p,.011]),'gilt',5);ridge([-.346,2.925,.022*s],[-.246,2.955,.151*s],.009,'aqua');
      for(let j=0;j<3;j++){const z=.059+.033*j,xf=-.35+.026*j;ridge([xf,2.873+.004*j,z*s],[xf+.011,2.823+.006*j,z*s],.008,'ink');}
      blade([-.19,2.95,.17*s],[-.18,2.66,.18*s],.069,.037,'gold','bronze',[1,0,0]);}
    spike([-.035,3.12,0],[-.14,3.42,0],.095,'gold');tube([[.00,3.16,0,.103,.12],[.10,3.35,0,.112,.131],[.33,3.44,-.012,.099,.11],[.55,3.38,-.023,.066,.091],[.72,3.21,-.06,.03,.06],[.72,3.08,-.09,.005]],(i,j)=>j%3?'sapphire':'aqua',7);
    joint('swordArm');
    tube([[-.015,2.38,-.44,.17],[-.34,2.26,-.53,.140],[-.60,2.39,-.47,.108],[-.82,2.54,-.48,.105]],(i)=>i===1?'night':'gold',8);
    joint('shieldArm');tube([[.01,2.36,.43,.16],[-.07,2.04,.57,.139],[-.35,2.07,.61,.117],[-.44,2.18,.63,.10]],(i)=>i===1?'night':'gold',7);
  }
  // Empty-hand body is shared; build only the sword and shield actually held in this loadout.
  function knightGear(equipment){
    const h=[-.83,2.54,-.48],axis=unit([-.68,1.15,-.15]),dir=unit([1.15,.68,0]);
    joint('heldSword');if(equipment==='sunblade')sunSword(h,axis,dir,1.20);
    else {
      const base=plus(h,times(axis,.19));ridge(plus(h,times(axis,-.21)),base,.051,'night');oval(plus(h,times(axis,-.22)),[.071,.066,.066],'gold',7,4);
      tube([[...plus(base,times(dir,-.255)),.028],[...plus(base,times(dir,-.11)),.061],[...base,.056],[...plus(base,times(dir,.16)),.046],[...plus(base,times(dir,.26)),.018]],'gold',6);
      blade(base,plus(base,times(axis,1.45)),.119,.059,'white','ice',dir);ridge(plus(base,times(axis,.13)),plus(base,times(axis,1.20)),.021,'gilt');
    }
    joint('heldShield');if(equipment==='frostguard'){icePlate([-.49,1.99,.69],[0,1,0],[.84,0,.54],1.08);return;}
    const Q=(u,v,d)=>[-.49+u*.84-d*.54,1.93+v,.65+u*.54+d*.84], poly=[[0,-.63],[-.32,-.31],[-.43,.25],[-.25,.44],[0,.53],[.25,.44],[.42,.24],[.34,-.28]];
    for(let i=0;i<poly.length;i++){const p=poly[i],q=poly[(i+1)%poly.length],a=Q(...p,0),b=Q(...q,0),ai=Q(p[0]*.84,p[1]*.84,.035),bi=Q(q[0]*.84,q[1]*.84,.035);face([a,b,bi,ai],i%2?'gold':'gilt');face([ai,bi,Q(0,.04,.14)],i%2?'deep':'sapphire');}
    for(const d of [[0,.34],[.20,.035],[0,-.33],[-.20,.035]])blade(Q(0,.03,.152),Q(d[0],d[1],.10),.041,.025,'gold','gilt',[1,0,0]);
    oval(Q(0,.03,.165),[.075,.079,.053],'aqua',6,4);
  }
  function crystal(a,b,r,mat='amethyst',bright='lilac'){
    const p=mix(a,b,.20),q=mix(a,b,.70);tube([[...a,r*.55],[...p,r],[...q,r*.78],[...b,.005]],(i,j)=>i===2&&j%3===0?bright:j%4===0?bright:mat,5,.28);
  }
  function golem(){
    const stone=(i,j)=>i===0?'black':j<2?'night':j===4?'slate':'obsidian';
    for(const s of [-1,1]){const x=s<0?.22:-.17;basalt([x,.28,.49*s],[.45,.25,.36],stone,s);basalt([x+.04,.65,.47*s],[.30,.39,.28],stone,s*.8);oval([x-.04,.98,.43*s],[.27,.24,.25],'violet',7,4);basalt([x+.01,1.25,.39*s],[.35,.39,.32],stone,s*1.8);}
    basalt([.06,1.56,0],[.44,.40,.58],stone,3);basalt([.06,2.00,0],[.49,.49,.64],stone,6);basalt([.08,2.34,0],[.55,.45,.85],stone,1.2);
    for(const s of [-1,1]){const sh=[.08,2.43,s*.75],el=[-.02,1.86,s*1.01],hand=[-.34,1.23,s*1.08];
      joint('stoneShoulder',s);basalt(sh,[.48,.43,.43],stone,s*2);basalt(mix(sh,el,.67),[.30,.32,.28],stone,4+s);oval(el,[.29,.23,.28],'violet',7,4);
      joint('stoneFist',s);basalt(mix(el,hand,.53),[.34,.41,.33],stone,7+s);basalt(hand,[.38,.32,.34],stone,2+s);
      for(let j=0;j<3;j++)oval(pos(hand,-.23,.035,.15*s-j*.12*s),[.17,.21,.091],stone,6,4,-.19);
      joint('stoneShoulder',s);for(let j=0;j<3;j++){const b=pos(sh,-.11+j*.15,.19,.12*s),t=pos(b,.12+j*.09,.42+.14*(1-Math.abs(j-1)),s*(.18+.07*j));crystal(b,t,.12-j*.012,'amethyst','lilac');}
      joint('stoneFist',s);ridge(pos(hand,-.28,.21,.16*s),pos(hand,-.23,-.02,.31*s),.026,'amethyst');
    }
    joint();
    const center=[-.39,2.32,.09];crystal(pos(center,-.035,-.28,0),pos(center,-.045,.23,0),.161,'amethyst','rose');
    for(let i=0;i<3;i++){const x=-.38-i*.026;for(const s of [-1,1])ridge([x,2.20+i*.09,.12*s],[x+.13,2.30+i*.085,s*(.32+i*.035)],.022,i===1?'lilac':'violet');}
    basalt([-.11,2.83,0],[.34,.31,.345],stone,2.4);basalt([-.28,2.77,0],[.212,.176,.293],'obsidian',.8);
    for(const s of [-1,1]){ridge([-.464,2.849,.030*s],[-.394,2.894,.238*s],.048,'rose');ridge([-.484,2.90,.033*s],[-.338,2.992,.285*s],.068,'slate');}
    crystal([-.10,3.015,0],[.025,3.58,-.04],.124);crystal([.08,2.99,-.18],[.36,3.34,-.28],.095);crystal([.20,2.65,-.48],[.69,3.04,-.72],.142);
  }
  function serpent(){
    const path=[[2.12,.76,-.48,.013],[2.01,.59,-.58,.085],[1.69,.39,-.60,.15],[1.15,.34,-.56,.20],[.55,.36,-.46,.24],[-.04,.42,-.52,.261],[-.57,.47,-.28,.268],[-.66,.44,.13,.269],[-.42,.37,.54,.258],[.07,.34,.74,.255],[.55,.41,.68,.251],[.82,.58,.38,.249],[.78,.83,.06,.244],[.53,1.03,-.13,.241],[.18,1.19,-.16,.229],[-.18,1.37,-.10,.213],[-.43,1.66,.01,.202],[-.47,1.96,.077,.185],[-.42,2.18,.12,.182],[-.48,2.38,.16,.177],[-.64,2.49,.20,.184]];
    joint('serpentNeck');flesh(path,(i,j)=>j===3||j===4?'mint':j===5?'sea':'jade',12,.13);
    for(const i of [2,4,6,8,10,12,14,16,18]){const p=path[i],r=p[3];blade([p[0]+.04,p[1]+r*.64,p[2]-.025],[p[0]+.22,p[1]+r+.18,p[2]-.15],.10,.033,'teal','mint');}
    for(const i of [3,9,15,18]){const p=path[i],prev=path[i-1],n=path[i+1],v=unit(minus(n.slice(0,3),prev.slice(0,3))),a=plus(p.slice(0,3),times(v,-.025)),b=plus(p.slice(0,3),times(v,.025));tube([[...a,p[3]*1.022],[...b,p[3]*1.024]],'gold',10,.13);}
    joint('serpentHead');skull([[-.51,2.43,.16,.16,.155],[-.65,2.49,.20,.241,.187],[-.78,2.51,.22,.258,.177],[-.89,2.49,.24,.217,.132],[-1.02,2.47,.25,.157,.094],[-1.18,2.47,.27,.082,.062]],'sea','mint');
    tube([[-.81,2.40,.23,.17,.095],[-.99,2.37,.25,.144,.052],[-1.15,2.406,.27,.065,.034]],'mint',7);
    for(const s of [-1,1]){eye([-.86,2.554,.22+s*.205],s,.88,'sun');ridge([-.933,2.595,.23+s*.171],[-.69,2.655,.21+s*.207],.037,'gold');
      tube([[-.98,2.43,.25+s*.13,.023],[-1.20,2.37,.26+s*.24,.019],[-1.38,2.48,.26+s*.35,.012],[-1.44,2.63,.27+s*.39,.004]],'gold',5);
      spike([-.68,2.64,.20+s*.10],[-.45,3.04,.20+s*.22],.073,'gold');
    }
    joint();blade([1.78,.43,-.60],[2.28,1.00,-.60],.151,.034,'sea','gold');blade([1.85,.53,-.54],[2.40,.74,-.34],.126,.029,'teal','mint',[0,1,0]);
  }
  function phoenix(){
    for(let i=-2;i<=2;i++){const a=[.25,1.65,i*.086],b=[1.27,1.17,i*.20],c=[2.00+(.16*(2-Math.abs(i))),.60+i*.08,i*.34],d=[2.70-Math.abs(i)*.16,.48+i*.13,i*.47];
      tube([[...a,.084,.102],[...b,.125,.11],[...c,.118,.079],[...d,.006]],(k,j)=>j%4===0?'ember':i%2?'coral':'orange',7);
      blade(c,d,.099,.035,'ember','ruby',[0,1,0]);}
    tube([[.63,1.55,0,.10,.12],[.28,1.73,0,.302,.34],[-.09,1.93,0,.339,.41],[-.36,2.10,0,.253,.32],[-.46,2.38,.01,.173,.24],[-.60,2.52,.03,.17,.18]],(i,j)=>j===1||j===2?'ember':'coral',9);
    for(const s of [-1,1]){
      joint('phoenixWing',s);const P=(x,y,z)=>[x+(s<0?-.18*z:0),y-.05*(s<0?z:0),s*z],should=P(-.17,2.05,.14),wr=P(-.33,2.79,1.18),el=P(.20,2.51,.76);
      const ends=[P(-.54,3.62,2.08),P(-.18,3.67,2.30),P(.22,3.60,2.55),P(.69,3.39,2.58),P(1.05,3.12,2.44),P(1.28,2.82,2.23),P(1.35,2.51,1.89),P(1.24,2.27,1.47),P(1.08,2.01,1.03),P(.84,1.84,.67)];
      for(let i=ends.length-1;i>=0;i--){const a=i>=6?mix(wr,should,(i-5)/5):mix(wr,el,i*.067),q=ends[i],w=i<6?.213:.194;
        const wide=minus(ends[Math.min(i+1,9)],ends[Math.max(i-1,0)]);
        feather(a,q,w,.045,i<5?'coral':'ruby',wide,[-.12,.13,.09*s],i<5?'orange':'coral');
        if(i<9){const cover=pos(mix(a,q,.66),-.07,.048,-.03*s);feather(pos(a,-.03,.06,0),cover,w*.84,.040,'coral',wide,[-.055,.09,.05*s],i%3?'orange':'ember');}}
      flesh([[...should,.187,.221],[...el,.159,.195],[...wr,.117,.158],[...mix(wr,ends[0],.67),.038,.055],[...ends[0],.006]],'coral',8);
      for(let j=0;j<6;j++){const a=mix(wr,should,j/6);feather(a,plus(a,[.61-.04*j,-.06,.23*s]),.105,.038,'orange',[0,1,0],[.03,.11,.04*s],'ember');}
      joint();const f=[.06,1.58,s*.152];tube([[...f,.07],[.06,1.44,s*.183,.040],[-.02,1.35,s*.181,.029]],'gold',6);claw([-.02,1.35,s*.18],s,.42,'gold','bronze');
    }
    oval([-.63,2.50,.035],[.258,.227,.183],'coral',9,6,.12);
    for(const s of [-1,1]){eye([-.716,2.556,.04+s*.154],s,.73,'sun');blade([-.69,2.51,.04+s*.154],[-.31,2.66,.04+s*.214],.068,.021,'ember','orange',[0,1,0]);}
    tube([[-.79,2.51,.05,.12,.087],[-.90,2.49,.06,.098,.072],[-1.00,2.43,.065,.052,.047],[-1.02,2.36,.065,.006]],'gold',7);
    for(let i=0;i<4;i++){const a=[-.66+i*.057,2.64,.02+(i%2)*.043];blade(a,[-.42+i*.115,2.94+.10*(i===1),(.07-i*.042)],.067,.027,i%2?'ember':'orange','coral',[1,0,0]);}
  }
  function wolf(){
    const coat=(i,j)=>j%7===0?'white':j===5?'night':i%3===1?'fur':'silver';
    joint('wolfBody');flesh([[-.81,1.40,0,.24,.34],[-.53,1.48,0,.35,.52],[-.19,1.44,0,.384,.48],[.11,1.47,-.01,.332,.39],[.35,1.48,-.02,.256,.28],[.65,1.47,-.01,.313,.32],[.94,1.47,-.04,.24,.26]],'fur',12);
    joint('wolfTail');tube([[.74,1.50,-.06,.151,.17],[1.08,1.53,-.10,.213,.205],[1.34,1.71,-.11,.245,.248],[1.62,1.98,-.12,.205,.229],[1.86,2.14,-.13,.119,.14],[2.10,2.19,-.12,.008]],(i,j)=>i>2?'white':j===0?'night':'fur',8);
    for(let i=0;i<3;i++)blade([1.16+i*.16,1.61+i*.135,-.03],[1.68+i*.14,1.69+i*.16,.04],.095,.038,'silver','fur',[0,1,0]);
    joint('wolfNeck');tube([[-.50,1.61,0,.335,.40],[-.72,1.79,.02,.33,.39],[-.88,2.00,.035,.26,.30],[-1.02,2.09,.06,.20,.205]],'silver',9);
    for(const s of [-1,1])for(let i=0;i<5;i++){let a=[-.85+i*.089,2.02-i*.103,.055+s*(.196+i*.017)];mane(a,pos(a,.35+i*.022,-.34+i*.012,.15*s),.131-i*.008,.077,s,i<2?'silver':'fur');}
    joint('wolfHead');skull([[-.83,2.10,.03,.19,.17],[-1.00,2.165,.06,.239,.228],[-1.14,2.155,.077,.219,.186],[-1.25,2.108,.09,.154,.116],[-1.41,2.093,.107,.125,.087],[-1.56,2.105,.113,.081,.065]],'fur','pearl');
    oval([-1.555,2.12,.116],[.088,.063,.092],'ink',7,4);tube([[-1.19,2.05,.09,.171,.078],[-1.39,2.018,.11,.114,.045],[-1.49,2.04,.112,.071,.024]],'night',7);
    for(const s of [-1,1]){
      joint('wolfHead');eye([-1.19,2.213,.075+s*.18],s,.91,'aqua');ridge([-1.28,2.234,.093+s*.16],[-1.07,2.29,.067+s*.192],.035,'white');
      mammalEar([-1.055,2.293,.054+s*.122],[-.798,2.305,.04+s*.184],[-.862,2.726,.036+s*.253],s,'fur','umber');
      oval([-1.407,2.074,.105+s*.081],[.105,.061,.065],'pearl',8,4,.04);mane([-1.095,2.109,.067+s*.173],[-.77,1.915,.047+s*.31],.086,.052,s,'silver');
      joint('wolfForeleg',s);flank(true,s,'fur');let d0=s>0?-.19:.22;let f=[-.80+d0,.15,.25*s];tube([[-.55,1.48,.215*s,.159,.216],[-.54,1.12,.26*s,.126,.163],[-.42, .89,.27*s,.085,.109],[-.63+d0,.51,.253*s,.065,.075],[...f,.081,.072]],(i)=>i===1?'fur':i===2?'night':'silver',7);
      oval(f,[.165,.084,.109],'white',7,4);claw(f,s,.47,'white','night');joint('wolfHindleg',s);flank(false,s,'fur');let h=[.55-d0,.14,.265*s];
      tube([[.64,1.44,.217*s,.214,.28],[.49,1.06,.265*s,.161,.192],[.42,.89,.266*s,.119,.146],[.78-d0,.59,.254*s,.079,.093],[.70-d0,.32,.264*s,.059,.07],[...h,.073,.070]],(i)=>i===0?'fur':i===2?'night':'silver',7);
      oval(h,[.149,.072,.104],'white',7,4);claw(h,s,.47,'white','night');joint();
    }
    joint('wolfBody');for(let j=0;j<3;j++)blade([-.56+j*.17,1.88-j*.054,-.065],[-.22+j*.20,2.13-j*.085,-.14],.094,.040,'ice','white',[0,1,0]);
  }
  // Bevelled annulus, with actual thickness and end caps when only an arc is present.
  function hoop(c,u,v,r,w,d,mat,edge,n=20,start=0,end=TAU){
    u=unit(u);v=unit(minus(v,times(u,dot(u,v))));const normal=cross(u,v),rings=[];
    for(let i=0;i<=n;i++){const a=start+(end-start)*i/n,q=plus(times(u,Math.cos(a)),times(v,Math.sin(a))),mid=plus(c,times(q,r));
      rings.push([plus(mid,times(q,-w)),plus(mid,times(normal,d)),plus(mid,times(q,w)),minus(mid,times(normal,d))]);}
    for(let i=0;i<n;i++){const a=rings[i],b=rings[i+1],o=mean([...a,...b]);for(let j=0;j<4;j++){const k=(j+1)%4;face([a[j],b[j],b[k],a[k]],j%2?edge:mat,o);}}
    if(end-start<TAU-.001){face(rings[0],edge);face(rings[n],mat);}
  }
  function block(c,rx,h,rz,mat,edge,top=1){
    const ring=(y,k)=>[[-1,-1],[-1,1],[1,1],[1,-1]].map(([x,z])=>pos(c,rx*x*k,y,rz*z*k)),a=ring(-h,1),b=ring(h,top);
    face(a,edge,c);face(b,edge,c);for(let i=0;i<4;i++){const j=(i+1)%4;face([a[i],a[j],b[j],b[i]],mat,c);}
  }
  function oracle(){
    // The split indigo robe, onion hood, and crescent collar replace a knight's armour.
    drape([[.13,.16,.49,.63,.143,.15],[.14,.31,.47,.615,.158,.24],[.12,.63,.41,.555,.164,.39],[.095,.98,.37,.49,.143,.57],[.07,1.30,.315,.398,.118,.82],[.04,1.69,.265,.32,.072,1]],'indigo');
    flesh([[.04,1.64,0,.30,.26],[.023,1.91,0,.32,.26],[0,2.15,0,.410,.31],[0,2.34,0,.465,.31],[0,2.48,0,.239,.22]],'lapis',12);
    tube([[.05,1.64,0,.32,.27],[.05,1.73,0,.335,.28]],'topaz',12,.12);
    for(const s of [-1,1]){blade([-.18,1.70,s*.20],[-.38,.19,s*.32],.096,.022,'vellum','gilt',[0,0,1]);
      blade([.02,2.42,s*.24],[.35,2.96,s*.52],.18,.065,'indigo','topaz',[0,1,0]);}
    oval([-.025,2.76,0],[.279,.308,.25],'indigo',12,7);oval([-.210,2.736,0],[.128,.205,.173],'lapis',11,5);visage(-.303,2.723,0,1,'sand','aqua');
    for(const s of [-1,1])flesh([[-.236,2.537,.01+s*.099,.027],[-.233,2.646,.004+s*.179,.044],[-.243,2.812,.006+s*.194,.062],[-.269,2.911,.003+s*.116,.047],[-.269,2.947,s*.013,.023]],'indigo',7);
    tube([[.01,2.89,0,.265,.24],[.05,3.15,0,.234,.207],[.16,3.37,0,.145,.137],[.37,3.50,-.02,.057],[.49,3.42,-.04,.009]],(i,j)=>j%4?'indigo':'vellum',8);
    crystal([-.30,2.20,0],[-.33,2.41,0],.093,'topaz','core');
    for(const s of [-1,1]){const sword=s<0,el=sword?[-.34,2.26,-.53]:[-.07,2.04,.57],h=sword?[-.83,2.54,-.48]:[-.44,2.18,.63];
      joint(sword?'swordArm':'shieldArm');tube([[-.015,2.38,s*.44,.165],[...el,.205],[...mix(el,h,.73),.205],[...h,.089]],(i,j)=>i===2?'vellum':j%3?'indigo':'lapis',8);oval(h,[.094,.095,.084],'sand',7,4);}
  }
  function oracleGear(equipment){
    joint('heldSword');const h=[-.83,2.54,-.48],axis=unit([-.56,1,-.035]),across=unit([1,.56,0]);
    if(equipment==='sunblade')sunSword(h,axis,across,1.12);
    else {const tip=plus(h,times(axis,.75));ridge(plus(h,times(axis,-1.65)),tip,.058,'topaz');
      hoop(tip,across,axis,.41,.039,.034,'gilt','copper');hoop(tip,axis,[.32,0,.95],.29,.025,.023,'lagoon','silver',16);
      crystal(pos(tip,0,-.18,0),pos(tip,0,.23,0),.132,'lilac','core');}
    joint('heldShield');if(equipment==='frostguard')icePlate([-.49,2.05,.69],[0,1,0],[.84,0,.54],1.03);
    else {const c=[-.51,2.18,.69];block(c,.25,.049,.195,'copper','vellum');for(const s of [-1,1]){const p=pos(c,0,.055,0),a=pos(p,.26*s,.09,-.20),b=pos(p,.26*s,.09,.20);face([pos(p,0,0,-.20),a,b,pos(p,0,0,.20)],'vellum');ridge(a,b,.015,'gilt');}crystal(pos(c,0,.09,0),pos(c,-.03,.39,0),.071,'aqua','core');}
  }
  function ashlar(c,rx,h,rz,mat,edge,taper=1){const rim=(y,k)=>[[-.72,-1],[-1,-.70],[-1,.70],[-.72,1],[.72,1],[1,.70],[1,-.70],[.72,-1]].map(([x,z])=>pos(c,x*k*rx,y,z*k*rz));const rings=[rim(-h,.90),rim(-h+Math.min(.049,h*.27),1),rim(h-Math.min(.053,h*.29),taper),rim(h,taper*.91)];for(let i=0;i<3;i++){const a=rings[i],b=rings[i+1];for(let j=0;j<8;j++){const k=(j+1)%8;face([a[j],a[k],b[k],b[j]],i===1?mat:edge,c);}}face(rings[0],edge,c);face(rings[3],edge,c);}
  function bastion(){
    // A walking gatehouse; its parapets and the two arm-mounted watchtowers read in profile.
    const masonry=(i,j)=>j%3===0?'kelp':j%3===1?'shadowIce':'rimeIron';
    for(const s of [-1,1]){const z=.44*s;ashlar([-.07,.237,z],.445,.206,.323,'rimeIron','shadowIce',.85);ashlar([.07,.64,z],.264,.22,.238,'kelp','shadowIce',.84);
      tube([[.04,.94,z-.275,.168],[.04,.94,z+.275,.168]],'copper',8);ashlar([.042,1.215,z],.295,.196,.26,'shadowIce','rimeIron',1.08);}
    ashlar([.045,1.85,0],.44,.46,.59,'kelp','rimeIron',1.22);ashlar([.04,2.355,0],.58,.145,.82,'rimeIron','shadowIce');
    // Recessed rib vault: the voussoirs have front, intrados and return faces (not a decal).
    for(let j=0;j<9;j++){const a=j*Math.PI/9+.014,b=(j+1)*Math.PI/9-.014,P=(t,r,d)=>[-.515-d,1.972+Math.sin(t)*r,Math.cos(t)*r],r=.205,R=.323,front=[P(a,r,.094),P(a,R,.094),P(b,R,.094),P(b,r,.094)],back=[P(a,r,0),P(a,R,0),P(b,R,0),P(b,r,0)],inside=mean([...front,...back]);face(front,'shadowIce',inside);for(let i=0;i<4;i++)face([front[i],back[i],back[(i+1)%4],front[(i+1)%4]],i===3?'lapis':'rimeIron',inside);}
    for(const s of [-1,1]){block([-.48,1.92,.39*s],.095,.46,.105,'shadowIce','copper');spike([-.55,2.28,.39*s],[-.59,2.62,.39*s],.12,'polar');}
    block([-.49,1.96,0],.083,.28,.20,'ink','copper');crystal([-.61,1.82,0],[-.62,2.15,0],.118,'lagoon','icefire');
    tube([[.02,2.49,0,.38],[.02,2.64,0,.40],[.02,2.89,0,.31]],masonry,6);crystal([.015,2.79,0],[.08,3.50,0],.236,'polar','icefire');
    for(const s of [-1,1]){const sh=[.08,2.43,s*.75],el=[-.02,1.86,s*1.01],f=[-.34,1.23,s*1.08];
      joint('stoneShoulder',s);ashlar(sh,.37,.235,.31,'kelp','shadowIce',1.09);ashlar(pos(sh,0,.265,0),.385,.090,.326,'steel','rimeIron');
      for(const x of [-1,1])for(const z of [-1,1])block(pos(sh,x*.28,.46,z*.24),.079,.13,.078,'shadowIce','ice');
      crystal(pos(sh,0,.30,0),pos(sh,.08,.89,.07*s),.132,'lagoon','icefire');oval(mix(sh,el,.75),[.24,.33,.24],masonry,7,4);
      joint('stoneFist',s);tube([[...el,.219],[...mix(el,f,.45),.31],[...f,.36]],masonry,7);block(f,.37,.23,.30,'rimeIron','ice',.95);
      for(const j of [-1,0,1])block(pos(f,-.28,-.12,.16*j),.13,.155,.07,'kelp','copper');}
  }
  function manta(){
    // One broad, flattened diamond; wing roots share the back's rim, rather than a raised snake hood.
    joint('rayHull');tube([[-1.10,1.61,0,.14,.085],[-.84,1.64,0,.43,.174],[-.37,1.65,0,.62,.207],[.28,1.62,0,.53,.17],[.78,1.57,0,.22,.10],[1.0,1.55,0,.087,.07]],(i,j)=>finish('hide',j<4?'moon':'kelp'),12);
    for(const s of [-1,1]){eye([-.88,1.72,.31*s],s,1,'aqua');tube([[-.85,1.59,.32*s,.095],[-1.14,1.60,.39*s,.10],[-1.39,1.70,.46*s,.067],[-1.52,1.84,.39*s,.014]],(i,j)=>j%3?'lagoon':'moon',7);
      joint('rayWing',s);const top=[],bottom=[],stations=sections([[.20,-.95,.90,1.59,.183],[.55,-.82,1.04,1.61,.17],[.83,-.66,.98,1.645,.131],[1.12,-.47,.82,1.71,.10],[1.55,-.28,.68,1.83,.08],[2.01,-.13,.57,1.99,.057],[2.42,-.035,.386,2.17,.040],[2.75,-.11,.193,2.28,.020],[2.93,-.177,-.16,2.32,.004]]);
      for(const [z,x0,x1,y,h] of stations){const up=[],down=[];for(let j=0;j<=7;j++){const t=j/7,camber=Math.sin(Math.PI*t)**.75*(1.23-.54*t),x=x0+(x1-x0)*t,p=[x,y+.033*Math.sin(t*TAU),s*z];up.push(pos(p,0,h*camber,0));down.push(j===0||j===7?up[j]:pos(p,0,-h*.67*camber,0));}top.push(up);bottom.push(down);}patch(top,finish('hide','lagoon'));patch(bottom,finish('hide','moon'));
      joint('rayHull');for(let j=0;j<4;j++){const x=-.56+j*.137;flesh([[x-.07,1.526,.27*s,.016],[x-.015,1.49,.35*s,.019],[x+.08,1.512,.42*s,.008]],'kelp',5);}}
    joint('rayTail');tube([[.72,1.57,0,.118],[1.14,1.53,0,.087],[1.69,1.48,-.08,.058],[2.22,1.55,-.17,.039],[2.64,1.79,-.18,.023],[2.82,2.03,-.12,.006]],(i,j)=>j%4?'kelp':'moon',7);blade([1.79,1.50,-.09],[2.22,1.74,-.12],.068,.025,'moon','lagoon',[0,1,0]);
  }
  function raptor(){
    // Short barred tail fan, forward-canted head and long, pointed sickle wings.
    const coat=(i,j)=>j%5<2?'cloud':j%3?'pine':'jade';
    tube([[-.58,2.27,0,.17,.17],[-.31,2.13,0,.32,.35],[.02,1.99,0,.31,.32],[.44,1.86,0,.20,.20],[.68,1.75,0,.095,.09]],coat,9);
    for(let j=-2;j<=2;j++){const a=[.41,1.87,j*.042],b=[1.44-.09*Math.abs(j),1.48+j*.02,j*.118];blade(a,b,.099,.038,'pine','cloud',[0,0,1]);ridge(mix(a,b,.65),mix(a,b,.75),.049,'sand');}
    oval([-.54,2.34,.01],[.291,.245,.223],coat,9,6);tube([[-.70,2.35,.012,.138,.10],[-.86,2.33,.024,.10,.079],[-.947,2.25,.034,.051,.053],[-.928,2.16,.04,.007]],'topaz',7);
    for(const s of [-1,1]){eye([-.673,2.391,.014+s*.179],s,.82,'topaz');blade([-.70,2.39,.014+s*.165],[-.49,2.16,.012+s*.212],.074,.029,'ink','pine',[1,0,0]);ridge([-.766,2.405,.014+s*.13],[-.52,2.498,.01+s*.17],.042,'cloud');
      const f=[-.19,1.52,s*.17];tube([[-.05,1.85,s*.13,.101],[-.01,1.67,s*.17,.071],[...f,.054]],'sand',6);claw(f,s,.64,'topaz','ink');
      joint('phoenixWing',s);const sh=wingAnchor(false,s),w=wingAnchor(false,s,true),P=(x,y,z)=>[x+(s<0?-.18*z:0),y-(s<0?.05*z:0),z*s],tip=P(.64,3.28,2.93);
      const trail=[tip,P(1.02,3.12,2.65),P(1.18,2.92,2.29),P(1.25,2.66,1.93),P(1.18,2.49,1.59),P(1.08,2.31,1.19),P(.82,2.13,.78),P(.48,1.90,.35)];
      for(let i=0;i<trail.length;i++){const a=mix(w,sh,Math.max(0,i-3)/5),v=minus(trail[Math.min(i+1,7)],trail[Math.max(i-1,0)]);feather(a,trail[i],i<3?.166:.208,.034,'pine',v,[-.095,.08,.12*s],i%3?'kelp':'jade');
        const cover=pos(mix(a,trail[i],.66),-.035,.04,0);feather(pos(a,0,.04,0),cover,.145,.028,'jade',v,[-.07,.08,.10*s],'sea');}
      flesh([[...sh,.158],[...w,.126],[...mix(w,tip,.63),.069],[...tip,.005]],'jade',8);
      joint();}
  }
  function lynx(){
    const coat=(i,j)=>j%5===0?'umber':j%5===1?'sand':j%3?'dusk':'copper';
    joint('wolfBody');flesh([[-.68,1.51,0,.24,.33],[-.42,1.56,0,.34,.415],[-.13,1.50,0,.329,.365],[.20,1.49,-.01,.265,.302],[.43,1.54,-.018,.249,.283],[.68,1.57,-.012,.32,.345],[.85,1.53,0,.22,.24]],'dusk',12);
    for(const s of [-1,1])for(let i=0;i<4;i++)blade([-.43+i*.27,1.77,.236*s],[-.31+i*.24,1.48,.319*s],.052,.017,'umber','lapis',[1,0,0]);
    joint('wolfTail');tube([[.74,1.52,-.04,.14],[.98,1.56,-.09,.164],[1.16,1.69,-.13,.151],[1.22,1.82,-.16,.093],[1.23,1.87,-.17,.039]],(i,j)=>i>1?'umber':j%2?'copper':'dusk',7);
    joint('wolfNeck');tube([[-.52,1.66,0,.24,.29],[-.71,1.87,.02,.255,.30],[-.86,2.09,.04,.207,.203]],coat,8);
    joint('wolfHead');skull([[-.72,2.15,.045,.16,.174],[-.86,2.166,.05,.245,.241],[-1.00,2.150,.057,.263,.237],[-1.12,2.135,.056,.230,.183],[-1.211,2.116,.056,.141,.116],[-1.282,2.103,.057,.086,.075]],'dusk','sand');oval([-1.182,2.006,.056],[.112,.067,.119],'cloud',9,4);
    for(const s of [-1,1]){oval([-1.190,2.073,.056+.099*s],[.134,.090,.114],'sand',9,5);
      eye([-1.145,2.211,.055+s*.201],s,.99,'aurora');mane([-.95,2.16,.054+s*.196],[-.84,1.82,.042+s*.369],.105,.067,s,'sand');
      const l=[-1.09,2.33,.056+s*.142],r=[-.805,2.32,.045+s*.19],t=[-.876,2.70,.034+s*.244];mammalEar(l,r,t,s,'dusk','rose');
      spike(t,pos(t,.056,.27,.043*s),.049,'ink');spike(pos(t,.03,-.04,0),pos(t,.12,.18,.083*s),.040,'umber');
      for(let i=0;i<2;i++)ridge([-1.21,2.076-i*.035,.05+s*.172],[-1.33-i*.04,2.112-i*.095,.05+s*.41],.009,'vellum');}
    oval([-1.298,2.13,.057],[.053,.045,.065],'ink',6,4);
    for(const s of [-1,1])for(const front of [true,false]){const h=front?[-.55,1.48,.215*s]:[.64,1.44,.217*s],el=front?[-.42,.89,.27*s]:[.42,.89,.266*s],f=[(front?-.67:.57)+(front?-.12:.15)*s,.13,.28*s];
      joint(front?'wolfForeleg':'wolfHindleg',s);flank(front,s,'dusk',.96);tube([[...h,front?.175:.225],[...mix(h,el,.55),front?.137:.17],[...el,.119],[(front?-.51:.76)-s*.08,.55,.27*s,.081],[...f,.098]],coat,7);
      oval(f,[.172,.091,.13],'sand',7,4);for(const j of [-1,0,1])oval(pos(f,-.083,.001,j*.071),[.084,.079,.050],'dusk',6,3);}
  }
  function wyrm(){
    // A bipedal wyvern: a long balancing whip, no forelegs, sweeping arrow wings and branched antlers.
    const hide=(i,j)=>j%5===1?'steel':j%3?'storm':'slate';
    tube([[-.82,1.55,0,.27,.35],[-.44,1.57,0,.435,.45],[.12,1.49,0,.398,.39],[.60,1.40,0,.313,.32],[1.0,1.39,0,.174,.17],[1.56,1.44,-.08,.113],[2.08,1.68,-.19,.087],[2.52,1.76,-.20,.051],[2.91,1.65,-.15,.012]],hide,9);
    for(let i=0;i<8;i++){const x=-.54+i*.32,y=i<4?1.92-i*.051:1.61+(i-4)*.035;blade([x,y,0],[x+.23,y+(i<4?.47:.30),-.02],.11-i*.006,.035,'topaz','volt');}
    for(const s of [-1,1]){const leg=[.15+s*.12,.13,s*.39];tube([[.40,1.43,.23*s,.21,.27],[.16,1.13,.36*s,.175],[.01,.94,.39*s,.135],[.48,.57,.38*s,.097],[...leg,.099]],hide,8);oval(leg,[.17,.079,.115],'slate',7,4);claw(leg,s,.78,'slate','topaz');}
    joint('dragonNeck');tube([[-.60,1.58,0,.30,.31],[-.94,1.86,.02,.268,.30],[-1.16,2.22,.06,.205,.254],[-1.38,2.57,.11,.184,.205],[-1.58,2.69,.15,.207,.192]],hide,9);
    for(let i=0;i<4;i++){const a=[-1.39+i*.145,2.57-i*.18,.05];blade(a,pos(a,.21,.32,-.02),.091,.028,'topaz','volt');}
    joint('dragonHead');skull([[-1.40,2.68,.13,.18,.17],[-1.62,2.75,.16,.264,.23],[-1.83,2.72,.18,.228,.173],[-1.98,2.66,.20,.153,.111],[-2.18,2.63,.22,.124,.087],[-2.32,2.645,.23,.055,.040]],'storm','slate');
    tube([[-1.71,2.60,.16,.17,.09],[-1.95,2.50,.195,.133,.056],[-2.21,2.55,.22,.059,.033]],'slate',7);for(const s of [-1,1]){eye([-1.83,2.755,.18+s*.215],s,1.04,'volt');ridge([-1.96,2.76,.18+.15*s],[-1.62,2.86,.16+.22*s],.049,'topaz');
      const a=[-1.61,2.90,.16+s*.16],b=pos(a,.15,.25,s*.095),c=pos(b,.31,.12,s*.15);tube([[...a,.116],[...b,.096],[...c,.065],[...pos(c,.08,.37,.08*s),.006]],(i,j)=>j%3?'topaz':'volt',6);
      spike(b,pos(b,-.09,.33,.10*s),.069,'volt');spike(c,pos(c,.28,.18,-.045*s),.044,'topaz');for(let i=0;i<3;i++)spike([-1.88-i*.10,2.58,.18+s*(.14-i*.022)],[-1.90-i*.10,2.49,.18+s*(.14-i*.022)],.028,'ivory');}
    for(const s of [-1,1]){joint('dragonWing',s);const root=wingAnchor(true,s),w=wingAnchor(true,s,true),P=(x,y,z)=>[x-(s<0?.18*(z-.4):0),y-(s<0?.05*(z-.4):0),z*s];
      const tips=[P(-.32,3.72,2.59),P(.79,3.50,2.98),P(1.86,2.96,2.63),P(2.08,2.42,1.83),P(1.56,1.79,.92),P(.65,1.56,.32)];
      flightSkin(w,tips,s,'indigo','copper',.31);
      const el=P(.05,2.17,.92),back=tips[5];patch([[root,el,w],[mix(root,back,.53),pos(mix(el,back,.52),0,.08,0),mix(w,back,.53)],[back,back,back]],'storm');flesh([[...root,.164,.19],[...el,.118,.128],[...w,.079,.091]],'storm',9);spike(w,P(-.46,3.33,1.69),.085,'topaz');}
  }
  // Frostfire chimera: a grounded silver wolf, with a feathered stern, raptor feet and scarlet flight feathers.
  const pinionRoot=s=>[-.48,1.74,.30*s],pinionWrist=s=>[-.62+(s<0?-.15:0),2.54,1.19*s];
  function chimera(){
    const fur=(i,j)=>j%5===0?'white':j%4===1?'shadowIce':i%3===1?'silver':'fur';
    joint('wolfBody');flesh([[-.91,1.47,0,.28,.39],[-.56,1.54,0,.45,.54],[-.10,1.50,0,.44,.50],[.32,1.47,0,.33,.34],[.57,1.47,0,.32,.32],[.79,1.47,0,.39,.40],[1.01,1.48,-.02,.23,.24]],'silver',12);
    for(const s of [-1,1])for(let i=0;i<4;i++){const p=[-.53+i*.29,1.84-i*.038,.27*s];blade(p,pos(p,.26,-.38,.135*s),.13,.04,i%2?'pearl':'ice','shadowIce',[1,0,0]);}
    joint('wolfTail');tube([[.80,1.49,-.06,.20],[1.22,1.57,-.11,.26],[1.55,1.77,-.15,.23],[1.83,1.97,-.14,.16],[2.04,2.07,-.11,.049]],fur,8);
    for(let i=-2;i<=2;i++){const a=[1.37,1.73,-.14+i*.048],b=[2.40-.12*Math.abs(i),2.40-.12*Math.abs(i),-.10+i*.18];blade(a,b,.129,.053,i%2?'coral':'ruby',i%2?'ember':'silver',[0,1,0]);}
    joint('wolfNeck');tube([[-.53,1.61,0,.40,.45],[-.79,1.93,.02,.37,.42],[-.93,2.19,.04,.26,.29]],fur,9);
    for(const s of [-1,1])for(let i=0;i<5;i++){const a=[-.95+i*.09,2.18-i*.096,.04+s*(.19+i*.020)];mane(a,pos(a,.31,-.42,.16*s),.135,.065,s,i%3?'silver':'white');}
    joint('wolfHead');skull([[-.82,2.18,.04,.20,.20],[-1.03,2.31,.06,.29,.256],[-1.22,2.28,.07,.245,.20],[-1.34,2.25,.076,.188,.144],[-1.49,2.25,.085,.15,.111],[-1.66,2.27,.10,.10,.079]],'silver','pearl');
    oval([-1.65,2.31,.10],[.096,.065,.106],'ink',7,4);tube([[-1.13,2.15,.07,.19,.107],[-1.34,2.075,.08,.13,.064],[-1.58,2.12,.10,.089,.036]],'shadowIce',7);
    for(const s of [-1,1]){const a=[-1.13,2.47,.06+s*.14],b=[-.86,2.44,.04+s*.18],tip=[-.89,2.95,.04+s*.27];mammalEar(a,b,tip,s,'silver','wine');oval([-1.49,2.212,.087+s*.107],[.128,.074,.073],'pearl',9,4);
      eye([-1.265,2.353,.074+s*.209],s,1.1,'aqua');ridge([-1.36,2.375,.077+.17*s],[-1.10,2.444,.056+.22*s],.045,'white');spike([-1.50,2.217,.085+s*.116],[-1.49,2.082,.091+s*.115],.040,'ivory');
      blade([-1.16,2.27,.050+s*.21],[-.83,2.11,.054+s*.42],.124,.046,'pearl','ice',[0,1,0]);}
    for(const s of [-1,1])for(const fore of [true,false]){const h=fore?[-.60,1.46,s*.28]:[.67,1.45,s*.27],k=fore?[-.47,.84,.34*s]:[.40,.88,.33*s],f=[(fore?-.92:.69)+(fore?-.16:.14)*s,.15,(fore?.37:.34)*s];
      joint(fore?'wolfForeleg':'wolfHindleg',s);flank(fore,s,'silver',1.15);tube([[...h,fore?.188:.254,fore?.244:.29],[...mix(h,k,.52),fore?.155:.214],[...k,fore?.105:.138],[(fore?-.74:.84)-.10*s,.53,.34*s,fore?.092:.102],[...f,fore?.100:.093]],(i,j)=>fore&&i>1?(j%3?'gold':'bronze'):fur(i,j),8);
      oval(f,[.173,.094,.139],fore?'gold':'silver',7,4);claw(f,s,fore?.89:.58,fore?'topaz':'white',fore?'ink':'steel');}
    for(const s of [-1,1]){joint('chimeraWing',s);const root=pinionRoot(s),w=pinionWrist(s),P=(x,y,z)=>[x-(s<0?.14*z:0),y,z*s];
      const tips=[P(-.28,3.35,2.53),P(.14,3.45,2.81),P(.62,3.28,2.85),P(1.02,3.05,2.67),P(1.31,2.82,2.36),P(1.42,2.57,1.96),P(1.32,2.32,1.51),P(1.08,2.11,1.07),P(.70,1.93,.64)];
      for(let i=0;i<tips.length;i++){const a=mix(w,root,lim((i-2)/7,0,1)),tip=tips[i],v=minus(tips[Math.min(i+1,8)],tips[Math.max(i-1,0)]),cold=s<0;
        feather(a,tip,i<3?.208:.232,.049,cold?'ice':'ruby',v,[-.13,.12,.095*s],cold?'frost':'coral');feather(pos(a,0,.04,0),pos(mix(a,tip,.70),-.04,.035,0),.154,.043,cold?'shadowIce':'coral',v,[-.055,.085,.07*s],cold?'ice':'orange');}
      tube([[...root,.192],[...P(-.31,2.09,.76),.145],[...w,.128],[...tips[0],.013]],(i,j)=>j%3?'coral':'ember',7);
      for(let i=0;i<4;i++){const a=mix(root,w,i*.23),tip=pos(a,.51,.06,.24*s);blade(a,tip,.148,.075,i%2?'white':'ice','ruby',[0,1,0]);}}
  }
  // A bevelled star in a true local plane, legible both on the priest's hand and on the altar.
  function sealStar(c,u,v,r,mat='gilt',edge='topaz',n=7){
    const P=mount(c,v,u,r),rim=Array.from({length:n*2},(_,i)=>{const a=Math.PI*.5+i*Math.PI/n,k=i%2?.41:1;return P(k*Math.cos(a),k*Math.sin(a));});
    const front=P(0,0,.24),back=P(0,0,-.16);for(let i=0;i<rim.length;i++){const a=rim[i],b=rim[(i+1)%rim.length];face([a,b,front],i%2?mat:edge,c);face([b,a,back],i%2?edge:mat,c);}
  }
  const priestShoulder=s=>[0,2.16,.39*s],priestElbow=s=>s<0?[-.37,2.35,-.70]:[-.14,1.79,.64],priestHand=s=>s<0?[-.94,2.68,-.85]:[-.56,1.87,.87];
  function hierophant(){
    const robe=(i,j)=>j%4===1?'ivory':j%4===2?'moon':j%4===0?'deep':'pearl',u=[.80,0,.60],up=[0,1,0];
    joint('priestSkirt');drape([[.08,.083,.555,.714,.11,.18],[.08,.23,.538,.688,.116,.30],[.072,.54,.46,.589,.129,.46],[.063,.87,.38,.503,.109,.62],[.054,1.13,.312,.409,.099,.78],[.04,1.47,.255,.325,.056,.92]],'ivory',8);
    for(const s of [-1,1]){const a=[-.18,1.51,.16*s],b=[-.52,.16,.28*s],m=pos(mix(a,b,.52),-.068,0,.062*s);face([a,m,b,pos(b,0,.06,.15*s)],'lapis');ridge(a,m,.025,'topaz');ridge(m,b,.023,'gilt');}
    joint('priestTorso');tube([[.04,1.36,0,.34,.27],[.03,1.60,0,.32,.26],[.025,1.91,0,.40,.29],[0,2.15,0,.47,.33],[.01,2.29,0,.24,.19]],robe,10);
    tube([[.03,1.45,0,.35,.28],[.03,1.56,0,.35,.29]],'topaz',10);sealStar([-.286,1.96,0],[0,0,1],up,.205,'gilt','copper');
    for(const s of [-1,1]){joint('priestCope',s);const neck=[.04,2.29,s*.135],outer=[.10,2.21,s*.51],corner=[.41,.36,s*.66],trail=[.73,.18,s*.25],mid=[.37,1.39,s*.53],seam=[.38,1.54,0];
      face([neck,outer,mid],'indigo');face([outer,corner,mid],'lapis');face([corner,trail,mid],'indigo');face([trail,seam,mid],'lapis');face([seam,neck,mid],'indigo');face([trail,seam,[.69,.21,0]],'lapis');ridge(outer,corner,.031,'topaz');ridge(corner,trail,.028,'gilt');
      joint('priestTorso');blade([-.11,2.22,s*.20],[.12,2.35,.64*s],.17,.078,'gold','ivory',[1,0,0]);}
    joint('priestHead');oval([-.015,2.51,0],[.230,.279,.213],'moon',12,6);visage(-.189,2.508,0,1.10,'ivory','core');
    for(const s of [-1,1]){flesh([[-.06,2.68,s*.16,.063],[-.115,2.57,s*.181,.060],[-.093,2.43,s*.187,.052],[.012,2.30,s*.187,.035],[.077,2.25,s*.176,.008]],'gilt',8);}
    tube([[.02,2.67,0,.244],[.01,2.76,0,.274],[.01,2.83,0,.239]],(i,j)=>i?'ivory':j%3?'gold':'gilt',9);
    for(let i=0;i<7;i++){const a=TAU*i/7,x=Math.cos(a),z=Math.sin(a),p=[.02+.202*x,2.77,.202*z],q=[.03+.255*x,3.03+.17*(1-Math.abs(z)),.26*z];blade(p,q,.087,.045,'gold','gilt',[-z,0,x]);}
    crystal([.02,2.77,0],[.025,3.26,0],.124,'moon','core');
    for(const s of [-1,1]){const sh=priestShoulder(s),el=priestElbow(s),h=priestHand(s);joint('priestArm',s);
      tube([[...sh,.192],[...mix(sh,el,.53),.186],[...el,.18]],(i,j)=>j%3?'ivory':'topaz',8);joint('priestHand',s);
      tube([[...el,.165],[...mix(el,h,.68),.211],[...mix(el,h,.83),.211],[...h,.076]],(i,j)=>i===1?'gold':j%3?'moon':'ivory',8);oval(h,[.102,.101,.093],'gold',7,4);
      if(s<0){const o=pos(h,-.04,.48,-.035);hoop(o,u,up,.472,.045,.038,'gilt','copper',21);sealStar(o,u,up,.429,'moon','topaz');crystal(pos(o,0,-.099,.021),pos(o,0,.119,.021),.095,'aqua','core');}
    }
  }
  function nova(){
    const core=[-.51,-.30,.03],dir=unit([.78,1,.07]),side=unit([1,-.78,0]);
    for(let i=0;i<11;i++){const a=TAU*i/11,r=.31+.11*Math.sin(i*17.1),v=plus(times(side,Math.cos(a)*r),[0,0,Math.sin(a)*r]);const b=plus(core,v),h=plus(b,times(dir,.69+.17*Math.cos(i))),q=plus(plus(core,times(dir,1.46+.65*(.5+.5*Math.cos(i*9.2)))),times(v,1.4));
      tube([[...b,.15],[...h,.10],[...q,.006]],i%3===0?'coral':i%3===1?'ember':'gold',5);}
    oval(core,[.495,.52,.44],(i,j)=>['bronze','gold','orange','ember'][(i+j)%4],8,5,-.41);
    for(const d of [[-.56,-.71,.01],[-.68,.12,.16],[.09,-.63,.22],[.12,.50,.24]])blade(plus(core,[0,0,.24]),plus(core,d),.14,.086,'gilt','sun');
    crystal(pos(core,0,-.19,.44),pos(core,-.12,.23,.44),.14,'gilt','core');
    for(const [x,y,z,k] of [[-.83,.42,.06,.12],[.40,-.30,.17,.11],[.72,.57,.12,.10],[.17,1.12,.08,.079],[-.62,.84,-.08,.064],[-.24,-.98,-.12,.055]])crystal([x,y,z],[x+.14,y+.23,z],k,'bronze','sun');
  }
  function heal(){
    tube([[0,-.94,0,.43],[0,-.87,0,.49],[0,-.77,0,.28],[0,-.67,0,.133],[0,-.25,0,.091],[0,-.17,0,.191]],(i,j)=>j%4===0?'gilt':'gold',10);
    tube([[0,-.20,0,.147],[0,-.10,0,.26],[0,.01,0,.38],[0,.22,0,.50],[0,.38,0,.53]],(i,j)=>j%3===0?'mint':j%3===1?'sea':'teal',10);
    tube([[0,.34,0,.54],[0,.41,0,.55],[0,.42,0,.486]],'gilt',10);
    oval([0,.409,0],[.488,.035,.488],'aqua',10,4);
    for(let j=0;j<5;j++){const a=TAU*j/5;ridge([.17*Math.cos(a),-.15,.17*Math.sin(a)],[.53*Math.cos(a),.37,.53*Math.sin(a)],.024,'gold');}
    for(const s of [-1,1])tube([[.42*s,.29,0,.051],[.66*s,.36,0,.052],[.72*s,.22,0,.048],[.61*s,.04,0,.036],[.34*s,-.085,0,.037]],'gold',7);
    crystal([-.035,.51,0],[.062,1.29,0],.207,'sea','aqua');crystal([-.39,.66,-.075],[-.31,.90,-.075],.066,'teal','mint');crystal([.40,.84,-.06],[.48,1.06,-.06],.057,'teal','mint');
  }
  function mirror(){
    const p=[[0,1.12],[.65,.41],[.54,-.31],[0,-1.08],[-.54,-.31],[-.65,.41]],q=(a,z)=>[a[0],a[1],z];
    for(let i=0;i<6;i++){let a=p[i],b=p[(i+1)%6],ai=[a[0]*.82,a[1]*.82],bi=[b[0]*.82,b[1]*.82];face([q(a,-.15),q(b,-.15),q(b,.005),q(a,.005)],'violet');face([q(a,.005),q(b,.005),q(bi,.075),q(ai,.075)],i%2?'rose':'lilac');face([q(ai,.075),q(bi,.075),[-.12,.14,.36]],['violet','pink','amethyst','rose','violet','amethyst'][i]);ridge(q(ai,.085),q(bi,.085),.021,'gilt');}
    blade([-.12,.14,.37],[.07,.64,.20],.076,.034,'rose','lilac');
    for(const s of [-1,1]){crystal([.67*s,-.42,-.16],[.91*s,.23,-.12],.108,'violet','rose');crystal([.72*s,.44,-.175],[.74*s,.71,-.14],.067,'pink','lilac');}
  }
  function boost(){
    const pp=[[-.01,1.25],[-.71,.00],[-.24,.035],[-.54,-1.11],[.65,.25],[.14,.18],[.56,1.25]],mid=[-.01,.10,.22];for(let i=0;i<pp.length;i++){const a=pp[i],b=pp[(i+1)%pp.length];face([[...a,0],[...b,0],mid],i%2?'gold':'gilt');face([[...a,0],[...b,0],[...b,-.13],[...a,-.13]],'bronze');}
    for(const s of [-1,1])for(let i=0;i<3;i++){const a=[.20*s,-.35+i*.18,-.15],b=[s*(.70+.13*i),-.06+i*.34,-.20];blade(a,b,.101,.044,i%2?'coral':'orange','ember',[0,1,0]);}
  }
  // A local frame lets a relic share its physical design between a card and different sockets.
  // x = across the relic, y = along its spine, z = thickness / outside of its face.
  function mount(origin,along,across,size){
    const y=unit(along),x=unit(minus(across,times(y,dot(y,across)))),z=cross(x,y);
    return (a,b,c=0)=>plus(origin,times(plus(plus(times(x,a),times(y,b)),times(z,c)),size));
  }
  function fireEdge(P,size){
    // Offset, bevelled flame sections: both faces have a pale hot edge, including the back view.
    const rings=[[0,.00,.080,.041],[-.014,.12,.172,.068],[.044,.30,.224,.080],[-.054,.56,.153,.060],[.008,.76,.117,.046],[.036,.96,.072,.027],[-.073,1.22,.002,.002]].map(([x,y,w,t])=>[P(x-w,y),P(x-w*.48,y,t*.73),P(x,y,t),P(x+w,y),P(x,y,-t),P(x-w*.48,y,-t*.73)]);
    for(let i=0;i<rings.length-1;i++)for(let j=0;j<6;j++){
      const a=rings[i],b=rings[i+1],k=(j+1)%6,o=mean([...a,...b]),m=['flare','solarGold','magma','magma','solarGold','flare'][j];
      face([a[j],a[k],b[k]],m,o);face([a[j],b[k],b[j]],m,o);
    }
    // A cleft solar blade: blackened fuller between ivory cutting edges and a
    // forked hook that remains visible even on the small forearm sockets.
    const wide=minus(P(1,0),P(0,0));
    for(const s of [-1,1]){blade(P(.09*s,.07),P(.31*s,.54+s*.08),.078*size,.039*size,'copper','solarGold',wide);ridge(P(-.035,.26,s*.081),P(-.025,.77,s*.046),.021*size,'cinder');}
    cast(P,[[.09,.30],[.36,.56],[.44,.99],[.30,.83],[.16,.63]],.026,['magma','gold','bronze'],'gilt');
  }
  function sunSword(h,axis,across,size){
    const P=mount(h,axis,across,size),at=(x,y,z=0)=>P(x,y+.19,z);
    tube([[...P(0,-.23),.058*size],[...P(0,-.15),.049*size],[...P(0,.17),.050*size]],(i,j)=>j%3?'cinder':'bronze',7);
    crystal(P(0,-.35),P(0,-.16),.072*size,'magma','solarGold');
    for(const s of [-1,1])tube([[...at(0,-.01),.09*size],[...at(.14*s,.025),.061*size],[...at(.28*s,.15),.058*size],[...at(.33*s,.27),.007*size]],(i,j)=>j%3?'solarGold':'gilt',6);
    fireEdge(at,size);oval(at(0,.045),[.086*size,.076*size,.086*size],'flare',6,4);
  }
  function icePlate(center,along,across,size){
    const P=mount(center,along,across,size),border=[[0,-.65],[-.31,-.28],[-.45,.13],[-.38,.35],[-.19,.28],[0,.47],[.19,.28],[.38,.35],[.45,.13],[.31,-.28]];
    const rim=border.map(([x,y])=>P(x,y,.03)),back=border.map(([x,y])=>P(x*.87,y*.92,-.10)),panel=border.map(([x,y])=>P(x*.82,y*.83,.088)),boss=P(0,-.035,.205),inner=P(0,0,0);
    for(let i=0;i<rim.length;i++){const j=(i+1)%rim.length;
      face([rim[i],rim[j],back[j],back[i]],'rimeIron',inner);face([back[i],back[j],P(0,0,-.116)],'glacial',inner);
      face([rim[i],rim[j],panel[j],panel[i]],i%2?'silver':'polar',inner);face([panel[i],panel[j],boss],['glacial','deep','polar','glacial'][i%4],inner);
    }
    // Crystal lances grow out of their sockets, not out of a camera-facing sprite.
    for(const [x,y,dx,dy,r] of [[0,.08,-.026,.68,.118],[-.292,.11,-.19,.43,.083],[.292,.11,.19,.43,.083]])crystal(P(x,y,.113),P(x+dx,y+dy,.15),r*size,'polar','icefire');
    blade(P(0,.10,.208),P(0,-.43,.13),.069*size,.032*size,'icefire','polar',minus(P(1,0),P(0,0)));
    for(const s of [-1,1]){const Q=(x,y,z)=>P(s*x,y,z+.086);cast(Q,[[.29,-.15],[.46,-.04],[.59,.26],[.58,.48],[.47,.34],[.35,.19]],.027,['rimeIron','frost','glacial'],'silver');ridge(P(.30*s,-.21,.096),P(.075*s,-.41,.127),.021*size,'gilt');}
  }
  const kin={oracle:'knight',bastion:'golem',manta:'serpent',raptor:'phoenix',lynx:'wolf',wyrm:'dragon'};
  const beasts=new Set([...Object.keys(kin),...Object.values(kin),'chimera','hierophant']);
  function armMonster(id,equipment){
    if(id==='oracle'){oracleGear(equipment);return;}
    if(id==='knight'){knightGear(equipment);return;}if(!equipment)return;
    const fire=equipment==='sunblade',socket=(p,d,w,n)=>{const P=mount(p,d,w,n);tube([[...P(0,-.13),.145*n],[...P(0,.005),.18*n],[...P(0,.09),.135*n]],(i,j)=>i?'solarGold':j%3?'cinder':'bronze',8);fireEdge(P,n);};
    if(id==='chimera'){
      if(fire){joint('wolfHead');sunSword([-1.47,2.142,.093],[-.29,.12,.95],[0,1,0],.95);}
      else for(const s of [-1,1]){joint('chimeraWing',s);icePlate(pinionWrist(s),[.13,.85,.52*s],[s,.11,.13],.90);}
      return;
    }
    if(id==='hierophant'){joint('priestHand',1);const h=priestHand(1);
      if(fire)sunSword(h,[-.78,.61,.20],[.61,.78,0],1.08);else icePlate(pos(h,-.06,.03,.072),[-.16,1,0],[.87,.14,.47],1.09);return;}
    if(id==='manta'){for(const s of [-1,1]){joint('rayWrist',s);const a=[-.32,1.81,1.19*s];
      if(fire)socket(a,[-.78,.12,.68*s],[0,1,0],.87);else icePlate(a,[.43,.12,s],[-s,.24,.43],.83);}return;}
    if(id==='lynx'&&fire){joint('wolfHead');sunSword([-1.23,2.045,.06],[-.75,.24,.83],[0,1,0],.83);return;}
    id=kin[id]||id;
    if(id==='wolf'&&fire){joint('wolfHead');sunSword([-1.39,2.049,.12],[-.75,.24,.83],[0,1,0],.94);return;}
    if(id==='serpent'&&fire){joint('serpentHead');socket([-.87,2.645,.23],[-1,.49,.04],[0,1,0],.95);return;}
    for(const s of [-1,1]){
      if(id==='dragon'){
        joint(fire?'dragonHead':'dragonGorget',s);
        if(fire)socket([-1.90,2.52,.19+s*.18],[-1,-.20,s*.39],[0,1,0],1.04);
        else icePlate([-1.09,1.98,.052+s*.31],[-.29,1,.04*s],[s,.30*s,.05],.91);
      }else if(id==='golem'){
        joint('stoneFist',s);if(fire)socket([-.58,1.35,1.08*s],[-.84,.37,.36*s],[0,1,0],1.06);
        else icePlate([-.27,1.55,1.37*s],[.27,1,0],[s,-.27*s,.04],1.18);
      }else if(id==='serpent'){
        joint('serpentCollar',s);icePlate([-.46,2.12,.11+.175*s],[-.10,1,.20*s],[s,.10*s,0],.66);
      }else if(id==='phoenix'){
        joint('phoenixWrist',s);const w=wingAnchor(false,s,true);
        if(fire)socket(w,[-.85,.47,.49*s],[0,1,0],1.10);
        else icePlate(w,[-.42,.67,.72*s],[s,0,.57],.92);
      }else if(id==='wolf'){
        joint('wolfBody');icePlate([-.56,1.47,.31*s],[-.16,1,0],[s,.16*s,0],.76);
      }
    }
  }
  const sunblade=()=>sunSword([0,-.72,0],[-.31,1,.06],[1,.31,0],1.48);
  const frostguard=()=>icePlate([0,0,0],[.13,1,0],[1,-.13,0],1.68);
  function solar(){
    // A hexagonal volcanic island with visible seams of lava below three broken ritual piers.
    tube([[0,-.60,0,.52],[0,-.43,0,1.04],[0,-.17,0,1.27],[0,-.05,0,1.21]],(i,j)=>i===1&&j%3===0?'magma':j%3?'obsidian':'cinder',9,.20);
    tube([[0,-.055,0,1.18],[0,-.03,0,1.17]],(i,j)=>j%2?'magma':'solarGold',9,.20);
    for(let i=0;i<9;i++){const a=TAU*i/9+.20,b=a+TAU/9,pt=(t,r,h)=>[Math.cos(t)*r,h,Math.sin(t)*r];
      const corners=[pt(a+.025,1.09,.018),pt(b-.04,1.09,.018),pt(b-.09,.49,.044),pt(a+.09,.54,.056)];face(corners,i%3?'cinder':'obsidian');
      if(i%3===1){const base=pt((a+b)/2,.84,(i===4?.26:.41));tube([[base[0],.02,base[2],.15],[base[0],.12,base[2],.19],[...base,.12]],(k,j)=>k?'cinder':j%2?'bronze':'gold',6);crystal(base,pos(base,-.026,.20,0),.090,'magma','flare');}
    }
    tube([[0,.006,0,.49],[0,.12,0,.46],[0,.19,0,.34],[0,.28,0,.41],[0,.34,0,.40]],(i,j)=>i===1?'bronze':i===3?'solarGold':j%2?'cinder':'obsidian',8);
    for(const [x,z,dx,dz,h,r] of [[0,.01,.04,-.05,.94,.19],[-.18,.04,-.14,-.01,.54,.115],[.15,.08,.16,.06,.47,.105],[.02,-.16,.09,-.12,.65,.115]])crystal([x,.28,z],[x+dx,.28+h,z+dz],r,'magma','solarGold');
    crystal([-.035,.36,.12],[.03,.89,.11],.088,'solarGold','flare');
  }
  function glacier(){
    tube([[0,-.59,0,.47],[0,-.38,0,.93],[0,-.065,0,1.20],[0,.015,0,1.16]],(i,j)=>i===2?'frost':i===1&&j%3?'glacial':j%2?'deep':'rimeIron',8,.18);
    const shards=[[-.59,-.13,-.16,.16,.83,.23],[-.37,-.31,.07,-.14,1.25,.28],[.03,-.46,.26,-.13,.99,.23],[.52,-.24,.21,.02,.59,.18],[.68,.12,.18,.12,.39,.14],[-.62,.48,-.18,.09,.30,.13]];
    for(const [x,z,dx,dz,h,r] of shards)crystal([x,-.015,z],[x+dx,h,z+dz],r,'glacial','icefire');
    // Broad bands of northern light are thin three-dimensional ribbons above the far ridge.
    for(let k=0;k<2;k++){
      const lo=[],hi=[];for(let i=0;i<7;i++){const x=-.86+i*.26,z=-.48-.08*Math.cos(i*.9)+k*.16,y=.80+.18*Math.sin(i*.92+k)+i*.058+k*.10;
        lo.push([x,y,z]);hi.push([x+.04,y+Math.sin(i*Math.PI/6)*(.13-k*.035)+.006,z-.055]);}
      for(let i=0;i<6;i++){face([lo[i],lo[i+1],hi[i+1]],k?'aurora':'aqua');face([lo[i],hi[i+1],hi[i]],k?'mint':'polar');}
    }
    for(const [x,z,r] of [[-.22,.50,.22],[.31,.31,.28],[.75,-.07,.15]])tube([[x,.012,z,r],[x,.050,z,r*.98]],'frost',5,.17);
  }
  function insight(){
    // Armillary instrument: a star map on a tilted dial, suspended in a brass meridian.
    tube([[0,-.99,0,.46],[0,-.87,0,.51],[0,-.76,0,.19],[0,-.54,0,.102]],(i,j)=>j%3?'copper':'gilt',8);
    const o=[0,.13,0],x=[1,0,0],v=unit([0,.83,.56]),normal=cross(x,v);
    hoop(o,x,[0,1,0],.79,.058,.05,'topaz','copper',24);hoop(o,x,v,.652,.054,.045,'gilt','copper');
    tube([[...minus(o,times(normal,.04)),.61],[...plus(o,times(normal,.02)),.61]],'lapis',16);
    const P=(a,b)=>plus(plus(o,times(x,a)),plus(times(v,b),times(normal,.056))),stars=[[-.45,-.04],[-.29,.24],[-.11,.06],[.16,.37],[.38,.17],[.26,-.15],[.04,-.37]];
    for(let i=0;i<stars.length;i++){const p=P(...stars[i]);oval(p,[.040,.041,.042],'core',6,3);if(i)ridge(P(...stars[i-1]),p,.018,'topaz');}
    for(let i=0;i<12;i++){const a=i*TAU/12;ridge(P(.50*Math.cos(a),.50*Math.sin(a)),P(.58*Math.cos(a),.58*Math.sin(a)),.014,'gilt');}crystal([0,.86,0],[0,1.11,0],.075,'topaz','core');
  }
  function recall(){
    // A split star fossil being reassembled above its open reliquary.
    const o=[0,.34,0];for(let i=0;i<5;i++){const a=Math.PI*.5+TAU*i/5,dir=[Math.cos(a),Math.sin(a),.08*Math.sin(2*a)],gap=.105+.041*(i%2),p=plus(o,times(dir,gap)),tip=plus(o,times(dir,.76+.11*(i%2)));
      blade(p,tip,.19,.139,i%2?'shadowIce':'moon',i%2?'gilt':'fur',[-dir[1],dir[0],0]);}
    oval(o,[.119,.12,.124],'aqua',7,4);for(const s of [-1,1]){const start=s>0?-.30:Math.PI-.30;hoop([0,.14,.025],[1,0,-.24],[.11,1,.16],.91,.026,.024,'lagoon','silver',8,start,start+1.15);}
    tube([[0,-1.00,0,.36],[0,-.86,0,.47],[0,-.70,0,.32],[0,-.58,0,.40]],(i,j)=>i===1?'copper':j%2?'kelp':'steel',7);
    for(let j=0;j<5;j++){const a=j*TAU/5,p=[.34*Math.cos(a),-.60,.34*Math.sin(a)],q=[.49*Math.cos(a),-.33,.49*Math.sin(a)];blade(p,q,.108,.038,'steel','gilt',[-Math.sin(a),0,Math.cos(a)]);}
  }
  function eclipse(){
    const c=[.03,.13,0];oval(c,[.56,.56,.47],(i,j)=>j%5?'ink':'obsidian',14,8);
    hoop([-.14,.18,.02],[1,0,-.08],[.03,1,.33],.655,.088,.057,'moon','topaz',25,.45,5.67);
    hoop(c,[.88,.41,0],[-.14,.23,.96],.69,.027,.023,'violet','rose',24);
    for(let i=0;i<3;i++){const a=-Math.PI*.5+TAU*i/3,r=1.05,p=[r*Math.cos(a),r*Math.sin(a)+.12,-.09];
      const b=[Math.cos(a)*.84,Math.sin(a)*.84+.12,-.09];blade(b,p,.119,.066,'violet','lilac',[-Math.sin(a),Math.cos(a),0]);
      const t=a+TAU/3;ridge(b,[.84*Math.cos(t),.84*Math.sin(t)+.12,-.09],.020,'pink');}
  }
  function flare(){
    // A cracked volcanic bulb vents branching orange jets, not a falling comet.
    tube([[0,-.93,0,.29],[0,-.73,0,.52],[0,-.45,0,.54],[0,-.31,0,.39]],(i,j)=>j%3?'cinder':'magma',7,.16);
    for(let i=0;i<7;i++){const a=i*TAU/7,x=Math.cos(a),z=Math.sin(a),p=[x*.16,-.47,z*.16],q=[x*(.41+.06*(i%2)),.03+i%3*.09,z*.39],t=[x*.76,.39+i%2*.31,z*.54];
      tube([[...p,.131],[...q,.097],[...t,.012]],(k,j)=>j%3?'magma':'solarGold',6);spike(q,pos(q,-.02,.47,.07*z),.069,'ember');}
    tube([[0,-.48,0,.19],[-.07,.20,.06,.21],[.12,.52,0,.15],[.02,.77,-.05,.081],[.18,1.18,-.03,.008]],(i,j)=>j%2?'solarGold':'flare',7);
    for(const [x,y,z] of [[-.58,.93,.13],[.57,.82,.12],[.33,1.04,-.29],[-.78,.62,-.16]])crystal([x,y,z],[x-.048,y+.139,z],.052,'magma','flare');
  }
  function rimewire(){
    // Two toothed stakes pull a hanging chain of alternating, interlocking ice links taut.
    for(const s of [-1,1]){const p=[s*.79,-.11,s*.13];tube([[...pos(p,0,-.81,0),.019],[...pos(p,0,-.38,0),.13],[...pos(p,0,.47,0),.091]],(i,j)=>j%3?'rimeIron':'silver',6);
      crystal(pos(p,0,.38,0),pos(p,.05*s,1,0),.183,'glacial','icefire');spike(pos(p,0,.20,0),pos(p,-.22*s,.47,0),.081,'polar');}
    for(let i=0;i<8;i++){const t=i/7,c=[-.72+1.44*t,.31-.46*Math.sin(t*Math.PI),-.13+.26*t],v=i%2?[0,.42,.91]:[0,.98,-.20];
      hoop(c,[1,(t-.5)*1.5,.18],v,.135,.030,.027,'polar',i%2?'icefire':'glacial',10);}
    crystal([-.02,-.23,.03],[.025,-.72,.06],.116,'glacial','icefire');
  }
  function bulwark(){
    // An inward-curling wave wall. Both wet faces and the foam crest follow the same arc.
    const rows=[];for(let j=0;j<5;j++){const row=[];for(let i=0;i<11;i++){const a=.41+i*.225,h=.78+.12*Math.cos(i*.79),r=[1.04,.99,.93,.84,.62][j],y=[-.76,-.52,-.04,.54,.50][j]*h+.07*Math.sin(i*1.5);
      row.push([Math.cos(a)*r,y,(Math.sin(a)*r-.70)*1.45]);}rows.push(row);}
    for(let j=0;j<4;j++)for(let i=0;i<10;i++){const a=rows[j][i],b=rows[j][i+1],c=rows[j+1][i+1],d=rows[j+1][i];face([a,b,c],j===3?'moon':i%3?'lagoon':'kelp');face([a,c,d],j===3?'icefire':j===2?'sea':'glacial');
      if(j===3)ridge(d,c,.060,'icefire');if(j===2&&i%2===0)ridge(a,d,.025,'aqua');}
    for(const s of [-1,1]){const idx=s>0?0:10;for(let j=0;j<4;j++){const a=rows[j][idx],b=rows[j+1][idx];face([a,b,pos(b,-s*.06,0,-.21),pos(a,-s*.06,0,-.21)],'glacial');}
      const p=rows[3][idx];tube([[...p,.082],[...pos(p,.07*s,.19,-.07),.066],[...pos(p,.12*s,.24,-.29),.032],[...pos(p,.11*s,.14,-.39),.011]],'icefire',6);}
    for(let i=0;i<4;i++){const x=-.64+i*.41;oval([x,.65+.12*Math.sin(i),-.10*i],[.047,.073,.043],'aqua',6,4);}
  }
  function cinders(){
    // Blackened radial impact bed with concentric broken shock rings and airborne coals.
    tube([[0,-.62,0,.56],[0,-.41,0,1.01],[0,-.29,0,.96]],(i,j)=>j%3?'cinder':'copper',9);
    for(let i=0;i<8;i++){const a=i*TAU/8,dir=[Math.cos(a),.39,Math.sin(a)],p=times(dir,.19);p[1]=-.32;
      const knee=plus(p,times(dir,.24)),t=plus(knee,times(dir,.30+.12*(i%3)));t[1]+=.16*(i%2);tube([[...p,.094],[...knee,.135],[...t,.016]],(k,j)=>j%3?'obsidian':'magma',5);}
    for(let k=0;k<2;k++)for(let j=0;j<3;j++)hoop([0,-.08+k*.25,0],[1,.08,0],[0,.32,1],.63+k*.22,.034,.029,k?'magma':'solarGold','copper',8,j*TAU/3+.16*k,j*TAU/3+1.63+.16*k);
    for(const [x,y,z,r] of [[0,.12,0,.176],[-.28,.54,.08,.103],[.39,.44,-.075,.106],[.09,.84,-.13,.066],[-.65,.25,-.21,.052]])oval([x,y,z],[r,r*1.35,r],(i,j)=>j%3?'magma':'cinder',6,4,.31);
  }
  function fusion(){
    // Matching comet halves fold around their shared core; one trail is toothed ice, the other a feather of fire.
    for(const s of [-1,1]){const flame=s>0,c=s>0?'ruby':'glacial',rim=flame?'solarGold':'icefire',glint=flame?'coral':'polar';
      const P=t=>{const a=-.25+t*3.91,r=1.04-.69*t;return [s*r*Math.cos(a),s*r*Math.sin(a),s*(.11+.22*Math.sin(1.60*a))];};
      const path=Array.from({length:13},(_,i)=>P(i/12));tube(path.map((p,i)=>[...p,.034+.132*Math.sin(Math.PI*(i+.3)/13)]),(i,j)=>j%5===0?rim:j%3?c:glint,6);
      for(let i=0;i<5;i++){const t=.08+i*.122,a=P(t),d=unit(minus(a,P(t+.06))),q=pos(plus(a,times(d,.33-.03*i)),a[0]*.26,a[1]*.26,.05*s);
        if(flame)blade(a,q,.101,.042,'coral','ember',[-a[1],a[0],.3]);else crystal(a,q,.093,'glacial','icefire');}
      const end=P(1);crystal(end,times(end,.40),.115,c,rim);}
    const o=[0,0,0];sealStar(o,[1,0,0],[0,1,.24],.33,'gilt','moon',4);oval(o,[.124,.124,.13],'core',7,4);
  }
  function rite(){
    // Three octagonal treads support a ceremonial table. Seven separate oil lamps trace the open horseshoe behind it.
    const X=[1,0,0],Z=[0,0,1];tube([[0,0,0,1.40],[0,.105,0,1.40],[0,.106,0,1.25],[0,.201,0,1.25],[0,.202,0,1.10],[0,.28,0,1.10]],(i,j)=>i===1||i===3?'moon':j%2?'lapis':'storm',8,.20);
    hoop([0,.288,0],X,Z,.87,.022,.014,'gilt','copper',24);
    for(const s of [-1,1]){block([s*.419,.455,.16],.168,.172,.224,'indigo','copper',.76);block([s*.419,.617,.16],.184,.040,.232,'gold','moon');}
    block([0,.695,.16],.75,.065,.38,'topaz','ivory',1.04);block([0,.772,.16],.77,.025,.392,'ivory','moon');
    // A long, deep-blue frontal makes the tabletop and front of the altar legible from a low camera.
    for(const s of [-1,1]){const a=[s*.24,.805,-.22],b=[s*.24,.805,.56],c=[s*.24,.474,.587],tip=[0,.365,.59];face([[0,.805,-.22],a,b,[0,.805,.56]],'indigo');face([[0,.805,.56],b,c,tip],'lapis');ridge(b,c,.020,'topaz');ridge(c,tip,.020,'gilt');}
    const o=[0,.831,.14];hoop(o,X,Z,.252,.021,.012,'gilt','copper',21);sealStar(pos(o,0,.011,0),X,Z,.225,'moon','gold');
    for(let i=0;i<7;i++){const a=.37+i*(Math.PI*1.23/6),x=1.01*Math.cos(a),z=-1.01*Math.sin(a),h=.67+.43*Math.sin(i*Math.PI/6);
      tube([[x,.278,z,.139],[x,.343,z,.149],[x,.390,z,.086],[x,h-.075,z,.067],[x,h,z,.153],[x,h+.066,z,.159]],(k,j)=>k===1||k===4?'gilt':k===2?'indigo':j%3?'topaz':'copper',7);
      crystal([x,h+.057,z],[x+.018*Math.cos(a),h+.30,z-.022*Math.sin(a)],.078,'topaz','core');}
    const star=[0,1.35,.115];sealStar(star,X,[0,1,-.11],.273,'gilt','moon');crystal(pos(star,0,-.077,.028),pos(star,0,.078,.028),.058,'aqua','core');
  }
  function reborn(){
    // A jade seed-staff. The raised vanes sweep backwards from the yoke, clear of the life halo.
    const X=[1,0,0],c=[0,1.85,-.10];
    tube([[0,.02,0,.012],[0,.25,0,.106],[0,.37,0,.069],[0,1.15,0,.088],[0,1.24,0,.138],[0,1.37,0,.205],[0,1.44,0,.172]],(i,j)=>i===2?(j%3?'pine':'jade'):i===4?'bronze':j%3?'gold':'gilt',8,.20);
    // A pair of living shoots twist around the grip and curl out towards the two wings.
    for(const s of [-1,1]){
      const vine=Array.from({length:10},(_,i)=>{const a=i*.55;return [s*.079*Math.cos(a),.25+i*.108,s*.079*Math.sin(a),.025];});
      tube(vine,'sea',5);
      const root=[s*.10,1.30,.015],joint=[s*.61,1.70,-.12],tip=[s*1.31,2.06,-.42];
      tube([[...root,.102],[s*.36,1.42,-.01,.131],[...joint,.091],[s*.97,1.85,-.28,.067],[...tip,.012]],(i,j)=>j%3?'gold':'gilt',7);
      for(let i=0;i<5;i++){
        const t=i/4,a=mix(root,joint,t),b=[s*(.52+.21*i),1.05+.185*i,-.04-.11*i];
        blade(a,b,.118-.01*i,.066,i%2?'gold':'sun',i%2?'bronze':'gold',[0,1,0]);
      }
      blade(root,pos(joint,.10*s,.035,.09),.126,.060,'gilt','gold',[0,1,0]);
    }
    hoop(c,X,[0,1,.24],.58,.052,.044,'sea','gilt',28);
    for(let i=0;i<3;i++){const a=(i*2/3+.50)*Math.PI,b=a+.77;
      hoop(c,X,[0,1,.24],.676,.016,.016,'gilt','gold',6,a,b);}
    crystal([0,1.37,.045],[0,2.27,.072],.245,'jade','aurora');
    for(let i=0;i<3;i++){const a=i*TAU/3+.42,x=Math.cos(a),z=Math.sin(a);
      tube([[x*.09,1.30,z*.09,.061],[x*.203,1.52,.037+z*.203,.066],[x*.248,1.73,.05+z*.238,.032],[x*.228,1.85,.055+z*.214,.009]],(k,j)=>j%3?'gold':'gilt',5);}
  }
  function soulcall(){
    // A real open doorway: separate wedge stones bridge two piers, with a chain-hung spirit lamp in the opening.
    const X=[1,0,0],Y=[0,1,0],cz=-.12,cy=1.12;
    block([0,.070,cz],1.00,.070,.44,'black','slate',.96);block([0,.183,cz],.93,.042,.345,'obsidian','slate');
    for(const s of [-1,1]){
      const x=.756*s;
      block([x,.29,cz],.202,.073,.253,'obsidian','steel',.86);
      block([x,.692,cz],.150,.335,.180,'slate','obsidian',.90);
      blade([x,.387,cz+.177],[x,1.01,cz+.166],.050,.023,'violet','lilac');
      block([x,1.068,cz],.183,.058,.224,'obsidian','steel');
    }
    for(let i=0;i<9;i++){
      const key=i===4,a=i*Math.PI/9+.008,b=(i+1)*Math.PI/9-.008,ri=key?.565:.606,ro=key?.999:.915,d=key?.245:.190;
      const at=(r,t,z)=>[r*Math.cos(t),cy+r*Math.sin(t),cz+z];
      const front=[at(ri,a,d),at(ro,a,d),at(ro,b,d),at(ri,b,d)],back=[at(ri,a,-d),at(ro,a,-d),at(ro,b,-d),at(ri,b,-d)],inside=mean([...front,...back]);
      for(const [corners,stone] of [[front,key?'violet':i%2?'slate':'obsidian'],[back,'slate']])face(corners,stone,inside);
      for(let j=0;j<4;j++){const k=(j+1)%4;face([front[j],front[k],back[k],back[j]],j===3?'amethyst':j===1?'slate':'black',inside);}
      if(key)crystal(at(ri+.045,(a+b)/2,d+.013),at(ro-.075,(a+b)/2,d+.013),.061,'amethyst','lilac');
    }
    // Alternating link planes follow the sag of each chain and meet the lamp's bail out in front of the gate.
    for(const s of [-1,1]){
      const p=t=>[s*(.68-.626*t),1.52-.124*t-.116*Math.sin(t*Math.PI),cz+.19+.24*t];
      for(let i=0;i<6;i++){const t=i/5,tangent=minus(p(t+.01),p(t-.01));
        hoop(p(t),tangent,i%2?[0,.32,1]:Y,.080,.018,.018,i%2?'steel':'silver','slate',9);}
    }
    const z=cz+.43;
    hoop([0,1.327,z],X,Y,.086,.019,.020,'silver','slate',11);
    tube([[0,1.251,z,.090],[0,1.175,z,.215],[0,1.119,z,.294],[0,1.072,z,.291]],(i,j)=>i===2?'silver':j%2?'slate':'obsidian',6);
    tube([[0,.468,z,.051],[0,.559,z,.228],[0,.603,z,.253]],(i,j)=>i?'silver':j%2?'slate':'obsidian',6);
    for(let i=0;i<6;i++){const a=TAU*i/6,x=Math.sin(a),v=Math.cos(a);
      tube([[x*.235,.580,z+v*.235,.028],[x*.277,.79,z+v*.277,.026],[x*.284,1.09,z+v*.284,.031]],i%2?'steel':'obsidian',5);}
    tube([[0,.588,z,.052],[-.042,.716,z,.138],[.013,.836,z,.129],[-.022,.925,z-.012,.063],[.077,1.048,z,.007]],(i,j)=>j%3?'lilac':i<2?'violet':'moon',6);
    crystal([-.044,.618,z+.087],[.036,.871,z+.107],.072,'rose','core');
  }
  // A cast plate is a little relief sculpture with a real reverse and a bevel; unlike
  // decoration on the canvas it throws a different silhouette at each table angle.
  function cast(P,outline,depth,front,bevel,back='obsidian'){
    const cx=outline.reduce((v,p)=>v+p[0],0)/outline.length,cy=outline.reduce((v,p)=>v+p[1],0)/outline.length;
    const rear=outline.map(([x,y])=>P(x,y,-depth)),rim=outline.map(([x,y])=>P(x,y,0)),top=outline.map(([x,y])=>P(x*.92+cx*.08,y*.92+cy*.08,depth));
    const peak=P(cx,cy,depth*1.65),inside=P(cx,cy,0);
    for(let i=0;i<rim.length;i++){const j=(i+1)%rim.length;face([rim[i],rim[j],rear[j],rear[i]],back,inside);face([rim[i],rim[j],top[j],top[i]],bevel,inside);face([top[i],top[j],peak],typeof front==='string'?front:front[i%front.length],inside);face([rear[j],rear[i],P(cx,cy,-depth)],back,inside);}
  }
  const X=[1,0,0],Y=[0,1,0],Z=[0,0,1];
  function regalia(id){
    const sides=[-1,1];joint();
    switch(id){
      case 'dragon': // Cast horn sockets sit against the skull; the billowing web remains uncovered.
        joint('dragonHead');for(const s of sides){const root=[-1.544,2.909,.165+s*.214];tube([[...pos(root,-.028,-.025,-.004*s),.116,.127],[...pos(root,.021,.057,.020*s),.129,.119],[...pos(root,.043,.091,.030*s),.106,.105]],'gold',11);flesh([[-1.80,2.928,.180+s*.074,.016],[-1.69,2.971,.169+s*.132,.024],[-1.58,2.980,.161+s*.186,.023],[-1.51,2.955,.155+s*.226,.014]],'gilt',6);}
        break;
      case 'knight': { // Visored horsehair helmet, solar standard streaming from the cuirass.
        cast(mount([.035,3.17,0],Y,X,1),[[-.20,-.05],[-.16,.28],[.11,.51],[.65,.53],[1.05,.23],[.79,.24],[.88,-.02],[.36,.09]],.065,['ruby','coral','wine'],'bronze');
        for(const s of sides){const P=mount([.0,2.47,.47*s],Y,[s,0,0],1);cast(P,[[-.22,-.12],[-.29,.15],[.01,.28],[.30,.21],[.44,-.09],[.20,-.24]],.085,['gilt','bronze','gold'],'gilt');}
        break;}
      case 'golem': { // A slab-built colossus carrying a split menhir, not a crystal toy.
        const P=mount([.26,2.42,-.13],Y,[.25,0,1],1);cast(P,[[-.71,-.29],[-.64,1.02],[-.35,1.37],[-.09,1.18],[-.21,.53],[-.34,-.32]],.19,['obsidian','slate','black'],'night');
        cast(P,[[-.07,-.37],[.03,.54],[.11,.94],[.55,.66],[.67,-.20],[.40,-.42]],.18,['black','obsidian','slate'],'steel');
        for(const s of sides){joint('stoneFist',s);block([-.39,1.24,s*1.09],.35,.31,.32,'obsidian','slate',.83);blade([-.74,1.48,s*1.08],[-.76,.99,s*1.16],.095,.019,'copper','gilt',Z);}
        break;}
      case 'serpent': // A cobra's hood is expanded neck tissue over elongated ribs, not a planar fan.
        joint('serpentHead');for(const s of sides){const skin=[],back=[];for(const [y,z,x] of [[2.12,.19,-.38],[2.24,.37,-.40],[2.41,.62,-.43],[2.60,.82,-.44],[2.79,.85,-.41],[2.97,.70,-.39],[3.085,.47,-.40],[3.11,.25,-.442]]){const a=[],b=[];for(let j=0;j<=8;j++){const t=j/8,h=Math.sin(t*Math.PI),p=[x+.29*t*t-.108*h,y-.104*t*t+.036*h,.16+s*(.09+(z-.09)*t)];a.push(p);b.push(j===8?p:pos(p,.085*h+.024*(1-t),0,0));}skin.push(a);back.push(b);}patch(skin,'jade');patch(back,'pine');const rim=skin.map(row=>row.at(-1));tube(rim.map(p=>[...p,.012]),'bronze',5);}
        break;
      case 'phoenix': // A continuous fan of enamel cloisonné and long silk swallowtails.
        for(const s of sides){const P=(u,v,d=0)=>[.28+u,1.68+v,.09+s*(u*.16+d)];cast(P,[[0,.09],[.61,-.13],[1.52,-.67],[2.65,-.79],[3.13,-.45],[2.85,-.92],[2.10,-1.12],[1.31,-.86],[.56,-.37]],.033,['ruby','coral','wine','ember'],'orange');
          joint();}
        break;
      case 'wolf': // Undercoat bunches over the withers, guard hairs follow the ruff's sweep.
        joint('wolfNeck');for(const s of sides){for(let i=0;i<3;i++){const a=[-.82+i*.141,2.038-i*.06,.028+s*(.169+i*.031)];mane(a,pos(a,.35,.13-i*.098,.107*s),.091,.065,s,i?'fur':'silver');}}
        break;
      case 'oracle': { // Raised midnight half-moon collar framing the hood, with falling chart ribbons.
        const c=[.16,2.71,0];hoop(c,[.28,0,1],Y,.62,.115,.071,'vellum','copper',19,-.26,Math.PI+.26);
        for(const s of sides){const P=(u,v,d=0)=>[.23+.48*u+d,1.78+v,s*(.23+.41*u)];cast(P,[[0,.46],[.51,.35],[1.03,-.69],[1.43,-1.21],[.91,-1.10],[.68,-1.43],[.30,-.62]],.032,['indigo','lagoon','deep'],'bronze');}break;}
      case 'bastion': // Two unequal, roofed watchtowers, with slit windows and a raised bridge.
        for(const s of sides){joint('stoneShoulder',s);const x=.085,z=.76*s,y=s>0?3.01:3.10;block([x,y,z],.22,.29,.21,'rimeIron','steel');
          tube([[x,y+.21,z,.37],[x,y+.31,z,.40],[x+.07,y+(s>0?.65:.80),z,.014]],(k,j)=>k===0?'bronze':j%2?'kelp':'lagoon',4,.80);
          block([x-.226,y+.04,z],.012,.117,.051,'black','bronze');}
        break;
      case 'manta': // Two small dorsal fins balance the long whip behind the continuous pectoral disc.
        joint('rayHull');for(const s of sides){feather([.51,1.66,.15*s],[.93,1.93,.23*s],.112,.025,'kelp',[1,0,0],[-.04,.04,.016*s],'lagoon');}
        joint('rayTail');blade([2.19,1.54,-.15],[2.86,2.42,-.20],.16,.026,'moon','lagoon',X);break;
      case 'raptor': // A pair of falcate alula feathers folded ahead of the wrist.
        for(const s of sides){joint('phoenixWing',s);const w=wingAnchor(false,s,true);feather(w,pos(w,-.19,.35,.76*s),.069,.027,'pine',X,[-.11,.07,0],'jade');}
        break;
      case 'lynx':
        joint('wolfHead');for(const s of sides){for(let i=0;i<3;i++){const p=[-.96+i*.064,2.132-i*.028,.053+s*(.205+i*.008)];mane(p,pos(p,.14+i*.032,-.32-i*.029,(.13+i*.033)*s),.090,.045,s,i<2?'sand':'dusk');}}
        break;
      case 'wyrm': // The ridge is a jagged lightning conductor, not a second pair of sail wings.
        for(let i=0;i<5;i++){const x=-.39+i*.38,y=1.84-i*.061,P=mount([x,y,0],Y,X,1-i*.078);cast(P,[[-.12,-.12],[-.08,.23],[-.24,.42],[.33,.78],[.12,.41],[.27,.33],[.13,-.09]],.057,['topaz','bronze','volt'],'gold');}
        joint('dragonHead');for(const s of sides){const o=[-1.60,2.86,.16+s*.17];tube([[...o,.12],[...pos(o,.12,.31,.20*s),.104],[...pos(o,.48,.46,.38*s),.082],[...pos(o,.49,.68,.44*s),.052],[...pos(o,.87,.79,.53*s),.005]],'gold',5);}break;
      case 'chimera': // Mismatched hot/cold wings and two arching ibex horns.
        joint('wolfHead');for(const s of sides){const o=[-1.04,2.43,.06+s*.19];tube([[...o,.15],[...pos(o,.08,.32,.08*s),.14],[...pos(o,.36,.59,.17*s),.115],[...pos(o,.62,.51,.25*s),.087],[...pos(o,.68,.29,.29*s),.049],[...pos(o,.54,.20,.32*s),.005]],(i,j)=>j%4===0?'gold':i<2?'umber':'ivory',7);}
        break;
      case 'hierophant': { // Tall pierced mitre; scalloped tabs form a processional mantle.
        joint('priestHead');const c=[.09,2.87,0],u=[.33,0,1];hoop(c,u,Y,.44,.061,.053,'gold','bronze',18,-.32,Math.PI+.32);
        for(const s of sides){const P=(a,b,d=0)=>[.08+.19*a+d,2.79+b,s*a];cast(P,[[.04,-.04],[.23,-.05],[.42,.19],[.30,.44],[.02,.79],[.15,.32]],.044,['ivory','gold','moon'],'gilt');
          joint('priestCope',s);const Q=(a,b,d=0)=>[.20+.26*a+d,1.94+b,s*(.38+a*.47)];cast(Q,[[0,.30],[.62,.19],[.79,-.19],[.60,-1.24],[.33,-.99],[.14,-1.37],[-.02,-.65]],.042,['lapis','ivory','deep'],'topaz');joint('priestHead');}break;}
    }
    joint();
  }
  function fittings(id){
    switch(id){
      case 'nova': {const o=[-.52,-.29,.01];hoop(o,[.84,-.54,0],[0,0,1],.49,.043,.044,'obsidian','copper',10);break;}
      case 'heal': for(let i=0;i<6;i++){const a=TAU*i/6,pt=(x,y,d=0)=>[Math.cos(a)*(.39+d)+Math.sin(a)*x,y,Math.sin(a)*(.39+d)-Math.cos(a)*x];cast(pt,[[-.18,.23],[-.12,.41],[0,.60],[.12,.41],[.18,.23],[0,-.02]],.044,['lagoon','sea','jade'],'gilt');}break;
      case 'mirror': // A freestanding pivoting frame, with a visibly open crescent yoke.
        hoop([0,.05,-.19],X,Y,.86,.065,.055,'gold','bronze',14,Math.PI*.86,TAU+.15);block([0,-1.13,-.20],.42,.087,.22,'obsidian','bronze',.76);break;
      case 'boost': hoop([0,.03,-.17],X,Y,.62,.052,.043,'copper','gilt',12);break;
      case 'solar': {const q=[.16,.31,-.07];cast(mount(q,Y,X,1),[[-.70,-.05],[-.51,.05],[.41,.94],[.29,-.06]],.075,['bronze','gilt','obsidian'],'copper');break;}
      case 'glacier': for(let i=0;i<3;i++){const z=.43-i*.22;cast((x,y,d)=>[x,y,z+d],[[-.65,0],[-.40,.13],[-.33,.25],[.06,.21],[.22,.35],[.41,.05],[.54,0]],.031,['ice','glacial','frost'],'white');}break;
      case 'insight': {const c=[0,.13,0];hoop(c,[.47,.26,.84],[-.2,.96,-.14],.745,.035,.032,'copper','gilt',22);blade([-.63,-.31,.43],[.61,.57,.30],.048,.024,'gilt','bronze',Y);break;}
      case 'recall': for(const s of [-1,1])cast((x,y,d)=>[s*x,y,d],[[.35,-.74],[.44,-.79],[.83,-.55],[.90,-.24],[.70,-.38],[.53,-.47]],.052,['kelp','obsidian','steel'],'bronze');break;
      case 'eclipse': for(const s of [-1,1]){const x=.73*s;ridge([x,-.41,-.02],[x,-.72,-.02],.020,'bronze');sealStar([x,-.78,-.02],X,Y,.099,'gold','gilt',4);}break;
      case 'flare': for(const s of [-1,1])cast((x,y,d)=>[s*x,y,.08+d],[[.28,-.53],[.61,-.41],[.84,-.13],[.71,.06],[.58,-.09],[.47,-.03]],.091,['obsidian','cinder','copper'],'magma');break;
      case 'rimewire': for(const s of [-1,1]){const x=s*.77;hoop([x,.26,.13*s],X,Y,.19,.041,.044,'copper','steel',8);spike([x,-.39,.13*s],[x+s*.28,-.17,.15*s],.074,'steel');}break;
      case 'bulwark': {const o=[0,-.60,-.11];hoop(o,X,[0,.14,1],.86,.054,.039,'jade','ivory',16,.15,3.03);break;}
      case 'cinders': for(let i=0;i<4;i++){const a=i*Math.PI/2+.25,p=(r,y)=>[r*Math.cos(a),y,r*Math.sin(a)];crystal(p(.65,-.32),p(1.12,.02+i%2*.13),.13,'cinder','copper');}break;
      case 'fusion': for(const s of [-1,1]){const a=s>0?.05:Math.PI+.05;hoop([0,0,-.12],X,[0,.96,-.26],1.06,.036,.034,s>0?'copper':'silver',s>0?'gold':'lagoon',9,a,a+1.49);}break;
      case 'rite': for(const s of [-1,1]){const q=[s*.64,.38,-.58];block(q,.113,.22,.10,'obsidian','bronze');blade(pos(q,0,.14,0),pos(q,.035*s,.77,0),.112,.035,'ivory','gilt',X);}break;
      case 'reborn': for(const s of [-1,1])cast((u,v,d)=>[s*u,v,d-.16],[[.02,1.54],[.17,1.88],[.13,2.18],[.35,2.48],[.36,2.12],[.28,1.76]],.036,['pine','jade','sea'],'gilt');break;
      case 'soulcall': for(const s of [-1,1]){const x=.78*s;cast((u,v,d)=>[x+s*u,v,.09+d],[[-.13,.21],[-.14,.71],[.00,.96],[.10,.71],[.09,.27]],.036,['night','steel','obsidian'],'copper');}break;
    }
  }
  const makers={dragon,knight,golem,serpent,phoenix,wolf,oracle,bastion,manta,raptor,lynx,wyrm,chimera,hierophant,nova,heal,mirror,boost,solar,glacier,sunblade,frostguard,insight,recall,eclipse,flare,rimewire,bulwark,cinders,fusion,rite,reborn,soulcall};
  const configs={dragon:[-.64,.165],knight:[-.62,.105],golem:[-.76,.11],serpent:[-.50,.19],phoenix:[-.63,.21],wolf:[-.53,.115],nova:[-.23,.12,palette.gilt],heal:[-.32,.16,palette.mint],mirror:[-.27,.105,palette.rose],boost:[-.21,.055,palette.sun],solar:[-.42,.34],glacier:[-.41,.28],sunblade:[-.28,.09],frostguard:[-.48,.12],
    oracle:[-.54,.16],bastion:[-.72,.21],manta:[-.88,.39],raptor:[-.71,.24],lynx:[-.66,.16],wyrm:[-.70,.22],insight:[-.34,.18],recall:[-.30,.14],eclipse:[-.31,.17],flare:[-.55,.18],rimewire:[-.37,.14],bulwark:[-.46,.29],cinders:[-.56,.23],chimera:[-.74,.24],hierophant:[-.72,.16],fusion:[-.35,.17],rite:[-.41,.32],reborn:[-.30,.19],soulcall:[-.38,.14]};
  // The engraved folios have fixed editorial viewpoints; a high glancing ray,
  // frontal falcon, and three-quarter wyvern should not read as the same wings.
  const cardAngles={dragon:[-.83,.26],phoenix:[-.95,.23],raptor:[-1.34,.49],manta:[-.84,.91],chimera:[-.96,.18],wyrm:[-.57,.32],serpent:[-.61,.24]};
  const bodies=new Map(),models=new Map(),sprites=new Map();let pixels=0;
  function buildMesh(build){model={v:[],f:[],joints:[],vi:new WeakMap()};try{build();joint();delete model.active;delete model.vi;return model;}finally{model=null;}}
  function getModel(id,equipment,key){
    if(models.has(key))return models.get(key);
    if(!bodies.has(id))bodies.set(id,buildMesh(()=>{makers[id]();joint();if(beasts.has(id))regalia(id);else fittings(id);}));
    let m=bodies.get(id);
    if((equipment||id==='knight'||id==='oracle')&&beasts.has(id)){
      const gear=buildMesh(()=>armMonster(id,equipment)),n=m.v.length;
      // Reuse the expensive untouched anatomy. Joined faces share one visibility/depth sort.
      const nf=m.f.length;
      m={v:m.v.concat(gear.v),f:m.f.concat(gear.f.map(f=>({...f,ix:f.ix.map(i=>n+i)}))),joints:m.joints.concat(gear.joints.map(j=>({...j,v:j.v+n,ve:j.ve+n,f:j.f+nf,fe:j.fe+nf})))};
    }
    models.set(key,m);return m;
  }
  // All posing is in model coordinates: x fore/aft (facing -x), y up, z lateral.
  const smooth=t=>{const k=lim(t,0,1);return k*k*(3-2*k);};
  function arc(t,keys){for(let i=1;i<keys.length;i++)if(t<=keys[i][0]){const [a,v]=keys[i-1],[b,w]=keys[i];return v+(w-v)*smooth((t-a)/(b-a));}return 0;}
  const wingDragon=[[0,-.38],[.27,.64],[.49,-.44],[.76,.28],[1,0]],wingBird=[[0,.72],[.23,-.50],[.43,.57],[.67,-.29],[.82,.19],[1,0]],salute=[[0,1],[.25,1.1],[.70,-.12],[1,0]],brace=[[0,-.48],[.36,1],[.52,.93],[.78,-.14],[1,0]],rear=[[0,1],[.55,-.24],[.77,.10],[1,0]],bound=[[0,.72],[.22,1],[.60,-.26],[.78,.15],[1,0]];
  // Rotate in an oriented plane about a pivot. Weight blending across elbows/knees leaves both ends rigid.
  function hinge(pivot,a,b,angle){const co=Math.cos(angle),si=Math.sin(angle);return p=>{const q=p.slice(),x=p[a]-pivot[a],y=p[b]-pivot[b];q[a]=pivot[a]+co*x-si*y;q[b]=pivot[b]+si*x+co*y;return q;};}
  function bend(p,turn,w){return w<=0?p:w>=1?turn(p):mix(p,turn(p),smooth(w));}
  function wingAnchor(dragon,s,wrist=false){
    const [x,y,z]=dragon?(wrist?[-.20,3.02,1.57]:[-.25,1.73,.33]):(wrist?[-.33,2.79,1.18]:[-.17,2.05,.14]);
    const d=s<0?(dragon?z-.4:z):0;return [x-.18*d,y-.05*d,z*s];
  }
  const wolfTrunk=[.68,1.45,0],wolfThroat=[-.53,1.61,.01];
  function motion(name,s,t,g,id){
    const entering=t<1;
    if(name==='dragonWing'||name==='phoenixWing'||name==='phoenixWrist'){
      const dragon=name==='dragonWing',root=wingAnchor(dragon,s),wrist=wingAnchor(dragon,s,true);
      const flap=entering?arc(t,dragon?wingDragon:wingBird):0;
      const bank=hinge(root,1,2,s*(flap+g*(dragon?.48:.42))),sweep=hinge(root,0,2,-s*g*(dragon?.61:.83));
      if(!g)return bank;
      if(name==='phoenixWrist')return p=>sweep(bank(p));
      // Fold the finger fan separately from the upper wing. The wrist stays bolted to its relic.
      const fold=hinge(wrist,1,2,s*g*(dragon?.79:1.38));
      return p=>sweep(bank(bend(p,fold,(s*p[2]-Math.abs(wrist[2])-.07)/.68)));
    }
    if(name==='dragonHead'||name==='dragonNeck'||name==='dragonGorget'){
      const k=id==='wyrm'&&entering?.23*arc(t,wingDragon):0;if(!g&&!k)return null;
      const angle=.60*g+k,lower=hinge([-.66,1.50,0],0,1,angle),weight=p=>lim((1.20*(-.66-p[0])+.65*(p[1]-1.50))/.92,0,1);
      if(name==='dragonHead')return lower;
      if(name==='dragonGorget')return hinge([-.66,1.50,0],0,1,angle*smooth(weight([-1.09,1.98,0])));
      return p=>bend(p,lower,weight(p));
    }
    if(name==='swordArm'||name==='heldSword'){
      const k=entering?arc(t,salute):0,elbow=hinge([-.34,2.26,-.53],0,1,-.68*k+.34*g),shoulder=hinge([-.015,2.38,-.44],0,1,-.28*k-.04*g);
      const wrist=hinge([-.83,2.54,-.48],1,2,1.38*g);
      return p=>shoulder(bend(name==='heldSword'&&g?wrist(p):p,elbow,name==='heldSword'?1:(-.19-p[0])/.35));
    }
    if(name==='shieldArm'||name==='heldShield'){
      const k=id==='oracle'&&entering?arc(t,salute):0;if(!g&&!k)return null;
      const elbow=hinge([-.07,2.04,.57],0,1,-.48*g-.25*k),raise=hinge([.01,2.36,.43],0,1,-.62*g-.15*k),turn=hinge([.01,2.36,.43],0,2,.69*g);
      return p=>turn(raise(bend(p,elbow,name==='heldShield'?1:(-.02-p[0])/.24)));
    }
    if(name==='stoneShoulder'||name==='stoneFist'){
      const k=entering?arc(t,brace):0,sh=[.08,2.43,s*.75],el=[-.02,1.86,s*1.01];
      const elbow=hinge(el,0,1,.47*k-(s>0?1.20:.84)*g),shoulder=hinge(sh,1,2,.23*s*k),forward=hinge(sh,0,1,-.17*k-.81*g),inward=hinge(sh,0,2,s*1.12*g);
      return p=>{let q=forward(shoulder(name==='stoneFist'?elbow(p):p));if(g)q=inward(q);q[1]-=.33*k;return q;};
    }
    if(name.startsWith('ray')){
      const k=entering?arc(t,rear):0,pitch=hinge([.40,1.56,0],0,1,.30*k+.24*g),yaw=hinge([.40,1.56,0],0,2,.29*g),hull=p=>yaw(pitch(p));
      if(name==='rayHull')return hull;
      if(name==='rayTail'){const curl=hinge([.76,1.56,0],0,1,.43*g-.25*k);return p=>hull(bend(p,curl,(p[0]-.75)/.99));}
      const bank=hinge([-.18,1.64,.33*s],1,2,s*(.34*k-.86*g)),fold=hinge([-.32,1.81,1.19*s],1,2,s*-.54*g);
      return p=>hull(bank(name==='rayWrist'?p:bend(p,fold,(p[2]*s-1.24)/.89)));
    }
    if(name==='serpentHead'||name==='serpentNeck'||name==='serpentCollar'){
      const k=entering?arc(t,rear):0,root=[.50,1.06,-.13],curl=hinge(root,0,1,.70*k+.87*g),coil=hinge(root,0,2,.94*g),level=hinge([-.51,2.43,.16],0,1,-.37*g);
      // Bring the hood over the short, empty side of the ground coil, rather than past its tail.
      const lower=p=>g?coil(curl(p)):curl(p);
      if(name==='serpentHead')return g?p=>lower(level(p)):lower;
      if(name==='serpentCollar'){const shift=minus(bend([-.46,2.12,.11],level,(2.12-1.98)/.45),[-.46,2.12,.11]);return p=>lower(plus(p,shift));}
      return p=>bend(g?bend(p,level,(p[1]-1.98)/.45):p,lower,(p[1]-.92)/.95);
    }
    if(name.startsWith('priest')){
      const k=entering?arc(t,salute):0,lean=hinge([.04,1.42,0],0,1,.21*g-.11*k);
      const body=p=>pos(lean(p),0,-.29*g+.055*k,0);
      if(name==='priestSkirt')return p=>mix(p,body(p),smooth((p[1]-.18)/1.16));
      if(name==='priestHead'){const bow=hinge([0,2.32,0],0,1,.28*g-.16*k);return p=>body(bow(p));}
      if(name==='priestCope'){const sh=priestShoulder(s),gather=hinge(sh,0,2,-s*.96*g),lift=hinge(sh,0,1,-.13*k);return p=>body(bend(lift(p),gather,(2.25-p[1])/1.05));}
      if(name==='priestArm'||name==='priestHand'){const sh=priestShoulder(s),el=priestElbow(s),fold=hinge(el,0,1,(s<0?.25:-.57)*g-.19*k),lower=hinge(sh,0,1,(s<0?.74:-.76)*g-(s<0?.39:.24)*k),inward=hinge(sh,0,2,s*.55*g);
        return p=>body(inward(lower(name==='priestHand'?fold(p):p)));}
      return body;
    }
    if(name.startsWith('wolf')||name==='chimeraWing'){
      const leap=(id==='lynx'||id==='chimera')&&entering?arc(t,bound):0,body=hinge(wolfTrunk,0,1,.20*g-.14*leap),trunk=p=>{const q=body(p);q[1]-=.17*g-.10*leap;return q;};
      if(name==='chimeraWing'){const root=pinionRoot(s),beat=entering?arc(t,wingBird):0,bank=hinge(root,1,2,s*(.69*g+.51*beat)),sweep=hinge(root,0,2,-s*1.00*g);return p=>trunk(sweep(bank(p)));}
      if(name==='wolfForeleg'||name==='wolfHindleg'){
        const front=name==='wolfForeleg',k=entering?arc(t,bound)*(s>0?1:.83):0,hip=hinge(front?[-.55,1.48,.215*s]:[.64,1.44,.217*s],0,1,(front?-.35:.28)*k),knee=hinge(front?[-.42,.89,.27*s]:[.42,.89,.266*s],0,1,(front?1.10:-1.17)*k);
        return p=>{let q=k?hip(bend(p,knee,(1.02-p[1])/.35)):p;
          if(g||leap){const h=p[1],leg=smooth((h-.22)/1.08),kink=Math.sin(Math.PI*lim((h-.22)/1.12,0,1));
            q=mix(q,trunk(q),leg);q[0]+=g*(front?.20:-.27)*kink;q[2]+=g*s*.075*kink;}
          return q;}; // Loaded knees/hocks, with paws planted and shoulders continuous with the trunk.
      }
      if(!g&&!leap)return null;
      if(name==='wolfTail'){const tuck=hinge([.74,1.50,-.06],0,1,-.89*g);return p=>trunk(tuck(p));}
      if(name==='wolfHead'||name==='wolfNeck'){
        const tuck=hinge(wolfThroat,0,1,.33*g);return p=>trunk(name==='wolfHead'?tuck(p):bend(p,tuck,(p[1]-1.58)/.41));
      }
      return trunk;
    }
    return null;
  }
  const poseSteps=24,poses=new Map();
  function posed(id,equipment,key,bucket,guard){
    const rest=getModel(id,equipment,key);if(bucket===poseSteps&&!guard)return rest;
    const pk=key+'/'+bucket+'/'+guard;if(poses.has(pk)){const m=poses.get(pk);poses.delete(pk);poses.set(pk,m);return m;}
    const v=rest.v.slice(),f=rest.f.slice();
    for(const j of rest.joints){const move=motion(j.name,j.side,bucket/poseSteps,guard/poseSteps,id);if(!move)continue;
      for(let i=j.v;i<j.ve;i++)v[i]=move(rest.v[i]);
      for(let i=j.f;i<j.fe;i++){const old=f[i],pts=old.ix.map(ix=>v[ix]),n=unit(cross(minus(pts[1],pts[0]),minus(pts[2],pts[0])));
        f[i]={...old,n:old.flip?times(n,-1):n,mid:mean(pts)};}
    }
    const m={v,f,rest};poses.set(pk,m);if(poses.size>8)poses.delete(poses.keys().next().value);return m;
  }
  const light=unit([-.69,.81,.45]),bounce=unit([.78,.39,-.52]);
  function tint(f,view,half){let n=f.n;if(f.two&&dot(n,view)<0)n=times(n,-1);
    const l=dot(n,light),k=Math.max(0,l),nv=Math.abs(dot(n,view)),b=Math.max(0,dot(n,bounce));
    // Continuous skylight avoids hard bands in the fallback even where the model
    // turns slowly through the terminator. Metals alone carry a strong softbox reflection.
    const wrap=lim((l+.50)/1.50,0,1),band=.44+.56*wrap**1.12+.055*b+.04*Math.max(0,n[1]);
    const metal=f.m.metal,lit=f.m.lit,base=lit?.93+.12*k:band+k*(metal?.14:.10)+(f.k-.5)*.009;
    const nh=Math.max(0,dot(n,half)),glint=metal?nh**21*.41:f.m.kind==='iris'?nh**39*.53:0;
    const rim=(1-Math.min(1,nv))**2*(.13+b*.32),ambient=!lit?(1-k)*.085:0;
    const col=f.m.rgb.map((v,i)=>Math.round(lim(v*base+[5,33,33][i]*ambient+[247,204,135][i]*glint+[106,172,158][i]*rim,0,255)));
    return `rgb(${col[0]},${col[1]},${col[2]})`;}
  // Every folio is composed as a small landscape print. Coordinates stay in plate
  // space (192 × 128), not model space, so the table, the cabinet turntable and soul
  // silhouettes never acquire a backdrop. Each scene is baked into its cached card.
  const inks={ // sky, distant, middle, near, engraved line, paper light
    night:['#263d40','#56716b','#364e4e','#202e30','#839488','#ddc697'],
    ivory:['#c7b48d','#a69370','#6b7061','#303e3c','#e1cfaa','#f0ddae'],
    copper:['#ab7857','#c5a37b','#745e4b','#3d3e38','#d0b18a','#f2d6a1'],
    sea:['#365e59','#789080','#466f68','#253e3c','#8fa88e','#e0cba0'],
    glacier:['#a9b7a7','#8c9e95','#5f7b78','#324947','#c4ccb5','#eee1c1'],
    ash:['#454340','#8b8170','#625f55','#313736','#a3987e','#dbc59d'],
    ember:['#8a4b3d','#ba8464','#775346','#3d3433','#c39872','#edbf82'],
    indigo:['#3d4247','#737775','#515b59','#2c3839','#8e9b8c','#d9c9a3']
  };
  // Ink family, hero's optical centre x/y, width/height budget, engraved plate number.
  const folios={dragon:['night',.52,.49,.90,.91,1],knight:['copper',.52,.50,.76,.92,2],golem:['ivory',.53,.50,.79,.91,3],serpent:['sea',.53,.55,.76,.84,4],phoenix:['ash',.53,.48,.90,.88,5],wolf:['night',.53,.56,.84,.78,6],
    oracle:['ivory',.52,.52,.78,.88,7],bastion:['glacier',.53,.54,.77,.87,8],manta:['night',.51,.46,.89,.79,9],raptor:['ivory',.53,.43,.91,.79,10],lynx:['copper',.54,.53,.79,.89,11],wyrm:['indigo',.52,.46,.93,.85,12],
    chimera:['ash',.51,.49,.89,.89,13],hierophant:['night',.54,.51,.77,.88,14],nova:['indigo',.49,.48,.69,.84,15],heal:['sea',.54,.53,.67,.81,16],mirror:['indigo',.53,.51,.72,.87,17],solar:['ember',.53,.57,.79,.72,18],glacier:['night',.56,.57,.81,.71,19],
    sunblade:['ash',.49,.51,.67,.92,20],frostguard:['glacier',.55,.51,.68,.85,21],insight:['ivory',.55,.52,.72,.86,22],recall:['night',.51,.52,.73,.85,23],eclipse:['copper',.53,.49,.71,.84,24],flare:['ash',.51,.53,.71,.78,25],rimewire:['glacier',.52,.51,.76,.77,26],
    bulwark:['sea',.50,.54,.81,.71,27],cinders:['ember',.54,.57,.79,.73,28],fusion:['indigo',.49,.49,.74,.86,29],rite:['copper',.54,.58,.78,.72,30],reborn:['sea',.53,.49,.82,.85,31],soulcall:['indigo',.54,.52,.74,.88,32],boost:['ash',.51,.51,.72,.84,33]};
  function plate(ctx,id,w,h){const f=folios[id],p=inks[f[0]],seed=f[5];ctx.save();ctx.scale(w/192,h/128);ctx.fillStyle=p[0];ctx.fillRect(0,0,192,128);ctx.lineCap='round';ctx.lineJoin='round';
    function path(c,xy,weight=0){ctx.beginPath();ctx.moveTo(xy[0],xy[1]);for(let i=2;i<xy.length;i+=2)ctx.lineTo(xy[i],xy[i+1]);if(weight){ctx.strokeStyle=c;ctx.lineWidth=weight;ctx.stroke();}else{ctx.closePath();ctx.fillStyle=c;ctx.fill();}}
    function rect(x,y,ww,hh,c){ctx.fillStyle=c;ctx.fillRect(x,y,ww,hh);}
    function oval2(x,y,rx,ry,col,weight=0,a=0,b=TAU){ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,a,b);if(weight){ctx.lineWidth=weight;ctx.strokeStyle=col;ctx.stroke();}else{ctx.fillStyle=col;ctx.fill();}}
    const stroke=(c,xy,weight=.60)=>path(c,xy,weight),crag=(c,pts)=>path(c,[...pts,199,132,-5,132]);
    function ridges(y,scale,flat=0){for(let k=0;k<2;k++){const pts=[];for(let i=0;i<=16;i++){const x=-7+i*13,y1=y+k*11+scale*(1-k*.24)*(Math.sin(i*1.51+seed*.71+k*2)*.52+Math.sin(i*.79+seed*.40)*.48);pts.push(x,y1);}
      crag(p[1+k],pts);if(!flat)for(let i=2;i<pts.length-2;i+=4){const [x,yy]=pts.slice(i,i+2);stroke(k?p[1]:p[4],[x,yy+1,x-5,yy+8,x-12,yy+12],.63);}}}
    function orb(x,y,r,c=p[5],ring=false){oval2(x,y,r,r,c);if(ring){oval2(x,y,r+3,r+3,p[4],.55);oval2(x,y,r+7,r+7,p[4],.49,-2.64,-.66);}}
    function stars(x,y,scale=1){const s=[[0,0],[11,-6],[19,1],[31,-12],[38,-9]];stroke(p[4],s.flatMap(([a,b])=>[x+a*scale,y+b*scale]),.42);for(const [a,b] of s)oval2(x+a*scale,y+b*scale,1.1,.8,p[5]);}
    function tower(x,y,s=1,col=p[3],kind=0){const q=(pts)=>pts.map((v,i)=>i%2?y+v*s:x+v*s);
      path(col,q(kind===1?[-10,0,-9,-24,-12,-24,-12,-29,-9,-29,-9,-26,-5,-26,-5,-29,-2,-29,-2,-26,2,-26,2,-29,6,-29,6,-26,10,-26,10,-29,12,-29,12,-24,8,-24,10,0]:[-9,0,-7,-24,-10,-24,-10,-27,-7,-27,-7,-34,-1,-41,0,-49,1,-41,7,-34,7,-27,10,-27,10,-24,7,-24,9,0]));
      stroke(p[1],q([-7,-24,7,-24]),.70*s);for(const dx of [-3,3])rect(x+dx*s,y-21*s,1.5*s,6*s,p[1]);}
    function dome(x,y,s=1,col=p[2]){rect(x-15*s,y-11*s,30*s,12*s,col);oval2(x,y-11*s,16*s,16*s,col,0,Math.PI,TAU);rect(x-1*s,y-33*s,2*s,11*s,col);stroke(p[4],[x-16*s,y-11*s,x+16*s,y-11*s],.65);}
    function bridge(x,y,width,n,rise,color=p[2]){const step=width/n;rect(x,y,width,4,color);for(let i=0;i<n;i++){const a=x+step*i;path(color,[a,y+3,a+step,y+3,a+step,y+rise,a+step*.86,y+rise,a+step*.79,y+9,a+step*.61,y+5,a+step*.39,y+5,a+step*.21,y+9,a+step*.14,y+rise,a,y+rise]);}stroke(p[4],[x,y-1,x+width,y-1],.75);}
    function pines(x,y,h,col=p[3],s=1){for(let i=0;i<3;i++){const a=x+i*9*s,b=y+(i%2)*5,hh=h*(1-i*.17);path(col,[a-1,b+4,a-1,b-3,a-hh*.30,b-2,a-hh*.15,b-hh*.30,a-hh*.24,b-hh*.26,a-hh*.10,b-hh*.57,a-hh*.15,b-hh*.53,a,b-hh,a+hh*.14,b-hh*.52,a+hh*.10,b-hh*.57,a+hh*.23,b-hh*.25,a+hh*.14,b-hh*.30,a+hh*.30,b-2,a+1,b-4,a+1,b+4]);}}
    function water(y,kind=0){rect(-1,y,194,130-y,p[2]);for(let i=0;i<17;i++){const x=(i*31+seed*7)%203-13,yy=y+2+(i*7)%Math.max(3,124-y);stroke(i%4?p[4]:p[5],[x,yy,x+6+i%12,yy,x+10+i%12,yy-1],i%4?.52:.80);}if(kind)for(let i=0;i<5;i++)oval2(27+i*24,y+8+i%3*3,13,2,p[4],.42,.1,2.8);}
    function sail(x,y,s=1){path(p[3],[x-10*s,y,x+11*s,y,x+6*s,y+3*s,x-6*s,y+3*s]);path(p[5],[x-7*s,y-2*s,x-1*s,y-14*s,x-1*s,y-2*s]);path(p[1],[x+1*s,y-2*s,x+1*s,y-13*s,x+9*s,y-2*s]);}
    function col(x,y,s=1){path(p[3],[x-5*s,130,x-3*s,y,x-7*s,y,x-7*s,y-3*s,x+7*s,y-3*s,x+7*s,y,x+3*s,y,x+5*s,130]);stroke(p[1],[x-2*s,y+2*s,x-3*s,127],.62);}
    function rays(x,y,n,spread=TAU){for(let i=0;i<n;i++){const a=i*spread/n-.94,rr=45+i%3*4;stroke(p[4],[x+rr*Math.cos(a),y+rr*Math.sin(a),x+123*Math.cos(a),y+123*Math.sin(a)],i%3?.45:.85);}}
    function stairs(x,y,ww,n){for(let i=0;i<n;i++){const d=(i+1)*1.9;rect(x-ww/2-d,y+i*2.7,ww+2*d,3.4,i%2?p[2]:p[3]);stroke(p[4],[x-ww/2-d,y+i*2.7,x+ww/2+d,y+i*2.7],.48);}}
    function ribbon(x,y,s,color){const pts=[];for(let i=0;i<=10;i++){const a=i/10;pts.push(x+i*11,y+Math.sin(a*4.63)*9*s-a*14*s);}const tail=[];for(let i=10;i>=0;i--){const a=i/10;tail.push(x+i*11,y+Math.sin(a*4.63)*9*s-a*14*s+(2+Math.sin(a*Math.PI)*7)*s);}path(color,[...pts,...tail]);}
    function crack(x,y,dx,dy,depth=3){for(let i=0;i<depth;i++){const q=x+dx*(i+.61),r=y+dy*(i+.38),v=x+dx*(i+1),u=y+dy*(i+1);stroke(p[5],[x+dx*i,y+dy*i,q,r,q-dx*.21,r+dy*.13,v,u],1.1-i*.15);stroke(p[4],[q,r,q+dy*.24,r-dx*.12],.64);}}
    function mirrorRay(){path('#c1aa82',[-4,70,70,45,103,49,196,24,196,28,103,53,70,48,-4,77]);path('#719187',[102,52,193,13,193,17]);}
    // A few etched wisps establish the sky without adding a tiled star texture.
    for(let i=0;i<7;i++){const x=(seed*19+i*43)%200-8,yy=7+(i*17+seed*5)%59;stroke(p[1],[x,yy,x+5+i%8,yy],.48);}
    switch(id){
      case 'dragon': orb(143,28,23,p[5],true);stars(10,32,.81);ridges(80,18);bridge(-8,86,198,8,29);dome(20,89,.77,p[3]);tower(175,100,.84);break;
      case 'knight': rays(41,39,29);orb(41,39,20);ridges(87,10,1);bridge(-8,45,222,5,58,p[1]);for(const [x,z] of [[6,1.2],[45,.64],[161,.68],[184,1.1]]){col(x,48,z);path('#8e4034',[x+4,52,x+15,52,x+15,75,x+9,70,x+4,77]);}stairs(102,101,101,8);break;
      case 'golem': ridges(45,24);crag(p[2],[-2,53,22,45,40,47,57,63,82,71,103,69,137,57,162,37,195,28]);for(let i=0;i<4;i++){stroke(p[4],[-2,58+i*6,28,52+i*6,55,65+i*6],.9);stroke(p[1],[158,54+i*7,181,38+i*7,196,36+i*7],1.3);}crag(p[3],[-4,99,27,90,40,97,57,116,104,124,158,102,195,94]);break;
      case 'serpent': orb(36,31,15);ridges(65,8);tower(151,77,.65,p[2]);bridge(120,70,84,4,17);water(83,1);sail(26,87,.76);crag(p[3],[-4,110,23,104,48,118,96,127,152,123,188,111,195,112]);break;
      case 'phoenix': orb(69,60,38,'#b89468',true);rays(69,60,26);ridges(85,23);for(let i=0;i<6;i++){const x=4+32*i;stroke(p[4],[x,106,x+4,94,x+3,86,x+11,73],.6);}crag(p[3],[-3,100,21,93,39,102,57,98,81,114,143,120,166,105,196,95]);break;
      case 'wolf': orb(140,29,22,p[5],true);ridges(71,19);crag(p[4],[-3,102,29,91,49,86,80,100,111,106,154,91,195,88]);pines(4,107,44);pines(176,94,32,p[2],.82);for(let i=0;i<6;i++)oval2(133+i*7,107+i*2.2,2.1,.85,p[2]);break;
      case 'oracle': for(let i=0;i<3;i++)oval2(41,36,25+i*6,25+i*6,p[2],i===2?1:.58);stars(135,25,.90);bridge(-5,69,202,6,33);dome(161,71,1.03,p[2]);col(14,26,1.42);col(183,30,1.31);stairs(99,102,70,7);break;
      case 'bastion': ridges(63,23);tower(26,91,.97,p[2],1);tower(152,83,.76,p[2],1);bridge(-5,85,204,9,27,p[2]);water(109);tower(184,119,1.12,p[3],1);break;
      case 'manta': orb(50,35,23,p[5]);orb(58,29,21,p[0]);stars(122,29,.93);ridges(77,6,1);water(81,1);sail(141,92,1.04);sail(165,85,.53);break;
      case 'raptor': ribbon(-8,35,.73,p[4]);ribbon(109,45,.54,p[4]);ridges(71,32);crag(p[3],[-4,103,25,75,34,69,38,75,65,99,109,119,153,102,175,89,195,91]);tower(32,70,.49,p[3]);break;
      case 'lynx': orb(154,48,23,p[5]);ridges(63,21);crag(p[2],[-5,35,16,22,32,36,42,68,64,90,94,106,136,89,168,68,195,65]);pines(-2,87,58,p[3]);crag(p[3],[-3,90,24,83,40,97,75,112,132,115,162,99,194,87]);break;
      case 'wyrm': ribbon(-7,33,.78,p[1]);ribbon(77,28,.64,p[2]);crack(158,5,-11,12,5);crack(63,5,-8,9,3);ridges(84,25);tower(173,115,.78,p[3],1);break;
      case 'chimera': orb(53,44,29,'#b59d79');ribbon(103,37,.66,'#6c8e82');ridges(81,28);crag('#a3ada0',[-3,111,21,75,39,68,54,81,73,93,99,117,139,126,195,122]);crag('#654436',[-3,127,71,127,122,105,136,86,163,82,193,56]);crack(176,82,-10,7,4);break;
      case 'hierophant': rays(101,40,32);orb(103,42,30,'#ab956f',true);dome(26,88,1.26,p[2]);dome(174,86,1.02,p[2]);stairs(99,91,71,12);for(const x of [13,179]){col(x,62,.9);orb(x,57,2.9);}break;
      case 'nova': stars(12,32,.84);for(let i=0;i<6;i++){const x=110+i*18;stroke(p[4],[x,2,x-63,44],.57+i%2*.49);}orb(139,32,7);ridges(93,13);dome(26,101,.90,p[3]);tower(166,108,.79);break;
      case 'heal': orb(152,37,18,p[5],true);ridges(74,10);bridge(-2,72,195,7,21);water(91,1);for(const x of [4,15,179,186])stroke(p[3],[x,127,x+3,110,x-2,100],1.3);break;
      case 'mirror': mirrorRay();ridges(84,8,1);for(const [x,s] of [[16,.84],[40,.50],[154,.53],[181,1.06]]){col(x,46,s);path(p[1],[x-5,44,x,33,x+5,44]);}stairs(100,103,62,8);break;
      case 'solar': orb(49,32,22,p[5],true);rays(49,32,24);ridges(70,23);tower(156,93,.81,p[2],1);crag(p[3],[-4,92,26,77,58,87,84,110,134,106,167,89,197,93]);crack(25,87,12,9,4);break;
      case 'glacier': ribbon(-17,23,1,p[1]);ribbon(48,39,1.3,'#73978a');ribbon(100,36,.64,p[4]);ridges(71,25);water(96);crag('#a9b7a6',[-3,113,25,102,45,107,69,117,128,128,176,101,195,100]);break;
      case 'sunblade': rays(102,48,25);ridges(85,13);for(const [x,k] of [[13,1],[32,.55],[171,.91]]){tower(x,94,k,p[2],1);stroke(p[4],[x+2,70,x+7,64,x+5,58,x+10,52],.8);}stairs(92,106,49,6);break;
      case 'frostguard': ridges(54,26);crag(p[2],[-4,90,24,63,37,37,43,61,58,62,70,94,128,115,155,78,177,53,196,44]);for(let i=0;i<4;i++)stroke(p[4],[14+i*5,94,36+i,57,42+i*2,64],.61);pines(162,117,27);break;
      case 'insight': for(const [x,y,r] of [[30,31,21],[150,23,32],[75,100,49]]){oval2(x,y,r,r,p[2],.75);oval2(x,y,r+3,r+3,p[1],.45);stroke(p[2],[x-r-6,y,x+r+6,y],.53);stroke(p[2],[x,y-r-5,x,y+r+5],.53);}stars(10,68,1.19);stars(127,77,1.26);rect(0,108,192,21,p[2]);break;
      case 'recall': stars(21,37,.8);ridges(66,14,1);crag(p[2],[-3,91,30,65,46,69,71,82,108,93,140,84,166,66,196,71]);for(const [x,y,k] of [[24,91,.52],[150,96,.49],[175,105,.74]]){path(p[3],[x-7*k,122,x-6*k,y+3,x,y-4*k,x+6*k,y+3,x+8*k,122]);stroke(p[4],[x-2*k,y+6*k,x+3*k,y+6*k],.7);}break;
      case 'eclipse': orb(40,33,23,p[5],true);orb(46,31,22,p[2]);ridges(88,9,1);for(const x of [16,39,152,176]){path(p[3],[x-5,129,x-4,90,x,67+(x%3)*4,x+4,90,x+6,129]);stroke(p[1],[x,79,x,96],.65);}break;
      case 'flare': ridges(73,25);crag(p[3],[-3,78,33,63,53,75,80,103,100,109,139,86,166,66,196,69]);crack(18,70,16,12,4);crack(167,73,-13,9,4);for(let i=0;i<8;i++){const x=21+22*i;stroke('#c79563',[x,64+i%4*4,x+4,54+i%3*4],1.2);}break;
      case 'rimewire': ridges(64,12);pines(3,91,40,p[2]);pines(140,86,31,p[2]);crag(p[4],[-4,102,40,86,75,88,120,101,166,91,195,79]);for(let i=0;i<7;i++)oval2(49-i*6,97+i*3,2.6,1.2,p[2]);break;
      case 'bulwark': ribbon(-10,34,.72,p[1]);ridges(73,8,1);tower(157,85,.87,p[2]);water(87,1);sail(28,90,1.0);for(let i=0;i<3;i++){const y=101+i*7;stroke(p[4],[0,y,10,y-5,21,y-3,30,y],1);}break;
      case 'cinders': orb(147,49,18,p[4]);ridges(73,16);bridge(-2,88,195,6,19,p[2]);crag(p[3],[-3,102,19,93,43,103,69,115,109,119,141,103,170,93,195,98]);for(let i=0;i<4;i++)oval2(101,110,24+i*17,4+i*2,p[4],.64,.05,3.04);break;
      case 'fusion': for(const [x,y,r,c] of [[26,32,29,'#b7654b'],[170,74,38,'#80a699']]){oval2(x,y,r,r,c,.86);oval2(x,y,r+6,r+6,c,.53);orb(x,y,6,c);}ribbon(-1,24,.8,'#916246');ribbon(103,93,-.83,'#78988b');stars(18,95,1);break;
      case 'rite': orb(93,37,20,p[5],true);ridges(80,12);bridge(-4,55,197,5,44,p[2]);stairs(106,88,81,13);for(const x of [13,37,156,180]){col(x,71,.86);orb(x,66,2.3);}break;
      case 'reborn': orb(52,44,27,'#aab49a',true);ridges(82,9);water(91);for(const [x,s] of [[19,1],[174,.95],[154,.55]]){stroke(p[3],[x,128,x+2,102,x+7*s,92,x+5*s,74],2.2*s);stroke(p[3],[x+3,102,x-6*s,91,x-12*s,88],1.2*s);path(p[1],[x+5*s,88,x+7*s,82,x+12*s,80,x+9*s,85]);}break;
      case 'soulcall': stars(137,25,.90);orb(42,31,12,p[4]);ridges(74,12,1);for(let i=0;i<5;i++){const x=i*44+4;tower(x,100+(i%2)*7,i%2?.52:.75,p[2]);}bridge(-5,89,201,7,31);col(8,42,1.3);col(185,48,1.2);break;
      default: rays(91,56,24);ridges(82,17);break;
    }
    // Cabinet registration rules are sparse enough to read in a 90px hand thumbnail.
    stroke(p[1],[3,17,3,4,19,4],.68);stroke(p[1],[173,124,189,124,189,112],.68);
    for(let i=0;i<4;i++)stroke(p[4],[5+i*3,122,5+i*3,119-(i===seed%4?3:0)],.62);
    ctx.restore();
  }
  function surface(w,h){if(typeof OffscreenCanvas==='function')return new OffscreenCanvas(w,h);if(typeof document==='undefined')return null;const c=document.createElement('canvas');c.width=w;c.height=h;return c;}
  function paint(ctx,m,id,yaw,pitch,w,h,scene,inspect){
    const cy=Math.cos(yaw),sy=Math.sin(yaw),cp=Math.cos(pitch),sp=Math.sin(pitch),view=[sy*cp,sp,cy*cp],right=[cy,0,-sy],up=[-sy*sp,cp,-cy*sp],half=unit(plus(light,view));
    // Frame every path identically, but don't allocate per-vertex screen arrays for GPU sprites.
    let loX=Infinity,loY=Infinity,hiX=-Infinity,hiY=-Infinity;for(const p of m.v){const x=dot(p,right),y=dot(p,up);loX=Math.min(loX,x);hiX=Math.max(hiX,x);loY=Math.min(loY,y);hiY=Math.max(hiY,y);}
    const extent=m.rest?[loX,loY,hiX,hiY]:null;
    if(m.rest){ // Use the rest framing even when a wing folds; only back off if a limb would clip.
      loX=loY=Infinity;hiX=hiY=-Infinity;for(const p of m.rest.v){const x=dot(p,right),y=dot(p,up);loX=Math.min(loX,x);hiX=Math.max(hiX,x);loY=Math.min(loY,y);hiY=Math.max(hiY,y);}
    }
    let scl=Math.min(w*(scene==='field'?.954:.933)/(hiX-loX||1),h*(scene==='card'?.904:.936)/(hiY-loY||1)),ox=w*.5-(loX+hiX)*.5*scl,oy=h*.50+(loY+hiY)*.5*scl;
    if(scene==='card'){
      const [,cx,cy,fw,fh]=folios[id];scl=Math.min(w*fw/(hiX-loX||1),h*fh/(hiY-loY||1));ox=w*cx-(loX+hiX)*.5*scl;oy=h*cy+(loY+hiY)*.5*scl;
      plate(ctx,id,w,h);
    }
    if(scene==='field'){
      // Keep feet attached to the ground origin instead of centering the new silhouette per angle.
      ox=w*.5;oy=h*(.91-.39*sp);scl=Math.min(w*.474/Math.max(.01,-loX,hiX),(oy-h*.02)/Math.max(.01,hiY),(h*.98-oy)/Math.max(.01,-loY));
    }
    if(extent){const [x0,y0,x1,y1]=extent,margin=.006;
      if(scene==='field')scl=Math.min(scl,(.5-margin)*w/Math.max(.01,-x0,x1),(oy-margin*h)/Math.max(.01,y1),((1-margin)*h-oy)/Math.max(.01,-y0));
      else{const cx=(loX+hiX)*.5,cy=(loY+hiY)*.5;scl=Math.min(scl,(.5-margin)*w/Math.max(.01,cx-x0,x1-cx),(.5-margin)*h/Math.max(.01,cy-y0,y1-cy));ox=w*.5-cx*scl;oy=h*.5+cy*scl;}
    }
    if(inspect){const {zoom,panX,panY}=inspect,cx=w*.5,cy=h*.41;ox=cx+(ox-cx)*zoom+panX*w;oy=cy+(oy-cy)*zoom+panY*h;scl*=zoom;
      // Ground the actual feet instead of guessing a 2D sprite bottom; flying
      // specimens cast a softer shadow below the body rather than on a wing tip.
      if(beasts.has(id)&&ctx.createRadialGradient){let low=Infinity;for(const p of m.v)low=Math.min(low,p[1]);let x0=Infinity,x1=-Infinity,z0=Infinity,z1=-Infinity;for(const p of m.v)if(p[1]<low+.24){x0=Math.min(x0,p[0]);x1=Math.max(x1,p[0]);z0=Math.min(z0,p[2]);z1=Math.max(z1,p[2]);}
        const airborne=['phoenix','raptor','manta'].includes(id),anchor=airborne?[.02,Math.max(.03,low-.22),0]:[(x0+x1)*.5,low+.012,(z0+z1)*.5],x=ox+dot(anchor,right)*scl,y=oy-dot(anchor,up)*scl,rx=(airborne?.81:Math.max(.42,Math.abs(right[0])*(x1-x0)*.56+Math.abs(right[2])*(z1-z0)*.60+.14))*scl,ry=Math.max(3,scl*(.049+.24*Math.abs(sp)));
        ctx.save();ctx.translate(x,y);ctx.scale(rx,ry);const g=ctx.createRadialGradient(0,0,0,0,0,1);g.addColorStop(0,airborne?'rgba(6,13,19,.21)':'rgba(6,13,19,.48)');g.addColorStop(.55,'rgba(6,13,19,.16)');g.addColorStop(1,'rgba(6,13,19,0)');ctx.fillStyle=g;ctx.fillRect(-1,-1,2,2);ctx.restore();}}
    const shaded=scene!=='card' && globalThis.ArcSurface?.paint(ctx,m,id,{w,h,ox,oy,scl,right,up,view});
    if(!shaded){
      const vs=m.v.map(p=>[ox+dot(p,right)*scl,oy-dot(p,up)*scl]);
      const visible=[];for(const f of m.f){if(!f.two&&dot(f.n,view)<-.015)continue;visible.push([dot(f.mid,view),f]);}visible.sort((a,b)=>a[0]-b[0]);
      ctx.lineJoin='round';ctx.lineWidth=lim(Math.min(w,h)*.00115,.28,.72);
      for(const [,f] of visible){const pts=f.ix,p=vs[pts[0]];ctx.beginPath();ctx.moveTo(p[0],p[1]);for(let i=1;i<pts.length;i++){const q=vs[pts[i]];ctx.lineTo(q[0],q[1]);}ctx.closePath();const c=tint(f,view,half);ctx.fillStyle=c;ctx.strokeStyle=c;ctx.fill();ctx.stroke();}
    }
    const spark=id==='nova'?[[-.63,-.14,.43,.24],[-.80,.50,.11,.070],[.46,.00,.14,.058]]:id==='heal'?[[.05,1.23,0,.111],[-.53,.42,.13,.057],[.52,.91,-.06,.067]]:id==='mirror'?[[-.09,.15,.36,.143],[.64,.42,.02,.087],[-.71,-.22,-.05,.054]]:id==='boost'?[[-.08,.12,.22,.13],[.45,1.12,0,.067]]:null;
    if(spark&&ctx.createRadialGradient){const [r,g,b]=[1,3,5].map(i=>parseInt(configs[id][2].slice(i,i+2),16));for(const p of spark){const x=ox+dot(p,right)*scl,y=oy-dot(p,up)*scl,rad=p[3]*scl;
      const glow=ctx.createRadialGradient(x,y,0,x,y,rad*1.7);glow.addColorStop(0,`rgba(${r},${g},${b},.56)`);glow.addColorStop(1,`rgba(${r},${g},${b},0)`);ctx.fillStyle=glow;ctx.fillRect(x-rad*1.7,y-rad*1.7,rad*3.4,rad*3.4);
      ctx.fillStyle='#fffbe0';ctx.beginPath();for(let j=0;j<8;j++){const u=j*Math.PI/4,rr=j%2?rad*.14:rad*(j%4?1:.79),px=x+Math.cos(u)*rr,py=y+Math.sin(u)*rr;j?ctx.lineTo(px,py):ctx.moveTo(px,py);}ctx.closePath();ctx.fill();}}
  }
  function draw(canvas,id,options={}){
    if(!canvas||typeof canvas.getContext!=='function')return;const ctx=canvas.getContext('2d');if(!ctx)return;const w=canvas.width,h=canvas.height;if(!w||!h)return;
    const scene=options.scene==='field'?'field':options.scene==='card'?'card':'portrait';
    if(!Object.prototype.hasOwnProperty.call(makers,id)){ctx.clearRect(0,0,w,h);return;}
    // Portrait yaw is relative to its authored three-quarter pose. Field yaw/pitch are the
    // model-local camera direction, in radians: zero pitch is level, +π/2 looks straight down.
    const field=scene==='field',angles=(scene==='card'&&cardAngles[id])||configs[id],angle=(Number.isFinite(options.yaw)?options.yaw:0)+(field?0:angles[0]);
    const steps=field?72:720,yaw=(Math.round((((angle%TAU)+TAU)%TAU)*steps/TAU)%steps)*TAU/steps;
    const quant=(v,lo,hi,s,f)=>Number.isFinite(v)?Math.round(lim(v,lo,hi)*s)/s:f;
    const inspect=scene==='portrait'&&options.inspect?{zoom:quant(options.zoom,1,2.5,128,1),panX:quant(options.panX,-1,1,512,0),panY:quant(options.panY,-1,1,512,0)}:null;
    const pitch=field||inspect?quant(options.pitch,-1.5,1.5,field?24:360,angles[1]+(field?.045:0)):angles[1];
    const t=Number.isFinite(options.t)?options.t:0,bob=field?Math.round(Math.sin(t*1.55)*Math.min(w,h)*.005):0;
    const equipment=beasts.has(id)&&(options.equipment==='sunblade'||options.equipment==='frostguard')?options.equipment:'',key=id+':'+equipment;
    const pose=beasts.has(id)&&Number.isFinite(options.entrance)?Math.round(lim(options.entrance,0,1)*poseSteps):poseSteps;
    const guard=beasts.has(id)&&scene!=='card'&&Number.isFinite(options.guard)?Math.round(lim(options.guard,0,1)*poseSteps):0;
    const ratio=Math.min(1,(field?384:1120)/Math.max(w,h)),bucket=field?16:1,sw=Math.max(1,Math.ceil(w*ratio/bucket)*bucket),sh=Math.max(1,Math.ceil(h*ratio/bucket)*bucket),sk=[key,pose,guard,scene,yaw,pitch,sw,sh,inspect&&[inspect.zoom,inspect.panX,inspect.panY]].join('/');
    const drawModel=(target,width,height)=>paint(target,posed(id,equipment,key,pose,guard),id,yaw,pitch,width,height,scene,inspect);
    let sprite=sprites.get(sk);
    if(!sprite){sprite=surface(sw,sh);if(sprite){drawModel(sprite.getContext('2d'),sw,sh);sprites.set(sk,sprite);pixels+=sw*sh;
        while((pixels>7400000||sprites.size>110)&&sprites.size>1){const first=sprites.keys().next().value,b=sprites.get(first);pixels-=b.width*b.height;sprites.delete(first);}}
    }else{sprites.delete(sk);sprites.set(sk,sprite);}
    ctx.save();ctx.setTransform(1,0,0,1,0,0);ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over';ctx.clearRect(0,0,w,h);if(sprite){ctx.drawImage(sprite,0,bob,w,h);}else{ctx.translate(0,bob);drawModel(ctx,w,h);}ctx.restore();
  }
  globalThis.ArcArt=Object.freeze({draw});
})();
