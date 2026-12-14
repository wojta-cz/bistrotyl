import {test} from 'node:test';
import assert from 'node:assert/strict';
import {handle} from '../api/preview.mjs';
import {readdir} from 'node:fs/promises';
const code='test-only-code-not-for-production-12345';
const base='https://preview.example';
function req(path='/',opts={}){return new Request(base+path,opts);}
function login(value=code,headers={}){return req('/api/preview?action=login',{method:'POST',headers:{'content-type':'application/x-www-form-urlencoded',origin:base,...headers},body:new URLSearchParams({code:value})});}
const options=c=>({headers:{cookie:c}});
function setup(){process.env.PREVIEW_CODE=code;process.env.SESSION_SECRET='test-secret-very-long-32-or-more-characters';process.env.PREVIEW_EXPIRES_AT=new Date(Date.now()+3600000).toISOString();process.env.PREVIEW_RECIPIENT='Školní bistro <test>';} 
test('protected demo: complete server flow',async()=>{setup();
 for(const path of ['/','/?role=admin','/api/preview','/api/preview?role=staff']){const r=await handle(req(path));assert.equal(r.status,200);const h=await r.text();assert.match(h,/Přístupový kód/);assert.doesNotMatch(h,/initialIngredients/);assert.equal(r.headers.get('cache-control'),'private, no-store, max-age=0, must-revalidate');}
 assert.equal((await handle(req('/api/preview?action=session'))).status,401);
 assert.equal((await handle(login('wrong'))).status,401);
 assert.equal((await handle(login(code,{origin:'https://other.example'}))).status,403);
 const r=await handle(login());assert.equal(r.status,303);assert.equal(r.headers.get('location'),'/');const raw=r.headers.get('set-cookie');assert.match(raw,/HttpOnly; Secure; SameSite=Strict/);const c=raw.split(';')[0];
 const d=await handle(req('/?role=shop',options(c)));assert.equal(d.status,200);const html=await d.text();assert.match(html,/initialIngredients/);assert.match(html,/Školní bistro &lt;test&gt;/);assert.doesNotMatch(html,/serviceWorker|__SESSION_EXPIRY__|__RECIPIENT_HTML__/);assert.doesNotMatch(html,new RegExp(code));
 assert.equal((await handle(req('/api/preview?action=session',options(c)))).status,204);
 assert.equal((await handle(req('/api/preview?action=session',options(c+'x')))).status,401);
 const out=await handle(req('/api/preview?action=logout',{method:'POST',headers:{cookie:c,origin:base}}));assert.equal(out.status,303);assert.match(out.headers.get('set-cookie'),/Max-Age=0/);
 process.env.PREVIEW_CODE+='rotated';assert.equal((await handle(req('/api/preview?action=session',options(c)))).status,401);
 process.env.PREVIEW_EXPIRES_AT=new Date(Date.now()-1000).toISOString();const e=await handle(req('/',options(c)));assert.equal(e.status,410);assert.doesNotMatch(await e.text(),/initialIngredients/);
 delete process.env.SESSION_SECRET;const missing=await handle(req('/'));assert.equal(missing.status,503);assert.doesNotMatch(await missing.text(),/initialIngredients/);
 assert.deepEqual((await readdir(new URL('../public/',import.meta.url))).sort(),['icon.svg','robots.txt']);
});
