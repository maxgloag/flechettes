// Throwaway, removed with public/proto before merge. Records one prototype scene in headless Chromium, sound off, and builds contact sheets.
// --engine webkit = iPhone engine, for a few final checks only, one at a time: repeated WebKit recordings are suspected of crashing WindowServer (2026-12-24, 2026-12-26).
// node rec.js --dir m|a|c --scene 180|balle|tete|win|double|triple|expr [--level 1..4 (double, triple; 1..3 win)] [--expr shanghai|hat|bed3|champagne|ton|baby|bnb|nails|bed3s|dtop|madhouse|basement|bullseye|devil|bigfish...] [--variant 0|1] [--seg T20|D3|S5|Bull (a dart of your choice in a mid-leg situation, force computed)] [--pad (the dart is noted on the pad: no position, centre of the segment)] [--size 390x844] [--quick] [--rm] [--tap ms] [--secs n] [--step ms] [--from ms] [--to ms] [--names Tom,Léa (up to 4: the scene then gets 3 or 4 players; the page's rows stay at 2)] [--solo (with --names Tom: one player)] [--sub 'old=>new' (replace a string in the scenes-*.js files as served: throwaway tests)] [--who n (180 only: the player who makes it, to test the colours)] [--out name] [--shots folder, default: next to the clone]
// "win" without --level = balle, then the winning dart is planted 2.5 s after match point starts; with --level, the situation of the "Victoire" button. "m" = Mélange (A, C or the fused win, by moment); "a" = Cible; "c" = Régie.
// double, triple and expr are short: --step 50 by default. The green clock = ms since the current scene started (it restarts with each scene).
const fs=require('fs'),path=require('path'),http=require('http'),{execFileSync}=require('child_process');
const pw=require(path.join(process.env.HOME,'.npm/_npx/e41f203b7505f1fb/node_modules/playwright-core'));
const a=process.argv.slice(2),opt=(k,d)=>{const i=a.indexOf('--'+k);return i<0?d:(a[i+1]===undefined||a[i+1].startsWith('--')?true:a[i+1])};
const engine=opt('engine','chromium');if(!['chromium','webkit'].includes(engine)){console.error('KO --engine chromium|webkit');process.exit(1)}
const dir=opt('dir','m'),scene=String(opt('scene','180')),[W,H]=opt('size','390x844').split('x').map(Number),short=['double','triple','expr'].includes(scene),step=+opt('step',short?50:200);
const level=opt('level')?+opt('level'):null,xp=opt('expr')?String(opt('expr')):null,variant=opt('variant')!==undefined?+opt('variant'):null,seg=opt('seg')?String(opt('seg')):null,pad=!!opt('pad');
const secs=+opt('secs',{180:9,balle:9,tete:7,win:level?9.5:14,double:5.5,triple:5.5,expr:5.5}[scene]),root=path.join(__dirname,'../public');
const name=opt('out',`${dir}-${scene}${level?'-L'+level:''}${xp?'-'+xp:''}${seg?'-'+seg:''}${variant!==null?'-v'+variant:''}${pad?'-pad':''}-${W}x${H}${opt('quick')?'-quick':''}${opt('rm')?'-rm':''}${opt('tap')?'-tap':''}`),out=path.join(path.resolve(String(opt('shots',path.join(__dirname,'../../shots')))),name);
const T={html:'text/html',js:'text/javascript',woff2:'font/woff2',png:'image/png',webmanifest:'application/json'};
(async()=>{
 fs.rmSync(out,{recursive:true,force:true});fs.mkdirSync(out,{recursive:true});
 const srv=http.createServer((q,r)=>{let p=path.normalize(decodeURIComponent(q.url.split(/[?#]/)[0]));if(p.endsWith('/'))p+='index.html';const f=path.join(root,p);
  if(!f.startsWith(root)||!fs.existsSync(f)){r.writeHead(404);return r.end()}r.writeHead(200,{'content-type':T[f.split('.').pop()]||'text/plain','cache-control':'no-store'});let body=fs.readFileSync(f);if(opt('sub')&&/scenes-[acm]\.js$/.test(f)){const [x,y]=String(opt('sub')).split('=>');body=Buffer.from(body.toString().split(x).join(y))}r.end(body)}).listen(0,'127.0.0.1');
 await new Promise(r=>srv.on('listening',r));
 const b=await pw[engine].launch(),c=await b.newContext({viewport:{width:W,height:H},deviceScaleFactor:2,isMobile:true,hasTouch:true,reducedMotion:opt('rm')?'reduce':'no-preference',recordVideo:{dir:out,size:{width:W,height:H}}});
 const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push('pageerror '+e.message));p.on('console',m=>m.type()==='error'&&!/404/.test(m.text())&&errs.push(m.text()));
 await p.goto(`http://127.0.0.1:${srv.address().port}/proto/#${dir}`);await p.evaluate(()=>document.fonts.ready);
 const info=await p.evaluate(({quick,names,solo,who})=>{
  document.getElementById('sndBtn').click();
  if(quick)document.getElementById('pQuick').click();
  const scene180=k=>k==='s180',run=Kit.run,log=window.__log=[];let t0=0,k='';
  Kit.run=(fn,init,done)=>{t0=performance.now();k=init.key??'?';const me={k,pack:init.pack,level:init.force?.level,variant:init.variant,line:init.line,start:Math.round(t0)};log.push(me);
   if(names){names.forEach((n,i)=>{init.names[i]=n;init.scores.before[i]??=60+47*i;init.scores.after[i]??=60+47*i});if(solo){init.names.length=init.scores.before.length=init.scores.after.length=1}}
   if(who!=null&&scene180(k))init.who=who;
   return run(fn,init,()=>{me.doneAfter=Math.round(performance.now()-me.start);done?.()})};
  const el=document.createElement('div');el.style.cssText='position:fixed;left:0;top:0;z-index:99;font:700 13px monospace;color:#0f0;background:#000;padding:1px 4px';document.body.appendChild(el);
  const fr=window.__fr=[];let prev=0;const tick=n=>{if(prev)fr.push(n-prev);prev=n;el.textContent=t0?k+' '+Math.round(n-t0):'-';requestAnimationFrame(tick)};requestAnimationFrame(tick);
  return document.getElementById('sndBtn').getAttribute('aria-pressed')},{quick:!!opt('quick'),names:opt('names')?opt('names').split(','):null,solo:!!opt('solo'),who:opt('who')!==undefined?+opt('who'):null});
 if(info!=='false')throw Error('sound not muted');
 await p.evaluate(([d,s,o])=>PROTO.play(d,s,o),[dir,scene==='win'&&!level?'balle':scene,{level,expr:xp,variant,seg,pad}]);
 const t=Date.now();
 if(scene==='win'&&!level){await p.waitForFunction(()=>__log.some(x=>x.k==='tense'),null,{timeout:9000});await p.waitForTimeout(2500);await p.click('#pPlant')}
 if(opt('tap')){const k={180:'s180',balle:'tense',tete:'lead',win:'win',double:'double',triple:'triple',expr:'expr'}[scene];await p.waitForFunction(k=>__log.some(x=>k.includes(x.k)),short?['double','triple','expr']:[k]);await p.waitForTimeout(+opt('tap'));await p.touchscreen.tap(W/2,H*.55)}
 await p.waitForTimeout(Math.max(500,secs*1000-(Date.now()-t)));
 const r=await p.evaluate(()=>({log:__log,frames:__fr.length,slow:__fr.filter(x=>x>34).length,worst:Math.round(Math.max(...__fr)),left:[...document.body.children].filter(e=>e.getAttribute('aria-hidden')==='true').length,leftWho:[...document.body.children].filter(e=>e.getAttribute('aria-hidden')==='true').map(e=>e.tagName+'.'+e.className+'#'+e.id+' '+e.style.cssText.slice(0,60)),darts:PROTO.state().darts.length}));
 await c.close();await b.close();srv.close();
 const v=path.join(out,fs.readdirSync(out).find(f=>f.endsWith('.webm'))),mp=path.join(out,'scene.mp4');
 execFileSync('ffmpeg',['-v','error','-y','-i',v,'-c:v','libx264','-crf','16','-pix_fmt','yuv420p','-vf','crop=trunc(iw/2)*2:trunc(ih/2)*2',mp]);
 const dur=+execFileSync('ffprobe',['-v','error','-show_entries','format=duration','-of','csv=p=0',mp]);
 const from=opt('from')?+opt('from')/1000:Math.max(0,dur-secs-.3),to=opt('to')?+opt('to')/1000:dur,cols=W>H?4:8,rows=W>H?6:3;
 execFileSync('ffmpeg',['-v','error','-y','-ss',String(from),'-to',String(to),'-i',mp,'-vf',`fps=${1000/step},scale=${W>H?480:240}:-2,tile=${cols}x${rows}:padding=4`,path.join(out,'sheet-%d.png')]);
 console.log(JSON.stringify({out,videoSeconds:dur,errors:errs,...r},null,1));console.log(fs.readdirSync(out).join(' '));
})().catch(e=>{console.error('KO',e.message.slice(0,600));process.exit(1)});
