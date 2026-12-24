#!/usr/bin/env node
/**
 * Central Europe e-MTB Tour 2027 – Static Multilingual SEO & Sitemap Generator
 * ----------------------------------------------------------------------------
 * Zero-dependency generator that reads default data from index.html (or an
 * optional Firebase JSON backup via --data=backup.json) and emits:
 *   - sitemap.xml (with xmlns:xhtml hreflang links for cs/sk/pl/de/en/x-default)
 *   - seo/{cs,sk,pl,de,en}/index.html
 *   - seo/{cs,sk,pl,de,en}/calendar-2027.html
 *   - seo/{cs,sk,pl,de,en}/emtb/{slug}.html
 *   - seo/{cs,sk,pl,de,en}/compare/{slugA}-vs-{slugB}.html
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
for (const a of args) {
  if (a.startsWith('--domain=')) SITE_URL = a.slice('--domain='.length).replace(/\/+$/, '');
  if (a.startsWith('--data=')) DATA_FILE = path.resolve(process.cwd(), a.slice('--data='.length));
}

const LANGS = ['cs', 'sk', 'pl', 'de', 'en'];
const LOCALE_MAP = { cs: 'cs_CZ', sk: 'sk_SK', pl: 'pl_PL', de: 'de_DE', en: 'en_US' };
const LANG_NAMES = { cs: 'CZ', sk: 'SK', pl: 'PL', de: 'DE', en: 'EN' };

const I18N = {
  cs: {
    brand: 'Central Europe e-MTB Tour 2027',
    subtitle: 'Oficiální mezinárodní e-MTB maratonská série (CZ • SK • PL • DE) + ROUVY Virtual',
    hubTitle: 'Central Europe e-MTB Tour 2027 – Kalendář, Žebříčky & e-MTB Speciály',
    hubDesc: 'Mezinárodní závodní série e-MTB maratonů 2027 ve střední Evropě. Průběžné žebříčky, kalendář závodů, nezávislé recenze e-biků bez extenderu, kalkulačka dojezdu a 1 vs. 1 srovnání.',
    openApp: 'Otevřít interaktivní portál',
    openReview: 'Otevřít plnou recenzi & galerii',
    openCompare: 'Otevřít interaktivní 1 vs. 1 srovnání',
    openQuiz: '30s Průvodce výběrem e-biku',
    openCalc: 'Kalkulačka dojezdu na maraton',
    openRace: 'Detail závodu & mapa trasy',
    calendarTitle: 'Kalendář závodů 2027 – Central Europe e-MTB Tour & ROUVY',
    calendarDesc: 'Kompletní rozpis etap Central Europe e-MTB Tour 2027 a zimní virtuální série ROUVY. Termíny, lokality, kilometry, převýšení a profily tratí.',
    calendarHeading: 'Kalendář sezóny 2027',
    toursSection: 'Klasické maratony (Tours)',
    virtualSection: 'Virtuální série (ROUVY)',
    emtbCatalogHeading: 'e-MTB Speciály 2027 – Recenze & Hodnocení bez extenderu',
    compareHeading: 'Populární 1 vs. 1 srovnání e-biků',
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
    reviewTitle: 'Detailní pohled na model',
    compareWithTitle: 'Porovnat tento e-bike 1 vs. 1',
    otherBikesTitle: 'Další e-MTB speciály v katalogu',
    backToHub: 'Přehled série',
    dateLabel: 'Datum',
    locationLabel: 'Lokalita',
    paramsLabel: 'Parametry trasy',
    stageLabel: 'Stage',
    compareTitlePrefix: 'Srovnání e-biků 2027:',
    compareDescTpl: (a, b) => `Přímé 1 vs. 1 srovnání ${a} vs. ${b} pro e-MTB maratony 2027 (bez extenderu). Porovnání motoru, baterie, hmotnosti v sérii i závodním tuningu a cen.`,
    reviewTitleTpl: (name) => `${name} – Recenze & Závodní test e-MTB 2027`,
    reviewDescTpl: (name, motor, wh, kg, score) => `Podrobná recenze ${name} pro e-MTB maratony 2027 bez extenderu. Motor ${motor}, baterie ${wh} Wh, hmotnost ${kg} kg, hodnocení ${score}/10.`,
    specParam: 'Parametr',
    winnerBadge: 'Vyšší skóre',
    footerNote: 'Statická SEO verze pro vyhledávače • Interaktivní data, kalkulačka, GPX profily a žebříčky jsou dostupné v hlavní aplikaci.'
  },
  sk: {
    brand: 'Central Europe e-MTB Tour 2027',
    subtitle: 'Oficiálna medzinárodná e-MTB maratónska séria (CZ • SK • PL • DE) + ROUVY Virtual',
    hubTitle: 'Central Europe e-MTB Tour 2027 – Kalendár, Rebríčky & e-MTB Špeciály',
    hubDesc: 'Medzinárodná pretekárska séria e-MTB maratónov 2027 v strednej Európe. Rebríčky, kalendár pretekov, recenzie e-bikov bez extendera, kalkulačka dojazdu a 1 vs. 1 porovnanie.',
    openApp: 'Otvoriť interaktívny portál',
    openReview: 'Otvoriť plnú recenziu & galériu',
    openCompare: 'Otvoriť interaktívne 1 vs. 1 porovnanie',
    openQuiz: '30s Sprievodca výberom e-biku',
    openCalc: 'Kalkulačka dojazdu na maratón',
    openRace: 'Detail pretekov & mapa trasy',
    calendarTitle: 'Kalendár pretekov 2027 – Central Europe e-MTB Tour & ROUVY',
    calendarDesc: 'Kompletný rozpis etáp Central Europe e-MTB Tour 2027 a zimnej virtuálnej série ROUVY. Termíny, lokality, kilometre a prevýšenia.',
    calendarHeading: 'Kalendár sezóny 2027',
    toursSection: 'Klasické maratóny (Tours)',
    virtualSection: 'Virtuálna séria (ROUVY)',
    emtbCatalogHeading: 'e-MTB Špeciály 2027 – Recenzie & Hodnotenie bez extendera',
    compareHeading: 'Populárne 1 vs. 1 porovnania e-bikov',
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
    reviewTitle: 'Detailný pohľad na model',
    compareWithTitle: 'Porovnať tento e-bike 1 vs. 1',
    otherBikesTitle: 'Ďalšie e-MTB špeciály v katalógu',
    backToHub: 'Prehľad série',
    dateLabel: 'Dátum',
    locationLabel: 'Lokalita',
    paramsLabel: 'Parametre trasy',
    stageLabel: 'Stage',
    compareTitlePrefix: 'Porovnanie e-bikov 2027:',
    compareDescTpl: (a, b) => `Priame 1 vs. 1 porovnanie ${a} vs. ${b} pre e-MTB maratóny 2027 (bez extendera). Porovnanie motora, batérie, hmotnosti a cien.`,
    reviewTitleTpl: (name) => `${name} – Recenzia & Závodný test e-MTB 2027`,
    reviewDescTpl: (name, motor, wh, kg, score) => `Podrobná recenzia ${name} pre e-MTB maratóny 2027 bez extendera. Motor ${motor}, batéria ${wh} Wh, hmotnosť ${kg} kg, hodnotenie ${score}/10.`,
    specParam: 'Parameter',
    winnerBadge: 'Vyššie skóre',
    footerNote: 'Statická SEO verzia pre vyhľadávače • Interaktívne dáta, kalkulačka, GPX profily a rebríčky sú dostupné v hlavnej aplikácii.'
  },
  pl: {
    brand: 'Central Europe e-MTB Tour 2027',
    subtitle: 'Oficjalna międzynarodowa seria maratonów e-MTB (CZ • SK • PL • DE) + ROUVY Virtual',
    hubTitle: 'Central Europe e-MTB Tour 2027 – Kalendarz, Klasyfikacje & Testy e-MTB',
    hubDesc: 'Międzynarodowa seria wyścigów maratonów e-MTB 2027 w Europie Środkowej. Kalendarz wyścigów, rankingi, testy rowerów elektrycznych bez range extendera, kalkulator zasięgu i porównania 1 vs. 1.',
    openApp: 'Otwórz interaktywny portal',
    openReview: 'Otwórz pełną recenzję i galerię',
    openCompare: 'Otwórz interaktywne porównanie 1 vs. 1',
    openQuiz: '30-sek. Przewodnik wyboru e-bike',
    openCalc: 'Kalkulator zasięgu na maraton',
    openRace: 'Szczegóły wyścigu i mapa trasy',
    calendarTitle: 'Kalendarz wyścigów 2027 – Central Europe e-MTB Tour & ROUVY',
    calendarDesc: 'Pełny harmonogram etapów Central Europe e-MTB Tour 2027 i zimowej serii wirtualnej ROUVY. Daty, lokalizacje, dystanse i przewyższenia.',
    calendarHeading: 'Kalendarz sezonu 2027',
    toursSection: 'Klasyczne maratony (Tours)',
    virtualSection: 'Seria wirtualna (ROUVY)',
    emtbCatalogHeading: 'Rowery e-MTB 2027 – Recenzje i Oceny bez extendera',
    compareHeading: 'Popularne porównania e-bike 1 vs. 1',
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
    reviewTitle: 'Szczegółowy opis modelu',
    compareWithTitle: 'Porównaj ten e-bike 1 vs. 1',
    otherBikesTitle: 'Inne rowery e-MTB w katalogu',
    backToHub: 'Przegląd serii',
    dateLabel: 'Data',
    locationLabel: 'Lokalizacja',
    paramsLabel: 'Parametry trasy',
    stageLabel: 'Stage',
    compareTitlePrefix: 'Porównanie e-bike 2027:',
    compareDescTpl: (a, b) => `Bezpośrednie porównanie 1 vs. 1: ${a} vs. ${b} na maratony e-MTB 2027 (bez extendera). Silnik, bateria, waga seryjna i wyścigowa oraz cena.`,
    reviewTitleTpl: (name) => `${name} – Recenzja i Test wyścigowy e-MTB 2027`,
    reviewDescTpl: (name, motor, wh, kg, score) => `Szczegółowa recenzja ${name} do maratonów e-MTB 2027 bez extendera. Silnik ${motor}, bateria ${wh} Wh, waga ${kg} kg, ocena ${score}/10.`,
    specParam: 'Parametr',
    winnerBadge: 'Wyższa ocena',
    footerNote: 'Statyczna wersja SEO dla wyszukiwarek • Interaktywne dane, kalkulator, profile GPX i rankingi dostępne są w głównej aplikacji.'
  },
  de: {
    brand: 'Central Europe e-MTB Tour 2027',
    subtitle: 'Offizielle internationale e-MTB-Marathon-Serie (CZ • SK • PL • DE) + ROUVY Virtual',
    hubTitle: 'Central Europe e-MTB Tour 2027 – Kalender, Rankings & e-MTB Tests',
    hubDesc: 'Internationale e-MTB-Marathon-Rennserie 2027 in Mitteleuropa. Rennkalender, Ranglisten, unabhängige e-Bike-Tests ohne Range Extender, Reichweitenrechner und 1-vs.-1-Vergleiche.',
    openApp: 'Interaktives Portal öffnen',
    openReview: 'Vollständigen Test & Galerie öffnen',
    openCompare: 'Interaktiven 1-vs.-1-Vergleich öffnen',
    openQuiz: '30-Sek. e-Bike Kaufberater',
    openCalc: 'Marathon-Reichweitenrechner',
    openRace: 'Renndetails & Streckenkarte',
    calendarTitle: 'Rennkalender 2027 – Central Europe e-MTB Tour & ROUVY',
    calendarDesc: 'Vollständiger Etappenplan der Central Europe e-MTB Tour 2027 und der virtuellen Winterserie auf ROUVY. Termine, Orte, Distanzen und Höhenmeter.',
    calendarHeading: 'Saisonkalender 2027',
    toursSection: 'Klassische Marathons (Tours)',
    virtualSection: 'Virtuelle Serie (ROUVY)',
    emtbCatalogHeading: 'e-MTB Race-Bikes 2027 – Tests & Bewertungen ohne Extender',
    compareHeading: 'Beliebte 1-vs.-1 e-Bike Vergleiche',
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
    reviewTitle: 'Detaillierter Modelleindruck',
    compareWithTitle: 'Dieses e-Bike 1 vs. 1 vergleichen',
    otherBikesTitle: 'Weitere e-MTB Race-Bikes im Katalog',
    backToHub: 'Serienübersicht',
    dateLabel: 'Datum',
    locationLabel: 'Ort',
    paramsLabel: 'Streckendaten',
    stageLabel: 'Stage',
    compareTitlePrefix: 'e-Bike Vergleich 2027:',
    compareDescTpl: (a, b) => `Direkter 1-vs.-1-Vergleich ${a} vs. ${b} für e-MTB-Marathons 2027 (ohne Extender). Motor, Akku, Gewicht (Serie vs. Race-Tuning) und Preis.`,
    reviewTitleTpl: (name) => `${name} – Test & Race-Bewertung e-MTB 2027`,
    reviewDescTpl: (name, motor, wh, kg, score) => `Ausführlicher Testbericht zum ${name} für e-MTB-Marathons 2027 ohne Extender. Motor ${motor}, Akku ${wh} Wh, Gewicht ${kg} kg, Wertung ${score}/10.`,
    specParam: 'Merkmal',
    winnerBadge: 'Höhere Wertung',
    footerNote: 'Statische SEO-Seite für Suchmaschinen • Interaktive Daten, Rechner, GPX-Profile und Ranglisten finden Sie in der Haupt-App.'
  },
  en: {
    brand: 'Central Europe e-MTB Tour 2027',
    subtitle: 'Official International e-MTB Marathon Series (CZ • SK • PL • DE) + ROUVY Virtual',
    hubTitle: 'Central Europe e-MTB Tour 2027 – Race Calendar, Standings & e-MTB Reviews',
    hubDesc: 'International e-MTB marathon racing series 2027 across Central Europe. Race calendar, live standings, no-extender e-bike reviews, marathon range calculator and 1 vs. 1 comparisons.',
    openApp: 'Open Interactive Portal',
    openReview: 'Open Full Review & Gallery',
    openCompare: 'Open Interactive 1 vs. 1 Comparison',
    openQuiz: '30-Sec e-Bike Advisor Quiz',
    openCalc: 'Marathon Range Calculator',
    openRace: 'Race Detail & Course Map',
    calendarTitle: '2027 Race Calendar – Central Europe e-MTB Tour & ROUVY',
    calendarDesc: 'Full 2027 race calendar for Central Europe e-MTB Tour and ROUVY Virtual Series. Dates, venues, distances, elevation gain and course profiles.',
    calendarHeading: '2027 Season Calendar',
    toursSection: 'Classic Marathons (Tours)',
    virtualSection: 'Virtual Series (ROUVY)',
    emtbCatalogHeading: '2027 e-MTB Race Bikes – Reviews & No-Extender Ratings',
    compareHeading: 'Popular 1 vs. 1 e-Bike Head-to-Head Duels',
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
    reviewTitle: 'Model Overview',
    compareWithTitle: 'Compare this e-Bike 1 vs. 1',
    otherBikesTitle: 'More e-MTB Race Bikes in Catalog',
    backToHub: 'Series Overview',
    dateLabel: 'Date',
    locationLabel: 'Location',
    paramsLabel: 'Course Specs',
    stageLabel: 'Stage',
    compareTitlePrefix: '2027 e-Bike Comparison:',
    compareDescTpl: (a, b) => `Direct 1 vs. 1 comparison of ${a} vs. ${b} for 2027 e-MTB marathons (no range extender). Motor, battery, stock vs. race-tuned weight and price.`,
    reviewTitleTpl: (name) => `${name} – 2027 e-MTB Marathon Review & Rating`,
    reviewDescTpl: (name, motor, wh, kg, score) => `In-depth review of ${name} for 2027 e-MTB marathons without range extender. Motor ${motor}, ${wh} Wh battery, ${kg} kg weight, rated ${score}/10.`,
    specParam: 'Specification',
    winnerBadge: 'Higher Score',
    footerNote: 'Static SEO landing page for search engines • Interactive data, range calculator, GPX profiles and live standings are available in the main app.'
  }
};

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
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '') || 'item';
}

/**
 * Extract a JS array literal declaration (e.g. `const defaultEmtbModels = [ ... ];`)
 * from index.html and evaluate it cleanly in an isolated VM context.
 */
function extractJsArrayFromHtml(html, varPattern) {
  const match = html.match(varPattern);
  if (!match) return [];
  const startIdx = match.index + match[0].length - 1; // points at '['
  let depth = 0;
  let inSingle = false;
  let inDouble = false;
  let inTemplate = false;
  let escaped = false;
  let endIdx = -1;

  for (let i = startIdx; i < html.length; i++) {
    const ch = html[i];
    if (escaped) {
      escaped = false;
      continue;
    }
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
      if (depth === 0) {
        endIdx = i;
        break;
      }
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
  const html = fs.readFileSync(INDEX_PATH, 'utf8');
  const emtbModels = extractJsArrayFromHtml(html, /const\s+defaultEmtbModels\s*=\s*\[/);
  const calendar = extractJsArrayFromHtml(html, /let\s+defaultCalendar\s*=\s*\[/);
  const newsItems = extractJsArrayFromHtml(html, /const\s+defaultNewsItems\s*=\s*\[/);
  console.log(`[SEO] Extracted from index.html: ${emtbModels.length} e-MTB models, ${calendar.length} calendar races, ${newsItems.length} news items.`);
  return { emtbModels, calendar, newsItems };
}

function normalizeBikes(rawBikes) {
  return (rawBikes || [])
    .filter(b => b && b.published !== false)
    .map(b => {
      const brand = String(b.brand || '').trim();
      const model = String(b.model || '').trim();
      const slug = String(b.slug || slugify(`${brand}-${model}`)).trim();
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
        pros: Array.isArray(b.pros) ? b.pros : [],
        cons: Array.isArray(b.cons) ? b.cons : []
      };
    })
    .sort((a, b) => b.scoreOverallNum - a.scoreOverallNum);
}

function normalizeCalendar(rawCal) {
  const list = (rawCal || []).filter(r => r && r.name).map(r => {
    const isVirtual = Boolean(r.isVirtual || /rouvy|virtual/i.test(`${r.params || ''} ${r.name || ''} ${r.type || ''}`));
    return {
      ...r,
      id: String(r.id || slugify(r.name)),
      isVirtual,
      date: String(r.date || '2027-01-01')
    };
  });
  const tours = list.filter(r => !r.isVirtual).sort((a, b) => a.date.localeCompare(b.date)).map((r, i) => ({ ...r, stageNum: i + 1 }));
  const virtuals = list.filter(r => r.isVirtual).sort((a, b) => a.date.localeCompare(b.date)).map((r, i) => ({ ...r, stageNum: i + 1 }));
  return { tours, virtuals, all: [...virtuals, ...tours] };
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
.kpi-label{font-size:11px;text-transform:uppercase;letter-spacing:.07em;color:var(--dim);font-weight:700}
.kpi-val{font-size:20px;font-weight:900;font-variant-numeric:tabular-nums;color:#fff}
.kpi-val.yellow{color:var(--yellow)}
.kpi-val.green{color:var(--green)}
.score-pill{display:inline-flex;align-items:center;justify-content:center;padding:4px 10px;border-radius:9px;background:rgba(250,204,21,.15);border:1px solid rgba(250,204,21,.4);color:var(--yellow);font-weight:900;font-size:14px;font-variant-numeric:tabular-nums}
.bar-row{display:flex;flex-direction:column;gap:5px}
.bar-top{display:flex;justify-content:space-between;font-size:12px;color:var(--muted);font-weight:700}
.bar-track{height:7px;background:#090C10;border-radius:999px;overflow:hidden;border:1px solid var(--border)}
.bar-fill{height:100%;background:linear-gradient(90deg,var(--cyan),var(--yellow));border-radius:999px}
table{width:100%;border-collapse:collapse;background:var(--card);border:1px solid var(--border);border-radius:14px;overflow:hidden;font-size:13px}
th,td{padding:11px 14px;border-bottom:1px solid var(--border);text-align:left}
th{background:rgba(255,255,255,.03);color:var(--muted);font-size:11px;text-transform:uppercase;letter-spacing:.06em;font-weight:800}
tr:last-child td{border-bottom:none}
ul.clean{margin:0;padding-left:18px;color:var(--muted);font-size:14px}
ul.clean li{margin-bottom:6px}
.tag{display:inline-block;font-size:11px;font-weight:800;padding:3px 8px;border-radius:6px;background:rgba(255,255,255,.06);color:var(--muted)}
footer{border-top:1px solid var(--border);padding:24px 0 36px;color:var(--dim);font-size:12px}
.breadcrumbs{font-size:12px;color:var(--dim);margin-bottom:14px;display:flex;gap:8px;flex-wrap:wrap}
.breadcrumbs a:hover{color:var(--yellow)}
@media(max-width:600px){.hero{padding:18px}th,td{padding:9px 10px}}
`;

function renderPageShell({ lang, title, description, canonicalPath, pathSuffix, depthToSeoDir, relToRoot, jsonLdObjects, bodyHtml }) {
  const L = I18N[lang];
  const canonicalUrl = `${SITE_URL}${canonicalPath}`;
  const jsonLdScripts = (jsonLdObjects || [])
    .map(obj => `  <script type="application/ld+json">${JSON.stringify(obj).replace(/</g, '\\u003c')}</script>`)
    .join('\n');

  return `<!DOCTYPE html>
<html lang="${lang}">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${escapeHtml(title)}</title>
  <meta name="description" content="${escapeHtml(description)}">
  <meta name="robots" content="index, follow">
  <link rel="canonical" href="${escapeHtml(canonicalUrl)}">
  <link rel="icon" href="/favicon.ico" sizes="48x48">
  <link rel="icon" type="image/png" sizes="96x96" href="${escapeHtml(`${SITE_URL}/favicon-96x96.png`)}">
  <link rel="icon" type="image/png" sizes="48x48" href="${escapeHtml(`${SITE_URL}/favicon-48x48.png`)}">
  <link rel="icon" type="image/svg+xml" href="${escapeHtml(`${SITE_URL}/favicon.svg`)}">
  <link rel="apple-touch-icon" sizes="180x180" href="${escapeHtml(`${SITE_URL}/apple-touch-icon.png`)}">
${buildHreflangTags(pathSuffix)}
  <meta property="og:type" content="website">
  <meta property="og:site_name" content="${escapeHtml(L.brand)}">
  <meta property="og:locale" content="${LOCALE_MAP[lang]}">
  <meta property="og:title" content="${escapeHtml(title)}">
  <meta property="og:description" content="${escapeHtml(description)}">
  <meta property="og:url" content="${escapeHtml(canonicalUrl)}">
  <meta property="og:image" content="${escapeHtml(`${SITE_URL}/og-cover.jpg`)}">
  <meta property="og:image:width" content="1200">
  <meta property="og:image:height" content="630">
  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:title" content="${escapeHtml(title)}">
  <meta name="twitter:description" content="${escapeHtml(description)}">
  <meta name="twitter:image" content="${escapeHtml(`${SITE_URL}/og-cover.jpg`)}">
${jsonLdScripts}
  <style>${SHARED_CSS}</style>
</head>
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
      <div>© 2027 ${escapeHtml(L.brand)} • info@ceemtbtour.eu</div>
      <div>${escapeHtml(L.footerNote)}</div>
    </div>
  </footer>
</body>
</html>
`;
}

function buildComparePairs(bikes) {
  const top = bikes.slice(0, 5);
  const pairs = [];
  for (let i = 0; i < top.length; i++) {
    for (let j = i + 1; j < top.length; j++) {
      pairs.push([top[i], top[j]]);
    }
  }
  return pairs.slice(0, 8);
}

function writeFileEnsureDir(filePath, content) {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, content, 'utf8');
}

function generateAll() {
  const raw = loadSourceData();
  const bikes = normalizeBikes(raw.emtbModels);
  const cal = normalizeCalendar(raw.calendar);
  const comparePairs = buildComparePairs(bikes);
  const today = new Date().toISOString().slice(0, 10);

  // Clean previous generated seo/ dir so removed bikes do not leave stale files
  const seoRoot = path.join(REPO_ROOT, 'seo');
  if (fs.existsSync(seoRoot)) {
    fs.rmSync(seoRoot, { recursive: true, force: true });
  }

  let totalFiles = 0;

  for (const lang of LANGS) {
    const L = I18N[lang];

    // 1) Language Hub: seo/{lang}/index.html
    const hubJsonLd = [
      {
        '@context': 'https://schema.org',
        '@type': 'SportsOrganization',
        name: L.brand,
        url: `${SITE_URL}/seo/${lang}/index.html`,
        sport: 'Mountain Biking / e-MTB Marathon',
        email: 'info@ceemtbtour.eu',
        areaServed: ['CZ', 'SK', 'PL', 'DE']
      }
    ];

    const hubBody = `
    <section class="hero">
      <span class="eyebrow">Pro Racing Series 2027 • CZ / SK / PL / DE</span>
      <h1>${escapeHtml(L.hubTitle)}</h1>
      <p class="lead">${escapeHtml(L.hubDesc)}</p>
      <div class="cta-row">
        <a class="btn btn-primary" href="${escapeHtml(buildAppHref('../../', lang, '#/news'))}">${escapeHtml(L.openApp)} →</a>
        <a class="btn btn-cyan" href="${escapeHtml(buildAppHref('../../', lang, '#/emtb/quiz'))}">${escapeHtml(L.openQuiz)}</a>
        <a class="btn btn-ghost" href="calendar-2027.html">${escapeHtml(L.calendarHeading)} (${cal.all.length})</a>
      </div>
    </section>

    <h2>${escapeHtml(L.emtbCatalogHeading)}</h2>
    <div class="grid grid-3">
      ${bikes.map(b => `
      <article class="card">
        <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:8px">
          <div>
            <span class="tag">${escapeHtml(b.category === 'light' ? L.catLight : L.catFull)}</span>
            <h3 style="margin:6px 0 2px;font-size:17px;font-weight:900">${escapeHtml(b.fullName)}</h3>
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

    <h2>${escapeHtml(L.compareHeading)}</h2>
    <div class="grid grid-2">
      ${comparePairs.map(([a, b]) => `
      <a class="card" href="compare/${escapeHtml(a.slug)}-vs-${escapeHtml(b.slug)}.html">
        <div style="font-size:11px;font-weight:800;color:var(--cyan);text-transform:uppercase;letter-spacing:.08em">1 vs. 1 Head-to-Head</div>
        <div style="font-size:16px;font-weight:900">${escapeHtml(a.fullName)} <span style="color:var(--yellow)">vs.</span> ${escapeHtml(b.fullName)}</div>
        <div style="font-size:12px;color:var(--muted)">${a.scoreOverallStr}/10 (${a.batteryWh} Wh, ${a.weightKg} kg) • ${b.scoreOverallStr}/10 (${b.batteryWh} Wh, ${b.weightKg} kg)</div>
      </a>`).join('')}
    </div>

    <h2>${escapeHtml(L.calendarHeading)}</h2>
    <div class="card">
      <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:12px">
        <div>
          <div style="font-weight:800;font-size:16px">${cal.tours.length} ${escapeHtml(L.toursSection)} • ${cal.virtuals.length} ${escapeHtml(L.virtualSection)}</div>
          <div style="font-size:13px;color:var(--muted)">${escapeHtml(L.calendarDesc)}</div>
        </div>
        <a class="btn btn-primary" href="calendar-2027.html">${escapeHtml(L.calendarHeading)} →</a>
      </div>
    </div>`;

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

    // 2) Calendar Page: seo/{lang}/calendar-2027.html
    const calJsonLd = [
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
            location: {
              '@type': 'Place',
              name: r.location || 'Central Europe'
            },
            description: r.params || '',
            url: `${SITE_URL}/${lang === 'cs' ? '' : `?lang=${lang}`}#/calendar/${encodeURIComponent(r.id)}`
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
        <h3 style="margin:4px 0 0;font-size:19px;font-weight:900">${escapeHtml(r.name)}</h3>
        <div style="font-size:13px;color:var(--muted)">${escapeHtml(r.params || '')}</div>
        <div class="cta-row" style="margin-top:6px">
          <a class="btn btn-ghost" href="${escapeHtml(buildAppHref('../../', lang, `#/calendar/${encodeURIComponent(r.id)}`))}">${escapeHtml(L.openRace)} →</a>
        </div>
      </article>`).join('');

    const calBody = `
    <div class="breadcrumbs"><a href="index.html">${escapeHtml(L.backToHub)}</a> / <span>${escapeHtml(L.calendarHeading)}</span></div>
    <section class="hero">
      <span class="eyebrow">${cal.all.length} Races • Season 2027</span>
      <h1>${escapeHtml(L.calendarTitle)}</h1>
      <p class="lead">${escapeHtml(L.calendarDesc)}</p>
      <div class="cta-row">
        <a class="btn btn-primary" href="${escapeHtml(buildAppHref('../../', lang, '#/calendar'))}">${escapeHtml(L.openApp)} →</a>
        <a class="btn btn-cyan" href="${escapeHtml(buildAppHref('../../', lang, '#/emtb'))}">${escapeHtml(L.openCalc)}</a>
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

    // 3) Individual e-MTB Review Pages: seo/{lang}/emtb/{slug}.html
    for (const bike of bikes) {
      const reviewTitle = L.reviewTitleTpl(bike.fullName);
      const reviewDesc = L.reviewDescTpl(bike.fullName, bike.motorName || `${bike.motorNm} Nm`, bike.batteryWh, bike.weightKg, bike.scoreOverallStr);
      const relatedPairs = comparePairs.filter(([a, b]) => a.slug === bike.slug || b.slug === bike.slug);
      const otherBikes = bikes.filter(b => b.slug !== bike.slug).slice(0, 4);

      const bikeJsonLd = [
        {
          '@context': 'https://schema.org',
          '@type': 'Product',
          name: bike.fullName,
          brand: { '@type': 'Brand', name: bike.brand },
          category: bike.category === 'light' ? 'Light e-MTB' : 'Full-Power e-MTB',
          description: reviewDesc,
          offers: bike.priceEur > 0 ? {
            '@type': 'Offer',
            priceCurrency: 'EUR',
            price: bike.priceEur,
            availability: 'https://schema.org/InStock',
            url: `${SITE_URL}/seo/${lang}/emtb/${bike.slug}.html`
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
          <div>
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
        <div class="cta-row">
          <a class="btn btn-primary" href="${escapeHtml(buildAppHref('../../../', lang, `#/emtb/${encodeURIComponent(bike.slug)}`))}">${escapeHtml(L.openReview)} →</a>
          <a class="btn btn-cyan" href="${escapeHtml(buildAppHref('../../../', lang, '#/emtb/quiz'))}">${escapeHtml(L.openQuiz)}</a>
          <a class="btn btn-ghost" href="${escapeHtml(buildAppHref('../../../', lang, '#/emtb'))}">${escapeHtml(L.openCalc)}</a>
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
          <h2 style="margin-top:0">${escapeHtml(L.prosTitle)} & ${escapeHtml(L.consTitle)}</h2>
          ${bike.pros.length ? `<ul class="clean">${bike.pros.map(p => `<li>✓ ${escapeHtml(p)}</li>`).join('')}</ul>` : ''}
          ${bike.cons.length ? `<ul class="clean" style="margin-top:10px;color:#fca5a5">${bike.cons.map(c => `<li>– ${escapeHtml(c)}</li>`).join('')}</ul>` : ''}
        </div>
      </div>

      ${bike.reviewText ? `
      <div class="card" style="margin-top:16px">
        <h2 style="margin-top:0">${escapeHtml(L.reviewTitle)}</h2>
        ${String(bike.reviewText).split(/\n\s*\n/).map(p => `<p style="margin:0 0 10px;color:var(--muted);font-size:14px">${escapeHtml(p.trim())}</p>`).join('')}
        ${bike.raceSetupTip ? `<div style="margin-top:8px;padding:12px 14px;border-radius:10px;background:rgba(250,204,21,.08);border:1px solid rgba(250,204,21,.25);font-size:13px"><strong style="color:var(--yellow)">${escapeHtml(L.raceTipTitle)}:</strong> ${escapeHtml(bike.raceSetupTip)}</div>` : ''}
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
          jsonLdObjects: bikeJsonLd,
          bodyHtml: bikeBody
        })
      );
      totalFiles++;
    }

    // 4) 1 vs. 1 Head-to-Head Compare Pages: seo/{lang}/compare/{slugA}-vs-{slugB}.html
    for (const [a, b] of comparePairs) {
      const pairSlug = `${a.slug}-vs-${b.slug}`;
      const cmpTitle = `${L.compareTitlePrefix} ${a.fullName} vs. ${b.fullName}`;
      const cmpDesc = L.compareDescTpl(a.fullName, b.fullName);
      const cmpHash = `#/emtb/compare/${encodeURIComponent(a.slug)}/${encodeURIComponent(b.slug)}`;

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

      <table>
        <thead>
          <tr>
            <th>${escapeHtml(L.specParam)}</th>
            <th>${escapeHtml(a.fullName)}</th>
            <th>${escapeHtml(b.fullName)}</th>
          </tr>
        </thead>
        <tbody>
          <tr><td><strong>${escapeHtml(L.overallRating)}</strong></td><td style="color:var(--yellow);font-weight:900">${a.scoreOverallStr} / 10</td><td style="color:var(--yellow);font-weight:900">${b.scoreOverallStr} / 10</td></tr>
          <tr><td>${escapeHtml(L.motor)}</td><td>${escapeHtml(a.motorName)} (${a.motorNm} Nm / ${a.motorW} W)</td><td>${escapeHtml(b.motorName)} (${b.motorNm} Nm / ${b.motorW} W)</td></tr>
          <tr><td>${escapeHtml(L.battery)}</td><td>${a.batteryWh} Wh</td><td>${b.batteryWh} Wh</td></tr>
          <tr><td>${escapeHtml(L.weightStock)}</td><td>${a.weightKg} kg</td><td>${b.weightKg} kg</td></tr>
          <tr><td>${escapeHtml(L.weightTuned)}</td><td style="color:var(--green)">${a.raceTargetWeightKg ? `${a.raceTargetWeightKg} kg` : '—'}</td><td style="color:var(--green)">${b.raceTargetWeightKg ? `${b.raceTargetWeightKg} kg` : '—'}</td></tr>
          <tr><td>${escapeHtml(L.travel)}</td><td>${a.travelFrontMm} / ${a.travelRearMm} mm</td><td>${b.travelFrontMm} / ${b.travelRearMm} mm</td></tr>
          <tr><td>${escapeHtml(L.price)}</td><td>${escapeHtml(formatPrice(a, lang))}</td><td>${escapeHtml(formatPrice(b, lang))}</td></tr>
        </tbody>
      </table>`;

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
          jsonLdObjects: [],
          bodyHtml: cmpBody
        })
      );
      totalFiles++;
    }
    const TOOLS_SEO = {
      cs: {
        secHeading: 'Technické nástroje, Kalkulačky & Průvodci 2027',
        rcTitle: 'e-MTB Kalkulačka dojezdu na maraton (bez extenderu) 2027',
        rcDesc: 'Spočítejte si reálný dojezd elektrokola v kopcích bez přídavného extenderu. Podpora baterií 400–900 Wh, vlastního GPX profilu, počasí a závodního i turistického tempa.',
        rcCta: 'Spustit kalkulačku dojezdu →',
        mdTitle: 'Souboj motorů 2027: DJI Avinox M2S vs. Bosch CX Gen 5 vs. Shimano EP801',
        mdDesc: 'Velké srovnání 32 e-MTB motorů sezóny 2027: krouticí moment (Nm), špičkový výkon (W), hmotnost, poměr síla/váha, odpor nad 25 km/h a efektivita na maratonech.',
        mdCta: 'Porovnat 32 motorů 1 vs. 1 →',
        tsTitle: 'Kalkulačka tlaku plášťů (29" / Mullet / 27,5") & SAG odpružení e-MTB',
        tsDesc: 'Během 15 sekund nastavte ideální tlak bezdušových plášťů (bar / PSI) i SAG vidlice a tlumiče pro váš e-bike na sucho, mokro, kameny i klasický maraton.',
        tsCta: 'Spočítat tlak plášťů & SAG →',
        raTitle: 'ROUVY Akademie pro nováčky, Odznak FINISHER 2027 & Firemní pohár',
        raDesc: 'Jak odjet první virtuální závod na ROUVY za 3 minuty, jak získat digitální odznak FINISHER 2027 za 3 etapy a jak přihlásit 2–4 kolegy do Firemního poháru 2027.',
        raCta: 'Otevřít ROUVY Akademii & Firemní pohár →',
        rcFaqQ: 'Kolik km ujede e-bike s 800 Wh baterií v kopcích bez extenderu?',
        rcFaqA: 'V závodním maratonském tempu (80 kg jezdec + 21 kg e-bike, suchý povrch) zvládne 800 Wh baterie bez extenderu přibližně 55–68 km při převýšení 1 400–1 800 m. V turistickém režimu ECO/TOUR pak 85–110 km.',
        mdFaqQ: 'Který e-MTB motor má v roce 2027 nejlepší poměr výkonu a hmotnosti?',
        mdFaqA: 'Mezi Full-Power pohony vyniká DJI Avinox M2S (150 Nm / 2,52 kg) a DJI Avinox M1 (120 Nm / 2,52 kg), následovaný Bosch Performance Line CX Gen 5 (100 Nm / 2,80 kg) a Specialized 3.1 S-Works (111 Nm / 2,88 kg).',
        tsFaqQ: 'Jaký tlak plášťů zvolit na e-MTB maraton pro 29" vs. Mullet (29"/27,5")?',
        tsFaqA: 'Pro 80 kg jezdce na 21 kg e-MTB s bezdušovými plášti 2,4" se závodní tlak pohybuje kolem 1,50–1,60 bar vpředu a 1,70–1,85 bar vzadu. Menší zadní kolo 27,5" (Mullet) vyžaduje zhruba o 0,08 bar vyšší tlak (nebo širší plášť 2,6").'
      },
      sk: {
        secHeading: 'Technické nástroje, Kalkulačky & Sprievodcovia 2027',
        rcTitle: 'e-MTB Kalkulačka dojazdu na maratón (bez extendera) 2027',
        rcDesc: 'Vypočítajte si reálny dojazd elektrobicykla v kopcoch bez prídavného extendera. Podpora batérií 400–900 Wh, vlastného GPX profilu a počasia.',
        rcCta: 'Spustiť kalkulačku dojazdu →',
        mdTitle: 'Súboj motorov 2027: DJI Avinox M2S vs. Bosch CX Gen 5 vs. Shimano EP801',
        mdDesc: 'Veľké porovnanie 32 e-MTB motorov sezóny 2027: krútiaci moment (Nm), špičkový výkon (W), hmotnosť, odpor nad 25 km/h a efektivita na maratónoch.',
        mdCta: 'Porovnať 32 motorov 1 vs. 1 →',
        tsTitle: 'Kalkulačka tlaku plášťov (29" / Mullet / 27,5") & SAG odpruženia e-MTB',
        tsDesc: 'Za 15 sekúnd nastavte ideálny tlak bezdušových plášťov (bar / PSI) aj SAG vidlice a tlmiča pre váš e-bike na maratón.',
        tsCta: 'Vypočítať tlak plášťov & SAG →',
        raTitle: 'ROUVY Akadémia pre nováčikov, Odznak FINISHER 2027 & Firemný pohár',
        raDesc: 'Ako zajazdiť prvé virtuálne preteky na ROUVY za 3 minúty, získať odznak FINISHER 2027 za 3 etapy a prihlásiť firemný tím.',
        raCta: 'Otvoriť ROUVY Akadémiu & Firemný pohár →',
        rcFaqQ: 'Koľko km prejde e-bike s 800 Wh batériou v kopcoch bez extendera?',
        rcFaqA: 'V pretekárskom maratónskom tempe (80 kg jazdec + 21 kg e-bike) zvládne 800 Wh batéria bez extendera cca 55–68 km pri prevýšení 1 400–1 800 m, v turistickom režime 85–110 km.',
        mdFaqQ: 'Ktorý e-MTB motor má v roku 2027 najlepší pomer výkonu a hmotnosti?',
        mdFaqA: 'Špičkou sú DJI Avinox M2S (150 Nm / 2,52 kg) a DJI Avinox M1 (120 Nm / 2,52 kg), za nimi Bosch CX Gen 5 (100 Nm / 2,80 kg) a Specialized 3.1 S-Works (111 Nm).',
        tsFaqQ: 'Aký tlak plášťov zvoliť na e-MTB maratón pre 29" vs. Mullet?',
        tsFaqA: 'Pre 80 kg jazdca na 21 kg e-MTB s 2,4" tubeless plášťami je optimálny tlak cca 1,50–1,60 bar vpredu a 1,70–1,85 bar vzadu (pri 27,5" zadnom kolese o ~0,08 bar viac).'
      },
      pl: {
        secHeading: 'Narzędzia techniczne, Kalkulatory i Poradniki 2027',
        rcTitle: 'Kalkulator zasięgu e-MTB na maraton (bez range extendera) 2027',
        rcDesc: 'Oblicz realny zasięg roweru elektrycznego w górach bez extendera. Obsługa baterii 400–900 Wh, własnych plików GPX, pogody oraz trybu wyścigowego i turystycznego.',
        rcCta: 'Uruchom kalkulator zasięgu →',
        mdTitle: 'Pojedynek silników 2027: DJI Avinox M2S vs. Bosch CX Gen 5 vs. Shimano EP801',
        mdDesc: 'Kompletne porównanie 32 silników e-MTB na sezon 2027: moment obrotowy (Nm), moc szczytowa (W), waga, opór powyżej 25 km/h i efektywność zasięgu.',
        mdCta: 'Porównaj 32 silniki 1 vs. 1 →',
        tsTitle: 'Kalkulator ciśnienia opon (29" / Mullet / 27,5") i SAG zawieszenia e-MTB',
        tsDesc: 'W 15 sekund dobierz idealne ciśnienie opon bezdętkowych (bar / PSI) oraz SAG amortyzatora na maraton e-MTB.',
        tsCta: 'Oblicz ciśnienie opon i SAG →',
        raTitle: 'Akademia ROUVY dla debiutantów, Odznaka FINISHER 2027 i Puchar Firm',
        raDesc: 'Jak pojechać pierwszy wyścig wirtualny na ROUVY w 3 minuty, zdobyć odznakę FINISHER 2027 za 3 etapy i zgłosić zespół firmowy.',
        raCta: 'Otwórz Akademię ROUVY i Puchar Firm →',
        rcFaqQ: 'Ile kilometrów przejedzie e-bike z baterią 800 Wh w górach bez extendera?',
        rcFaqA: 'W wyścigowym tempie maratonu (kolarz 80 kg + e-bike 21 kg) bateria 800 Wh wystarcza na ok. 55–68 km przy przewyższeniu 1400–1800 m, a w trybie turystycznym ECO/TOUR na 85–110 km.',
        mdFaqQ: 'Który silnik e-MTB ma w 2027 roku najlepszy stosunek mocy do wagi?',
        mdFaqA: 'Liderami są DJI Avinox M2S (150 Nm / 2,52 kg) oraz DJI Avinox M1 (120 Nm / 2,52 kg), a także Bosch CX Gen 5 (100 Nm / 2,80 kg) i Specialized 3.1 S-Works (111 Nm).',
        tsFaqQ: 'Jakie ciśnienie opon wybrać na maraton e-MTB (29" vs. Mullet)?',
        tsFaqA: 'Dla kolarza 80 kg na e-MTB 21 kg z oponami 2,4" tubeless zalecane ciśnienie to ok. 1,50–1,60 bar z przodu i 1,70–1,85 bar z tyłu (dla tylnego koła 27,5" ok. +0,08 bar).'
      },
      de: {
        secHeading: 'Tech-Tools, Rechner & Guides 2027',
        rcTitle: 'e-MTB Marathon Reichweitenrechner (ohne Range Extender) 2027',
        rcDesc: 'Berechne die reale e-Bike Reichweite in den Bergen ohne Extender. Unterstützt 400–900 Wh Akkus, eigene GPX-Tracks, Wetterdaten sowie Race- und Tour-Modus.',
        rcCta: 'Reichweitenrechner starten →',
        mdTitle: 'Motoren-Duell 2027: DJI Avinox M2S vs. Bosch CX Gen 5 vs. Shimano EP801',
        mdDesc: 'Großer Vergleich von 32 e-MTB-Antrieben 2027: Drehmoment (Nm), Spitzenleistung (W), Gewicht, Widerstand über 25 km/h und Marathon-Effizienz.',
        mdCta: '32 Motoren 1 vs. 1 vergleichen →',
        tsTitle: 'e-MTB Reifendruck- (29" / Mullet / 27,5") & Fahrwerks-SAG-Rechner',
        tsDesc: 'In 15 Sekunden den optimalen Tubeless-Reifendruck (bar / PSI) sowie Gabel- und Dämpfer-SAG für dein e-MTB berechnen.',
        tsCta: 'Reifendruck & SAG berechnen →',
        raTitle: 'ROUVY Einsteiger-Akademie, FINISHER 2027 Badge & Firmen-Cup',
        raDesc: 'In 3 Minuten zum ersten virtuellen ROUVY-Rennen, FINISHER 2027 Abzeichen nach 3 Etappen und Business e-MTB Cup für Firmenteams (2–4 Kollegen).',
        raCta: 'ROUVY Akademie & Firmen-Cup öffnen →',
        rcFaqQ: 'Wie weit kommt ein e-MTB mit 800-Wh-Akku in den Bergen ohne Extender?',
        rcFaqA: 'Im Race-Marathon-Tempo (80 kg Fahrer + 21 kg e-Bike) schafft ein 800-Wh-Akku ca. 55–68 km bei 1.400–1.800 Hm; im Touren-Modus ECO/TOUR rund 85–110 km.',
        mdFaqQ: 'Welcher e-MTB-Motor hat 2027 das beste Leistungsgewicht?',
        mdFaqA: 'An der Spitze liegen DJI Avinox M2S (150 Nm / 2,52 kg) und DJI Avinox M1 (120 Nm / 2,52 kg), gefolgt von Bosch Performance Line CX Gen 5 (100 Nm / 2,80 kg) und Specialized 3.1 S-Works (111 Nm).',
        tsFaqQ: 'Welcher Reifendruck ist optimal für e-MTB Marathons (29" vs. Mullet)?',
        tsFaqA: 'Für 80 kg Fahrer auf 21 kg e-MTB mit 2,4"-Tubeless-Reifen liegen die Idealwerte bei ca. 1,50–1,60 bar vorne und 1,70–1,85 bar hinten (+0,08 bar bei 27,5" Hinterrad).'
      },
      en: {
        secHeading: 'Pro Racing Tools, Calculators & Guides 2027',
        rcTitle: 'e-MTB Marathon Range Calculator (No Extender) 2027',
        rcDesc: 'Calculate real mountain e-bike battery range without range extenders. Supports 400–900 Wh batteries, custom GPX tracks, live weather and Race vs. Touring pacing.',
        rcCta: 'Open Range Calculator →',
        mdTitle: 'Motor Duel 2027: DJI Avinox M2S vs. Bosch CX Gen 5 vs. Shimano EP801',
        mdDesc: 'Complete head-to-head comparison of 32 real 2027 e-MTB motors: peak torque (Nm), peak watts, weight, power-to-weight ratio, >25 km/h drag and marathon efficiency.',
        mdCta: 'Compare 32 Motors 1 vs. 1 →',
        tsTitle: 'e-MTB Tire Pressure (29" / Mullet / 27.5") & Suspension SAG Calculator',
        tsDesc: 'Dial in your exact tubeless tire pressure (bar / PSI) and fork/shock SAG in 15 seconds for dry gravel, wet roots or alpine rocky marathons.',
        tsCta: 'Calculate Tire Pressure & SAG →',
        raTitle: 'ROUVY Rookie Academy, FINISHER 2027 Badge & Business e-MTB Cup',
        raDesc: '3-minute beginner guide to your first ROUVY race, unlock the digital FINISHER 2027 badge after 3 stages, and register corporate teams (2–4 colleagues).',
        raCta: 'Open ROUVY Academy & Business Cup →',
        rcFaqQ: 'How far can an 800 Wh e-MTB go in mountain marathons without an extender?',
        rcFaqA: 'At marathon race pace (80 kg rider + 21 kg e-MTB), an 800 Wh battery covers roughly 55–68 km with 1,400–1,800 m of climbing, or 85–110 km at touring ECO/TOUR pace.',
        mdFaqQ: 'Which 2027 e-MTB motor has the best torque-to-weight ratio?',
        mdFaqA: 'DJI Avinox M2S (150 Nm / 2.52 kg) and DJI Avinox M1 (120 Nm / 2.52 kg) lead the field, followed by Bosch Performance Line CX Gen 5 (100 Nm / 2.80 kg) and Specialized 3.1 S-Works (111 Nm).',
        tsFaqQ: 'What tire pressure should I run for an e-MTB marathon (29" vs. Mullet)?',
        tsFaqA: 'For an 80 kg rider on a 21 kg e-MTB with 2.4" tubeless tires, start around 1.50–1.60 bar (22–23 PSI) front and 1.70–1.85 bar (25–27 PSI) rear (+0.08 bar for a 27.5" rear wheel).'
      }
    };

    const TOP_MOTORS_TABLE = [
      { name: 'DJI Avinox M2S (Race)', nm: 150, w: 1200, kg: '2.52', over25: '9.4/10', eff: '9.1/10' },
      { name: 'DJI Avinox M1 (Boost)', nm: 120, w: 1000, kg: '2.52', over25: '9.2/10', eff: '9.2/10' },
      { name: 'Specialized 3.1 S-Works', nm: 111, w: 720, kg: '2.88', over25: '8.9/10', eff: '8.9/10' },
      { name: 'Bosch CX-R Race Gen 5', nm: 100, w: 750, kg: '2.70', over25: '8.8/10', eff: '9.0/10' },
      { name: 'Bosch Performance CX Gen 5', nm: 100, w: 750, kg: '2.80', over25: '8.7/10', eff: '9.4/10' },
      { name: 'Brose Drive S Mag / 3 Peak', nm: 95, w: 660, kg: '2.90', over25: '9.0/10', eff: '8.6/10' },
      { name: 'Shimano EP801', nm: 85, w: 600, kg: '2.70', over25: '8.6/10', eff: '8.8/10' },
      { name: 'Yamaha PW-X3 / SyncDrive Pro 2', nm: 85, w: 600, kg: '2.75', over25: '8.3/10', eff: '8.7/10' },
      { name: 'Pinion MGU E1.12 (Motor+Gearbox)', nm: 85, w: 600, kg: '4.10', over25: '8.4/10', eff: '8.5/10' },
      { name: 'TQ-HPR60 (Light e-MTB)', nm: 60, w: 350, kg: '1.92', over25: '9.7/10', eff: '9.5/10' },
      { name: 'Bosch Performance Line SX', nm: 60, w: 600, kg: '2.00', over25: '9.3/10', eff: '9.3/10' },
      { name: 'Fazua Ride 60', nm: 60, w: 450, kg: '1.96', over25: '9.5/10', eff: '9.2/10' }
    ];

    const TL = TOOLS_SEO[lang];

    // Re-write hub with internal links to the 4 new SEO tool/guide landing pages
    const toolsHubSection = `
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
    </div>`;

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
        bodyHtml: hubBody + toolsHubSection
      })
    );

    // 4B) Tool Page 1: Marathon Range Calculator (seo/{lang}/tools/range-calculator.html)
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
    <table>
      <thead><tr><th>Battery (No Extender)</th><th>Race Mode (km / +m)</th><th>Touring ECO/TOUR (km / +m)</th><th>Category</th></tr></thead>
      <tbody>
        <tr><td><strong>400 Wh</strong></td><td>30 – 40 km / +950 m</td><td>50 – 68 km / +1 400 m</td><td>Light e-MTB</td></tr>
        <tr><td><strong>600 Wh</strong></td><td>44 – 55 km / +1 350 m</td><td>68 – 90 km / +1 900 m</td><td>Light / Mid e-MTB</td></tr>
        <tr><td><strong>750 Wh</strong></td><td>52 – 64 km / +1 600 m</td><td>80 – 105 km / +2 300 m</td><td>Full-Power e-MTB</td></tr>
        <tr><td><strong>800 Wh</strong></td><td style="color:var(--yellow);font-weight:900">55 – 68 km / +1 750 m</td><td style="color:var(--green);font-weight:900">85 – 115 km / +2 500 m</td><td>Full-Power Race 2027</td></tr>
        <tr><td><strong>900 Wh</strong></td><td>62 – 76 km / +2 000 m</td><td>95 – 128 km / +2 800 m</td><td>Endurance Full-Power</td></tr>
      </tbody>
    </table>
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

    // 4C) Tool Page 2: Motor Duel 2027 (seo/{lang}/tools/motor-duel-2027.html)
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
    <table>
      <thead><tr><th>Motor 2027</th><th>Nm</th><th>Peak W</th><th>Weight</th><th>&gt;25 km/h</th><th>Efficiency</th></tr></thead>
      <tbody>
        ${TOP_MOTORS_TABLE.map(m => `<tr><td><strong>${escapeHtml(m.name)}</strong></td><td style="color:var(--yellow);font-weight:900">${m.nm} Nm</td><td>${m.w} W</td><td>${m.kg} kg</td><td style="color:var(--green)">${m.over25}</td><td>${m.eff}</td></tr>`).join('')}
      </tbody>
    </table>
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

    // 4D) Tool Page 3: Tire Pressure & SAG Calculator (seo/{lang}/tools/tire-pressure-sag.html)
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

    // 4E) Guide Page 4: ROUVY Academy + FINISHER 2027 + Business Cup (seo/{lang}/rouvy-academy-business-cup.html)
    const raBody = `
    <div class="breadcrumbs"><a href="index.html">${escapeHtml(L.backToHub)}</a> / <span>ROUVY &amp; Business Cup 2027</span></div>
    <section class="hero">
      <span class="eyebrow cyan">ROUVY Virtual + Business e-MTB Cup 2027</span>
      <h1>${escapeHtml(TL.raTitle)}</h1>
      <p class="lead">${escapeHtml(TL.raDesc)}</p>
      <div class="cta-row">
        <a class="btn btn-primary" href="${escapeHtml(buildAppHref('../../', lang, '#/virtual'))}">${escapeHtml(TL.raCta)}</a>
        <a class="btn btn-cyan" href="${escapeHtml(buildAppHref('../../', lang, '#/teams'))}">Business e-MTB Cup 2027 →</a>
        <a class="btn btn-ghost" href="calendar-2027.html">${escapeHtml(L.calendarHeading)}</a>
      </div>
    </section>
    <div class="grid grid-2">
      <div class="card">
        <span class="eyebrow cyan" style="margin-bottom:4px">FINISHER 2027 Challenge</span>
        <h2 style="margin:0 0 8px">ROUVY Rookie Academy</h2>
        <ul class="clean">
          <li>1. Smart Trainer (Wahoo, Tacx, Elite, Zwift Hub) + ROUVY App</li>
          <li>2. Quick spindown calibration &amp; accurate weight for fair racing</li>
          <li>3. Join Central Europe e-MTB Tour 2027 stage 10 min before start</li>
          <li>4. Finish 3+ stages to unlock digital FINISHER 2027 badge + 9:16 IG diploma</li>
        </ul>
      </div>
      <div class="card">
        <span class="eyebrow" style="margin-bottom:4px">Corporate Teams (2–4 Colleagues)</span>
        <h2 style="margin:0 0 8px">Business e-MTB Cup 2027</h2>
        <ul class="clean">
          <li>Combined leaderboard scoring from summer Tours + winter ROUVY stages</li>
          <li>Company logo featured in official standings across CZ, SK, PL, DE &amp; EN</li>
          <li>Simple B2B invoice registration for HR, teambuilding &amp; brand visibility</li>
          <li>Contact: info@ceemtbtour.eu</li>
        </ul>
      </div>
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
        jsonLdObjects: [{
          '@context': 'https://schema.org', '@type': 'SportsEvent',
          name: TL.raTitle, description: TL.raDesc,
          organizer: { '@type': 'SportsOrganization', name: L.brand, url: `${SITE_URL}/` }
        }],
        bodyHtml: raBody
      })
    );
    totalFiles++;
  }

  // 5) Generate root sitemap.xml with xmlns:xhtml hreflang cross-links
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
  pushMultilingualSet('tools/range-calculator.html', '0.9', 'monthly');
  pushMultilingualSet('tools/motor-duel-2027.html', '0.9', 'monthly');
  pushMultilingualSet('tools/tire-pressure-sag.html', '0.9', 'monthly');
  pushMultilingualSet('rouvy-academy-business-cup.html', '0.8', 'monthly');
  for (const bike of bikes) {
    pushMultilingualSet(`emtb/${bike.slug}.html`, '0.8', 'weekly');
  }
  for (const [a, b] of comparePairs) {
    pushMultilingualSet(`compare/${a.slug}-vs-${b.slug}.html`, '0.7', 'monthly');
  }

  const sitemapXml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
        xmlns:xhtml="http://www.w3.org/1999/xhtml">
${urlEntries.join('\n')}
</urlset>
`;

  writeFileEnsureDir(path.join(REPO_ROOT, 'sitemap.xml'), sitemapXml);
  console.log(`[SEO] Generated ${totalFiles} static HTML pages across 5 languages (CZ/SK/PL/DE/EN) + sitemap.xml (${urlEntries.length} URLs).`);
}

generateAll();
