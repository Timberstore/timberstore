# Návrh samostatnej automatickej obnovy Meta tokenu

**Stav: návrh na samostatné technické schválenie. Žiadny rotátor, cloudová služba ani nové oprávnenie neboli zavedené.** Bežné aktualizácie snímok automatizuje existujúci job po autorizácii. Zatiaľ jediným opakovaným úkonom majiteľa pri platnom tokene zostáva obnova tokenu a zosúladenie času expirácie. Fotografie, popisy a odkazy sa ručne nedodávajú.

## Životný cyklus a súčasný minimálny zásah

Pri **Instagram API with Instagram Login** sa po výmene krátkodobého tokenu vydá dlhodobý token typicky na 60 dní. Meta umožňuje obnoviť ešte platný dlhodobý token, ak je starý aspoň 24 hodín. Obnova je GET na `https://graph.instagram.com/refresh_access_token` s `grant_type=ig_refresh_token` a `access_token`. Výsledkom je token a `expires_in`. Token alebo jeho oprávnenie sa môže zneplatniť aj skôr. Expirujúci token je potrebné obnoviť pred expiráciou. Pri expirácii alebo odvolanom súhlase je potrebná nová autorizácia účtu. [Meta Business Login](https://developers.facebook.com/documentation/instagram-platform/instagram-api-with-instagram-login/business-login/)

Praktický postup do nasadenia samostatného riešenia:

1. Pri upozornení o 14 dňoch do expirácie použiť bezpečný existujúci Meta klient, ktorý nič citlivé neloguje. Pre vlastné firemné použitie možno získať nový dlhodobý token aj cez autorizovaný dashboard, ak ho Meta pre aplikáciu ponúka. Pri programovej obnove neposielať credential do prehliadačového URL, shell argumentu, logovania príkazov, artefaktov alebo verejného HTTP proxy logu.
2. Zapísať výsledok do `META_INSTAGRAM_TOKEN` v GitHub Actions. Z tej istej odpovede aktualizovať `META_INSTAGRAM_TOKEN_EXPIRES_AT` ako UTC. Overiť read-only volaním účtu a médií, prípadne spustením monitorovanej aktualizácie z `main` po schválení. Screenshoty z miest zobrazujúcich token sa nezdieľajú.
3. Po zlyhaní prípravy alebo zápisu je vzdialená posledná funkčná sada stále dostupná. Pri červenom reminderi a zelenom publikačnom jobe netreba ručne meniť fotografie. Overiť treba iba čas expirácie a token.

## Preferovaná architektúra s hranicou na úrovni oprávnení

Ak Timber Store má spravovaný trezor s politikami na úrovni jednotlivej položky, uložiť **token a jeho expiráciu v jednej verziovanej položke**. GitHub publikačný job získa cez OIDC krátkodobé právo **čítať jednu konkrétnu položku**. Zápis k položke má iba oddelená identita rotátora. Pri tomto návrhu sa GitHub Actions secrets automaticky neprepisujú a pracovná úloha nepotrebuje dlhodobé GitHub prihlasovacie údaje. Treba schváliť poskytovateľa, identitu, prípadné náklady a spôsob prevádzky. Príkladom mechanizmu je AWS Secrets Manager s IAM politikou na presný ARN secretu a krátkodobá rola cez GitHub OIDC. [GitHub OIDC v AWS](https://docs.github.com/en/actions/how-tos/secure-your-work/security-harden-deployments/oidc-in-aws) · [AWS Secrets Manager politiky](https://docs.aws.amazon.com/secretsmanager/latest/userguide/auth-and-access_iam-policies.html)

- Čítacia rola poskytuje prístup iba k požadovanej položke, bez výpisu alebo zmeny ostatných secrets. Dôvera OIDC musí mať konkrétny repozitár, audience a hranicu pre produkčný kontext. Ak GitHub použije OIDC subject prostredia, toto chránené prostredie musí povoľovať iba `main`. Publikovanie z PR alebo cudzieho refu sa nepovoľuje. Až následná implementácia by pridala minimálne `id-token: write` k oprávnenému jobu, aby sa získal krátkodobý cloudový token.
- Rotátor má právo len k presnému objektu a vykonáva len autorizované volanie Meta. Rotovať s rezervou, napríklad keď do evidovanej expirácie ostáva 30 dní. Nový token, čas získania a expiráciu uložiť spolu. Rotácia má jedno spracovanie naraz, bez prepisu novšej verzie, s najprv bezpečne uloženou čakajúcou verziou, následným overením účtu a čítania médií a až po verifikácii prepnutím aktívnej verzie. Pri výpadku trezoru treba alarmovať a uchovať posledný publikovaný obsah. Nespoliehať sa na to, že predchádzajúci token bude po vydaní nového ešte fungovať.
- Výstup rotátora obsahuje len stav, čas a informáciu o expirácii. Telo Meta odpovede, token, šifrovaná hodnota, URL s credentialmi a surové výnimky nepatria do GitHub logov, outputs, artefaktov ani verejného repozitára. Podľa dostupnosti zvoliť nastaviteľný alert a read-only dohľad, ktorý zistí aj chýbajúci naplánovaný beh.

## Ak externý trezor nie je dostupný

Alternatíva je oddelený broker s GitHub App nainštalovanou len na `Timberstore/timberstore`, krátkodobým installation tokenom a výhradne repository **Secrets: write** plus implicitné metadata. App privátny kľúč by bol uložený a používaný mimo publikačného jobu. Broker by spravoval jeden zložený secret, ktorý obsahuje token aj expiráciu, a šifroval ho repository verejným kľúčom podľa GitHub API. Tým netreba prideliť aj právo na zápis Variables. [GitHub Actions Secrets REST API](https://docs.github.com/en/rest/actions/secrets)

**GitHub permission Secrets: write nemožno týmto API obmedziť na jeden názov secretu.** Kontrola mena v brokeri obmedzí funkcionalitu za normálnych okolností, ale pri kompromitácii identita môže meniť aj iné secrets v tom istom repozitári. Environment secrets majú iný model oprávnení a nedávajú automaticky zápis len do jedného tajomstva. Preto je preferovaný vyššie popísaný trezor s politikou na úrovni presného objektu. Ak nie je dostupný ani schválený bezpečný trezor, ponechať monitor a včasné upozornenie namiesto rozšírenia oprávnení. Neboli zisťované ani vytvárané účty, roly, kľúče alebo secrets.

## Akceptácia pred pridelením práv a aktiváciou

1. Majiteľ potvrdí konkrétny trezor, účet a presný identifikátor jediného secretu. Bez schválenej služby ostane aktívny manuálny postup s upozornením.
2. V oddelenom testovacom prostredí overiť, že publikačná rola nedokáže zapísať ani jeden secret a nedokáže čítať susednú položku. Rotátor musí dostať zamietnutie zápisu na susednú položku. OIDC pokusy z iného repozitára, neautorizovaného prostredia alebo vetvy sa musia odmietnuť.
3. Automatizovane overiť expiráciu, chybu Meta 429 alebo 5xx, odvolanie súhlasu, stratu konektivity pred a po uložení čakajúcej verzie a súbežné spustenie. Po výpadku uloženia opakovať spracovanie bezpečne, bez zapísania credentialu do GitHub logu. Overiť, že posledná galéria je dostupná aj pri neúspešnej rotácii.
4. Najprv nasadiť oddelenú skúšku bez produkčného tokenu. Autorizovaná aktivácia príde až po úspešnej skúške, schválení nákladov a pridelení testom overených práv. Uloženie skutočného tokenu a zapnutie harmonogramu ostávajú samostatným rozhodnutím.
