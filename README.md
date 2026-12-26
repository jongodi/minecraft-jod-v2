# JOÐ: Minecraft-vefurinn okkar

Vefur fyrir Minecraft-einkaþjón JOÐ á **play.jodcraft.world**.

Byggt með Next.js 16, TypeScript og CSS. Almennu síðurnar nota ekkert viðmótsrammaverk; Motion (`motion`) sér aðeins um bendlahreyfingar (kort, myndir, valmynd).

## Vefurinn

Forsíðan er sneið úr heiminum sjálfum: bærinn okkar, skorinn út niður að berggrunni og svífandi á himni, með herbergjum vefsins gröfnum í hliðina á honum. Titillinn, *Heimur JOÐ síðan sumarið 2024*, er byggður í bergið úr blokkum, og nöfn herbergjanna yfir dyrunum. Hönnunin er skjalfest í `DESIGN.md`.

Bærinn er ekki teiknaður eftir minni. Hver blokk á honum, hver luktarstaur og hvert dýr í dýragarðinum hefur sömu lögun og sömu mynd og á þrívíddarkortinu, því hvort tveggja er lesið þaðan; birtan er okkar, reiknuð geisla fyrir geisla. Herbergin í berginu eru smíðuð úr sömu blokkum, og þegar farið er inn í eitt þeirra stendur maður í því. Þetta er samt mynd og breytist ekki sjálf þegar byggt er; sjá **Kubburinn teiknaður** að neðan.

Letrið er Joðletur, ein skrá sem er 3 kB, teiknuð á átta pixla rist með öllum íslenskum stöfum (`src/app/fonts/jodletur.woff2`; `jodletur.ttf` er sama letur fyrir tengilspjöldin og myndirnar í bréfunum, og bréfin sjálf sækja það í `public/email-fonts`). Það er aðeins skarpt í margfeldi af átta pixlum, svo allar stærðir í `src/app/tokens.css` eru það.

**Tengilspjöldin.** Hlekkur í spjalli ber mynd af því sem hann leiðir á, teiknaða úr myndum vefsins sjálfs (`src/lib/card.tsx`): forsíðan kubbinn með stöðu þjónsins, Taflan herbergið með þremur nýjustu miðunum, Harðhausar vegginn með hausum hópsins, veggur félaga hausinn hans á platta og myndina sem hann valdi, skilti fjölina með orðunum, spilakvöld hellinn með bálinu og staður myndina sína með miða á. Þau fara út sem JPEG, 60 til 140 kB, því spjallforrit sleppa stórum myndum.

| Herbergi | Lykill | Það sem er þar |
|---|---|---|
| Taflan | 1, `/taflan` | Tilkynningataflan, á síðu út af fyrir sig (sjá **Taflan sem síða**). Dyrnar á kubbnum, takkinn 1 og gamla slóðin `/#taflan` leiða allar þangað. Fjöldinn við dyrnar er það sem þú hefur ekki séð. |
| Harðhausar | 2, `/#eftirlyst` eða `/crew` | Hópurinn (hausarnir leiða á veggina, þau sem eru inni eru græn) og haus á platta fyrir hvert met í leiknum: sá sem á metið, og á fjölinni við hliðina talan stór, viðurnefnið, þau tvö sem koma næst og sá sem bætti mestu við sig í vikunni. Fremst og stærst hangir *Harðasti hausinn á JOÐ*, sá sem á flest metin, með öllum viðurnefnum sínum (`hardest`, `outlaws.ts`). Fimm þeirra eru titlarnir úr leiknum (sjá **Titlarnir**). |
| Spilakvöld | 3, `/#kvold` | Hellirinn með bálinu: kveikja, svara, velja tíma, kveikja á þjóninum, setja í dagatalið. Við eldinn sitja þau sem komast á næsta kvöld, eða þau sem eru inni núna sé ekkert framundan (`src/lib/felagi.ts`). Innar er annállinn. |
| Á hillunni | 4, `/#hillan` | Kista með gagnapökkunum, einum í hólfi, hver með sinn hlut (`packGlyphs.ts`; hlutirnir eru teiknaðir í `scripts/sneid/hlutir.py`), og textareitur leiksins um hvern. |
| Myndir | 5, `/#myndir` | Skjámyndirnar á vegg, og listi yfir staðina í heiminum sem leiðir út að hverjum. |
| Taka mið | 6, `/#einvigi` | Þrjú skot. Skotmarkið birtist einhvers staðar á veggnum og það þarf að hitta það: skot við hliðina á því er *Framhjá*, skot áður en það birtist *Of snemma*, og eftir þrjár sekúndur dettur það. Með lyklaborði hittir örvalykill í átt að því. Besti tíminn fer á spjaldið sem Beinagrindin og hvert skot gefur dýr eftir hraða: kjúkling, kind, úlf eða dreka (`bestAimMs`; tímar gamla leiksins, þar sem nóg var að ýta hvar sem er, eru geymdir í `bestDrawMs` en ekki sýndir). Reglurnar eru í `src/components/sneid/skot.ts`. |
| Gáttin | 7, `/#flug` | Þrívíddarkortið á öllum skjánum, í sama ljósi og forsíðan. Gengið er gegnum gáttina (sjá að neðan) meðan það hleðst. *Nótt*, hausar þeirra sem eru inni til að elta, og kort hinna stöðvanna. |

Dragðu kubbinn, farðu nær með hjólinu eða tveimur fingrum, og ýttu á byggingu til að fara að henni (nafnið birtist undir bendlinum, og öll nöfnin þegar nær er komið): þá sést mynd, hverjir byggðu og hnitin, með *Sjá í 3D* og *Deila*. Slóðin fylgir með (`/stadur/<id>`), svo hana má senda, og *til baka* í vafranum leiðir aftur upp í heiminn. Staður sem er ekki á kubbnum er sýndur án ferðarinnar. Þau sem eru inni standa á kubbnum þar sem þau standa í leiknum. Örvarnar færa sjónina, eða fletta milli staða þegar komið er að einum; + og - fara nær og fjær, 0 sýnir allan heiminn, E opnar *Meira*, T spjallið og Escape leiðir upp. Þau úr hópnum sem eru inni og standa á kubbnum sjást þar, haus og nafn, og færast á fimm sekúndna fresti; standi nokkur þétt saman fá þau eitt nafnspjald úr fjarlægð („5 saman“) og hvert sitt þegar nær er komið.

**Tími dags** er sólarhringur. Hann byrjar á því sem klukkan er í Reykjavík, svo á kvöldin er kveikt í gluggunum; *núna* færir hann þangað aftur. Birturnar eru þrjár (dagur, sólsetur, nótt) hver með sínum skýjum. Sú sem ræður mestu á stundinni kemur fyrst, sé hún milli tveggja kemur hin þegar vafrinn hvílist, og allar þrjár eru sóttar þegar línan er snert; á milli þeirra dofnar ein inn í aðra (`birta`, `ljosin` og `himinn` í `src/components/sneid/rum.ts`).

**Hraunið.** JOÐ er höggvið í bergið og fullt af hrauni, sem rennur niður í hraunhaf neðst og fram af heiminum. Það er á hreyfingu: `src/effects/hraun.ts` reiknar það eins og leikurinn gerði sjálfur árið 2009, og `src/effects/Hraun.tsx` leggur það á vesturhliðina eins og myndavélin sér hana, aðeins þar sem hraun er á myndinni. Það stendur kyrrt undir `prefers-reduced-motion`, meðan herbergi er opið og þegar hliðin sést ekki.

Uppi til hægri er staða þjónsins: hausar þeirra sem eru inni, annars hvort kveikt er eða hvenær það var síðast, og næsta spilakvöld. Spjallið prentar það sem gerðist síðan síðast (`/api/chat`, `src/components/badlands/Chat.tsx`); í síma er það opnað úr *Meira*. *Meira* er hlémynd leiksins: hnappadálkur yfir myrkvuðum heiminum. Guli textinn þar er staðreynd um heiminn; ýttu á hann og sú næsta kemur. Í desember snjóar, jólasveinn dagsins felur sig á kubbnum, og flugeldar fara upp á gamlárskvöld og þegar öll sem sögðust mæta eru komin (`src/effects/Vedur.tsx`).

Kjölfestan segir hvað er opið, svo tenglar virka hvaðan sem er og bakktakkinn leiðir alltaf aftur upp. Eldri tenglar virka áfram: `#hopur` opnar Harðhausar, en spilakvöldið á `/kvold`, `#birgdir` opnar *Meira*, og `#heimur` er síðan sjálf (`opensAt` í `rum.ts`).

Aðrar síður liggja í jörðinni undir bænum: gras efst, berg undir og sama röð neðst með nöfnum herbergjanna (`src/components/sneid/Umgjord.tsx`, `Jardlag.tsx`).

**Kubburinn teiknaður.** `scripts/sneid/teikna.sh` teiknar allt upp á nýtt á um einum og hálfum tíma (gcc, node og python með numpy, scipy, opencv, cairosvg og pillow). Bærinn er lesinn af þrívíddarkortinu sjálfu, svo hver blokk á kubbnum hefur sömu lögun og sömu mynd og þar. Skrefin: `saekja.mjs` sækir flísar kortsins undir bænum af vefnum, eins og vafri gestsins gerir, `lesa.py` og `bua.py` lesa úr þeim sex milljónir flata, `likon.py` finnur þar luktina, bálið og fleira sem fer í herbergin, `stafir.py` setur orðin sem eru byggð í bergið, `berg.py` gerir sárið (grasið, moldina, bergið og vatnið frá hliðinni), `idur.py` brýtur það til (stallar, slitin horn, tættur botn, hellar) og hleypir hrauninu í stafina, `herbergi.py` smíðar herbergin úr blokkum og `kubbur.py` setur allt saman. `ljos.c` lýsir það: lág sól, himinn, birta sem kastast á milli, vatn sem sést ofan í, hraun og ljósker, í birtunum þremur og 16 díla á blokk. `myndavel.py` segir hvar myndavélin stendur, `fullt.py` teiknar hann og `ljomi.py` er ljóminn í kringum það sem lýsir. `opin.py` smíðar herbergin eins og þau eru þegar staðið er inni í þeim, breitt og hátt, með grímu af því sem stendur framan við vegginn, `munir.py` skotmarkið, rammann, plattann undir hausana og jörðina undir hinum síðunum, `himinn.py` og `himinn.c` himininn sem kubburinn hangir í (sama myndavél, skýin úr mistri sem birtan fer inn í, í þremur lögum, sniðin að lögun skjásins; `HS` er fjöldi sýna á hlið díls, `SKERA=1` sker aðeins aftur það sem er teiknað), `utsyni.py` bæinn séðan úr suðri yfir þeim með sömu skýjum á bak við, `efnid.py` fjalirnar, bitann, keðjurnar, grasið á brúninni og hraunið í *Meira*, og `utrum.py` og `ut.py` skera það í `public/sneid` og skrifa tölurnar sem síðan raðar eftir (`src/components/sneid/sneid.json`, `src/lib/sneid-haed.json`). `gatt.py` teiknar hellinn í kringum gáttina aftur, stærri, fyrir leiðina í gegn. Herbergin í berginu, orðin, hraunið og hellarnir eru í `plan-breid.txt` og `plan-mjo.txt`. Bærinn er eins og hann var þegar kortið var síðast afritað, 4. október 2026. Eftir nýtt afrit: eyddu `scripts/sneid/.vinna/town`, keyrðu `teikna.sh` og taktu nýjar myndir úr lofti (`npm run map:air`). `heimur.npz` er loftmynd af þúsund sinnum þúsund blokkum frá (-7500, -9500), sem segir hvar jörðin liggur undir húsunum (`jord.py`); hún þarf aðeins að fylgja með ef landinu sjálfu er breytt. Flísar kortsins og áferðirnar fara aldrei í safnið, aðeins myndirnar. `jolasveinn.py` er jólasveinn dagsins úr ull, `flisar.py` teiknar það litla sem er ekki úr blokkum og `taekn.py` merkið og tengilmyndina.

**Taflan sem síða.** Tilkynningataflan, þar sem allt sem gerist á JOÐ hangir, nýjast efst (`/taflan`, fyrstu dyrnar á kubbnum). Það sem félagarnir festa upp hangir sem skiltin þeirra, hvert á við staðarins, og þar má kveikja á lukt, gefa hlut, svara, taka ósk að sér og svara spurningu án þess að fara á vegg viðkomandi. Það sem þjónninn og kortið gerðu er prentað á miða við hliðina: bál sem voru kveikt, kvöld sem voru ákveðin og haldin, afrek dagsins hjá hverjum og einum, áfangar (hundraðasta dauðsfallið, fimm hundraðasta klukkustundin í heiminum, tíu þúsund verur felldar, þúsund kílómetrar á eigin fótum; daglega verkið les þá úr daglegu afritunum og skráir hvern einu sinni, `src/lib/milestones.ts`), nýir staðir og myndir á kortinu, teiknaða kortið málað upp á nýtt, nýtt afrit af þrívíddarkortinu, ný útgáfa leiksins á þjóninum (með útgáfunni sem á að opna leikinn í) og pakkar sem bættust á hilluna eða voru uppfærðir þar, allir pakkar eins dags á einum miða. Þjónninn tekur eftir því sjálfur: útgáfunni þegar staða hans er lesin, hillunni þegar henni er breytt í stjórnborðinu og einu sinni á dag (`src/lib/server-news.ts`). Dagarnir eru aðskildir með berglögunum. Síur: Allt, Myndir, Miðar, Viðburðir, Kortið, og *Til þín* þegar einhver hefur nefnt mann (`?syna=myndir` geymir síuna í slóðinni). Undir *Myndir* hanga allar myndirnar í rammum eins og leikurinn hengir mynd á vegg, dag fyrir dag, og hver opnast stór. Taflan teiknar fyrstu tuttugu hlutina og bætir við eftir því sem skrunað er niður (eða ýtt á *Sýna eldra*). *Á döfinni* við hliðina sýnir næsta spilakvöld, óskir sem bíða og spurningar sem eru opnar. Það sem bættist við síðan félaginn leit síðast við er merkt *Nýtt* (nýtt svar undir eldri færslu: *Nýtt svar*), rauður þráður er negldur þvert yfir töfluna þar sem hann hætti síðast að lesa, og fjöldinn stendur á lukt dyranna á öllum síðum, eins og leikurinn skrifar fjölda á hólf; hvenær var síðast litið við er geymt á þjóninum fyrir hvern félaga, svo það er eins í símanum og tölvunni (gestur geymir það í vafranum). Innskráður félagi festir upp beint af töflunni (`src/components/board/`, `src/lib/board.ts`, `/api/board`).

Flipinn sjálfur er lukt líka: meðan kveikt er á þjóninum er táknmynd flipans logandi lukt og titillinn segir hve mörg úr hópnum eru inni, „(3) JOÐcraft“, svo spilakvöldið sést úr flipa í bakgrunni. Sé slökkt er táknmyndin merki JOÐ. Flipi í bakgrunni spyr um stöðuna á þriggja mínútna fresti (`src/components/badlands/tabLantern.ts`). Safari heldur fyrstu táknmyndinni, svo þar sést aðeins talan.

Opni sími eða tölva vefinn án netsambands birtist skjár leiksins um rofna tengingu, *Tengingin rofnaði*, í fötum vefsins (`/offline`): „Tækið nær ekki á netið núna.“ Þjónustuforritið (`public/sw.js`, skráð í `src/app/Offline.tsx`) geymir þá einu síðu ásamt stílblöðunum og letrinu sem hún nefnir, og afhendir þær skrár úr geymslunni aðeins þegar netið bregst; allt annað er lesið beint. Það kveikir á forhleðslu síðna (navigation preload), svo beiðni um síðu bíður ekki eftir að það vakni. Það er skráð á `/sw.js?v=` með fyrstu tólf stöfunum úr `VERCEL_GIT_COMMIT_SHA` og geymir í `jod-offline-<v>`, svo hver útgáfa vefsins setur það upp á nýtt með eigin afriti af skjánum og eldra afritið fer. Án breytunnar (smíði á eigin tölvu) er það skráð á `/sw.js` og geymir í `jod-offline-local`, og í `npm run dev` er það alls ekki skráð.

Áhrifin (`src/effects/`) eru hvert um sig sjálfstæð eining og slökkva á sér undir `prefers-reduced-motion`: myndavélin yfir kubbnum (`svif.ts`), hraunið (`hraun.ts`), veðrið og umhverfishljóðið, sem kveikt er á í *Meira*.

`/crew` opnar Harðhausa, sama herbergi og `/#eftirlyst`, með eigin tengilspjaldi; bréfin leiða þangað. Innskráningartengill úr bréfi lendir þar líka, og þá hangir miði fremst á veggnum með hnappnum *Skrá mig inn* (`src/components/sneid/Tengill.tsx`). Á `/crew/<name>` er veggur hvers félaga: hausinn á platta efst og blaðið undir honum (kynning, met, tölfræði, afrek og það sem viðkomandi byggði), og þar undir allt sem félaginn hefur fest upp, nýjast efst. Afrekin eru afrek leiksins sjálfs, með íslensku heiti sínu úr leiknum, rammanum sem leikurinn teiknar (verkefni, markmið eða áskorun) og deginum sem þau unnust, nýjast fyrst, og merkt þar sem félaginn varð fyrstur hópsins. Daglega verkið les þau af þjóninum (`world/players/advancements`, `src/lib/advancements.ts`); afrek gagnapakka eru ekki talin, því vefurinn á ekkert heiti á þeim. Hausar og skinn koma frá minotar.net, með mc-heads.net til vara. Sjá **Veggirnir** hér að neðan.

**Titlarnir.** Gagnapakkinn JOÐ Titlar (`datapacks/JOD Titlar` í `jongodi/jodcraft`) gengur með fimm titla á milli manna í leiknum, og Harðhausar hafa þá undir sama heiti, eftir sömu reglu (`src/lib/titlar.ts`). Allur hópurinn er borinn saman, líka þau sem eru ekki inni, frá upphafi heimsins; hæsta talan á titilinn og handhafinn heldur honum á jöfnu.

| Titill | Fyrir | Þarf að minnsta kosti |
|---|---|---|
| Verndarinn | Árásir hraktar | eina |
| Þyrnirós | Nætur í rúmi | tíu |
| Ódauðlegi | Lifað samfleytt | einn sólarhring í leiknum |
| Berserkurinn | Skaði veittur á móti teknum | 1000 af hvorum |
| Boxpúðinn | Skaði tekinn á móti veittum | 1000 af hvorum |

Vefurinn les hver ber hvaða titil úr bók leiksins, `world/data/jodtitlar/command_storage.dat` (`src/lib/titlabok.ts`), um leið og tölurnar. Náist hún ekki, eða séu tölurnar komnar langt fram úr henni, ráða tölurnar. Breytist reglan þarf að breyta henni á báðum stöðum.

**Félagarnir í þrívídd.** `/api/felagi/<nafn>/<staða>` teiknar félaga úr skinninu hans, byggðan úr kubbunum tólf og lýstan af því sem er á staðnum: við eldinn (`eldur-1` til `eldur-4`), hausinn einn á platta (`haus`: í Harðhausum, efst á veggnum hans og á tengilmyndunum) og í heild (`spjald`). Myndirnar í bréfunum nota sömu teikningu (`src/lib/figura.ts`). CDN geymir hverja mynd í sólarhring, svo nýtt skinn sést daginn eftir.

Forsíðan er í `src/components/sneid/` með útlitið í `src/app/sneid.css`, herbergin í `herbergi.css` og `kvold.css` og gáttina í `gatt.css`. Veggirnir og taflan eru í `src/components/wall/` og `src/components/board/` með `src/app/badlands.css`, `wall.css`, `board.css` og `taflan.css`; `src/components/badlands/` geymir það sem báðir nota (stöðu þjónsins, spilakvöldin, spjallið).

## Veggirnir

Hver félagi á vegg á `/crew/<name>`. Á honum hangir hvað sem er: miði, mynd, eða miði með myndum. Ein færsla (`CrewEntry`) er texti, núll eða fleiri myndir með myndatexta hver, staður á kortinu ef við á, luktir þeirra sem kveiktu undir henni, hlutirnir sem félagarnir gáfu henni og stutt svör frá öðrum félögum. Eldri veggir með aðskildum færslum og myndum eru lesnir í þetta form við lestur (`normalizeProfile` í `src/lib/crew-types.ts`); ekkert þarf að flytja handvirkt.

**Að festa eitthvað upp.** Eigandi veggjarins sér pinnann efst: dragðu skjámyndir hvert sem er á síðuna, límdu þær (Ctrl+V), eða veldu þær; hver mynd fer strax upp í geymsluna (minnkuð í 2560 px WebP í vafranum og send beint í Vercel Blob, eins og í stjórnborðinu), fær myndatexta, og sé hún nefnd eins og leikurinn nefnir skjámyndir (`2026-09-10_20.15.33.png`) er dagsetningin lesin af nafninu. Staður er valinn úr stöðunum á kortinu. Færslu má breyta eftir á: texta, myndatexta, stað, taka myndir niður, og setja eina þeirra á plattann, þar sem hún stendur fölnuð á blaðinu undir hausnum og í ramma á tengilspjaldinu (`/crew/<name>/opengraph-image`) þegar veggnum er deilt.

**Tenglar.** Vefslóð sem skrifuð er á miða eða í svar verður að tengli: hún birtist án `https://` og stytt svo löng slóð fylli ekki skiltið, síður vefsins sjálfs opnast á staðnum og aðrar í nýjum flipa (`src/lib/note-links.ts`). Aðeins `http` og `https`.

**Óskir, spurningar og nöfn.** Pinninn festir upp miða, *ósk* eða *spurningu*. Ósk (Óskast) segir hvað vantar og hver verðlaunin eru; hún hangir sem prentuð auglýsing á skiltinu, einhver úr hópnum tekur hana að sér (sá sem setti hana upp getur losað hana frá þeim sem tók hana og lét ekki sjá sig), og þegar sá sem setti hana upp segir *Komið í höfn* fær hún rauðan stimpil og sá sem tók hana að sér er talinn meðal harðhausanna sem **Hjálparinn** (óskir uppfylltar fyrir verðlaun). Spurning hefur tvo til fjóra svarkosti; hver félagi velur einn og getur skipt um, og sá sem spurði lokar henni. @nafn í miða eða svari er tengill á vegg félagans, lýstur upp þegar það er sá sem les, og nefndi félaginn fær bréf (sjá **Póstur**). Ósk og spurning eru færslur eins og aðrar (`bounty` og `poll` á `CrewEntry`); eldri veggir þurfa enga breytingu.

**Hlutir á skiltin.** Hverju skilti má gefa hluti úr leiknum, átta talsins, og hver segir sitt: köku („Til hamingju!“), demant („Glæsilegt“), hjarta („Elska þetta“), valmúa („Fallegt“), haka („Vel unnið“), smáköku („Takk fyrir“), creeper („Sssss!“) og beinagrindarhaus („Dó úr hlátri“). Það sem hefur verið gefið hangir í fæti skiltisins á eftir luktinni, hver hlutur í sínu hólfi eins og neðst á skjánum í leiknum, og fjöldinn er skrifaður eins og leikurinn telur stafla; hlutirnir sem lesandinn gaf sjálfur bera rammann sem leikurinn setur um hólfið í hendi. Ýtt á hólf gefur hlutinn líka, eða tekur sinn aftur. Tóma hólfið á eftir þeim opnar birgðirnar: alla hlutina, og í fjólubláa reitnum úr leiknum hvað hver þeirra segir og hverjir gáfu hann (í símanum, þar sem ekkert bendir, stendur þar hver gaf hvað). Hlutur sem er gefinn skoppar inn í hólfið eins og hlutir leiksins þegar þeir eru teknir upp, með smellinum úr leiknum ef kveikt er á vindinum og eldinum. Átta hlutir og tóma hólfið fylla níu hólf, eins og í leiknum. Hver félagi gefur hvern hlut einu sinni, á hvaða skilti sem er, sínu eigin líka (`reactions` á `CrewEntry`, `POST /api/crew/<name>/entries/<id>/react`). Myndirnar eru teiknaðar á sextán pixla rist í `src/lib/item-art.ts`, og `src/app/items.css` er teiknað úr þeim; prófið heldur þessu tvennu saman og `npx vitest run -u reactions` teiknar blaðið aftur eftir breytingu.

**Myndir sem voru aldrei festar upp.** Mynd fer í geymsluna um leið og hún er sett í hólfið, áður en ýtt er á „Festa upp“. Sé hún tekin úr hólfinu er henni eytt strax, en sé flipanum lokað með myndir í hólfinu verða þær eftir í geymslunni án þess að nokkur veggur vísi á þær. Daglega verkið (`/api/cron/daily`) eyðir þeim þegar þær eru orðnar þriggja daga gamlar (`src/lib/crew-sweep.ts`). Það eyðir engu nema allir veggirnir hafi verið lesnir, lítur aðeins á myndir í möppu núverandi félaga sem eru nefndar eins og hólfið nefnir þær, og eyðir engu ef það myndi taka meirihluta myndanna eða finnur engan vegg með mynd á; þá segir það frá því í skránni. Það kostar eina aðgerð á dag í kvóta geymslunnar (listann yfir `crew/`).

**Næstu áfangar.** Undir tölunum á blaði hvers félaga standa þeir tveir áfangar sem eru næstir og hvað vantar upp á hvorn („1.000 verur felldar … 353“, „100. dauðsfallið … 7“), reiknað úr sömu tölum og línurnar fyrir ofan (`src/components/wall/NextMarks.tsx`, `src/lib/milestone-marks.ts`). Taflan segir frá áfanga daginn sem honum er náð; blaðið segir hverjir eru á leiðinni.

**Dagatal í áskrift.** Undir bálunum í herbergi hópsins er tengill („Fáðu öll kvöldin í dagatalið þitt“) sem setur öll spilakvöldin í dagatal símans í einu: `/kvold/dagatal.ics` ber hvert bál sem er komið með tíma og öll kvöldin í annálnum (`feedOf` í `src/lib/night-ics.ts`). Tengillinn er `webcal://`, sem dagatal í síma eða á Mac tekur sem áskrift og sækir svo aftur sjálft, svo nýtt bál birtist í dagatalinu án þess að neinn bæti því við og slökkt bál hverfur. Dagatal á vefnum vill fá slóðina límda inn, svo hana má líka afrita. Náist ekki í kvöldin svarar slóðin með villu fremur en tómu dagatali, svo dagatal í áskrift heldur því sem það hefur.

**Afrek unnið.** Félagi sem er skráður inn og hefur unnið afrek í leiknum síðan tækið sýndi honum síðast fær þau upp sem tilkynningu leiksins þegar hann opnar vefinn: „Afrek unnið!“, „Markmiði náð!“ eða „Áskorun lokið!“ og nafn afreksins, mest þrjár í röð (séu þau fleiri segir sú síðasta hve mörg bíða á veggnum). Afrekin eru lesin af þjóninum á meðan hópurinn spilar: þegar einhver úr hópnum sést fyrst inni, svo á hálftíma fresti á meðan einhver er inni, og einu sinni enn þegar sá síðasti er farinn (fimm mínútna verkið `/api/cron/nights`, `src/lib/advancements-beat.ts`), auk daglega afritsins. Afrek kvöldsins er því komið á töfluna, í spjallið og í tilkynninguna sama kvöld en ekki daginn eftir. Fyrsta heimsókn tækis sýnir ekkert og man þaðan í frá (`/api/crew/me/afrek`, `src/components/badlands/ownAdvancements.ts`).

**Innskráning.** Félagi kemst inn með eigin lykilorði eða með tengli frá stjórnandanum. Stjórnborðið býr til innskráningartengil (og QR-kóða) undir **Hópurinn**; tengillinn gildir í viku og fyrir fimm tæki, og má loka fyrr. Tengillinn opnar Harðhausa með miða sem nefnir félagann, og hnappurinn á miðanum skráir tækið inn í eitt ár; að opna tengilinn eyðir engu, svo póstskannar og forskoðanir, sem opna tengla til að líta á þá, nota ekki tækin upp. Þegar félagi er kominn inn velur hann sér lykilorð á veggnum (hnappurinn „Velja lykilorð“, veggurinn minnir á það þangað til), og eftir það dugar „Þetta er ég“ á hvaða síma eða tölvu sem er. Lykilorðin eru geymd sem scrypt-hass, aðskilin frá veggjunum (Redis, eða `src/data/profiles/_passwords.json` í þróun). Gleymt lykilorð hreinsar stjórnandinn í stjórnborðinu og sendir nýjan tengil; opnum tenglum félagans er lokað um leið, og nýi tengillinn verður til strax á eftir. Nýtt lykilorð á veggnum skráir önnur tæki út og lokar líka opnum tenglum, svo sá sem var skráður út kemst ekki aftur inn á sama tengli. Sé netfang skráð á félagann getur hann líka beðið sjálfur um tengil í pósti („Senda mér innskráningartengil í pósti“ undir „Þetta er ég“); sjá **Póstur** hér að neðan. Innskráður félagi sér hausinn sinn logandi í stikunni á öllum síðum og kemst þaðan á vegginn sinn. Aðgangslyklarnir í umhverfisbreytum virka áfram sem varaleið.

**Nafn og netfang.** Undir „Nafn og netfang“ á eigin vegg skráir félagi netfangið sitt, velur hvort hann vill póst um spilakvöld, og gefur nafnið sem bréfin kalla hann (til dæmis fornafnið) í stað Minecraft-nafnsins. Stjórnandinn getur líka skráð hvort tveggja í stjórnborðinu, svo hægt sé að senda tengil þeim sem hefur aldrei komið inn. Hvort tveggja er geymt aðskilið frá veggjunum (Redis, eða `src/data/profiles/_emails.json` og `_names.json` í þróun); aðeins eigandinn og stjórnandinn sjá það, og nafnið sést aðeins í bréfunum, aldrei á vefnum. Án nafns nota bréfin notandanafnið.

**Veggirnir annars staðar.** Allt sem hangir á veggjunum hangir líka á töflunni (`/taflan`), með höfði og nafni þess sem skrifaði efst á skiltinu, og þaðan má festa upp beint. Í heiminum ber staður sem eitthvað hefur verið fest við töluna á flísinni sinni, og póstkortið sýnir myndir félaganna af staðnum, hverja eitt smell frá veggnum sínum. Staður getur líka borið hverjir byggðu hann (stillt í kortaritlinum); póstkortið segir það og veggur hvers og eins telur upp það sem viðkomandi byggði. Skotbrautin (*Taka mið*) sendir besta tímann á vegginn þegar félagi er innskráður; sá fljótasti er **Beinagrindin**.

## Verkfæri

- **Stjórnborð** (`/admin`): Sex herbergi undir sömu bitum og yfir sama jarðlagi og á vefnum (`src/components/admin/Klefi.tsx`). Hver hluti er unninn í herberginu sem hann sér um: pakkarnir á lagernum, myndirnar í myndasalnum, hópurinn hjá Harðhausum og pósturinn við skrifborðið í herbergi Töflunnar; vélasalur þjónsins og kortastofan eru aðeins til hér. **Þjónninn**: staða, leikmenn inni, ræsa, stöðva og endurræsa á Exaroton, uppfærist sjálfkrafa; staða Framköllunar (*Framköllun*: hvenær hún lét síðast heyra í sér, hve margar myndir bíða á þjóninum, eru á leið á vefinn eða voru lagðar til hliðar, og síðasta villa; Framköllun sendir stöðuna undirritaða á `/api/myndavel/status` á fimm mínútna fresti, og vefurinn telur sjálfur myndirnar í biðröðinni á þjóninum); afritun þrívíddarkortsins á vefinn, og grunnkortin (*Grunnkortin*), hvert sent á vefinn með einum hnappi eða öll í einu. **Gagnapakkar**: allt um pakkana á einum stað; hvaða pakkar eru á hillunni á vefnum (sýna eða fela), röðin í kistunni, uppsett útgáfa, athugun á nýrri útgáfu á Modrinth eða GitHub, lestur skráarheita beint af þjóninum, og eigin pakkar (til dæmis JOÐ-pakkarnir) sem má bæta við, breyta, gefa mynd og eyða. **Myndir**: þær hanga í römmunum eins og á vefnum; upphleðsla, titlar, röð, sýna eða fela, og tenging við stað á kortinu. **Hópurinn**: félagarnir, nafn og netfang hvers og eins (sett inn, breytt eða fjarlægt), hvort þeir hafi valið sér lykilorð (og hnappur til að hreinsa það), hvað hangir á hverjum vegg, opnir innskráningartenglar með notkun og lokun, og nýr tengill með QR-kóða fyrir hvern og einn, eða sendur beint í pósti („Senda í pósti“), einn og sér eða í velkomubréfinu („Senda borgarabréf“). **Landakort**: ritill sem sýnir kortið nákvæmlega eins og gestir sjá það. Landslagið sjálft er málað þar: pensill og fylling mála sjó, land, gras, skóg, kletta og sand í kubbaristina, strönd teiknast sjálfkrafa þar sem land mætir sjó, og Shift heldur strokunni beinni. Hver staður getur fengið hnit í heiminum (eins og F3 sýnir þau) og stendur þá sem lukt í þrívíddarkortinu. Að auki: afturköllun, rist, örvatakkar, afritun staða og myndaval. Heiti staða, svæða og mynda eru vistuð nákvæmlega eins og þau eru skrifuð. **Póstur**: bréfin í lista og eitt þeirra á borðinu, eins og það berst, útlit þess og prufusending; sjá **Póstur** hér að neðan.

## Póstur

Vefurinn sendir póst frá `hallo@jodcraft.world` í gegnum [Resend](https://resend.com) (`src/lib/email.ts`). Lénið er staðfest þar með DNS-færslum á `send.jodcraft.world` og `resend._domainkey`, sem eru í DNS-stillingum lénsins á Vercel. Án `RESEND_API_KEY` er ekkert sent; lykillinn er aðeins stilltur fyrir Production, svo forskoðanir senda ekkert.

| Bréf | Hverjum | Hvenær |
|---|---|---|
| Borgarabréf | félaga, nýjum eða gamalgrónum | þegar stjórnandinn ýtir á „Senda borgarabréf“ í Hópnum: hvað JOÐ er, heimilisfang þjónsins og útgáfa leiksins, hvernig á að komast inn og hvað bíður á vefnum, með nýjum innskráningartengli |
| Innskráningartengill | félaganum sjálfum | þegar stjórnandinn ýtir á „Senda í pósti“, eða félaginn biður um hann undir „Þetta er ég“ (mest þrír á klukkutíma) |
| Bál kveikt | öllum nema þeim sem kveikti | strax, meðan bálið er nýtt |
| Kvöldið ákveðið | öllum nema þeim sem valdi | þegar kvöld með fleiri en einum tíma er ákveðið, af þeim sem kveikti eða sjálfkrafa; með tengli í dagatalið |
| Hálftími í bál | þeim sem sögðust mæta | frá hálftíma áður, þegar hægt er að kveikja á þjóninum |
| Bálið slokknaði | þeim sem sögðust geta mætt | þegar kvöldinu er aflýst |
| Kallað á þig | þeim sem er nefndur (@nafn) | þegar nýr miði eða svar nefnir félagann, nema hann hafi afþakkað það undir „Nafn og netfang“; mest eitt á klukkutíma frá sama félaga (`src/lib/mention-mail.ts`) |

**Orðin og útlitið.** Allt sem bréfin segja (efnislína, forsýnarlínan sem pósthólfið sýnir, myndin efst, fyrirsögn, textinn, hnappurinn, vísan og smáa letrið) er á einum stað, í `src/lib/email-copy.ts`, á rödd vefsins. Bréfin eru frá **JOÐcraft**, og hverju þeirra fylgir ferskeytla (`VERSES`), með stuðlum og höfuðstöfum, á skilti sem hangir í keðjum neðst (`src/lib/mail-sign.tsx`): fjórar línur, eins og skilti í leiknum taka, í eik eða greni. Borgarabréfið á sína eigin vísu, Borgaravísuna. Hvert bréf kemur af staðnum sem það er um. Efst er mynd þaðan (`src/lib/mail-scene.tsx`), og undir henni er bergið sem herbergi vefsins eru grafin í, þar sem orðin hanga (`src/lib/email-design.ts`): **Á blaði**, á pappír með nagla eins og miðarnir á Töflunni, eða **Á fjöl**, hvít á greniborðum. Það sem félagi skrifaði sjálfur stendur á eikarborði þar fyrir ofan. Sjálfgefið er pappír fyrir bréf sem á að geyma eða svara og fjalir fyrir bréf kvöldsins; í stjórnborðinu undir **Póstur** sést hvert bréf eins og það berst, með tilbúnum orðum, þar er valið á hvað hvert bréf er skrifað (geymt í Redis) og prufa send á hvaða netfang sem er.

Myndin efst í hverju bréfi er teiknuð á `/api/mail-art` og ber fyrirsögn bréfsins sjálfs („Gríptu hakann, Jóna“), svo það sem mest ber á er eins í öllum póstforritum, Gmail líka. Borgarabréfið kemur úr bænum að degi, lykillinn við sólsetur og hálftíminn í bál að nóttu, undir tungli kvöldsins sem bréfið var skrifað. Bálið og kvöldið sem var ákveðið koma úr hellinum, þar sem þau sem mæta sitja við eldinn, og sé bálið slökkt er sami hellir auður og aðeins glæður eftir. Kall af Töflunni kemur úr herbergi hennar. Félagarnir eru í myndinni í eigin skinni og með nafn yfir sér: hver þeirra er byggður í þrívídd úr skinninu sínu, í þeirri stöðu og því ljósi sem er á staðnum (`src/lib/figura.ts`). Náist ekki í skinn er ókunnugur í staðinn og myndin er teiknuð aftur eftir tíu mínútur. Það sem myndirnar eru gerðar úr er í `public/sneid/bref` og `public/email` (`scripts/sneid/bref.py`, `utsyni.py bref`, `opin.py slokkt`). Slóð myndarinnar er undirrituð (með `MAIL_ART_SECRET`, eða `CRON_SECRET` sé hann ekki til), svo vefurinn teiknar aðeins orð sem hann skrifaði sjálfur; án lykils, eða með úreltri undirskrift, segir myndin titil bréfsins og fyrirsögnin stendur með orðunum.

**Eins í öllum póstforritum.** Gmail og Outlook sækja ekkert letur og henda áferð pappírsins, svo bréf sem er skrifað sem texti verður þar annað bréf. Þess vegna er bréfið allt teiknað: bergið, blaðið með naglanum, hver lína, reitirnir, hnapparnir og tenglarnir. `src/lib/mail-sheet.ts` setur það upp á díl, einu sinni fyrir tölvu (680 dílar) og einu sinni fyrir síma (390), og sker það í ræmur þar sem hægt er að ýta á eitthvað; `src/lib/mail-strip.tsx` teiknar hverja ræmu á `/api/mail-art?d=sheet`. Slóð ræmunnar ber allt sem á henni er og er undirrituð eins og fyrirsögnin. Orðin á ræmunni eru í alt-texta hennar, fyrir skjálesara og þau sem loka á myndir, og bréfið fylgir líka allt sem hreinn texti; án lykils er það skrifað sem orð. Aðeins það sem þarf að vera hægt að afrita er texti, neðst: slóð hnappsins, heimilisfang þjónsins og póststimpill með mínútu bréfsins, svo Gmail felli ekki fótinn saman þegar bréf raðast í þráð. Stílarnir eru í tveimur blokkum, því Gmail hendir blokk sem það skilur ekki í heild: letrið og það sem aðeins Apple les í annarri, hvort bréfið sést og grunnarnir undir samskeytunum í hinni. Bréf sem voru send áður sækja enn sínar myndir (`?d=text`, `?d=verse`, `?d=icon`). Ræma sem breytist í útliti þarf nýja `DRAW_VERSION` í `src/lib/email-design.ts`.

Bréfin um spilakvöld fá aðeins þau sem hafa skráð netfang og ekki afþakkað þau (`src/lib/night-mail.ts`). Þau eru send strax eftir að bál er kveikt, valið eða slökkt, og verkið `/api/cron/nights` (á fimm mínútna fresti, sjá `vercel.json`) sendir það sem eftir stendur: kvöld sem var ákveðið sjálfkrafa og hálftímann fyrir kvöldið. Sama verk les stöðu þjónsins í hverri umferð, svo hverjir mættu á bál, „síðast inni“ og hvenær þjónninn logaði síðast er skráð þótt enginn sé með vefinn opinn. Hvert bréf er merkt í Redis áður en það fer, svo það fer aðeins einu sinni; bréf sem komst ekki til skila er reynt aftur í næstu umferð. Tíðara verk en einu sinni á dag þarf Vercel Pro.

**Svarað úr bréfinu.** Bréfin „Bál kveikt“ og „Kvöldið ákveðið“ bera svarhnappa lesandans sjálfs: einn fyrir hvern tíma sem er í boði, eða „Ég mæti“, og „Kemst ekki“. Hnappurinn opnar kvöldið með svarinu útfylltu á miða við eldinn, og svarið fer þegar ýtt er á „Staðfesta svarið“, án innskráningar (`src/lib/night-answer.ts`). Að opna tengilinn skrifar ekkert, því póstskannar og forskoðanir opna tengla líka. Lykillinn í tenglinum gildir aðeins fyrir þann lesanda og það kvöld, þar til kvöldið hefst, og leyfir ekkert annað en að svara. Hann er undirritaður með sama leyndarmáli og myndir bréfanna (`MAIL_ART_SECRET`, eða `CRON_SECRET`); án þess bera bréfin aðeins venjulega hnappinn.

Svör við bréfunum fara á `hallo@jodcraft.world`. Til að lesa þau og svara úr Gmail er pósturinn áframsendur þangað (til dæmis með ImprovMX: MX-færslur á rót lénsins), og í Gmail er `hallo@jodcraft.world` bætt við undir „Send mail as“ með `smtp.resend.com`, gátt 587, notandanafni `resend` og Resend-lykli sem lykilorði.

## Heimskortið

Heimasvæðið í þrívídd, teiknað af BlueMap á þjóninum, er á forsíðunni undir *Heimurinn*; `/heimskort` vísar á skoðarann sjálfan á heilum skjá. Exaroton leyfir ekki fleiri gáttir, svo vefþjónn BlueMap er óvirkur og vefurinn sækir kortið sjálfur í gegnum Exaroton-forritaskilin (`src/app/bluemap/[[...path]]/route.ts`).

Kortið sjálft er teiknað upp úr afriti, svo það hleðst hratt hvort sem þjónninn er í gangi eða ekki. Aðeins staða leikmanna kemur beint frá þjóninum, meðan hann er í gangi. Merki BlueMap einhvern í öðrum heimi þótt hnitin séu innan kortsins er hann samt talinn á því (`src/lib/bluemap-players.ts`). Afritið er sótt svona:

```bash
npm run map:sync            # sækir það sem hefur breyst og sendir það í geymsluna
npm run map:sync -- --full  # sækir allt upp á nýtt
npm run map:sync -- --push  # sendir afritið á tölvunni í geymsluna án þess að tala við Exaroton
npm run map:brand           # merkir skoðarann JOÐ aftur, án þess að sækja neitt
npm run map:warm            # hleður öllu kortinu í gegnum vefinn svo Vercel eigi það tilbúið (breytir engu)
npm run server:size         # hve mikið pláss þjónninn tekur, mappa fyrir möppu (breytir engu)
```

Skoðarinn (um 1,5 MB) fer í `public/bluemap` og fylgir vefnum. Kortagögnin (hundruð MB) fara í `public/bluemap-data`, sem er afrit fyrir þróun og ekki í git, og þaðan í Vercel Blob undir `bluemap-data/packs/`, lagt saman í fáa stóra pakka (allt að 64 MB), því hver sending telst í mánaðarkvóta geymslunnar ("Advanced Operations" á Hobby): afrit kostar þannig um fimm aðgerðir í stað einnar á hverja skrá, og ekkert er sent ef kortið hefur ekki breyst. Skrárnar eru lagðar í pakkana bæti fyrir bæti og vefurinn les hverja þeirra aftur úr sínum pakka um `/bluemap-data`, svo kortið er nákvæmlega eins og BlueMap teiknaði það. Skráalisti, staður hverrar skrár í pökkunum og slóð geymslunnar eru skrifuð í `src/lib/bluemap-snapshot.json`, sem er í git. Pakkarnir sem vefurinn á GitHub les eru aldrei fjarlægðir; eldri pakkar fara við næsta afrit. Svari geymslan ekki (til dæmis ef Vercel hefur sett hana í bið) les vefurinn kortið beint af þjóninum á meðan, og Vercel geymir hverja skrá sem þannig er sótt í mánuð. `npm run map:warm` sækir allt kortið þannig í einu, svo það opnist fljótt líka meðan þjónninn er stopp: keyrðu það eftir að nýjasta útgáfa vefsins er komin í loftið, og aftur eftir hverja nýja útgáfu. Skipunin þarf `BLOB_READ_WRITE_TOKEN` í `.env.local` (sami lykill og fyrir myndirnar, úr Storage á Vercel). Síðan sýnir dagsetningu afritsins. Nýtt afrit birtist á vefnum þegar breytingunum á `public/bluemap`, `src/lib/bluemap-snapshot.json` og `src/lib/bluemap-viewer.json` hefur verið ýtt á GitHub.

**Þjónninn má vera slökktur.** Exaroton afhendir skrár slökkts þjóns jafn hratt og þjóns í gangi. Fyrsta afritun grunnkortanna (4. október 2026, af slökktum þjóni) sótti 1.269 skrár (1,5 GB) Joðville á 5 mínútum, 4 til 6 skrár á sekúndu milli hléa, og afritun aðalkortsins meðan þjónninn var í gangi (28. september) um 6. Það sem ræður hraðanum er hve oft Exaroton leyfir að spurt sé: það biður um mínútuhlé á nokkurra mínútna fresti, og þriðjungur til helmingur tímans fer í þau, hvort sem þjónninn er í gangi eða ekki. Öll afritun, bæði `map:sync`, `map:bases` og verkin á GitHub, keyrir því óháð stöðu þjónsins.

**Afritun úr stjórnborðinu.** GitHub Action (`.github/workflows/map-sync.yml`) keyrir `map:sync` þegar hún er ræst: með hnappnum „Afrita kortið núna“ í stjórnborðinu (Þjónninn → Þrívíddarkortið), sem sýnir líka síðustu keyrslur, eða á GitHub undir Actions → Map sync → Run workflow. Hnappurinn þarf `MAP_SYNC_GITHUB_TOKEN` í Vercel. Hún keyrir hvort sem þjónninn er í gangi eða ekki; keyrsla sem er ræst meðan hann er slökktur heitir „Map sync, server off“ og stjórnborðið merkir hana. Hafi BlueMap engu breytt síðan síðast gerir hún ekkert og snertir hvorki geymsluna né git. Annars sendir hún nýju pakkana í geymsluna og ýtir afritinu á `main`, og Vercel birtir það. Hún geymir afritið sitt á milli keyrslna í skyndiminni GitHub, svo hún sækir aðeins það sem BlueMap hefur teiknað upp á nýtt. Dagsetningin á vefnum er þá sú síðasta sem kortið breyttist. Hún þarf tvö leyndarmál undir Settings → Secrets and variables → Actions → Repository secrets: `EXAROTON_API_KEY` og `BLOB_READ_WRITE_TOKEN`, þau sömu og í `.env.local`. Hafi afritunin breytt kortinu tekur hún líka nýja kyrrmynd af því (`npm run map:poster`, `public/map-poster.webp`) og myndirnar úr lofti (`npm run map:air`, `public/map-air/`); mistakist það er afritið samt birt, með gömlu myndunum.

Kyrrmyndin af kortinu er `public/map-poster.webp` (stjórnborðið sýnir hana, og tengilmyndir staða sem sjást ekki úr lofti), tekin að nóttu og teiknuð í fullri upplausn út að jaðri heimsins. Hún er tekin af afritinu með `npm run dev` í gangi:

```bash
npm run map:poster
```

Skipunin notar Chrome eða Edge sem er þegar á tölvunni (eða vafrann í `CHROME=<slóð>`); `playwright-core` kemur ekki með eigin vafra.

Upphafssjónarhornið er `MAP_START_VIEW` í `src/components/badlands/data.ts`; það er allt sem stendur á eftir `#` í vistfangi skoðarans þegar búið er að stilla myndina. Afritunin á GitHub tekur nýja kyrrmynd sjálf þegar kortið breytist; eftir afritun úr eigin tölvu (`npm run map:sync`) þarf að keyra `map:poster` í höndunum.

**Gegnum gáttina.** Kortið er hinum megin við gáttina í vesturhlið kubbsins. Þegar ýtt er á hana gengur síðan að henni þar til opið er allt sem sést, hvirfillinn fyllir skjáinn, og þegar hann opnast stendur maður fyrir framan stóru gáttina í holu fjallinu (-7049 69 -8962) og horfir yfir höfnina til þorpsins, í sama ljósi og var á forsíðunni. Það tekur rúmar tvær sekúndur; leiðin til baka er sama leið. Ferðin er reiknuð fyrirfram sem ein runa af myndum og afhent vafranum í heilu lagi (`src/effects/gegnum.ts`, `leika` í `svif.ts`), og hvirfillinn er teiknaður í eigin vinnuþræði (`ida.ts`, `ida.worker.ts`, `gluggi.ts`), svo hvorugt hikstar þótt kortið sé að ræsast á sama tíma. Kortið byrjar að hlaðast þegar bendill staldrar við á gáttinni eða fingur snertir hana. Hvirfillinn hylur það þar til nákvæmu reitirnir næst manni (sex til átta, um 4 MB) eru komnir og kortið teiknar jafnt, og bíður í mesta lagi rúma sekúndu í viðbót eftir þorpinu handan vatnsins (`jod.near` og `jod.settled` í `jod.js`), svo á hægu neti er hann lengur en aldrei kyrr; eftir rúma sekúndu sést stika. Hellirinn í kringum gáttina er til í tvöfaldri stærð (`public/sneid/gatt-*.avif`, `scripts/sneid/gatt.py`) svo hann sé skarpur þegar komið er að honum. Hvar maður kemur út er `GATT_URL` í `src/components/badlands/data.ts`. Undir `prefers-reduced-motion` er ein stutt blöndun í staðinn.

**Ljósið á kortinu.** `public/bluemap-jod/ljos.js` lýsir kortið eins og kubburinn er lýstur: sama sól, sami himinn, sömu ljósker og sami litatónn og í `scripts/sneid/ljos.c`, eftir klukkunni eða stundinni sem er stillt á forsíðunni, með himni og skýjaferningum leiksins. Próf (`bluemap-ljos.test.ts`) heldur tölunum saman og passar að ljósið gangi á lituna í þeirri útgáfu af BlueMap sem er í safninu; sé hún smíðuð öðruvísi heldur kortið sínu eigin ljósi.

**Bærinn úr lofti.** Veggirnir og tengilmyndir staðanna sýna staði á kyrrmyndum af kortinu, teknum með `npm run map:air` (með `npm run dev` í gangi, eins og kyrrmyndin): 14 myndir í `public/map-air/`, frá því hátt yfir heiminum og niður að upphafssjónarhorni kortsins. Hver geymir myndavélina sem hún var tekin með (`src/lib/map-air.json`), svo vita megi hvar staður er á henni, og er klippt úr himninum sínum (`scripts/sky-key.mjs`).

Í `plugins/BlueMap/webapp.conf` á þjóninum þarf að vera `client-decompression: true`, `map-data-root: "/bluemap-data/maps"` og `live-data-root: "maps"`. Fyrsta stillingin lætur skoðarann afpakka þjöppuðu skrárnar sjálfur, hinar tvær láta hann sækja kortið í afritið en stöðu leikmanna til þjónsins. Breytingar á `webapp.conf` birtast á vefnum eftir næstu afritun.

### Skoðarinn í fötum JOÐ

Afritunin skrifar skrár BlueMap yfir `public/bluemap` í hvert sinn, svo síðasta skref hennar merkir skoðarann JOÐ aftur (`scripts/bluemap-brand.mjs`). Það má líka keyra eitt og sér, til dæmis eftir breytingu á `MAP_START_VIEW`:

```bash
npm run map:brand
```

Það skrifar íslenska forsíðu skoðarans (heiti, tákn, tenglaspjald og app-lýsing JOÐ), stillir `settings.json` (útgáfa kortsins, upphafssjónarhornið og sjónlengd sem hæfir teiknaða svæðinu) og gerir íslensku að sjálfgefnu máli. Það sem er okkar liggur þar sem afritunin snertir það ekki:

| Skrá | Hvað |
|---|---|
| `public/bluemap-jod/jod.css` | Útlitið, sama og vefsins: steinhnappar, Joðletur, svartir reitir, og nöfn staðanna skrifuð við luktirnar |
| `public/bluemap-jod/jod.js` | Leiðin til baka, myndavélin haldin yfir teiknaða heiminum, skerpa miðuð við tvo skjápunkta, reitir sem eru eins og í fyrra afriti sóttir á gömlu slóðina sína, Venjulegt létt skref fyrir skref á tæki sem nær ekki að teikna það mjúklega meðan myndavélin hreyfist (færri dílar, svo hring færri nákvæmir reitir; tækið man skrefið í þrjá daga, og gæði sem valin eru í valmyndinni eru aldrei létt), mælir í horninu með `?maelir` í vistfanginu (rammar á sekúndu, teikniköll, þríhyrningar, reitir og dílar), ein mynd teiknuð fyrir hvern reit sem berst (BlueMap teiknar annars á fullum hraða í heila sekúndu eftir hvern reit, og meðan reitirnir koma hægt heldur það skjákortinu á fullu allan tímann), og samtalið við forsíðuna (framvinda, hlé, hvenær kortið gengur jafnt, stundin, nótt, ferð á stað); og himinninn yfir heiminum eftir stundinni, með skýjum leiksins, og að nóttu stjörnum og tungli kvöldsins í réttum kvartili (kyrrmyndirnar eru teknar með `?upptaka`, í ljósi BlueMap sjálfs og án himinsins) |
| `public/bluemap-jod/ljos.js` | Ljósið á kortinu, það sama og á kubbnum (sjá **Ljósið á kortinu**) |
| `public/bluemap/lang/is.conf` | Allur texti skoðarans á íslensku |

Afritunin tekur aðeins það sem skoðarinn les. Skrár BlueMap um hvað hefur verið teiknað (`maps/*/rstate`), kort sem skoðarinn sýnir ekki, hausar leikmanna og kóðakort verða eftir á þjóninum. Hausar leikmanna í kortinu koma um `/api/map-head`.

Hvert afrit fær útgáfu (`version` í `src/lib/bluemap-snapshot.json`) og skoðarinn les kortið af `/bluemap-data/<útgáfa>/maps`. Slóð sem nefnir útgáfu breytist aldrei, svo vafrinn og CDN geyma hvern reit í ár: gestur sem kemur aftur les kortið af eigin diski. Nýtt afrit fær nýjar slóðir aðeins fyrir það sem breyttist. Skráalistinn geymir fingrafar hverrar skráar (`sums`) og útgáfuna sem hún hefur verið óbreytt síðan (`since`), og nákvæmu reitirnir sem eru eins og í fyrra afriti eru sóttir á slóð þeirrar útgáfu (`kept` í `window.JOD_MAP`, sem `jod.js` les), sem vafrinn og CDN eiga þegar. Áður sendi hvert afrit alla gesti eftir öllu kortinu aftur, reit fyrir reit í gegnum geymsluna, þótt aðeins horn af því hefði breyst; afritið 4. október 2026 breytti 346 af 1.139 skrám en gaf þeim öllum nýjar slóðir, og kortið kom þá hægt inn á öllum skjám. Afrit sem var tekið áður en fingraförin voru geymd segir hvort reitur sé eins af stærð hans, eins og `map:sync` sjálft gerir. `npm run map:warm` hitar slóðirnar sem skoðarinn biður um. Staða leikmanna er deild milli gesta í tvær sekúndur og merkin í tíu, svo mörg opin kort kosta eitt kall til Exaroton.

Staður sem fær hnit í kortaritlinum (*Í heiminum (X Y Z)*, eins og F3 sýnir þau) stendur sem lukt í þrívíddarkortinu. Luktunum er bætt við merki BlueMap í `src/app/bluemap/[[...path]]/route.ts`, svo þær birtast líka í merkjalista skoðarans og standa hvort sem þjónninn er í gangi eða ekki.

**Valfrjálst á þjóninum**, í `plugins/BlueMap/maps/world.conf` (síðan `/bluemap reload` og nýtt afrit):

- `render-mask` með hring (`type: "circle"`) í stað kassa: um fimmtungi færri reitir, og heimurinn verður eyja í stað skorins fernings.
- `void-color` og `sky-color`: liturinn undir sjóndeildarhringnum og himinninn. Sé `void-color` látinn vera svartur mýkir `jod.js` hann í himininn.
- `ambient-light` um 0,1 til 0,2: nóttin verður ekki kolsvört.
- `remove-caves-below-y`: hærra gildi sleppir fleiri lokuðum hellum og minnkar reitina.
- Kort sem vefurinn sýnir ekki (nether, end) má taka úr sambandi svo þjónninn teikni þau ekki.

### Grunnkortin

Hinar stöðvarnar (Joðville, Faraway lands, Bústaður og Shroomy island, í `src/lib/map-bases.json`) eiga hver sitt litla BlueMap-kort, aðskilið frá aðalkortinu, og sinn skoðara á vefnum á `/kort/<id>`, til dæmis `/kort/jodville`. Undir heiminum á forsíðunni er röðin *Aðrar stöðvar* með tengli á hverja stöð sem komin er á vefinn, og póstkort staðar sem stendur innan stöðvar býður kort hennar (*Joðville í þrívídd*).

```bash
npm run map:bases                       # sýnir stillingarnar sem yrðu skrifaðar á þjóninn
npm run map:bases -- --write [id...]    # skrifar þær sem vantar á þjóninn (--force skrifar líka yfir)
npm run map:bases -- --redraw <id...>   # skrifar stillingu korts upp á nýtt, hreinsar það og teiknar frá grunni
npm run map:bases -- --freeze           # frystir öll grunnkortin
npm run map:bases -- --refresh <id>     # affrystir eitt kort og teiknar það sem hefur breyst
npm run map:bases -- --inspect [id...]  # sýnir hvernig hvert kort er teiknað hjá aðalkortinu, breytir engu
npm run map:bases -- --upload [id...]   # afritar kortin á vefinn (öll ef ekkert er nefnt)
npm run map:bases -- --prune [id...]    # fjarlægir afrit sem vefurinn les ekki lengur
```

Kortin uppfærast aldrei sjálf: þau eru fryst og aðeins teiknuð upp á nýtt þegar beðið er um það. Til að uppfæra eitt:

1. **Teikna upp á nýtt** við kortið í stjórnborðinu (Þjónninn → Grunnkortin), eða `npm run map:bases -- --redraw <id>`, og bíða þar til teikningunni er lokið (`/bluemap` í leiknum sýnir framvinduna). Þjónninn þarf að vera í gangi.
2. **Frysta grunnkortin**, eða `npm run map:bases -- --freeze`
3. senda það á vefinn: hnappurinn **Senda** við kortið í stjórnborðinu (Þjónninn → Grunnkortin), sem gerir allt hitt sjálfur; eða úr eigin tölvu:
   1. `npm run map:bases -- --upload <id>`
   2. `git add src/lib/map-bases/<id>.json`, commit og push
   3. þegar vefurinn er kominn upp með því: `npm run map:bases -- --prune <id>`

**Eigin teiknistillingar.** Grunnkort er teiknað eins og aðalkortið, nema stöð hafi sínar eigin BlueMap-stillingar undir `bluemap` í `src/lib/map-bases.json`; þær eru settar ofan á stillingar aðalkortsins (`scripts/bluemap-conf.mjs`) og taka gildi þegar kortið er teiknað upp á nýtt. Joðville er þannig: öll kortin fela hella undir Y 62 (`remove-caves-below-y`), sem hentar jörð rétt ofan við það, en Joðville stendur í fjöllum í Y 128 og allir hellar inni í þeim voru teiknaðir, svo reitirnir urðu um níu sinnum þyngri en aðalkortsins. Joðville felur því hella alls staðar (`remove-caves-below-y: 10000`, eins og [wiki BlueMap](https://github.com/BlueMap-Minecraft/BlueMapWiki/blob/master/wiki/configs/Maps.md) bendir á); yfirborðið heldur sér (`cave-detection-ocean-floor: -5`), og upplýstar byggingar neðanjarðar líka (`cave-detection-uses-block-light: true`). *Teikna upp á nýtt* skrifar stillingu kortsins á þjóninn (stærð þess líka, `radius`), endurhleður BlueMap (`/bluemap reload light`) og hreinsar kortið (`/bluemap purge`): teiknaðir reitir þess eru fjarlægðir og það teiknað aftur frá grunni, svo ekkert verði eftir utan minna svæðis. Þar til teikningunni er lokið er afritið á þjóninum ófullgert, en afritið á vefnum óbreytt; sendu það því ekki fyrr en henni er lokið. `--inspect` sýnir teiknistillingar hvers korts hjá aðalkortinu og hve þungir fyrstu reitirnir eru (líka sem `inspect` á GitHub: Actions → Map bases).

**Úr stjórnborðinu.** Hnapparnir ræsa GitHub Action (`.github/workflows/map-bases.yml`), eins og afritun aðalkortsins gerir: með einu korti, eða *Senda öll grunnkortin*. Verkið sendir kortin (`--upload`), ýtir nýju skráalistunum á `main` svo Vercel birti þau, bíður þar til Vercel segir nýju útgáfuna komna í loftið og fjarlægir þá afritin sem hún leysti af hólmi (`--prune`). Það þarf sömu tvö leyndarmál og Map sync (`EXAROTON_API_KEY` og `BLOB_READ_WRITE_TOKEN` undir Settings → Secrets and variables → Actions) og hnappurinn sama `MAP_SYNC_GITHUB_TOKEN` í Vercel. Þjónninn má vera slökktur (sjá *Þjónninn má vera slökktur* að ofan): keyrsla sem er ræst á meðan heitir þá „server off“ og stjórnborðið merkir hana. Skráin á GitHub segir hve lengi hvert skref tók: möppurnar lesnar, skrárnar sóttar, hvert kort alls, og hve mikið af öllu var bið eftir exaroton. Fyrsta afritun allra fjögurra (2,1 GB) tók 15 mínútur. Það má líka ræsa á GitHub undir Actions → Map bases → Run workflow. Mistakist eitt kort fara hin samt upp.

`--upload` ber fyrst kortið á þjóninum saman við afritið á vefnum: skráalistann og stærð reitanna við skráalistann í `src/lib/map-bases/<id>.json`, og litlu skrárnar bæti fyrir bæti við það sem er í geymslunni. Sé það eins er ekkert sótt og ekkert sent (`--force` sendir samt), hvort sem afritunin er keyrð úr eigin tölvu eða á GitHub. Annars sækir hún möppu kortsins (`bluemap/web/maps/<id>`) af þjóninum í `scripts/out/map-bases/` (ekki í git), aðeins það sem hefur breyst síðan það var síðast sótt þangað, og sendir það í Vercel Blob í fáum pökkum undir `bluemap-bases/<id>/`, eins og aðalkortið er sent. Skráalistinn, staður hverrar skrár í pökkunum og útgáfan fara í `src/lib/map-bases/<id>.json`. Skipunin les og eyðir aðeins undir `bluemap-bases/<id>/`; `map:sync` og Map sync-verkið lesa aðeins `bluemap-data/`, svo hvorugt getur snert gögn hins. Pakkar sem vefurinn gæti enn verið að lesa eru aldrei fjarlægðir: nýja afritið, það sem það leysir af hólmi og það sem síðasta commit og `origin/main` nefna. `--prune` fjarlægir svo eldra afritið þegar nýja er komið í loftið. Skipanirnar þurfa `EXAROTON_API_KEY` og `BLOB_READ_WRITE_TOKEN` í `.env.local`. `--upload` virkar hvort sem þjónninn er í gangi eða ekki og segir hvort var, og hve lengi hvert skref tók.

Skoðarinn á `/kort/<id>` er sami skoðari og á `/bluemap`, í sömu fötum, smíðaður með vefnum sem fastar skrár: hann sýnir aðeins kort stöðvarinnar, les það úr afriti hennar um `/bluemap-data`, opnast yfir miðju stöðvarinnar úr sömu fjarlægð og sama horni og aðalkortið (eða á eigin sjónarhorni stöðvarinnar, `view` í `src/lib/map-bases.json`: allt á eftir `jodville:` í vistfangi skoðarans þegar búið er að stilla myndina), og myndavélinni er haldið yfir teiknaða svæðinu. Leikmenn og luktir staðanna koma um `/bluemap` eins og á aðalkortinu. Stöð sem hefur ekki verið afrituð á vefinn hefur engan skoðara og engan tengil. Séu fyrstu nákvæmu reitir korts miklu þyngri en aðalkortsins (reitirnir sem sími hleður fyrst, umhverfis upphafsstaðinn) sækir skoðarinn minna svæði af þeim, svo síminn haldi álíka þunga í minninu: Joðville í fjöllunum var um níu sinnum þyngra, og byrjaði því á 3×3 reitum í stað 11×11, þar til það er teiknað upp á nýtt með eigin stillingum sínum (sjá *Eigin teiknistillingar*). Þetta er reiknað úr skráalistunum þegar vefurinn er smíðaður (`heaviness` í `scripts/bluemap-brand.mjs`) og gæðavalið í skoðaranum fylgir því.

## Tungumál

Viðmótið, villuskilaboð og sjálfgefnir myndatextar eru á íslensku. Dagsetningar og tölur nota `is-IS`. Það sem félagi skrifar á vegginn sinn er geymt eins og það var slegið inn; React sér um að birta það örugglega.

Auðkenni, slóðir, Minecraft-lyklar, notendanöfn og eiginheiti utanaðkomandi pakka og laga haldast óbreytt.  Í `src/lib/icelandic.ts` eru birtingarheiti fyrir innri auðkenni og samsvaranir fyrir eldri enska myndatexta og kortaheiti. Þekktur eldri texti er þýddur við lestur, án þess að skrifa yfir nýtt efni notenda í gagnagrunni.

## Umhverfisbreytur

Afritaðu `.env.local.example` sem `.env.local` og fylltu inn gildin.

| Breyta | Lýsing |
|---|---|
| `EXAROTON_API_KEY` | Exaroton-aðgangslykill fyrir stöðu þjónsins, stjórnun og tölfræði leikmanna |
| `EXAROTON_SERVER_ID` | Auðkenni þjónsins á exaroton.com; valfrjálst, sparar auka uppflettingu |
| `BLUEMAP_WEBROOT` | Mappa vefs BlueMap á þjóninum ef hún er ekki `bluemap/web` (`webroot` í `webapp.conf`); valfrjálst, `map:sync` finnur hana sjálft og segir til ef þarf að setja hana í Vercel |
| `ADMIN_TOKEN` | Lykilorð að stjórnborðinu á `/admin`, að minnsta kosti 8 stafir |
| `CRON_SECRET` | Langur handahófskenndur lykilstrengur; Vercel sendir hann með tímasettu verkunum (sjá `vercel.json`): daglega verkinu (`/api/cron/daily`), sem geymir tölfræði hópsins einu sinni á dag og hreinsar myndir sem voru aldrei festar upp, og fimm mínútna verkinu (`/api/cron/nights`), sem les stöðu þjónsins og sendir bréfin um spilakvöld. Verkin hafna öllum beiðnum án hans |
| `MAP_SYNC_GITHUB_TOKEN` | Fínstilltur GitHub-aðgangslykill að þessu repói með „Actions: Read and write“; hnappurinn sem afritar þrívíddarkortið úr stjórnborðinu ræsir Map sync-verkið með honum |
| `GITHUB_TOKEN` | Hefðbundinn GitHub-aðgangslykill án aðgangssviða; hækkar fyrirspurnamörk við athugun gagnapakka, valfrjálst |
| `CREW_TOKEN_<USERNAME>` | Aðgangslykill hvers félaga, t.d. `CREW_TOKEN_STEBBIAS=...`; varaleið, innskráningartenglar úr stjórnborðinu þurfa engan |
| `MYNDAVEL_INGEST_SECRET` | Lykill sem Framköllun á NAS-inu undirritar myndir Myndavélarinnar með þegar hún sendir þær á `/api/myndavel`; sami strengur og í `.env` Framköllunar. Án hans tekur vefurinn ekki við myndum úr leiknum |
| `MYNDAVEL_OFFLINE_UUIDS` | Aðeins í þróun: `1` tekur líka við myndum frá leikmönnum prufuþjónsins, sem er í offline-ham. Hunsað í Production |
| `NEXT_PUBLIC_SITE_URL` | Valfrjálst; slóð vefsins í innskráningartenglum og pósti, annars slóðin sem stjórnborðið var opnað á (og `https://jodcraft.world` í pósti) |
| `RESEND_API_KEY` | Resend-lykill („Sending access“, aðeins `jodcraft.world`) fyrir innskráningartengla og bréf um spilakvöld; merktur „Sensitive“ og aðeins fyrir Production. Án hans er enginn póstur sendur |
| `EMAIL_FROM` | Valfrjálst; sendandi bréfanna, sjálfgefið `JOÐcraft <hallo@jodcraft.world>` |
| `EMAIL_REPLY_TO` | Valfrjálst; hvert svör við bréfunum fara, ef ekki á sendandann |
| `MAIL_ART_SECRET` | Valfrjálst; lykill sem undirritar fyrirsagnirnar í myndum bréfanna. Án hans er `CRON_SECRET` notaður. Sé honum breytt missa eldri bréf fyrirsögnina úr myndinni (titillinn kemur í staðinn) |
| `REDIS_URL` | Redis-tenging fyrir prófíla, færslur, myndalýsigögn, vistuð tölfræðigögn, spilakvöld og hvenær þjónninn logaði síðast |
| `BLOB_READ_WRITE_TOKEN` | Vercel Blob-aðgangur fyrir myndir sem er hlaðið upp og fyrir kortagögnin. Geymslan má vera opin eða lokuð; myndir úr lokaðri geymslu eru birtar um `/api/blob/…` og kortagögn um `/bluemap-data/…` |
| `BLOB_ACCESS` | `public` eða `private`; valfrjálst, sleppir sjálfvirkri athugun á aðgangsstigi Blob-geymslunnar |

## Þróun

```bash
npm install
npm run dev
```

Opnaðu [vefinn á localhost:3000](http://localhost:3000).

Áður en breytingar eru sendar:

```bash
npm run lint
npm test                                    # einingaprófin (vitest) í __tests__-möppunum undir src
npx tsc --noEmit
npm run build
node scripts/perf.mjs fyrir /               # skrunhraði, stíll og myndir, á tölvu og hægum síma
node scripts/shots.mjs shots / /crew        # skjámyndir og yfirflæðisathugun á 1440 og 390 px
node scripts/passar.mjs                     # rúmast allur texti? öll herbergi og síður í níu gluggastærðum
SECTIONS=1 WIDTHS=390,1440 node scripts/shots.mjs shots /   # ein mynd á hvern hluta
REDUCE=1 node scripts/shots.mjs shots-reduce /             # með prefers-reduced-motion
```

Til að ganga um vefinn innskráður með alvöru skilti á töflunni: ræstu Redis á vélinni og þjóninn með `REDIS_URL=redis://localhost:6379` og `CREW_TOKEN_STEBBIAS=local-stebbias`, `CREW_TOKEN_JOENANA=local-joenana`, `CREW_TOKEN_AMMAGAUR=local-ammagaur`, og keyrðu svo `npm run seed`. Skriftan skráir þrjá félaga inn og festir upp miða með svörum, luktum og hlut, ósk sem er tekin að sér og spurningu með atkvæðum, allt í gegnum API vefsins, og prentar köku hvers félaga; `COOKIE='jod_crew_session=…' node scripts/shots.mjs shots /taflan` tekur þá skjámyndirnar innskráður. Hún skrifar aðeins á `localhost` nema `SEED_ANYWHERE=1` sé sett.

Þegar þjónninn fer á nýja útgáfu af Minecraft fá ný afrek heiti sitt með `npm run advancements` (eða `npm run advancements -- 26.4`): skriftan sækir þjón útgáfunnar og íslenskuna til Mojang og skrifar `src/lib/advancements.json`. Afrek sem íslenska skráin í leiknum á enn á ensku fá heiti okkar úr skriftunni (`UNTRANSLATED`) þangað til þau eru þýdd.

## Bæta við félaga

1. Bættu notandanafninu við `CREW_USERNAMES` í `src/lib/crew-types.ts`.
2. Bættu því við `CREW` í `src/components/badlands/data.ts`.
3. Búðu til innskráningartengil í stjórnborðinu undir **Hópurinn**, eða stilltu `CREW_TOKEN_<UPPERCASE_USERNAME>` í umhverfisbreytunum.

## Gagnapakkar

Grunnlistinn er í `src/data/datapacks.ts`. Allt sem er breytt í stjórnborðinu (eigin pakkar, sýnileiki, röð, uppsett útgáfa, mynd) vistast í Redis og er lesið saman við grunnlistann í `src/lib/datapacks-store.ts`. Vefurinn sækir listann um `/api/datapacks`, svo faldir pakkar birtast ekki og eigin pakkar birtast strax.

Stilltu hvern pakka í grunnlistanum eða í stjórnborðinu:

- `source: 'modrinth'` og `modrinthSlug`: athugar Modrinth.
- `source: 'github'` og `githubRepo` (`owner/repo`): athugar útgáfur á GitHub.
- `source: 'manual'`: engin sjálfvirk athugun.

Settu `currentVersion` á þá útgáfu sem er uppsett á þjóninum.
