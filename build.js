#!/usr/bin/env node
/* build.js — שכבת תבניות לאתר רחל לסקר.
   מרכז את ה-header וה-footer המשותפים ב-src/partials/ ומרכיב את src/pages/
   לתוך site/ (פלט סטטי זהה, ללא תלויות). הרצה: node build.js
   בדיקת שוויון: git diff על site/ אמור להישאר ריק אחרי בילד תקין. */
'use strict';

const fs = require('fs');
const path = require('path');

const SRC = path.join(__dirname, 'src');
const PAGES = path.join(SRC, 'pages');
const OUT = path.join(__dirname, 'site');

/* aria-current בניווט לפי עמוד — וריאציה מכוונת, יש לשמר:
   עמוד סעיף → "page"; עמודי משנה של כלים/מגזין → "true" על הקישור הראשי. */
const CURRENT = {
  'pension': ['/pension/', 'page'],
  'life-insurance': ['/life-insurance/', 'page'],
  'health-insurance': ['/health-insurance/', 'page'],
  'study-fund': ['/study-fund/', 'page'],
  'critical-illness': ['/critical-illness/', 'page'],
  'personal-accident': ['/personal-accident/', 'page'],
  'gemel': ['/gemel/', 'page'],
  'managers-insurance': ['/managers-insurance/', 'page'],
  'investment-gemel': ['/investment-gemel/', 'page'],
  'self-employed': ['/self-employed/', 'page'],
  'retirement-planning': ['/retirement-planning/', 'page'],
  'about': ['/about/', 'page'],
  'tools': ['/tools/', 'page'],
  'tools/compound-interest': ['/tools/', 'true'],
  'tools/management-fees': ['/tools/', 'true'],
  'tools/self-employed-pension': ['/tools/', 'true'],
  'tools/pension-estimate': ['/tools/', 'true'],
  'tools/study-fund-tax': ['/tools/', 'true'],
  'tools/life-insurance-need': ['/tools/', 'true'],
  'tools/investment-gemel': ['/tools/', 'true'],
  'tools/disability-cover': ['/tools/', 'true'],
  'tools/retirement-exemption': ['/tools/', 'true'],
  'blog': ['/blog/', 'page'],
  'blog/pension-actuarial-balance': ['/blog/', 'true'],
  'blog/children-savings-plan': ['/blog/', 'true'],
  'blog/find-lost-pension-money': ['/blog/', 'true'],
  'blog/pension-annuity-factor': ['/blog/', 'true'],
  'blog/mortgage-life-insurance-options': ['/blog/', 'true'],
  'blog/study-fund-self-employed-tax': ['/blog/', 'true'],
  'blog/study-fund-tax-free-withdrawal': ['/blog/', 'true'],
  'blog/pension-disability-coverage': ['/blog/', 'true'],
  'blog/managers-insurance-vs-pension-fund': ['/blog/', 'true'],
  'blog/severance-after-dismissal': ['/blog/', 'true'],
  'blog/double-health-insurance': ['/blog/', 'true'],
  'blog/halachic-tracks': ['/blog/', 'true'],
  'blog/agent-vs-marketer': ['/blog/', 'true'],
  'blog/how-to-check-management-fees': ['/blog/', 'true'],
  'blog/pension-fees-comparison': ['/blog/', 'true'],
  'blog/investment-gemel-tax-cap': ['/blog/', 'true'],
  'blog/self-employed-pension-questions': ['/blog/', 'true'],
  'blog/what-is-pension-clearinghouse': ['/blog/', 'true'],
  'blog/long-term-care-insurance': ['/blog/', 'true'],
  'blog/default-pension-fund': ['/blog/', 'true'],
  'blog/critical-illness-vs-health-insurance': ['/blog/', 'true'],
  'blog/pension-in-divorce': ['/blog/', 'true'],
  'blog/recommended-insurance-agent': ['/blog/', 'true'],
};

function pageId(rel) {
  return rel.replace(/(^|\/)index\.html$/, '$1').replace(/\/$/, '').replace(/\.html$/, '');
}

function applyCurrent(content, id) {
  const cur = CURRENT[id] || null;
  return content.replace(/\{\{current:([^}]+)\}\}/g, (m, href) =>
    cur && cur[0] === href ? ` aria-current="${cur[1]}"` : ''
  );
}

function* walk(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, entry.name);
    if (entry.isDirectory()) yield* walk(p);
    else if (entry.name.endsWith('.html')) yield p;
  }
}

// The theme boots after its meta tag, without waiting on the consent download.
const themeInit = fs.readFileSync(path.join(SRC, 'partials/theme-init.html'), 'utf8').trimEnd();
const written = new Set();
let built = 0;
for (const pagePath of walk(PAGES)) {
  const rel = path.relative(PAGES, pagePath).split(path.sep).join('/');
  const id = pageId(rel);
  let html = fs.readFileSync(pagePath, 'utf8');

  const consentTag = '<script src="/assets/js/consent.js"></script>\n';
  const themeMeta = /<meta name="theme-color" content="[^"]+">/;
  if (html.includes(consentTag)) {
    if (!themeMeta.test(html)) throw new Error(`${rel}: missing theme-color meta`);
    html = html.replace(consentTag, '').replace(themeMeta, (meta) => `${meta}\n${themeInit}`);
  }

  html = html.replace(/^[ \t]*<!-- @include ([\w/.-]+) -->[ \t]*$/gm, (m, partial) => {
    const partialPath = path.join(SRC, partial);
    if (!fs.existsSync(partialPath)) throw new Error(`${rel}: partial not found: ${partial}`);
    let content = fs.readFileSync(partialPath, 'utf8');
    if (partial === 'partials/header.html') content = applyCurrent(content, id);
    return content.replace(/\n$/, ''); // שורת הסימון עצמה מספקת את ירידת השורה
  });
  if (html.includes('{{current:')) throw new Error(`${rel}: unresolved token left`);
  if (CURRENT[id] && !html.includes('aria-current="' + CURRENT[id][1] + '"')) {
    throw new Error(`${rel}: expected aria-current not applied`);
  }

  const outPath = path.join(OUT, rel);
  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  fs.writeFileSync(outPath, html);
  written.add(rel);
  built++;
}

// ניקוי פלט HTML יתום: קובץ HTML ב-site/ ללא מקור ב-src/pages נמחק
// (site/ הוא פלט מחולל; כל קובץ אחר — תמונות, css, js, robots — לא נוגע)
let removed = 0;
for (const outFile of walk(OUT)) {
  const rel = path.relative(OUT, outFile).split(path.sep).join('/');
  if (!written.has(rel)) {
    fs.rmSync(outFile);
    console.log(`Removed stale output: ${rel}`);
    removed++;
  }
}

console.log(`Built ${built} pages into site/${removed ? `, removed ${removed} stale` : ''}.`);
