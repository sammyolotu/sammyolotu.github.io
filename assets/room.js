// The living workshop: a small WebGL scene over the painted room.
// Coordinates below are pixels in the 2736 x 1462 artwork.
(() => {
  const stage = document.querySelector('.stage'), canvas = document.querySelector('.stage canvas');
  const room = window.room = {
    moving: true, open: false, hover: [0, 0, 0, 0], spot: [0, 0, 0], target: { hover: [0, 0, 0, 0], spot: 0, x: 0, y: 0 },
    wake() {}, start: 0, ready: false
  };
  const gl = canvas.getContext('webgl', { alpha: false, antialias: false, powerPreference: 'low-power' });
  if (!gl) return;

  const VS = `attribute vec2 a;varying vec2 v;void main(){v=vec2(a.x*.5+.5,.5-a.y*.5);gl_Position=vec4(a,0.,1.);}`;
  const FS = `precision highp float;
varying vec2 v;
uniform sampler2D uRoom,uLight,uDepth,uSky,uSpr,uOrder;
uniform float uT,uPower,uDay;uniform vec2 uM;uniform vec4 uH;uniform vec3 uSpot,uClock;
const vec2 R=vec2(2736.,1462.);
float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){return .5*noise(p)+.3*noise(p*2.1+7.)+.2*noise(p*4.3+3.);}
vec2 rot(vec2 p,float a){float s=sin(a),c=cos(a);return vec2(c*p.x-s*p.y,s*p.x+c*p.y);}
float bump(vec2 p,vec2 c,vec2 r){vec2 q=(p-c)/r;return exp(-dot(q,q));}
vec2 turn(vec2 p,vec2 c,float r,float a){vec2 q=p-c;return length(q)<r?c+rot(q,a):p;}
vec2 needle(vec2 p,vec2 c,float r,float k){vec2 q=p-c;float l=length(q);if(l>r)return p;
  return c+rot(q,(.13*sin(uT*.7+k*2.4)+.05*sin(uT*3.1+k*5.))*(1.-smoothstep(r*.72,r,l)));}
vec4 sprite(vec2 p,vec2 at,vec2 size){if(p.x<1.||p.y<1.||p.x>size.x-1.||p.y>size.y-1.)return vec4(0.);return texture2D(uSpr,(p+at)/256.);}
float hand(vec2 p,float a,float len,float w){vec2 d=vec2(sin(a),-cos(a));float h=clamp(dot(p,d),-6.,len);return 1.-smoothstep(w-.6,w+.7,length(p-d*h));}
float plume(vec2 p,vec2 b,float h,float w,float k){float y=(b.y-p.y)/h;if(y<0.||y>1.)return 0.;
  float x=(p.x-b.x)-(noise(vec2(y*2.2-uT*.22,k))-.5)*70.*y-10.*y;float s=w*(.25+y*1.3);
  float n=fbm(vec2(x*.03+k,y*3.4-uT*.42));return exp(-x*x/(s*s))*smoothstep(.28,.8,n)*smoothstep(0.,.1,y)*(1.-y)*(1.-y);}
void main(){
  vec2 q=v*R,p=q;float d=0.;
  for(int i=0;i<4;i++){d=texture2D(uDepth,p/R).r;p=q-uM*(d-.28)*vec2(36.,17.);}
  // small living movements
  p.y+=sin(uT*1.15)*1.5*bump(p,vec2(1345.,610.),vec2(120.,110.));
  p.y+=(1.6*sin(uT*.9)+.6*sin(uT*2.3))*bump(p,vec2(1345.,765.),vec2(210.,62.));
  float hop=max(0.,sin(uT*.8)*sin(uT*2.9)-.55)*7.;p.y+=hop*bump(p,vec2(1114.,618.),vec2(12.,17.));
  p=needle(p,vec2(168.,79.),23.,1.);p=needle(p,vec2(486.,193.),18.,2.);p=needle(p,vec2(660.,259.),13.,3.);
  p=needle(p,vec2(2062.,198.),17.,4.);p=needle(p,vec2(2152.,168.),17.,5.);p=needle(p,vec2(2218.,143.),18.,6.);p=needle(p,vec2(2328.,99.),21.,7.);p=needle(p,vec2(2421.,64.),22.,8.);
  p=turn(p,vec2(1673.,500.),15.,-uT*.22);p=turn(p,vec2(1677.,542.),14.,uT*.30);
  p=turn(p,vec2(1259.,733.),26.,uT*.16);p=turn(p,vec2(1470.,727.),25.,-uT*.16);
  vec2 hang=p-vec2(881.,104.);p+=(rot(hang,.007*sin(uT*.85)+.003*sin(uT*1.9))-hang)*(1.-smoothstep(56.,92.,length(p-vec2(881.,419.))));
  vec4 L=texture2D(uLight,p/R),D=texture2D(uDepth,p/R),O=texture2D(uOrder,p/R);
  float water=L.b*step(480.,p.y),sky=L.b*(1.-step(480.,p.y));
  vec2 w=vec2(2.6*sin(p.y*.42+uT*1.5)+1.6*sin(p.y*.23-uT*.9),1.2*sin(p.x*.05+uT*1.1))*water;
  vec3 c=texture2D(uRoom,(p+w)/R).rgb;
  float sunny=.62+.55*noise(vec2(uT*.055,3.));
  vec3 warm=mix(vec3(1.,.66,.30),vec3(1.,.90,.68),uDay);
  // sky, airship, river
  if(sky>.004){
    float a=fract(uT/44.),b=fract(a+.5);vec2 dr=vec2(46.,-4.),o=vec2(1040.,100.),z=vec2(460.,380.);
    vec3 s=mix(texture2D(uSky,(p-dr*(a-.5)-o)/z).rgb,texture2D(uSky,(p-dr*(b-.5)-o)/z).rgb,abs(1.-2.*a));
    vec2 sp=p-vec2(mix(915.,1520.,fract(uT/150.+.27)),140.+3.*sin(uT*.35));
    vec4 k=sprite(sp,vec2(0.,120.),vec2(124.,96.));s=mix(s,k.rgb*1.02,k.a);
    c=mix(c,s,sky);
  }
  c+=water*mix(vec3(1.,.62,.36),vec3(1.,.96,.84),uDay)*smoothstep(.62,.9,noise(vec2(p.x*.07-uT*.25,p.y*.42+uT*.55)))*.34*sunny;
  // skylights and mirror: clouds passing overhead
  c*=1.+D.g*(fbm(p*vec2(.0042,.006)+vec2(uT*.045,0.))-.46)*.75;
  // things that hang and turn
  vec2 g=p-vec2(2514.,74.);
  if(dot(g,g)<3300.){vec4 k=sprite(rot(g,-uT*.11)+56.,vec2(0.),vec2(112.));c=mix(c,k.rgb*(1.+.10*dot(normalize(g+.01),vec2(-.5,-.8))),k.a);}
  // the clock keeps the visitor's time
  g=p-vec2(1672.,419.);
  if(dot(g,g)<1700.){g.x*=1.04;float h=hand(g,uClock.x,21.,3.4),m=hand(g,uClock.y,32.,2.7);c=mix(c,vec3(.05,.04,.06),max(h,m)*.9);
    c=mix(c,vec3(.95,.74,.38),max(hand(g,uClock.x,20.,1.6),hand(g,uClock.y,31.,1.)));c=mix(c,vec3(.35,.95,.88),hand(g,uClock.z,33.,.5)*.8);}
  // sunlight across the floor and desk
  c*=1.+L.g*(sunny-.86)*.95;
  float ang=(p.x-1295.)/(p.y+330.);
  float beam=smoothstep(.40,.10,abs(ang))*smoothstep(200.,620.,p.y)*(1.-smoothstep(1050.,1440.,p.y));
  beam*=(.40+.80*noise(vec2(ang*15.+uT*.02,uT*.05)))*(1.-smoothstep(.34,.56,D.r));
  c+=warm*beam*mix(.10,.085,uDay)*sunny;
  // steam from the machine
  c=mix(c,mix(vec3(.55,.60,.86),vec3(.96,.94,.88),uDay),plume(p,vec2(884.,585.),240.,24.,9.)*.34);
  // turquoise light breathes
  float gl=.5+.5*sin(uT*1.1+O.r*23.);
  c*=1.+O.g*(gl-.5)*mix(.16,.08,uDay);
  vec3 e=L.r*vec3(.02,.20,.18)*gl;
  float lens=L.r*step(240.,p.x)*step(p.x,390.)*step(870.,p.y),scr=L.r*step(840.,p.x)*step(p.x,932.)*step(866.,p.y)*step(p.y,972.);
  e+=lens*vec3(.10,.42,.40)*uH.x*(.75+.25*sin(p.x*.35-uT*5.));
  float roll=smoothstep(.0,.05,fract(p.y*.009-uT*.16))*smoothstep(.16,.05,fract(p.y*.009-uT*.16));
  e+=scr*(vec3(.05,.26,.25)*roll+vec3(.08,.40,.38)*uH.y*(.8+.2*step(.35,noise(vec2(uT*13.,1.)))+.25*sin(p.y*1.4)));
  float mach=step(684.,p.x)*step(p.x,1012.)*step(690.,p.y)*step(p.y,1045.);
  e+=mach*L.r*vec3(.04,.30,.28)*uH.y;
  float f1=.75+.25*noise(vec2(uT*5.,1.))+.12*noise(vec2(uT*13.,5.));
  e+=vec3(1.,.55,.18)*bump(p,vec2(199.,1258.),vec2(130.,140.))*mix(.24,.10,uDay)*f1;
  float court=D.b*(1.-step(2050.,p.x)),plan=D.b*step(2050.,p.x);
  e+=court*vec3(1.,.86,.55)*uH.z*(.75+.25*sin(uT*2.4-p.x*.012));
  e+=vec3(1.,.72,.36)*uH.z*(bump(p,vec2(1740.,922.),vec2(260.,90.))*.20+(bump(p,vec2(1645.,815.),vec2(34.))+bump(p,vec2(1860.,896.),vec2(38.)))*.30);
  float sweep=smoothstep(.06,.0,abs(fract((p.x-2090.)/900.*.55-uT*.10)-.5));
  e+=plan*vec3(.35,.75,.80)*(.08+.40*sweep+uH.w*(.45+.35*sin(uT*2.2+p.x*.012)));
  // attention follows the pointer
  vec4 lit=vec4(bump(p,vec2(370.,840.),vec2(320.,260.)),bump(p,vec2(860.,860.),vec2(260.,290.)),bump(p,vec2(1740.,930.),vec2(340.,190.)),bump(p,vec2(2380.,1010.),vec2(370.,250.)));
  c*=1.+mix(.40,.26,uDay)*dot(lit,uH);
  float sb=uSpot.z*bump(p,uSpot.xy,vec2(125.));c=c*(1.+mix(1.35,.42,uDay)*sb)+vec3(1.,.66,.34)*sb*.055;
  // arrival: lights wake one by one, then the sunset reaches in
  float far=length((q-vec2(1290.,330.))*vec2(.8,1.))/1500.,up=smoothstep(0.,1.,(uPower-.50)*4.-far*1.2);
  float x=uPower*5.4-.35-O.r*2.1,on=step(0.,x)*mix(step(.42,hash(vec2(floor(x*19.),O.r*91.))),1.,smoothstep(.12,.42,x));
  vec3 night=mix(c*vec3(.10,.10,.20),c*vec3(.045,.055,.13),uDay);
  night=mix(night,c*1.06,clamp(on*O.g*1.25,0.,1.));night=mix(night,c*1.1,on*max(L.r,plan*.9));
  c=mix(night,c,up)+e*mix(on,1.,up);
  vec2 vg=v-.5;c*=1.-dot(vg,vg)*mix(.26,.16,uDay);
  c=mix(vec3(dot(c,vec3(.3,.59,.11))),c,1.05)*1.04;
  gl_FragColor=vec4(c+(hash(q+fract(uT))-.5)/220.,1.);
}`;
  const PV = `attribute vec4 a;uniform float uT,uS,uPower;uniform vec2 uM;varying float o;
void main(){float y=fract(a.y-uT*(.0035+.006*a.z)),x=a.x+.018*sin(uT*.21*(.5+a.w)+a.z*40.)+.010*sin(uT*.5+a.w*30.);
  vec2 p=vec2(mix(.33,.63,x)+(y-.4)*(x-.5)*.35,mix(.16,.97,y))+uM*vec2(.013,.011)*(.2+a.z);
  float t=.5+.5*sin(uT*(.5+a.w)+a.z*60.);o=(.10+.55*t*t)*smoothstep(0.,.14,y)*smoothstep(1.,.8,y)*smoothstep(.6,1.,uPower);
  gl_Position=vec4(p.x*2.-1.,1.-p.y*2.,0.,1.);gl_PointSize=(1.3+a.z*a.z*4.2)*uS;}`;
  const PF = `precision mediump float;varying float o;void main(){float d=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(vec3(1.,.86,.58)*o*smoothstep(1.,.0,d),1.);}`;

  const program = (vs, fs) => {
    const p = gl.createProgram();
    for (const [t, s] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) {
      const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h);
      if (!gl.getShaderParameter(h, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(h));
      gl.attachShader(p, h);
    }
    gl.linkProgram(p);
    const u = {}; for (let i = 0, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i < n; i++) { const { name } = gl.getActiveUniform(p, i); u[name] = gl.getUniformLocation(p, name); }
    return { p, u, a: gl.getAttribLocation(p, 'a') };
  };
  let main, dust;
  try { main = program(VS, FS); dust = program(PV, PF); } catch (e) { console.warn('Room effects unavailable:', e.message); return; }
  const buffer = d => { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(d), gl.STATIC_DRAW); return b; };
  const quad = buffer([-1, -1, 3, -1, -1, 3]), MOTES = 80;
  let seed = 7; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const motes = buffer(Array.from({ length: MOTES * 4 }, rnd));

  const small = matchMedia('(pointer:coarse)').matches, tex = [];
  const fetchImage = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = './assets/room/' + src; });
  const upload = (i, unit) => {
      if (tex[unit]) gl.deleteTexture(tex[unit]);
      gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, tex[unit] = gl.createTexture());
      gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, i);
      for (const [k, x] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, x);
  };
  // day and dusk share one map of the room; only the paint, sky and cut-outs differ
  const painted = m => Promise.all(['room', 'sky', 'sprites'].map(n => fetchImage(`${m}/${n}.webp`)));
  const paint = (m, [a, b, c]) => { upload(a, 0); upload(b, 3); upload(c, 4); room.mode = m; };
  const ghost = document.createElement('canvas'); ghost.className = 'ghost'; ghost.setAttribute('aria-hidden', 'true'); canvas.after(ghost);
  let wanted = room.mode = document.documentElement.classList.contains('day') ? 'day' : 'dusk', swap = null;
  room.light = async m => {
    wanted = m; if (!room.ready) return;
    const set = await painted(m); if (wanted !== m || !room.ready) return;
    if (m === room.mode) return;
    swap = () => paint(m, set); room.wake();
  };

  let quality = 1, m = [0, 0], aim = [0, 0], raf = 0, last = 0, clock = 40, slow = 0, count = 0;
  const size = () => {
    const w = stage.offsetWidth, h = stage.offsetHeight, k = Math.min(Math.min(devicePixelRatio, 1.75) * quality, (small ? 2000 : 2736) / w);
    const W = Math.round(w * k), H = Math.round(h * k);
    if (canvas.width !== W || canvas.height !== H) { canvas.width = W; canvas.height = H; }
  };
  const still = () => !room.moving || room.open;
  const draw = now => {
    raf = 0;
    if (!room.ready) return;
    const dt = Math.min((now - last) / 1000, .1); last = now;
    if (room.moving && !room.open) clock += dt;
    const ease = 1 - Math.pow(.002, dt), t = room.target;
    let busy = false;
    for (let i = 0; i < 4; i++) { room.hover[i] += (t.hover[i] - room.hover[i]) * ease; busy ||= Math.abs(t.hover[i] - room.hover[i]) > .01; }
    if (t.spot) { room.spot[0] = t.x; room.spot[1] = t.y; }
    room.spot[2] += (t.spot - room.spot[2]) * ease; busy ||= Math.abs(t.spot - room.spot[2]) > .01;
    const e2 = 1 - Math.pow(.06, dt);
    for (const i of [0, 1]) m[i] += ((room.moving ? aim[i] : 0) + (room.moving ? .10 * Math.sin(clock * (.23 + i * .08)) : 0) - m[i]) * e2;
    stage.style.setProperty('--mx', m[0].toFixed(4)); stage.style.setProperty('--my', m[1].toFixed(4));
    const power = room.start && room.moving ? Math.min(1, (now - room.start) / 5400) : 1;
    const n = new Date(), s = n.getSeconds(), min = n.getMinutes() + s / 60, hr = n.getHours() % 12 + min / 60, tau = Math.PI * 2;
    gl.viewport(0, 0, canvas.width, canvas.height); gl.disable(gl.BLEND);
    gl.useProgram(main.p); gl.bindBuffer(gl.ARRAY_BUFFER, quad); gl.enableVertexAttribArray(main.a); gl.vertexAttribPointer(main.a, 2, gl.FLOAT, false, 0, 0);
    const u = main.u;
    ['uRoom', 'uLight', 'uDepth', 'uSky', 'uSpr', 'uOrder'].forEach((k, i) => gl.uniform1i(u[k], i));
    gl.uniform1f(u.uT, clock); gl.uniform1f(u.uPower, power); gl.uniform2f(u.uM, m[0], m[1]);
    gl.uniform1f(u.uDay, room.mode === 'day' ? 1 : 0); gl.uniform4fv(u.uH, room.hover); gl.uniform3fv(u.uSpot, room.spot); gl.uniform3f(u.uClock, hr / 12 * tau, min / 60 * tau, s / 60 * tau);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    if (room.moving) {
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.useProgram(dust.p); gl.bindBuffer(gl.ARRAY_BUFFER, motes);
      gl.enableVertexAttribArray(dust.a); gl.vertexAttribPointer(dust.a, 4, gl.FLOAT, false, 0, 0);
      gl.uniform1f(dust.u.uT, clock); gl.uniform1f(dust.u.uS, canvas.width / 1440); gl.uniform1f(dust.u.uPower, power); gl.uniform2f(dust.u.uM, m[0], m[1]);
      gl.drawArrays(gl.POINTS, 0, MOTES);
    }
    // changing the light: keep a copy of the old room on top and let it fade away
    if (swap) {
      ghost.width = canvas.width; ghost.height = canvas.height; ghost.getContext('2d').drawImage(canvas, 0, 0);
      ghost.style.transition = 'none'; ghost.style.opacity = 1; swap(); swap = null; count = 0; slow = 0;
      requestAnimationFrame(() => requestAnimationFrame(() => { ghost.style.transition = ''; ghost.style.opacity = 0; }));
      raf = requestAnimationFrame(draw); return;
    }
    // step the resolution down on slower machines
    if (++count > 20 && quality > .5) { slow += dt; if (count % 40 === 20) { if (slow / 40 > .026) { quality = Math.max(.5, quality * .75); size(); } slow = 0; } }
    if (!still() || (busy && !room.open)) raf = requestAnimationFrame(draw);
  };
  room.wake = () => { if (!raf && room.ready && !document.hidden) { last = performance.now(); raf = requestAnimationFrame(draw); } };
  room.aim = (x, y) => { aim = [x, y]; };

  canvas.addEventListener('webglcontextlost', () => { room.ready = false; canvas.classList.remove('on'); });
  document.addEventListener('visibilitychange', room.wake);
  new ResizeObserver(() => { size(); room.wake(); }).observe(stage);
  Promise.all([painted(room.mode), ...['light.webp', 'depth.webp', 'order.webp'].map(fetchImage)]).then(([set, a, b, c]) => {
    paint(room.mode, set); upload(a, 1); upload(b, 2); upload(c, 5); room.ready = true; size();
    if (wanted !== room.mode) room.light(wanted);
    if (room.intro) room.start = performance.now();
    canvas.classList.add('on'); room.wake();
    document.documentElement.classList.add('lit');
  }).catch(() => document.documentElement.classList.add('lit'));
})();
