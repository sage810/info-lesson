#!/usr/bin/env node
// 채점 도우미 화면(TEACHER_HTML) 미리보기 — 가짜 google.script.run 으로 띄워 캡처한다. 시트·Apps Script 에는 아무것도 보내지 않는다.
//
//   npm run helper-preview -- apps-script-digital-exam      → dist/helper-preview/<폴더>-*.png
//
// 폴더의 Code.gs 에서 TEACHER_HTML 을 꺼내, 서버 함수 모양(형 있는 논술형 · 엔트리 · 예전 데이터 분석)에 맞는 가짜 데이터로
// 문항별 채점(점수 하나 누름) · 두 번째 문항 탭 · 학생별 보기 · 자동 채점 · 폰 폭(390px) 을 찍고, 보낸 점수와 오류를 출력한다.
// 화면 규칙: docs/rules/grading-helper.md
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { ROOT, DIST_DIR } from './lib/common.mjs';

const folder = (process.argv[2] || '').replace(/[\\/]+$/, '');
if (!folder) { console.error('사용: npm run helper-preview -- <apps-script 폴더>'); process.exit(1); }
const codePath = path.join(ROOT, folder, 'Code.gs');
const src = fs.readFileSync(codePath, 'utf8');
const m = src.match(/const TEACHER_HTML = `([\s\S]*?)`;/);
if (!m) { console.error(folder + '/Code.gs 에 TEACHER_HTML 이 없어요'); process.exit(1); }
// 서버 함수로 모양을 고른다
const mode = /function teacherGallery\(/.test(src) ? 'gallery' : /function teacherData\(key, cls\)/.test(src) ? 'single' : 'forms';
const outDir = path.join(DIST_DIR, 'helper-preview');
fs.mkdirSync(outDir, { recursive: true });
const out = path.join(outDir, folder);
const html = eval('`' + m[1] + '`').replace('__KEY__', () => JSON.stringify('k'));
fs.writeFileSync(out + '.html', html);

const mock = (mode) => {
  const names = ['강하늘', '김바다', '박구름', '이별빛', '정나무', '최들판'];
  const img = 'data:image/svg+xml;utf8,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="480" height="220"><rect width="480" height="220" fill="#eef"/><text x="20" y="110" font-size="20">캡처 그림(가짜)</text></svg>');
  window.__sent = [];
  const later = (f) => setTimeout(f, 250);
  let api;
  if (mode === 'forms') {   // 형(A·B)이 있는 논술형 — 디지털 문화·인공지능 논술형
    const units = [['1-1', 4], ['1-2', 2], ['2', 2], ['3', 8]].map((u) => ({ unit: u[0], kind: 'essay', points: u[1], step: 1, rubric: '[채점 기준 글 ' + u[0] + ']' }));
    const students = names.map((name, i) => { const scores = {}, auto = {}; if (i < 2) scores['1-1'] = 4 - i; if (i === 3) { scores['1-1'] = 2; auto['1-1'] = { s: 2, why: '자동 채점 이유 한 줄' }; }
      const texts = {}; units.forEach((u) => { texts[u.unit] = '[(가)] 학생 답 글\n[(나)] 학생 답 글'; });
      return { key: 'A|2|1|' + (i + 1) + '|' + name, no: i + 1, name, cls: 1, total: 4, adjusted: 4, flag: i === 1 ? '다시 냄 — 점수 확인' : '', scores, texts, pdf: 'https://example.com', auto, autoState: i === 5 ? 'pending' : '', autoMsg: '' }; });
    api = { teacherInit: () => ({ forms: ['A', 'B'], adjust: { n: 0, x: '', y: '' }, url: '#' }),
      teacherData: (k, form, cls) => ({ form, units, classes: ['1', '2'], cls: cls || '1', students: JSON.parse(JSON.stringify(students)), url: '#', autoReady: true, autoUnits: 4 }),
      teacherScores: (k, form, items) => { window.__sent.push(...items.map((x) => form + '형 ' + x.unit + '=' + x.score)); const rows = {}; items.forEach((it) => { rows[it.skey] = { total: 5, adjusted: 5 }; }); return { rows, errors: [] }; },
      teacherAdjust: (k, n, x, y) => ({ n, x, y }), teacherAutoGrade: () => ({ done: 0, left: 0, fails: 0 }) };
  } else if (mode === 'single') {   // 형 없음 + 캡처·고르기·확인 칸 — 엔트리
    const units = [{ unit: '1', kind: 'choice', points: 1, auto: true, rubric: '②' }, { unit: '2', kind: 'essay', points: 3, rubric: '[기준]' }, { unit: '3', kind: 'graph', points: 4, rubric: '[결과 화면 기준]' }, { unit: '5', kind: 'check', label: '블록 확인', points: 2, rubric: '' }];
    const students = names.map((name, i) => ({ key: '2|1|' + (i + 1) + '|' + name, no: i + 1, name, cls: 1, total: 3, adjusted: 3, flag: '',
      scores: i < 3 ? { '1': 1, '2': 2 } : { '1': 0 }, texts: { '1': '②', '2': '학생 글 답' }, captureId: i === 4 ? '' : 'cap' + i, pdf: 'https://example.com',
      auto: i === 2 ? { '3': { s: 3, why: '자동 채점 이유 한 줄' } } : {}, autoState: '', autoMsg: '' }));
    students[2].scores['3'] = 3;
    api = { teacherInit: () => ({ adjust: { n: 0, x: '', y: '' }, url: '#' }),
      teacherData: (k, cls) => ({ units, classes: ['1', '2'], cls: cls || '1', students: JSON.parse(JSON.stringify(students)), url: '#', autoReady: true, autoUnits: 2 }),
      teacherImage: () => img,
      teacherScores: (k, items) => { window.__sent.push(...items.map((x) => x.unit + '=' + x.score)); const rows = {}; items.forEach((it) => { rows[it.skey] = { total: 6, adjusted: 6 }; }); return { rows, errors: [] }; },
      teacherAdjust: (k, n, x, y) => ({ n, x, y }), teacherAutoGrade: () => ({ done: 0, left: 0, fails: 0 }) };
  } else {   // 예전 시트(apps-script) — 차시 고르기 · 한 칸씩 저장 · 그래프 사본
    const manual = [{ unit: '4 그래프', kind: 'graph', points: 3, rubric: '' }, { unit: '6 논술', kind: 'essay', points: 2, rubric: '[논술 채점 기준]' }];
    const students = names.map((name, i) => ({ key: '2|3|' + (i + 1) + '|' + name, grade: 2, cls: 3, no: i + 1, name, pdf: 'https://example.com', graphs: i === 2 ? {} : { '4 그래프': 'g' + i }, texts: { '6 논술': '학생 논술 답' }, scores: i < 2 ? { '4 그래프': 3 } : {} }));
    api = { teacherLessons: () => ['data-analysis-09'], teacherAdjustGet: () => ({ n: 0, x: '', y: '' }),
      teacherGallery: (k, lesson, cls) => ({ lesson, manual, classes: ['3', '4'], cls: cls || '3', students: JSON.parse(JSON.stringify(students)) }),
      teacherImage: () => img,
      teacherScore: (k, lesson, skey, unit, score) => { window.__sent.push(unit + '=' + score); return true; },
      teacherGrade: () => ({ students: 6, autoAvg: 7.5, autoMax: 10, flagged: 1, url: '#' }),
      teacherAdjust: (k, n, x, y) => ({ adjust: { n: Number(n) || 0, x, y }, url: '#' }) };
  }
  const runner = () => {
    let ok = () => {}, bad = () => {};
    const p = new Proxy({}, { get: (t, name) => {
      if (name === 'withSuccessHandler') return (f) => { ok = f; return p; };
      if (name === 'withFailureHandler') return (f) => { bad = f; return p; };
      return (...a) => later(() => { if (!api[name]) { bad(new Error('가짜 서버에 없는 함수: ' + name)); return; } try { ok(api[name](...a)); } catch (e) { bad(e); } });
    } });
    return p;
  };
  window.google = { script: { get run() { return runner(); } } };
};

const require = createRequire(path.join(ROOT, 'package.json'));
const { chromium } = require('playwright-core');
const browser = await chromium.launch({ channel: 'msedge' }).catch(() => chromium.launch({ channel: 'chrome' }));
const errors = [];
async function shot(w, h, name, act) {
  const page = await browser.newPage({ viewport: { width: w, height: h } });
  page.on('pageerror', (e) => errors.push(name + ': ' + e.message));
  await page.addInitScript(mock, mode);
  await page.goto('file:///' + (out + '.html').replace(/\\/g, '/'));
  await page.waitForTimeout(1500);
  if (act) await act(page);
  const msg = (await page.locator('#msg').textContent()) || '';
  if (msg.includes('⚠')) errors.push(name + ' 안내: ' + msg);
  await page.screenshot({ path: out + '-' + name + '.png', fullPage: true });
  await page.close();
}
await shot(1440, 900, 'unit', async (p) => {
  await p.locator('tbody tr').nth(2).locator('.sc button').nth(1).click();
  await p.waitForTimeout(1200);
  console.log('보낸 점수:', JSON.stringify(await p.evaluate(() => window.__sent)), '· 저장 표시:', await p.locator('#save').textContent());
});
await shot(1440, 900, 'tab2', async (p) => { await p.locator('#tabs button').nth(1).click(); await p.waitForTimeout(1200); });
await shot(1440, 900, 'student', async (p) => { await p.locator('nav button[data-view=student]').click(); await p.waitForTimeout(1200); });
await shot(1440, 900, 'auto', async (p) => { await p.locator('nav button[data-view=auto]').click(); await p.waitForTimeout(300); });
await shot(390, 844, 'phone', null);
await browser.close();
console.log(folder, '(' + mode + ') 캡처 →', path.relative(ROOT, outDir));
console.log(errors.length ? '✖ 오류:\n' + errors.join('\n') : '✔ 오류 없음');
process.exit(errors.length ? 1 : 0);
