// อัดหน้าจอ Nebula OS ทีละเฟรม (60 fps) ด้วยนาฬิกาปลอม: node cap.cjs <clip> [maxFrames] [every]
const {chromium}=require('playwright'),fs=require('fs'),path=require('path');
const FPS=60,ROOT=path.resolve(__dirname,'..'),OS='file://'+ROOT+'/index.html';
const ez=x=>x<.5?4*x*x*x:1-Math.pow(-2*x+2,3)/2, eo=x=>1-Math.pow(1-x,3);
const open=(p,id,a)=>p.evaluate(([i,a])=>{N.open(i,a)},[id,a]);
const unlocked=async(p,run)=>{await p.evaluate(()=>{N.store.set('hello',true);N.unlock()});await run(1.6)};
// t = วินาทีในคลิป, sw = ปัดนิ้ว {a,b,from,to}
const C={
  wake:{time:'2026-12-25T07:09:56',dur:8.2,ev:[[4.0,p=>p.evaluate(()=>N.power(true))]],pre:async(p,run)=>{await p.evaluate(()=>N.power(false));await run(.8)},sw:[{a:6.0,b:6.36,from:[200,828],to:[206,330],e:x=>x*x*(1.6-.6*x)}]},
  weather:{time:'2026-12-25T07:10:00',dur:1.4,un:1,scheme:'light',ev:[[.05,p=>open(p,'weather')]]},
  music:{time:'2026-12-25T12:30:00',dur:1.4,un:1,ev:[[.05,p=>open(p,'music')],[.2,p=>p.evaluate(()=>N.player.play&&N.player.play(0))]]},
  photos:{time:'2026-12-25T17:45:00',dur:1.4,un:1,pre:async(p,run)=>{await open(p,'photos');await run(2);await p.evaluate(()=>N.home());await run(1.2)},ev:[[.05,p=>open(p,'photos')]]},
  calendar:{time:'2026-12-25T14:00:00',dur:1.4,un:1,scheme:'light',ev:[[.05,p=>open(p,'calendar')]]},
  home:{time:'2026-12-25T18:20:00',dur:2.4,un:1,ev:[]},
  ask:{time:'2026-12-25T19:00:00',dur:4.4,un:1,pre:async(p,run)=>{await open(p,'nebula');await run(1.2)},
    ev:[...[...'ตั้งเวลา 5 นาที'].map((c,i)=>[.15+i*.055,p=>p.evaluate(c=>{const e=document.querySelector('#neb-in');e.value+=c;e.dispatchEvent(new Event('input',{bubbles:true}))},c)]),
      [1.15,p=>p.evaluate(()=>{const e=document.querySelector('#neb-in');(e.form?.querySelector('button[type=submit],button:last-of-type')||e.parentNode.querySelector('button')).click()})]],
    sw:[{a:1.95,b:2.2,from:[195,836],to:[200,430],e:x=>x*x*(1.6-.6*x)}]},
  dim:{time:'2026-12-25T22:00:00',dur:2.4,un:1,ev:[],sw:[{a:.1,b:.42,from:[330,6],to:[322,420],e:eo}],slide:{a:.85,b:1.75}},
  sky:{time:'2026-12-25T22:00:30',dur:4.6,un:1,pre:async(p,run)=>{},ev:[[.02,p=>open(p,'sky')]],sw:[{a:.9,b:2.3,from:[80,400],to:[300,462],e:ez}],sky:1},
  p_carina:{time:'2026-12-25T07:10:00',dur:.6},p_eagle:{time:'2026-12-25T07:10:00',dur:.6,wall:'eagle'},p_orion:{time:'2026-12-25T07:10:00',dur:.6,wall:'orion'},p_helix:{time:'2026-12-25T07:10:00',dur:.6,wall:'helix'},p_dawn:{time:'2026-12-25T07:10:00',dur:.6,wall:'dawn'},
};
(async()=>{
  const name=process.argv[2],c=C[name],max=+process.argv[3]||1e9,every=+process.argv[4]||1,D=`${__dirname}/ui/${name}`;fs.rmSync(D,{recursive:true,force:true});fs.mkdirSync(D,{recursive:true});
  const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--autoplay-policy=no-user-gesture-required','--font-render-hinting=none']});
  const x=await b.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true,deviceScaleFactor:3,colorScheme:c.scheme||'dark',locale:'th-TH',timezoneId:'Asia/Bangkok'}),p=await x.newPage(),err=[];
  p.on('pageerror',e=>err.push(e.message.slice(0,200)));
  const T0=new Date(c.time+'+07:00').getTime();
  if(c.wall)await p.addInitScript(w=>localStorage.setItem('nebula.wallpaper',JSON.stringify(w)),c.wall);
  if(c.sky)await p.route('**/js/apps/sky.js',async r=>{let s=fs.readFileSync(ROOT+'/js/apps/sky.js','utf8');const a='let W, H, q;';if(s.split(a).length!==2)throw Error('sky patch');r.fulfill({contentType:'text/javascript',body:s.replace(a,a+' window.__sky = () => [az, alt, fov];')})});await p.clock.install({time:T0-60000});await p.goto(OS);
  if(c.wall)await p.evaluate(w=>N.set('wallpaper',w),c.wall);
  await p.addStyleTag({content:'#halo{width:98px;opacity:1}'});await p.waitForTimeout(1500);
  await p.clock.pauseAt(T0-20000);
  const cdp=await x.newCDPSession(p);let acc=0,done=0;
  const step=async()=>{acc+=1000/FPS;const n=Math.round(acc)-done;done+=n;await p.clock.runFor(n);await p.evaluate(dt=>{const M=window.__an||=new Map();for(const a of document.getAnimations()){if(!M.has(a)){a.pause();M.set(a,0);a.currentTime=0;continue}const t=M.get(a)+dt;M.set(a,t);const e=a.effect.getComputedTiming().endTime;if(t>=e)try{a.finish();M.delete(a)}catch{a.currentTime=t}else a.currentTime=t}},n)};
  const run=async s=>{for(let i=0;i<s*FPS;i++)await step()};
  if(c.un)await unlocked(p,run);else await run(1);
  if(c.pre)await c.pre(p,run);
  // จัดให้เวลาตรงกับที่ตั้งไว้
  await p.clock.pauseAt(T0).catch(()=>{});await run(.1);
  const touch=(type,q)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:q?[{x:q[0],y:q[1],id:1}]:[]});
  const meta=[];const N0=Math.min(max,Math.round(c.dur*FPS));const st=new Set();
  let sw=[...(c.sw||[])];
  if(c.slide){sw.push({...c.slide,slider:1,e:ez})}
  for(let f=0;f<N0;f++){const t=f/FPS;let dot=null;
    for(const [i,[at,fn]] of (c.ev||[]).entries())if(t>=at&&!st.has(i)){st.add(i);await fn(p)}
    for(const s of sw){if(s.slider&&t>=s.a&&!s.from){const r=await p.evaluate(()=>{const e=document.querySelector('#shade-c .vs, #shade-c [aria-label*="สว่าง"]');if(!e)return null;const r=e.getBoundingClientRect();return[r.x,r.y,r.width,r.height,e.className]});console.log('slider',r);s.from=[r[0]+r[2]/2,r[1]+r[3]*.12];s.to=[r[0]+r[2]/2,r[1]+r[3]*.93]}
      if(t<s.a||s.end)continue;const k=Math.min(1,(t-s.a)/(s.b-s.a)),q=[0,1].map(i=>s.from[i]+(s.to[i]-s.from[i])*s.e(k));if(!s.on){s.on=1;await touch('touchStart',s.from)}else if(k<1)await touch('touchMove',q);else{await touch('touchMove',q);await touch('touchEnd');s.end=1}if(!s.end)dot=q}
    await step();
    meta.push(c.sky?[dot,await p.evaluate(()=>window.__sky?.()||null)]:dot);
    if(f%every===0)await p.screenshot({path:`${D}/${String(f).padStart(4,'0')}.jpg`,type:'jpeg',quality:93})}
  fs.writeFileSync(D+'/touch.json',JSON.stringify(meta));
  console.log(name,N0,'frames',err.length?err:'ok');await b.close()})().catch(e=>{console.error(process.argv[2],e.message);process.exit(1)});
