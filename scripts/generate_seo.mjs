#!/usr/bin/env node
/**
 * Central Europe e-MTB Tour 2027 – Static Multilingual SEO & Sitemap Generator
 * ----------------------------------------------------------------------------
 * Zero-dependency generator that reads default data from index.html (or a
 * Firebase JSON backup via --data=backup.json) and emits:
 *   - sitemap.xml (with xmlns:xhtml hreflang links for cs/sk/pl/de/en/x-default)
 *   - seo/img/{slug}.{webp|png|jpg} (extracted real e-MTB showcase images for Google Images & OG)
 *   - seo/{cs,sk,pl,de,en}/index.html
 *   - seo/{cs,sk,pl,de,en}/calendar-2027.html
 *   - seo/{cs,sk,pl,de,en}/race/{raceSlug}.html
 *   - seo/{cs,sk,pl,de,en}/emtb/{bikeSlug}.html
 *   - seo/{cs,sk,pl,de,en}/compare/{slugA}-vs-{slugB}.html
 *   - seo/{cs,sk,pl,de,en}/news/{newsSlug}.html
 *   - seo/{cs,sk,pl,de,en}/tools/{range-calculator,motor-duel-2027,tire-pressure-sag}.html
 *   - seo/{cs,sk,pl,de,en}/rouvy-academy-business-cup.html
 *
 * Usage:
 *   node scripts/generate_seo.mjs
 *   node scripts/generate_seo.mjs --domain=https://ceemtbtour.eu --data=backup.json
 */

import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const REPO_ROOT = path.resolve(__dirname, '..');
const INDEX_PATH = path.join(REPO_ROOT, 'index.html');

// Parse CLI args
const args = process.argv.slice(2);
let SITE_URL = 'https://ceemtbtour.eu';
let DATA_FILE = null;
let GA_ID = 'G-XP3ZZ0KD2J';
for (const a of args) {
  if (a.startsWith('--domain=')) SITE_URL = a.slice('--domain='.length).replace(/\/+$/, '');
  if (a.startsWith('--data=')) DATA_FILE = path.resolve(process.cwd(), a.slice('--data='.length));
  if (a.startsWith('--ga-id=')) GA_ID = a.slice('--ga-id='.length).trim();
}

const LANGS = ['cs', 'sk', 'pl', 'de', 'en'];
const LOCALE_MAP = { cs: 'cs_CZ', sk: 'sk_SK', pl: 'pl_PL', de: 'de_DE', en: 'en_US' };
const LANG_NAMES = { cs: 'CZ', sk: 'SK', pl: 'PL', de: 'DE', en: 'EN' };

const I18N = {
  cs: {
    brand: 'Central Europe e-MTB Tour 2027',
    subtitle: 'Oficiální mezinárodní e-MTB maratonská série (CZ • SK • PL • DE) + ROUVY Virtual',
    hubTitle: 'Central Europe e-MTB Tour 2027 – Kalendář, Žebříčky, ROUVY & e-MTB Speciály',
    hubDesc: 'Mezinárodní závodní série e-MTB maratonů 2027 ve střední Evropě a zimní virtuální liga ROUVY. Kalendář závodů, nezávislé recenze e-biků bez extenderu, kalkulačka dojezdu a 1 vs. 1 srovnání.',
    openApp: 'Otevřít interaktivní portál',
    openReview: 'Otevřít plnou recenzi & galerii',
    openCompare: 'Otevřít interaktivní 1 vs. 1 srovnání',
    openQuiz: '30s Průvodce výběrem e-biku',
    openCalc: 'Kalkulačka dojezdu na maraton',
    openRace: 'Mapa, GPX profil & počasí v aplikaci',
    openRaceSeo: 'Detail etapy & profil trasy',
    calendarTitle: 'Kalendář e-MTB závodů 2027 – Central Europe Tour & ROUVY Virtual',
    calendarDesc: 'Kompletní rozpis etap Central Europe e-MTB Tour 2027 (CZ, SK, PL) a zimní virtuální série ROUVY. Termíny, lokality, kilometry, převýšení, GPX profily a tipy na baterii.',
    calendarHeading: 'Kalendář sezóny 2027',
    toursSection: 'Klasické e-MTB maratony (Tours)',
    virtualSection: 'Virtuální závody (ROUVY Virtual Series)',
    emtbCatalogHeading: 'e-MTB Speciály 2027 – Recenze & Hodnocení bez extenderu',
    compareHeading: 'Populární 1 vs. 1 srovnání e-biků 2027',
    newsHeading: 'Aktuality, ROUVY reporty & Novinky ze světa e-MTB',
    noExtenderBadge: 'Hodnoceno bez extenderu (závodní pravidla 2027)',
    catLight: 'Light e-MTB',
    catFull: 'Full-Power e-MTB',
    motor: 'Motor / pohon',
    battery: 'Baterie (bez extenderu)',
    weightStock: 'Hmotnost (Sériový)',
    weightTuned: 'Závodní tuning (cíl)',
    travel: 'Zdvihy P / Z',
    price: 'Orientační cena',
    overallRating: 'Celkové hodnocení',
    climbing: 'Výjezdy & KOM',
    handling: 'Ovládání & sjezdy',
    over25: 'Jízda nad 25 km/h',
    raceRange: 'Závodní dojezd',
    prosTitle: 'Hlavní přednosti',
    consTitle: 'Co zvážit',
    raceTipTitle: 'Tip na závodní setup',
    upgradeWeightTitle: 'Úspora hmotnosti (Závodní tuning)',
    upgradeRidingTitle: 'Vylepšení jízdních vlastností',
    officialBikeLink: 'Web výrobce / detail nabídky',
    reviewTitle: 'Detailní pohled na model',
    compareWithTitle: 'Porovnat tento e-bike 1 vs. 1',
    otherBikesTitle: 'Další e-MTB speciály v katalogu',
    backToHub: 'Přehled série',
    dateLabel: 'Datum',
    startTimeLabel: 'Start',
    locationLabel: 'Lokalita',
    paramsLabel: 'Parametry trasy',
    stageLabel: 'Stage',
    compareTitlePrefix: 'Srovnání e-biků 2027:',
    compareDescTpl: (a, b) => `Přímé 1 vs. 1 srovnání ${a} vs. ${b} pro e-MTB maratony 2027 (bez extenderu). Porovnání motoru, baterie, hmotnosti v sérii i závodním tuningu a cen.`,
    reviewTitleTpl: (name) => `${name} – Recenze & Závodní test e-MTB 2027`,
    reviewDescTpl: (name, motor, wh, kg, score) => `Podrobná recenze ${name} pro e-MTB maratony 2027 bez extenderu. Motor ${motor}, baterie ${wh} Wh, hmotnost ${kg} kg, hodnocení ${score}/10.`,
    raceTitleTpl: (r) => `${r.name} (${r.date.slice(0, 4)}) – ${r.isVirtual ? 'ROUVY Virtuální závod' : 'e-MTB Maraton'} | Stage #${String(r.stageNum).padStart(2, '0')}`,
    raceDescTpl: (r) => `${r.name} (${r.location || 'Střední Evropa'}, ${r.date}). ${r.isVirtual ? 'Virtuální etapa ROUVY série Central Europe e-MTB Tour 2027.' : 'Oficiální etapa Central Europe e-MTB Tour 2027 bez extenderu.'} Parametry: ${r.params || 'maraton'}.`,
    raceTelemetryTitle: 'Telemetrie trasy & parametry etapy',
    distLabel: 'Délka trasy',
    elevGainLabel: 'Nastoupáno',
    maxGradeLabel: 'Max. sklon',
    eleRangeLabel: 'Nadmořská výška',
    komLabel: 'Vrchařská prémie (KOM)',
    sprintLabel: 'Sprinterská prémie',
    officialWebBtn: 'Oficiální web / Registrace',
    rouvyEventBtn: 'Přihlásit se na ROUVY Event',
    komootBtn: 'Otevřít trasu na Komoot',
    stravaBtn: 'Otevřít trasu na Strava',
    mapyBtn: 'Otevřít trasu na Mapy.cz',
    batteryPlanTitle: 'Doporučená baterie & e-MTB pro tuto etapu (bez extenderu)',
    batteryPlanNote: 'Na závodech Central Europe e-MTB Tour 2027 jsou přídavné extendery zakázané. Pro optimální rozložení režimů ECO / TOUR / eMTB / BOOST použijte naši maratonskou kalkulačku.',
    rouvyHowToTitle: 'Jak se připojit na tento ROUVY závod (návod za 3 minuty)',
    rouvyHowToSteps: [
      'Připravte chytrý trenažér (Wahoo, Tacx, Elite, Zwift Hub) a aktualizovanou aplikaci ROUVY.',
      'Zkontrolujte svou přesnou hmotnost v profilu ROUVY a proveďte krátkou kalibraci trenažéru.',
      'Klikněte na odkaz ROUVY Eventu výše a připojte se do startovního koridoru alespoň 10 minut před startem.',
      'Za dokončení 3+ etap získáte digitální odznak FINISHER 2027 a stahovatelný diplom do IG Stories.'
    ],
    otherRacesTitle: 'Další etapy kalendáře 2027',
    newsReadMore: 'Číst článek',
    newsOpenInApp: 'Otevřít v sekci News',
    newsWatchVideo: 'Přehrát video na YouTube',
    newsOriginalLink: 'Původní zdroj článku',
    otherNewsTitle: 'Další aktuality ze seriálu',
    specParam: 'Parametr',
    winnerBadge: 'Výhoda',
    footerNote: 'Statická SEO verze pro vyhledávače • Interaktivní data, kalkulačka, GPX profily, počasí a žebříčky jsou dostupné v hlavní aplikaci.'
  },
  sk: {
    brand: 'Central Europe e-MTB Tour 2027',
    subtitle: 'Oficiálna medzinárodná e-MTB maratónska séria (CZ • SK • PL • DE) + ROUVY Virtual',
    hubTitle: 'Central Europe e-MTB Tour 2027 – Kalendár, Rebríčky, ROUVY & e-MTB Špeciály',
    hubDesc: 'Medzinárodná pretekárska séria e-MTB maratónov 2027 v strednej Európe a zimná virtuálna liga ROUVY. Kalendár pretekov, recenzie e-bikov bez extendera, kalkulačka dojazdu a 1 vs. 1 porovnanie.',
    openApp: 'Otvoriť interaktívny portál',
    openReview: 'Otvoriť plnú recenziu & galériu',
    openCompare: 'Otvoriť interaktívne 1 vs. 1 porovnanie',
    openQuiz: '30s Sprievodca výberom e-biku',
    openCalc: 'Kalkulačka dojazdu na maratón',
    openRace: 'Mapa, GPX profil & počasie v aplikácii',
    openRaceSeo: 'Detail etapy & profil trasy',
    calendarTitle: 'Kalendár e-MTB pretekov 2027 – Central Europe Tour & ROUVY Virtual',
    calendarDesc: 'Kompletný rozpis etáp Central Europe e-MTB Tour 2027 (CZ, SK, PL) a zimnej virtuálnej série ROUVY. Termíny, lokality, kilometre, prevýšenia a GPX profily.',
    calendarHeading: 'Kalendár sezóny 2027',
    toursSection: 'Klasické e-MTB maratóny (Tours)',
    virtualSection: 'Virtuálne preteky (ROUVY Virtual Series)',
    emtbCatalogHeading: 'e-MTB Špeciály 2027 – Recenzie & Hodnotenie bez extendera',
    compareHeading: 'Populárne 1 vs. 1 porovnania e-bikov 2027',
    newsHeading: 'Aktuality, ROUVY reporty & Novinky zo sveta e-MTB',
    noExtenderBadge: 'Hodnotené bez extendera (pretekárske pravidlá 2027)',
    catLight: 'Light e-MTB',
    catFull: 'Full-Power e-MTB',
    motor: 'Motor / pohon',
    battery: 'Batéria (bez extendera)',
    weightStock: 'Hmotnosť (Sériový)',
    weightTuned: 'Závodný tuning (cieľ)',
    travel: 'Zdvihy P / Z',
    price: 'Orientačná cena',
    overallRating: 'Celkové hodnotenie',
    climbing: 'Výjazdy & KOM',
    handling: 'Ovládanie & zjazdy',
    over25: 'Jazda nad 25 km/h',
    raceRange: 'Pretekársky dojazd',
    prosTitle: 'Hlavné prednosti',
    consTitle: 'Čo zvážiť',
    raceTipTitle: 'Tip na pretekársky setup',
    upgradeWeightTitle: 'Úspora hmotnosti (Závodný tuning)',
    upgradeRidingTitle: 'Vylepšenie jazdných vlastností',
    officialBikeLink: 'Web výrobcu / detail ponuky',
    reviewTitle: 'Detailný pohľad na model',
    compareWithTitle: 'Porovnať tento e-bike 1 vs. 1',
    otherBikesTitle: 'Ďalšie e-MTB špeciály v katalógu',
    backToHub: 'Prehľad série',
    dateLabel: 'Dátum',
    startTimeLabel: 'Štart',
    locationLabel: 'Lokalita',
    paramsLabel: 'Parametre trasy',
    stageLabel: 'Stage',
    compareTitlePrefix: 'Porovnanie e-bikov 2027:',
    compareDescTpl: (a, b) => `Priame 1 vs. 1 porovnanie ${a} vs. ${b} pre e-MTB maratóny 2027 (bez extendera). Porovnanie motora, batérie, hmotnosti a cien.`,
    reviewTitleTpl: (name) => `${name} – Recenzia & Závodný test e-MTB 2027`,
    reviewDescTpl: (name, motor, wh, kg, score) => `Podrobná recenzia ${name} pre e-MTB maratóny 2027 bez extendera. Motor ${motor}, batéria ${wh} Wh, hmotnosť ${kg} kg, hodnotenie ${score}/10.`,
    raceTitleTpl: (r) => `${r.name} (${r.date.slice(0, 4)}) – ${r.isVirtual ? 'ROUVY Virtuálne preteky' : 'e-MTB Maratón'} | Stage #${String(r.stageNum).padStart(2, '0')}`,
    raceDescTpl: (r) => `${r.name} (${r.location || 'Stredná Európa'}, ${r.date}). ${r.isVirtual ? 'Virtuálna etapa ROUVY série Central Europe e-MTB Tour 2027.' : 'Oficiálna etapa Central Europe e-MTB Tour 2027 bez extendera.'} Parametre: ${r.params || 'maratón'}.`,
    raceTelemetryTitle: 'Telemetria trasy & parametre etapy',
    distLabel: 'Dĺžka trasy',
    elevGainLabel: 'Nastúpané',
    maxGradeLabel: 'Max. sklon',
    eleRangeLabel: 'Nadmorská výška',
    komLabel: 'Vrchárska prémia (KOM)',
    sprintLabel: 'Šprintérska prémia',
    officialWebBtn: 'Oficiálny web / Registrácia',
    rouvyEventBtn: 'Prihlásiť sa na ROUVY Event',
    komootBtn: 'Otvoriť trasu na Komoot',
    stravaBtn: 'Otvoriť trasu na Strava',
    mapyBtn: 'Otvoriť trasu na Mapy.cz',
    batteryPlanTitle: 'Odporúčaná batéria & e-MTB pre túto etapu (bez extendera)',
    batteryPlanNote: 'Na pretekoch Central Europe e-MTB Tour 2027 sú prídavné extendery zakázané. Na presný výpočet spotreby použite našu maratónsku kalkulačku dojazdu.',
    rouvyHowToTitle: 'Ako sa pripojiť na tieto ROUVY preteky (návod za 3 minúty)',
    rouvyHowToSteps: [
      'Pripravte chytrý trenažér (Wahoo, Tacx, Elite, Zwift Hub) a aktualizovanú aplikáciu ROUVY.',
      'Skontrolujte svoju presnú hmotnosť v profile ROUVY a vykonajte krátku kalibráciu trenažéra.',
      'Kliknite na odkaz ROUVY Eventu vyššie a pripojte sa do štartového koridoru aspoň 10 minút pred štartom.',
      'Za dokončenie 3+ etáp získate digitálny odznak FINISHER 2027 a diplom do IG Stories.'
    ],
    otherRacesTitle: 'Ďalšie etapy kalendára 2027',
    newsReadMore: 'Čítať článok',
    newsOpenInApp: 'Otvoriť v sekcii News',
    newsWatchVideo: 'Prehrať video na YouTube',
    newsOriginalLink: 'Pôvodný zdroj článku',
    otherNewsTitle: 'Ďalšie aktuality zo seriálu',
    specParam: 'Parameter',
    winnerBadge: 'Výhoda',
    footerNote: 'Statická SEO verzia pre vyhľadávače • Interaktívne dáta, kalkulačka, GPX profily, počasie a rebríčky sú dostupné v hlavnej aplikácii.'
  },
  pl: {
    brand: 'Central Europe e-MTB Tour 2027',
    subtitle: 'Oficjalna międzynarodowa seria maratonów e-MTB (CZ • SK • PL • DE) + ROUVY Virtual',
    hubTitle: 'Central Europe e-MTB Tour 2027 – Kalendarz, Klasyfikacje, ROUVY & Testy e-MTB',
    hubDesc: 'Międzynarodowa seria wyścigów maratonów e-MTB 2027 w Europie Środkowej oraz zimowa liga ROUVY. Kalendarz wyścigów, testy rowerów elektrycznych bez extendera, kalkulator zasięgu i porównania 1 vs. 1.',
    openApp: 'Otwórz interaktywny portal',
    openReview: 'Otwórz pełną recenzję i galerię',
    openCompare: 'Otwórz interaktywne porównanie 1 vs. 1',
    openQuiz: '30-sek. Przewodnik wyboru e-bike',
    openCalc: 'Kalkulator zasięgu na maraton',
    openRace: 'Mapa, profil GPX i pogoda w aplikacji',
    openRaceSeo: 'Szczegóły etapu i profil trasy',
    calendarTitle: 'Kalendarz wyścigów e-MTB 2027 – Central Europe Tour & ROUVY Virtual',
    calendarDesc: 'Pełny harmonogram etapów Central Europe e-MTB Tour 2027 (CZ, SK, PL) i zimowej serii wirtualnej ROUVY. Daty, lokalizacje, dystanse, przewyższenia i profile GPX.',
    calendarHeading: 'Kalendarz sezonu 2027',
    toursSection: 'Klasyczne maratony e-MTB (Tours)',
    virtualSection: 'Wyścigi wirtualne (ROUVY Virtual Series)',
    emtbCatalogHeading: 'Rowery e-MTB 2027 – Recenzje i Oceny bez extendera',
    compareHeading: 'Popularne porównania e-bike 1 vs. 1 (2027)',
    newsHeading: 'Aktualności, relacje ROUVY & Nowości e-MTB',
    noExtenderBadge: 'Oceniane bez range extendera (regulamin 2027)',
    catLight: 'Light e-MTB',
    catFull: 'Full-Power e-MTB',
    motor: 'Silnik / napęd',
    battery: 'Bateria (bez extendera)',
    weightStock: 'Waga (Seryjny)',
    weightTuned: 'Tuning wyścigowy (cel)',
    travel: 'Skok P / T',
    price: 'Cena orientacyjna',
    overallRating: 'Ocena ogólna',
    climbing: 'Podjazdy & KOM',
    handling: 'Prowadzenie & zjazdy',
    over25: 'Jazda powyżej 25 km/h',
    raceRange: 'Zasięg wyścigowy',
    prosTitle: 'Główne zalety',
    consTitle: 'Na co zwrócić uwagę',
    raceTipTitle: 'Wskazówka do setupu wyścigowego',
    upgradeWeightTitle: 'Redukcja wagi (Tuning wyścigowy)',
    upgradeRidingTitle: 'Ulepszenie właściwości jezdnych',
    officialBikeLink: 'Strona producenta / oferta',
    reviewTitle: 'Szczegółowy opis modelu',
    compareWithTitle: 'Porównaj ten e-bike 1 vs. 1',
    otherBikesTitle: 'Inne rowery e-MTB w katalogu',
    backToHub: 'Przegląd serii',
    dateLabel: 'Data',
    startTimeLabel: 'Start',
    locationLabel: 'Lokalizacja',
    paramsLabel: 'Parametry trasy',
    stageLabel: 'Stage',
    compareTitlePrefix: 'Porównanie e-bike 2027:',
    compareDescTpl: (a, b) => `Bezpośrednie porównanie 1 vs. 1: ${a} vs. ${b} na maratony e-MTB 2027 (bez extendera). Silnik, bateria, waga seryjna i wyścigowa oraz cena.`,
    reviewTitleTpl: (name) => `${name} – Recenzja i Test wyścigowy e-MTB 2027`,
    reviewDescTpl: (name, motor, wh, kg, score) => `Szczegółowa recenzja ${name} do maratonów e-MTB 2027 bez extendera. Silnik ${motor}, bateria ${wh} Wh, waga ${kg} kg, ocena ${score}/10.`,
    raceTitleTpl: (r) => `${r.name} (${r.date.slice(0, 4)}) – ${r.isVirtual ? 'Wyścig wirtualny ROUVY' : 'Maraton e-MTB'} | Stage #${String(r.stageNum).padStart(2, '0')}`,
    raceDescTpl: (r) => `${r.name} (${r.location || 'Europa Środkowa'}, ${r.date}). ${r.isVirtual ? 'Etap wirtualnej ligi ROUVY Central Europe e-MTB Tour 2027.' : 'Oficjalny etap maratonu Central Europe e-MTB Tour 2027 bez extendera.'} Trasa: ${r.params || 'maraton'}.`,
    raceTelemetryTitle: 'Telemetria trasy i parametry etapu',
    distLabel: 'Dystans',
    elevGainLabel: 'Przewyższenie',
    maxGradeLabel: 'Maks. nachylenie',
    eleRangeLabel: 'Wysokość n.p.m.',
    komLabel: 'Premia górska (KOM)',
    sprintLabel: 'Premia sprinterska',
    officialWebBtn: 'Oficjalna strona / Zapisy',
    rouvyEventBtn: 'Dołącz do wyścigu ROUVY',
    komootBtn: 'Otwórz trasę w Komoot',
    stravaBtn: 'Otwórz trasę w Strava',
    mapyBtn: 'Otwórz trasę w Mapy.cz',
    batteryPlanTitle: 'Zalecana bateria i e-MTB na ten etap (bez extendera)',
    batteryPlanNote: 'W zawodach Central Europe e-MTB Tour 2027 dodatkowe baterie (range extendery) są zabronione. Użyj naszego kalkulatora zasięgu, aby zaplanować tryby wspomagania.',
    rouvyHowToTitle: 'Jak dołączyć do tego wyścigu na ROUVY (instrukcja w 3 minuty)',
    rouvyHowToSteps: [
      'Przygotuj trenażer interaktywny (Wahoo, Tacx, Elite, Zwift Hub) oraz aplikację ROUVY.',
      'Ustaw dokładną wagę w profilu ROUVY i wykonaj krótką kalibrację trenażera.',
      'Kliknij przycisk ROUVY Event powyżej i wejdź na linię startu min. 10 minut przed startem.',
      'Ukończ min. 3 etapy, aby zdobyć cyfrową odznakę FINISHER 2027 oraz dyplom na IG Stories.'
    ],
    otherRacesTitle: 'Kolejne etapy kalendarza 2027',
    newsReadMore: 'Czytaj artykuł',
    newsOpenInApp: 'Otwórz w sekcji News',
    newsWatchVideo: 'Obejrzyj wideo na YouTube',
    newsOriginalLink: 'Oryginalne źródło',
    otherNewsTitle: 'Więcej aktualności z serii',
    specParam: 'Parametr',
    winnerBadge: 'Przewaga',
    footerNote: 'Statyczna wersja SEO dla wyszukiwarek • Interaktywne dane, kalkulator, profile GPX, pogoda i rankingi dostępne są w głównej aplikacji.'
  },
  de: {
    brand: 'Central Europe e-MTB Tour 2027',
    subtitle: 'Offizielle internationale e-MTB-Marathon-Serie (CZ • SK • PL • DE) + ROUVY Virtual',
    hubTitle: 'Central Europe e-MTB Tour 2027 – Kalender, Rankings, ROUVY & e-MTB Tests',
    hubDesc: 'Internationale e-MTB-Marathon-Rennserie 2027 in Mitteleuropa und ROUVY Winterserie. Rennkalender, unabhängige e-Bike-Tests ohne Range Extender, Reichweitenrechner und 1-vs.-1-Vergleiche.',
    openApp: 'Interaktives Portal öffnen',
    openReview: 'Vollständigen Test & Galerie öffnen',
    openCompare: 'Interaktiven 1-vs.-1-Vergleich öffnen',
    openQuiz: '30-Sek. e-Bike Kaufberater',
    openCalc: 'Marathon-Reichweitenrechner',
    openRace: 'Karte, GPX-Profil & Wetter in der App',
    openRaceSeo: 'Etappendetails & Streckenprofil',
    calendarTitle: 'e-MTB Rennkalender 2027 – Central Europe Tour & ROUVY Virtual',
    calendarDesc: 'Vollständiger Etappenplan der Central Europe e-MTB Tour 2027 (CZ, SK, PL) und der virtuellen Winterserie auf ROUVY. Termine, Orte, Distanzen, Höhenmeter und GPX-Profile.',
    calendarHeading: 'Saisonkalender 2027',
    toursSection: 'Klassische e-MTB Marathons (Tours)',
    virtualSection: 'Virtuelle Rennen (ROUVY Virtual Series)',
    emtbCatalogHeading: 'e-MTB Race-Bikes 2027 – Tests & Bewertungen ohne Extender',
    compareHeading: 'Beliebte 1-vs.-1 e-Bike Vergleiche 2027',
    newsHeading: 'News, ROUVY Rennberichte & e-MTB Neuheiten',
    noExtenderBadge: 'Ohne Range Extender bewertet (Rennreglement 2027)',
    catLight: 'Light e-MTB',
    catFull: 'Full-Power e-MTB',
    motor: 'Motor / Antrieb',
    battery: 'Akku (ohne Extender)',
    weightStock: 'Gewicht (Serie)',
    weightTuned: 'Race-Tuning (Ziel)',
    travel: 'Federweg V / H',
    price: 'Richtpreis',
    overallRating: 'Gesamtbewertung',
    climbing: 'Klettern & KOM',
    handling: 'Handling & Abfahrt',
    over25: 'Fahren über 25 km/h',
    raceRange: 'Renn-Reichweite',
    prosTitle: 'Stärken',
    consTitle: 'Zu beachten',
    raceTipTitle: 'Tipp für das Race-Setup',
    upgradeWeightTitle: 'Gewichtstuning (Race-Setup)',
    upgradeRidingTitle: 'Fahrverhalten optimieren',
    officialBikeLink: 'Herstellerseite / Angebot',
    reviewTitle: 'Detaillierter Modelleindruck',
    compareWithTitle: 'Dieses e-Bike 1 vs. 1 vergleichen',
    otherBikesTitle: 'Weitere e-MTB Race-Bikes im Katalog',
    backToHub: 'Serienübersicht',
    dateLabel: 'Datum',
    startTimeLabel: 'Startzeit',
    locationLabel: 'Ort',
    paramsLabel: 'Streckendaten',
    stageLabel: 'Stage',
    compareTitlePrefix: 'e-Bike Vergleich 2027:',
    compareDescTpl: (a, b) => `Direkter 1-vs.-1-Vergleich ${a} vs. ${b} für e-MTB-Marathons 2027 (ohne Extender). Motor, Akku, Gewicht (Serie vs. Race-Tuning) und Preis.`,
    reviewTitleTpl: (name) => `${name} – Test & Race-Bewertung e-MTB 2027`,
    reviewDescTpl: (name, motor, wh, kg, score) => `Ausführlicher Testbericht zum ${name} für e-MTB-Marathons 2027 ohne Extender. Motor ${motor}, Akku ${wh} Wh, Gewicht ${kg} kg, Wertung ${score}/10.`,
    raceTitleTpl: (r) => `${r.name} (${r.date.slice(0, 4)}) – ${r.isVirtual ? 'ROUVY Virtual Race' : 'e-MTB Marathon'} | Stage #${String(r.stageNum).padStart(2, '0')}`,
    raceDescTpl: (r) => `${r.name} (${r.location || 'Mitteleuropa'}, ${r.date}). ${r.isVirtual ? 'Virtuelle ROUVY-Etappe der Central Europe e-MTB Tour 2027.' : 'Offizielle Marathon-Etappe der Central Europe e-MTB Tour 2027 ohne Range Extender.'} Strecke: ${r.params || 'Marathon'}.`,
    raceTelemetryTitle: 'Streckentelemetrie & Etappendaten',
    distLabel: 'Distanz',
    elevGainLabel: 'Höhenmeter',
    maxGradeLabel: 'Max. Steigung',
    eleRangeLabel: 'Höhenlage',
    komLabel: 'Bergwertung (KOM)',
    sprintLabel: 'Sprintwertung',
    officialWebBtn: 'Offizielle Website / Anmeldung',
    rouvyEventBtn: 'Zum ROUVY Event anmelden',
    komootBtn: 'Strecke auf Komoot öffnen',
    stravaBtn: 'Strecke auf Strava öffnen',
    mapyBtn: 'Strecke auf Mapy.cz öffnen',
    batteryPlanTitle: 'Empfohlener Akku & e-MTB für diese Etappe (ohne Extender)',
    batteryPlanNote: 'Bei der Central Europe e-MTB Tour 2027 sind Range Extender verboten. Nutze unseren Reichweitenrechner für die optimale Modus-Verteilung (ECO / TOUR / eMTB / BOOST).',
    rouvyHowToTitle: 'So startest du bei diesem ROUVY-Rennen (3-Minuten-Guide)',
    rouvyHowToSteps: [
      'Smart-Trainer (Wahoo, Tacx, Elite, Zwift Hub) und aktuelle ROUVY-App verbinden.',
      'Reales Körpergewicht im ROUVY-Profil eintragen und einen kurzen Spindown durchführen.',
      'Über den ROUVY-Event-Button anmelden und 10 Minuten vor Start in die Startbox fahren.',
      'Ab 3 absolvierten Etappen erhältst du das FINISHER 2027 Abzeichen inkl. IG-Stories-Diplom.'
    ],
    otherRacesTitle: 'Weitere Etappen im Kalender 2027',
    newsReadMore: 'Artikel lesen',
    newsOpenInApp: 'In News öffnen',
    newsWatchVideo: 'Video auf YouTube ansehen',
    newsOriginalLink: 'Originalquelle',
    otherNewsTitle: 'Weitere News der Serie',
    specParam: 'Merkmal',
    winnerBadge: 'Vorteil',
    footerNote: 'Statische SEO-Seite für Suchmaschinen • Interaktive Daten, Rechner, GPX-Profile, Wetter und Ranglisten finden Sie in der Haupt-App.'
  },
  en: {
    brand: 'Central Europe e-MTB Tour 2027',
    subtitle: 'Official International e-MTB Marathon Series (CZ • SK • PL • DE) + ROUVY Virtual',
    hubTitle: 'Central Europe e-MTB Tour 2027 – Race Calendar, Standings, ROUVY & e-MTB Reviews',
    hubDesc: 'International e-MTB marathon racing series 2027 across Central Europe plus winter ROUVY virtual league. Race calendar, no-extender e-bike reviews, marathon range calculator and 1 vs. 1 comparisons.',
    openApp: 'Open Interactive Portal',
    openReview: 'Open Full Review & Gallery',
    openCompare: 'Open Interactive 1 vs. 1 Comparison',
    openQuiz: '30-Sec e-Bike Advisor Quiz',
    openCalc: 'Marathon Range Calculator',
    openRace: 'Map, GPX Profile & Weather in App',
    openRaceSeo: 'Stage Details & Course Profile',
    calendarTitle: '2027 e-MTB Race Calendar – Central Europe Tour & ROUVY Virtual',
    calendarDesc: 'Full 2027 stage calendar for Central Europe e-MTB Tour (CZ, SK, PL) and ROUVY Virtual Series. Dates, venues, distances, elevation gain, GPX profiles and battery tips.',
    calendarHeading: '2027 Season Calendar',
    toursSection: 'Classic e-MTB Marathons (Tours)',
    virtualSection: 'Virtual Racing (ROUVY Virtual Series)',
    emtbCatalogHeading: '2027 e-MTB Race Bikes – Reviews & No-Extender Ratings',
    compareHeading: 'Popular 1 vs. 1 e-Bike Head-to-Head Duels (2027)',
    newsHeading: 'Latest News, ROUVY Reports & e-MTB Tech',
    noExtenderBadge: 'Rated without range extender (2027 Race Rules)',
    catLight: 'Light e-MTB',
    catFull: 'Full-Power e-MTB',
    motor: 'Motor / Drive Unit',
    battery: 'Battery (No Extender)',
    weightStock: 'Weight (Stock)',
    weightTuned: 'Race Tuning (Target)',
    travel: 'Travel F / R',
    price: 'Est. Price',
    overallRating: 'Overall Rating',
    climbing: 'Climbing & KOM',
    handling: 'Handling & Descents',
    over25: 'Pedaling Over 25 km/h',
    raceRange: 'Race Range',
    prosTitle: 'Key Strengths',
    consTitle: 'Considerations',
    raceTipTitle: 'Race Setup Tip',
    upgradeWeightTitle: 'Weight Savings (Race Tuning)',
    upgradeRidingTitle: 'Handling & Ride Upgrades',
    officialBikeLink: 'Manufacturer / Deal Link',
    reviewTitle: 'Model Overview',
    compareWithTitle: 'Compare this e-Bike 1 vs. 1',
    otherBikesTitle: 'More e-MTB Race Bikes in Catalog',
    backToHub: 'Series Overview',
    dateLabel: 'Date',
    startTimeLabel: 'Start',
    locationLabel: 'Location',
    paramsLabel: 'Course Specs',
    stageLabel: 'Stage',
    compareTitlePrefix: '2027 e-Bike Comparison:',
    compareDescTpl: (a, b) => `Direct 1 vs. 1 comparison of ${a} vs. ${b} for 2027 e-MTB marathons (no range extender). Motor, battery, stock vs. race-tuned weight and price.`,
    reviewTitleTpl: (name) => `${name} – 2027 e-MTB Marathon Review & Rating`,
    reviewDescTpl: (name, motor, wh, kg, score) => `In-depth review of ${name} for 2027 e-MTB marathons without range extender. Motor ${motor}, ${wh} Wh battery, ${kg} kg weight, rated ${score}/10.`,
    raceTitleTpl: (r) => `${r.name} (${r.date.slice(0, 4)}) – ${r.isVirtual ? 'ROUVY Virtual Race' : 'e-MTB Marathon'} | Stage #${String(r.stageNum).padStart(2, '0')}`,
    raceDescTpl: (r) => `${r.name} (${r.location || 'Central Europe'}, ${r.date}). ${r.isVirtual ? 'Official ROUVY Virtual stage of Central Europe e-MTB Tour 2027.' : 'Official no-extender marathon stage of Central Europe e-MTB Tour 2027.'} Course: ${r.params || 'marathon'}.`,
    raceTelemetryTitle: 'Course Telemetry & Stage Specs',
    distLabel: 'Distance',
    elevGainLabel: 'Elevation Gain',
    maxGradeLabel: 'Max Grade',
    eleRangeLabel: 'Altitude Range',
    komLabel: 'King of Mountains (KOM)',
    sprintLabel: 'Sprint Segment',
    officialWebBtn: 'Official Website / Registration',
    rouvyEventBtn: 'Join ROUVY Race Event',
    komootBtn: 'Open Route on Komoot',
    stravaBtn: 'Open Route on Strava',
    mapyBtn: 'Open Route on Mapy.cz',
    batteryPlanTitle: 'Recommended Battery & e-MTB for This Stage (No Extender)',
    batteryPlanNote: 'Range extenders are prohibited under Central Europe e-MTB Tour 2027 rules. Use our marathon calculator to plan ECO / TOUR / eMTB / BOOST power modes.',
    rouvyHowToTitle: 'How to Join This ROUVY Stage (3-Minute Setup)',
    rouvyHowToSteps: [
      'Connect your smart trainer (Wahoo, Tacx, Elite, Zwift Hub) to the latest ROUVY app.',
      'Enter accurate rider weight in ROUVY and perform a quick trainer calibration.',
      'Register via the ROUVY Event link above and enter the start pen 10 minutes early.',
      'Finish 3+ stages to unlock the digital FINISHER 2027 badge and 9:16 IG Stories diploma.'
    ],
    otherRacesTitle: 'More Stages in the 2027 Calendar',
    newsReadMore: 'Read Article',
    newsOpenInApp: 'Open in News Feed',
    newsWatchVideo: 'Watch Video on YouTube',
    newsOriginalLink: 'Original Source',
    otherNewsTitle: 'More Series News',
    specParam: 'Specification',
    winnerBadge: 'Edge',
    footerNote: 'Static SEO landing page for search engines • Interactive data, range calculator, GPX profiles, weather and live standings are available in the main app.'
  }
};

const TOOLS_SEO = {
  cs: {
    secHeading: 'Technické nástroje, Kalkulačky & ROUVY Průvodce 2027',
    rcTitle: 'e-MTB Kalkulačka dojezdu na maraton (bez extenderu) 2027',
    rcDesc: 'Spočítejte si reálný dojezd elektrokola v kopcích bez přídavného extenderu. Podpora baterií 400–936 Wh, vlastního GPX profilu, počasí a závodního i turistického tempa.',
    rcCta: 'Spustit kalkulačku dojezdu →',
    mdTitle: 'Souboj motorů 2027: DJI Avinox M2S (150 Nm) vs. Bosch CX Gen 5 vs. Panasonic vs. Shimano',
    mdDesc: 'Velké srovnání 32 e-MTB motorů sezóny 2027: krouticí moment (Nm), špičkový výkon (W), hmotnost, poměr síla/váha, odpor nad 25 km/h a efektivita na maratonech.',
    mdCta: 'Porovnat 32 motorů 1 vs. 1 →',
    tsTitle: 'Kalkulačka tlaku plášťů (29" / Mullet / 27,5") & SAG odpružení e-MTB',
    tsDesc: 'Během 15 sekund nastavte ideální tlak bezdušových plášťů (bar / PSI) i SAG vidlice a tlumiče pro váš e-bike na sucho, mokro, kameny i klasický maraton.',
    tsCta: 'Spočítat tlak plášťů & SAG →',
    raTitle: 'ROUVY Akademie pro nováčky, Virtuální závody 2027 & Firemní pohár',
    raDesc: 'Jak odjet první virtuální cyklistický závod na ROUVY za 3 minuty, jak funguje zimní ROUVY liga, odznak FINISHER 2027 za 3 etapy a Firemní e-MTB pohár (2–4 kolegové).',
    raCta: 'Otevřít ROUVY Akademii & Firemní pohár →',
    rcFaqQ: 'Kolik km ujede e-bike s 800 Wh baterií v kopcích bez extenderu?',
    rcFaqA: 'V závodním maratonském tempu (80 kg jezdec + 21 kg e-bike, suchý povrch) zvládne 800 Wh baterie bez extenderu přibližně 55–68 km při převýšení 1 400–1 800 m. V turistickém režimu ECO/TOUR pak 85–115 km.',
    mdFaqQ: 'Který e-MTB motor má v roce 2027 nejlepší poměr výkonu a hmotnosti?',
    mdFaqA: 'Mezi Full-Power pohony vyniká DJI Avinox M2S (150 Nm / 2,52 kg) a DJI Avinox M1 (120 Nm / 2,52 kg), následovaný Bosch Performance Line CX Gen 5 (100–120 Nm / 2,80 kg), Panasonic GXM AMXXPRO a Specialized 3.1 S-Works.',
    tsFaqQ: 'Jaký tlak plášťů zvolit na e-MTB maraton pro 29" vs. Mullet (29"/27,5")?',
    tsFaqA: 'Pro 80 kg jezdce na 21 kg e-MTB s bezdušovými plášti 2,4" se závodní tlak pohybuje kolem 1,50–1,60 bar vpředu a 1,70–1,85 bar vzadu. Menší zadní kolo 27,5" (Mullet) vyžaduje zhruba o 0,08 bar vyšší tlak (nebo širší plášť 2,6").',
    raCard1Title: 'ROUVY Akademie: První závod za 3 minuty',
    raCard1Badge: 'Zimní ROUVY liga • FINISHER 2027',
    raCard1Steps: [
      '1. Chytrý trenažér (Wahoo, Tacx, Elite, Zwift Hub) + aplikace ROUVY na PC, tabletu nebo Apple TV.',
      '2. Rychlá kalibrace (spindown) a reálná hmotnost jezdce v profilu pro férové watty/kg.',
      '3. Registrace do etapy Central Europe e-MTB Tour 2027 a připojení do startovního koridoru 10 minut před startem.',
      '4. Dokončete alespoň 3 etapy (bez ohledu na pořadí) a získejte digitální odznak FINISHER 2027 + diplom 9:16 do IG Stories.'
    ],
    raCard2Title: 'Firemní pohár 2027 (Business e-MTB Cup)',
    raCard2Badge: 'Firemní týmy (2–4 kolegové)',
    raCard2Steps: [
      'Společný žebříček firemních týmů sčítající body z letních e-MTB maratonů (Tours) i zimních etap ROUVY.',
      'Logo vaší firmy u názvu týmu v oficiálních výsledcích v 5 jazycích (CZ, SK, PL, DE, EN).',
      'Jednoduchá registrace na fakturu – ideální pro HR, firemní teambuilding a sportovní viditelnost značky.',
      'Kontakt a přihlášky: info@ceemtbtour.eu'
    ],
    raFaqs: [
      ['Jak začít jezdit virtuální závody na ROUVY v české/středoevropské lize?', 'Stačí chytrý trenažér, účet v aplikaci ROUVY a registrace na ceemtbtour.eu. Virtuální série ROUVY běží v zimě na reálných 2K/4K trasách (Pálava, Liberec, Mallorca, Španělsko) a je otevřená jak profíkům, tak hobby jezdcům.'],
      ['Potřebuji pro ROUVY virtuální závody elektrokolo?', 'Ne! Virtuální série ROUVY se jezdí na klasickém silničním, gravel nebo MTB kole upnutém v chytrém trenažéru. Má vlastní oddělený žebříček a dresy.'],
      ['Co získám za dokončení 3 etap v zimní výzvě FINISHER 2027?', 'Každý jezdec bez ohledu na výsledný čas získá po dokončení alespoň 3 etap oficiální digitální odznak FINISHER 2027 na svůj profil a stahovatelnou 9:16 kartu na Instagram Stories / Facebook.']
    ],
    raUpcomingTitle: 'Aktuální etapy ROUVY Virtual Series 2027'
  },
  sk: {
    secHeading: 'Technické nástroje, Kalkulačky & ROUVY Sprievodca 2027',
    rcTitle: 'e-MTB Kalkulačka dojazdu na maratón (bez extendera) 2027',
    rcDesc: 'Vypočítajte si reálny dojazd elektrobicykla v kopcoch bez prídavného extendera. Podpora batérií 400–936 Wh, vlastného GPX profilu a počasia.',
    rcCta: 'Spustiť kalkulačku dojazdu →',
    mdTitle: 'Súboj motorov 2027: DJI Avinox M2S (150 Nm) vs. Bosch CX Gen 5 vs. Panasonic vs. Shimano',
    mdDesc: 'Veľké porovnanie 32 e-MTB motorov sezóny 2027: krútiaci moment (Nm), špičkový výkon (W), hmotnosť, odpor nad 25 km/h a efektivita na maratónoch.',
    mdCta: 'Porovnať 32 motorov 1 vs. 1 →',
    tsTitle: 'Kalkulačka tlaku plášťov (29" / Mullet / 27,5") & SAG odpruženia e-MTB',
    tsDesc: 'Za 15 sekúnd nastavte ideálny tlak bezdušových plášťov (bar / PSI) aj SAG vidlice a tlmiča pre váš e-bike na maratón.',
    tsCta: 'Vypočítať tlak plášťov & SAG →',
    raTitle: 'ROUVY Akadémia pre nováčikov, Virtuálne preteky 2027 & Firemný pohár',
    raDesc: 'Ako zajazdiť prvé virtuálne preteky na ROUVY za 3 minúty, zimná liga ROUVY, odznak FINISHER 2027 za 3 etapy a Firemný pohár (2–4 kolegovia).',
    raCta: 'Otvoriť ROUVY Akadémiu & Firemný pohár →',
    rcFaqQ: 'Koľko km prejde e-bike s 800 Wh batériou v kopcoch bez extendera?',
    rcFaqA: 'V pretekárskom maratónskom tempe (80 kg jazdec + 21 kg e-bike) zvládne 800 Wh batéria bez extendera cca 55–68 km pri prevýšení 1 400–1 800 m, v turistickom režime 85–115 km.',
    mdFaqQ: 'Ktorý e-MTB motor má v roku 2027 najlepší pomer výkonu a hmotnosti?',
    mdFaqA: 'Špičkou sú DJI Avinox M2S (150 Nm / 2,52 kg) a DJI Avinox M1 (120 Nm / 2,52 kg), za nimi Bosch CX Gen 5 (100–120 Nm / 2,80 kg), Panasonic GXM AMXXPRO a Specialized 3.1 S-Works.',
    tsFaqQ: 'Aký tlak plášťov zvoliť na e-MTB maratón pre 29" vs. Mullet?',
    tsFaqA: 'Pre 80 kg jazdca na 21 kg e-MTB s 2,4" tubeless plášťami je optimálny tlak cca 1,50–1,60 bar vpredu a 1,70–1,85 bar vzadu (pri 27,5" zadnom kolese o ~0,08 bar viac).',
    raCard1Title: 'ROUVY Akadémia: Prvé preteky za 3 minúty',
    raCard1Badge: 'Zimná ROUVY liga • FINISHER 2027',
    raCard1Steps: [
      '1. Chytrý trenažér (Wahoo, Tacx, Elite, Zwift Hub) + aplikácia ROUVY.',
      '2. Rýchla kalibrácia a presná hmotnosť jazdca pre férové watty/kg.',
      '3. Registrácia do etapy Central Europe e-MTB Tour 2027 a vstup na štart 10 minút vopred.',
      '4. Dokončite 3+ etapy a získajte digitálny odznak FINISHER 2027 + diplom do IG Stories.'
    ],
    raCard2Title: 'Firemný pohár 2027 (Business e-MTB Cup)',
    raCard2Badge: 'Firemné tímy (2–4 kolegovia)',
    raCard2Steps: [
      'Spoločný rebríček firemných tímov z letných e-MTB maratónov (Tours) aj zimných ROUVY etáp.',
      'Logo firmy v oficiálnych výsledkoch v 5 jazykoch (CZ, SK, PL, DE, EN).',
      'Jednoduchá registrácia na faktúru pre HR a firemný teambuilding.',
      'Kontakt: info@ceemtbtour.eu'
    ],
    raFaqs: [
      ['Ako začať jazdiť virtuálne preteky na ROUVY?', 'Stačí chytrý trenažér, účet v aplikácii ROUVY a registrácia na ceemtbtour.eu. Zimná séria je otvorená pre hobby cyklistov aj pretekárov.'],
      ['Potrebujem na ROUVY virtuálne preteky elektrobicykel?', 'Nie, ROUVY séria sa jazdí na klasickom bicykli v chytrém trenažéri a má vlastný oddelený rebríček.'],
      ['Čo získam za dokončenie 3 etáp?', 'Digitálny odznak FINISHER 2027 na vašom profile a stiahnuteľný diplom 9:16 na Instagram Stories / Facebook.']
    ],
    raUpcomingTitle: 'Aktuálne etapy ROUVY Virtual Series 2027'
  },
  pl: {
    secHeading: 'Narzędzia techniczne, Kalkulatory i Poradnik ROUVY 2027',
    rcTitle: 'Kalkulator zasięgu e-MTB na maraton (bez range extendera) 2027',
    rcDesc: 'Oblicz realny zasięg roweru elektrycznego w górach bez extendera. Obsługa baterii 400–936 Wh, własnych plików GPX, pogody oraz trybu wyścigowego i turystycznego.',
    rcCta: 'Uruchom kalkulator zasięgu →',
    mdTitle: 'Pojedynek silników 2027: DJI Avinox M2S (150 Nm) vs. Bosch CX Gen 5 vs. Panasonic vs. Shimano',
    mdDesc: 'Kompletne porównanie 32 silników e-MTB na sezon 2027: moment obrotowy (Nm), moc szczytowa (W), waga, opór powyżej 25 km/h i efektywność zasięgu.',
    mdCta: 'Porównaj 32 silniki 1 vs. 1 →',
    tsTitle: 'Kalkulator ciśnienia opon (29" / Mullet / 27,5") i SAG zawieszenia e-MTB',
    tsDesc: 'W 15 sekund dobierz idealne ciśnienie opon bezdętkowych (bar / PSI) oraz SAG amortyzatora na maraton e-MTB.',
    tsCta: 'Oblicz ciśnienie opon i SAG →',
    raTitle: 'Akademia ROUVY dla debiutantów, Wyścigi wirtualne 2027 i Puchar Firm',
    raDesc: 'Jak pojechać pierwszy wyścig wirtualny na ROUVY w 3 minuty, zimowa liga ROUVY, odznaka FINISHER 2027 za 3 etapy i Puchar Firmowy e-MTB (2–4 osoby).',
    raCta: 'Otwórz Akademię ROUVY i Puchar Firm →',
    rcFaqQ: 'Ile kilometrów przejedzie e-bike z baterią 800 Wh w górach bez extendera?',
    rcFaqA: 'W wyścigowym tempie maratonu (kolarz 80 kg + e-bike 21 kg) bateria 800 Wh wystarcza na ok. 55–68 km przy przewyższeniu 1400–1800 m, a w trybie turystycznym ECO/TOUR na 85–115 km.',
    mdFaqQ: 'Który silnik e-MTB ma w 2027 roku najlepszy stosunek mocy do wagi?',
    mdFaqA: 'Liderami są DJI Avinox M2S (150 Nm / 2,52 kg) oraz DJI Avinox M1 (120 Nm / 2,52 kg), a także Bosch CX Gen 5 (100–120 Nm / 2,80 kg) i Panasonic GXM AMXXPRO.',
    tsFaqQ: 'Jakie ciśnienie opon wybrać na maraton e-MTB (29" vs. Mullet)?',
    tsFaqA: 'Dla kolarza 80 kg na e-MTB 21 kg z oponami 2,4" tubeless zalecane ciśnienie to ok. 1,50–1,60 bar z przodu i 1,70–1,85 bar z tyłu (dla tylnego koła 27,5" ok. +0,08 bar).',
    raCard1Title: 'Akademia ROUVY: Pierwszy wyścig w 3 minuty',
    raCard1Badge: 'Zimowa liga ROUVY • FINISHER 2027',
    raCard1Steps: [
      '1. Trenażer interaktywny (Wahoo, Tacx, Elite, Zwift Hub) + aplikacja ROUVY.',
      '2. Szybka kalibracja (spindown) i dokładna waga kolarza w profilu.',
      '3. Zapisy do etapu Central Europe e-MTB Tour 2027 i wejście na start 10 min wcześniej.',
      '4. Ukończ min. 3 etapy, aby zdobyć odznakę FINISHER 2027 + dyplom 9:16 na IG Stories.'
    ],
    raCard2Title: 'Puchar Firm 2027 (Business e-MTB Cup)',
    raCard2Badge: 'Zespoły firmowe (2–4 osoby)',
    raCard2Steps: [
      'Wspólny ranking firm sumujący punkty z letnich maratonów e-MTB (Tours) i zimowych etapów ROUVY.',
      'Logo firmy w oficjalnych wynikach w 5 językach (CZ, SK, PL, DE, EN).',
      'Prosta rejestracja na fakturę B2B – świetny teambuilding dla pracowników.',
      'Kontakt: info@ceemtbtour.eu'
    ],
    raFaqs: [
      ['Jak zacząć wyścigi wirtualne na ROUVY?', 'Wystarczy trenażer smart, konto ROUVY i bezpłatna rejestracja na ceemtbtour.eu. Liga jest otwarta dla amatorów i zawodników.'],
      ['Czy do wyścigów ROUVY potrzebuję roweru elektrycznego?', 'Nie – seria wirtualna ROUVY rozgrywana jest na zwykłym rowerze na trenażerze i ma własną klasyfikację.'],
      ['Co daje ukończenie 3 etapów w wyzwaniu FINISHER 2027?', 'Cyfrową odznakę FINISHER 2027 na profilu oraz kartę/dyplom do pobrania na Instagram Stories.']
    ],
    raUpcomingTitle: 'Aktualne etapy ROUVY Virtual Series 2027'
  },
  de: {
    secHeading: 'Tech-Tools, Rechner & ROUVY Guides 2027',
    rcTitle: 'e-MTB Marathon Reichweitenrechner (ohne Range Extender) 2027',
    rcDesc: 'Berechne die reale e-Bike Reichweite in den Bergen ohne Extender. Unterstützt 400–936 Wh Akkus, eigene GPX-Tracks, Wetterdaten sowie Race- und Tour-Modus.',
    rcCta: 'Reichweitenrechner starten →',
    mdTitle: 'Motoren-Duell 2027: DJI Avinox M2S (150 Nm) vs. Bosch CX Gen 5 vs. Panasonic vs. Shimano',
    mdDesc: 'Großer Vergleich von 32 e-MTB-Antrieben 2027: Drehmoment (Nm), Spitzenleistung (W), Gewicht, Widerstand über 25 km/h und Marathon-Effizienz.',
    mdCta: '32 Motoren 1 vs. 1 vergleichen →',
    tsTitle: 'e-MTB Reifendruck- (29" / Mullet / 27,5") & Fahrwerks-SAG-Rechner',
    tsDesc: 'In 15 Sekunden den optimalen Tubeless-Reifendruck (bar / PSI) sowie Gabel- und Dämpfer-SAG für dein e-MTB berechnen.',
    tsCta: 'Reifendruck & SAG berechnen →',
    raTitle: 'ROUVY Einsteiger-Akademie, Virtuelle Rennen 2027 & Firmen-Cup',
    raDesc: 'In 3 Minuten zum ersten virtuellen ROUVY-Rennen, FINISHER 2027 Abzeichen nach 3 Etappen und Business e-MTB Cup für Firmenteams (2–4 Kollegen).',
    raCta: 'ROUVY Akademie & Firmen-Cup öffnen →',
    rcFaqQ: 'Wie weit kommt ein e-MTB mit 800-Wh-Akku in den Bergen ohne Extender?',
    rcFaqA: 'Im Race-Marathon-Tempo (80 kg Fahrer + 21 kg e-Bike) schafft ein 800-Wh-Akku ca. 55–68 km bei 1.400–1.800 Hm; im Touren-Modus ECO/TOUR rund 85–115 km.',
    mdFaqQ: 'Welcher e-MTB-Motor hat 2027 das beste Leistungsgewicht?',
    mdFaqA: 'An der Spitze liegen DJI Avinox M2S (150 Nm / 2,52 kg) und DJI Avinox M1 (120 Nm / 2,52 kg), gefolgt von Bosch Performance Line CX Gen 5 (100–120 Nm / 2,80 kg) und Panasonic GXM AMXXPRO.',
    tsFaqQ: 'Welcher Reifendruck ist optimal für e-MTB Marathons (29" vs. Mullet)?',
    tsFaqA: 'Für 80 kg Fahrer auf 21 kg e-MTB mit 2,4"-Tubeless-Reifen liegen die Idealwerte bei ca. 1,50–1,60 bar vorne und 1,70–1,85 bar hinten (+0,08 bar bei 27,5" Hinterrad).',
    raCard1Title: 'ROUVY Akademie: Dein erstes Rennen in 3 Minuten',
    raCard1Badge: 'ROUVY Winterserie • FINISHER 2027',
    raCard1Steps: [
      '1. Smart-Trainer (Wahoo, Tacx, Elite, Zwift Hub) + ROUVY App verbinden.',
      '2. Kurze Spindown-Kalibrierung & reales Körpergewicht für faire Watt/kg.',
      '3. Für eine Etappe der Central Europe e-MTB Tour 2027 anmelden und 10 Min. vor Start einrollen.',
      '4. Nach 3+ absolvierten Etappen erhältst du das FINISHER 2027 Badge + 9:16 IG-Diplom.'
    ],
    raCard2Title: 'Firmen-Cup 2027 (Business e-MTB Cup)',
    raCard2Badge: 'Firmenteams (2–4 Kollegen)',
    raCard2Steps: [
      'Kombinierte Wertung aus Sommer-Marathons (Tours) und Winter-Etappen auf ROUVY.',
      'Firmenlogo in den offiziellen Ranglisten in 5 Sprachen (CZ, SK, PL, DE, EN).',
      'Einfache B2B-Anmeldung auf Rechnung für HR, Teambuilding & Sichtbarkeit.',
      'Kontakt: info@ceemtbtour.eu'
    ],
    raFaqs: [
      ['Wie starte ich bei den virtuellen ROUVY-Rennen?', 'Du brauchst einen Smart-Trainer, die ROUVY App und eine Registrierung auf ceemtbtour.eu. Hobbyfahrer und Racer fahren gemeinsam.'],
      ['Brauche ich ein e-Bike für die ROUVY Virtual Series?', 'Nein – die ROUVY-Serie wird auf dem normalen Rennrad/MTB im Smart-Trainer gefahren und hat ein eigenes Ranking.'],
      ['Was bringt die FINISHER 2027 Challenge?', 'Nach 3 absolvierten Etappen erhältst du das digitale FINISHER 2027 Abzeichen und ein teilbares IG-Stories-Diplom.']
    ],
    raUpcomingTitle: 'Aktuelle Etappen der ROUVY Virtual Series 2027'
  },
  en: {
    secHeading: 'Pro Racing Tools, Calculators & ROUVY Guides 2027',
    rcTitle: 'e-MTB Marathon Range Calculator (No Extender) 2027',
    rcDesc: 'Calculate real mountain e-bike battery range without range extenders. Supports 400–936 Wh batteries, custom GPX tracks, live weather and Race vs. Touring pacing.',
    rcCta: 'Open Range Calculator →',
    mdTitle: 'Motor Duel 2027: DJI Avinox M2S (150 Nm) vs. Bosch CX Gen 5 vs. Panasonic vs. Shimano',
    mdDesc: 'Complete head-to-head comparison of 32 real 2027 e-MTB motors: peak torque (Nm), peak watts, weight, power-to-weight ratio, >25 km/h drag and marathon efficiency.',
    mdCta: 'Compare 32 Motors 1 vs. 1 →',
    tsTitle: 'e-MTB Tire Pressure (29" / Mullet / 27.5") & Suspension SAG Calculator',
    tsDesc: 'Dial in your exact tubeless tire pressure (bar / PSI) and fork/shock SAG in 15 seconds for dry gravel, wet roots or alpine rocky marathons.',
    tsCta: 'Calculate Tire Pressure & SAG →',
    raTitle: 'ROUVY Rookie Academy, Virtual Racing 2027 & Business e-MTB Cup',
    raDesc: '3-minute beginner guide to your first ROUVY race, unlock the digital FINISHER 2027 badge after 3 stages, and register corporate teams (2–4 colleagues).',
    raCta: 'Open ROUVY Academy & Business Cup →',
    rcFaqQ: 'How far can an 800 Wh e-MTB go in mountain marathons without an extender?',
    rcFaqA: 'At marathon race pace (80 kg rider + 21 kg e-MTB), an 800 Wh battery covers roughly 55–68 km with 1,400–1,800 m of climbing, or 85–115 km at touring ECO/TOUR pace.',
    mdFaqQ: 'Which 2027 e-MTB motor has the best torque-to-weight ratio?',
    mdFaqA: 'DJI Avinox M2S (150 Nm / 2.52 kg) and DJI Avinox M1 (120 Nm / 2.52 kg) lead the field, followed by Bosch Performance Line CX Gen 5 (100–120 Nm / 2.80 kg) and Panasonic GXM AMXXPRO.',
    tsFaqQ: 'What tire pressure should I run for an e-MTB marathon (29" vs. Mullet)?',
    tsFaqA: 'For an 80 kg rider on a 21 kg e-MTB with 2.4" tubeless tires, start around 1.50–1.60 bar (22–23 PSI) front and 1.70–1.85 bar (25–27 PSI) rear (+0.08 bar for a 27.5" rear wheel).',
    raCard1Title: 'ROUVY Rookie Academy: First Race in 3 Minutes',
    raCard1Badge: 'ROUVY Winter League • FINISHER 2027',
    raCard1Steps: [
      '1. Smart Trainer (Wahoo, Tacx, Elite, Zwift Hub) + ROUVY App.',
      '2. Quick spindown calibration & accurate rider weight for fair W/kg racing.',
      '3. Join a Central Europe e-MTB Tour 2027 stage 10 minutes before start.',
      '4. Finish 3+ stages to unlock the digital FINISHER 2027 badge + 9:16 IG diploma.'
    ],
    raCard2Title: 'Business e-MTB Cup 2027',
    raCard2Badge: 'Corporate Teams (2–4 Colleagues)',
    raCard2Steps: [
      'Combined corporate standings from summer Tours marathons + winter ROUVY stages.',
      'Company logo featured in official standings across CZ, SK, PL, DE & EN.',
      'Simple B2B invoice registration for HR, teambuilding & brand visibility.',
      'Contact: info@ceemtbtour.eu'
    ],
    raFaqs: [
      ['How do I join the ROUVY virtual race series?', 'All you need is a smart trainer, the ROUVY app, and registration at ceemtbtour.eu. Open to both beginners and competitive racers.'],
      ['Do I need an e-bike for ROUVY virtual stages?', 'No — ROUVY virtual stages are ridden on a regular road/gravel/MTB bike mounted on a smart trainer, with a separate leaderboard.'],
      ['What do I earn in the FINISHER 2027 challenge?', 'Complete 3 or more stages at any pace to unlock the digital FINISHER 2027 profile badge and a downloadable 9:16 Instagram Stories diploma.']
    ],
    raUpcomingTitle: 'Upcoming ROUVY Virtual Series 2027 Stages'
  }
};

const COLLECTIONS_SEO = {
  cs: {
    secHeading: 'TOP výběry e-MTB 2027 & Regionální kalendáře (CZ • SK • PL)',
    bestTitle: 'TOP 15 závodních e-MTB kol 2027 (bez extenderu) – Velký žebříček & Srovnání',
    bestDesc: 'Kompletní žebříček 15 nejlepších e-MTB kol sezóny 2027 pro horské maratony bez přídavného extenderu. Srovnání motorů, 700–936 Wh baterií, sériové vs. závodní hmotnosti a cen.',
    bestShort: 'TOP 15 e-MTB 2027',
    bestFaqQ: 'Jaké je nejlepší závodní e-MTB kolo pro sezónu 2027 bez extenderu?',
    bestFaqA: 'Na špici žebříčku 2027 bez extenderu dominují karbonové modely s 800 Wh baterií a pohonem DJI Avinox M2S (Megamo Reason CRB 01, Whyte Karve RSX, Canyon Spectral:ON CF LTD, Amflow PX Carbon Pro, CRUSSIS e-Full 12.12-PRO X2) a vytrvalostní Kellys THEOS RS90 s 936 Wh baterií.',
    avinoxTitle: 'Všechny e-biky s motorem DJI Avinox M2S (130–150 Nm) 2027 – Přehled & Testy',
    avinoxDesc: 'Kompletní přehled a srovnání e-MTB kol sezóny 2027 s motorem DJI Avinox M2S (až 150 Nm / 1300 W): Megamo, Whyte, Canyon, Amflow, CRUSSIS, Cube, Raymon, Rotwild, Kellys a CTM.',
    avinoxShort: 'e-Biky DJI Avinox M2S 2027',
    avinoxFaqQ: 'Která elektrokola mají v roce 2027 motor DJI Avinox M2S (150 Nm)?',
    avinoxFaqA: 'V našem katalogu pro sezónu 2027 najdete 10 reálných modelů s pohonem DJI Avinox M2S: Megamo Reason CRB 01, Whyte Karve RSX, Canyon Spectral:ON CF LTD, Amflow PX Carbon Pro, CRUSSIS e-Full 12.12-PRO X2, Cube Stereo Hybrid ONE44, Raymon Tarok Ultimate, Rotwild R.XX, Kellys THEOS AX90 a CTM SWITCH MX Pro.',
    altTitle: 'e-MTB 2027 bez DJI: Bosch CX Gen 5 (120 Nm), Panasonic 936 Wh, Dyname & Gobao',
    altDesc: 'Srovnání nejlepších alternativ k DJI Avinox pro sezónu 2027: Bosch Performance Line CX Gen 5 (Trek Rail+, Focus JAM 9), Panasonic 936 Wh (Kellys THEOS RS90), Dyname S4 Pro (Rocky Mountain) a Gobao X1P eCVT.',
    altShort: 'Bosch Gen 5 & Panasonic 936 Wh',
    altFaqQ: 'Který e-bike má v roce 2027 největší interní baterii bez extenderu?',
    altFaqA: 'Rekordmanem v katalogu je Kellys THEOS RS90 P s integrovanou baterií 936 Wh a motorem Panasonic GXM AMXXPRO (120 Nm), následovaný modely s 800 Wh baterií a pohonem Bosch CX Gen 5 (Trek Rail+ 9.8, Focus JAM 9).',
    czTitle: 'Kalendář e-MTB závodů Česko 2027 – Maratony elektrokol & ROUVY CZ',
    czDesc: 'Přehled e-bike závodů a maratonů v České republice pro sezónu 2027 (Bikemaraton Drásal, Harrachov–Jakuszyce, ROUVY Pálava a CzechTour Liberec). Termíny, GPX profily a pravidla bez extenderu.',
    czShort: '🇨🇿 Závody Česko 2027',
    czFaqQ: 'Kde se v roce 2027 v Česku jezdí závody e-MTB maratonů?',
    czFaqA: 'Českou část Central Europe e-MTB Tour 2027 tvoří klasiky Bike Maraton Harrachov – Jakuszyce a Bikemaraton Drásal (Holešov), doplněné o české virtuální etapy na ROUVY (Road Classics Pálava a CzechTour Liberec).',
    skTitle: 'Kalendář e-MTB závodů Slovensko 2027 – ŠKODA MTB maratóny & Garmin Bratislava',
    skDesc: 'Kompletní kalendář e-bike maratonů na Slovensku pro rok 2027: Svätojurský, Rajecké Teplice, Slovenský raj, Topoľčianky, Horal Vysoké Tatry, Hlohovec Poniklec a Garmin Bratislavský maratón.',
    skShort: '🇸🇰 Závody Slovensko 2027',
    skFaqQ: 'Které slovenské MTB maratony mají v roce 2027 bodovanou kategorii e-MTB?',
    skFaqA: 'Do seriálu Central Europe e-MTB Tour 2027 patří 7 špičkových slovenských maratonů: ŠKODA Svätojurský, Rajecké Teplice, Slovenský raj, Topoľčianky, Horal (Svit – Vysoké Tatry), Bike4you Hlohovec – Poniklec a GARMIN Bratislavský MTB maratón.',
    plTitle: 'Kalendář e-MTB závodů Polsko 2027 – Bike Maraton Bielawa, Wisła & Jakuszyce',
    plDesc: 'Přehled polských e-MTB maratonů v seriálu Central Europe e-MTB Tour 2027: Bike Maraton Harrachov–Jakuszyce, Bike Maraton Bielawa (Soví hory) a Silesia Bike Marathon Wisła (Slezské Beskydy).',
    plShort: '🇵🇱 Závody Polsko 2027',
    plFaqQ: 'Které polské e-bike maratony se jedou v roce 2027 v rámci Central Europe Tour?',
    plFaqA: 'Polské etapy sezóny 2027 zahrnují přeshraniční Bike Maraton Harrachov – Jakuszyce, horský Bike Maraton Bielawa v Sovích horách a Silesia Bike Marathon Wisła ve Slezských Beskydech.',
    rankCol: '#',
    bikeCol: 'Model e-MTB',
    allRacesBtn: 'Kompletní kalendář 2027'
  },
  sk: {
    secHeading: 'TOP výbery e-MTB 2027 & Regionálne kalendáre (CZ • SK • PL)',
    bestTitle: 'TOP 15 závodných e-MTB bicyklov 2027 (bez extendera) – Rebríček & Porovnanie',
    bestDesc: 'Kompletný rebríček 15 najlepších e-MTB bicyklov sezóny 2027 pre horské maratóny bez prídavného extendera. Porovnanie motorov, 700–936 Wh batérií, sériovej vs. závodnej hmotnosti a cien.',
    bestShort: 'TOP 15 e-MTB 2027',
    bestFaqQ: 'Aký je najlepší závodný e-MTB bicykel pre sezónu 2027 bez extendera?',
    bestFaqA: 'Na čele rebríčka 2027 bez extendera dominujú karbónové modely s 800 Wh batériou a pohonom DJI Avinox M2S (Megamo Reason CRB 01, Whyte Karve RSX, Canyon Spectral:ON CF LTD, Amflow PX, CRUSSIS e-Full) a vytrvalostný Kellys THEOS RS90 s 936 Wh batériou.',
    avinoxTitle: 'Všetky e-biky s motorom DJI Avinox M2S (130–150 Nm) 2027 – Prehľad & Testy',
    avinoxDesc: 'Kompletný prehľad a porovnanie e-MTB bicyklov sezóny 2027 s motorom DJI Avinox M2S (až 150 Nm / 1300 W): Megamo, Whyte, Canyon, Amflow, CRUSSIS, Cube, Raymon, Rotwild, Kellys a CTM.',
    avinoxShort: 'e-Biky DJI Avinox M2S 2027',
    avinoxFaqQ: 'Ktoré elektrobicykle majú v roku 2027 motor DJI Avinox M2S (150 Nm)?',
    avinoxFaqA: 'V katalógu 2027 nájdete 10 reálnych modelov s pohonom DJI Avinox M2S vrátane Megamo Reason CRB 01, Whyte Karve RSX, Canyon Spectral:ON CF LTD, Amflow PX Carbon Pro, CRUSSIS e-Full, Cube, Raymon, Rotwild, Kellys AX90 a CTM SWITCH MX Pro.',
    altTitle: 'e-MTB 2027 bez DJI: Bosch CX Gen 5 (120 Nm), Panasonic 936 Wh, Dyname & Gobao',
    altDesc: 'Porovnanie najlepších alternatív k DJI Avinox pre sezónu 2027: Bosch CX Gen 5 (Trek Rail+, Focus JAM 9), Panasonic 936 Wh (Kellys THEOS RS90), Dyname S4 Pro a Gobao X1P.',
    altShort: 'Bosch Gen 5 & Panasonic 936 Wh',
    altFaqQ: 'Ktorý e-bike má v roku 2027 najväčšiu internú batériu bez extendera?',
    altFaqA: 'Najväčšiu internú batériu má slovenský Kellys THEOS RS90 P s kapacitou 936 Wh a motorom Panasonic GXM AMXXPRO (120 Nm), nasledujú 800 Wh modely s pohonom Bosch CX Gen 5.',
    czTitle: 'Kalendár e-MTB pretekov Česko 2027 – Maratóny elektrobicyklov & ROUVY CZ',
    czDesc: 'Prehľad e-bike pretekov v Českej republike pre sezónu 2027 (Bikemaraton Drásal, Harrachov–Jakuszyce, ROUVY Pálava a CzechTour Liberec).',
    czShort: '🇨🇿 Preteky Česko 2027',
    czFaqQ: 'Kde sa v roku 2027 v Česku jazdia e-MTB maratóny?',
    czFaqA: 'Českú časť seriálu tvoria Bike Maraton Harrachov – Jakuszyce a Bikemaraton Drásal (Holešov), plus české ROUVY etapy Pálava a Liberec.',
    skTitle: 'Kalendár e-MTB pretekov Slovensko 2027 – ŠKODA MTB maratóny & Garmin Bratislava',
    skDesc: 'Kompletný kalendár e-bike maratónov na Slovensku 2027: Svätojurský, Rajecké Teplice, Slovenský raj, Topoľčianky, Horal Vysoké Tatry, Hlohovec Poniklec a Garmin Bratislavský maratón.',
    skShort: '🇸🇰 Preteky Slovensko 2027',
    skFaqQ: 'Ktoré slovenské MTB maratóny patria do série Central Europe e-MTB Tour 2027?',
    skFaqA: 'V roku 2027 sa na Slovensku ide 7 bodovaných etáp: Svätojurský, Rajecké Teplice, Slovenský raj, Topoľčianky, Horal (Svit – Vysoké Tatry), Bike4you Hlohovec – Poniklec a GARMIN Bratislavský MTB maratón.',
    plTitle: 'Kalendár e-MTB pretekov Poľsko 2027 – Bike Maraton Bielawa, Wisła & Jakuszyce',
    plDesc: 'Prehľad poľských e-MTB maratónov v sérii Central Europe e-MTB Tour 2027: Harrachov–Jakuszyce, Bike Maraton Bielawa a Silesia Bike Marathon Wisła.',
    plShort: '🇵🇱 Preteky Poľsko 2027',
    plFaqQ: 'Ktoré poľské e-bike maratóny sú v kalendári 2027?',
    plFaqA: 'Poľskú časť tvoria Bike Maraton Harrachov – Jakuszyce, Bike Maraton Bielawa a Silesia Bike Marathon Wisła.',
    rankCol: '#',
    bikeCol: 'Model e-MTB',
    allRacesBtn: 'Kompletný kalendár 2027'
  },
  pl: {
    secHeading: 'TOP rankingi e-MTB 2027 i Kalendarze regionalne (CZ • SK • PL)',
    bestTitle: 'TOP 15 wyścigowych rowerów e-MTB 2027 (bez extendera) – Ranking i Porównanie',
    bestDesc: 'Pełny ranking 15 najlepszych rowerów elektrycznych e-MTB 2027 na maratony górskie bez range extendera. Porównanie silników, baterii 700–936 Wh, wagi seryjnej i wyścigowej oraz cen.',
    bestShort: 'TOP 15 e-MTB 2027',
    bestFaqQ: 'Jaki jest najlepszy wyścigowy e-MTB na sezon 2027 bez range extendera?',
    bestFaqA: 'W rankingu 2027 prowadzą karbonowe e-MTB z baterią 800 Wh i silnikiem DJI Avinox M2S (Megamo Reason CRB 01, Whyte Karve RSX, Canyon Spectral:ON CF LTD, Amflow PX, CRUSSIS e-Full) oraz długodystansowy Kellys THEOS RS90 936 Wh.',
    avinoxTitle: 'Wszystkie rowery e-MTB z silnikiem DJI Avinox M2S (130–150 Nm) 2027',
    avinoxDesc: 'Kompletny przegląd i porównanie 10 rowerów elektrycznych 2027 z napędem DJI Avinox M2S (do 150 Nm / 1300 W): Megamo, Whyte, Canyon, Amflow, CRUSSIS, Cube, Raymon, Rotwild, Kellys i CTM.',
    avinoxShort: 'e-MTB DJI Avinox M2S 2027',
    avinoxFaqQ: 'Które rowery elektryczne 2027 mają silnik DJI Avinox M2S (150 Nm)?',
    avinoxFaqA: 'W naszym katalogu 2027 znajduje się 10 modeli z napędem DJI Avinox M2S: Megamo Reason CRB 01, Whyte Karve RSX, Canyon Spectral:ON CF LTD, Amflow PX Carbon Pro, CRUSSIS e-Full 12.12-PRO X2, Cube Stereo Hybrid ONE44, Raymon Tarok, Rotwild R.XX, Kellys AX90 i CTM SWITCH MX Pro.',
    altTitle: 'e-MTB 2027 bez DJI: Bosch CX Gen 5 (120 Nm), Panasonic 936 Wh, Dyname & Gobao',
    altDesc: 'Najlepsze alternatywy dla DJI Avinox w 2027 roku: Bosch Performance Line CX Gen 5 (Trek Rail+, Focus JAM 9), Panasonic 936 Wh (Kellys THEOS RS90), Dyname S4 Pro i Gobao X1P.',
    altShort: 'Bosch Gen 5 i Panasonic 936 Wh',
    altFaqQ: 'Który e-bike 2027 ma największą baterię bez range extendera?',
    altFaqA: 'Liderem pojemności jest Kellys THEOS RS90 P z baterią 936 Wh i silnikiem Panasonic GXM AMXXPRO (120 Nm), a tuż za nim 800 Wh modele na Bosch CX Gen 5.',
    czTitle: 'Kalendarz wyścigów e-MTB Czechy 2027 – Maratony e-bike i ROUVY CZ',
    czDesc: 'Zestawienie czeskich maratonów e-MTB 2027 (Bikemaraton Drásal, Harrachov–Jakuszyce) oraz wirtualnych etapów ROUVY Pálava i CzechTour Liberec.',
    czShort: '🇨🇿 Wyścigi Czechy 2027',
    czFaqQ: 'Jakie wyścigi e-MTB odbywają się w Czechach w 2027 roku?',
    czFaqA: 'Czeska część Central Europe e-MTB Tour 2027 obejmuje Bike Maraton Harrachov – Jakuszyce i Bikemaraton Drásal oraz etapy ROUVY w Czechach.',
    skTitle: 'Kalendarz wyścigów e-MTB Słowacja 2027 – ŠKODA MTB i Garmin Bratysława',
    skDesc: 'Pełny kalendarz maratonów e-MTB na Słowacji 2027: Svätojurský, Rajecké Teplice, Slovenský raj, Topoľčianky, Horal Wysokie Tatry, Hlohovec i Garmin Bratysława.',
    skShort: '🇸🇰 Wyścigi Słowacja 2027',
    skFaqQ: 'Ile maratonów e-MTB odbywa się na Słowacji w sezonie 2027?',
    skFaqA: 'W sezonie 2027 na Słowacji zaplanowano 7 punktowanych maratonów e-MTB, w tym kultowy ŠKODA Horal w Tatrach Wysokich i Slovenský raj.',
    plTitle: 'Kalendarz wyścigów e-MTB Polska 2027 – Bike Maraton Bielawa, Wisła i Jakuszyce',
    plDesc: 'Oficjalne polskie etapy maratonów e-MTB 2027 w serii Central Europe e-MTB Tour: Bike Maraton Harrachov–Jakuszyce, Bike Maraton Bielawa (Góry Sowie) oraz Silesia Bike Marathon Wisła (Beskid Śląski).',
    plShort: '🇵🇱 Wyścigi Polska 2027',
    plFaqQ: 'Gdzie odbywają się polskie wyścigi e-MTB w 2027 roku?',
    plFaqA: 'W Polsce w ramach Central Europe e-MTB Tour 2027 rozegrane zostaną 3 górskie maratony: Bike Maraton Harrachov – Jakuszyce, Bike Maraton Bielawa w Górach Sowich oraz Silesia Bike Marathon Wisła w Beskidzie Śląskim.',
    rankCol: '#',
    bikeCol: 'Model e-MTB',
    allRacesBtn: 'Pełny kalendarz 2027'
  },
  de: {
    secHeading: 'TOP e-MTB Bestenlisten 2027 & Regionale Rennkalender (CZ • SK • PL)',
    bestTitle: 'TOP 15 Race e-MTB 2027 (ohne Range Extender) – Ranking & Vergleich',
    bestDesc: 'Komplettes Ranking der 15 besten Marathon-e-MTBs 2027 ohne Range Extender. Vergleich von Motor, 700–936 Wh Akku, Serien- vs. Race-Gewicht und Preis.',
    bestShort: 'TOP 15 e-MTB 2027',
    bestFaqQ: 'Welches ist das beste Race e-MTB 2027 ohne Range Extender?',
    bestFaqA: 'An der Spitze stehen 2027 leichte Carbon-e-MTBs mit 800-Wh-Akku und DJI Avinox M2S Motor (Megamo Reason CRB 01, Whyte Karve RSX, Canyon Spectral:ON CF LTD, Amflow PX, CRUSSIS) sowie das Kellys THEOS RS90 mit 936 Wh.',
    avinoxTitle: 'Alle e-Bikes mit DJI Avinox M2S Motor (130–150 Nm) 2027 – Übersicht & Tests',
    avinoxDesc: 'Komplette Übersicht und Vergleich von 10 realen e-MTB Modellen 2027 mit DJI Avinox M2S Antrieb (bis 150 Nm / 1300 W): Megamo, Whyte, Canyon, Amflow, CRUSSIS, Cube, Raymon, Rotwild, Kellys & CTM.',
    avinoxShort: 'e-Bikes DJI Avinox M2S 2027',
    avinoxFaqQ: 'Welche e-MTBs haben 2027 den DJI Avinox M2S Motor (150 Nm)?',
    avinoxFaqA: 'Unser Katalog 2027 listet 10 reale DJI Avinox M2S Modelle: Megamo Reason CRB 01, Whyte Karve RSX, Canyon Spectral:ON CF LTD, Amflow PX Carbon Pro, CRUSSIS e-Full, Cube Stereo Hybrid ONE44, Raymon Tarok Ultimate, Rotwild R.XX, Kellys AX90 und CTM SWITCH MX Pro.',
    altTitle: 'e-MTB 2027 ohne DJI: Bosch CX Gen 5 (120 Nm), Panasonic 936 Wh, Dyname & Gobao',
    altDesc: 'Die stärksten Alternativen zum DJI Avinox 2027: Bosch Performance Line CX Gen 5 (Trek Rail+, Focus JAM 9), Panasonic 936 Wh (Kellys THEOS RS90), Dyname S4 Pro & Gobao X1P.',
    altShort: 'Bosch Gen 5 & Panasonic 936 Wh',
    altFaqQ: 'Welches e-MTB bietet 2027 den größten internen Akku ohne Extender?',
    altFaqA: 'Das Kellys THEOS RS90 P führt mit 936 Wh internem Akku und Panasonic GXM AMXXPRO Motor (120 Nm), gefolgt von 800-Wh-Modellen mit Bosch CX Gen 5.',
    czTitle: 'e-MTB Rennkalender Tschechien 2027 – Marathons & ROUVY CZ',
    czDesc: 'Alle e-MTB Marathons 2027 in Tschechien (Bikemaraton Drásal, Harrachov–Jakuszyce) sowie ROUVY Etappen Pálava und CzechTour Liberec.',
    czShort: '🇨🇿 Rennen Tschechien 2027',
    czFaqQ: 'Welche e-MTB Marathons finden 2027 in Tschechien statt?',
    czFaqA: 'Zur tschechischen Wertung gehören Bike Maraton Harrachov–Jakuszyce, Bikemaraton Drásal sowie die virtuellen ROUVY-Etappen Pálava und Liberec.',
    skTitle: 'e-MTB Rennkalender Slowakei 2027 – ŠKODA MTB Marathons & Bratislava',
    skDesc: 'Alle 7 slowakischen e-MTB Marathons 2027: Svätý Jur, Rajecké Teplice, Slovenský raj, Topoľčianky, Horal Hohe Tatra, Hlohovec und Garmin Bratislava.',
    skShort: '🇸🇰 Rennen Slowakei 2027',
    skFaqQ: 'Wie viele e-MTB Marathons gehören 2027 zur Slowakei-Serie?',
    skFaqA: 'Insgesamt 7 hochklassige Etappen in der Slowakei zählen zur Central Europe e-MTB Tour 2027, darunter der legendäre ŠKODA Horal in der Hohen Tatra.',
    plTitle: 'e-MTB Rennkalender Polen 2027 – Bike Maraton Bielawa, Wisła & Jakuszyce',
    plDesc: 'Polnische e-MTB Marathon-Etappen 2027 der Central Europe Tour: Harrachov–Jakuszyce, Bike Maraton Bielawa (Eulengebirge) und Silesia Bike Marathon Wisła.',
    plShort: '🇵🇱 Rennen Polen 2027',
    plFaqQ: 'Welche polnischen e-MTB Rennen sind Teil der Tour 2027?',
    plFaqA: 'In Polen finden 2027 Bike Maraton Harrachov–Jakuszyce, Bike Maraton Bielawa und Silesia Bike Marathon Wisła statt.',
    rankCol: '#',
    bikeCol: 'e-MTB Model',
    allRacesBtn: 'Kompletter Kalender 2027'
  },
  en: {
    secHeading: 'TOP 2027 e-MTB Rankings & Regional Race Calendars (CZ • SK • PL)',
    bestTitle: 'TOP 15 Race e-MTB Bikes 2027 (No Range Extender) – Full Ranking & Specs',
    bestDesc: 'Complete ranking of the 15 best 2027 marathon e-MTBs rated without range extenders. Compare motors, 700–936 Wh batteries, stock vs. race-tuned weight and prices.',
    bestShort: 'TOP 15 e-MTB 2027',
    bestFaqQ: 'What is the best 2027 marathon e-MTB without a range extender?',
    bestFaqA: 'Carbon 800 Wh DJI Avinox M2S models lead the 2027 rankings (Megamo Reason CRB 01, Whyte Karve RSX, Canyon Spectral:ON CF LTD, Amflow PX Carbon Pro, CRUSSIS e-Full) alongside the ultra-endurance 936 Wh Kellys THEOS RS90.',
    avinoxTitle: 'All 2027 e-MTBs with DJI Avinox M2S Motor (130–150 Nm) – Full List & Tests',
    avinoxDesc: 'Complete roundup and comparison of all 10 real 2027 e-MTBs powered by DJI Avinox M2S (up to 150 Nm / 1300 W): Megamo, Whyte, Canyon, Amflow, CRUSSIS, Cube, Raymon, Rotwild, Kellys & CTM.',
    avinoxShort: 'DJI Avinox M2S e-Bikes 2027',
    avinoxFaqQ: 'Which 2027 e-MTBs feature the DJI Avinox M2S (150 Nm) motor?',
    avinoxFaqA: 'Our 2027 catalog features 10 real DJI Avinox M2S bikes: Megamo Reason CRB 01, Whyte Karve RSX, Canyon Spectral:ON CF LTD, Amflow PX Carbon Pro, CRUSSIS e-Full 12.12-PRO X2, Cube Stereo Hybrid ONE44, Raymon Tarok Ultimate, Rotwild R.XX, Kellys THEOS AX90 and CTM SWITCH MX Pro.',
    altTitle: '2027 e-MTBs Beyond DJI: Bosch CX Gen 5 (120 Nm), Panasonic 936 Wh, Dyname & Gobao',
    altDesc: 'Top non-DJI 2027 e-MTB marathon contenders: Bosch Performance Line CX Gen 5 (Trek Rail+, Focus JAM 9), Panasonic 936 Wh (Kellys THEOS RS90), Dyname S4 Pro & Gobao X1P.',
    altShort: 'Bosch Gen 5 & Panasonic 936 Wh',
    altFaqQ: 'Which 2027 e-MTB has the largest internal battery without an extender?',
    altFaqA: 'The Kellys THEOS RS90 P leads with a massive 936 Wh internal battery and Panasonic GXM AMXXPRO (120 Nm) drive unit, followed by 800 Wh Bosch CX Gen 5 race builds.',
    czTitle: 'Czech Republic e-MTB Race Calendar 2027 – Marathons & ROUVY CZ',
    czDesc: '2027 e-MTB marathons in Czechia (Bikemaraton Drásal, Harrachov–Jakuszyce) plus ROUVY Czech stages Pálava and CzechTour Liberec.',
    czShort: '🇨🇿 Races Czechia 2027',
    czFaqQ: 'Which e-MTB races take place in the Czech Republic in 2027?',
    czFaqA: 'Czech rounds include Bike Maraton Harrachov–Jakuszyce and Bikemaraton Drásal (Holešov), plus ROUVY virtual stages on Pálava and CzechTour Liberec.',
    skTitle: 'Slovakia e-MTB Race Calendar 2027 – ŠKODA MTB Marathons & Bratislava',
    skDesc: 'All 7 Slovak e-MTB marathon stages in 2027: Svätý Jur, Rajecké Teplice, Slovenský raj, Topoľčianky, Horal High Tatras, Hlohovec and Garmin Bratislava.',
    skShort: '🇸🇰 Races Slovakia 2027',
    skFaqQ: 'How many Slovak marathons are part of Central Europe e-MTB Tour 2027?',
    skFaqA: 'Seven premier Slovak mountain bike marathons score points in the 2027 series, highlighted by ŠKODA Horal in the High Tatras and Slovenský raj.',
    plTitle: 'Poland e-MTB Race Calendar 2027 – Bike Maraton Bielawa, Wisła & Jakuszyce',
    plDesc: 'Polish e-MTB marathon stages of Central Europe e-MTB Tour 2027: Harrachov–Jakuszyce, Bike Maraton Bielawa (Owl Mountains) and Silesia Bike Marathon Wisła.',
    plShort: '🇵🇱 Races Poland 2027',
    plFaqQ: 'Which Polish e-MTB marathons are in the 2027 calendar?',
    plFaqA: 'Poland hosts 3 mountain marathon stages in 2027: Bike Maraton Harrachov–Jakuszyce, Bike Maraton Bielawa and Silesia Bike Marathon Wisła.',
    rankCol: '#',
    bikeCol: 'e-MTB Model',
    allRacesBtn: 'Full 2027 Calendar'
  }
};

const TOP_MOTORS_TABLE = [
  { name: 'DJI Avinox M2S (Race)', nm: 150, w: 1300, kg: '2.52', over25: '9.4/10', eff: '9.1/10' },
  { name: 'Gobao X1P (eCVT Gearbox)', nm: 150, w: 1000, kg: '3.80', over25: '8.7/10', eff: '8.8/10' },
  { name: 'DJI Avinox M1 (Boost)', nm: 120, w: 1000, kg: '2.52', over25: '9.2/10', eff: '9.2/10' },
  { name: 'Bosch Performance CX Gen 5 (Update)', nm: 120, w: 750, kg: '2.80', over25: '8.8/10', eff: '9.4/10' },
  { name: 'Panasonic GXM AMXXPRO', nm: 120, w: 750, kg: '2.95', over25: '8.6/10', eff: '9.1/10' },
  { name: 'Specialized 3.1 S-Works', nm: 111, w: 720, kg: '2.88', over25: '8.9/10', eff: '8.9/10' },
  { name: 'Dyname S4 Pro (Rocky Mountain)', nm: 110, w: 700, kg: '3.00', over25: '8.8/10', eff: '8.8/10' },
  { name: 'Bosch CX-R Race Gen 5', nm: 100, w: 750, kg: '2.70', over25: '8.8/10', eff: '9.0/10' },
  { name: 'Brose Drive S Mag / 3 Peak', nm: 95, w: 660, kg: '2.90', over25: '9.0/10', eff: '8.6/10' },
  { name: 'Shimano EP801 / EP810', nm: 85, w: 600, kg: '2.70', over25: '8.6/10', eff: '8.8/10' },
  { name: 'Yamaha PW-X3 / SyncDrive Pro 2', nm: 85, w: 600, kg: '2.75', over25: '8.3/10', eff: '8.7/10' },
  { name: 'Pinion MGU E1.12 (Motor+Gearbox)', nm: 85, w: 600, kg: '4.10', over25: '8.4/10', eff: '8.5/10' },
  { name: 'TQ-HPR60 (Light e-MTB)', nm: 60, w: 350, kg: '1.92', over25: '9.7/10', eff: '9.5/10' },
  { name: 'Bosch Performance Line SX', nm: 60, w: 600, kg: '2.00', over25: '9.3/10', eff: '9.3/10' },
  { name: 'Fazua Ride 60', nm: 60, w: 450, kg: '1.96', over25: '9.5/10', eff: '9.2/10' }
];

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function escapeXml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function slugify(str) {
  return String(str || '')
    .replace(/[łŁ]/g, 'l')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '') || 'item';
}

function safeHttpUrl(url) {
  const s = String(url || '').trim();
  if (/^https?:\/\/[^\s"'<>]+$/i.test(s)) return s;
  return '';
}

function extractYoutubeId(url) {
  const s = String(url || '').trim();
  if (!s) return '';
  const m = s.match(/(?:youtube\.com\/(?:watch\?v=|shorts\/|embed\/|live\/)|youtu\.be\/)([A-Za-z0-9_-]{11})/);
  return m ? m[1] : '';
}

function extractJsArrayFromHtml(html, varPattern) {
  const match = html.match(varPattern);
  if (!match) return [];
  const startIdx = match.index + match[0].length - 1;
  let depth = 0;
  let inSingle = false;
  let inDouble = false;
  let inTemplate = false;
  let escaped = false;
  let endIdx = -1;

  for (let i = startIdx; i < html.length; i++) {
    const ch = html[i];
    if (escaped) { escaped = false; continue; }
    if (inSingle) {
      if (ch === '\\') escaped = true;
      else if (ch === "'") inSingle = false;
      continue;
    }
    if (inDouble) {
      if (ch === '\\') escaped = true;
      else if (ch === '"') inDouble = false;
      continue;
    }
    if (inTemplate) {
      if (ch === '\\') escaped = true;
      else if (ch === '`') inTemplate = false;
      continue;
    }
    if (ch === "'") { inSingle = true; continue; }
    if (ch === '"') { inDouble = true; continue; }
    if (ch === '`') { inTemplate = true; continue; }
    if (ch === '/' && html[i + 1] === '/') {
      const nl = html.indexOf('\n', i);
      i = nl === -1 ? html.length : nl;
      continue;
    }
    if (ch === '/' && html[i + 1] === '*') {
      const endC = html.indexOf('*/', i + 2);
      i = endC === -1 ? html.length : endC + 1;
      continue;
    }
    if (ch === '[') depth++;
    else if (ch === ']') {
      depth--;
      if (depth === 0) { endIdx = i; break; }
    }
  }
  if (endIdx === -1) return [];
  const literal = html.slice(startIdx, endIdx + 1);
  return vm.runInNewContext(`(${literal})`, {}, { timeout: 2000 });
}

function loadSourceData() {
  if (DATA_FILE && fs.existsSync(DATA_FILE)) {
    const json = JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));
    console.log(`[SEO] Loaded custom JSON backup: ${DATA_FILE}`);
    return {
      emtbModels: Array.isArray(json.emtbModels) ? json.emtbModels : [],
      calendar: Array.isArray(json.calendar) ? json.calendar : [],
      newsItems: Array.isArray(json.newsItems) ? json.newsItems : []
    };
  }
  const appJsPath = path.join(REPO_ROOT, 'src', 'app.js');
  const sourceText = fs.existsSync(appJsPath)
    ? fs.readFileSync(appJsPath, 'utf8')
    : fs.readFileSync(INDEX_PATH, 'utf8');
  const emtbModels = extractJsArrayFromHtml(sourceText, /const\s+defaultEmtbModels\s*=\s*\[/);
  const calendar = extractJsArrayFromHtml(sourceText, /let\s+defaultCalendar\s*=\s*\[/);
  const newsItems = extractJsArrayFromHtml(sourceText, /const\s+defaultNewsItems\s*=\s*\[/);
  console.log(`[SEO] Extracted default data: ${emtbModels.length} e-MTB models, ${calendar.length} calendar races, ${newsItems.length} news items.`);
  return { emtbModels, calendar, newsItems };
}

function writeFileEnsureDir(filePath, content) {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, content, 'utf8');
}

function extractBikeImages(bikes, seoRoot) {
  const imgDir = path.join(seoRoot, 'img');
  fs.mkdirSync(imgDir, { recursive: true });
  let count = 0;
  for (const b of bikes) {
    const raw = String(b.mainImageUrl || '').trim();
    const m = raw.match(/^data:image\/(webp|png|jpeg|jpg);base64,(.+)$/i);
    if (m) {
      const ext = m[1].toLowerCase() === 'jpeg' ? 'jpg' : m[1].toLowerCase();
      const fileName = `${b.slug}.${ext}`;
      const absPath = path.join(imgDir, fileName);
      fs.writeFileSync(absPath, Buffer.from(m[2], 'base64'));
      b.publicImgFile = fileName;
      b.publicImgUrl = `${SITE_URL}/seo/img/${fileName}`;
      count++;
    } else if (/^https?:\/\//i.test(raw)) {
      b.publicImgFile = '';
      b.publicImgUrl = raw;
    } else {
      b.publicImgFile = '';
      b.publicImgUrl = `${SITE_URL}/og-cover.jpg`;
    }
  }
  console.log(`[SEO] Extracted ${count} static e-MTB showcase images into seo/img/`);
}

function normalizeBikes(rawBikes) {
  const usedSlugs = new Set();
  return (rawBikes || [])
    .filter(b => b && b.published !== false)
    .map(b => {
      const brand = String(b.brand || '').trim();
      const model = String(b.model || '').trim();
      let slug = slugify(String(b.slug || `${brand}-${model}`).trim());
      if (usedSlugs.has(slug)) slug = `${slug}-${usedSlugs.size + 1}`;
      usedSlugs.add(slug);
      const score = Number(b.scoreOverall || (
        (Number(b.scoreClimbing || 8.5) + Number(b.scoreHandling || 8.5) + Number(b.scoreOver25 || 8.5) + Number(b.scoreRaceRange || 8.5)) / 4
      )).toFixed(1);
      return {
        ...b,
        brand,
        model,
        fullName: `${brand} ${model}`.trim(),
        slug,
        scoreOverallNum: Number(score),
        scoreOverallStr: score,
        motorNm: Number(b.motorNm || 0),
        motorW: Number(b.motorW || 0),
        batteryWh: Number(b.batteryWh || 0),
        weightKg: Number(b.weightKg || 0),
        raceTargetWeightKg: Number(b.raceTargetWeightKg || 0),
        travelFrontMm: Number(b.travelFrontMm || 0),
        travelRearMm: Number(b.travelRearMm || 0),
        priceCzk: Number(b.priceCzk || 0),
        priceEur: Number(b.priceEur || 0),
        pros: Array.isArray(b.pros) ? b.pros.filter(Boolean) : [],
        cons: Array.isArray(b.cons) ? b.cons.filter(Boolean) : [],
        manufacturerUrl: safeHttpUrl(b.manufacturerUrl),
        bestDealUrl: safeHttpUrl(b.bestDealUrl)
      };
    })
    .sort((a, b) => b.scoreOverallNum - a.scoreOverallNum);
}

function normalizeCalendar(rawCal) {
  const usedSlugs = new Set();
  const makeRaceSlug = (r) => {
    const base = slugify(`${r.isVirtual ? 'rouvy-' : ''}${r.name}-${String(r.date || '2027').slice(0, 4)}`).slice(0, 68);
    let slug = base;
    let i = 2;
    while (usedSlugs.has(slug)) { slug = `${base}-${i++}`; }
    usedSlugs.add(slug);
    return slug;
  };
  const list = (rawCal || []).filter(r => r && r.name).map(r => {
    const isVirtual = Boolean(r.isVirtual || /rouvy|virtual/i.test(`${r.params || ''} ${r.name || ''} ${r.type || ''}`));
    return {
      ...r,
      id: String(r.id || slugify(r.name)),
      isVirtual,
      date: String(r.date || '2027-01-01'),
      website: safeHttpUrl(r.website),
      youtubeUrl: safeHttpUrl(r.youtubeUrl)
    };
  });
  const tours = list
    .filter(r => !r.isVirtual)
    .sort((a, b) => a.date.localeCompare(b.date))
    .map((r, i) => ({ ...r, stageNum: i + 1, slug: makeRaceSlug(r) }));
  const virtuals = list
    .filter(r => r.isVirtual)
    .sort((a, b) => a.date.localeCompare(b.date))
    .map((r, i) => ({ ...r, stageNum: i + 1, slug: makeRaceSlug(r) }));
  return { tours, virtuals, all: [...virtuals, ...tours] };
}

function normalizeNews(rawNews) {
  const usedSlugs = new Set();
  return (rawNews || [])
    .filter(n => n && n.published !== false && n.title)
    .map(n => {
      const base = slugify(n.title).slice(0, 64);
      let slug = base;
      let i = 2;
      while (usedSlugs.has(slug)) { slug = `${base}-${i++}`; }
      usedSlugs.add(slug);
      const ytId = extractYoutubeId(n.youtubeUrl);
      return {
        ...n,
        id: String(n.id || slug),
        slug,
        date: String(n.date || '2026-12-01'),
        title: String(n.title).trim(),
        content: String(n.content || '').trim(),
        location: String(n.location || '').trim(),
        youtubeUrl: safeHttpUrl(n.youtubeUrl),
        youtubeId: ytId,
        thumbUrl: ytId ? `https://i.ytimg.com/vi/${ytId}/hqdefault.jpg` : `${SITE_URL}/og-cover.jpg`,
        linkUrl: safeHttpUrl(n.linkUrl)
      };
    })
    .sort((a, b) => b.date.localeCompare(a.date));
}

function formatPrice(bike, lang) {
  const czk = bike.priceCzk > 0 ? `${bike.priceCzk.toLocaleString('cs-CZ')} Kč` : '';
  const eur = bike.priceEur > 0 ? `€${bike.priceEur.toLocaleString('en-US')}` : '';
  if (lang === 'cs') return [czk, eur].filter(Boolean).join(' / ') || '—';
  return [eur, czk].filter(Boolean).join(' / ') || '—';
}

function buildAppHref(relToRoot, lang, hashPath) {
  const langQuery = lang === 'cs' ? '' : `?lang=${lang}`;
  const cleanHash = hashPath.startsWith('#') ? hashPath : `#${hashPath}`;
  return `${relToRoot}index.html${langQuery}${cleanHash}`;
}

function buildHreflangTags(pathSuffix) {
  const lines = LANGS.map(l => `  <link rel="alternate" hreflang="${l}" href="${SITE_URL}/seo/${l}/${pathSuffix}">`);
  lines.push(`  <link rel="alternate" hreflang="x-default" href="${SITE_URL}/seo/en/${pathSuffix}">`);
  return lines.join('\n');
}

function buildLangSwitcher(currentLang, pathSuffix, depthToSeoDir) {
  return LANGS.map(l => {
    const active = l === currentLang;
    const href = `${depthToSeoDir}${l}/${pathSuffix}`;
    return `<a href="${href}" class="lang-pill${active ? ' active' : ''}" hreflang="${l}">${LANG_NAMES[l]}</a>`;
  }).join('');
}

function makeBreadcrumbLd(items) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((it, idx) => ({
      '@type': 'ListItem',
      position: idx + 1,
      name: it.name,
      item: it.url
    }))
  };
}

const SAME_AS_URLS = [
  'https://www.youtube.com/channel/UCRc7XGw_Ud5-9lDuabAEXrA',
  'https://www.youtube.com/channel/UCtUrRfkMjJ7G-n_-SQPWbmw',
  'https://www.strava.com/clubs/ceemtbtour',
  'https://www.facebook.com/ceemtbtour/'
];

function makeVideoObjectLd({ name, description, ytId, date, today, brand }) {
  const safeDate = (date && /^\d{4}-\d{2}-\d{2}$/.test(date) && date <= today) ? date : today;
  return {
    '@context': 'https://schema.org',
    '@type': 'VideoObject',
    name,
    description,
    thumbnailUrl: [
      `https://i.ytimg.com/vi/${ytId}/maxresdefault.jpg`,
      `https://i.ytimg.com/vi/${ytId}/hqdefault.jpg`
    ],
    uploadDate: `${safeDate}T12:00:00+01:00`,
    contentUrl: `https://www.youtube.com/watch?v=${ytId}`,
    embedUrl: `https://www.youtube-nocookie.com/embed/${ytId}`,
    publisher: {
      '@type': 'Organization',
      name: brand,
      logo: {
        '@type': 'ImageObject',
        url: `${SITE_URL}/favicon-192x192.png`
      }
    }
  };
}

/**
 * Curated high-intent 1 vs. 1 matchups:
 *  - Ensures top models battle each other
 *  - Ensures cross-motor duels (DJI Avinox vs Bosch CX Gen 5 vs Panasonic 936 Wh vs Dyname vs Gobao)
 *  - Ensures every bike in the catalog appears in at least 2 comparisons
 *  - Caps at 28 pairs (140 static pages across 5 languages) to stay authoritative & zero-spam
 */
function buildComparePairs(bikes) {
  const MAX_PAIRS = 28;
  const pairs = [];
  const seen = new Set();
  const countBySlug = new Map(bikes.map(b => [b.slug, 0]));

  const addPair = (a, b) => {
    if (!a || !b || a.slug === b.slug) return false;
    const key = [a.slug, b.slug].sort().join('|');
    if (seen.has(key) || pairs.length >= MAX_PAIRS) return false;
    seen.add(key);
    pairs.push([a, b]);
    countBySlug.set(a.slug, (countBySlug.get(a.slug) || 0) + 1);
    countBySlug.set(b.slug, (countBySlug.get(b.slug) || 0) + 1);
    return true;
  };

  // 1) Top 6 flagship cross-brand battles
  const top6 = bikes.slice(0, Math.min(6, bikes.length));
  for (let i = 0; i < top6.length; i++) {
    for (let j = i + 1; j < top6.length; j++) {
      if (top6[i].brand !== top6[j].brand) addPair(top6[i], top6[j]);
    }
  }

  // 2) Cross-motor marquee duels (non-Avinox bikes vs top Avinox bikes)
  const isAvinox = (b) => /avinox/i.test(String(b.motorName || ''));
  const avinoxLeaders = bikes.filter(isAvinox).slice(0, 4);
  const nonAvinox = bikes.filter(b => !isAvinox(b));
  for (const nb of nonAvinox) {
    for (const av of avinoxLeaders.slice(0, 2)) {
      addPair(nb, av);
    }
  }

  // 3) Guarantee every single bike has at least 2 matchups with closest peers
  for (const b of bikes) {
    const peers = bikes
      .filter(x => x.slug !== b.slug)
      .sort((x, y) => {
        const brandPenaltyX = x.brand === b.brand ? 1 : 0;
        const brandPenaltyY = y.brand === b.brand ? 1 : 0;
        if (brandPenaltyX !== brandPenaltyY) return brandPenaltyX - brandPenaltyY;
        return Math.abs(x.scoreOverallNum - b.scoreOverallNum) - Math.abs(y.scoreOverallNum - b.scoreOverallNum);
      });
    for (const peer of peers) {
      if ((countBySlug.get(b.slug) || 0) >= 2) break;
      addPair(b, peer);
    }
  }

  return pairs;
}

const SHARED_CSS = `
:root{--bg:#090C10;--card:#12161F;--border:rgba(255,255,255,.09);--yellow:#FACC15;--cyan:#38BDF8;--green:#22C55E;--text:#F8FAFC;--muted:#94A3B8;--dim:#64748B}
*{box-sizing:border-box}
html,body{margin:0;padding:0;background:var(--bg);color:var(--text);font-family:Inter,system-ui,-apple-system,Segoe UI,Roboto,sans-serif;line-height:1.55;-webkit-font-smoothing:antialiased}
a{color:inherit;text-decoration:none}
.wrap{max-width:1080px;margin:0 auto;padding:0 18px}
header{position:sticky;top:0;z-index:20;background:rgba(9,12,16,.92);backdrop-filter:blur(10px);border-bottom:1px solid var(--border)}
.nav{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:12px 0;flex-wrap:wrap}
.brand{display:flex;flex-direction:column;gap:2px}
.brand-title{font-weight:900;letter-spacing:.03em;text-transform:uppercase;font-size:15px;color:#fff}
.brand-title span{color:var(--yellow)}
.brand-sub{font-size:11px;color:var(--muted)}
.nav-right{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
.langs{display:inline-flex;gap:4px;background:var(--card);padding:3px;border-radius:10px;border:1px solid var(--border)}
.lang-pill{font-size:11px;font-weight:800;padding:4px 8px;border-radius:7px;color:var(--muted)}
.lang-pill:hover{color:#fff}
.lang-pill.active{background:var(--yellow);color:#090C10}
.btn{display:inline-flex;align-items:center;gap:8px;padding:10px 16px;border-radius:11px;font-weight:800;font-size:13px;transition:transform .12s ease,opacity .12s ease}
.btn:hover{transform:translateY(-1px)}
.btn-primary{background:var(--yellow);color:#090C10}
.btn-cyan{background:rgba(56,189,248,.14);color:var(--cyan);border:1px solid rgba(56,189,248,.35)}
.btn-ghost{background:var(--card);color:var(--text);border:1px solid var(--border)}
main{padding:28px 0 48px}
.hero{background:linear-gradient(135deg,#12161F 0%,#0B1018 100%);border:1px solid var(--border);border-top:3px solid var(--yellow);border-radius:16px;padding:24px;margin-bottom:24px}
.hero-virtual{border-top-color:var(--cyan)}
.eyebrow{display:inline-flex;align-items:center;gap:6px;font-size:11px;font-weight:800;letter-spacing:.08em;text-transform:uppercase;color:var(--yellow);background:rgba(250,204,21,.1);border:1px solid rgba(250,204,21,.25);padding:4px 10px;border-radius:999px;margin-bottom:10px}
.eyebrow.cyan{color:var(--cyan);background:rgba(56,189,248,.1);border-color:rgba(56,189,248,.28)}
.eyebrow.green{color:var(--green);background:rgba(34,197,94,.1);border-color:rgba(34,197,94,.28)}
h1{margin:0 0 10px;font-size:clamp(24px,4vw,38px);line-height:1.12;font-weight:900;letter-spacing:-.01em}
h2{margin:28px 0 14px;font-size:20px;font-weight:900;letter-spacing:.01em;text-transform:uppercase}
p.lead{margin:0 0 18px;color:var(--muted);font-size:15px;max-width:74ch}
.cta-row{display:flex;flex-wrap:wrap;gap:10px;margin-top:16px}
.grid{display:grid;gap:14px}
.grid-2{grid-template-columns:repeat(auto-fit,minmax(280px,1fr))}
.grid-3{grid-template-columns:repeat(auto-fit,minmax(260px,1fr))}
.grid-4{grid-template-columns:repeat(auto-fit,minmax(170px,1fr))}
.card{background:var(--card);border:1px solid var(--border);border-radius:14px;padding:18px;display:flex;flex-direction:column;gap:10px}
.card:hover{border-color:rgba(255,255,255,.18)}
.card-tour{border-left:4px solid var(--yellow)}
.card-virtual{border-left:4px solid var(--cyan)}
.bike-thumb{width:100%;aspect-ratio:16/10;object-fit:contain;background:radial-gradient(circle at 50% 55%,rgba(250,204,21,.12),rgba(9,12,16,.95) 70%);border-radius:11px;border:1px solid var(--border);padding:8px}
.bike-hero-img{width:100%;max-height:360px;object-fit:contain;background:radial-gradient(circle at 50% 55%,rgba(250,204,21,.14),rgba(9,12,16,.95) 72%);border-radius:14px;border:1px solid var(--border);padding:14px;margin:14px 0 6px}
.video-thumb{width:100%;aspect-ratio:16/9;object-fit:cover;border-radius:12px;border:1px solid var(--border)}
.video-frame{position:relative;width:100%;aspect-ratio:16/9;border-radius:12px;overflow:hidden;border:1px solid var(--border);background:#000}
.video-frame iframe{position:absolute;inset:0;width:100%;height:100%;border:0}
.kpi-label{font-size:11px;text-transform:uppercase;letter-spacing:.07em;color:var(--dim);font-weight:700}
.kpi-val{font-size:20px;font-weight:900;font-variant-numeric:tabular-nums;color:#fff}
.kpi-val.yellow{color:var(--yellow)}
.kpi-val.cyan{color:var(--cyan)}
.kpi-val.green{color:var(--green)}
.score-pill{display:inline-flex;align-items:center;justify-content:center;padding:4px 10px;border-radius:9px;background:rgba(250,204,21,.15);border:1px solid rgba(250,204,21,.4);color:var(--yellow);font-weight:900;font-size:14px;font-variant-numeric:tabular-nums;flex-shrink:0}
.bar-row{display:flex;flex-direction:column;gap:5px}
.bar-top{display:flex;justify-content:space-between;font-size:12px;color:var(--muted);font-weight:700}
.bar-track{height:7px;background:#090C10;border-radius:999px;overflow:hidden;border:1px solid var(--border)}
.bar-fill{height:100%;background:linear-gradient(90deg,var(--cyan),var(--yellow));border-radius:999px}
.table-wrap{overflow-x:auto;border-radius:14px;border:1px solid var(--border)}
table{width:100%;border-collapse:collapse;background:var(--card);font-size:13px}
th,td{padding:11px 14px;border-bottom:1px solid var(--border);text-align:left}
th{background:rgba(255,255,255,.03);color:var(--muted);font-size:11px;text-transform:uppercase;letter-spacing:.06em;font-weight:800}
tr:last-child td{border-bottom:none}
.win{color:var(--green);font-weight:900}
ul.clean{margin:0;padding-left:18px;color:var(--muted);font-size:14px}
ul.clean li{margin-bottom:6px}
.tag{display:inline-block;font-size:11px;font-weight:800;padding:3px 8px;border-radius:6px;background:rgba(255,255,255,.06);color:var(--muted)}
footer{border-top:1px solid var(--border);padding:24px 0 36px;color:var(--dim);font-size:12px}
.breadcrumbs{font-size:12px;color:var(--dim);margin-bottom:14px;display:flex;gap:8px;flex-wrap:wrap}
.breadcrumbs a:hover{color:var(--yellow)}
@media(max-width:600px){.hero{padding:18px}th,td{padding:9px 10px}}
`;

function renderPageShell({ lang, title, description, canonicalPath, pathSuffix, depthToSeoDir, relToRoot, ogImage, ogType, jsonLdObjects, bodyHtml }) {
  const L = I18N[lang];
  const canonicalUrl = `${SITE_URL}${canonicalPath}`;
  const ogImg = ogImage || `${SITE_URL}/og-cover.jpg`;
  const jsonLdScripts = (jsonLdObjects || [])
    .map(obj => `  <script type="application/ld+json">${JSON.stringify(obj).replace(/</g, '\\u003c')}</script>`)
    .join('\n');

  const gaSnippet = /^G-[A-Z0-9]{4,}$/i.test(GA_ID)
    ? `  <script>window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}var _gaG=false;try{var _cc=JSON.parse(localStorage.getItem('ce_emtb_cookie_consent_v1')||'null');_gaG=!!(_cc&&_cc.analytics);}catch(e){}gtag('consent','default',{functionality_storage:'granted',security_storage:'granted',analytics_storage:_gaG?'granted':'denied',ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied'});gtag('js',new Date());gtag('config','${escapeHtml(GA_ID)}',{anonymize_ip:true,allow_google_signals:false,allow_ad_personalization_signals:false});</script>\n  <script async src="https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(GA_ID)}"></script>\n`
    : '';

  return `<!DOCTYPE html>
<html lang="${lang}">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${escapeHtml(title)}</title>
  <meta name="description" content="${escapeHtml(description)}">
  <meta name="robots" content="index, follow, max-image-preview:large">
  <link rel="canonical" href="${escapeHtml(canonicalUrl)}">
  <link rel="icon" href="/favicon.ico" sizes="48x48">
  <link rel="icon" type="image/png" sizes="96x96" href="${escapeHtml(`${SITE_URL}/favicon-96x96.png`)}">
  <link rel="icon" type="image/png" sizes="48x48" href="${escapeHtml(`${SITE_URL}/favicon-48x48.png`)}">
  <link rel="icon" type="image/svg+xml" href="${escapeHtml(`${SITE_URL}/favicon.svg`)}">
  <link rel="apple-touch-icon" sizes="180x180" href="${escapeHtml(`${SITE_URL}/apple-touch-icon.png`)}">
${buildHreflangTags(pathSuffix)}
  <meta property="og:type" content="${escapeHtml(ogType || 'website')}">
  <meta property="og:site_name" content="${escapeHtml(L.brand)}">
  <meta property="og:locale" content="${LOCALE_MAP[lang]}">
  <meta property="og:title" content="${escapeHtml(title)}">
  <meta property="og:description" content="${escapeHtml(description)}">
  <meta property="og:url" content="${escapeHtml(canonicalUrl)}">
  <meta property="og:image" content="${escapeHtml(ogImg)}">
  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:title" content="${escapeHtml(title)}">
  <meta name="twitter:description" content="${escapeHtml(description)}">
  <meta name="twitter:image" content="${escapeHtml(ogImg)}">
${jsonLdScripts}
  <style>${SHARED_CSS}</style>
${gaSnippet}</head>
<body>
  <header>
    <div class="wrap nav">
      <a class="brand" href="${depthToSeoDir}${lang}/index.html">
        <span class="brand-title">⚡ CENTRAL EUROPE <span>e-MTB TOUR 2027</span></span>
        <span class="brand-sub">${escapeHtml(L.subtitle)}</span>
      </a>
      <div class="nav-right">
        <nav class="langs" aria-label="Language switcher">${buildLangSwitcher(lang, pathSuffix, depthToSeoDir)}</nav>
        <a class="btn btn-primary" href="${escapeHtml(buildAppHref(relToRoot, lang, '#/news'))}">${escapeHtml(L.openApp)} →</a>
      </div>
    </div>
  </header>
  <main class="wrap">
${bodyHtml}
  </main>
  <footer>
    <div class="wrap" style="display:flex;justify-content:space-between;gap:12px;flex-wrap:wrap">
      <div>© 2027 ${escapeHtml(L.brand)} • info@ceemtbtour.eu • <a href="${SAME_AS_URLS[0]}" target="_blank" rel="noopener noreferrer me" style="color:var(--yellow);font-weight:700">YouTube</a> • <a href="${SAME_AS_URLS[2]}" target="_blank" rel="noopener noreferrer me" style="color:#fb923c;font-weight:700">Strava Club</a> • <a href="${SAME_AS_URLS[3]}" target="_blank" rel="noopener noreferrer me" style="color:#60a5fa;font-weight:700">Facebook</a></div>
      <div>${escapeHtml(L.footerNote)}</div>
    </div>
  </footer>
</body>
</html>
`;
}

function generateAll() {
  const raw = loadSourceData();
  const bikes = normalizeBikes(raw.emtbModels);
  const cal = normalizeCalendar(raw.calendar);
  const news = normalizeNews(raw.newsItems);
  const comparePairs = buildComparePairs(bikes);
  const today = new Date().toISOString().slice(0, 10);

  // Clean previous generated seo/ dir so removed items do not leave stale files
  const seoRoot = path.join(REPO_ROOT, 'seo');
  if (fs.existsSync(seoRoot)) {
    fs.rmSync(seoRoot, { recursive: true, force: true });
  }

  // Extract real bike images into seo/img/
  extractBikeImages(bikes, seoRoot);

  let totalFiles = 0;

  for (const lang of LANGS) {
    const L = I18N[lang];
    const TL = TOOLS_SEO[lang];
    const CL = COLLECTIONS_SEO[lang];
    const hubUrl = `${SITE_URL}/seo/${lang}/index.html`;
    const calUrl = `${SITE_URL}/seo/${lang}/calendar-2027.html`;

    // -------------------------------------------------------------------------
    // 1) Language Hub: seo/{lang}/index.html
    // -------------------------------------------------------------------------
    const hubJsonLd = [
      {
        '@context': 'https://schema.org',
        '@type': 'SportsOrganization',
        name: L.brand,
        url: hubUrl,
        logo: `${SITE_URL}/favicon-192x192.png`,
        sport: 'Mountain Biking / e-MTB Marathon & Virtual Cycling (ROUVY)',
        email: 'info@ceemtbtour.eu',
        areaServed: ['CZ', 'SK', 'PL', 'DE'],
        sameAs: SAME_AS_URLS
      }
    ];

    const hubBody = `
    <section class="hero">
      <span class="eyebrow">Pro Racing Series 2027 • CZ / SK / PL / DE + ROUVY</span>
      <h1>${escapeHtml(L.hubTitle)}</h1>
      <p class="lead">${escapeHtml(L.hubDesc)}</p>
      <div class="cta-row">
        <a class="btn btn-primary" href="${escapeHtml(buildAppHref('../../', lang, '#/news'))}">${escapeHtml(L.openApp)} →</a>
        <a class="btn btn-cyan" href="rouvy-academy-business-cup.html">${escapeHtml(TL.raCta)}</a>
        <a class="btn btn-ghost" href="calendar-2027.html">${escapeHtml(L.calendarHeading)} (${cal.all.length})</a>
        <a class="btn btn-ghost" href="best-emtb-2027.html">${escapeHtml(CL.bestShort)}</a>
        <a class="btn btn-ghost" href="motors/dji-avinox-m2s-ebikes-2027.html">${escapeHtml(CL.avinoxShort)}</a>
      </div>
    </section>

    <h2>${escapeHtml(CL.secHeading)}</h2>
    <div class="grid grid-3" style="margin-bottom:10px">
      <a class="card card-tour" href="best-emtb-2027.html">
        <span class="eyebrow" style="margin-bottom:2px">TOP ${bikes.length} • No Extender</span>
        <strong style="font-size:15px">${escapeHtml(CL.bestShort)}</strong>
        <span style="font-size:12px;color:var(--muted)">${escapeHtml(CL.bestDesc)}</span>
      </a>
      <a class="card card-tour" href="motors/dji-avinox-m2s-ebikes-2027.html">
        <span class="eyebrow green" style="margin-bottom:2px">130–150 Nm • 1300 W</span>
        <strong style="font-size:15px">${escapeHtml(CL.avinoxShort)}</strong>
        <span style="font-size:12px;color:var(--muted)">${escapeHtml(CL.avinoxDesc)}</span>
      </a>
      <a class="card card-virtual" href="motors/bosch-panasonic-ebikes-2027.html">
        <span class="eyebrow cyan" style="margin-bottom:2px">Bosch Gen 5 • 936 Wh</span>
        <strong style="font-size:15px">${escapeHtml(CL.altShort)}</strong>
        <span style="font-size:12px;color:var(--muted)">${escapeHtml(CL.altDesc)}</span>
      </a>
      <a class="card" href="races-cz-2027.html">
        <strong style="font-size:15px">${escapeHtml(CL.czShort)}</strong>
        <span style="font-size:12px;color:var(--muted)">${escapeHtml(CL.czDesc)}</span>
      </a>
      <a class="card" href="races-sk-2027.html">
        <strong style="font-size:15px">${escapeHtml(CL.skShort)}</strong>
        <span style="font-size:12px;color:var(--muted)">${escapeHtml(CL.skDesc)}</span>
      </a>
      <a class="card" href="races-pl-2027.html">
        <strong style="font-size:15px">${escapeHtml(CL.plShort)}</strong>
        <span style="font-size:12px;color:var(--muted)">${escapeHtml(CL.plDesc)}</span>
      </a>
    </div>

    <h2>${escapeHtml(TL.secHeading)}</h2>
    <div class="grid grid-2" style="margin-bottom:10px">
      <a class="card" href="tools/range-calculator.html">
        <span class="eyebrow green" style="margin-bottom:2px">Battery Lab • No Extender</span>
        <strong style="font-size:16px">${escapeHtml(TL.rcTitle)}</strong>
        <span style="font-size:12px;color:var(--muted)">${escapeHtml(TL.rcDesc)}</span>
      </a>
      <a class="card" href="tools/motor-duel-2027.html">
        <span class="eyebrow" style="margin-bottom:2px">32 Motors • 1 vs. 1</span>
        <strong style="font-size:16px">${escapeHtml(TL.mdTitle)}</strong>
        <span style="font-size:12px;color:var(--muted)">${escapeHtml(TL.mdDesc)}</span>
      </a>
      <a class="card" href="tools/tire-pressure-sag.html">
        <span class="eyebrow cyan" style="margin-bottom:2px">29" / Mullet / 27.5" • 15 sec</span>
        <strong style="font-size:16px">${escapeHtml(TL.tsTitle)}</strong>
        <span style="font-size:12px;color:var(--muted)">${escapeHtml(TL.tsDesc)}</span>
      </a>
      <a class="card" href="rouvy-academy-business-cup.html">
        <span class="eyebrow cyan" style="margin-bottom:2px">ROUVY + B2B Cup 2027</span>
        <strong style="font-size:16px">${escapeHtml(TL.raTitle)}</strong>
        <span style="font-size:12px;color:var(--muted)">${escapeHtml(TL.raDesc)}</span>
      </a>
    </div>

    <h2>${escapeHtml(L.emtbCatalogHeading)} (${bikes.length})</h2>
    <div class="grid grid-3">
      ${bikes.map(b => `
      <article class="card">
        ${b.publicImgFile ? `<a href="emtb/${escapeHtml(b.slug)}.html"><img class="bike-thumb" src="../img/${escapeHtml(b.publicImgFile)}" alt="${escapeHtml(b.fullName)} e-MTB 2027" loading="lazy"></a>` : ''}
        <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:8px">
          <div>
            <span class="tag">${escapeHtml(b.category === 'light' ? L.catLight : L.catFull)}</span>
            <h3 style="margin:6px 0 2px;font-size:16px;font-weight:900"><a href="emtb/${escapeHtml(b.slug)}.html">${escapeHtml(b.fullName)}</a></h3>
            <div style="font-size:12px;color:var(--muted)">${escapeHtml(b.motorName || '')}</div>
          </div>
          <span class="score-pill">${escapeHtml(b.scoreOverallStr)}</span>
        </div>
        <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px;padding-top:6px;border-top:1px solid var(--border)">
          <div><div class="kpi-label">Nm</div><div style="font-weight:800">${b.motorNm || '—'}</div></div>
          <div><div class="kpi-label">Wh</div><div style="font-weight:800">${b.batteryWh || '—'}</div></div>
          <div><div class="kpi-label">kg</div><div style="font-weight:800">${b.weightKg || '—'}</div></div>
        </div>
        <div class="cta-row" style="margin-top:auto">
          <a class="btn btn-ghost" style="flex:1;justify-content:center" href="emtb/${escapeHtml(b.slug)}.html">${escapeHtml(L.openReview)} →</a>
        </div>
      </article>`).join('')}
    </div>

    <h2>${escapeHtml(L.calendarHeading)} (${cal.tours.length} Tours • ${cal.virtuals.length} ROUVY)</h2>
    <div class="grid grid-2">
      ${cal.all.map(r => `
      <a class="card ${r.isVirtual ? 'card-virtual' : 'card-tour'}" href="race/${escapeHtml(r.slug)}.html">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
          <span class="eyebrow ${r.isVirtual ? 'cyan' : ''}" style="margin-bottom:0">${r.isVirtual ? 'ROUVY' : 'TOURS'} ${escapeHtml(L.stageLabel)} #${String(r.stageNum).padStart(2, '0')} • ${escapeHtml(r.date)}</span>
          <span class="tag">${escapeHtml(r.location || 'Central Europe')}</span>
        </div>
        <strong style="font-size:16px">${escapeHtml(r.name)}</strong>
        <span style="font-size:12px;color:var(--muted)">${escapeHtml(r.params || '')}</span>
      </a>`).join('')}
    </div>

    <h2>${escapeHtml(L.compareHeading)} (${comparePairs.length})</h2>
    <div class="grid grid-2">
      ${comparePairs.map(([a, b]) => `
      <a class="card" href="compare/${escapeHtml(a.slug)}-vs-${escapeHtml(b.slug)}.html">
        <div style="font-size:11px;font-weight:800;color:var(--cyan);text-transform:uppercase;letter-spacing:.08em">1 vs. 1 Head-to-Head</div>
        <div style="font-size:15px;font-weight:900">${escapeHtml(a.fullName)} <span style="color:var(--yellow)">vs.</span> ${escapeHtml(b.fullName)}</div>
        <div style="font-size:12px;color:var(--muted)">${a.scoreOverallStr}/10 (${a.motorNm} Nm, ${a.batteryWh} Wh, ${a.weightKg} kg) • ${b.scoreOverallStr}/10 (${b.motorNm} Nm, ${b.batteryWh} Wh, ${b.weightKg} kg)</div>
      </a>`).join('')}
    </div>

    ${news.length ? `
    <h2>${escapeHtml(L.newsHeading)}</h2>
    <div class="grid grid-3">
      ${news.slice(0, 9).map(n => `
      <a class="card" href="news/${escapeHtml(n.slug)}.html">
        <div style="font-size:11px;color:var(--yellow);font-weight:800">${escapeHtml(n.date)}${n.location ? ` • ${escapeHtml(n.location)}` : ''}</div>
        <strong style="font-size:15px">${escapeHtml(n.title)}</strong>
        <span style="font-size:12px;color:var(--muted)">${escapeHtml(n.content.slice(0, 120))}${n.content.length > 120 ? '…' : ''}</span>
      </a>`).join('')}
    </div>` : ''}`;

    writeFileEnsureDir(
      path.join(seoRoot, lang, 'index.html'),
      renderPageShell({
        lang,
        title: L.hubTitle,
        description: L.hubDesc,
        canonicalPath: `/seo/${lang}/index.html`,
        pathSuffix: 'index.html',
        depthToSeoDir: '../',
        relToRoot: '../../',
        jsonLdObjects: hubJsonLd,
        bodyHtml: hubBody
      })
    );
    totalFiles++;

    // -------------------------------------------------------------------------
    // 2) Calendar Page: seo/{lang}/calendar-2027.html
    // -------------------------------------------------------------------------
    const calJsonLd = [
      makeBreadcrumbLd([
        { name: L.backToHub, url: hubUrl },
        { name: L.calendarHeading, url: calUrl }
      ]),
      {
        '@context': 'https://schema.org',
        '@type': 'ItemList',
        name: L.calendarTitle,
        itemListElement: cal.all.map((r, idx) => ({
          '@type': 'ListItem',
          position: idx + 1,
          item: {
            '@type': 'SportsEvent',
            name: r.name,
            startDate: r.date,
            eventAttendanceMode: r.isVirtual ? 'https://schema.org/OnlineEventAttendanceMode' : 'https://schema.org/OfflineEventAttendanceMode',
            location: r.isVirtual
              ? { '@type': 'VirtualLocation', url: r.website || `${SITE_URL}/seo/${lang}/race/${r.slug}.html` }
              : { '@type': 'Place', name: r.location || 'Central Europe' },
            description: r.params || '',
            url: `${SITE_URL}/seo/${lang}/race/${r.slug}.html`
          }
        }))
      }
    ];

    const renderRaceCards = (races, isVirt) => races.map(r => `
      <article class="card ${isVirt ? 'card-virtual' : 'card-tour'}">
        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px">
          <span class="eyebrow ${isVirt ? 'cyan' : ''}" style="margin-bottom:0">${escapeHtml(L.stageLabel)} #${String(r.stageNum).padStart(2, '0')} • ${escapeHtml(r.date)}${r.startTime ? ` (${escapeHtml(r.startTime)})` : ''}</span>
          <span class="tag">${escapeHtml(r.location || 'Central Europe')}</span>
        </div>
        <h3 style="margin:4px 0 0;font-size:19px;font-weight:900"><a href="race/${escapeHtml(r.slug)}.html">${escapeHtml(r.name)}</a></h3>
        <div style="font-size:13px;color:var(--muted)">${escapeHtml(r.params || '')}${r.routeData && r.routeData.distanceKm ? ` • GPX: ${r.routeData.distanceKm} km / +${r.routeData.elevGainM || '—'} m` : ''}</div>
        <div class="cta-row" style="margin-top:6px">
          <a class="btn btn-primary" href="race/${escapeHtml(r.slug)}.html">${escapeHtml(L.openRaceSeo)} →</a>
          <a class="btn btn-ghost" href="${escapeHtml(buildAppHref('../../', lang, `#/calendar/${encodeURIComponent(r.id)}`))}">${escapeHtml(L.openRace)}</a>
        </div>
      </article>`).join('');

    const calBody = `
    <div class="breadcrumbs"><a href="index.html">${escapeHtml(L.backToHub)}</a> / <span>${escapeHtml(L.calendarHeading)}</span></div>
    <section class="hero">
      <span class="eyebrow">${cal.tours.length} Tours + ${cal.virtuals.length} ROUVY Virtual • Season 2027</span>
      <h1>${escapeHtml(L.calendarTitle)}</h1>
      <p class="lead">${escapeHtml(L.calendarDesc)}</p>
      <div class="cta-row">
        <a class="btn btn-primary" href="${escapeHtml(buildAppHref('../../', lang, '#/calendar'))}">${escapeHtml(L.openApp)} →</a>
        <a class="btn btn-cyan" href="rouvy-academy-business-cup.html">${escapeHtml(TL.raCta)}</a>
        <a class="btn btn-ghost" href="races-cz-2027.html">${escapeHtml(CL.czShort)}</a>
        <a class="btn btn-ghost" href="races-sk-2027.html">${escapeHtml(CL.skShort)}</a>
        <a class="btn btn-ghost" href="races-pl-2027.html">${escapeHtml(CL.plShort)}</a>
        <a class="btn btn-ghost" href="tools/range-calculator.html">${escapeHtml(L.openCalc)}</a>
      </div>
    </section>

    ${cal.virtuals.length ? `<h2>${escapeHtml(L.virtualSection)} (${cal.virtuals.length})</h2><div class="grid">${renderRaceCards(cal.virtuals, true)}</div>` : ''}
    <h2>${escapeHtml(L.toursSection)} (${cal.tours.length})</h2>
    <div class="grid">${renderRaceCards(cal.tours, false)}</div>`;

    writeFileEnsureDir(
      path.join(seoRoot, lang, 'calendar-2027.html'),
      renderPageShell({
        lang,
        title: L.calendarTitle,
        description: L.calendarDesc,
        canonicalPath: `/seo/${lang}/calendar-2027.html`,
        pathSuffix: 'calendar-2027.html',
        depthToSeoDir: '../',
        relToRoot: '../../',
        jsonLdObjects: calJsonLd,
        bodyHtml: calBody
      })
    );
    totalFiles++;

    // -------------------------------------------------------------------------
    // 2B) Individual Race Pages: seo/{lang}/race/{raceSlug}.html
    // -------------------------------------------------------------------------
    for (const r of cal.all) {
      const raceTitle = L.raceTitleTpl(r);
      const raceDesc = L.raceDescTpl(r);
      const raceUrl = `${SITE_URL}/seo/${lang}/race/${r.slug}.html`;
      const rd = r.routeData || null;
      const startIso = r.startTime ? `${r.date}T${r.startTime}:00+01:00` : r.date;
      const peers = (r.isVirtual ? cal.virtuals : cal.tours).filter(x => x.slug !== r.slug).slice(0, 4);
      const topRecommendedBikes = bikes.filter(b => b.batteryWh >= 700).slice(0, 3);

      // Resolve YouTube promo/replay video (direct on race or matching virtual/classic video news on the exact race date)
      let raceYtId = extractYoutubeId(r.youtubeUrl);
      let raceYtUrl = r.youtubeUrl;
      if (!raceYtId) {
        const matchedVideoNews = news.find(n =>
          n.youtubeId &&
          n.date === r.date &&
          ((r.isVirtual && /virtual|rouvy/i.test(`${n.category || ''} ${n.title || ''}`)) ||
           (!r.isVirtual && /classic|tour/i.test(String(n.category || ''))))
        );
        if (matchedVideoNews) {
          raceYtId = matchedVideoNews.youtubeId;
          raceYtUrl = matchedVideoNews.youtubeUrl;
        }
      }

      const raceJsonLd = [
        makeBreadcrumbLd([
          { name: L.backToHub, url: hubUrl },
          { name: L.calendarHeading, url: calUrl },
          { name: r.name, url: raceUrl }
        ]),
        {
          '@context': 'https://schema.org',
          '@type': 'SportsEvent',
          name: r.name,
          description: raceDesc,
          startDate: startIso,
          eventStatus: 'https://schema.org/EventScheduled',
          eventAttendanceMode: r.isVirtual ? 'https://schema.org/OnlineEventAttendanceMode' : 'https://schema.org/OfflineEventAttendanceMode',
          image: `${SITE_URL}/og-cover.jpg`,
          location: r.isVirtual
            ? { '@type': 'VirtualLocation', name: `ROUVY – ${r.location || r.name}`, url: r.website || raceUrl }
            : {
                '@type': 'Place',
                name: r.location || 'Central Europe',
                ...(rd && rd.centerLat && rd.centerLon ? {
                  geo: { '@type': 'GeoCoordinates', latitude: Number(rd.centerLat), longitude: Number(rd.centerLon) }
                } : {})
              },
          organizer: { '@type': 'SportsOrganization', name: L.brand, url: `${SITE_URL}/` },
          url: raceUrl
        }
      ];
      if (raceYtId) {
        raceJsonLd.push(makeVideoObjectLd({
          name: `${r.name} – Promo Video | ${L.brand}`,
          description: raceDesc,
          ytId: raceYtId,
          date: r.date,
          today,
          brand: L.brand
        }));
      }

      const telemetryCards = [];
      telemetryCards.push(`<div class="card"><div class="kpi-label">${escapeHtml(L.dateLabel)}</div><div class="kpi-val ${r.isVirtual ? 'cyan' : 'yellow'}">${escapeHtml(r.date)}</div>${r.startTime ? `<div style="font-size:12px;color:var(--muted)">${escapeHtml(L.startTimeLabel)}: ${escapeHtml(r.startTime)}</div>` : ''}</div>`);
      telemetryCards.push(`<div class="card"><div class="kpi-label">${escapeHtml(L.locationLabel)}</div><div style="font-weight:900;font-size:16px">${escapeHtml(r.location || 'Central Europe')}</div><div style="font-size:12px;color:var(--muted)">${r.isVirtual ? 'ROUVY Virtual' : 'e-MTB Marathon Tours'}</div></div>`);
      if (rd && rd.distanceKm) {
        telemetryCards.push(`<div class="card"><div class="kpi-label">${escapeHtml(L.distLabel)}</div><div class="kpi-val">${rd.distanceKm} km</div>${rd.elevGainM ? `<div style="font-size:12px;color:var(--green)">${escapeHtml(L.elevGainLabel)}: +${rd.elevGainM} m</div>` : ''}</div>`);
        telemetryCards.push(`<div class="card"><div class="kpi-label">${escapeHtml(L.maxGradeLabel)}</div><div class="kpi-val">${rd.maxGradePct ? `${rd.maxGradePct}%` : '—'}</div>${rd.minEleM && rd.maxEleM ? `<div style="font-size:12px;color:var(--muted)">${rd.minEleM} – ${rd.maxEleM} m n. m.</div>` : ''}</div>`);
      } else {
        telemetryCards.push(`<div class="card" style="grid-column:span 2"><div class="kpi-label">${escapeHtml(L.paramsLabel)}</div><div style="font-weight:900;font-size:16px">${escapeHtml(r.params || 'Marathon Stage')}</div></div>`);
      }

      const routeExternalBtns = [
        r.website ? `<a class="btn btn-cyan" href="${escapeHtml(r.website)}" target="_blank" rel="noopener noreferrer">${escapeHtml(r.isVirtual ? L.rouvyEventBtn : L.officialWebBtn)} ↗</a>` : '',
        raceYtUrl ? `<a class="btn btn-ghost" href="${escapeHtml(raceYtUrl)}" target="_blank" rel="noopener noreferrer">▶ ${escapeHtml(L.newsWatchVideo)} ↗</a>` : '',
        rd && safeHttpUrl(rd.komootUrl) ? `<a class="btn btn-ghost" href="${escapeHtml(safeHttpUrl(rd.komootUrl))}" target="_blank" rel="noopener noreferrer">${escapeHtml(L.komootBtn)} ↗</a>` : '',
        rd && safeHttpUrl(rd.stravaUrl) ? `<a class="btn btn-ghost" href="${escapeHtml(safeHttpUrl(rd.stravaUrl))}" target="_blank" rel="noopener noreferrer">${escapeHtml(L.stravaBtn)} ↗</a>` : '',
        rd && safeHttpUrl(rd.mapyUrl) ? `<a class="btn btn-ghost" href="${escapeHtml(safeHttpUrl(rd.mapyUrl))}" target="_blank" rel="noopener noreferrer">${escapeHtml(L.mapyBtn)} ↗</a>` : ''
      ].filter(Boolean).join('');

      const raceBody = `
      <div class="breadcrumbs"><a href="../index.html">${escapeHtml(L.backToHub)}</a> / <a href="../calendar-2027.html">${escapeHtml(L.calendarHeading)}</a> / <span>${escapeHtml(r.name)}</span></div>
      <section class="hero ${r.isVirtual ? 'hero-virtual' : ''}">
        <span class="eyebrow ${r.isVirtual ? 'cyan' : ''}">${r.isVirtual ? 'ROUVY VIRTUAL SERIES' : 'TOURS MARATHON'} • ${escapeHtml(L.stageLabel)} #${String(r.stageNum).padStart(2, '0')}</span>
        ${!r.isVirtual ? `<span class="eyebrow green" style="margin-left:6px">${escapeHtml(L.noExtenderBadge)}</span>` : ''}
        <h1>${escapeHtml(r.name)}</h1>
        <p class="lead">${escapeHtml(raceDesc)}</p>
        <div class="cta-row">
          <a class="btn btn-primary" href="${escapeHtml(buildAppHref('../../../', lang, `#/calendar/${encodeURIComponent(r.id)}`))}">${escapeHtml(L.openRace)} →</a>
          ${routeExternalBtns}
        </div>
      </section>

      ${raceYtId ? `
      <div class="card" style="margin-bottom:20px">
        <div class="video-frame">
          <iframe src="https://www.youtube-nocookie.com/embed/${escapeHtml(raceYtId)}" title="${escapeHtml(r.name)} – YouTube Video" loading="lazy" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowfullscreen></iframe>
        </div>
      </div>` : ''}

      <h2>${escapeHtml(L.raceTelemetryTitle)}</h2>
      <div class="grid grid-4" style="margin-bottom:18px">
        ${telemetryCards.join('')}
      </div>

      ${rd && (rd.komKm || rd.sprintKm) ? `
      <div class="grid grid-2" style="margin-bottom:18px">
        ${rd.komKm ? `<div class="card"><div class="kpi-label">${escapeHtml(L.komLabel)}</div><div class="kpi-val yellow">${rd.komKm} km</div></div>` : ''}
        ${rd.sprintKm ? `<div class="card"><div class="kpi-label">${escapeHtml(L.sprintLabel)}</div><div class="kpi-val green">${rd.sprintKm} km</div></div>` : ''}
      </div>` : ''}

      ${r.isVirtual ? `
      <div class="card card-virtual" style="margin-bottom:20px">
        <h2 style="margin-top:0">${escapeHtml(L.rouvyHowToTitle)}</h2>
        <ul class="clean">
          ${L.rouvyHowToSteps.map(s => `<li>${escapeHtml(s)}</li>`).join('')}
        </ul>
        <div class="cta-row">
          <a class="btn btn-cyan" href="../rouvy-academy-business-cup.html">${escapeHtml(TL.raCta)}</a>
        </div>
      </div>` : `
      <div class="card card-tour" style="margin-bottom:20px">
        <h2 style="margin-top:0">${escapeHtml(L.batteryPlanTitle)}</h2>
        <p style="margin:0;color:var(--muted);font-size:14px">${escapeHtml(L.batteryPlanNote)}</p>
        <div class="grid grid-3" style="margin-top:8px">
          ${topRecommendedBikes.map(b => `<a class="card" href="../emtb/${escapeHtml(b.slug)}.html"><strong>${escapeHtml(b.fullName)}</strong><span style="font-size:12px;color:var(--yellow)">${b.scoreOverallStr}/10 • ${b.batteryWh} Wh • ${b.motorNm} Nm • ${b.weightKg} kg</span></a>`).join('')}
        </div>
        <div class="cta-row">
          <a class="btn btn-primary" href="../tools/range-calculator.html">${escapeHtml(TL.rcCta)}</a>
          <a class="btn btn-ghost" href="../tools/tire-pressure-sag.html">${escapeHtml(TL.tsCta)}</a>
        </div>
      </div>`}

      ${peers.length ? `
      <h2>${escapeHtml(L.otherRacesTitle)}</h2>
      <div class="grid grid-2">
        ${peers.map(pr => `<a class="card ${pr.isVirtual ? 'card-virtual' : 'card-tour'}" href="${escapeHtml(pr.slug)}.html"><div style="font-size:11px;font-weight:800;color:${pr.isVirtual ? 'var(--cyan)' : 'var(--yellow)'}">${escapeHtml(L.stageLabel)} #${String(pr.stageNum).padStart(2, '0')} • ${escapeHtml(pr.date)}</div><strong>${escapeHtml(pr.name)}</strong><span style="font-size:12px;color:var(--muted)">${escapeHtml(pr.location || '')} • ${escapeHtml(pr.params || '')}</span></a>`).join('')}
      </div>` : ''}`;

      writeFileEnsureDir(
        path.join(seoRoot, lang, 'race', `${r.slug}.html`),
        renderPageShell({
          lang,
          title: raceTitle,
          description: raceDesc,
          canonicalPath: `/seo/${lang}/race/${r.slug}.html`,
          pathSuffix: `race/${r.slug}.html`,
          depthToSeoDir: '../../',
          relToRoot: '../../../',
          jsonLdObjects: raceJsonLd,
          bodyHtml: raceBody
        })
      );
      totalFiles++;
    }

    // -------------------------------------------------------------------------
    // 3) Individual e-MTB Review Pages: seo/{lang}/emtb/{slug}.html
    // -------------------------------------------------------------------------
    for (const bike of bikes) {
      const reviewTitle = L.reviewTitleTpl(bike.fullName);
      const reviewDesc = L.reviewDescTpl(bike.fullName, bike.motorName || `${bike.motorNm} Nm`, bike.batteryWh, bike.weightKg, bike.scoreOverallStr);
      const bikeUrl = `${SITE_URL}/seo/${lang}/emtb/${bike.slug}.html`;
      const relatedPairs = comparePairs.filter(([a, b]) => a.slug === bike.slug || b.slug === bike.slug);
      const otherBikes = bikes.filter(b => b.slug !== bike.slug).slice(0, 4);

      const bikeJsonLd = [
        makeBreadcrumbLd([
          { name: L.backToHub, url: hubUrl },
          { name: 'e-MTB 2027', url: hubUrl },
          { name: bike.fullName, url: bikeUrl }
        ]),
        {
          '@context': 'https://schema.org',
          '@type': 'Product',
          name: bike.fullName,
          image: bike.publicImgUrl,
          brand: { '@type': 'Brand', name: bike.brand },
          category: bike.category === 'light' ? 'Light e-MTB' : 'Full-Power e-MTB',
          description: reviewDesc,
          offers: bike.priceEur > 0 ? {
            '@type': 'Offer',
            priceCurrency: 'EUR',
            price: bike.priceEur,
            availability: 'https://schema.org/InStock',
            url: bikeUrl
          } : undefined,
          review: {
            '@type': 'Review',
            author: { '@type': 'Organization', name: L.brand },
            reviewRating: {
              '@type': 'Rating',
              ratingValue: bike.scoreOverallNum,
              bestRating: 10,
              worstRating: 1
            }
          }
        }
      ];

      const scoreBar = (label, val) => {
        const n = Number(val || 8.5);
        const pct = Math.max(10, Math.min(100, Math.round(n * 10)));
        return `<div class="bar-row"><div class="bar-top"><span>${escapeHtml(label)}</span><span style="color:#fff">${n.toFixed(1)} / 10</span></div><div class="bar-track"><div class="bar-fill" style="width:${pct}%"></div></div></div>`;
      };

      const bikeBody = `
      <div class="breadcrumbs"><a href="../index.html">${escapeHtml(L.backToHub)}</a> / <span>e-MTB</span> / <span>${escapeHtml(bike.fullName)}</span></div>
      <section class="hero">
        <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:12px;flex-wrap:wrap">
          <div style="flex:1;min-width:260px">
            <span class="eyebrow ${bike.category === 'light' ? 'cyan' : ''}">${escapeHtml(bike.category === 'light' ? L.catLight : L.catFull)} • ${escapeHtml(bike.year || 2027)}</span>
            <span class="eyebrow green" style="margin-left:6px">${escapeHtml(L.noExtenderBadge)}</span>
            <h1>${escapeHtml(bike.fullName)}</h1>
            <p class="lead">${escapeHtml(reviewDesc)}</p>
          </div>
          <div class="card" style="min-width:130px;text-align:center;border-color:rgba(250,204,21,.4)">
            <div class="kpi-label">${escapeHtml(L.overallRating)}</div>
            <div class="kpi-val yellow" style="font-size:34px">${escapeHtml(bike.scoreOverallStr)}<span style="font-size:15px;color:var(--muted)">/10</span></div>
          </div>
        </div>
        ${bike.publicImgFile ? `<img class="bike-hero-img" src="../../img/${escapeHtml(bike.publicImgFile)}" alt="${escapeHtml(bike.fullName)} – ${escapeHtml(bike.motorName || 'e-MTB')} ${bike.batteryWh} Wh">` : ''}
        <div class="cta-row">
          <a class="btn btn-primary" href="${escapeHtml(buildAppHref('../../../', lang, `#/emtb/${encodeURIComponent(bike.slug)}`))}">${escapeHtml(L.openReview)} →</a>
          <a class="btn btn-cyan" href="${escapeHtml(buildAppHref('../../../', lang, '#/emtb/quiz'))}">${escapeHtml(L.openQuiz)}</a>
          <a class="btn btn-ghost" href="../tools/range-calculator.html">${escapeHtml(L.openCalc)}</a>
          ${bike.bestDealUrl || bike.manufacturerUrl ? `<a class="btn btn-ghost" href="${escapeHtml(bike.bestDealUrl || bike.manufacturerUrl)}" target="_blank" rel="noopener noreferrer">${escapeHtml(L.officialBikeLink)} ↗</a>` : ''}
        </div>
      </section>

      <div class="grid grid-4" style="margin-bottom:20px">
        <div class="card"><div class="kpi-label">${escapeHtml(L.motor)}</div><div style="font-weight:800;font-size:15px">${escapeHtml(bike.motorName || '—')}</div><div style="font-size:12px;color:var(--yellow)">${bike.motorNm || '—'} Nm • ${bike.motorW || '—'} W</div></div>
        <div class="card"><div class="kpi-label">${escapeHtml(L.battery)}</div><div class="kpi-val">${bike.batteryWh || '—'} Wh</div><div style="font-size:12px;color:var(--green)">0 Wh extender</div></div>
        <div class="card"><div class="kpi-label">${escapeHtml(L.weightStock)}</div><div class="kpi-val">${bike.weightKg || '—'} kg</div>${bike.raceTargetWeightKg ? `<div style="font-size:12px;color:var(--green)">${escapeHtml(L.weightTuned)}: ${bike.raceTargetWeightKg} kg</div>` : ''}</div>
        <div class="card"><div class="kpi-label">${escapeHtml(L.price)}</div><div style="font-weight:900;font-size:16px;color:#fff">${escapeHtml(formatPrice(bike, lang))}</div><div style="font-size:12px;color:var(--muted)">${escapeHtml(L.travel)}: ${bike.travelFrontMm || '—'}/${bike.travelRearMm || '—'} mm</div></div>
      </div>

      <div class="grid grid-2">
        <div class="card">
          <h2 style="margin-top:0">${escapeHtml(L.overallRating)}</h2>
          ${scoreBar(L.climbing, bike.scoreClimbing)}
          ${scoreBar(L.handling, bike.scoreHandling)}
          ${scoreBar(L.over25, bike.scoreOver25)}
          ${scoreBar(L.raceRange, bike.scoreRaceRange)}
        </div>
        <div class="card">
          <h2 style="margin-top:0">${escapeHtml(L.prosTitle)} &amp; ${escapeHtml(L.consTitle)}</h2>
          ${bike.pros.length ? `<ul class="clean">${bike.pros.map(p => `<li>✓ ${escapeHtml(p)}</li>`).join('')}</ul>` : ''}
          ${bike.cons.length ? `<ul class="clean" style="margin-top:10px;color:#fca5a5">${bike.cons.map(c => `<li>– ${escapeHtml(c)}</li>`).join('')}</ul>` : ''}
        </div>
      </div>

      ${bike.reviewText || bike.raceSetupTip || bike.raceUpgradeWeight || bike.raceUpgradeRiding ? `
      <div class="card" style="margin-top:16px">
        <h2 style="margin-top:0">${escapeHtml(L.reviewTitle)}</h2>
        ${bike.reviewText ? String(bike.reviewText).split(/\n\s*\n/).map(p => `<p style="margin:0 0 10px;color:var(--muted);font-size:14px">${escapeHtml(p.trim())}</p>`).join('') : ''}
        ${bike.raceSetupTip ? `<div style="margin-top:8px;padding:12px 14px;border-radius:10px;background:rgba(250,204,21,.08);border:1px solid rgba(250,204,21,.25);font-size:13px"><strong style="color:var(--yellow)">${escapeHtml(L.raceTipTitle)}:</strong> ${escapeHtml(bike.raceSetupTip)}</div>` : ''}
        ${bike.raceUpgradeWeight ? `<div style="margin-top:8px;padding:12px 14px;border-radius:10px;background:rgba(34,197,94,.08);border:1px solid rgba(34,197,94,.25);font-size:13px"><strong style="color:var(--green)">${escapeHtml(L.upgradeWeightTitle)}:</strong> ${escapeHtml(bike.raceUpgradeWeight)}</div>` : ''}
        ${bike.raceUpgradeRiding ? `<div style="margin-top:8px;padding:12px 14px;border-radius:10px;background:rgba(56,189,248,.08);border:1px solid rgba(56,189,248,.25);font-size:13px"><strong style="color:var(--cyan)">${escapeHtml(L.upgradeRidingTitle)}:</strong> ${escapeHtml(bike.raceUpgradeRiding)}</div>` : ''}
      </div>` : ''}

      ${relatedPairs.length ? `
      <h2>${escapeHtml(L.compareWithTitle)}</h2>
      <div class="grid grid-2">
        ${relatedPairs.map(([a, b]) => `<a class="card" href="../compare/${escapeHtml(a.slug)}-vs-${escapeHtml(b.slug)}.html"><strong>${escapeHtml(a.fullName)} vs. ${escapeHtml(b.fullName)}</strong><span style="font-size:12px;color:var(--cyan)">${escapeHtml(L.openCompare)} →</span></a>`).join('')}
      </div>` : ''}

      <h2>${escapeHtml(L.otherBikesTitle)}</h2>
      <div class="grid grid-4">
        ${otherBikes.map(ob => `<a class="card" href="${escapeHtml(ob.slug)}.html"><div style="font-weight:800">${escapeHtml(ob.fullName)}</div><div style="font-size:12px;color:var(--yellow)">${escapeHtml(ob.scoreOverallStr)}/10 • ${ob.batteryWh} Wh • ${ob.weightKg} kg</div></a>`).join('')}
      </div>`;

      writeFileEnsureDir(
        path.join(seoRoot, lang, 'emtb', `${bike.slug}.html`),
        renderPageShell({
          lang,
          title: reviewTitle,
          description: reviewDesc,
          canonicalPath: `/seo/${lang}/emtb/${bike.slug}.html`,
          pathSuffix: `emtb/${bike.slug}.html`,
          depthToSeoDir: '../../',
          relToRoot: '../../../',
          ogImage: bike.publicImgUrl,
          jsonLdObjects: bikeJsonLd,
          bodyHtml: bikeBody
        })
      );
      totalFiles++;
    }

    // -------------------------------------------------------------------------
    // 4) 1 vs. 1 Head-to-Head Compare Pages: seo/{lang}/compare/{slugA}-vs-{slugB}.html
    // -------------------------------------------------------------------------
    for (const [a, b] of comparePairs) {
      const pairSlug = `${a.slug}-vs-${b.slug}`;
      const cmpTitle = `${L.compareTitlePrefix} ${a.fullName} vs. ${b.fullName}`;
      const cmpDesc = L.compareDescTpl(a.fullName, b.fullName);
      const cmpUrl = `${SITE_URL}/seo/${lang}/compare/${pairSlug}.html`;
      const cmpHash = `#/emtb/compare/${encodeURIComponent(a.slug)}/${encodeURIComponent(b.slug)}`;

      const winCls = (valA, valB, lowerBetter = false) => {
        if (!valA || !valB || valA === valB) return ['', ''];
        const aWins = lowerBetter ? valA < valB : valA > valB;
        return aWins ? ['win', ''] : ['', 'win'];
      };
      const [sA, sB] = winCls(a.scoreOverallNum, b.scoreOverallNum);
      const [nmA, nmB] = winCls(a.motorNm, b.motorNm);
      const [whA, whB] = winCls(a.batteryWh, b.batteryWh);
      const [kgA, kgB] = winCls(a.weightKg, b.weightKg, true);
      const [tkA, tkB] = winCls(a.raceTargetWeightKg, b.raceTargetWeightKg, true);

      const cmpBody = `
      <div class="breadcrumbs"><a href="../index.html">${escapeHtml(L.backToHub)}</a> / <span>Compare</span> / <span>${escapeHtml(a.fullName)} vs. ${escapeHtml(b.fullName)}</span></div>
      <section class="hero">
        <span class="eyebrow cyan">1 vs. 1 Head-to-Head • 2027</span>
        <span class="eyebrow green" style="margin-left:6px">${escapeHtml(L.noExtenderBadge)}</span>
        <h1>${escapeHtml(a.fullName)} <span style="color:var(--yellow)">vs.</span> ${escapeHtml(b.fullName)}</h1>
        <p class="lead">${escapeHtml(cmpDesc)}</p>
        <div class="cta-row">
          <a class="btn btn-primary" href="${escapeHtml(buildAppHref('../../../', lang, cmpHash))}">${escapeHtml(L.openCompare)} →</a>
          <a class="btn btn-ghost" href="../emtb/${escapeHtml(a.slug)}.html">${escapeHtml(a.fullName)}</a>
          <a class="btn btn-ghost" href="../emtb/${escapeHtml(b.slug)}.html">${escapeHtml(b.fullName)}</a>
        </div>
      </section>

      ${a.publicImgFile || b.publicImgFile ? `
      <div class="grid grid-2" style="margin-bottom:18px">
        <a class="card" href="../emtb/${escapeHtml(a.slug)}.html">
          ${a.publicImgFile ? `<img class="bike-thumb" src="../../img/${escapeHtml(a.publicImgFile)}" alt="${escapeHtml(a.fullName)}">` : ''}
          <div style="display:flex;justify-content:space-between;align-items:center"><strong>${escapeHtml(a.fullName)}</strong><span class="score-pill">${a.scoreOverallStr}/10</span></div>
        </a>
        <a class="card" href="../emtb/${escapeHtml(b.slug)}.html">
          ${b.publicImgFile ? `<img class="bike-thumb" src="../../img/${escapeHtml(b.publicImgFile)}" alt="${escapeHtml(b.fullName)}">` : ''}
          <div style="display:flex;justify-content:space-between;align-items:center"><strong>${escapeHtml(b.fullName)}</strong><span class="score-pill">${b.scoreOverallStr}/10</span></div>
        </a>
      </div>` : ''}

      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>${escapeHtml(L.specParam)}</th>
              <th>${escapeHtml(a.fullName)}</th>
              <th>${escapeHtml(b.fullName)}</th>
            </tr>
          </thead>
          <tbody>
            <tr><td><strong>${escapeHtml(L.overallRating)}</strong></td><td class="${sA}" style="color:var(--yellow);font-weight:900">${a.scoreOverallStr} / 10</td><td class="${sB}" style="color:var(--yellow);font-weight:900">${b.scoreOverallStr} / 10</td></tr>
            <tr><td>${escapeHtml(L.motor)}</td><td class="${nmA}">${escapeHtml(a.motorName)} (${a.motorNm} Nm / ${a.motorW} W)</td><td class="${nmB}">${escapeHtml(b.motorName)} (${b.motorNm} Nm / ${b.motorW} W)</td></tr>
            <tr><td>${escapeHtml(L.battery)}</td><td class="${whA}">${a.batteryWh} Wh</td><td class="${whB}">${b.batteryWh} Wh</td></tr>
            <tr><td>${escapeHtml(L.weightStock)}</td><td class="${kgA}">${a.weightKg} kg</td><td class="${kgB}">${b.weightKg} kg</td></tr>
            <tr><td>${escapeHtml(L.weightTuned)}</td><td class="${tkA}">${a.raceTargetWeightKg ? `${a.raceTargetWeightKg} kg` : '—'}</td><td class="${tkB}">${b.raceTargetWeightKg ? `${b.raceTargetWeightKg} kg` : '—'}</td></tr>
            <tr><td>${escapeHtml(L.travel)}</td><td>${a.travelFrontMm} / ${a.travelRearMm} mm</td><td>${b.travelFrontMm} / ${b.travelRearMm} mm</td></tr>
            <tr><td>${escapeHtml(L.price)}</td><td>${escapeHtml(formatPrice(a, lang))}</td><td>${escapeHtml(formatPrice(b, lang))}</td></tr>
          </tbody>
        </table>
      </div>`;

      writeFileEnsureDir(
        path.join(seoRoot, lang, 'compare', `${pairSlug}.html`),
        renderPageShell({
          lang,
          title: cmpTitle,
          description: cmpDesc,
          canonicalPath: `/seo/${lang}/compare/${pairSlug}.html`,
          pathSuffix: `compare/${pairSlug}.html`,
          depthToSeoDir: '../../',
          relToRoot: '../../../',
          ogImage: a.publicImgUrl,
          jsonLdObjects: [
            makeBreadcrumbLd([
              { name: L.backToHub, url: hubUrl },
              { name: 'Compare', url: hubUrl },
              { name: `${a.fullName} vs. ${b.fullName}`, url: cmpUrl }
            ])
          ],
          bodyHtml: cmpBody
        })
      );
      totalFiles++;
    }

    // -------------------------------------------------------------------------
    // 5) Individual News Pages: seo/{lang}/news/{newsSlug}.html
    // -------------------------------------------------------------------------
    for (const item of news) {
      const newsUrl = `${SITE_URL}/seo/${lang}/news/${item.slug}.html`;
      const newsTitle = `${item.title} | ${L.brand}`;
      const newsDesc = (item.content || item.title).replace(/\s+/g, ' ').slice(0, 155);
      const peerNews = news.filter(x => x.slug !== item.slug).slice(0, 3);

      const newsJsonLd = [
        makeBreadcrumbLd([
          { name: L.backToHub, url: hubUrl },
          { name: 'News', url: hubUrl },
          { name: item.title, url: newsUrl }
        ]),
        {
          '@context': 'https://schema.org',
          '@type': 'NewsArticle',
          headline: item.title,
          datePublished: item.date <= today ? item.date : today,
          image: [item.thumbUrl],
          author: { '@type': 'Organization', name: L.brand, url: `${SITE_URL}/` },
          publisher: {
            '@type': 'Organization',
            name: L.brand,
            logo: { '@type': 'ImageObject', url: `${SITE_URL}/favicon-192x192.png` }
          },
          mainEntityOfPage: newsUrl
        }
      ];
      if (item.youtubeId) {
        newsJsonLd.push(makeVideoObjectLd({
          name: item.title,
          description: newsDesc,
          ytId: item.youtubeId,
          date: item.date,
          today,
          brand: L.brand
        }));
      }

      const newsBody = `
      <div class="breadcrumbs"><a href="../index.html">${escapeHtml(L.backToHub)}</a> / <span>News</span> / <span>${escapeHtml(item.title)}</span></div>
      <section class="hero">
        <span class="eyebrow">${escapeHtml(item.date)}${item.location ? ` • ${escapeHtml(item.location)}` : ''}</span>
        <h1>${escapeHtml(item.title)}</h1>
        <div class="cta-row">
          <a class="btn btn-primary" href="${escapeHtml(buildAppHref('../../../', lang, `#/news/${encodeURIComponent(item.id)}`))}">${escapeHtml(L.newsOpenInApp)} →</a>
          ${item.youtubeUrl ? `<a class="btn btn-cyan" href="${escapeHtml(item.youtubeUrl)}" target="_blank" rel="noopener noreferrer">▶ ${escapeHtml(L.newsWatchVideo)} ↗</a>` : ''}
          ${item.linkUrl ? `<a class="btn btn-ghost" href="${escapeHtml(item.linkUrl)}" target="_blank" rel="noopener noreferrer">${escapeHtml(L.newsOriginalLink)} ↗</a>` : ''}
        </div>
      </section>

      <article class="card" style="margin-bottom:20px">
        ${item.youtubeId ? `<div class="video-frame"><iframe src="https://www.youtube-nocookie.com/embed/${escapeHtml(item.youtubeId)}" title="${escapeHtml(item.title)}" loading="lazy" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowfullscreen></iframe></div>` : ''}
        ${item.content ? item.content.split(/\n+/).filter(Boolean).map(p => `<p style="margin:0 0 10px;color:var(--muted);font-size:15px">${escapeHtml(p.trim())}</p>`).join('') : ''}
      </article>

      ${peerNews.length ? `
      <h2>${escapeHtml(L.otherNewsTitle)}</h2>
      <div class="grid grid-3">
        ${peerNews.map(pn => `<a class="card" href="${escapeHtml(pn.slug)}.html"><div style="font-size:11px;color:var(--yellow);font-weight:800">${escapeHtml(pn.date)}</div><strong>${escapeHtml(pn.title)}</strong></a>`).join('')}
      </div>` : ''}`;

      writeFileEnsureDir(
        path.join(seoRoot, lang, 'news', `${item.slug}.html`),
        renderPageShell({
          lang,
          title: newsTitle,
          description: newsDesc,
          canonicalPath: `/seo/${lang}/news/${item.slug}.html`,
          pathSuffix: `news/${item.slug}.html`,
          depthToSeoDir: '../../',
          relToRoot: '../../../',
          ogImage: item.thumbUrl,
          ogType: 'article',
          jsonLdObjects: newsJsonLd,
          bodyHtml: newsBody
        })
      );
      totalFiles++;
    }

    // -------------------------------------------------------------------------
    // 6) Tool Pages & Localized ROUVY Academy + Business Cup Guide
    // -------------------------------------------------------------------------
    const rcBody = `
    <div class="breadcrumbs"><a href="../index.html">${escapeHtml(L.backToHub)}</a> / <span>Tools</span> / <span>Range Calculator</span></div>
    <section class="hero">
      <span class="eyebrow green">${escapeHtml(L.noExtenderBadge)}</span>
      <h1>${escapeHtml(TL.rcTitle)}</h1>
      <p class="lead">${escapeHtml(TL.rcDesc)}</p>
      <div class="cta-row">
        <a class="btn btn-primary" href="${escapeHtml(buildAppHref('../../../', lang, '#/emtb'))}">${escapeHtml(TL.rcCta)}</a>
        <a class="btn btn-ghost" href="../calendar-2027.html">${escapeHtml(L.calendarHeading)}</a>
      </div>
    </section>
    <div class="table-wrap">
      <table>
        <thead><tr><th>Battery (No Extender)</th><th>Race Mode (km / +m)</th><th>Touring ECO/TOUR (km / +m)</th><th>Category</th></tr></thead>
        <tbody>
          <tr><td><strong>400 Wh</strong></td><td>30 – 40 km / +950 m</td><td>50 – 68 km / +1 400 m</td><td>Light e-MTB</td></tr>
          <tr><td><strong>600 Wh</strong></td><td>44 – 55 km / +1 350 m</td><td>68 – 90 km / +1 900 m</td><td>Light / Mid e-MTB</td></tr>
          <tr><td><strong>700 Wh</strong></td><td>50 – 62 km / +1 550 m</td><td>78 – 102 km / +2 200 m</td><td>Full-Power Light Race</td></tr>
          <tr><td><strong>800 Wh</strong></td><td style="color:var(--yellow);font-weight:900">55 – 68 km / +1 750 m</td><td style="color:var(--green);font-weight:900">85 – 115 km / +2 500 m</td><td>Full-Power Race 2027</td></tr>
          <tr><td><strong>936 Wh</strong></td><td>65 – 80 km / +2 100 m</td><td>98 – 132 km / +2 900 m</td><td>Ultra Endurance Full-Power</td></tr>
        </tbody>
      </table>
    </div>
    <div class="card" style="margin-top:18px">
      <h2 style="margin-top:0">${escapeHtml(TL.rcFaqQ)}</h2>
      <p style="margin:0;color:var(--muted);font-size:14px">${escapeHtml(TL.rcFaqA)}</p>
    </div>`;
    writeFileEnsureDir(
      path.join(seoRoot, lang, 'tools', 'range-calculator.html'),
      renderPageShell({
        lang,
        title: TL.rcTitle,
        description: TL.rcDesc,
        canonicalPath: `/seo/${lang}/tools/range-calculator.html`,
        pathSuffix: 'tools/range-calculator.html',
        depthToSeoDir: '../../',
        relToRoot: '../../../',
        jsonLdObjects: [{
          '@context': 'https://schema.org', '@type': 'FAQPage',
          mainEntity: [{ '@type': 'Question', name: TL.rcFaqQ, acceptedAnswer: { '@type': 'Answer', text: TL.rcFaqA } }]
        }],
        bodyHtml: rcBody
      })
    );
    totalFiles++;

    const mdBody = `
    <div class="breadcrumbs"><a href="../index.html">${escapeHtml(L.backToHub)}</a> / <span>Tools</span> / <span>Motor Duel 2027</span></div>
    <section class="hero">
      <span class="eyebrow">32 e-MTB Drive Units • Season 2027</span>
      <h1>${escapeHtml(TL.mdTitle)}</h1>
      <p class="lead">${escapeHtml(TL.mdDesc)}</p>
      <div class="cta-row">
        <a class="btn btn-primary" href="${escapeHtml(buildAppHref('../../../', lang, '#/emtb/motors'))}">${escapeHtml(TL.mdCta)}</a>
        <a class="btn btn-cyan" href="tire-pressure-sag.html">${escapeHtml(TL.tsCta)}</a>
      </div>
    </section>
    <div class="table-wrap">
      <table>
        <thead><tr><th>Motor 2027</th><th>Nm</th><th>Peak W</th><th>Weight</th><th>&gt;25 km/h</th><th>Efficiency</th></tr></thead>
        <tbody>
          ${TOP_MOTORS_TABLE.map(m => `<tr><td><strong>${escapeHtml(m.name)}</strong></td><td style="color:var(--yellow);font-weight:900">${m.nm} Nm</td><td>${m.w} W</td><td>${m.kg} kg</td><td style="color:var(--green)">${m.over25}</td><td>${m.eff}</td></tr>`).join('')}
        </tbody>
      </table>
    </div>
    <div class="card" style="margin-top:18px">
      <h2 style="margin-top:0">${escapeHtml(TL.mdFaqQ)}</h2>
      <p style="margin:0;color:var(--muted);font-size:14px">${escapeHtml(TL.mdFaqA)}</p>
    </div>`;
    writeFileEnsureDir(
      path.join(seoRoot, lang, 'tools', 'motor-duel-2027.html'),
      renderPageShell({
        lang,
        title: TL.mdTitle,
        description: TL.mdDesc,
        canonicalPath: `/seo/${lang}/tools/motor-duel-2027.html`,
        pathSuffix: 'tools/motor-duel-2027.html',
        depthToSeoDir: '../../',
        relToRoot: '../../../',
        jsonLdObjects: [{
          '@context': 'https://schema.org', '@type': 'FAQPage',
          mainEntity: [{ '@type': 'Question', name: TL.mdFaqQ, acceptedAnswer: { '@type': 'Answer', text: TL.mdFaqA } }]
        }],
        bodyHtml: mdBody
      })
    );
    totalFiles++;

    const tsBody = `
    <div class="breadcrumbs"><a href="../index.html">${escapeHtml(L.backToHub)}</a> / <span>Tools</span> / <span>Tire Pressure &amp; SAG</span></div>
    <section class="hero">
      <span class="eyebrow cyan">29" / Mullet (29"/27.5") / 27.5"</span>
      <h1>${escapeHtml(TL.tsTitle)}</h1>
      <p class="lead">${escapeHtml(TL.tsDesc)}</p>
      <div class="cta-row">
        <a class="btn btn-primary" href="${escapeHtml(buildAppHref('../../../', lang, '#/emtb/setup'))}">${escapeHtml(TL.tsCta)}</a>
        <a class="btn btn-ghost" href="motor-duel-2027.html">${escapeHtml(TL.mdCta)}</a>
      </div>
    </section>
    <div class="table-wrap">
      <table>
        <thead><tr><th>Rider Weight (21 kg e-MTB, 2.4" Tubeless)</th><th>Front (29")</th><th>Rear (29")</th><th>Rear Mullet (27.5")</th><th>Fork / Shock SAG</th></tr></thead>
        <tbody>
          <tr><td><strong>65 kg</strong></td><td>1.35 bar (20 PSI)</td><td>1.55 bar (22 PSI)</td><td>1.63 bar (24 PSI)</td><td>20% / 25%</td></tr>
          <tr><td><strong>75 kg</strong></td><td>1.45 bar (21 PSI)</td><td>1.68 bar (24 PSI)</td><td>1.76 bar (26 PSI)</td><td>20% / 25%</td></tr>
          <tr><td><strong>85 kg</strong></td><td style="color:var(--yellow);font-weight:900">1.58 bar (23 PSI)</td><td style="color:var(--yellow);font-weight:900">1.82 bar (26 PSI)</td><td>1.90 bar (28 PSI)</td><td>20% / 25%</td></tr>
          <tr><td><strong>95 kg</strong></td><td>1.70 bar (25 PSI)</td><td>1.95 bar (28 PSI)</td><td>2.03 bar (29 PSI)</td><td>20% / 25%</td></tr>
          <tr><td><strong>105 kg</strong></td><td>1.80 bar (26 PSI)</td><td>2.08 bar (30 PSI)</td><td>2.16 bar (31 PSI)</td><td>20% / 25%</td></tr>
        </tbody>
      </table>
    </div>
    <div class="card" style="margin-top:18px">
      <h2 style="margin-top:0">${escapeHtml(TL.tsFaqQ)}</h2>
      <p style="margin:0;color:var(--muted);font-size:14px">${escapeHtml(TL.tsFaqA)}</p>
    </div>`;
    writeFileEnsureDir(
      path.join(seoRoot, lang, 'tools', 'tire-pressure-sag.html'),
      renderPageShell({
        lang,
        title: TL.tsTitle,
        description: TL.tsDesc,
        canonicalPath: `/seo/${lang}/tools/tire-pressure-sag.html`,
        pathSuffix: 'tools/tire-pressure-sag.html',
        depthToSeoDir: '../../',
        relToRoot: '../../../',
        jsonLdObjects: [{
          '@context': 'https://schema.org', '@type': 'FAQPage',
          mainEntity: [{ '@type': 'Question', name: TL.tsFaqQ, acceptedAnswer: { '@type': 'Answer', text: TL.tsFaqA } }]
        }],
        bodyHtml: tsBody
      })
    );
    totalFiles++;

    const raBody = `
    <div class="breadcrumbs"><a href="index.html">${escapeHtml(L.backToHub)}</a> / <span>ROUVY &amp; Business Cup 2027</span></div>
    <section class="hero hero-virtual">
      <span class="eyebrow cyan">ROUVY Virtual + Business e-MTB Cup 2027</span>
      <h1>${escapeHtml(TL.raTitle)}</h1>
      <p class="lead">${escapeHtml(TL.raDesc)}</p>
      <div class="cta-row">
        <a class="btn btn-primary" href="${escapeHtml(buildAppHref('../../', lang, '#/virtual'))}">${escapeHtml(TL.raCta)}</a>
        <a class="btn btn-cyan" href="${escapeHtml(buildAppHref('../../', lang, '#/teams'))}">Business e-MTB Cup 2027 →</a>
        <a class="btn btn-ghost" href="calendar-2027.html">${escapeHtml(L.calendarHeading)}</a>
      </div>
    </section>
    <div class="grid grid-2" style="margin-bottom:20px">
      <div class="card card-virtual">
        <span class="eyebrow cyan" style="margin-bottom:4px">${escapeHtml(TL.raCard1Badge)}</span>
        <h2 style="margin:0 0 8px">${escapeHtml(TL.raCard1Title)}</h2>
        <ul class="clean">
          ${TL.raCard1Steps.map(s => `<li>${escapeHtml(s)}</li>`).join('')}
        </ul>
      </div>
      <div class="card card-tour">
        <span class="eyebrow" style="margin-bottom:4px">${escapeHtml(TL.raCard2Badge)}</span>
        <h2 style="margin:0 0 8px">${escapeHtml(TL.raCard2Title)}</h2>
        <ul class="clean">
          ${TL.raCard2Steps.map(s => `<li>${escapeHtml(s)}</li>`).join('')}
        </ul>
      </div>
    </div>
    ${cal.virtuals.length ? `
    <h2>${escapeHtml(TL.raUpcomingTitle)} (${cal.virtuals.length})</h2>
    <div class="grid grid-2" style="margin-bottom:20px">
      ${cal.virtuals.map(vr => `<a class="card card-virtual" href="race/${escapeHtml(vr.slug)}.html"><span class="eyebrow cyan" style="margin-bottom:0">ROUVY ${escapeHtml(L.stageLabel)} #${String(vr.stageNum).padStart(2, '0')} • ${escapeHtml(vr.date)}</span><strong>${escapeHtml(vr.name)}</strong><span style="font-size:12px;color:var(--muted)">${escapeHtml(vr.location || '')} • ${escapeHtml(vr.params || '')}</span></a>`).join('')}
    </div>` : ''}
    <div class="grid">
      ${TL.raFaqs.map(([q, a]) => `<div class="card"><h3 style="margin:0;font-size:16px;font-weight:900">${escapeHtml(q)}</h3><p style="margin:0;color:var(--muted);font-size:14px">${escapeHtml(a)}</p></div>`).join('')}
    </div>`;
    writeFileEnsureDir(
      path.join(seoRoot, lang, 'rouvy-academy-business-cup.html'),
      renderPageShell({
        lang,
        title: TL.raTitle,
        description: TL.raDesc,
        canonicalPath: `/seo/${lang}/rouvy-academy-business-cup.html`,
        pathSuffix: 'rouvy-academy-business-cup.html',
        depthToSeoDir: '../',
        relToRoot: '../../',
        jsonLdObjects: [
          {
            '@context': 'https://schema.org', '@type': 'FAQPage',
            mainEntity: TL.raFaqs.map(([q, a]) => ({
              '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a }
            }))
          }
        ],
        bodyHtml: raBody
      })
    );
    totalFiles++;

    // -------------------------------------------------------------------------
    // 6B) Collection Pages: TOP 15 e-MTB, DJI Avinox M2S 2027, Non-DJI Alternatives
    // -------------------------------------------------------------------------
    const renderBikeRankingTable = (list, bikePrefix) => `
    <div class="table-wrap" style="margin-bottom:20px">
      <table>
        <thead>
          <tr>
            <th>${escapeHtml(CL.rankCol)}</th>
            <th>${escapeHtml(CL.bikeCol)}</th>
            <th>${escapeHtml(L.motor)}</th>
            <th>Wh</th>
            <th>${escapeHtml(L.weightStock)}</th>
            <th>${escapeHtml(L.weightTuned)}</th>
            <th>${escapeHtml(L.price)}</th>
            <th>${escapeHtml(L.overallRating)}</th>
          </tr>
        </thead>
        <tbody>
          ${list.map((b, idx) => `
          <tr>
            <td style="font-weight:900;color:var(--yellow)">#${idx + 1}</td>
            <td><a href="${bikePrefix}${escapeHtml(b.slug)}.html" style="font-weight:800;color:#fff;text-decoration:underline">${escapeHtml(b.fullName)}</a></td>
            <td>${escapeHtml(b.motorName || '')} (${b.motorNm || '—'} Nm)</td>
            <td><strong>${b.batteryWh || '—'} Wh</strong></td>
            <td>${b.weightKg || '—'} kg</td>
            <td style="color:var(--green)">${b.raceTargetWeightKg ? `${b.raceTargetWeightKg} kg` : '—'}</td>
            <td>${escapeHtml(formatPrice(b, lang))}</td>
            <td style="color:var(--yellow);font-weight:900">${escapeHtml(b.scoreOverallStr)}/10</td>
          </tr>`).join('')}
        </tbody>
      </table>
    </div>`;

    const renderBikeCardsGrid = (list, bikePrefix, imgPrefix) => `
    <div class="grid grid-3" style="margin-bottom:20px">
      ${list.map(b => `
      <article class="card">
        ${b.publicImgFile ? `<a href="${bikePrefix}${escapeHtml(b.slug)}.html"><img class="bike-thumb" src="${imgPrefix}${escapeHtml(b.publicImgFile)}" alt="${escapeHtml(b.fullName)} 2027" loading="lazy"></a>` : ''}
        <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:8px">
          <div>
            <h3 style="margin:0 0 2px;font-size:15px;font-weight:900"><a href="${bikePrefix}${escapeHtml(b.slug)}.html">${escapeHtml(b.fullName)}</a></h3>
            <div style="font-size:12px;color:var(--muted)">${escapeHtml(b.motorName || '')} • ${b.motorNm || '—'} Nm</div>
          </div>
          <span class="score-pill">${escapeHtml(b.scoreOverallStr)}</span>
        </div>
        <div style="font-size:12px;color:var(--muted)">${b.batteryWh || '—'} Wh • ${b.weightKg || '—'} kg${b.raceTargetWeightKg ? ` → <span style="color:var(--green)">${b.raceTargetWeightKg} kg</span>` : ''}</div>
        <a class="btn btn-ghost" style="margin-top:auto;justify-content:center" href="${bikePrefix}${escapeHtml(b.slug)}.html">${escapeHtml(L.openReview)} →</a>
      </article>`).join('')}
    </div>`;

    const buildBikeItemListLd = (name, list) => ({
      '@context': 'https://schema.org',
      '@type': 'ItemList',
      name,
      itemListElement: list.map((b, idx) => ({
        '@type': 'ListItem',
        position: idx + 1,
        url: `${SITE_URL}/seo/${lang}/emtb/${b.slug}.html`,
        name: b.fullName
      }))
    });

    // Collection 1: TOP 15 e-MTB 2027 (seo/{lang}/best-emtb-2027.html)
    const bestUrl = `${SITE_URL}/seo/${lang}/best-emtb-2027.html`;
    const bestBody = `
    <div class="breadcrumbs"><a href="index.html">${escapeHtml(L.backToHub)}</a> / <span>${escapeHtml(CL.bestShort)}</span></div>
    <section class="hero">
      <span class="eyebrow">TOP ${bikes.length} Ranking • Season 2027</span>
      <span class="eyebrow green" style="margin-left:6px">${escapeHtml(L.noExtenderBadge)}</span>
      <h1>${escapeHtml(CL.bestTitle)}</h1>
      <p class="lead">${escapeHtml(CL.bestDesc)}</p>
      <div class="cta-row">
        <a class="btn btn-primary" href="${escapeHtml(buildAppHref('../../', lang, '#/emtb'))}">${escapeHtml(L.openApp)} →</a>
        <a class="btn btn-cyan" href="motors/dji-avinox-m2s-ebikes-2027.html">${escapeHtml(CL.avinoxShort)}</a>
        <a class="btn btn-ghost" href="motors/bosch-panasonic-ebikes-2027.html">${escapeHtml(CL.altShort)}</a>
        <a class="btn btn-ghost" href="tools/range-calculator.html">${escapeHtml(L.openCalc)}</a>
      </div>
    </section>
    ${renderBikeRankingTable(bikes, 'emtb/')}
    ${renderBikeCardsGrid(bikes, 'emtb/', '../img/')}
    <div class="card">
      <h2 style="margin-top:0">${escapeHtml(CL.bestFaqQ)}</h2>
      <p style="margin:0;color:var(--muted);font-size:14px">${escapeHtml(CL.bestFaqA)}</p>
    </div>`;
    writeFileEnsureDir(
      path.join(seoRoot, lang, 'best-emtb-2027.html'),
      renderPageShell({
        lang,
        title: CL.bestTitle,
        description: CL.bestDesc,
        canonicalPath: `/seo/${lang}/best-emtb-2027.html`,
        pathSuffix: 'best-emtb-2027.html',
        depthToSeoDir: '../',
        relToRoot: '../../',
        jsonLdObjects: [
          makeBreadcrumbLd([{ name: L.backToHub, url: hubUrl }, { name: CL.bestShort, url: bestUrl }]),
          buildBikeItemListLd(CL.bestTitle, bikes),
          { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: [{ '@type': 'Question', name: CL.bestFaqQ, acceptedAnswer: { '@type': 'Answer', text: CL.bestFaqA } }] }
        ],
        bodyHtml: bestBody
      })
    );
    totalFiles++;

    // Collection 2: DJI Avinox M2S 2027 e-Bikes (seo/{lang}/motors/dji-avinox-m2s-ebikes-2027.html)
    const avinoxBikes = bikes.filter(b => /avinox/i.test(String(b.motorName || '')));
    const avinoxUrl = `${SITE_URL}/seo/${lang}/motors/dji-avinox-m2s-ebikes-2027.html`;
    const avinoxBody = `
    <div class="breadcrumbs"><a href="../index.html">${escapeHtml(L.backToHub)}</a> / <a href="../best-emtb-2027.html">${escapeHtml(CL.bestShort)}</a> / <span>DJI Avinox M2S</span></div>
    <section class="hero">
      <span class="eyebrow green">DJI Avinox M2S • 130–150 Nm • ${avinoxBikes.length} Models</span>
      <h1>${escapeHtml(CL.avinoxTitle)}</h1>
      <p class="lead">${escapeHtml(CL.avinoxDesc)}</p>
      <div class="cta-row">
        <a class="btn btn-primary" href="${escapeHtml(buildAppHref('../../../', lang, '#/emtb/motors'))}">${escapeHtml(TL.mdCta)}</a>
        <a class="btn btn-cyan" href="bosch-panasonic-ebikes-2027.html">${escapeHtml(CL.altShort)}</a>
        <a class="btn btn-ghost" href="../best-emtb-2027.html">${escapeHtml(CL.bestShort)}</a>
      </div>
    </section>
    ${renderBikeRankingTable(avinoxBikes, '../emtb/')}
    ${renderBikeCardsGrid(avinoxBikes, '../emtb/', '../../img/')}
    <div class="card">
      <h2 style="margin-top:0">${escapeHtml(CL.avinoxFaqQ)}</h2>
      <p style="margin:0;color:var(--muted);font-size:14px">${escapeHtml(CL.avinoxFaqA)}</p>
    </div>`;
    writeFileEnsureDir(
      path.join(seoRoot, lang, 'motors', 'dji-avinox-m2s-ebikes-2027.html'),
      renderPageShell({
        lang,
        title: CL.avinoxTitle,
        description: CL.avinoxDesc,
        canonicalPath: `/seo/${lang}/motors/dji-avinox-m2s-ebikes-2027.html`,
        pathSuffix: 'motors/dji-avinox-m2s-ebikes-2027.html',
        depthToSeoDir: '../../',
        relToRoot: '../../../',
        jsonLdObjects: [
          makeBreadcrumbLd([{ name: L.backToHub, url: hubUrl }, { name: CL.bestShort, url: bestUrl }, { name: 'DJI Avinox M2S', url: avinoxUrl }]),
          buildBikeItemListLd(CL.avinoxTitle, avinoxBikes),
          { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: [{ '@type': 'Question', name: CL.avinoxFaqQ, acceptedAnswer: { '@type': 'Answer', text: CL.avinoxFaqA } }] }
        ],
        bodyHtml: avinoxBody
      })
    );
    totalFiles++;

    // Collection 3: Non-DJI Alternatives (Bosch CX Gen 5, Panasonic 936 Wh, Dyname, Gobao)
    const altBikes = bikes.filter(b => !/avinox/i.test(String(b.motorName || '')));
    const altUrl = `${SITE_URL}/seo/${lang}/motors/bosch-panasonic-ebikes-2027.html`;
    const altBody = `
    <div class="breadcrumbs"><a href="../index.html">${escapeHtml(L.backToHub)}</a> / <a href="../best-emtb-2027.html">${escapeHtml(CL.bestShort)}</a> / <span>Bosch Gen 5 &amp; Panasonic</span></div>
    <section class="hero hero-virtual">
      <span class="eyebrow cyan">Bosch CX Gen 5 • Panasonic 936 Wh • Dyname • Gobao</span>
      <h1>${escapeHtml(CL.altTitle)}</h1>
      <p class="lead">${escapeHtml(CL.altDesc)}</p>
      <div class="cta-row">
        <a class="btn btn-primary" href="${escapeHtml(buildAppHref('../../../', lang, '#/emtb/motors'))}">${escapeHtml(TL.mdCta)}</a>
        <a class="btn btn-cyan" href="dji-avinox-m2s-ebikes-2027.html">${escapeHtml(CL.avinoxShort)}</a>
        <a class="btn btn-ghost" href="../best-emtb-2027.html">${escapeHtml(CL.bestShort)}</a>
      </div>
    </section>
    ${renderBikeRankingTable(altBikes, '../emtb/')}
    ${renderBikeCardsGrid(altBikes, '../emtb/', '../../img/')}
    <div class="card">
      <h2 style="margin-top:0">${escapeHtml(CL.altFaqQ)}</h2>
      <p style="margin:0;color:var(--muted);font-size:14px">${escapeHtml(CL.altFaqA)}</p>
    </div>`;
    writeFileEnsureDir(
      path.join(seoRoot, lang, 'motors', 'bosch-panasonic-ebikes-2027.html'),
      renderPageShell({
        lang,
        title: CL.altTitle,
        description: CL.altDesc,
        canonicalPath: `/seo/${lang}/motors/bosch-panasonic-ebikes-2027.html`,
        pathSuffix: 'motors/bosch-panasonic-ebikes-2027.html',
        depthToSeoDir: '../../',
        relToRoot: '../../../',
        jsonLdObjects: [
          makeBreadcrumbLd([{ name: L.backToHub, url: hubUrl }, { name: CL.bestShort, url: bestUrl }, { name: CL.altShort, url: altUrl }]),
          buildBikeItemListLd(CL.altTitle, altBikes),
          { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: [{ '@type': 'Question', name: CL.altFaqQ, acceptedAnswer: { '@type': 'Answer', text: CL.altFaqA } }] }
        ],
        bodyHtml: altBody
      })
    );
    totalFiles++;

    // -------------------------------------------------------------------------
    // 6C) Regional Race Calendars: CZ, SK, PL (seo/{lang}/races-{cz|sk|pl}-2027.html)
    // -------------------------------------------------------------------------
    const regionalDefs = [
      {
        code: 'cz',
        slug: 'races-cz-2027.html',
        title: CL.czTitle,
        desc: CL.czDesc,
        short: CL.czShort,
        faqQ: CL.czFaqQ,
        faqA: CL.czFaqA,
        match: (r) => /\bCZ\b|česk|drásal|holešov|harrachov|pálava|liberec/i.test(`${r.location || ''} ${r.name || ''}`)
      },
      {
        code: 'sk',
        slug: 'races-sk-2027.html',
        title: CL.skTitle,
        desc: CL.skDesc,
        short: CL.skShort,
        faqQ: CL.skFaqQ,
        faqA: CL.skFaqA,
        match: (r) => /\bSK\b|slovens|svätý jur|rajeck|topoľčianky|tatry|svit|hlohovec|bratislav/i.test(`${r.location || ''} ${r.name || ''}`)
      },
      {
        code: 'pl',
        slug: 'races-pl-2027.html',
        title: CL.plTitle,
        desc: CL.plDesc,
        short: CL.plShort,
        faqQ: CL.plFaqQ,
        faqA: CL.plFaqA,
        match: (r) => /\bPL\b|polsk|jakuszyce|bielawa|soví|wisła|wisla|beskyd/i.test(`${r.location || ''} ${r.name || ''}`)
      }
    ];

    for (const reg of regionalDefs) {
      const regRaces = cal.all.filter(reg.match);
      const regUrl = `${SITE_URL}/seo/${lang}/${reg.slug}`;
      const otherRegions = regionalDefs.filter(x => x.code !== reg.code);
      const regBody = `
      <div class="breadcrumbs"><a href="index.html">${escapeHtml(L.backToHub)}</a> / <a href="calendar-2027.html">${escapeHtml(L.calendarHeading)}</a> / <span>${escapeHtml(reg.short)}</span></div>
      <section class="hero">
        <span class="eyebrow">${reg.code.toUpperCase()} • ${regRaces.length} Stages • Season 2027</span>
        <h1>${escapeHtml(reg.title)}</h1>
        <p class="lead">${escapeHtml(reg.desc)}</p>
        <div class="cta-row">
          <a class="btn btn-primary" href="${escapeHtml(buildAppHref('../../', lang, '#/calendar'))}">${escapeHtml(L.openApp)} →</a>
          <a class="btn btn-ghost" href="calendar-2027.html">${escapeHtml(CL.allRacesBtn)} (${cal.all.length})</a>
          ${otherRegions.map(o => `<a class="btn btn-ghost" href="${o.slug}">${escapeHtml(o.short)}</a>`).join('')}
        </div>
      </section>
      <div class="grid" style="margin-bottom:20px">
        ${renderRaceCards(regRaces, false)}
      </div>
      <div class="card">
        <h2 style="margin-top:0">${escapeHtml(reg.faqQ)}</h2>
        <p style="margin:0;color:var(--muted);font-size:14px">${escapeHtml(reg.faqA)}</p>
      </div>`;

      writeFileEnsureDir(
        path.join(seoRoot, lang, reg.slug),
        renderPageShell({
          lang,
          title: reg.title,
          description: reg.desc,
          canonicalPath: `/seo/${lang}/${reg.slug}`,
          pathSuffix: reg.slug,
          depthToSeoDir: '../',
          relToRoot: '../../',
          jsonLdObjects: [
            makeBreadcrumbLd([{ name: L.backToHub, url: hubUrl }, { name: L.calendarHeading, url: calUrl }, { name: reg.short, url: regUrl }]),
            {
              '@context': 'https://schema.org',
              '@type': 'ItemList',
              name: reg.title,
              itemListElement: regRaces.map((r, idx) => ({
                '@type': 'ListItem',
                position: idx + 1,
                item: {
                  '@type': 'SportsEvent',
                  name: r.name,
                  startDate: r.date,
                  location: r.isVirtual
                    ? { '@type': 'VirtualLocation', url: r.website || `${SITE_URL}/seo/${lang}/race/${r.slug}.html` }
                    : { '@type': 'Place', name: r.location || reg.code.toUpperCase() },
                  url: `${SITE_URL}/seo/${lang}/race/${r.slug}.html`
                }
              }))
            },
            { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: [{ '@type': 'Question', name: reg.faqQ, acceptedAnswer: { '@type': 'Answer', text: reg.faqA } }] }
          ],
          bodyHtml: regBody
        })
      );
      totalFiles++;
    }
  }

  // ---------------------------------------------------------------------------
  // 7) Generate root sitemap.xml with xmlns:xhtml hreflang cross-links
  // ---------------------------------------------------------------------------
  const urlEntries = [];

  const pushMultilingualSet = (pathSuffix, priority, changefreq) => {
    for (const lang of LANGS) {
      const loc = `${SITE_URL}/seo/${lang}/${pathSuffix}`;
      const alts = LANGS.map(l => `    <xhtml:link rel="alternate" hreflang="${l}" href="${escapeXml(`${SITE_URL}/seo/${l}/${pathSuffix}`)}" />`);
      alts.push(`    <xhtml:link rel="alternate" hreflang="x-default" href="${escapeXml(`${SITE_URL}/seo/en/${pathSuffix}`)}" />`);
      urlEntries.push(`  <url>\n    <loc>${escapeXml(loc)}</loc>\n    <lastmod>${today}</lastmod>\n    <changefreq>${changefreq}</changefreq>\n    <priority>${priority}</priority>\n${alts.join('\n')}\n  </url>`);
    }
  };

  // Root SPA entry with hreflang links to the 5 language hubs
  const rootAlts = LANGS.map(l => `    <xhtml:link rel="alternate" hreflang="${l}" href="${escapeXml(`${SITE_URL}/seo/${l}/index.html`)}" />`);
  rootAlts.push(`    <xhtml:link rel="alternate" hreflang="x-default" href="${escapeXml(`${SITE_URL}/`)}" />`);
  urlEntries.push(`  <url>\n    <loc>${escapeXml(`${SITE_URL}/`)}</loc>\n    <lastmod>${today}</lastmod>\n    <changefreq>daily</changefreq>\n    <priority>1.0</priority>\n${rootAlts.join('\n')}\n  </url>`);

  pushMultilingualSet('index.html', '0.9', 'weekly');
  pushMultilingualSet('calendar-2027.html', '0.9', 'weekly');
  pushMultilingualSet('best-emtb-2027.html', '0.9', 'weekly');
  pushMultilingualSet('motors/dji-avinox-m2s-ebikes-2027.html', '0.9', 'weekly');
  pushMultilingualSet('motors/bosch-panasonic-ebikes-2027.html', '0.85', 'weekly');
  pushMultilingualSet('races-cz-2027.html', '0.85', 'weekly');
  pushMultilingualSet('races-sk-2027.html', '0.85', 'weekly');
  pushMultilingualSet('races-pl-2027.html', '0.85', 'weekly');
  pushMultilingualSet('tools/range-calculator.html', '0.9', 'monthly');
  pushMultilingualSet('tools/motor-duel-2027.html', '0.9', 'monthly');
  pushMultilingualSet('tools/tire-pressure-sag.html', '0.9', 'monthly');
  pushMultilingualSet('rouvy-academy-business-cup.html', '0.85', 'weekly');
  for (const r of cal.all) {
    pushMultilingualSet(`race/${r.slug}.html`, '0.85', 'weekly');
  }
  for (const bike of bikes) {
    pushMultilingualSet(`emtb/${bike.slug}.html`, '0.85', 'weekly');
  }
  for (const [a, b] of comparePairs) {
    pushMultilingualSet(`compare/${a.slug}-vs-${b.slug}.html`, '0.75', 'monthly');
  }
  for (const n of news) {
    pushMultilingualSet(`news/${n.slug}.html`, '0.7', 'monthly');
  }

  const sitemapXml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
        xmlns:xhtml="http://www.w3.org/1999/xhtml">
${urlEntries.join('\n')}
</urlset>
`;

  writeFileEnsureDir(path.join(REPO_ROOT, 'sitemap.xml'), sitemapXml);
  console.log(`[SEO] Generated ${totalFiles} static HTML pages across 5 languages (${bikes.length} bikes, ${comparePairs.length} duels, ${cal.all.length} races, ${news.length} news, 4 tools/guides) + sitemap.xml (${urlEntries.length} URLs).`);
}

generateAll();
