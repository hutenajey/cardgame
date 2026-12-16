/* Orbit camera. World x runs along each row, z points towards the allied reserve,
   and y is up. Projected coordinates are fractions of the stage, not page pixels. */
(() => {
  'use strict';
  const rad=Math.PI/180, clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
  const views={duel:{yaw:111,pitch:27,zoom:.88},overhead:{yaw:0,pitch:68,zoom:.9},low:{yaw:38,pitch:16,zoom:.98}};
  let state={...views.duel}, width=1000,height=550, reference=1, camera, stage, listener, observer, pending=false,unbind;
  const get=()=>({...state});
  function frame(){return camera||(camera=compose(state));}
  function compose(state){
    const a=(state.yaw%360)*rad,b=state.pitch*rad,cs=Math.cos(a),sn=Math.sin(a),cp=Math.cos(b),sp=Math.sin(b),dist=3.25;
    const desired=.582-(state.pitch-32)*.0011;
    let xMin=0,xMax=0,yMin=0,yMax=0;
    // Reframe the orbit target before limiting focal length. This keeps zoom effective
    // rather than hitting the nearest row's lower margin as soon as the board is tilted.
    for(const x of [-.56,.56])for(const z of [-.77,.77]){
      const d=x*sn+z*cs,q=1-d*cp/dist,xx=(x*cs-z*sn)/q,yy=d*sp/q;
      xMin=Math.min(xMin,xx);xMax=Math.max(xMax,xx);yMin=Math.min(yMin,yy);yMax=Math.max(yMax,yy);
    }
    const room=state.zoom-1,near=Math.max(0,room/.35),loX=.038-near*.029,hiX=1-loX,loY=.128-near*.094,hiY=.932+near*.037;
    const base=Math.min(width*.477,height*.99,width*.924/(xMax-xMin),height*.804/(yMax-yMin));
    // Reserve the outer framing margin for zoom-in instead of clamping every setting
    // past the fitted focal length to the identical image, particularly in overhead view.
    const f=Math.min(base*(1+room*(room<0?1:.72)),width*(hiX-loX)/(xMax-xMin),height*(hiY-loY)/(yMax-yMin));
    const cx=clamp(.5,loX-xMin*f/width,hiX-xMax*f/width),cy=clamp(desired,loY-yMin*f/height,hiY-yMax*f/height);
    return {cs,sn,cp,sp,dist,f,cx,cy};
  }
  function calibrate(){const f=compose(views.duel);reference=f.f/(1-.35*f.cs*f.cp/f.dist);}
  calibrate();
  function project(x,z,y=0){
    const {cs,sn,cp,sp,dist,f,cx,cy}=frame(),r=x*cs-z*sn,d=x*sn+z*cs,depth=d*cp+y*sp,q=1-depth/dist;
    return {x:cx+f*r/(width*q),y:cy+f*(d*sp-y*cp)/(height*q),depth,q};
  }
  // Inverse of a horizontal screen scanline on the plane y=0; used by the stone texture mapper.
  function scanline(y){const {cx,cy,f,sp,cp,dist}=frame(),v=(y-cy)*height/f,d=v/(sp+v*cp/dist);return {d,cx,span:f/(width*(1-d*cp/dist))};}
  function slot(side,index,back=false){
    const u=(index-1)*.56,v=(side?-1:1)*(back?.77:.35),p=project(u,v),f=frame().f;
    // Relative to a figure at the center of the near row in the default duel view.
    return {...p,u,v,scale:f/(reference*p.q)};
  }
  // Entrance paths are authored towards the opposing row in board units, not viewport pixels.
  // The contact frame is always the slot origin; the remaining motion is a small recovery.
  function entrance(id,progress,contact){
    const t=clamp(progress,0,1),land=clamp(contact,.05,.95),p=Math.min(1,t/land),r=1-p;
    const arc=Math.sin(Math.PI*p),settle=Math.sin(Math.PI*Math.max(0,(t-land)/(1-land)))*(1-t);
    let u=0,v=0,y=0,roll=0,scale=1,buried=false;
    switch(id){
      case 'dragon': u=-.54*r*r;v=.75*r;y=.94*r*r+.27*arc;roll=-18*r+7*arc;scale=1-.48*r;break;
      case 'phoenix': u=-.52*r*Math.cos(p*Math.PI*1.7);v=.42*r+.26*arc;y=.70*r+.21*arc;roll=28*r*Math.sin(2*Math.PI*p)-10*r;scale=1-.40*r;break;
      case 'golem': y=-.48*r*r;u=.015*Math.sin(7*Math.PI*p)*r;scale=1-.06*r;buried=true;break;
      case 'serpent': u=.085*Math.sin(2*Math.PI*p)*r;y=-.45*r*r+.09*arc;roll=9*arc;buried=true;break;
      case 'knight': v=.35*r;u=-.10*r;y=.052*Math.abs(Math.sin(2*Math.PI*p))*r;roll=-7*r+4*arc;scale=1-.12*r;break;
      case 'wolf': v=.65*r;u=-.26*r;y=.27*arc;roll=13*arc-9*r;scale=1-.20*r;break;
      case 'oracle': {const a=p*Math.PI*1.6;u=.20*r*Math.cos(a);v=.22*r*Math.sin(a);y=.37*r;roll=-12*r;scale=1-.64*r;break;}
      case 'bastion': u=.19*r*r;y=-.39*r;roll=15*r*r;scale=1-.16*r*r;buried=true;break;
      case 'manta': u=-.46*r;v=-.22*r+.15*arc;y=.19*r+.19*arc;roll=-33*arc;scale=1-.29*r;break;
      case 'raptor': u=.33*r;v=.56*r*r;y=1.02*r*r;roll=31*r-11*arc;scale=1-.43*r;break;
      case 'lynx': u=.42*r;v=.43*r;y=.20*Math.abs(Math.sin(p*Math.PI*2))*(1-.35*p);roll=-8*r-10*arc;scale=1-.25*r;break;
      case 'wyrm': u=.44*Math.sin(Math.PI*2.5*p)*r;v=.32*r;y=.87*r;roll=-26*r*Math.cos(Math.PI*2.5*p);scale=1-.38*r;break;
      case 'chimera': u=-.55*r+.12*arc;v=.40*r*r;y=.46*r+.32*arc;roll=-24*r+12*arc;scale=1-.46*r;break;
      case 'hierophant': u=0;v=-.08*r;y=.48*r*r;roll=0;scale=1-.52*r*r;break;
    }
    if(t>land){y=(id==='phoenix'?.085:id==='wolf'?.047:.025)*settle;roll=(id==='knight'?9:-6)*settle;}
    return {u,v,y,roll,scale,buried,alpha:Math.min(1,p*(buried?7:5))};
  }
  // Sculptures face local -X. Allies face -Z, opponents +Z. Pitch is absolute elevation.
  function model(side){return {yaw:((state.yaw%360)+(side?-90:90))*rad,pitch:state.pitch*rad};}
  // Shared by DOM pieces and the FX layer's temporary material models. Both use the same foot origin.
  function footprint(side,i,back=false){
    const p=slot(side,i,back),unit=frame().f/p.q,boost=clamp(.75+width/1200,1,1.24);
    return {...p,unit,w:unit*(back?.24:.67*boost),h:unit*(back?.19:.52*boost),foot:.91-.39*frame().sp};
  }
  function layout(b,side,i,back=false){
    if(!b)return;
    const p=footprint(side,i,back),{unit,w,h}=p,s=b.style;
    s.left=(p.x*100)+'%';s.top=(p.y*100)+'%';s.width=w+'px';s.height=h+'px';s.zIndex=String(Math.round(1000+p.depth*310));
    const figure=b.querySelector('canvas');if(figure)figure.style.top=((1-p.foot)*100)+'%';
    const base=b.querySelector('.base');if(!base)return p;
    // True planar homography. CSS paints the border, selected glow and card back on the
    // very same world plane as the canvas platform, even when viewed from its opposite edge.
    const rw=back?.214:.313,rh=back?.195:.254,bw=Math.max(1,rw*unit),bh=Math.max(1,rh*unit);
    const point=(x,z)=>{const a=project(x,z,.004);return [(a.x-p.x)*width*a.q,(a.y-p.y)*height*a.q,a.q];};
    const a=point(p.u-rw/2,p.v-rh/2),r=point(p.u+rw/2,p.v-rh/2),d=point(p.u-rw/2,p.v+rh/2);
    const col=(n,x,div)=>(n[x]-a[x])/div;
    const m=[col(r,0,bw),col(r,1,bw),0,col(r,2,bw),col(d,0,bh),col(d,1,bh),0,col(d,2,bh),0,0,1,0,a[0],a[1],0,a[2]];
    Object.assign(base.style,{left:'50%',top:'100%',bottom:'auto',width:bw+'px',height:bh+'px',transformOrigin:'0 0',transform:'matrix3d('+m.join(',')+')'});
    return p;
  }
  function changed(){camera=null;if(!listener||pending)return;pending=true;requestAnimationFrame(()=>{pending=false;if(listener)listener(get());});}
  function set(opts={}){
    const n={...state};for(const k of ['yaw','pitch','zoom'])if(Number.isFinite(opts[k]))n[k]=opts[k];
    n.pitch=clamp(n.pitch,12,76);n.zoom=clamp(n.zoom,.75,1.35);
    if(n.yaw!==state.yaw||n.pitch!==state.pitch||n.zoom!==state.zoom){state=n;changed();}return get();
  }
  function preset(name='duel'){return set(Object.prototype.hasOwnProperty.call(views,name)?views[name]:views.duel);}
  function resize(w=stage?.clientWidth,h=stage?.clientHeight){if(w>0&&h>0&&(w!==width||h!==height)){width=w;height=h;calibrate();changed();}}
  function bind(el,fn){
    unbind?.();stage=el;listener=fn;if(!el)return;
    const pts=new Map(),win=el.ownerDocument.defaultView,rem=[];
    let dragging=false,blockClick=false,sep=0;
    const on=(node,type,f,opts)=>{node.addEventListener(type,f,opts);rem.push(()=>node.removeEventListener(type,f,opts));};
    const dist=()=>{const [a,b]=pts.values();return Math.hypot(a.x-b.x,a.y-b.y);};
    const capture=id=>{try{el.setPointerCapture(id);}catch{/* pointer may already have ended */}};
    const ignore=e=>e.target?.closest?.('input,select,textarea,a,button:not(.zone),[data-camera-ui]');
    on(el,'pointerdown',e=>{
      if(ignore(e)||(e.pointerType==='mouse'&&e.button!==0)||pts.size>=2)return;
      if(!pts.size){blockClick=false;dragging=false;}
      pts.set(e.pointerId,{x:e.clientX,y:e.clientY,sx:e.clientX,sy:e.clientY});
      if(pts.size===2){sep=dist();dragging=blockClick=true;for(const id of pts.keys())capture(id);}
    },true);
    on(win,'pointermove',e=>{
      const p=pts.get(e.pointerId);if(!p)return;
      if(!dragging&&Math.hypot(e.clientX-p.sx,e.clientY-p.sy)<5)return;
      const dx=e.clientX-p.x,dy=e.clientY-p.y;p.x=e.clientX;p.y=e.clientY;
      if(!dragging){dragging=blockClick=true;capture(e.pointerId);}
      if(pts.size===2){const now=dist();if(sep>1&&now>1)set({zoom:state.zoom*now/sep});sep=now;}
      else set({yaw:state.yaw-dx*165/Math.max(280,width),pitch:state.pitch+dy*86/Math.max(220,height)});
      if(e.cancelable)e.preventDefault();
    },{capture:true,passive:false});
    const end=e=>{if(!pts.delete(e.pointerId))return;if(!pts.size)dragging=false;};
    on(win,'pointerup',end,true);on(win,'pointercancel',end,true);on(win,'blur',()=>{pts.clear();dragging=false;});
    on(el,'click',e=>{if(blockClick&&e.detail!==0&&!ignore(e)){e.preventDefault();e.stopImmediatePropagation();blockClick=false;}},true);
    on(el,'wheel',e=>{if(ignore(e))return;e.preventDefault();const delta=e.deltaY*(e.deltaMode===1?16:e.deltaMode===2?height:1);set({zoom:state.zoom*Math.exp(-clamp(delta,-250,250)*.0018)});},{passive:false});
    const originalTouch=el.style.touchAction;el.style.touchAction='none';
    resize();if(typeof ResizeObserver==='function'){observer=new ResizeObserver(()=>resize());observer.observe(el);}changed();
    unbind=()=>{rem.forEach(f=>f());observer?.disconnect();el.style.touchAction=originalTouch;listener=null;observer=null;unbind=null;};
  }
  globalThis.ArenaCamera=Object.freeze({project,scanline,slot,footprint,model,layout,entrance,get,set,preset,resize,bind});
})();
