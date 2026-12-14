import {createHmac, createHash, timingSafeEqual, randomBytes} from 'node:crypto';
import demo from '../private/demo.mjs';
const COOKIE='__Host-bistro_preview';
const HEADERS={
 'Cache-Control':'private, no-store, max-age=0, must-revalidate',
 'CDN-Cache-Control':'no-store','Vercel-CDN-Cache-Control':'no-store',
 'X-Robots-Tag':'noindex, nofollow, noarchive, nosnippet, noimageindex',
 'X-Content-Type-Options':'nosniff','X-Frame-Options':'DENY','Referrer-Policy':'same-origin',
 'Content-Security-Policy':"default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src 'self' data:; font-src 'self' data:; connect-src 'self'; form-action 'self'; base-uri 'none'; frame-ancestors 'none'; object-src 'none'",
 'Permissions-Policy':'camera=(), microphone=(), geolocation=()'
};
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const hash=s=>createHash('sha256').update(s).digest();
const same=(a,b)=>timingSafeEqual(hash(a),hash(b));
const mac=(s,k)=>createHmac('sha256',k).update(s).digest('base64url');
function config(){const code=process.env.PREVIEW_CODE||'',key=process.env.SESSION_SECRET||'',until=process.env.PREVIEW_EXPIRES_AT||'',end=Date.parse(until),recipient=(process.env.PREVIEW_RECIPIENT||'Školní bistro').trim().slice(0,120);if(code.length<6||code.length>512||key.length<32||!Number.isFinite(end)||!/(Z|[+-]\d\d:\d\d)$/.test(until)||!recipient)return null;return {code,key,end,recipient,version:mac('version:'+code+'|'+until+'|'+recipient,key)};}
function readCookie(req,name=COOKIE){return (req.headers.get('cookie')||'').split(';').map(x=>x.trim()).find(x=>x.startsWith(name+'='))?.slice(name.length+1)||'';}
function valid(req,c,now){const token=readCookie(req);if(token.length>1024)return null;const [p,s,...extra]=token.split('.');if(!p||!s||extra.length||!same(s,mac(p,c.key)))return null;try{const v=JSON.parse(Buffer.from(p,'base64url').toString('utf8'));return Number.isSafeInteger(v.exp)&&v.exp>now&&v.exp<=c.end&&v.ver===c.version?v:null;}catch{return null;}}
function cookie(value,seconds){return `${COOKIE}=${value}; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=${seconds}`;}
function reply(body,status=200,extra={}){return new Response(body,{status,headers:{...HEADERS,'Content-Type':'text/html; charset=utf-8',...extra}});}
function gate(c,{error='',expired=false,unconfigured=false}={}){const date=c?new Intl.DateTimeFormat('cs-CZ',{dateStyle:'long',timeStyle:'short',timeZone:'Europe/Prague'}).format(c.end):'';return `<!doctype html><html lang="cs"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow,noarchive,nosnippet"><link rel="icon" href="/icon.svg"><title>BISTRO. – Soukromá ukázka</title><style>*{box-sizing:border-box}body{margin:0;min-height:100svh;display:grid;place-items:center;padding:24px;background:#f6f6f6;color:#111;font:16px/1.55 system-ui}main{width:min(100%,440px);background:white;border:1px solid #ddd;border-radius:24px;padding:clamp(24px,6vw,48px);animation:enter .5s ease both}h1{font-size:64px;letter-spacing:-.09em;margin:8px 0 12px;line-height:1}h2{font-size:22px;letter-spacing:-.04em;margin:0}p{margin:12px 0;color:#555}.eyebrow{font-size:11px;font-weight:750;letter-spacing:.15em;text-transform:uppercase}label{display:block;font-weight:650;margin-top:24px}input,button{font:inherit;width:100%;border-radius:12px;min-height:52px;padding:12px 14px}input{border:1px solid #888;margin:8px 0 12px}button{background:#111;color:white;border:0;font-weight:700;cursor:pointer;transition:transform .18s}button:active{transform:scale(.97)}:focus-visible{outline:3px solid #111;outline-offset:4px}.error{border-left:3px solid #111;padding-left:12px;color:#111}footer{border-top:1px solid #ddd;margin-top:28px;padding-top:18px;font-size:12px;color:#555}@keyframes enter{from{opacity:0;transform:translateY(14px)}to{opacity:1;transform:none}}@media(prefers-reduced-motion:reduce){*{animation:none!important;transition:none!important}}@keyframes reveal{from{opacity:0;transform:translateY(14px)}to{opacity:1;transform:none}}@keyframes draw{from{stroke-dashoffset:150}to{stroke-dashoffset:0}}@keyframes nudge{0%,100%{transform:translateX(0)}50%{transform:translateX(4px)}}body{background:#fff;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:clamp(24px,6vw,100px);padding:clamp(24px,7vw,100px);max-width:1450px;margin:auto}.intro{max-width:540px;animation:reveal .6s both}.intro h1{font-size:clamp(64px,9vw,140px);line-height:.95}.intro h2{font-size:clamp(28px,4vw,48px);line-height:1.04}.intro p{max-width:380px}.intro-art{width:125px;height:90px;display:block;margin-left:auto;overflow:visible}.intro-art path{fill:none;stroke:#111;stroke-width:2.5;stroke-linecap:round;stroke-linejoin:round;stroke-dasharray:150;animation:draw .9s .3s both}.intro-art text{font:italic 13px system-ui}.gate-arrow{display:inline-block;animation:nudge 1.8s 1s 2}main{justify-self:center;box-shadow:none;padding:32px;animation:reveal .65s .13s both}main h1{font-size:42px}input{font-size:16px}button:hover{background:#333}button{transition:transform .18s,background .18s}@media(max-width:720px){body{grid-template-columns:1fr;align-content:center;gap:24px;padding:24px}.intro h1{font-size:64px}.intro h2{font-size:28px}.intro-art{display:none}main{width:100%;padding:24px}main h1{display:none}}@media(prefers-reduced-motion:reduce){*,*::before,*::after{animation:none!important;transition:none!important}}</style></head><body><section class="intro"><div class="eyebrow">BISTRO / 06 — SOUKROMÉ PREVIEW</div><h1>bistro.</h1><h2>Velká přestávka.<br>Bez velké fronty.</h2><p>Objednávka, kuchyně a výdej. Jedna ukázka, čtyři prostředí.</p><svg class="intro-art" viewBox="0 0 125 90" aria-hidden="true"><text x="3" y="17">tudy do dema</text><path d="M 12 27 C 18 64 66 66 112 44 M 94 37 L 113 44 L 103 62"/></svg></section><main><div class="eyebrow">Neveřejná produktová ukázka</div><h1>bistro.</h1><h2>${unconfigured?'Ukázka se připravuje':expired?'Platnost ukázky vypršela':'Vítejte v demu.'}</h2><p>${unconfigured?'Přístup zatím nebyl nastaven.':expired?'Pro nový přístup kontaktujte autora.':'Interaktivní prototyp připravený pro '+esc(c.recipient)+'.'}</p>${error?`<p class="error" role="alert">${esc(error)}</p>`:''}${!expired&&!unconfigured?`<form action="/api/preview?action=login" method="post"><label for="code">Přístupový kód</label><input id="code" name="code" type="password" autocomplete="current-password" required maxlength="512" placeholder="Zadejte kód"><button type="submit">Otevřít ukázku <span class="gate-arrow" aria-hidden="true">→</span></button></form><p style="font-size:12px">Přístup do ${esc(date)} (Praha).</p>`:''}<footer>© 2026 Vojtěch Vlach<br>Neveřejný demonstrační prototyp určený k posouzení nabídky. Přístup nezahrnuje licenci ke kopírování, šíření ani komerčnímu využití.</footer></main></body></html>`;}
// Best-effort instance-local throttling; not a distributed limiter.
const SCHOOL='__Host-bistro_school',FLOW='__Host-bistro_oauth';
function oauthConfig(){try{const id=process.env.GOOGLE_CLIENT_ID,secret=process.env.GOOGLE_CLIENT_SECRET,domain=(process.env.SCHOOL_DOMAIN||'').toLowerCase(),uri=process.env.GOOGLE_REDIRECT_URI;const u=new URL(uri);if(!id||!secret||!domain||u.protocol!=='https:'||u.username||u.password||u.hash||u.pathname!=='/api/preview'||u.search!=='?action=school-callback')return null;return {id,secret,domain,uri}}catch{return null}}
function signed(value,key,purpose){let p=Buffer.from(JSON.stringify(value)).toString('base64url');return p+'.'+mac(purpose+':'+p,key)}
function unpack(token,key,purpose){try{if(token.length>4096)return null;let [p,s,...rest]=token.split('.');if(!p||!s||rest.length||!same(s,mac(purpose+':'+p,key)))return null;return JSON.parse(Buffer.from(p,'base64url').toString('utf8'))}catch{return null}}
function extraCookie(name,value,age,mode='Strict'){return name+'='+value+'; Path=/; HttpOnly; Secure; SameSite='+mode+'; Max-Age='+Math.max(0,Math.floor(age))}
function schoolProfile(req,c,session,now){let p=unpack(readCookie(req,SCHOOL),c.key,'school');return p&&session&&p.exp>now&&p.exp<=session.exp&&p.ver===c.version&&p.nonce===session.nonce?{id:p.id,name:p.name}:null}
function multiRedirect(location,cookies){let headers=new Headers({...HEADERS,Location:location});for(let value of cookies)headers.append('Set-Cookie',value);return new Response(null,{status:303,headers})}
function oauthError(){return reply('<!doctype html><html lang="cs"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Školní přihlášení</title><body><main><h1>Školní přihlášení se nepodařilo.</h1><p>Zkontrolujte školní účet nebo se vraťte do ukázky.</p><a href="/?role=shop">Zpět do bistra</a></main></body></html>',400)}
async function schoolCallback(req,c,now,url){let g=oauthConfig(),f=unpack(readCookie(req,FLOW),c.key,'flow');if(!g||!f||f.exp<=now||f.session.exp<=now||f.session.ver!==c.version||!same(url.searchParams.get('state')||'',f.state)||!url.searchParams.get('code'))return oauthError();
try{let response=await fetch('https://oauth2.googleapis.com/token',{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:new URLSearchParams({code:url.searchParams.get('code'),client_id:g.id,client_secret:g.secret,redirect_uri:g.uri,grant_type:'authorization_code',code_verifier:f.verifier}),signal:AbortSignal.timeout(10000)});if(!response.ok)return oauthError();let tokens=await response.json();if(!tokens.access_token)return oauthError();let info=await fetch('https://openidconnect.googleapis.com/v1/userinfo',{headers:{Authorization:'Bearer '+tokens.access_token},signal:AbortSignal.timeout(10000)});if(!info.ok)return oauthError();let u=await info.json();if(!u.sub||u.email_verified!==true||u.hd?.toLowerCase()!==g.domain||typeof u.email!=='string'||!u.email.toLowerCase().endsWith('@'+g.domain))return oauthError();let remaining=(f.session.exp-now)/1000,p={id:'school-'+mac(u.sub,c.key),name:String(u.given_name||u.name||'Student').slice(0,60),exp:f.session.exp,ver:c.version,nonce:f.session.nonce};let payload=Buffer.from(JSON.stringify(f.session)).toString('base64url');return multiRedirect('/?role=shop&demo='+f.demo,[cookie(payload+'.'+mac(payload,c.key),remaining),extraCookie(SCHOOL,signed(p,c.key,'school'),remaining),extraCookie(FLOW,'',0,'Lax')])}catch{return oauthError()}}
const attempts=new Map();
function limited(req,now){const id=(req.headers.get('x-vercel-forwarded-for')||req.headers.get('x-forwarded-for')||'unknown').split(',')[0].trim().slice(0,100);for(const [k,v] of attempts)if(v.until<=now)attempts.delete(k);if(attempts.size>=2000&&!attempts.has(id))return true;const v=attempts.get(id)||{n:0,until:now+60000};v.n++;attempts.set(id,v);return v.n>12;}
function redirect(extra={}){return reply(null,303,{Location:'/',...extra});}
// The browser's public origin may differ from the function's internal URL.
// Fetch Metadata is browser-controlled; do not allow same-site sibling origins.
function sameSite(req){
 const site=req.headers.get('sec-fetch-site');
 if(site&&site!=='same-origin')return false;
 const origin=req.headers.get('origin');
 if(!origin||origin==='null')return site==='same-origin';
 try{
  const parsed=new URL(origin),internal=new URL(req.url);
  if(parsed.origin!==origin||!['http:','https:'].includes(parsed.protocol))return false;
  const host=req.headers.get('host')||req.headers.get('x-forwarded-host');
  if(host){
   const proto=req.headers.get('x-forwarded-proto')||internal.protocol.slice(0,-1);
   if(!['http','https'].includes(proto)||/[\s,/@?#\\]/.test(host))return false;
   return parsed.origin===new URL(`${proto}://${host}`).origin;
  }
  return parsed.origin===internal.origin;
 }catch{return false;}
}
export async function handle(req){const url=new URL(req.url),action=url.searchParams.get('action')||'',now=Date.now(),c=config();const method=req.method;const head=method==='HEAD';if(!['GET','HEAD','POST'].includes(method))return reply('Method not allowed',405,{Allow:'GET, HEAD, POST'});
 if(!c)return reply(head?null:gate(null,{unconfigured:true}),503);
 if(now>=c.end)return reply(head?null:gate(c,{expired:true}),410,{'Set-Cookie':cookie('',0)});
 const session=valid(req,c,now);
 if(action==='session'&&['GET','HEAD'].includes(method))return reply(null,session?204:401);
 if(action==='school-callback'&&method==='GET')return schoolCallback(req,c,now,url);
 if(action==='school-start'&&method==='GET'){let g=oauthConfig();if(!session||!g||req.headers.get('sec-fetch-site')!=='same-origin')return oauthError();let state=randomBytes(24).toString('base64url'),verifier=randomBytes(32).toString('base64url'),flow={state,verifier,session,exp:Math.min(session.exp,now+300000),demo:url.searchParams.get('demo')==='0'?'0':'1'};let target=new URL('https://accounts.google.com/o/oauth2/v2/auth');target.search=new URLSearchParams({client_id:g.id,redirect_uri:g.uri,response_type:'code',scope:'openid email profile',state,code_challenge:hash(verifier).toString('base64url'),code_challenge_method:'S256',hd:g.domain,prompt:'select_account'}).toString();return multiRedirect(target.toString(),[extraCookie(FLOW,signed(flow,c.key,'flow'),300,'Lax')])}
 if(method==='POST'){
  if(!sameSite(req))return reply(gate(c,{error:'Přihlášení bylo z bezpečnostních důvodů odmítnuto (403). Otevřete původní adresu ukázky přímo v prohlížeči a zkuste to znovu.'}),403);
  if(action==='logout')return multiRedirect('/',[cookie('',0),extraCookie(SCHOOL,'',0),extraCookie(FLOW,'',0,'Lax')]);
  if(action==='school-logout'&&session)return multiRedirect('/?role=shop&demo='+(url.searchParams.get('demo')==='0'?'0':'1'),[extraCookie(SCHOOL,'',0)]);
  if(action!=='login')return reply('Not found',404);
  if(limited(req,now))return reply(gate(c,{error:'Příliš mnoho pokusů. Zkuste to za minutu.'}),429,{'Retry-After':'60'});
  if(!(req.headers.get('content-type')||'').startsWith('application/x-www-form-urlencoded'))return reply('Unsupported media type',415);
  if(Number(req.headers.get('content-length'))>4096)return reply('Request too large',413);
  let body;try{body=await req.text();}catch{return reply('Bad request',400);}
  if(body.length>4096)return reply('Request too large',413);
  const code=new URLSearchParams(body).get('code')||'';
  if(code.length>512||!same(code,c.code))return reply(gate(c,{error:'Nesprávný přístupový kód.'}),401);
  const exp=Math.min(c.end,now+8*60*60*1000),p=Buffer.from(JSON.stringify({exp,ver:c.version,nonce:randomBytes(16).toString('hex')})).toString('base64url');
  return redirect({'Set-Cookie':cookie(p+'.'+mac(p,c.key),Math.max(1,Math.floor((exp-now)/1000)))});
 }
 if(action)return reply('Not found',404);
 if(!session)return reply(head?null:gate(c));
 return reply(head?null:demo.replaceAll('__RECIPIENT_HTML__',()=>esc(c.recipient)).replace('__SESSION_EXPIRY__',String(session.exp)).replace('__SCHOOL_ENABLED__',oauthConfig()?'yes':'no').replace('__SCHOOL_PROFILE_URI__',encodeURIComponent(JSON.stringify(schoolProfile(req,c,session,now))).replace(/'/g,'%27')));
}
export default {fetch:handle};
