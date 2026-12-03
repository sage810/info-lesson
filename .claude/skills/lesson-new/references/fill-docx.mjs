// 「활동지 양식.docx」의 「✍️ 여기부터 작성」 ~ 「📎 참고」 사이를 채운 판으로 바꿔 끼운다 — 지금 활동지 → 양식 docx(from-template.md 「거꾸로」).
// jszip 은 scratchpad 에만: cd <scratchpad>/gen && npm init -y && npm i jszip && cp 이 파일 .
//   node fill-docx.mjs <양식.docx> <내용.md> <출력.docx>
// 내용.md = docx-read.mjs 가 뽑는 글 모양(## 기본 정보 표 · ## 도입 · ### 동기유발 · 제목: · 내용: · 표 · [표기] …).
// 양식의 ※ 안내 글은 이 스크립트가 제자리에 넣는다(내용.md 에 같은 글이 있으면 건너뜀).
import fs from 'node:fs';
import JSZip from 'jszip';

const [tplPath, mdPath, outPath] = process.argv.slice(2);
const zip = await JSZip.loadAsync(fs.readFileSync(tplPath));
let xml = await zip.file('word/document.xml').async('string');

const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const T = (s) => `<w:t${/^\s|\s$/.test(s) ? ' xml:space="preserve"' : ''}>${esc(s)}</w:t>`;
const R = (s, rpr = '') => `<w:r>${rpr ? `<w:rPr>${rpr}</w:rPr>` : ''}${T(s)}</w:r>`;
const B = '<w:b/><w:bCs/>';
const MARK = '<w:b/><w:bCs/><w:color w:val="6B3FA0"/>';
const GRAY18 = '<w:color w:val="7A7489"/><w:sz w:val="18"/><w:szCs w:val="18"/>';
const GRAY17 = '<w:color w:val="7A7489"/><w:sz w:val="17"/><w:szCs w:val="17"/>';
// 글 안의 [표기] · [[정답]] 은 굵은 보라, **굵게** 는 굵게
const runs = (str, base = '') => String(str).split(/(\[\[[^\]]*\]\]|\[[^[\]]+\]|\*\*[^*]+\*\*)/).filter(Boolean)
  .map((t) => (/^\*\*/.test(t) ? R(t.slice(2, -2), base + B) : /^\[/.test(t) ? R(t, base + MARK) : R(t, base))).join('');
const P = (inner, ppr = '') => `<w:p>${ppr ? `<w:pPr>${ppr}</w:pPr>` : ''}${inner}</w:p>`;
const CELL = '<w:spacing w:after="20" w:line="264" w:lineRule="auto"/>';
const H = (lv, text, extra = '') => P(R(text) + extra, `<w:pStyle w:val="${lv}"/>`);
const note = (s) => P(R(s, GRAY18), '<w:keepNext/><w:spacing w:after="80"/>');
const label = (lab, rest) => P(R(lab + ' ', B) + runs(rest), '<w:keepNext/><w:spacing w:before="120" w:after="60"/>');
const para = (s) => P(runs(s), '<w:spacing w:after="60"/>');
const GAP = ' w:val="0"/>';
const grayTail = `<w:r><w:rPr><w:b w:val="0"/><w:bCs w:val="0"/><w:color w:val="7A7489"/><w:sz w:val="20"/><w:szCs w:val="20"/></w:rPr><w:t xml:space="preserve"> </w:t></w:r>`;

const BORDERS = '<w:tblBorders>' + ['top', 'left', 'bottom', 'right', 'insideH', 'insideV']
  .map((k) => `<w:${k} w:val="single" w:sz="4" w:space="0" w:color="B9B0D3"/>`).join('') + '</w:tblBorders>';
const MAR = '<w:tcMar><w:top w:w="70" w:type="dxa"/><w:left w:w="120" w:type="dxa"/><w:bottom w:w="70" w:type="dxa"/><w:right w:w="120" w:type="dxa"/></w:tcMar>';
const tc = (w, paras, fill) => `<w:tc><w:tcPr><w:tcW w:w="${w}" w:type="dxa"/>${fill ? `<w:shd w:val="clear" w:color="auto" w:fill="${fill}"/>` : ''}${MAR}</w:tcPr>${paras || P('', CELL)}</w:tc>`;
const tbl = (widths, rowsXml) => `<w:tbl><w:tblPr><w:tblW w:w="${widths.reduce((a, b) => a + b, 0)}" w:type="dxa"/>${BORDERS}<w:tblLook w:val="04A0" w:firstRow="1" w:lastRow="0" w:firstColumn="1" w:lastColumn="0" w:noHBand="0" w:noVBand="1"/></w:tblPr><w:tblGrid>${widths.map((w) => `<w:gridCol w:w="${w}"/>`).join('')}</w:tblGrid>${rowsXml}</w:tbl>`;
const tr = (cells, head) => `<w:tr><w:trPr><w:cantSplit/>${head ? '<w:tblHeader/>' : ''}</w:trPr>${cells}</w:tr>`;
const splitRow = (line) => line.trim().replace(/^\|/, '').replace(/\|$/, '').split(/(?<!\\)\|/).map((c) => c.trim().replace(/\\\|/g, '|'));

// 내용 표(첫 줄 = 제목 줄)
const contentTable = (rows) => {
  const n = Math.max(...rows.map((r) => r.length));
  const len = Array.from({ length: n }, (_, i) => Math.max(4, ...rows.map((r) => Math.min(60, (r[i] || '').replace(/<br>/g, ' ').length))));
  const total = len.reduce((a, b) => a + b, 0);
  const widths = len.map((l) => Math.max(1200, Math.round((9638 * l) / total)));
  widths[widths.length - 1] += 9638 - widths.reduce((a, b) => a + b, 0);
  return tbl(widths, rows.map((r, ri) => tr(widths.map((w, i) => {
    const lines = (r[i] || '').split(/<br>/).filter((s, k, a) => s !== '' || a.length === 1);
    return tc(w, lines.map((l) => P(ri === 0 ? R(l, B) : runs(l), CELL)).join(''), ri === 0 ? 'E6DDF6' : null);
  }).join(''), ri === 0)).join(''));
};

// 기본 정보 표 — 양식의 칸 이름·회색 안내를 그대로 두고 오른쪽만 채움
const INFO = [
  ['학습 주제', '활동지 맨 위 큰 제목 · 예) 유튜브 데이터 분석하기'],
  ['차시', '예) 08 — 비우면 다음 빈 번호로 정해 알려 드려요'],
  ['단원', '데이터 분석 · 인공지능 · 정보 윤리 — 비우면 주제를 보고 골라 확인받아요'],
  ['학습 목표', '한 줄에 하나, 보통 2~3개 · "~할 수 있어요"'],
];
const infoTable = (vals) => tbl([3400, 6238],
  tr(tc(3400, P(R('항목', B), CELL), 'E6DDF6') + tc(6238, P(R('적기', B), CELL), 'E6DDF6'), true)
  + INFO.map(([k, hint]) => {
    const v = vals[k] || '';
    let right;
    if (k === '학습 목표' && v && !/^(없음|물어봐 줘)$/.test(v)) {
      right = v.split(/<br>/).map((g) => g.replace(/^\d+\.\s*/, '')).filter(Boolean)
        .map((g) => P(runs(g), '<w:pStyle w:val="a3"/><w:numPr><w:ilvl w:val="0"/><w:numId w:val="3"/></w:numPr><w:spacing w:after="60"/>')).join('');
    } else right = v.split(/<br>/).map((l) => P(runs(l), CELL)).join('');
    return tr(tc(3400, P(R(k, B), CELL) + P(R(hint, GRAY17), CELL), 'F6F2FC') + tc(6238, right), false);
  }).join(''));

const NOTES = {
  '동기유발': ['※ 수업을 여는 질문·영상·사진·사례. 제목은 카드 맨 위 큰 글이에요(보통 학생에게 던지는 질문).'],
  '학습주제 제시': ['※ 오늘 무엇을 배우고 어떤 활동을 하는지 한두 문장으로 알려 줘요.'],
  '핵심 정리': ['※ 오늘 꼭 기억할 것 — 문장이나 표로. [[정답]] 은 학생이 이름표를 끌어다 놓는 칸이 돼요(이름표 = 정답 낱말들). 표의 낱말 칸에도 써요.'],
  '형성평가': ['※ [O/X] · [하나 고르기] · [모두 고르기] 로 적어요. 예) [O/X] 다음 줄부터 「문장 → O」를 한 줄씩.'],
  '활동': ['※ 제목 = 카드 맨 위 큰 질문. 내용 = 학생이 할 일 — 1. 2. 3. 단계로 나누고, 단계마다 표기법 이름표를 써요. 표가 필요하면 워드 표를 넣어요.',
    '※ 활동이 더 필요하면 「활동 3」 덩어리(활동 3 ~ 내용)를 복사해 아래에 붙이고 번호만 바꿔요. 남는 활동은 지워요.'],
};
const allNotes = new Set(Object.values(NOTES).flat());

// ── 내용.md 읽기 ──
const lines = fs.readFileSync(mdPath, 'utf8').replace(/^﻿/, '').split(/\r?\n/);
let out = '';
const info = {};
let i = 0, first3 = true;
while (i < lines.length) {
  const line = lines[i];
  const t = line.trim();
  if (t.startsWith('|')) {             // 표 덩어리
    const block = [];
    while (i < lines.length && lines[i].trim().startsWith('|')) { block.push(lines[i]); i++; }
    const rows = block.filter((l) => !/^\|\s*:?-{3,}/.test(l.trim())).map(splitRow);
    if (rows[0] && rows[0][0] === '항목') {
      for (const r of rows.slice(1)) { const key = INFO.find(([k]) => r[0].replace(/<br>.*/, '').trim() === k); if (key) info[key[0]] = r[1] || ''; }
      out += infoTable(info);
    } else out += contentTable(rows);
    continue;
  }
  i++;
  if (!t || allNotes.has(t)) continue;
  let m;
  if ((m = t.match(/^##\s+(.+)$/)) && !t.startsWith('###')) {
    const name = m[1].trim();
    if (/^활동/.test(name)) out += H(2, '활동', `<w:r><w:rPr><w:color w:val="B3261E"/><w:sz w:val="20"/><w:szCs w:val="20"/></w:rPr><w:t xml:space="preserve"> (꼭 — 1개 이상)</w:t></w:r>`) + NOTES['활동'].map(note).join('');
    else out += H(2, name, name === '기본 정보' ? '' : grayTail);
  } else if ((m = t.match(/^###\s+(.+)$/))) {
    const name = m[1].trim();
    if (!first3) out += P('');
    first3 = false;
    out += H(3, name, NOTES[name] ? grayTail : '') + (NOTES[name] || []).map(note).join('');
  } else if ((m = t.match(/^(제목:|내용:|문제:)\s*(.*)$/))) {
    out += label(m[1], m[2]);
  } else if (t.startsWith('※')) {
    out += note(t);
  } else {
    out += para(t);
  }
}
out += P('');

// ── 양식에 끼우기: ✍️ 제목 문단 바로 뒤 ~ 📎 제목 문단 앞 ──
const pStart = (idx) => Math.max(xml.lastIndexOf('<w:p>', idx), xml.lastIndexOf('<w:p ', idx));
const wIdx = xml.indexOf('>✍️ 여기부터 작성<');
const aStart = xml.indexOf('</w:p>', wIdx) + 6;
const bStart = pStart(xml.indexOf('>📎'));
if (wIdx < 0 || bStart < aStart) throw new Error('양식에서 ✍️ / 📎 제목을 못 찾음');
xml = xml.slice(0, aStart) + out + xml.slice(bStart);
zip.file('word/document.xml', xml);

// 문서 속성: 제목 · 마지막 수정자
const title = (info['학습 주제'] || '').replace(/<br>.*/, '');
let core = await zip.file('docProps/core.xml').async('string');
core = core.replace(/<cp:lastModifiedBy>[^<]*<\/cp:lastModifiedBy>/, '<cp:lastModifiedBy>신현중학교 정보</cp:lastModifiedBy>')
  .replace(/(<dcterms:modified[^>]*>)[^<]*/, `$1${new Date().toISOString().replace(/\.\d+Z$/, 'Z')}`);
if (title) core = /<dc:title>/.test(core) ? core.replace(/<dc:title>[^<]*<\/dc:title>/, `<dc:title>${esc(title)}</dc:title>`) : core.replace('</cp:coreProperties>', `<dc:title>${esc(title)}</dc:title></cp:coreProperties>`);
zip.file('docProps/core.xml', core);

const buf = await zip.generateAsync({ type: 'nodebuffer', compression: 'DEFLATE' });
fs.writeFileSync(outPath, buf);
console.log('만듦:', outPath, buf.length, 'bytes');
