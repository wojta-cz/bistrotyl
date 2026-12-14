# BISTRO. 6.0 — soukromé preview pro Vercel

Původní interaktivní prototyp (zákazník, 3D konfigurátor, kuchyně, pokladna, backoffice) se posílá až po serverovém přihlášení. Bez externích závislostí nebo databáze.

## Nasazení

1. Rozbal ZIP. Vytvoř **soukromý** GitHub repozitář a nahraj obsah složky (včetně `api`, `private`, `public`, `vercel.json` a `package.json`). Nepoužívej původní veřejný HTML soubor jako index.
2. Vercel → Add New → Project → import repozitáře. Framework Preset: Other. Root Directory: kořen projektu. Konfigurace v `vercel.json` nastavuje veřejný výstup na `public` (jen ikona a robots.txt). Build Command není potřeba. Před nasazením přidej následující proměnné prostředí (Production; případně i Preview, pokud jej potřebuješ).

| Název | Hodnota |
|---|---|
| `PREVIEW_CODE` | minimálně 6 znaků (např. BISTRO pro krátké demo); doporučený je dlouhý náhodný kód |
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

Node.js 22+. Vytvoř `.env` a vyplň hodnoty podle tabulky a spusť:

```sh
npm test
node --env-file=.env local.mjs
```

Otevři `http://localhost:3000`. Secure cookie je určena pro HTTPS; moderní prohlížeče zpravidla povolují localhost. Produkční nasazení na Vercelu používá HTTPS. Nepoužívej testovací kódy z testů v produkci.

## Co ochrana skutečně umí

- HTML/JS dema nejsou staticky publikované. Server je vrátí až po ověření podepsané HttpOnly/Secure/SameSite cookie. Přístupový kód a podpisové tajemství nejsou v HTML ani JS klienta.
- `robots.txt` zakazuje crawling všem robotům; X-Robots-Tag a meta robots žádají zákaz indexace, archivace a úryvků. Nejde o vynutitelný zákaz pro všechny AI nástroje.
- Personalizovaný vodoznak, zákaz vložení do cizího iframe, no-store pro chráněné odpovědi. V preview je záměrně vypnutá instalace PWA a service worker/offline cache. Použij novou doménu, kde předtím neběžela nechráněná PWA.
- Jednoduché omezení počtu pokusů o přihlášení funguje pouze v rámci jedné běžící instance serveru; nejde o distribuovaný rate limit. Pro zvýšenou ochranu použij Vercel Firewall nebo externí sdílený limiter. Krátký kód je snadno uhodnutelný; pro skutečně neveřejnou ukázku použij dlouhý náhodný kód.
- Po přihlášení lze frontend stále získat z prohlížeče, odstranit vodoznak, uložit stránku či zachytit její snímek. Tuto možnost nelze spolehlivě zakázat. Obfuskace zde není použita, aby nebyla poškozena funkčnost prototypu. Ochrana neslouží jako DRM ani jako záruka autorských práv.
- Ukázka používá původní lokální simulaci, ne skutečná data, platby nebo produkční backend. Role jsou demonstrační, nikoli bezpečnostní oprávnění k reálným datům.
- Vercel nasazení je potřeba ověřit ve vlastním účtu; automatický test zde ověřuje serverový handler, nikoli samotnou infrastrukturu Vercelu.

## Novinky 6.0

- Domovská stránka se mění podle aktivní objednávky. Historie umožňuje zopakovat vydanou objednávku do košíku s aktuálními cenami a kontrolou dostupnosti. Recepty lze uložit z 3D konfigurátoru.
- Fronta a odhad přípravy vycházejí z počtu zbývajících položek, pořadí a nastavení kapacity přípravy. Jde o orientační odhad, ne garantovaný čas. Předobjednávky se vztahují k nejbližší pracovní přestávce. Výchozí limit: 10 předobjednaných položek z 25 celkových; lze změnit v Backoffice.
- Jedna aktivní objednávka na lokální identitu; nová je možná až po výdeji nebo zrušení. V podporovaných prohlížečích se odeslání navíc serializuje přes Web Locks. Nový prohlížeč začíná bez ukázkových objednávek; existující lokální data se zachovávají.
- QR výdejní kód obsahuje BISTRO-<číslo>. Pokladna jej přijímá přes čtečku emulující klávesnici nebo ruční zadání čísla. Nejde o bezpečnostní token ani kamerový skener.
- Upozornění v aplikaci a volitelně systémová Notification API v otevřené stránce. Nejde o Web Push; po zavření stránky upozornění nepřijde. Přechody respektují prefers-reduced-motion.

## Volitelné přihlášení školním účtem (Google Workspace)

Pro běžnou demonstraci není nutné nic měnit. Pro skutečné ověření školní identity vytvoř v Google Cloud OAuth klienta typu Web application. Nastav obrazovku souhlasu (podle pravidel školy; při testování přidej oprávněné testovací uživatele), autorizovanou redirect URI přesně podle produkční URL a tyto Vercel Environment Variables:

| Název | Hodnota |
|---|---|
| GOOGLE_CLIENT_ID | ID OAuth klienta |
| GOOGLE_CLIENT_SECRET | Tajemství OAuth klienta, nikdy do repozitáře |
| SCHOOL_DOMAIN | Ověřená doména školního Google Workspace, např. gjkt.eu, pokud ji škola skutečně používá |
| GOOGLE_REDIRECT_URI | https://TVA-DOMENA/api/preview?action=school-callback |

Po redeploy se na domovské stránce objeví tlačítko školního přihlášení. Server používá OAuth authorization code + PKCE, kontrolu state, ověřený e-mail i hosted domain. Školní identita je oddělena od přístupového kódu preview. Přihlášení není povinné v demonstračním režimu. Google integraci je nutné otestovat s reálným školním účtem a souhlasem správce.

**Důležité:** ověřená identita nezajišťuje centrální účty objednávkového systému. Objednávky, oblíbené recepty, kapacita a role zůstávají v localStorage. Mezi zařízeními nejsou synchronizované a omezení jedné objednávky nelze produkčně vynutit bez databáze a serverové autorizace. Nepoužívej demo pro skutečný provoz ani reálné osobní údaje studentů. Produkční nasazení potřebuje centrální transakční databázi, role a Web Push backend.

## Promo nabídka a ergonomie 6.0

- V přehledu Backoffice lze povolit akci toust + limonáda a nastavit slevu za dvojici. Výchozí demonstrační sleva je 10 Kč. Košík ukazuje slevu samostatně, pokladna dostává výslednou cenu. Při změně ceny před odesláním je nutná nová kontrola košíku.
- Nový přístupový formulář, adaptivní rozložení domovské stránky, větší dotykové cíle, animované přechody, omezené překreslování 3D modelu v klidu a respektování prefers-reduced-motion. 60 FPS je výkonový cíl, ne ověřená garance.
- Před předáním klientovi zkontrolujte na reálném mobilu: přihlášení, nabídku, 3D konfigurátor, uložení receptu, košík, jednu aktivní objednávku, změnu stavu v kuchyni, QR výdej a cenu se slevou. Změny v lokálním demu se sdílejí jen v rámci stejného prohlížeče a režimu. Školní OAuth nemění demo role na produkční oprávnění.
