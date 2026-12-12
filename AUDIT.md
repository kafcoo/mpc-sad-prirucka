# Audit studijní příručky MPC-SAD

Stav před úpravami vychází z revize `5f21016`. Webová příručka je v [index.html](index.html). CSS a pět skriptů byly součástí HTML. Podklady pro kontrolu jsou místní přednášky MPC-SAD 01–11 z roku 2026 ve formátech PDF a PPTM.

## Kapitola 11 · Napájecí zdroje

| Požadovaná oblast | Rozsah v příručce |
| --- | --- |
| [Lineární regulátory](index.html#k11-linearni) | 78xx/79xx, LDO, dropout, LM317, posunutí reference 7812, ztráty a účinnost. |
| [Spínané DC/DC](index.html#k11-spinane) | Princip, zvlnění a rušení, buck s bilancí voltsekund, boost, neinvertující buck–boost, SEPIC, nábojová pumpa. |
| [Síťové AC/DC](index.html#k11-acdc) | Lineární zdroj se síťovým transformátorem a izolovaný spínaný zdroj, usměrnění a zvlnění. |
| [Konstantní proud](index.html#k11-proud) | Pasivní výchozí zapojení, aktivní zdroj s LM317, příklad 25 mA a napěťová rezerva. |
| [Řízení napájení](index.html#k11-rizeni) | PMIC, soft-start, sekvence větví, přepínání zdrojů, power gating, PoE a energy harvesting. |

Všech pět oblastí je přítomných a oddíly mají uzavřený výklad. Proti rozsahu snímků 3–50 chybí například soupis ochran regulátorů, podrobnější srovnávací tabulka AC/DC a samostatná schémata čtyř závěrečných návrhů napájení ze snímků 47–50. Závěr nemá příznaky technického useknutí. Rozsah výkladu ponechán.

## Kotvy

Parser HTML našel 124 jedinečných ID, žádnou duplicitu a žádný statický interní odkaz bez cíle. Původní skript při načtení přepisoval odkazy z úloh na výklad na virtuální fragmenty ve tvaru `#téma/otázka`. Ty zpracovával router a jako HTML ID neexistovaly. Navigační úprava ponechává odkazy na skutečných kotvách a podporuje dříve uložené virtuální fragmenty.

## Kontroly snímků a přepočty

| Místo | Výsledek nezávislé kontroly |
| --- | --- |
| [01 · sn. 22–24, Nesrovnalost ve slajdech](index.html#frekvence) | **Souhlasí.** Z bilance 2 C₁ Uₛₐₜ = (u₀/Rₐ)T vyjde u₀ = 2 C₁ Uₛₐₜ Rₐ f. Na sn. 24 je ve výsledku R₁. |
| [02 · sn. 11, emitorový sledovač](index.html#tranzistory) | **Souhlasí s výhradou.** Pro 7,5 V a U_BE ≈ 0,7 V je cílem 8,2 V na bázi. Dělič naprázdno dává 8,276 V a má odpor přibližně 71,7 kΩ. Bázový proud 2,5 µA by snížil napětí děliče o přibližně 0,18 V. Přesná hodnota pracovního bodu závisí na β a U_BE. |
| [02 · sn. 15, „gain“ u MOSFETu](index.html#tranzistory) | **Souhlasí terminologicky.** Název hradla je *gate*. Číselný přepočet zde není. |
| [02 · sn. 27, Pozor na snímek](index.html#decibely) | **Souhlasí.** 20 log₁₀(1/2) = −6,0206 dB. Poloviční výkon odpovídá −3,0103 dB a při stejné impedanci napětí 1/√2. Hranice plného rozkmitu sinu při dané amplitudě je SR/(2πUₚ). |
| [03 · sn. 6 a 8, stabilita a ADC](index.html#k03-referencni-napeti) | **Souhlasí.** Pro model k√t vychází 200√8,766 ≈ 592,15 ppm a 200√87,66 ≈ 1872,54 ppm. Snímek uvádí 1875 ppm. **Nejasnost ve zdroji:** označení ppm/kHr na snímku se pro odmocninový model rozměrově neshoduje. Kvantizační kroky 1,024/1024 V a 1/1024 V vycházejí na 1 mV a 0,9765625 mV. |
| [03 · sn. 13–23, stabilizace a omezení](index.html#k03-stabilizace) | **Souhlasí v použitém modelu.** Dělič dává U₀ = U_REF(1 + R₂/R₁) a v příkladu 10,0 V. Práh 0,50 V/2,2 Ω je 227,27 mA, po odečtu 1 mA děliče 226,27 mA, pokud jsou oba proudy snímané. **Rozpor v označení:** sn. 16 říká „zapojení SE“ u emitorového sledovače, který je zapojením se společným kolektorem. Pro sn. 23 určuje zpětná vazba proud emitoru U_REF/R₁, proud kolektorem je menší o bázový proud. |
| [03 · sn. 24, LM317](index.html#k03-proudove-zdroje) | **Souhlasí.** Z referenčního úbytku OUT–ADJ vychází vztah v příručce včetně I_ADJ·R₂ a přibližný proud 1,25 V/125 Ω = 10 mA. |
| [05 · sn. 7–8, Kontrola strmosti ze snímků](index.html#k05-rad-a-strmost) | **Souhlasí.** Dvě nuly v počátku znamenají v dolní asymptotě typické HP druhého řádu +40 dB/dekádu, tedy +12,04 dB/oktávu. Hodnota na mezi je samostatný bod, sklon v jeho okolí závisí na přenosu. |
| [05 · sn. 10, převod strmosti](index.html#k05-rad-a-strmost) | **Souhlasí.** 6 log₂(10) = 19,9316 dB/dekádu. Snímek má 19,31. Pro 6,0206 dB/oktávu vychází 20 dB/dekádu. |
| [06 · sn. 9, Čtení sn.](index.html#k06-komparator) | **Souhlasí.** Kolem jediného prahu mohou šumové průchody opakovaně měnit znaménko rozdílu vstupů. Dva odlišné prahy zavádějí pásmo, ve kterém malá změna vstupu současný stav nepřeklopí. |
| [06 · sn. 15, Oprava sn.](index.html#k06-amplitudovy-selektor) | **Souhlasí při dostupném rozkmitu OZ a vodivé D₂.** Zpětná vazba drží společný uzel na přibližně 5 V, anodu D₂ přibližně na 5 V + U_D2. V poloze 5 V − U_D2 by byl diferenciální vstup kladný. Při záporných vstupech blokují diody a zátěž stáhne uzel přibližně na 0 V. |
| [07 · sn. 14, Čtení sn.](index.html#k07-integracni-adc) | **Souhlasí.** Pro kladný vstup a invertující integrátor U_INIT = −uᵢ T₁/(RC). Integrace −U_REF pak dává kladný sklon a T₂ = uᵢ T₁/U_REF. Kladné uᵢ v roli počátečního napětí by dalo zápornou dobu návratu. |
| [07 · sn. 23–24, Oprava sn.](index.html#k07-sar) | **Souhlasí pro model s jedním taktem na bit.** Při 10 MHz má takt 0,1 µs. SAR vyjde 1,2 µs (12 taktů) a 1,6 µs (16 taktů). Čítačový model vyjde 409,5 µs a 6553,5 µs. |
| [08 · sn. 24, Kontrola sn.](index.html#k08-digitalni-mux) | **Souhlasí.** Pravdivostní tabulka při D = 1 vybírá pro AB = 01 výstup Z₁ a pro AB = 10 výstup Z₂. Na kresbě je člen ¬A·B·D popsaný Z₂ a A·¬B·D popsaný Z₁. |
| [10 · sn. 11, Kontrola rovnice](index.html#k10-am) | **Souhlasí.** Součin tónu a nosné má pouze složky f_c ± f_m. Aby vznikla navíc nosná na f_c, musí být v závorce konstantní stejnosměrná složka, při použité normalizaci 1. Snímek navíc střídá sinus a kosinus modulačního signálu. |
| [11 · sn. 18–19, názvy topologií](index.html#k11-spinane) | **Souhlasí s popsanou výhradou.** Snímek 18 popisuje přepínání dvou stupňů buck a boost se společnou cívkou. Klasický invertující Ćuk potřebuje dvě indukčnosti a přenosový kondenzátor. U popsaného SEPIC je společná zem, takže sériový kondenzátor nezajišťuje galvanické oddělení. |

## Závislost na JavaScriptu v původním stavu

- Router zobrazoval jen zvolenou kapitolu nebo úlohu, měnil titul stránky a při cestě z otázky doplňoval návrat. Bez skriptu byly všechny kapitoly, zadání, řešení i nativní rozbalovací bloky v jedné stránce.
- Posuvník a předvolby zatížení potřebovaly skript. Bez něj se zobrazil výchozí pruh s 5,00 mV naměřenými a 5,00 mV ztracenými i výpočet v textu. Ovládací prvky zůstaly viditelné.
- RC laboratoř potřebovala skript pro změnu součástek, předvolby a přizpůsobení grafu. Bez něj se zobrazily předpočítané SVG a výstupy pro sadu A. Ovládací prvky zůstaly viditelné.
- U vrcholového detektoru bez skriptu zůstal statický graf a skryl se posuvník. U SAR zůstal řešený příklad a skryl se interaktivní panel.

## Závěrečné ověření po úpravách

- 127 jedinečných ID a 339 interních odkazů s existujícím cílem. Všechna původní ID a fragmenty odkazů jsou zachované. Porovnání našlo všech 3451 původních textových uzlů výkladu, zadání a řešení ve stejném pořadí a stejnou geometrii SVG.
- WebKit s JavaScriptem při šířkách 320 a 1100 px. Ověřeno hledání, skok na shodu ve sbaleném bloku, otevření kotvy, označení aktuální kapitoly, hromadné rozbalování, předvolby obou simulací a návrat z výkladu k otázce. Hledání zahrnuje HTML text mimo navigaci a proměnlivé ovládací prvky. Samotné popisy uvnitř obrázků a SVG se neprohledávají.
- WebKit s vypnutým JavaScriptem při šířkách 320 a 390 px. Viditelné kapitoly a zadání, funkční nativní rozbalování a skoky na kotvy. Statický RC graf zobrazuje sadu A s hodnotami 741 Hz, 5,03 kHz, 34,16 kHz, −6,44 dB a −9,45 dB. Model zátěže ukazuje výchozích 100 kΩ a pruh s 5,00 mV naměřenými a 5,00 mV úbytku.
- Tisková pravidla ověřena layoutovým testem v režimu bez skriptů. Se skripty se po události tisku obnoví původní stav rozbalení.
- Ověřená hierarchie nadpisů bez přeskočených úrovní, popisky obrázků a SVG, cíl odkazu pro přeskočení navigace, návrat fokusu po Escape a vodorovný posuv tabulek a vzorců v jejich kontejnerech. Kontrolované kombinace normálního textu, navigace, odkazů, poznámek a zvýraznění mají poměr kontrastu 5,98 : 1 až 13,17 : 1.
- Krátké výpočty a zmínky o snímcích, které jsou přímo součástí výkladových odstavců, zůstaly v těchto odstavcích. Rozbalovací bloky pokrývají samostatné příklady, odvození a poznámky.
