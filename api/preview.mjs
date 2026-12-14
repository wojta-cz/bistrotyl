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
function readCookie(req){return (req.headers.get('cookie')||'').split(';').map(x=>x.trim()).find(x=>x.startsWith(COOKIE+'='))?.slice(COOKIE.length+1)||'';}
function valid(req,c,now){const token=readCookie(req);if(token.length>1024)return null;const [p,s,...extra]=token.split('.');if(!p||!s||extra.length||!same(s,mac(p,c.key)))return null;try{const v=JSON.parse(Buffer.from(p,'base64url').toString('utf8'));return Number.isSafeInteger(v.exp)&&v.exp>now&&v.exp<=c.end&&v.ver===c.version?v:null;}catch{return null;}}
function cookie(value,seconds){return `${COOKIE}=${value}; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=${seconds}`;}
function reply(body,status=200,extra={}){return new Response(body,{status,headers:{...HEADERS,'Content-Type':'text/html; charset=utf-8',...extra}});}
function gate(c,{error='',expired=false,unconfigured=false}={}){const date=c?new Intl.DateTimeFormat('cs-CZ',{dateStyle:'long',timeStyle:'short',timeZone:'Europe/Prague'}).format(c.end):'';return `<!doctype html><html lang="cs"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow,noarchive,nosnippet"><link rel="icon" href="/icon.svg"><title>BISTRO. – Soukromá ukázka</title><style>*{box-sizing:border-box}body{margin:0;min-height:100svh;display:grid;place-items:center;padding:24px;background:#f6f6f6;color:#111;font:16px/1.55 system-ui}main{width:min(100%,440px);background:white;border:1px solid #ddd;border-radius:24px;padding:clamp(24px,6vw,48px);animation:enter .5s ease both}h1{font-size:64px;letter-spacing:-.09em;margin:8px 0 12px;line-height:1}h2{font-size:22px;letter-spacing:-.04em;margin:0}p{margin:12px 0;color:#555}.eyebrow{font-size:11px;font-weight:750;letter-spacing:.15em;text-transform:uppercase}label{display:block;font-weight:650;margin-top:24px}input,button{font:inherit;width:100%;border-radius:12px;min-height:52px;padding:12px 14px}input{border:1px solid #888;margin:8px 0 12px}button{background:#111;color:white;border:0;font-weight:700;cursor:pointer;transition:transform .18s}button:active{transform:scale(.97)}:focus-visible{outline:3px solid #111;outline-offset:4px}.error{border-left:3px solid #111;padding-left:12px;color:#111}footer{border-top:1px solid #ddd;margin-top:28px;padding-top:18px;font-size:12px;color:#555}@keyframes enter{from{opacity:0;transform:translateY(14px)}to{opacity:1;transform:none}}@media(prefers-reduced-motion:reduce){*{animation:none!important;transition:none!important}}</style></head><body><main><div class="eyebrow">Neveřejná produktová ukázka</div><h1>bistro.</h1><h2>${unconfigured?'Ukázka se připravuje':expired?'Platnost ukázky vypršela':'Vítejte v demu.'}</h2><p>${unconfigured?'Přístup zatím nebyl nastaven.':expired?'Pro nový přístup kontaktujte autora.':'Interaktivní prototyp připravený pro '+esc(c.recipient)+'.'}</p>${error?`<p class="error" role="alert">${esc(error)}</p>`:''}${!expired&&!unconfigured?`<form action="/api/preview?action=login" method="post"><label for="code">Přístupový kód</label><input id="code" name="code" type="password" autocomplete="current-password" required maxlength="512" placeholder="Zadejte kód"><button type="submit">Otevřít ukázku →</button></form><p style="font-size:12px">Přístup do ${esc(date)} (Praha).</p>`:''}<footer>© 2026 Vojtěch Vlach<br>Neveřejný demonstrační prototyp určený k posouzení nabídky. Přístup nezahrnuje licenci ke kopírování, šíření ani komerčnímu využití.</footer></main></body></html>`;}
// Best-effort instance-local throttling; not a distributed limiter.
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
 if(method==='POST'){
  if(!sameSite(req))return reply(gate(c,{error:'Přihlášení bylo z bezpečnostních důvodů odmítnuto (403). Otevřete původní adresu ukázky přímo v prohlížeči a zkuste to znovu.'}),403);
  if(action==='logout')return redirect({'Set-Cookie':cookie('',0)});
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
 return reply(head?null:demo.replaceAll('__RECIPIENT_HTML__',()=>esc(c.recipient)).replace('__SESSION_EXPIRY__',String(session.exp)));
}
export default {fetch:handle};
