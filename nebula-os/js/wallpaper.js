'use strict';
/* วอลเปเปอร์เนบิวลา — คำนวณครั้งเดียวด้วย WebGL ลงเท็กซ์เจอร์ แล้วขยับเฉพาะดาวกะพริบ
   ชั้นหน้า (หน้าผาฝุ่น) แยกเป็นอีกแคนวาส จึงบังนาฬิกาบนหน้าล็อกได้เหมือนมีมิติจริง */
N.papers = {
  carina: { name: 'หน้าผาคารินา', mode: 0, seed: 9.9, c: ['#05161c', '#0f4450', '#4f9ea3', '#8f3d1f', '#ffc58c'], ink: '#ffe9d2', desk: '#a9482a', dark: '#ff9d6e', light: '#b23f17', base: '#0c1b20' },
  eagle: { name: 'นกอินทรี', mode: 0, seed: 1.3, c: ['#04121a', '#17405a', '#6f9bb0', '#6b4a22', '#ffd98a'], ink: '#fff0cf', desk: '#1d5670', dark: '#f2bd5b', light: '#8a5b00', base: '#0d1a22' },
  orion: { name: 'โอไรอัน', mode: 1, seed: 5.1, c: ['#0a0610', '#3c1330', '#b5476a', '#2b0f22', '#ffd9d2'], ink: '#ffe3e6', desk: '#8c2f52', dark: '#ff8fa8', light: '#ab2650', base: '#1a0d16' },
  helix: { name: 'เฮลิกซ์', mode: 2, seed: 2.4, c: ['#03080c', '#0c3a4a', '#58c0c4', '#8e2a1c', '#ffb27a'], ink: '#dffaf5', desk: '#0d5560', dark: '#6fd9d3', light: '#00696b', base: '#081619' },
  dawn: { name: 'รุ่งอรุณ', mode: 0, seed: 12.9, c: ['#3f7fa6', '#8fbdd0', '#ffdcb8', '#a8573f', '#fff1d6'], ink: '#ffffff', desk: '#c96f4a', dark: '#ffb38a', light: '#a8431d', base: '#1c2226' }
};
{
const VS = 'attribute vec2 a;varying vec2 v;void main(){v=a*.5+.5;gl_Position=vec4(a,0.,1.);}';
const LIB = `precision highp float;varying vec2 v;uniform vec2 uR;uniform float uS,uT;uniform int uM;uniform vec3 c0,c1,c2,c3,c4;
float H(vec2 p){p=fract(p*vec2(123.34,345.45));p+=dot(p,p+34.345);return fract(p.x*p.y);}
float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*f*(f*(f*6.-15.)+10.);return mix(mix(H(i),H(i+vec2(1,0)),f.x),mix(H(i+vec2(0,1)),H(i+1.),f.x),f.y);}
float F(vec2 p){float s=0.,a=.5;mat2 m=mat2(1.6,1.2,-1.2,1.6);for(int i=0;i<6;i++){s+=a*n2(p);p=m*p+3.1;a*=.5;}return s;}
float R(vec2 p){float s=0.,a=.5;mat2 m=mat2(1.6,1.2,-1.2,1.6);for(int i=0;i<5;i++){s+=a*(1.-abs(2.*n2(p)-1.));p=m*p+1.7;a*=.5;}return s;}
`;
// D = ความหนาฝุ่นของชั้นที่ i (>0 คือในหน้าผา)
const BAKE = LIB + `
float D(vec2 p,float i){
  float y=p.y,x=p.x+uS*1.7+i*3.3;
  vec2 w=vec2(F(vec2(x,y)*2.1+uS),F(vec2(x,y)*2.1+uS+7.7));
  float b=F(vec2(x,y)*2.6+w*1.5+i*9.)-.5;
  float h=.475-i*.135+.30*(F(vec2(x*2.1,i*5.+uS))-.5)*2.+.035*sin(x*7.+uS);
  return (h-y)+b*.25+.04*(R(vec2(x,y)*8.+w*2.)-.5);
}
vec3 star(vec2 p,float g,float th){vec2 q=p*g,i=floor(q),f=fract(q)-.5;float r=H(i+uS);if(r<th)return vec3(0);vec2 o=vec2(H(i+3.1),H(i+5.7))-.5;float d=length(f-o*.7),b=(r-th)/(1.-th);float k=H(i+9.2);return mix(vec3(1.,.78,.6),vec3(.75,.9,1.),k)*smoothstep(.085*b+.03,0.,d)*(.35+b);}
float spike(vec2 d,float s){float r=length(d)/s,o=exp(-r*r*40.)*1.6+.05/(r*r*60.+.05)*.5;for(int k=0;k<3;k++){float a=float(k)*1.0472+.5236;vec2 u=vec2(cos(a),sin(a));o+=exp(-abs(dot(d,vec2(-u.y,u.x)))/s*52.)*exp(-abs(dot(d,u))/s*4.6)*.95;}o+=exp(-abs(d.y)/s*70.)*exp(-abs(d.x)/s*9.)*.5;return o*smoothstep(1.7,.3,r);}
void main(){
  float asp=uR.x/uR.y;vec2 p=vec2(v.x*asp,v.y)*vec2(1.,1.)/max(asp,.4615)*.4615;p.y=v.y;p.x=v.x*asp;
  vec2 w=vec2(F(p*2.3+uS),F(p*2.3+uS+4.4));vec3 col;float m=0.;
  if(uM==0){
    float hz=F(vec2(p.x*2.6,p.y*1.5)+w*1.6+uS);
    col=mix(c1,c0,smoothstep(.45,1.05,v.y+.25*(hz-.5)));
    float vap=smoothstep(.95,.25,v.y)*smoothstep(.36,.86,hz);
    col=mix(col,c2,vap*.85);
    col+=c2*.16*pow(R(p*3.2+w*2.4),4.)*smoothstep(1.,.35,v.y);
    float st=1.-vap*.6;col+=(star(p,46.,.90)+star(p+3.3,90.,.90)*.6+star(p+8.8,22.,.945)*1.3)*st;
  } else if(uM==1){
    vec2 q=(vec2(v.x*asp,v.y)-vec2(.58*asp,.52));q=mat2(.86,.5,-.5,.86)*q;
    float d=F(q*2.6+w*2.2+uS),r=length(q*vec2(1.15,.8)+(w-.5)*.42);
    float g=smoothstep(.62,.02,r);col=mix(c0,c1,smoothstep(.9,.2,r+.3*(.5-d)));
    col=mix(col,c2,g*smoothstep(.25,.75,d)*1.05);col=mix(col,c4,pow(g,2.6)*smoothstep(.3,.8,d)*1.15);
    float ln=smoothstep(.56,.9,R(q*3.4+w*1.8+uS));col=mix(col,c3*.6,ln*.78*smoothstep(.8,.15,r));
    col+=vec3(.25,.4,.75)*.35*g*smoothstep(.55,.85,F(q*4.+w*3.+9.));
    col+=(star(p,40.,.90)+star(p+3.3,84.,.88)*.6+star(p+8.8,20.,.94)*1.3)*(1.-g*.5);
  } else {
    vec2 q=(vec2(v.x*asp,v.y)-vec2(.5*asp,.47))*vec2(1.,.86);q+=(w-.5)*.05;float r=length(q),a=atan(q.y,q.x);
    float ray=F(vec2(a*7.+uS,r*3.))*.6+.4*R(vec2(a*11.,r*6.));
    float ring=exp(-pow((r-.185)/.058,2.)),out1=exp(-pow((r-.27)/.09,2.));
    col=c0;col=mix(col,c1,smoothstep(.2,.0,r)*.95);col+=c2*smoothstep(.20,.10,r)*.42*(.5+.7*F(q*9.+w*3.));
    col+=mix(c2,c4,smoothstep(.13,.2,r))*ring*(.35+.95*ray);col+=c3*out1*(.25+1.3*ray*ray)*1.15;
    col+=c3*.55*exp(-pow((r-.40)/.10,2.))*smoothstep(.42,.9,ray);
    float kn=smoothstep(.72,.95,R(vec2(a*16.,r*26.)));col-=kn*ring*.18;
    col+=vec3(1.)*exp(-r*r*9000.);col+=(star(p,46.,.90)+star(p+3.3,90.,.88)*.6+star(p+8.8,22.,.945)*1.2);
  }
  for(int i=0;i<5;i++){float fi=float(i);vec2 s=vec2(H(vec2(fi*3.1+uS,1.7))*asp,.56+.42*H(vec2(fi*5.3,uS+2.2)));if(uM==1||uM==2)s.y=.06+.9*H(vec2(fi*5.3,uS+2.2));float z=.05+.085*pow(H(vec2(fi,uS)),2.);col+=mix(vec3(1.,.86,.72),vec3(.82,.93,1.),H(vec2(fi,8.)))*spike(p-s,z)*.95;}
  if(uM==0){
    for(int k=2;k>=0;k--){
      float i=float(k)==2.?0.:float(k)==1.?1.:2.;            // 0 = ชั้นไกล, 2 = ชั้นหน้า
      float d=D(p,i),e=.012;float a=smoothstep(-.002,.011,d);if(a<=0.)continue;
      float l=(d-D(p+vec2(.25,1.)*e,i))/e;l=clamp(l*.75,-.4,1.6);
      float tx=R(p*vec2(5.,6.5)+w*2.+i*4.),near=i*.5;
      vec3 b=mix(mix(c3,c2,.30),c3,near);b=mix(b,c3*.35,smoothstep(.02,.42,d)*(.35+.5*near));
      b*=.62+.5*l+.55*(tx-.5);b=mix(b,c4*.8,.22*smoothstep(.6,1.1,l)*smoothstep(.3,.0,d));
      float rim=exp(-d*34.)*(.62+.6*tx)+exp(-d*120.)*.55;b+=c4*rim*mix(.75,.95,near)*(.55+.45*smoothstep(0.,.8,l));
      b=mix(b,c0*.55,smoothstep(.34,-.05,v.y)*.75);
      b+=star(p+i*2.,70.,.985)*.8;
      col=mix(col,b,a);m=max(m,a);
    }
  }
  col=col/(1.+max(max(col.r,col.g),col.b)*.12);col+=(H(gl_FragCoord.xy+.5)-.5)/170.;
  gl_FragColor=vec4(clamp(col,0.,1.),m);
}`;
const LIVE = LIB + `uniform sampler2D t;uniform float uFg;
void main(){vec4 c=texture2D(t,v);if(uFg>.5){float a=smoothstep(.0,1.,c.a);gl_FragColor=vec4(c.rgb*a,a);return;}
  vec2 p=vec2(v.x*uR.x/uR.y,v.y);vec3 s=vec3(0);
  for(int k=0;k<2;k++){float g=k==0?17.:31.;vec2 q=p*g+float(k)*4.4,i=floor(q),f=fract(q)-.5;float r=H(i+uS+2.);if(r>.86){vec2 o=(vec2(H(i+1.1),H(i+6.6))-.5)*.7;float tw=.5+.5*sin(uT*(.7+2.*H(i+4.))+r*90.);s+=vec3(.95,.97,1.)*smoothstep(.085,.0,length(f-o))*tw*tw*.85;}}
  gl_FragColor=vec4(c.rgb+s*(1.-c.a),1.);}`;
const hex = s => [1, 3, 5].map(i => parseInt(s.slice(i, i + 2), 16) / 255);
class Painter {
  constructor(cv) {
    this.cv = cv; const gl = this.gl = cv.getContext('webgl', { antialias: false, alpha: true, premultipliedAlpha: true, powerPreference: 'low-power' });
    if (!gl) return;
    const mk = fs => { const p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, fs]]) { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(o)); gl.attachShader(p, o); } gl.bindAttribLocation(p, 0, 'a'); gl.linkProgram(p); return p; };
    this.bakeP = mk(BAKE); this.liveP = mk(LIVE);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    this.tex = gl.createTexture(); this.fb = gl.createFramebuffer();
  }
  bake(P, w, h) {
    const gl = this.gl; if (!gl) return false;
    this.P = P; this.cv.width = w; this.cv.height = h;
    gl.bindTexture(gl.TEXTURE_2D, this.tex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, gl.LINEAR);
    for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE);
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, this.tex, 0);
    this.pass(this.bakeP, 0, 0); gl.bindFramebuffer(gl.FRAMEBUFFER, null); return true;
  }
  pass(p, t, fg) {
    const gl = this.gl, P = this.P, u = n => gl.getUniformLocation(p, n); gl.useProgram(p); gl.viewport(0, 0, this.cv.width, this.cv.height);
    gl.uniform2f(u('uR'), this.cv.width, this.cv.height); gl.uniform1f(u('uS'), P.seed); gl.uniform1f(u('uT'), t); gl.uniform1i(u('uM'), P.mode); gl.uniform1f(u('uFg'), fg);
    P.c.forEach((c, i) => gl.uniform3fv(u('c' + i), hex(c))); gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  draw(t = 0, fg = 0) { this.pass(this.liveP, t, fg); }
}
let main, small, front, img, raf, last = 0, running = false;
const paper = () => N.papers[N.S.wallpaper] || N.papers.carina;
const thumbs = {};
N.paperThumb = (id, w = 150, h = 325) => {                 // ภาพย่อเป็นแคนวาสใหม่ทุกครั้ง
  const c = N.h('canvas', { width: w, height: h }), key = id + w + 'x' + h, x = c.getContext('2d');
  if (!thumbs[key]) {
    const s = document.createElement('canvas'); s.width = w; s.height = h; const sx = s.getContext('2d');
    small ||= new Painter(document.createElement('canvas'));
    if (small.bake(N.papers[id], w, h)) { small.draw(0); sx.drawImage(small.cv, 0, 0); } else { const g = sx.createLinearGradient(0, 0, 0, h), P = N.papers[id].c; [P[0], P[1], P[2], P[3], P[0]].forEach((q, i) => g.addColorStop(i / 4, q)); sx.fillStyle = g; sx.fillRect(0, 0, w, h); }
    thumbs[key] = s;
  }
  x.drawImage(thumbs[key], 0, 0); return c;
};
N.wall = {
  init() {
    main = new Painter(N.$('#wp-back')); front = N.$('#wp-front'); img = N.$('#wp-img');
    this.load(); N.on('set:wallpaper', () => this.load()); N.on('resize', () => this.load());
    document.addEventListener('visibilitychange', () => this.run(running));
  },
  async load() {
    const id = N.S.wallpaper, P = paper(); this.P = P;
    const root = N.screen.style; root.setProperty('--ink', P.ink); document.documentElement.style.setProperty('--desk', P.desk);
    N.screen.dataset.photo = id.startsWith('photo:') ? '1' : '';
    if (id.startsWith('photo:')) {
      const p = (await N.photos.all()).find(x => x.id === id.slice(6)) || N.gallery?.find(x => x.id === id.slice(6));
      if (p) { img.style.backgroundImage = `url(${p.src || (p.src = URL.createObjectURL(p.blob))})`; front.width = 1; return; }
      N.set('wallpaper', 'carina'); return;
    }
    const q = Math.min(devicePixelRatio || 1, 2) * (N.W > 700 ? .8 : 1), w = Math.round(N.W * q), h = Math.round(N.H * q);
    if (main.bake(P, w, h)) {
      if (P.mode === 0) { front.width = w; front.height = h; main.draw(0, 1); front.getContext('2d').drawImage(main.cv, 0, 0); } else front.width = 1;
      main.draw(last / 1000);
    } else { const t = N.paperThumb(id, 195, 422); img.style.backgroundImage = `url(${t.toDataURL()})`; N.screen.dataset.photo = '1'; }
  },
  run(on) {
    running = on; cancelAnimationFrame(raf); if (!on || N.calm || document.hidden || !main?.gl) return;
    const f = now => { raf = requestAnimationFrame(f); if (now - last < 40 || !main.P || N.S.wallpaper.startsWith('photo:')) return; last = now; main.draw(now / 1000); };
    raf = requestAnimationFrame(f);
  },
  shift(x, y) { // พารัลแลกซ์สองชั้น
    if (N.calm || !front) return; N.$('#wp-back').style.transform = `translate3d(${x * -5}px,${y * -5}px,0) scale(1.035)`; front.style.transform = `translate3d(${x * 7}px,${y * 7}px,0) scale(1.035)`;
  }
};
}
