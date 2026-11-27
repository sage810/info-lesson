/**
 * 신현중학교 정보 수업 활동지 — 작은 API (Google Apps Script 웹앱)
 *
 * 활동지 페이지(GitHub Pages)는 그대로 두고, "서버가 꼭 필요한 일"만 여기서 한다.
 *   GET  ?action=ping                    → 살아 있는지 확인 (브라우저 주소창에 붙여 넣어 보기)
 *   GET  ?action=neis&endpoint=…&…       → NEIS(나이스) 시간표·급식 조회를 인증키를 붙여 대신 해 줌
 *   POST {"action":"submit", …}          → 학생 PDF 를 드라이브 폴더에 저장 + 시트에 한 줄 기록
 *                                          (수행평가는 학생 정보·칸별 답·저장 시각·그래프 작은 사본도 함께 — 출처 "웹"/"PDF")
 *   선생님 전용(TEACHER_KEY 가 맞을 때만):
 *   POST {"action":"setKey", key, lesson, rows} → "정답 <차시>" 탭 쓰기 (이 PC 의 npm run exam-key 가 보냄. 정답은 이 코드에 없다)
 *   GET  ?action=teacher&key=…            → 채점 도우미 페이지(채점하기 · 반별 그래프·논술 모아보기 · 직접 점수 입력 · 보정 값 n·x·y)
 *
 * 설정: 왼쪽 ⚙ 프로젝트 설정 → 스크립트 속성 (모두 선택 사항)
 *   NEIS_KEY      NEIS 인증키. 넣으면 시간표·급식을 5줄씩 나눠 받지 않고 한 번에 받음
 *   SUBMIT_TOKEN  site.config.json 의 submitToken 과 같은 아무 문자열. 다른 곳에서 마구 보내는 것을 줄여 줌
 *   FOLDER_ID     제출 PDF 를 모을 드라이브 폴더 ID. 비우면 "정보수업 제출" 폴더를 자동으로 만듦
 *   SHEET_ID      제출 기록 시트 ID. 비우면 위 폴더 안에 "정보수업 제출 기록" 시트를 자동으로 만듦
 *   TEACHER_KEY   선생님만 아는 긴 문자열(저장소에 적지 않는다). 정답 보내기·채점 도우미에 필요. 비우면 그 기능은 꺼짐
 *   ADJUST        보정 값 {"n":0,"x":"","y":""} — 채점 도우미의 「적용」이 씀(손으로 넣지 않아도 됨)
 *
 * 처음 한 번: 위쪽 함수 목록에서 setup 을 골라 ▶ 실행 → 권한 허용. (폴더·시트가 만들어지고 로그에 주소가 찍힘)
 * 배포 방법은 같은 폴더의 README.md 참고.
 */

const NEIS_ENDPOINTS = ['misTimetable', 'hisTimetable', 'mealServiceDietInfo', 'schoolInfo', 'SchoolSchedule'];
const MAX_PDF_BYTES = 20 * 1024 * 1024;   // 20MB 넘는 PDF 는 거절
const ROOT_FOLDER_NAME = '정보수업 제출';
const SHEET_NAME = '정보수업 제출 기록';
const HEADER = ['제출 시각', '차시', '활동지 제목', '학년', '반', '번호', '이름', '파일 이름', 'PDF 링크', '빈칸 답(JSON)',
  '저장 시각', '출처', '그래프(JSON)'];   // 뒤 3칸은 수행평가 채점용(2026-10-04) — 예전 시트에는 머리글만 덧붙인다
const MAX_GRAPH_BYTES = 2 * 1024 * 1024;   // 그래프 작은 사본 한 장 한도
// 잠금(차례): 시트에 쓰는 동안 한 사람씩. 못 받으면 쓰지 않는다
const LOCK_WAIT_SUBMIT = 60000;   // 제출 — 실패로 돌려주면 학생 화면이 자동으로 다시 보낸다
const LOCK_WAIT = 20000;          // 선생님 쪽(점수·보정 등)
const BUSY = '사람이 몰려 저장하지 못했어요. 잠시 뒤 다시 해 주세요.';
const VERSION = '2026-11-27-teacher-ui';   // 새 버전 배포를 주소로 확인하는 값(연결 확인 응답에 보임)

function doGet(e) {
  const p = (e && e.parameter) || {};
  if (p.action === 'neis') return neis_(p);
  if (p.action === 'teacher') return teacherPage_(p.key);
  return json_({ ok: true, service: 'msi-api', version: VERSION, time: new Date().toISOString() });
}

function doPost(e) {
  let body;
  try { body = JSON.parse(e.postData.contents); } catch (err) { return json_({ ok: false, error: 'JSON 형식이 아니에요' }); }
  if (body.action === 'submit') return submit_(body);
  if (body.action === 'setKey') return setKey_(body);
  return json_({ ok: false, error: '알 수 없는 요청이에요' });
}

// ---------------------------------------------------------------- NEIS 프록시
function neis_(p) {
  const endpoint = String(p.endpoint || '');
  if (NEIS_ENDPOINTS.indexOf(endpoint) < 0) return json_({ ok: false, error: '허용되지 않은 NEIS 항목이에요' });
  const q = [];
  Object.keys(p).forEach(function (k) {
    if (['action', 'endpoint', 'KEY'].indexOf(k) < 0) q.push(encodeURIComponent(k) + '=' + encodeURIComponent(p[k]));
  });
  const key = prop_('NEIS_KEY');
  if (key) q.push('KEY=' + encodeURIComponent(key));
  const url = 'https://open.neis.go.kr/hub/' + endpoint + '?' + q.join('&');

  const cache = CacheService.getScriptCache();
  const ck = 'neis:' + Utilities.base64EncodeWebSafe(Utilities.computeDigest(Utilities.DigestAlgorithm.MD5, url));
  const hit = cache.get(ck);
  if (hit) return text_(hit);
  const res = UrlFetchApp.fetch(url, { muteHttpExceptions: true });
  const txt = res.getContentText('UTF-8');
  if (res.getResponseCode() === 200 && txt.length < 90000) cache.put(ck, txt, 600); // 10분 캐시(항목당 100KB 한도)
  return text_(txt);
}

// ---------------------------------------------------------------- 제출
function submit_(b) {
  const token = prop_('SUBMIT_TOKEN');
  if (token && b.token !== token) return json_({ ok: false, error: '제출 토큰이 맞지 않아요' });
  if (!b.pdf) return json_({ ok: false, error: 'PDF 가 비어 있어요' });
  const bytes = Utilities.base64Decode(b.pdf);
  if (bytes.length > MAX_PDF_BYTES) return json_({ ok: false, error: '파일이 너무 커요' });

  const lesson = clean_(String(b.lesson || '기타').replace(/\//g, '-'), 60);   // "data-analysis/06" → "data-analysis-06"
  const filename = clean_(b.filename || '활동지.pdf', 120);
  const root = rootFolder_();
  const folder = subFolder_(root, lesson);
  const stamp = Utilities.formatDate(new Date(), 'Asia/Seoul', 'MMdd-HHmmss');
  const file = folder.createFile(Utilities.newBlob(bytes, 'application/pdf', stamp + ' ' + filename));

  // 학생 정보: 활동지가 보낸 student 를 먼저, 없으면 파일 이름 규칙 "20108 홍길동 활동지.pdf"(학년 1 + 반 2 + 번호 2)에서
  const m = filename.match(/^(?:(\d)(\d{2})(\d{2})\s+)?(.+?)\s*활동지/) || [];
  const st = b.student || {};
  const num = (v) => { const d = String(v == null ? '' : v).replace(/[^0-9]/g, ''); return d ? Number(d) : ''; };
  const grade = st.grade != null && String(st.grade).trim() ? num(st.grade) : (m[1] || '');
  const cls = st.cls != null && String(st.cls).trim() ? num(st.cls) : (m[2] ? Number(m[2]) : '');
  const no = st.no != null && String(st.no).trim() ? num(st.no) : (m[3] ? Number(m[3]) : '');
  const name = st.name ? clean_(st.name, 40) : (m[4] || '');

  // 그래프 작은 사본(채점 도우미의 반별 모아보기용) → <차시>/그래프/ 폴더
  const graphIds = {};
  const graphs = b.graphs || {};
  const gUnits = Object.keys(graphs).slice(0, 6);
  if (gUnits.length) {
    const gFolder = subFolder_(folder, '그래프');
    gUnits.forEach((u) => {
      const g = String(graphs[u] || '').match(/^data:image\/(jpeg|png);base64,(.+)$/);
      if (!g) return;
      const gBytes = Utilities.base64Decode(g[2]);
      if (gBytes.length > MAX_GRAPH_BYTES) return;
      const gName = stamp + ' ' + clean_(u, 20) + ' ' + filename.replace(/\.pdf$/i, '') + (g[1] === 'png' ? '.png' : '.jpg');
      graphIds[u] = gFolder.createFile(Utilities.newBlob(gBytes, 'image/' + g[1], gName)).getId();
    });
  }

  const lock = LockService.getScriptLock();
  if (!lock.tryLock(LOCK_WAIT_SUBMIT)) {   // 다시 보낼 때 파일이 겹치지 않게 휴지통으로
    try { file.setTrashed(true); Object.keys(graphIds).forEach((u) => DriveApp.getFileById(graphIds[u]).setTrashed(true)); } catch (err) { /* 파일 정리가 실패해도 제출 실패로 알리는 것이 먼저 */ }
    return json_({ ok: false, error: BUSY });
  }
  try {
    sheet_(root).appendRow([
      new Date(), lesson, clean_(b.title || '', 80),
      grade, cls, no, name,
      filename, file.getUrl(), JSON.stringify(b.answers || {}).slice(0, 45000),
      b.savedAt ? String(b.savedAt).slice(0, 40) : '', b.source === 'pdf' ? 'PDF' : '웹',
      Object.keys(graphIds).length ? JSON.stringify(graphIds) : '',
    ]);
  } finally {
    lock.releaseLock();
  }
  return json_({ ok: true, file: file.getName() });
}

// ---------------------------------------------------------------- 수행평가 채점 (선생님 전용 — TEACHER_KEY)
// 탭 이름: "정답 <차시>"(npm run exam-key 가 씀) · "채점 <차시>" · "직접 점수 <차시>" · "문항 분석 <차시>" · "결과"(09·10 모음)
// 채점 탭 F열 「보정 총점」(2026-11-04) = 총점 + n, x 보다 작으면 x · y 보다 크면 y — 코드가 숫자로 쓴다(수식 아님). n·x·y 는 채점 도우미에서, 모든 차시 공통.
// 결과 탭 = RESULT_LESSONS 채점 탭의 학년 반 번호 이름 총점 보정 총점을 모아 학년→반→번호 순(채점하기·점수·보정 때마다 다시 씀, 숫자만).
// <차시> 는 제출 시트의 "차시" 칸과 같은 모양(data-analysis-09).
// 칸 종류(kind): one 하나 고르기 · set 여러 개 고르기(순서 무관) · order 순서 · text 글자(앞뒤 공백·대소문자 무시, 허용 답 목록)
//               · graph 그래프 · essay 논술 — 이 둘은 선생님이 직접 채점(2026-11-04 essay 추가). 논술의 "정답" 칸에는 채점 기준이 들어온다.
// 직접 점수 탭: 예전에 만든 "그래프 점수 <차시>" 탭이 있으면 그대로 쓴다(09 의 점수가 남게).

const MANUAL_KINDS = ['graph', 'essay'];
const RESULT_LESSONS = ['data-analysis-09', 'data-analysis-10'];   // 결과 탭에 모으는 차시(데이터분석 수행평가 A형·B형)
const RESULT_TAB = '결과';
function manual_(k) { return MANUAL_KINDS.indexOf(k.kind) >= 0; }
function manualTabName_(ss, lesson) { return ss.getSheetByName('그래프 점수 ' + lesson) ? '그래프 점수 ' + lesson : '직접 점수 ' + lesson; }

function teacherOk_(key) { const k = prop_('TEACHER_KEY'); return !!k && String(key || '') === k; }
function lessonName_(s) { return clean_(String(s || '').replace(/\//g, '-'), 60); }
function book_() { return sheet_(rootFolder_()).getParent(); }
function tab_(ss, name) { return ss.getSheetByName(name) || ss.insertSheet(name, ss.getNumSheets()); }   // 맨 뒤에 — 첫 탭은 늘 "제출 기록"

function setKey_(b) {
  if (!teacherOk_(b.key)) return json_({ ok: false, error: '선생님 열쇠(TEACHER_KEY)가 맞지 않아요' });
  const lesson = lessonName_(b.lesson);
  const rows = (b.rows || []).map((r) => [String(r.unit), String(r.kind), String(r.answer == null ? '' : r.answer),
    (r.accept || []).join(' | '), Number(r.points) || 0, String(r.label || '')]);
  if (!rows.length) return json_({ ok: false, error: '정답 줄이 비어 있어요' });
  const sh = tab_(book_(), '정답 ' + lesson);
  sh.clear();
  sh.getRange(1, 1, 1, 6).setValues([['칸', '종류', '정답', '허용 답(| 로 구분)', '배점', '칸 이름']]).setFontWeight('bold');
  sh.getRange(2, 1, rows.length, 6).setNumberFormat('@').setValues(rows);
  sh.setFrozenRows(1);
  return json_({ ok: true, lesson: lesson, rows: rows.length, points: rows.reduce((s, r) => s + r[4], 0) });
}

// ---- 순수 함수(시트·드라이브를 쓰지 않음) ----
function norm_(s) { return String(s == null ? '' : s).trim().toLowerCase(); }
function digits_(s) { return String(s == null ? '' : s).replace(/[^0-9]/g, ''); }
function studentKey_(s) { return [digits_(s.grade), digits_(s.cls), digits_(s.no), String(s.name || '').trim()].join('|'); }

/** 한 칸 채점: true 맞음 · false 틀림/빈칸 · null 직접 채점(graph · essay) */
function scoreUnit_(k, value) {
  if (manual_(k)) return null;
  const v = norm_(value);
  if (!v) return false;
  if (k.kind === 'set') {
    const sort = (s) => norm_(s).split(',').map((x) => x.trim()).filter(Boolean).sort().join(',');
    return sort(value) === sort(k.answer);
  }
  if (k.kind === 'text') return [k.answer].concat(k.accept || []).map(norm_).filter(Boolean).indexOf(v) >= 0;
  return v === norm_(k.answer);   // one · order
}

/** 같은 학생(학년·반·번호·이름)은 저장 시각이 가장 늦은 것 하나만 */
function pickLatest_(subs) {
  const best = {};
  subs.forEach((s) => {
    const key = studentKey_(s);
    const t = Date.parse(s.savedAt) || Date.parse(s.submittedAt) || 0;
    if (!best[key] || t >= best[key]._t) { s._t = t; best[key] = s; }
  });
  return Object.keys(best).map((k) => best[k]);
}

/** 채점 표 만들기 — keyRows: [{unit,kind,answer,accept,points,label}], subs: pickLatest_ 결과 */
function buildGrade_(keyRows, subs) {
  const sorted = subs.slice().sort((a, b) =>
    (Number(digits_(a.grade)) || 999) - (Number(digits_(b.grade)) || 999) ||   // 학년 → 반 → 번호 → 이름 순
    (Number(digits_(a.cls)) || 999) - (Number(digits_(b.cls)) || 999) ||
    (Number(digits_(a.no)) || 999) - (Number(digits_(b.no)) || 999) ||
    String(a.name).localeCompare(String(b.name), 'ko'));
  const nameCount = {};
  sorted.forEach((s) => { const n = String(s.name || '').trim(); nameCount[n] = (nameCount[n] || 0) + 1; });
  const auto = keyRows.filter((k) => !manual_(k));
  const stats = keyRows.map(() => ({ right: 0, tried: 0 }));
  const students = sorted.map((s) => {
    const marks = keyRows.map((k, i) => {
      const value = String((s.answers || {})[k.unit] == null ? '' : s.answers[k.unit]).trim();
      const ok = scoreUnit_(k, value);
      if (ok !== null) { if (value) stats[i].tried++; if (ok) stats[i].right++; }
      return { unit: k.unit, value: value, ok: ok, points: Number(k.points) || 0 };
    });
    const score = marks.reduce((t, m) => t + (m.ok ? m.points : 0), 0);
    const flags = [];
    if (!digits_(s.cls) || !digits_(s.no)) flags.push('반·번호 없음');
    if (nameCount[String(s.name || '').trim()] > 1) flags.push('같은 이름');
    return { key: studentKey_(s), sub: s, marks: marks, score: score, flags: flags };
  });
  const analysis = keyRows.map((k, i) => ({ unit: k.unit, kind: k.kind, points: Number(k.points) || 0,
    right: stats[i].right, tried: stats[i].tried, total: students.length,
    rate: manual_(k) || !students.length ? '' : Math.round(stats[i].right / students.length * 100) }));
  return { students: students, analysis: analysis, autoMax: auto.reduce((t, k) => t + (Number(k.points) || 0), 0) };
}

// ---- 시트 읽기·쓰기 ----
function readKey_(ss, lesson) {
  const sh = ss.getSheetByName('정답 ' + lesson);
  if (!sh || sh.getLastRow() < 2) throw new Error('"정답 ' + lesson + '" 탭이 없어요. 이 PC 에서 npm run exam-key 를 --send 로 먼저 보내 주세요.');
  return sh.getRange(2, 1, sh.getLastRow() - 1, 6).getDisplayValues().filter((r) => r[0]).map((r) => ({
    unit: r[0], kind: r[1], answer: r[2], accept: r[3] ? r[3].split('|').map((x) => x.trim()).filter(Boolean) : [], points: Number(r[4]) || 0, label: r[5],
  }));
}
function readSubs_(ss, lesson) {
  const sh = ss.getSheets()[0];
  const v = sh.getDataRange().getValues();
  const h = v[0].map(String), col = (n) => h.indexOf(n);
  const at = { t: col('제출 시각'), l: col('차시'), g: col('학년'), c: col('반'), n: col('번호'), nm: col('이름'), pdf: col('PDF 링크'),
    a: col('빈칸 답(JSON)'), s: col('저장 시각'), src: col('출처'), gr: col('그래프(JSON)') };
  const parse = (x) => { try { return JSON.parse(x || '{}') || {}; } catch (e) { return {}; } };
  return v.slice(1).filter((r) => String(r[at.l]) === lesson).map((r) => ({
    submittedAt: r[at.t] instanceof Date ? r[at.t].toISOString() : String(r[at.t]),
    grade: r[at.g], cls: r[at.c], no: r[at.n], name: String(r[at.nm] || ''), pdf: r[at.pdf], answers: parse(r[at.a]),
    savedAt: at.s >= 0 ? String(r[at.s] || '') : '', source: at.src >= 0 ? String(r[at.src] || '') : '', graphs: at.gr >= 0 ? parse(r[at.gr]) : {},
  }));
}
function scoreTab_(ss, lesson, graphUnits) {
  const sh = tab_(ss, manualTabName_(ss, lesson));
  if (sh.getLastRow() === 0) {
    sh.getRange(1, 1, 1, 5 + graphUnits.length).setValues([['학생 키', '학년', '반', '번호', '이름'].concat(graphUnits)]).setFontWeight('bold');
    sh.setFrozenRows(1);
  } else {   // 정답 표에 직접 채점 칸이 새로 생겼으면 머리글 뒤에 덧붙인다
    const head = sh.getRange(1, 1, 1, Math.max(1, sh.getLastColumn())).getValues()[0].map(String);
    const add = graphUnits.filter((u) => head.indexOf(u) < 0);
    if (add.length) sh.getRange(1, head.length + 1, 1, add.length).setValues([add]).setFontWeight('bold');
  }
  return sh;
}

function grade_(lesson) {
  const ss = book_();
  const keyRows = readKey_(ss, lesson);
  const g = buildGrade_(keyRows, pickLatest_(readSubs_(ss, lesson)));
  const graphUnits = keyRows.filter(manual_).map((k) => k.unit);
  const mTab = scoreTab_(ss, lesson, graphUnits);
  const mHead = mTab.getRange(1, 1, 1, mTab.getLastColumn()).getValues()[0].map(String);
  const sName = "'" + mTab.getName() + "'";

  const sh = tab_(ss, '채점 ' + lesson);
  sh.clear();
  // 총점은 이름 바로 옆(E열)에 — 칸별 ○/✕ 를 넘겨 보지 않아도 점수가 한눈에 보이게(2026-10-12)
  const head = ['학년', '반', '번호', '이름', '총점', '보정 총점', '저장 시각', '출처', 'PDF']
    .concat(keyRows.map((k) => manual_(k) ? k.unit + ' (직접)' : k.unit))
    .concat(['자동 점수(' + g.autoMax + ')', '직접 점수', '확인', '학생 키']);
  const nU = keyRows.length, cAuto = 10 + nU, cKey = cAuto + 3;
  const colA1 = (c) => { let s = ''; while (c > 0) { const m = (c - 1) % 26; s = String.fromCharCode(65 + m) + s; c = Math.floor((c - 1) / 26); } return s; };
  const rows = [], bgs = [];
  g.students.forEach((st, i) => {
    const r = i + 2, s = st.sub;
    const manualCells = [];
    const cells = st.marks.map((m, j) => {
      if (m.ok === null) {
        manualCells.push(colA1(10 + j) + r);
        const gc = mHead.indexOf(m.unit) + 1;   // 직접 점수 탭에서 이 칸의 열(머리글로 찾음 — 칸이 나중에 덧붙어도 맞게)
        return '=IFERROR(INDEX(' + sName + '!' + colA1(gc) + ':' + colA1(gc) + ',MATCH($' + colA1(cKey) + r + ',' + sName + '!A:A,0)),"")';
      }
      return (m.ok ? '○ ' : '✕ ') + (m.value || '(안 씀)');
    });
    const pdf = s.pdf ? '=HYPERLINK("' + String(s.pdf).replace(/"/g, '') + '","PDF")' : '';
    rows.push([s.grade, s.cls, s.no, s.name, '=' + colA1(cAuto) + r + '+N(' + colA1(cAuto + 1) + r + ')', '',
      s.savedAt || s.submittedAt, s.source || '웹', pdf].concat(cells).concat([
      st.score, manualCells.length ? '=SUM(' + manualCells.join(',') + ')' : 0,
      st.flags.join(', '), st.key]));
    bgs.push(new Array(9).fill(st.flags.length ? '#fff4c2' : null)
      .concat(st.marks.map((m) => m.ok === null ? '#eef0fb' : m.ok ? '#e3f4e1' : '#fbe3e3'))
      .concat([null, null, st.flags.length ? '#fff4c2' : null, null]));
  });
  sh.getRange(1, 1, 1, head.length).setValues([head]).setFontWeight('bold');
  if (rows.length) {
    sh.getRange(2, 1, rows.length, head.length).setValues(rows);
    sh.getRange(2, 1, rows.length, head.length).setBackgrounds(bgs);
  }
  if (rows.length) sh.getRange(2, 5, rows.length, 2).setFontWeight('bold');   // 총점 · 보정 총점
  sh.setFrozenRows(1); sh.setFrozenColumns(6);
  sh.hideColumns(cKey);
  fillAdjusted_(sh, readAdjust_());
  if (RESULT_LESSONS.indexOf(lesson) >= 0) rebuildResult_(ss);

  const an = tab_(ss, '문항 분석 ' + lesson);
  an.clear();
  an.getRange(1, 1, 1, 6).setValues([['칸', '종류', '배점', '맞은 학생', '학생 수', '정답률(%)']]).setFontWeight('bold');
  if (g.analysis.length) an.getRange(2, 1, g.analysis.length, 6).setValues(g.analysis.map((a) =>
    [a.unit, MANUAL_KINDS.indexOf(a.kind) >= 0 ? '직접' : a.kind, a.points, MANUAL_KINDS.indexOf(a.kind) >= 0 ? '' : a.right, a.total, a.rate]));

  const n = g.students.length;
  return { lesson: lesson, students: n, autoMax: g.autoMax,
    autoAvg: n ? Math.round(g.students.reduce((t, s) => t + s.score, 0) / n * 10) / 10 : 0,
    flagged: g.students.filter((s) => s.flags.length).length, url: ss.getUrl() + '#gid=' + sh.getSheetId() };
}

// ---- 보정 총점(F열) · 결과 탭 — 수식 없이 숫자로 ----
function readAdjust_() {
  let a = {};
  try { a = JSON.parse(prop_('ADJUST') || '{}') || {}; } catch (e) { a = {}; }
  const num = (v) => (v === '' || v == null || isNaN(Number(v)) ? '' : Number(v));
  return { n: Number(a.n) || 0, x: num(a.x), y: num(a.y) };
}
function clamp_(t, a) {
  let v = (Number(t) || 0) + a.n;
  if (a.x !== '' && v < a.x) v = a.x;
  if (a.y !== '' && v > a.y) v = a.y;
  return Math.round(v * 100) / 100;
}
/** 채점 탭의 F열(보정 총점)을 E열(총점 — 수식이 계산한 값)로 다시 씀. row 를 주면 그 줄만 */
function fillAdjusted_(sh, adj, row) {
  if (!sh || String(sh.getRange(1, 6).getValue()) !== '보정 총점') return;   // 보정 열이 생기기 전 채점 탭(채점하기를 다시 누르면 생김)
  SpreadsheetApp.flush();
  const last = sh.getLastRow();
  if (last < 2) return;
  const r0 = row || 2, n = row ? 1 : last - 1;
  const totals = sh.getRange(r0, 5, n, 1).getValues();
  sh.getRange(r0, 6, n, 1).setValues(totals.map((t) => [clamp_(t[0], adj)]));
}
/** 결과 탭 — RESULT_LESSONS 채점 탭의 앞 6열을 모아 학년→반→번호 순으로 통째로 다시 씀 */
function rebuildResult_(ss) {
  SpreadsheetApp.flush();
  let rows = [];
  RESULT_LESSONS.forEach((l) => {
    const g = ss.getSheetByName('채점 ' + l);
    if (!g || g.getLastRow() < 2 || String(g.getRange(1, 6).getValue()) !== '보정 총점') return;
    rows = rows.concat(g.getRange(2, 1, g.getLastRow() - 1, 6).getValues());
  });
  const n = (v) => (digits_(v) ? Number(digits_(v)) : Infinity);   // 빈 학년·반·번호는 맨 뒤
  rows.sort((p, q) => n(p[0]) - n(q[0]) || n(p[1]) - n(q[1]) || n(p[2]) - n(q[2]) || String(p[3]).localeCompare(String(q[3]), 'ko'));
  const sh = tab_(ss, RESULT_TAB);
  sh.clear();
  sh.getRange(1, 1, 1, 6).setValues([['학년', '반', '번호', '이름', '총점', '보정 총점']]).setFontWeight('bold');
  if (rows.length) sh.getRange(2, 1, rows.length, 6).setValues(rows.map((r) => r.map((v, i) => (i >= 4 ? Number(v) || 0 : v))));
  sh.setFrozenRows(1);
}

// ---- 채점 도우미 페이지(google.script.run 으로 부르는 함수 — 모두 열쇠 확인) ----
function teacherPage_(key) {
  if (!teacherOk_(key)) return HtmlService.createHtmlOutput('<p style="font:16px sans-serif">선생님 열쇠가 맞지 않거나 TEACHER_KEY 가 설정되지 않았어요.</p>');
  return HtmlService.createHtmlOutput(TEACHER_HTML.replace('__KEY__', () => JSON.stringify(String(key))))
    .setTitle('수행평가 채점 도우미').addMetaTag('viewport', 'width=device-width, initial-scale=1');
}
function guard_(key) { if (!teacherOk_(key)) throw new Error('선생님 열쇠가 맞지 않아요'); }
function teacherLessons(key) {
  guard_(key);
  return book_().getSheets().map((s) => s.getName()).filter((n) => n.indexOf('정답 ') === 0).map((n) => n.slice(3));
}
function teacherGrade(key, lesson) { guard_(key); return grade_(lessonName_(lesson)); }
function teacherGallery(key, lesson, cls) {
  guard_(key);
  lesson = lessonName_(lesson);
  const ss = book_();
  const keyRows = readKey_(ss, lesson);
  const manual = keyRows.filter(manual_).map((k) => ({ unit: k.unit, points: k.points, kind: k.kind, label: k.label, rubric: k.kind === 'essay' ? k.answer : '' }));
  const latest = pickLatest_(readSubs_(ss, lesson));
  const classes = Array.from(new Set(latest.map((s) => digits_(s.cls) || '?'))).sort((a, b) => (Number(a) || 999) - (Number(b) || 999));
  const sh = scoreTab_(ss, lesson, manual.map((m) => m.unit));
  const sv = sh.getDataRange().getValues(), sh0 = sv[0].map(String), scores = {};
  sv.slice(1).forEach((r) => { const o = {}; manual.forEach((m) => { const c = sh0.indexOf(m.unit); if (c >= 0 && r[c] !== '') o[m.unit] = r[c]; }); scores[r[0]] = o; });
  const want = String(cls || classes[0] || '');
  const list = latest.filter((s) => (digits_(s.cls) || '?') === want)
    .sort((a, b) => (Number(digits_(a.no)) || 999) - (Number(digits_(b.no)) || 999) || String(a.name).localeCompare(String(b.name), 'ko'))
    .map((s) => {
      const texts = {};
      manual.forEach((m) => { if (m.kind === 'essay') texts[m.unit] = String((s.answers || {})[m.unit] == null ? '' : s.answers[m.unit]); });
      return { key: studentKey_(s), grade: s.grade, cls: s.cls, no: s.no, name: s.name, pdf: s.pdf, graphs: s.graphs || {}, texts: texts, scores: scores[studentKey_(s)] || {} };
    });
  return { lesson: lesson, manual: manual, classes: classes, cls: want, students: list };
}
function teacherImage(key, id) {
  guard_(key);
  const blob = DriveApp.getFileById(id).getBlob();
  return 'data:' + blob.getContentType() + ';base64,' + Utilities.base64Encode(blob.getBytes());
}
function teacherScore(key, lesson, skey, unit, score, info) {
  guard_(key);
  lesson = lessonName_(lesson);
  const ss = book_();
  const manual = readKey_(ss, lesson).filter(manual_).map((k) => k.unit);
  const sh = scoreTab_(ss, lesson, manual);
  const head = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0].map(String);
  const c = head.indexOf(unit);
  if (c < 0) throw new Error(sh.getName() + ' 탭에 "' + unit + '" 칸이 없어요');
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(LOCK_WAIT)) throw new Error(BUSY);
  try {
    const keys = sh.getLastRow() > 1 ? sh.getRange(2, 1, sh.getLastRow() - 1, 1).getValues().map((r) => String(r[0])) : [];
    let r = keys.indexOf(String(skey)) + 2;
    if (r < 2) { r = sh.getLastRow() + 1; sh.getRange(r, 1, 1, 5).setValues([[skey, info.grade || '', info.cls || '', info.no || '', info.name || '']]); }
    sh.getRange(r, c + 1).setValue(score === '' || score == null ? '' : Number(score));
    // 채점 탭이 있으면 그 학생의 보정 총점(F열)도 바로 — 총점(E열)은 수식이라 저절로 바뀜
    const g = ss.getSheetByName('채점 ' + lesson);
    if (g && g.getLastRow() >= 2) {
      const gh = g.getRange(1, 1, 1, g.getLastColumn()).getValues()[0].map(String), kc = gh.indexOf('학생 키');
      const gr = kc >= 0 ? g.getRange(2, kc + 1, g.getLastRow() - 1, 1).getValues().map((x) => String(x[0])).indexOf(String(skey)) : -1;
      if (gr >= 0) fillAdjusted_(g, readAdjust_(), gr + 2);
      if (RESULT_LESSONS.indexOf(lesson) >= 0) rebuildResult_(ss);
    }
  } finally { lock.releaseLock(); }
  return true;
}
function teacherAdjustGet(key) { guard_(key); return readAdjust_(); }
/** 보정 값 저장 → 모든 채점 탭의 보정 총점(F열) + 결과 탭 다시 씀 */
function teacherAdjust(key, n, x, y) {
  guard_(key);
  const toNum = (v, blank) => (v === '' || v == null ? blank : Number(v));
  const a = { n: toNum(n, 0) || 0, x: toNum(x, ''), y: toNum(y, '') };
  if ((a.x !== '' && isNaN(a.x)) || (a.y !== '' && isNaN(a.y)) || isNaN(a.n)) throw new Error('숫자로 적어 주세요');
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(LOCK_WAIT)) throw new Error(BUSY);
  try {
    PropertiesService.getScriptProperties().setProperty('ADJUST', JSON.stringify(a));
    const ss = book_();
    ss.getSheets().forEach((t) => { if (t.getName().indexOf('채점 ') === 0) fillAdjusted_(t, a); });
    rebuildResult_(ss);
    return { adjust: a, url: ss.getUrl() + '#gid=' + ss.getSheetByName(RESULT_TAB).getSheetId() };
  } finally { lock.releaseLock(); }
}

// 채점 도우미 화면(2026-11-27 선생님 고름 — 시안 C 「문항별 채점」: 위 떠 있는 알약 막대 + 왼쪽 메뉴 + 문항 탭 표, 색은 크림·갈색·장미 그대로)
// 주의: 이 글은 JS 템플릿 문자열 안이라 백틱·달러+중괄호·역슬래시를 쓰지 않는다.
const TEACHER_HTML = `<!doctype html><html lang="ko"><head><meta charset="utf-8">
<link rel="stylesheet" href="https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/static/pretendard.css">
<style>
:root{--bg:#F4F2FA;--card:#fff;--ink:#4B3B6B;--soft:#5A4C7D;--faint:#6B5B93;--line:#D8D2EE;--line2:#E7E3F4;--ctl:#8F84B3;--rose:#5B4E9A;--rose-d:#463A7A;--rose-t:#E6E9F7;--sand:#ECE9F6;--paper:#FAF9FD;--butter:#FFF8E1;--ok:#22603D;--ok-t:#E4F2E9;--warn:#6A4F00;--warn-t:#FFF1BF;--bad:#A3263A;--bad-t:#FCE4E6;--lil:#4E3F80;--lil-t:#EEE9F7;--shadow:0 6px 20px rgba(75,59,107,.12)}
*{box-sizing:border-box}
body{margin:0;background:var(--bg);color:var(--ink);font:16px/1.6 Pretendard,'Malgun Gothic','Apple SD Gothic Neo',sans-serif}
button,select,input{font:inherit;color:inherit}
:focus-visible{outline:3px solid var(--rose);outline-offset:2px}
a{color:var(--rose-d)}
svg.i{width:18px;height:18px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round;flex:none}
[hidden]{display:none!important}
.top{position:relative;height:92px}
.strip{height:54px;background:var(--ink)}
.bar{position:absolute;top:24px;left:16px;right:16px;height:56px;padding:0 8px 0 10px;display:flex;align-items:center;gap:12px;background:var(--card);border-radius:999px;box-shadow:var(--shadow)}
.badge{width:36px;height:36px;border-radius:12px;background:var(--rose);color:#fff;display:inline-flex;align-items:center;justify-content:center;flex:none}
.bar h1{margin:0;font-size:18px;font-weight:800;flex-grow:1;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.pill{display:inline-flex;align-items:center;gap:6px;min-height:32px;padding:2px 12px;border-radius:999px;font-size:14px;font-weight:700}
.pill:empty{display:none}
.pill.ok{background:var(--ok-t);color:var(--ok)} .pill.wait{background:var(--warn-t);color:var(--warn)} .pill.bad{background:var(--bad-t);color:var(--bad)}
.btn{display:inline-flex;align-items:center;justify-content:center;gap:6px;min-height:44px;padding:0 18px;border-radius:999px;border:2px solid var(--ink);background:var(--card);color:var(--ink);font-size:15px;font-weight:700;cursor:pointer;text-decoration:none;white-space:nowrap}
.btn.main{background:var(--rose);border-color:var(--rose);color:#fff}
.btn.sm{min-height:36px;padding:0 14px;font-size:14px}
.btn:disabled{opacity:.45;cursor:wait}
.wrap{display:flex;flex-wrap:wrap;gap:28px;padding:28px 24px 64px;align-items:flex-start}
.nav{flex:0 0 200px;padding:12px;background:var(--card);border-radius:20px;box-shadow:var(--shadow);display:flex;flex-direction:column;gap:4px}
.nav button{display:flex;align-items:center;gap:10px;width:100%;min-height:44px;padding:0 12px;border:0;border-radius:12px;background:transparent;color:var(--faint);font-size:15px;font-weight:500;cursor:pointer;text-align:left}
.nav button.on{background:var(--rose-t);color:var(--rose-d);font-weight:700}
main{flex:999 1 560px;min-width:0;max-width:1120px;display:flex;flex-direction:column;gap:20px}
.card{background:var(--card);border-radius:20px;padding:20px 24px;border:1px solid var(--line2);box-shadow:0 1px 2px rgba(74,59,50,.06)}
.card h2{margin:0;font-size:18px;font-weight:800}
.desc{margin:4px 0 0;font-size:15px;color:var(--faint)}
.row{display:flex;flex-wrap:wrap;gap:14px;align-items:center}
.lbl{display:flex;align-items:center;gap:8px;font-weight:700;color:var(--soft)}
.seg{display:inline-flex;padding:4px;gap:4px;border-radius:14px;background:var(--sand)}
.seg button{min-height:36px;min-width:60px;padding:0 14px;border:0;border-radius:10px;background:transparent;color:var(--soft);font-size:15px;font-weight:700;cursor:pointer}
.seg button.on{background:var(--card);color:var(--ink);box-shadow:0 1px 3px rgba(74,59,50,.18)}
select,input[type=number]{min-height:44px;padding:0 12px;border:1.5px solid var(--ctl);border-radius:12px;background:var(--card)}
select{min-width:110px} input[type=number]{width:96px}
select:focus,input:focus{border-color:var(--rose)}
.tabs{display:flex;flex-wrap:wrap;gap:10px;margin-top:16px}
.tabs button{display:flex;flex-direction:column;align-items:flex-start;min-width:124px;padding:10px 16px;border:1.5px solid var(--line);border-radius:14px;background:var(--card);cursor:pointer;text-align:left}
.tabs button.on{border:2px solid var(--ink);background:var(--rose-t)}
.tabs b{font-size:17px;font-weight:800} .tabs b small{font-size:13px;font-weight:500;color:var(--faint);margin-left:4px} .tabs span{font-size:13px;color:var(--soft)}
.note{margin:0;padding:12px 16px;border-radius:14px;background:var(--card);border:1px solid var(--line2);font-size:15px}
.note:empty{display:none}
.rub{background:var(--butter);border:1.5px dashed #D9C38E;box-shadow:none}
.rub h2{font-size:16px} .rub h2 small{font-size:14px;font-weight:500;color:var(--soft)}
.rub p{margin:6px 0 0;white-space:pre-wrap}
.tbl{padding:0;overflow:hidden}
.tbl-head{display:flex;align-items:center;gap:10px;padding:18px 24px}
.tbl-head h2{flex-grow:1}
.scroll{overflow-x:auto}
table{width:100%;border-collapse:collapse;min-width:760px}
th{font-size:13px;font-weight:700;color:var(--soft);text-align:left;padding:10px 12px;border-bottom:1.5px solid var(--line);background:var(--paper)}
th:first-child,td:first-child{padding-left:24px} th:last-child,td:last-child{padding-right:24px}
td{padding:14px 12px;border-bottom:1px solid var(--line2);vertical-align:top}
td.who b{display:block;font-size:15px} td.who span.nm{display:block;font-size:15px}
.chips{display:flex;flex-wrap:wrap;gap:4px;margin-top:6px}
.chip{display:inline-flex;align-items:center;min-height:24px;padding:0 8px;border-radius:999px;font-size:12px;font-weight:700}
.chip.flag{background:var(--warn-t);color:var(--warn)} .chip.wait{background:var(--lil-t);color:var(--lil)} .chip.fail{background:var(--bad-t);color:var(--bad)} .chip.ai{background:var(--rose-t);color:var(--rose-d)}
.essay{white-space:pre-wrap;word-break:break-word;line-height:1.75}
.essay.empty{color:var(--faint)}
.ai{margin-top:8px;padding:8px 12px;border-radius:12px;background:var(--rose-t);color:#6E2A43;font-size:14px}
.sc{display:flex;flex-wrap:wrap;gap:6px}
.sc button{min-height:44px;min-width:44px;padding:0 8px;border:1.5px solid var(--ctl);border-radius:12px;background:var(--card);font-size:15px;font-weight:700;cursor:pointer}
.sc button.on{background:var(--ink);border-color:var(--ink);color:#fff}
.sc button.auto{background:var(--rose-t);border:2px dashed var(--rose);color:var(--rose-d)}
.st{font-size:13px;color:var(--ok)} .st.wait{color:var(--warn)} .st.bad{color:var(--bad);font-weight:700}
.tbl-foot{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:12px;padding:16px 24px}
.tbl-foot span{font-size:14px;color:var(--faint)}
.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(420px,1fr));gap:16px;margin-top:16px}
.scard{border:1.5px solid var(--line);border-radius:16px;padding:18px 20px;display:flex;flex-direction:column;gap:14px}
.scard header{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
.scard h3{margin:0;font-size:17px;font-weight:800;flex-grow:1}
.tot{font-size:15px;font-weight:800;padding:4px 12px;border-radius:999px;background:var(--sand)}
.u{display:flex;flex-direction:column;gap:8px;padding-top:14px;border-top:1px dashed var(--line)}
.u-h{display:flex;align-items:center;gap:8px}
.u-h b{font-size:15px} .u-h small{font-size:13px;color:var(--faint);flex-grow:1}
.u .essay{padding:12px 14px;border-radius:12px;background:var(--paper);border:1px solid var(--line2);font-size:15px;max-height:360px;overflow:auto}
details.rb summary{cursor:pointer;font-size:14px;font-weight:700;color:var(--rose-d)}
details.rb div{margin-top:6px;padding:8px 12px;border-radius:10px;background:var(--butter);white-space:pre-wrap;font-size:14px}
.shot{display:block;width:100%;max-width:560px;height:auto;min-height:60px;border:1px solid var(--line);border-radius:12px;background:var(--paper)}
.scard .shot{max-width:none}
.none{padding:10px 12px;border:1px dashed var(--ctl);border-radius:12px;color:var(--faint);font-size:14px}
.fields{display:flex;flex-wrap:wrap;gap:16px;align-items:flex-end;margin-top:16px}
.fields label{display:flex;flex-direction:column;gap:6px;font-size:14px;font-weight:700;color:var(--soft)}
.facts{margin:16px 0 0;padding:0;list-style:none;display:flex;flex-direction:column;gap:6px;font-size:15px}
@media (hover:hover){
.btn:not(:disabled):hover{background:var(--sand)} .btn.main:not(:disabled):hover{background:var(--rose-d);border-color:var(--rose-d)}
.nav button:not(.on):hover{color:var(--ink);background:var(--paper)}
.sc button:not(.on):hover{border-color:var(--ink)}
.tabs button:not(.on):hover{border-color:var(--ctl)}
}
@media (max-width:900px){
.nav{flex:1 1 100%;flex-direction:row;overflow-x:auto;border-radius:16px;padding:8px}
.nav button{width:auto;white-space:nowrap}
.wrap{padding:24px 16px 48px;gap:16px}
.grid{grid-template-columns:1fr}
}
@media (max-width:700px){
.bar h1{font-size:15px} .bar .lbl-t{display:none}
.card{padding:16px}
.tbl-head,.tbl-foot{padding-left:16px;padding-right:16px} .tbl-head{flex-wrap:wrap}
table{min-width:0} thead{display:none}
table,tbody,tr,td{display:block}
tr{padding:14px 16px;border-bottom:1px solid var(--line2)}
td,th:first-child,td:first-child,td:last-child{padding:0;border:0}
td+td{margin-top:10px}
td.who{display:flex;flex-wrap:wrap;align-items:center;gap:6px} td.who b,td.who span.nm{display:inline} td.who .chips{margin-top:0}
.grid{grid-template-columns:1fr}
}
</style></head><body>
<header class="top"><div class="strip"></div><div class="bar">
<span class="badge" aria-hidden="true"><svg class="i" viewBox="0 0 24 24"><path d="M4 20h4L19 9l-4-4L4 16v4Z"/><path d="M13.5 6.5l4 4"/></svg></span>
<h1>수행평가 채점</h1>
<span id="save" class="pill" role="status"></span>
<a id="sheet" class="btn sm" target="_blank" rel="noopener" aria-label="구글 시트에서 열기(새 탭)"><span class="lbl-t">구글 시트에서 열기</span><svg class="i" viewBox="0 0 24 24" aria-hidden="true" style="width:14px;height:14px"><path d="M14 4h6v6M20 4l-9 9M19 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1h5"/></svg></a>
</div></header>
<div class="wrap">
<nav class="nav" aria-label="채점 메뉴">
<button type="button" data-view="unit" class="on"><svg class="i" viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="4.5" width="17" height="15" rx="2"/><path d="M3.5 9.5h17M9.5 9.5v10"/></svg>문항별 채점</button>
<button type="button" data-view="student"><svg class="i" viewBox="0 0 24 24" aria-hidden="true"><circle cx="9" cy="8" r="3.5"/><path d="M3 20v-1a5 5 0 0 1 5-5h2a5 5 0 0 1 5 5v1"/></svg>학생별 보기</button>
<button type="button" data-view="auto"><svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v3M12 18v3M3 12h3M18 12h3M6 6l2 2M16 16l2 2M6 18l2-2M16 8l2-2"/></svg>고르기 채점</button>
<button type="button" data-view="adjust"><svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h10M18 7h2M4 17h4M12 17h8"/><circle cx="16" cy="7" r="2"/><circle cx="10" cy="17" r="2"/></svg>점수 보정</button>
</nav>
<main>
<section class="card" id="pick">
<div class="row">
<label class="lbl">차시 <select id="lesson"></select></label>
<span id="clsBox" style="display:contents"><label class="lbl">반 <select id="cls"></select></label>
<button type="button" class="btn main" id="loadBtn">불러오기</button></span>
</div>
<div class="tabs" id="tabs" role="tablist" aria-label="문항"></div>
</section>
<p id="msg" class="note" role="status"></p>
<div id="vUnit">
<section class="card rub" id="rub" hidden><h2 id="rubH"></h2><p id="rubT"></p></section>
<section class="card tbl" id="tbl" hidden>
<div class="tbl-head"><h2 id="tblH"></h2></div>
<div class="scroll"><table><thead><tr><th style="width:150px">번호 · 이름</th><th>학생 답</th><th style="width:300px">점수</th><th style="width:96px">저장</th></tr></thead><tbody id="rows"></tbody></table></div>
<div class="tbl-foot"><span id="footT"></span><button type="button" class="btn main" id="nextBtn"></button></div>
</section>
</div>
<section class="card" id="vStudent" hidden>
<h2 id="stuH">학생별 보기</h2>
<p class="desc">학생 한 명의 모든 칸과 총점을 한눈에 봐요. 여기서 누른 점수도 바로 저장돼요.</p>
<div class="grid" id="grid"></div>
</section>
<section class="card" id="vAuto" hidden>
<h2>고르기 채점</h2>
<p class="desc">고르기·답 칸을 정답 탭 기준으로 채점해 「채점 &lt;차시&gt;」 탭을 다시 써요. 학생이 새로 내면 다시 눌러 주세요. 직접 채점 점수는 그대로 남아요.</p>
<ul class="facts"><li>지금 고른 차시: <b id="autoLesson">-</b> (위에서 바꿔요)</li></ul>
<div class="fields"><button type="button" class="btn main" id="autoBtn">채점하기</button></div>
</section>
<section class="card" id="vAdj" hidden>
<h2>점수 보정</h2>
<p class="desc">보정 총점 = 총점 + n. x 이하는 x, y 이상은 y 로 맞춰요(x·y 를 비우면 제한 없음). 모든 차시에 같이 적용돼요(채점 탭 F열 · 결과 탭).</p>
<div class="fields">
<label>더할 점수 n <input id="an" type="number" step="1"></label>
<label>최저 x <input id="ax" type="number" step="1"></label>
<label>최고 y <input id="ay" type="number" step="1"></label>
<button type="button" class="btn main" id="adjBtn">적용</button>
</div>
</section>
</main>
</div>
<script>
var KEY = __KEY__, $ = function (id) { return document.getElementById(id); };
var VIEW = 'unit', UI = 0, D = null, BY = {}, marks = {}, cells = {};
function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
function run(fn, args, ok) {
  var r = google.script.run.withSuccessHandler(ok).withFailureHandler(function (e) { say('⚠ ' + (e && e.message || e)); busy(false); });
  r[fn].apply(r, [KEY].concat(args));
}
function say(t, link) {
  $('msg').textContent = t;
  if (link) { var a = el('a', '', link.text); a.href = link.url; a.target = '_blank'; a.rel = 'noopener'; $('msg').appendChild(document.createTextNode(' · ')); $('msg').appendChild(a); }
}
function busy(b) { ['loadBtn', 'adjBtn', 'autoBtn'].forEach(function (id) { $(id).disabled = b; }); $('lesson').disabled = b; }
function setAdj(a) { $('an').value = a.n; $('ax').value = a.x; $('ay').value = a.y; }
function opt(sel, list, cur, fmt) { sel.innerHTML = ''; list.forEach(function (v) { var o = document.createElement('option'); o.value = v; o.textContent = fmt ? fmt(v) : v; if (v === cur) o.selected = true; sel.appendChild(o); }); }
function setView(v) {
  VIEW = v;
  Array.prototype.forEach.call(document.querySelectorAll('.nav button'), function (b) { var on = b.getAttribute('data-view') === v; b.className = on ? 'on' : ''; if (on) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current'); });
  $('pick').hidden = v === 'adjust'; $('tabs').hidden = v !== 'unit'; $('clsBox').hidden = v === 'auto';
  $('vUnit').hidden = v !== 'unit'; $('vStudent').hidden = v !== 'student'; $('vAuto').hidden = v !== 'auto'; $('vAdj').hidden = v !== 'adjust';
  render();
}
Array.prototype.forEach.call(document.querySelectorAll('.nav button'), function (b) { b.onclick = function () { setView(b.getAttribute('data-view')); }; });
run('teacherLessons', [], function (list) {
  if (!list.length) { say('정답 탭이 없어요. 이 PC 에서 npm run exam-key -- <차시> --send 로 정답을 먼저 보내 주세요.'); return; }
  opt($('lesson'), list, list[0]); load('');
});
run('teacherAdjustGet', [], setAdj);
$('lesson').onchange = function () { UI = 0; load(''); };
$('loadBtn').onclick = function () { load($('cls').value); };
// ---- 점수 저장 줄(2026-11-27 화면을 바꾸며 더함): 누른 점수를 줄로 세워 하나씩 보낸다(이 API 는 한 칸씩 받음).
// 같은 칸은 마지막 값만 · 실패(사람 몰림·연결)하면 저장될 때까지 다시 보냄 · 적용·불러오기·채점하기는 다 저장한 뒤에.
var Q = {}, order = [], sending = null, timer = null, tries = 0, waiters = [], fails = {}, savedOnce = false;
function pendingCount() { return order.length + (sending ? 1 : 0); }
function idle() { return !pendingCount() && !timer; }
function saveSay(t, cls) { $('save').textContent = t; $('save').className = 'pill ' + (cls || ''); }
function saveStatus(extra) {
  var n = pendingCount(), f = Object.keys(fails).length;
  if (extra) saveSay(extra, 'bad');
  else if (n) saveSay('저장 중 ' + n + '칸 — 창을 닫지 마세요', 'wait');
  else if (f) saveSay('⚠ 저장 못 한 칸 ' + f + '개 — 빨간 표시를 보고 다시 눌러 주세요', 'bad');
  else saveSay(savedOnce ? '✔ 모두 저장됨' : '', 'ok');
}
/** 칸 저장 표시: wait 저장 중 · ok 저장됨 · bad 저장 못 함 — 화면을 다시 그려도 남게 cells 에 둔다 */
function mark(fk, state, why) {
  cells[fk] = { state: state, why: why || '' };
  if (state === 'bad') {   // 저장 안 된 점수를 눌린 것처럼 두지 않음
    var p = fk.split('#'), s = D && D.lesson === p[0] ? BY[p[1]] : null;
    if (s) delete s.scores[p.slice(2).join('#')];
  }
  if (marks[fk]) marks[fk](state, why);
}
function queueScore(lesson, s, unit, score) {
  var k = lesson + '#' + s.key + '#' + unit;
  if (!Q[k]) order.push(k);
  Q[k] = { lesson: lesson, skey: s.key, unit: unit, score: score, info: { grade: s.grade, cls: s.cls, no: s.no, name: s.name } };
  delete fails[k]; mark(k, 'wait');
  saveStatus(); kick(0);
}
function kick(ms) { if (sending || timer) return; timer = setTimeout(function () { timer = null; send(); }, ms); }
function send() {
  if (!order.length) { saveStatus(); var w = waiters; waiters = []; w.forEach(function (f) { f(); }); return; }
  var k = order.shift(), x = Q[k]; delete Q[k]; sending = { k: k, x: x };
  saveStatus();
  google.script.run.withSuccessHandler(function () {
    sending = null; tries = 0; savedOnce = true;
    if (!Q[k]) mark(k, 'ok');   // 그 사이 같은 칸을 또 눌렀으면 다음 차례가 저장
    send();
  }).withFailureHandler(function (e) {
    var m = String(e && e.message || e); sending = null; tries++;
    // 잠깐 그런 실패(사람 몰림·연결·서버 바쁨)는 10번까지, 그 밖(열쇠·권한·칸 없음 등)은 2번까지 다시 — 그래도 안 되면 그 칸만 「저장 못 함」
    var passing = /사람이 몰려|network|네트워크|연결|time ?out|시간|too many|simultaneous|server error|서버|try again|다시 시도/i.test(m);
    if (tries >= (passing ? 10 : 2)) { tries = 0; if (!Q[k]) { fails[k] = m.slice(0, 120); mark(k, 'bad', fails[k]); } send(); return; }
    if (!Q[k]) { Q[k] = x; order.unshift(k); }   // 다시 보낼 줄 맨 앞에(더 새로 누른 값이 있으면 그 값)
    var wait = Math.min(15000, 2000 * tries);
    saveStatus('⚠ 점수 ' + pendingCount() + '칸 아직 저장 못 함 — ' + m.slice(0, 80) + ' · ' + Math.round(wait / 1000) + '초 뒤 다시 보내요');
    kick(wait);
  }).teacherScore(KEY, x.lesson, x.skey, x.unit, x.score, x.info);
}
/** 저장할 점수가 남았으면 다 보낸 뒤에 fn */
function afterSaved(fn) { if (idle()) { fn(); return; } waiters.push(fn); say('누른 점수를 먼저 저장하는 중…'); }
window.addEventListener('beforeunload', function (e) { if (!idle()) { e.preventDefault(); e.returnValue = ''; } });
$('autoBtn').onclick = function () {
  busy(true);
  afterSaved(function () {
    say('채점하는 중…');
    run('teacherGrade', [$('lesson').value], function (r) {
      busy(false);
      say('✔ ' + r.students + '명 채점 · 자동 점수 평균 ' + r.autoAvg + ' / ' + r.autoMax + (r.flagged ? ' · 확인 필요 ' + r.flagged + '명(시트의 노란 줄)' : ''), { text: '채점 시트 열기', url: r.url });
    });
  });
};
$('adjBtn').onclick = function () {
  busy(true);
  afterSaved(function () {
    say('보정 총점을 다시 계산하는 중…');
    run('teacherAdjust', [$('an').value, $('ax').value, $('ay').value], function (r) {
      busy(false); setAdj(r.adjust);
      say('✔ 보정 값을 적용했어요(모든 채점 탭 F열 · 결과 탭).', { text: '결과 탭 열기', url: r.url });
    });
  });
};
/** 다시 불러오기 — 언제나 누른 점수를 다 저장한 뒤에 */
function load(cls) { busy(true); afterSaved(function () { loadNow(cls); }); }
function loadNow(cls) {
  busy(true);
  run('teacherGallery', [$('lesson').value, cls], function (d) {
    busy(false); D = d; BY = {}; cells = {};
    d.students.forEach(function (s) { s.scores = s.scores || {}; s.texts = s.texts || {}; s.graphs = s.graphs || {}; BY[s.key] = s; });
    Object.keys(fails).forEach(function (k) { cells[k] = { state: 'bad', why: fails[k] }; });
    opt($('cls'), d.classes, d.cls, function (v) { return v === '?' ? '반 없음' : v + '반'; });
    if (UI >= d.manual.length) UI = 0;
    if (!d.manual.length) say(d.lesson + ' 에는 직접 채점할 칸이 없어요 — 「고르기 채점」만 하면 돼요.');
    else if (!d.students.length) say((d.cls ? d.cls + '반에 ' : '') + '제출한 학생이 없어요.');
    else say(d.lesson + ' · ' + d.cls + '반 ' + d.students.length + '명 · 점수를 누르면 바로 시트에 저장돼요(채점 탭 총점에 바로 반영, 누른 점수를 한 번 더 누르면 지워져요).');
    render();
  });
}
function render() {
  marks = {};
  renderTabs(); renderUnit(); renderStudents(); renderAuto();
}
function ready() { return D && D.manual.length && D.students.length; }
function stepOf(u) { return u.kind === 'essay' ? 0.5 : 1; }   // 논술은 0.5점 단위
function has(s, u) { return s.scores[u.unit] !== undefined && s.scores[u.unit] !== ''; }
function counts(u) { var done = 0; D.students.forEach(function (s) { if (has(s, u)) done++; }); return { done: done }; }
function renderTabs() {
  var t = $('tabs'); t.innerHTML = '';
  if (!ready()) return;
  D.manual.forEach(function (u, i) {
    var c = counts(u), b = el('button', i === UI ? 'on' : ''); b.type = 'button'; b.setAttribute('role', 'tab'); b.setAttribute('aria-selected', i === UI ? 'true' : 'false');
    var h = el('b', '', u.unit); h.appendChild(el('small', '', u.points + '점')); b.appendChild(h);
    b.appendChild(el('span', '', c.done + ' / ' + D.students.length + '명 채점'));
    b.onclick = function () { UI = i; renderTabs(); renderUnit(); };
    t.appendChild(b);
  });
}
function stEl() {
  var st = el('span', 'st');
  function show(state, why) {
    st.className = 'st' + (state === 'bad' ? ' bad' : state === 'wait' ? ' wait' : '');
    st.textContent = state === 'wait' ? '저장 중…' : state === 'ok' ? '✔ 저장됨' : state === 'bad' ? '⚠ 저장 못 함 — ' + (why || '') : '';
  }
  return { el: st, show: show };
}
/** 점수 버튼 줄 — 문항별 표와 학생별 카드가 같이 씀 */
function scoreRow(s, u, onPick) {
  var sc = el('div', 'sc'), lastBt = null, lastAt = 0, step = stepOf(u);
  sc.setAttribute('role', 'group'); sc.setAttribute('aria-label', s.no + '번 ' + s.name + ' ' + u.unit + ' 점수');
  var cur = s.scores[u.unit];
  for (var p = 0; p <= u.points + 1e-9; p = Math.round((p + step) * 10) / 10) (function (p) {
    var bt = el('button', '', String(p)); bt.type = 'button'; bt.setAttribute('aria-label', p + '점');
    if (has(s, u) && String(cur) === String(p)) bt.className = 'on';
    bt.setAttribute('aria-pressed', bt.className === 'on' ? 'true' : 'false');
    bt.onclick = function () {
      var now = Date.now();
      if (bt === lastBt && now - lastAt < 400) return;   // 두 번 눌림(더블클릭)은 한 번으로 — 두 번째가 「지우기」가 되지 않게
      lastBt = bt; lastAt = now;
      var clear = bt.className === 'on';
      Array.prototype.forEach.call(sc.children, function (x) { x.className = ''; x.setAttribute('aria-pressed', 'false'); });
      if (!clear) { bt.className = 'on'; bt.setAttribute('aria-pressed', 'true'); }
      if (clear) delete s.scores[u.unit]; else s.scores[u.unit] = p;
      queueScore(D.lesson, s, u.unit, clear ? '' : p);
      if (onPick) onPick();
    };
    sc.appendChild(bt);
  })(p);
  return sc;
}
function hookMark(s, u, st) {
  var fk = D.lesson + '#' + s.key + '#' + u.unit;
  marks[fk] = function (state, why) {
    st.show(state, why);
    var box = state === 'bad' && st.el.closest('tr,.u');
    if (box) Array.prototype.forEach.call(box.querySelectorAll('.sc button.on'), function (x) { x.className = ''; x.setAttribute('aria-pressed', 'false'); });
  };
  if (cells[fk]) st.show(cells[fk].state, cells[fk].why);
}
// 그래프 사본은 3장씩만 동시에 부르고, 한 번 받은 것은 다시 안 부름
var imgQ = [], imgN = 0, imgCache = {}, imgWait = {};
function loadImg(id, im) {
  if (imgCache[id]) { im.src = imgCache[id]; return; }
  (imgWait[id] = imgWait[id] || []).push(im);
  if (imgWait[id].length === 1) { imgQ.push(id); pumpImg(); }
}
function pumpImg() {
  while (imgN < 3 && imgQ.length) (function (id) {
    imgN++;
    var fin = function () { imgN--; delete imgWait[id]; pumpImg(); };
    google.script.run.withSuccessHandler(function (url) { imgCache[id] = url; (imgWait[id] || []).forEach(function (im) { im.src = url; }); fin(); })
      .withFailureHandler(function () { (imgWait[id] || []).forEach(function (im) { im.alt = '그래프를 불러오지 못했어요 — PDF 를 열어 확인해 주세요.'; }); fin(); }).teacherImage(KEY, id);
  })(imgQ.shift());
}
/** 학생 답 자리 — 논술은 글, 그 밖(그래프 칸)은 그래프 사본 */
function answerOf(s, u) {
  if (u.kind === 'essay') { var t = s.texts[u.unit] || ''; return el('div', 'essay' + (t ? '' : ' empty'), t || '(안 씀)'); }
  var id = s.graphs[u.unit];
  if (!id) { var n = el('div', 'none', '그래프 사본 없음'); if (s.pdf) { n.appendChild(document.createTextNode(' · ')); var a = el('a', '', 'PDF 열기'); a.href = s.pdf; a.target = '_blank'; a.rel = 'noopener'; n.appendChild(a); } return n; }
  var im = el('img', 'shot'); im.alt = s.name + ' ' + u.unit + ' 그래프'; loadImg(id, im); return im;
}
function renderUnit() {
  $('rows').innerHTML = '';
  $('rub').hidden = $('tbl').hidden = !ready();
  if (!ready()) return;
  var u = D.manual[UI];
  $('rubH').textContent = u.unit + ' 채점 기준 '; $('rubH').appendChild(el('small', '', '· ' + u.points + '점' + (u.kind === 'essay' ? ' · 0.5점 단위' : '')));
  $('rubT').textContent = u.rubric || '';
  $('rub').hidden = !u.rubric;
  $('tblH').textContent = D.lesson + ' · ' + D.cls + '반 · ' + u.unit;
  D.students.forEach(function (s) {
    var tr = el('tr'), who = el('td', 'who');
    who.appendChild(el('b', '', (s.no || '?') + '번')); who.appendChild(el('span', 'nm', s.name));
    if (s.pdf) { var ch = el('div', 'chips'), a = el('a', '', 'PDF'); a.href = s.pdf; a.target = '_blank'; a.rel = 'noopener'; a.style.fontSize = '13px'; a.style.fontWeight = '700'; ch.appendChild(a); who.appendChild(ch); }
    tr.appendChild(who);
    var ans = el('td'); ans.appendChild(answerOf(s, u)); tr.appendChild(ans);
    var sct = el('td'); sct.appendChild(scoreRow(s, u, function () { renderTabs(); foot(); })); tr.appendChild(sct);
    var stt = el('td'), st = stEl(); stt.appendChild(st.el); tr.appendChild(stt); hookMark(s, u, st);
    $('rows').appendChild(tr);
  });
  foot();
  var nx = D.manual[UI + 1];
  $('nextBtn').textContent = nx ? nx.unit + ' 채점하기 →' : '학생별로 보기 →';
  $('nextBtn').onclick = function () { if (nx) { UI++; renderTabs(); renderUnit(); window.scrollTo(0, 0); } else setView('student'); };
}
function foot() {
  var u = D.manual[UI], c = counts(u);
  $('footT').textContent = u.unit + ' — ' + D.students.length + '명 중 ' + c.done + '명 채점';
}
function renderStudents() {
  var g = $('grid'); g.innerHTML = '';
  if (!ready()) { $('stuH').textContent = '학생별 보기'; return; }
  $('stuH').textContent = '학생별 보기 · ' + D.lesson + ' ' + D.cls + '반 ' + D.students.length + '명';
  if (VIEW !== 'student') return;   // 칸이 많아 보일 때만 그림
  D.students.forEach(function (s) {
    var c = el('article', 'scard'), h = el('header');
    h.appendChild(el('h3', '', (s.no || '?') + '번 ' + s.name));
    if (s.pdf) { var a = el('a', '', 'PDF'); a.href = s.pdf; a.target = '_blank'; a.rel = 'noopener'; a.style.fontWeight = '700'; h.appendChild(a); }
    c.appendChild(h);
    D.manual.forEach(function (u) {
      var g2 = el('div', 'u'), hh = el('div', 'u-h'), st = stEl();
      hh.appendChild(el('b', '', u.unit)); hh.appendChild(el('small', '', u.points + '점')); hh.appendChild(st.el); g2.appendChild(hh);
      if (u.rubric) { var rb = el('details', 'rb'); rb.appendChild(el('summary', '', '채점 기준')); rb.appendChild(el('div', '', u.rubric)); g2.appendChild(rb); }
      g2.appendChild(answerOf(s, u));
      g2.appendChild(scoreRow(s, u, null)); hookMark(s, u, st);
      c.appendChild(g2);
    });
    g.appendChild(c);
  });
}
function renderAuto() { $('autoLesson').textContent = $('lesson').value || '-'; }
</script></body></html>`;

// ---------------------------------------------------------------- 처음 한 번 실행
function setup() {
  const root = rootFolder_();
  const sh = sheet_(root);
  Logger.log('제출 폴더: ' + root.getUrl());
  Logger.log('제출 기록 시트: ' + sh.getParent().getUrl());
  Logger.log('이제 배포 → 새 배포 → 웹 앱 으로 배포하세요.');
}

// ---------------------------------------------------------------- 도우미
function rootFolder_() {
  const id = prop_('FOLDER_ID');
  if (id) return DriveApp.getFolderById(id);
  const it = DriveApp.getRootFolder().getFoldersByName(ROOT_FOLDER_NAME);
  const f = it.hasNext() ? it.next() : DriveApp.getRootFolder().createFolder(ROOT_FOLDER_NAME);
  PropertiesService.getScriptProperties().setProperty('FOLDER_ID', f.getId());
  return f;
}

function subFolder_(parent, name) {
  const it = parent.getFoldersByName(name);
  return it.hasNext() ? it.next() : parent.createFolder(name);
}

function sheet_(root) {
  let id = prop_('SHEET_ID');
  let ss;
  if (id) {
    ss = SpreadsheetApp.openById(id);
  } else {
    ss = SpreadsheetApp.create(SHEET_NAME);
    DriveApp.getFileById(ss.getId()).moveTo(root);
    PropertiesService.getScriptProperties().setProperty('SHEET_ID', ss.getId());
  }
  const sh = ss.getSheets()[0];
  if (sh.getLastRow() === 0) { sh.appendRow(HEADER); sh.setFrozenRows(1); }
  else if (sh.getLastColumn() < HEADER.length) {   // 예전 시트: 새 머리글(저장 시각·출처·그래프)만 뒤에 덧붙임
    sh.getRange(1, sh.getLastColumn() + 1, 1, HEADER.length - sh.getLastColumn()).setValues([HEADER.slice(sh.getLastColumn())]);
  }
  return sh;
}

function prop_(k) { return PropertiesService.getScriptProperties().getProperty(k) || ''; }
function clean_(s, n) { return String(s).replace(/[\u0000-\u001f\\/:*?"<>|]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n); }
function json_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
function text_(s) { return ContentService.createTextOutput(s).setMimeType(ContentService.MimeType.JSON); }
