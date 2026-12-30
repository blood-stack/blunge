import type { Bridge } from './wasm'

const vertex = `#version 300 es
layout(location=0) in vec3 point;
layout(location=1) in vec3 normal;
layout(location=2) in vec4 center;
layout(location=3) in vec4 size;
layout(location=4) in vec4 angles;
layout(location=5) in vec4 tint;
uniform vec3 eye;
uniform vec4 aim;
uniform vec4 lens;
out vec3 world, n, ray;
flat out vec4 color;
flat out float matId, opacity;

mat2 turn(float a){
  float c=cos(a), s=sin(a);
  return mat2(c,s,-s,c);
}
vec3 rotate(vec3 p){
  p.yz=turn(angles.x)*p.yz;
  p.zx=turn(angles.y)*p.zx;
  p.xy=turn(angles.z)*p.xy;
  return p;
}
void main(){
  world=center.xyz+rotate(point*size.xyz);
  n=rotate(normal/max(size.xyz,vec3(.0001)));
  color=tint;
  matId=size.w;
  opacity=angles.w;
  bool blade=matId==5.;
  ray=blade ? world : world-eye;
  vec3 p=ray;
  if(!blade){
    p.zx=mat2(aim.x,aim.y,-aim.y,aim.x)*p.zx;
    p.yz=mat2(aim.z,-aim.w,aim.w,aim.z)*p.yz;
  }
  float d=-p.z;
  vec2 xy=p.xy*lens.xy+lens.zw*d;
  if(blade) xy.x*=min(1.,lens.y/lens.x);
  gl_Position=vec4(xy,blade ? -.99*d+.005*d*d : 1.0005*d-.08,d);
}`

const fragment = `#version 300 es
precision highp float;
in vec3 world, n, ray;
flat in vec4 color;
flat in float matId, opacity;
uniform vec4 fx;
uniform float pulse;
out vec4 pixel;
void main(){
  vec2 uv=gl_FragCoord.xy*fx.xy-1.;
  float edge=dot(uv,uv);
  if(opacity<1. && fract(dot(gl_FragCoord.xy,vec2(.75488,.56984)))>opacity) discard;
  vec3 N=normalize(n);
  float facing=abs(dot(N,normalize(ray)));
  float rim=pow(1.-min(facing,1.),3.);
  float key=max(0.,dot(N,vec3(-.52,.81,.27)));
  float distanceToEye=length(ray);
  vec3 rgb=color.rgb*(.29+.81*key+color.w)+vec3(.06,.11,.17)*rim;
  if(matId==6.){
    vec3 dir=normalize(ray);
    float sun=length(dir-normalize(vec3(0.,.4,-1.)));
    float halo=exp(-6.*sun);
    rgb=mix(vec3(.32,.17,.24),vec3(.04,.055,.10),smoothstep(.05,.62,dir.y));
    rgb+=vec3(1.,.11,.12)*(halo*.6+.56*exp(-115.*abs(sun-.107)));
    rgb=mix(rgb,vec3(.085,.035,.065),1.-smoothstep(.099,.106,sun));
    float band=floor(dir.y*140.);
    rgb+=vec3(.03,.015,.02)*sin(band*87.)*halo;
  }else if(matId==1.){
    vec3 axis=abs(N);
    vec2 grid=(axis.y>.6 ? world.xz : axis.x>.6 ? world.zy : world.xy)*.5;
    vec2 width=max(fwidth(grid),vec2(.0001));
    vec2 line=abs(fract(grid-.5)-.5)/width;
    float stroke=1.-smoothstep(.1,1.05,min(line.x,line.y));
    rgb+=vec3(.14,.21,.29)*stroke*max(0.,1.-distanceToEye/35.);
    rgb*=.68+.32*smoothstep(0.,3.,world.y);
    if(axis.y>.96 && world.y<.01){
      float stripe=abs(abs(world.x)-3.9);
      rgb+=vec3(.34,.012,.035)*exp(-3.6*stripe);
      rgb+=vec3(.8,.01,.04)*(1.-smoothstep(.02,.03+fwidth(stripe),stripe))*step(.12,fract(world.z*.25));
    }
  }else if(matId==2. || matId==4.){
    float hot=clamp(.22+key*.49+rim*.36+color.w*.16,0.,1.);
    rgb=color.g>.2 ? mix(vec3(.98,.25,.015),vec3(1.,.87,.27),hot)
                    : vec3(1.,.02,.11);
    rgb+=vec3(.0,.12,.29)*smoothstep(.8,1.,hot);
  }else if(matId==5.){
    rgb=color.w<.7 ? vec3(.31,.014,.055)+rim*vec3(.6,.03,.09)
                    : vec3(1.,.025,.14)+vec3(.1,.46,.35)*max(0.,color.w-1.);
  }
  vec3 fog=mix(vec3(.08,.10,.155),vec3(.23,.12,.17),smoothstep(4.,24.,world.y));
  float haze=smoothstep(8.,66.,distanceToEye);
  if(matId!=6.) rgb=mix(rgb,fog,haze*(matId==2.?.4:.90));
  rgb*=1.-.28*smoothstep(.22,1.8,edge);
  if(fx.z>0. && edge>.36){
    float sector=floor(atan(uv.y,uv.x)*151.);
    float seed=fract(sin(sector*12.71)*437.6);
    float dash=fract(length(uv)*.58+seed-fx.w*3.);
    rgb+=vec3(.85,.12,.19)*fx.z*smoothstep(.36,1.5,edge)
         *step(.87,seed)*smoothstep(.77,1.,dash);
  }
  pixel=vec4(rgb+vec3(.23,.04,.065)*pulse*(.3+edge),1.);
}`

function setup(gl:WebGL2RenderingContext,b:Bridge) {
  const program=gl.createProgram()!
  function attach(type:number,source:string) {
    const shader=gl.createShader(type)!
    gl.shaderSource(shader,source)
    gl.compileShader(shader)
    if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))
      throw Error(gl.getShaderInfoLog(shader) || 'Shader compilation failed')
    gl.attachShader(program,shader)
    gl.deleteShader(shader)
  }
  attach(gl.VERTEX_SHADER,vertex)
  attach(gl.FRAGMENT_SHADER,fragment)
  gl.linkProgram(program)
  if(!gl.getProgramParameter(program,gl.LINK_STATUS))
    throw Error(gl.getProgramInfoLog(program) || 'Shader link failed')
  gl.useProgram(program)
  gl.enable(gl.DEPTH_TEST)
  gl.clearColor(11/255,12/255,16/255,1)
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer())
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,b.indices,gl.STATIC_DRAW)
  gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer())
  gl.bufferData(gl.ARRAY_BUFFER,b.vertices,gl.STATIC_DRAW)
  for(let i=0;i<6;i++) gl.enableVertexAttribArray(i)
  for(let i=0;i<2;i++) gl.vertexAttribPointer(i,3,gl.FLOAT,false,24,i*12)
  gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer())
  gl.bufferData(gl.ARRAY_BUFFER,b.instances.byteLength,gl.DYNAMIC_DRAW)
  for(let i=2;i<6;i++) gl.vertexAttribDivisor(i,1)
  const uniform=(name:string)=>gl.getUniformLocation(program,name)
  return {eye:uniform('eye'),aim:uniform('aim'),lens:uniform('lens'),fx:uniform('fx'),pulse:uniform('pulse')}
}

export function createRenderer(canvas:HTMLCanvasElement,b:Bridge) {
  const gl=canvas.getContext('webgl2',{alpha:false,antialias:true})
  if(!gl) throw Error('Blunge requires WebGL2')
  let u=setup(gl,b)
  let lost=false, calls=0, scale=1, elapsed=0, frames=0
  let w=1,h=1,c=1,s=0,cp=1,sp=0,f=1,dx=0,dy=0
  const target:[number,number]=[0,0]
  canvas.addEventListener('webglcontextlost',e=>{
    e.preventDefault()
    lost=true
    calls=0
  })
  canvas.addEventListener('webglcontextrestored',()=>{
    u=setup(gl,b)
    lost=false
  })
  return {
    get calls(){return calls},
    get lost(){return lost},
    get scale(){return scale},
    project(x:number,y:number,z:number) {
      x-=b.hud[0]; y-=b.hud[1]; z-=b.hud[2]
      const forward=s*x-c*z
      const depth=cp*forward+sp*y
      if(depth<=.04) return null
      target[0]=.5*(w*(1+dx)+h*f*(c*x+s*z)/depth)
      target[1]=.5*h*(1-dy-f*(cp*y-sp*forward)/depth)
      return target
    },
    draw(ms:number,dpr:number,reduced:boolean) {
      if(lost) return
      elapsed+=ms
      if(++frames===30){
        if(elapsed>30*16.8) scale=scale===1?.85:.7
        else if(elapsed<30*13) scale=scale===.7?.85:1
        elapsed=frames=0
      }
      w=canvas.clientWidth || 1
      h=canvas.clientHeight || 1
      const ratio=Math.min(2,dpr || Math.min(devicePixelRatio,1.75))*scale
      const width=Math.round(w*ratio), height=Math.round(h*ratio)
      if(canvas.width!==width) canvas.width=width
      if(canvas.height!==height) canvas.height=height
      gl.viewport(0,0,width,height)
      gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT)
      const a=b.hud
      c=Math.cos(a[3]); s=Math.sin(a[3])
      cp=Math.cos(a[4]); sp=Math.sin(a[4])
      const speed=reduced?0:Math.min(a[5]/64,1)
      f=1/(.67+.23*speed-(reduced?0:.055*a[6]))
      dx=reduced?0:a[29]*a[20]*.022
      dy=reduced?0:a[20]*.013
      gl.uniform3f(u.eye,a[0],a[1],a[2])
      gl.uniform4f(u.aim,c,s,cp,sp)
      gl.uniform4f(u.lens,f*h/w,f,dx,dy)
      gl.uniform4f(u.fx,2/width,2/height,speed,a[25])
      gl.uniform1f(u.pulse,reduced?0:a[20])
      const count=b.header[11]
      if(count) gl.bufferSubData(gl.ARRAY_BUFFER,0,b.instances,0,count*16)
      calls=0
      let i=0
      for(let mesh=0;mesh<4;mesh++){
        const start=i
        while(i<count && b.instances[i*16+3]===mesh) i++
        if(i===start) continue
        for(let j=0;j<4;j++) gl.vertexAttribPointer(j+2,4,gl.FLOAT,false,64,start*64+j*16)
        gl.drawElementsInstanced(gl.TRIANGLES,b.groups[mesh*2+1],gl.UNSIGNED_INT,b.groups[mesh*2]*4,i-start)
        calls++
      }
    }
  }
}
