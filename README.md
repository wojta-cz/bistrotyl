# BISTRO. 4.0 — soukromé preview pro Vercel

Původní interaktivní prototyp (zákazník, 3D konfigurátor, kuchyně, pokladna, backoffice) se posílá až po serverovém přihlášení. Bez externích závislostí nebo databáze.

## Nasazení

1. Rozbal ZIP. Vytvoř **soukromý** GitHub repozitář a nahraj obsah složky (včetně `api`, `private`, `public`, `vercel.json` a `package.json`). Nepoužívej původní veřejný HTML soubor jako index.
2. Vercel → Add New → Project → import repozitáře. Framework Preset: Other. Root Directory: kořen projektu. Konfigurace v `vercel.json` nastavuje veřejný výstup na `public` (jen ikona a robots.txt). Build Command není potřeba. Před nasazením přidej následující proměnné prostředí (Production; případně i Preview, pokud jej potřebuješ).

| Název | Hodnota |
|---|---|
| `PREVIEW_CODE` | unikátní náhodný kód minimálně 24 znaků; tento pošli příjemci |
| `SESSION_SECRET` | nezávislé náhodné tajemství minimálně 32 znaků; nikomu neposílej |
| `PREVIEW_EXPIRES_AT` | absolutní datum a čas s časovým pásmem, např. `2026-12-28T23:59:59+01:00` (uprav podle dne odeslání) |
| `PREVIEW_RECIPIENT` | jméno bistra / příjemce; zobrazí se jako vodoznak |

Bez správné konfigurace se ukázka bezpečně neotevře. Pro vytvoření dvou nezávislých náhodných hodnot spusť v terminálu dvakrát:

```sh
node -e "console.log(require('node:crypto').randomBytes(32).toString('base64url'))"
```

3. Deploy. Pokud jsi proměnné přidal až po nasazení, proveď Redeploy.
4. Zkontroluj veřejnou URL v anonymním okně: musí zobrazit přístupový formulář. Zkontroluj také `/api/preview` bez cookie a že `/private/demo.mjs`, `/index.html` a `/sw.js` nejsou veřejně dostupné. Zadej kód, vyzkoušej všechny čtyři role, odhlas se. Pošli pouze URL a samostatně přístupový kód.

CLI alternativa: `npx vercel` (propojení projektu), přidej proměnné v dashboardu a poté `npx vercel --prod`. Ponech repozitář neveřejný.

## Změna přístupu

Změň `PREVIEW_CODE` nebo `SESSION_SECRET` a nasazení zopakuj. Staré podpisy cookie budou na novém nasazení neplatné. Změna proměnných **neaktualizuje dřívější deploymenty** — zkontroluj jejich ochranu/odstraň stará nasazení i všechny staré veřejné verze dema. Každé otevření chráněné stránky je ověřeno na serveru. Platnost cookie je nejvýše 8 hodin a nikdy nepřesahuje nastavenou expiraci; otevřená stránka kontroluje platnost každých 30 sekund, při návratu do okna a při vypršení cookie. Odhlášení odstraní cookie aktuálního prohlížeče, neodvolává jednotlivé dříve zkopírované tokeny.

## Lokální zkouška

Node.js 22+. Zkopíruj `.env.example` do `.env`, vyplň hodnoty podle tabulky a spusť:

```sh
npm test
node --env-file=.env local.mjs
```

Otevři `http://localhost:3000`. Secure cookie je určena pro HTTPS; moderní prohlížeče zpravidla povolují localhost. Produkční nasazení na Vercelu používá HTTPS. Nepoužívej testovací kódy z testů v produkci.

## Co ochrana skutečně umí

- HTML/JS dema nejsou staticky publikované. Server je vrátí až po ověření podepsané HttpOnly/Secure/SameSite cookie. Přístupový kód a podpisové tajemství nejsou v HTML ani JS klienta.
- `robots.txt` zakazuje crawling všem robotům; X-Robots-Tag a meta robots žádají zákaz indexace, archivace a úryvků. Nejde o vynutitelný zákaz pro všechny AI nástroje.
- Personalizovaný vodoznak, zákaz vložení do cizího iframe, no-store pro chráněné odpovědi. V preview je záměrně vypnutá instalace PWA a service worker/offline cache. Použij novou doménu, kde předtím neběžela nechráněná PWA.
- Jednoduché omezení počtu pokusů o přihlášení funguje pouze v rámci jedné běžící instance serveru; nejde o distribuovaný rate limit. Pro zvýšenou ochranu použij Vercel Firewall nebo externí sdílený limiter. Silný náhodný kód je nutný.
- Po přihlášení lze frontend stále získat z prohlížeče, odstranit vodoznak, uložit stránku či zachytit její snímek. Tuto možnost nelze spolehlivě zakázat. Obfuskace zde není použita, aby nebyla poškozena funkčnost prototypu. Ochrana neslouží jako DRM ani jako záruka autorských práv.
- Ukázka používá původní lokální simulaci, ne skutečná data, platby nebo produkční backend. Role jsou demonstrační, nikoli bezpečnostní oprávnění k reálným datům.
- Vercel nasazení je potřeba ověřit ve vlastním účtu; automatický test zde ověřuje serverový handler, nikoli samotnou infrastrukturu Vercelu.
