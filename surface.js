/* Single offscreen character studio. Renders transparent sprites; card prints and the board stay in 2D. */
(() => {
  'use strict';
  const vertex=`#version 300 es
  precision highp float;
  layout(location=0) in vec3 pos; layout(location=1) in vec3 normal;
  layout(location=2) in vec3 bindPos; layout(location=3) in vec3 color;
  layout(location=4) in vec4 properties;
  uniform mat3 basis, lampBasis; uniform vec4 frame; uniform vec4 volume;
  out vec3 n; out vec3 local; out vec3 world; out vec3 pigment; out vec3 lightPos; out vec4 mat;
  void main(){vec3 p=basis*pos;gl_Position=vec4(p.xy*frame.xy+frame.zw,-p.z*.065,1.);
    n=normal; local=bindPos; world=pos; pigment=color; mat=properties;
    lightPos=(lampBasis*(pos-volume.xyz))*volume.w*vec3(.5,.5,-.5)+.5;}`;
  const depthVertex=`#version 300 es
  precision highp float;layout(location=0) in vec3 pos; uniform mat3 lampBasis; uniform vec4 volume;
  void main(){gl_Position=vec4(lampBasis*(pos-volume.xyz)*volume.w*vec3(1.,1.,-1.),1.);}`;
  const emptyFragment=`#version 300 es
  precision highp float;void main(){}`;
  const fragment=`#version 300 es
  precision highp float;
  in vec3 n;in vec3 local;in vec3 world;in vec3 pigment;in vec3 lightPos;in vec4 mat;
  uniform vec3 eye,key,rimLight;uniform sampler2D shadowMap;out vec4 result;
  float hash(vec2 p){vec3 a=fract(vec3(p.xyx)*.1031);a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);}
  float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
  // Features are evaluated in bind space. A guard transition cannot slide the scales across the skin.
  vec2 relief(vec2 uv,float typ){float low=noise(uv*3.6),fine=noise(uv*36.);float value=.5,h=.0;
    if(typ<.5){value=.38+.28*low+.24*fine;h=(fine-.5)*.0009;}
    else if(typ<1.5){float brush=noise(uv*vec2(11.,126.));value=.33+.35*low+.3*brush;h=(brush-.5)*.00055;}
    else if(typ<2.5){vec2 q=uv*vec2(9.,12.);q.x+=.5*mod(floor(q.y),2.);vec2 f=fract(q);float arc=f.y-.26-.50*sqrt(max(0.,1.-pow(2.*f.x-1.,2.)));float seam=smoothstep(.015,.095,abs(arc));value=.16+.64*seam+.13*low;h=(.62*seam+.27*f.y)*.007;}
    else if(typ<3.5){vec2 p=vec2(uv.x,uv.y+.22*uv.x+.028*sin(uv.x*12.));float lock=noise(p*vec2(5.,46.)),hair=noise(p*vec2(14.,134.));value=.19+.39*lock+.29*hair+.14*low;h=(.71*lock+.29*hair)*.0045;}
    else if(typ<4.5){vec2 weave=sin(uv*345.);float thread=weave.x*weave.y;value=.44+.12*thread+.18*low;h=thread*.00065;}
    else if(typ<5.5){float vane=noise(vec2(uv.x*14.,(uv.y+.28*uv.x+.035*sin(uv.x*9.))*98.));value=.29+.42*vane+.19*low;h=vane*.003;}
    else if(typ<6.5){float vein=smoothstep(.04,.21,abs(noise(uv*8.+2.*low)-.48));value=.15+.32*vein+.29*low+.20*fine;h=(vein*.55+low*.75+fine*.26)*.012;}
    else if(typ<7.5){value=.42+.38*low;h=.001*low;}
    else{float tendon=abs(sin(uv.x*44.+4.*sin(uv.y*13.)+2.*low));value=.32+.36*low+.16*tendon;h=(low+.17*tendon)*.003;}
    return vec2(value,h);}
  float visibility(float nl){if(any(lessThan(lightPos,vec3(.003)))||any(greaterThan(lightPos,vec3(.997))))return 1.;float z=lightPos.z-max(.00115,.0029*(1.-nl));float lit=0.;vec2 tex=1./vec2(textureSize(shadowMap,0));
    for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++)lit+=step(z,texture(shadowMap,lightPos.xy+vec2(i,j)*tex*1.3).r);return .31+.69*(lit/9.);}
  void main(){vec3 N=normalize(n);if(dot(N,eye)<0.)N=-N; float typ=mat.x,rough=mat.y,emission=mat.z;
    vec3 weights=pow(abs(N),vec3(4.));weights/=max(.001,weights.x+weights.y+weights.z);
    vec2 reliefs=weights.x*relief(local.zy,typ)+weights.y*relief(local.xz,typ)+weights.z*relief(local.xy,typ);
    float pixel=max(length(dFdx(local)),length(dFdy(local)));float detail=1.-smoothstep(.017,.061,pixel);
    vec3 dx=dFdx(world),dy=dFdy(world),sx=cross(dy,N),sy=cross(N,dx);float det=dot(dx,sx);
    vec3 bump=(sx*dFdx(reliefs.y)+sy*dFdy(reliefs.y))*sign(det)/max(abs(det),.0000001);
    N=normalize(N-clamp(bump,vec3(-.3),vec3(.3))*detail);
    vec3 V=eye,L=key,H=normalize(V+L);float metal=1.-step(.32,abs(typ-1.));float crystal=1.-step(.32,abs(typ-7.));
    float nl=max(0.,dot(N,L)),nv=max(.045,dot(N,V)),nh=max(0.,dot(N,H)),vh=max(0.,dot(V,H));float sh=visibility(nl);
    vec3 base=pow(max(pigment,vec3(.012)),vec3(2.2))*(1.+(reliefs.x-.53)*(.15+.38*detail));
    float ao=mix(.74,1.,mat.w),sky=.5+.5*N.y;
    vec3 hemi=mix(vec3(.16,.15,.17),vec3(.47,.58,.69),sky);
    vec3 F0=mix(vec3(.039+.055*crystal),base,metal*.84);float a=max(.055,rough*rough),a2=a*a;
    float den=nh*nh*(a2-1.)+1.,D=a2/(3.14159*den*den+.0001),k=(rough+1.)*(rough+1.)*.125;
    float G=nv/(nv*(1.-k)+k)*nl/(nl*(1.-k)+k+.0001);vec3 F=F0+(1.-F0)*pow(1.-vh,5.);
    vec3 direct=base*(1.-metal*.74)*nl+min(vec3(3.),D*G*F/(4.*nv+.001));
    vec3 refl=reflect(-V,N);float softBox=smoothstep(.16,.75,refl.y)*(.44+.56*smoothstep(-.6,.58,refl.x));
    float strip=exp(-pow((dot(refl,normalize(vec3(-.73,.35,.51)))-.73)/(rough*.36+.055),2.));
    vec3 env=mix(vec3(.067,.09,.105),vec3(.79,.89,1.),softBox)+strip*vec3(.72,.59,.35);
    vec3 col=base*hemi*ao*(1.-metal*.53)+direct*vec3(1.70,1.53,1.32)*sh+env*F0*(.19+metal*.94+crystal*.75)*ao;
    float edge=pow(1.-nv,2.7)*smoothstep(-.25,.78,dot(N,rimLight));col+=vec3(.33,.51,.61)*edge*(.24+.55*metal+.59*crystal);
    if(typ>7.5)col+=base*vec3(.51,.36,.21)*max(0.,-dot(N,L))*.6;
    col+=base*emission*.83;col*=1.16;col=col/(vec3(1.)+.32*col);result=vec4(pow(max(col,vec3(0.)),vec3(1./2.2)),1.);}`;

  const names=items=>new Set(items.split(' '));
  const scales=names('dragon serpent wyrm manta'),fur=names('wolf lynx chimera'),birds=names('raptor phoenix'),robes=names('knight hierophant oracle');
  const gems=names('core eye icefire aurora volt aqua topaz amethyst sapphire glacial'),jewels=names('gold bronze gilt copper solarGold steel rimeIron'),darkStone=names('black obsidian slate amethyst lilac');
  function profile(id,material,normalY){
    const n=material.name||'',bodyFur=fur.has(id)&&!jewels.has(n)&&!material.lit;
    if(material.lit||n==='ink'&&scales.has(id))return [7,.19,material.lit?.77:0];
    if(bodyFur)return [3,.80,0];
    if(jewels.has(n)||material.metal&&!(birds.has(id)||scales.has(id)))return [1,n==='bronze'||n==='rimeIron'?.37:.25,0];
    if(n==='membrane'||n==='wingFilm'||/membrane|patag/i.test(n))return [8,.57,0];
    if(n==='feather'||birds.has(id))return [5,.49,0];
    if((id==='golem'||id==='bastion')&&!gems.has(n)||darkStone.has(n))return [6,.66,0];
    if(gems.has(n))return [7,.22,0];
    if(scales.has(id))return [2,.39,0];
    if(robes.has(id))return [4,.78,0];
    return [0,.48,0];
  }
  const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
  const norm=a=>{const d=Math.hypot(...a)||1;return a.map(x=>x/d);};
  const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
  const basis=(r,u,v)=>[r[0],u[0],v[0],r[1],u[1],v[1],r[2],u[2],v[2]];
  const stride=16,shadowSize=512,planCache=new WeakMap();
  function compileMesh(mesh,id){
    const rest=mesh.rest||mesh;let plan=planCache.get(rest);
    if(!plan){const adjacent=Array.from({length:rest.v.length},()=>[]),data=[],corner=[],weights=[],nearby=new Map();
      let min=[Infinity,Infinity,Infinity],max=[-Infinity,-Infinity,-Infinity];
      const cell=(x,y,z)=>((x+128)*512+y+128)*512+z+128;
      for(const p of rest.v){for(let k=0;k<3;k++){min[k]=Math.min(min[k],p[k]);max[k]=Math.max(max[k],p[k]);}const b=p.map(x=>Math.floor(x*4));nearby.set(cell(...b),1);}
      rest.f.forEach((f,i)=>{for(const v of f.ix)adjacent[v].push(i);});
      const ambient=rest.v.map(p=>{const [x,y,z]=p.map(v=>Math.floor(v*4));let blocked=0;for(const [a,b,c] of [[1,1,0],[-1,1,0],[0,1,1],[0,1,-1],[0,2,0],[1,2,1],[-1,2,-1]])blocked+=nearby.get(cell(x+a,y+b,z+c))||0;return 1-blocked/8;});
      for(let i=0;i<rest.f.length;i++){
        const f=rest.f[i],material=f.m,pr=profile(id,material,f.n[1]);let rough=pr[1],threshold=pr[0]===6?.71:pr[0]===1?.49:.24;
        const cs=f.ix.map(v=>{const refs=adjacent[v].filter(j=>dot(rest.f[j].n,f.n)>threshold),c=corner.length;corner.push(v);weights.push(refs);return c;});
        for(let j=1;j+1<cs.length;j++){const inds=f.flip?[0,j+1,j]:[0,j,j+1];for(const j0 of inds){const v=f.ix[j0],p=rest.v[v],rgb=material.rgb;data.push(cs[j0],p[0],p[1],p[2],rgb[0]/255,rgb[1]/255,rgb[2]/255,pr[0],rough,pr[2],ambient[v]);}}
      }
      plan={corner,weights,static:Float32Array.from(data)};planCache.set(rest,plan);
    }
    const s=plan.static,count=s.length/11,out=new Float32Array(count*stride),normals=new Float32Array(plan.corner.length*3);
    for(let j=0;j<plan.weights.length;j++){let x=0,y=0,z=0;for(const f of plan.weights[j]){const n=mesh.f[f].n;x+=n[0];y+=n[1];z+=n[2];}const scale=1/(Math.hypot(x,y,z)||1);normals[j*3]=x*scale;normals[j*3+1]=y*scale;normals[j*3+2]=z*scale;}
    let radius=0;const lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];
    for(const p of mesh.v)for(let k=0;k<3;k++){lo[k]=Math.min(lo[k],p[k]);hi[k]=Math.max(hi[k],p[k]);}
    const center=lo.map((v,k)=>(v+hi[k])*.5);for(const p of mesh.v)radius=Math.max(radius,(p[0]-center[0])**2+(p[1]-center[1])**2+(p[2]-center[2])**2);
    for(let i=0,o=0;i<s.length;i+=11,o+=stride){const c=s[i],v=mesh.v[plan.corner[c]];out[o]=v[0];out[o+1]=v[1];out[o+2]=v[2];for(let j=0;j<3;j++)out[o+3+j]=normals[3*c+j];for(let j=1;j<11;j++)out[o+j+5]=s[i+j];}
    return {out,count,volume:[...center,.96/(Math.sqrt(radius)||1)]};
  }
  let studio,disabled=false;
  function createStudio(){
    if(typeof document==='undefined')return null;const canvas=document.createElement('canvas');canvas.width=canvas.height=4;
    const gl=canvas.getContext('webgl2',{alpha:true,antialias:true,depth:true,stencil:false,preserveDrawingBuffer:false,premultipliedAlpha:true,powerPreference:'default'});if(!gl)return null;
    const shader=(kind,src)=>{const sh=gl.createShader(kind);gl.shaderSource(sh,src);gl.compileShader(sh);if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(sh));return sh;};
    const link=(vs,fs,uniforms)=>{const p=gl.createProgram(),v=shader(gl.VERTEX_SHADER,vs),f=shader(gl.FRAGMENT_SHADER,fs);gl.attachShader(p,v);gl.attachShader(p,f);gl.linkProgram(p);gl.deleteShader(v);gl.deleteShader(f);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));const u={};for(const name of uniforms.split(' '))u[name]=gl.getUniformLocation(p,name);return {p,u};};
    const lit=link(vertex,fragment,'basis frame lampBasis volume eye key rimLight shadowMap'),shadow=link(depthVertex,emptyFragment,'lampBasis volume');
    const map=gl.createTexture(),fbo=gl.createFramebuffer();gl.bindTexture(gl.TEXTURE_2D,map);gl.texImage2D(gl.TEXTURE_2D,0,gl.DEPTH_COMPONENT16,shadowSize,shadowSize,0,gl.DEPTH_COMPONENT,gl.UNSIGNED_SHORT,null);
    for(const [s,v] of [[gl.TEXTURE_MIN_FILTER,gl.NEAREST],[gl.TEXTURE_MAG_FILTER,gl.NEAREST],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,s,v);
    gl.bindFramebuffer(gl.FRAMEBUFFER,fbo);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.TEXTURE_2D,map,0);gl.drawBuffers([gl.NONE]);gl.readBuffer(gl.NONE);if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)throw Error('depth target');gl.bindFramebuffer(gl.FRAMEBUFFER,null);
    gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);gl.clearColor(0,0,0,0);
    canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();disabled=true;studio=null;});canvas.addEventListener('webglcontextrestored',()=>{disabled=false;});
    return {gl,canvas,lit,shadow,map,fbo,meshes:new Map(),bytes:0};
  }
  function upload(s,mesh,id){let b=s.meshes.get(mesh);if(b){s.meshes.delete(mesh);s.meshes.set(mesh,b);return b;}
    const {gl}=s,{out,count,volume}=compileMesh(mesh,id),buf=gl.createBuffer(),vao=gl.createVertexArray();gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,buf);gl.bufferData(gl.ARRAY_BUFFER,out,gl.STATIC_DRAW);
    for(const [slot,n,offset] of [[0,3,0],[1,3,3],[2,3,6],[3,3,9],[4,4,12]]){gl.enableVertexAttribArray(slot);gl.vertexAttribPointer(slot,n,gl.FLOAT,false,stride*4,offset*4);}
    b={buf,vao,volume,count,bytes:out.byteLength};s.meshes.set(mesh,b);s.bytes+=b.bytes;
    while((s.bytes>24*1024*1024||s.meshes.size>24)&&s.meshes.size>1){const [k,old]=s.meshes.entries().next().value;s.meshes.delete(k);s.bytes-=old.bytes;gl.deleteVertexArray(old.vao);gl.deleteBuffer(old.buf);}return b;
  }
  function paint(ctx,mesh,id,{w,h,ox,oy,scl,right,up,view}){
    if(disabled)return false;
    try{if(!studio){studio=createStudio();if(!studio){disabled=true;return false;}}const s=studio,{gl,canvas,lit,shadow}=s;if(gl.isContextLost())return false;
      const b=upload(s,mesh,id);if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;}
      const light=norm(view.map((v,j)=>.62*v-.54*right[j]+(j===1?.96:0))),lr=norm(cross([0,1,0],light)),lu=cross(light,lr),lamp=basis(lr,lu,light);
      gl.bindVertexArray(b.vao);gl.bindTexture(gl.TEXTURE_2D,null);gl.bindFramebuffer(gl.FRAMEBUFFER,s.fbo);gl.viewport(0,0,shadowSize,shadowSize);gl.clear(gl.DEPTH_BUFFER_BIT);gl.useProgram(shadow.p);gl.uniformMatrix3fv(shadow.u.lampBasis,false,lamp);gl.uniform4fv(shadow.u.volume,b.volume);gl.drawArrays(gl.TRIANGLES,0,b.count);
      gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,w,h);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.useProgram(lit.p);gl.uniformMatrix3fv(lit.u.basis,false,basis(right,up,view));gl.uniform4f(lit.u.frame,2*scl/w,2*scl/h,2*ox/w-1,1-2*oy/h);gl.uniform3fv(lit.u.eye,view);gl.uniform3fv(lit.u.key,light);gl.uniform3fv(lit.u.rimLight,norm(view.map((v,j)=>-.73*v+.65*right[j]+(j===1?.36:0))));gl.uniformMatrix3fv(lit.u.lampBasis,false,lamp);gl.uniform4fv(lit.u.volume,b.volume);gl.bindTexture(gl.TEXTURE_2D,s.map);gl.uniform1i(lit.u.shadowMap,0);gl.drawArrays(gl.TRIANGLES,0,b.count);ctx.drawImage(canvas,0,0);return true;
    }catch(error){disabled=true;console.warn('模型已改用 Canvas 着色：',error.message);return false;}
  }
  globalThis.ArcSurface=Object.freeze({paint});
})();
