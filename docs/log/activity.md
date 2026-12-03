# activity.md — 학습 활동 설계 기록

> 🗂 **작업 기록(이력) 문서입니다.** 당시의 파일명·에이전트 이름(builder-agent 등)이 나오지만 지금 구조와는 다를 수 있어요. 규칙은 `docs/rules/`, 작업 방법은 `README.md`·`.claude/README.md` 를 보세요.


`docs/log/build.md` 가 "data4.html 을 어떻게 구현했는가"라면, 이 문서는
**개별 학습 활동(활동 유형 단위)을 어떻게 설계했는가**를 기록한다.
각 활동은 `activity-agent` 가 spec 을 내고(`spec/*.activity.md`),
design-agent 가 build-brief 로, builder-agent 가 조립으로 이어받는다.

- 앞으로 활동을 하나 설계할 때마다 이 문서에 절(##)을 이어 붙인다.

---

## 데이터 분석 4단계 "순서 배열 드래그" (output/data4.html · PREVIOUSLY 카드 · NOTE 박스 아래 추가) — 2026-09-03

### 목적
"데이터로 문제를 해결하는 4단계"의 **순서 자체**를 학생이 직접 복원하게 한다.
PREVIOUSLY 카드의 "지난 시간 복습 → (NOTE) 오늘 배울 것" 흐름을 이어,
NOTE 박스 바로 아래에서 오늘 수업의 4단계 골격을 미리 세우는 선행 조직자 역할.
ACTIVITY_2 의 같은 4단계 "이해 체크"와 역할을 분리(여기=순서 세우기, 거기=이해 확인).

### 활동 유형 / 정답 근거
- 유형: 순서 배열(시퀀싱) 드래그 — activity guide §3 항목, §1-4 드래그 짝짓기 컴포넌트 응용.
  채점 계약(`data-slot`/`data-check-group`/`data-answer` + 칩 `data-answer-key`)은 §1-4 와 동일,
  슬롯만 "①②③④ 순서 칸"으로 바꾼 형태.
- **엔진 신규 필요**: data4.html 에 dnd 자산(`.dnd-*` CSS/JS, `placeChipInSlot`, check/reset 핸들러,
  `updateProgress` 의 `.dnd-slot` 스캐너, `buildPrintableClone`)이 전혀 없음을 파일에서 확인.
  요구 동작(마우스 드래그 + 터치/키보드 클릭-투-플레이스 + 채점 + 무작위 다시 섞기 + `<sc-if>` 재마운트
  안전 + zoom:1.1 좌표 대응)만 명세하고 JS 구현은 builder-agent 에 위임.
- 정답 순서 근거: 각 단계가 앞 단계 산출물을 입력으로 쓰므로 순서가 인과적으로 고정(유일 해).
  문제를 정해야 필요한 데이터를 알고 → 그 데이터를 모아 특성을 보고 → 분석하고 → 결과를 해석·공유.

### 항목·정답 순서
| 순서 | key | 카드 텍스트 |
|---|---|---|
| ① | step1 | 문제 정하기 |
| ② | step2 | 데이터 수집·특성 파악 |
| ③ | step3 | 데이터 분석하기 |
| ④ | step4 | 결과 해석·공유 |

- 정답 배열: `["step1","step2","step3","step4"]`
- 초기 뒤섞인 배열: `["step3","step1","step4","step2"]` (완전 어긋남 — 어떤 칩도 정답 자리에 없음)
- "다시 섞기"는 매번 정답과 다른 무작위 순열로.
- 문구는 data4 의 ACTIVITY_2 흐름 칩 / `stepLabels`(1448행) 표기에 맞춤
  (학습 원문 "결과 해석하기" → 파일 표기 "결과 해석·공유"로 통일).

### 식별자 (aria-label / data-*)
- 트레이: `id="seqTrayPrev"`
- 칩: `data-value` = `seq-prev-step1..4`, `data-answer-key` = `step1..4`,
  `aria-label` = `순서 카드: <텍스트>`
- 슬롯: `data-slot` = `seqSlotPrev1..4`, `data-check-group="seqTrayPrev"`,
  `data-answer` = `step1..4`, `aria-label` = `순서 N번 자리` (①·④ 는 "가장 먼저/마지막" 부기)
- 버튼: `✅ 순서 확인` / `🔄 다시 섞기`, 둘 다 `data-target-tray="seqTrayPrev"` `data-result-id="seqResultPrev"`
- 결과: `id="seqResultPrev"` `role="status"` `aria-live="polite"`
- 활동 래퍼: `class="seq-activity"` (인쇄 break-inside 대상), 미니 라벨 `ORDER`
- 접두사 `seq-prev-` / `seqSlotPrev` / `seqTrayPrev` 는 기존 파일에 없음(확인).

### 통합 주의 (진행률 / 자동저장 / PDF / 인쇄 / 안티치트)
- **진행률**: data4 진행률 = `renderVals` 의 `sheetChecklist`(7항목, 위젯 `n/7`).
  기본은 **제외**(MC 카드 제외와 같은 취지). 포함하려면 엔진이 4/4 결과를 component state 에 write →
  `sheetChecklist` 에 8번째 원소 추가 → `reset` 핸들러(1509행)에 초기화 추가. DOM-only 엔진이면 제외가 기본.
- **자동저장**: data4 에 localStorage 저장 계약 없음("제출"은 `saved=true` 만, "다시 쓰기"는 state 비움).
  칩 순서·배치를 `state.seqOrder` / `state.seqPlaced` 로 보관 권장 → `<sc-if>` 재마운트에도 유지,
  기존 `reset` 에 함께 초기화.
- **PDF**: html2canvas/`buildPrintableClone` 경로 없음 — 무관. 새 클래스에 `@media print` 흑백 대비
  (채운 슬롯 흰 배경+검정 테두리+텍스트, 미배치 칩 숨김/평문, 채점색은 테두리·✓/✗ 아이콘 병행) 필요.
- **인쇄(네이티브)**: design.md §6 print 블록의 `break-inside:avoid` 셀렉터에 `.seq-activity` 추가
  (PREVIOUSLY 카드는 `.card` 클래스가 아닌 인라인 `<div>` 라 자동 적용 안 됨).
- **안티치트**: data4 에 붙여넣기·타이핑 가드 없음, 자유 입력 없어 무관.
  1071행 document 위임 `dragstart` preventDefault 는 `closest('#mangaTable')` 스코프 —
  **이 셀렉터를 넓히면 seq 칩 드래그가 막힘**. 넓히지 말 것.
  Playwright 검증은 클릭(칩→슬롯) 경로 권장(HTML5 드래그+zoom:1.1 좌표 오차 위험).

### 산출 spec 경로
`spec/data4-4steps-sequencing.activity.md`

---

## 데이터 시각화 활동지 다듬기 (output/data5.html) — 2026-09-09

data4_2 브랜치본 `data5.html`(데이터 시각화 · CODAP · 포켓몬)을 완성한 뒤,
guide 7문서 기준으로 점검·보강한 세션 기록.

### 추가/변경한 활동 요소
- **형성평가 오답 해설**: DC `Component` 4지선다. 문항마다 정답 해설 `why` + **오답 보기별 해설 맵 `w`**
  (`{'비교':…,'분포':…,'관계':…}` 등 정답 아닌 보기 전부). 피드백 조립
  `right ? '⭕ ' + q.why : '❌ ' + (q.w && q.w[pick] ? q.w[pick] + ' ' : '') + '정답은 ' + q.a + ' 분석이에요.'`.
  `pick`(고른 값, bare '구성'…)이 `w` 키와 동일 형식. → `activity guide.md §2-8` 로 규칙화.
- **`4. [데이터 해석하기]`**: 각 미션 붙여넣기 칸과 `📝 그래프 해석` 사이에 `.proc-list` 단일 `<li>`
  (`<span class="tag">` 재사용, `margin-top:8px`). "데이터 분석 과정" 1~3 항목과 같은 디자인.
- **이상치(outlier) 개념 카드**(분포 분석): `callout--tip`(정의형 = 용어 카드와 동일 변형).
- **핵심 개념 확인 표**: `key-list` → `type-scroll > table.type-table`(개념/뜻 2열, `td.k`),
  이번 수업에서 새로 배운 `이상치(outlier)` 행 포함.
- **관계 분석 재배치**: `📐 용어`(최소제곱선·r) + r값 표를 CODAP 그리기 단계에서 빼
  `4. [데이터 해석하기]` 아래 · `📝 그래프 해석 — r 값…` 앞으로 이동.
- **CODAP에 데이터 올리기 이미지**: `코답1~4` 를 앞에, 기존 `m1-drop`/`m1-resize` 를 ⑤⑥ 으로 이어 6장.
- **활동 구분선**: `.m-divider` → `::before { content: "✨ ✨ ✨" }` (색·radius·서체 미추가, `letter-spacing:10px`).

### 색 밸런스 (design.md §4.1 준수 확인)
- 미션 헤더·배지 accent = §4.1 8색 순환 그대로: aqua→blue→yellow→purple→mint,
  형성평가=lilac(#6), RECAP=salmon(#7). 카드 바탕 틴트도 §3.5 목록값(`#eef9f8`·`#f4f8fe`·`#fffaee`·`#f8f4fe`·`#f1fbf7`) 일치.
- **수정**: 이상치 카드가 유일한 난색 `callout--ask #fff6e6` 이라 냉색 파스텔 사이에서 튐 →
  `callout--tip`(#f3eefe) 으로 변경. 이후 콜아웃은 전부 냉색(`--reason` mint / `--tip` lilac / `--warn`).
- 예비 파스텔 5색(`--sage`·`--sky-2`·`--moss`·`--rose-dust`·`--peri`)을 design.md §2.1·§4.1 에 등록.

### 통합 주의
- **외부 리소스 0** 확인(코드 내 `@import`/`url(` 은 html2canvas 라이브러리 JS 내부 문자열).
- **진행률**: `sheetChecklist = [이름, fq[0], fq[1], fq[2]]` 4항목 그대로. 새 요소는 읽기 전용이라 미포함.
- **PDF(savePdf)**: hide 목록 `.pz-controls` 유지로 충분(신규 요소는 인쇄돼야 정상).
- 헤드리스 렌더는 이 환경에서 Edge 불가 → Chrome `--headless=new` `--dump-dom` 으로 하이드레이션 확인
  (`데이터 시각화`×10, `형성평가`×3, MISSION_1~5, 미치환 `{{ }}` 0).

## 디지털 데이터 — PDF 학습지에서 만든 4탭 차시 (lessons/data-analysis/01) — 2026-09-30

`input/데이터분석/데이터 1차시.pdf`(학생 작성본, 쪽마다 그림 한 장)의 **내용만** 옮겨 06 복사본 위에 조립.
다시 할 때의 절차는 `.claude/skills/lesson-new/references/from-pdf.md`.

### 새로 쓴 활동 요소 (원본 코드: `lessons/data-analysis/01/lesson.html`)
- **제미나이에게 물어보기 상자** `.callout--gemini`(#f3eefe) — 질문 예시 + "제미나이 답변 요약 ▸" + `textarea.blank rows=2`.
  안내 문구의 "보라색 상자"와 맞추려고 **연보라는 제미나이 전용**, 안내는 `.callout--info`(#f4f8fe), Tip 은 `--reason`(민트).
  안내 상자에 `a.gm-btn` "🤖 제미나이 열기"(gemini.google.com 새 탭, 인쇄 시 숨김).
- **사진 + 이름표 끌어 놓기** — 공용 `chip-slot` 재사용(이름표 2장을 4칸에 복사해 놓기). 줄 배치 `.m1-grid/.m1-row/.m1-pic/.m1-info`
  (넓으면 2×2, 700px 이하 1열). 그림은 새로 그린 SVG(`assets/m1-*.svg`, **width·height 필수** — 없으면 PDF 에서 빈 칸).
  `chip-slot.js` 채점 문구를 칸 수에 맞게 일반화(2칸이면 예전과 같은 "두 칸").
- **모두 고르기 퀴즈** `MQ`/`mqItems` — 보기 토글(`this.chip(on, '#d6c4f5')`) + "✅ 정답 확인"(`#mqCheck`)으로 채점.
  오답 피드백은 고른 오답(`no`)·빠뜨린 정답(`miss`)마다 이유 한 줄 + 정답.

### 통합 주의
- **진행률** `_progressParts()` = 빈칸 15 + `.ca-slot.is-filled` 4 + 퀴즈(정답 확인 1번 이상) 1 → 20.
- **정답지**: 서술형 정답이 없어 진행률이 25% → `npm run teacher` 가 `window.__MSI_ANSWER_SHEET` 를 붙이고, 활동지는 그때만 70% 확인을 건너뜀.
  끌어 놓기 정답은 `answers.json` click 에 `".ca-chip[data-v='…']:visible"` → `"#m1SlotN:visible"` 두 번.
- **NEIS 스냅샷**: 06 에서 복사해 온 옛 데이터(9/3 판)를 표식으로 되돌림 — 06 도 함께 고침(가져오기 때 박힌 것).

## 4탭 화면 다듬기 — 칩 탭 · 시간표 날짜 카드 · 급식 ◀ 날짜 ▶ (01·04·05·06) — 2026-09-30

04 에서 선생님과 하나씩 맞춘 뒤 `scripts/portal-upgrade.mjs`(`npm run portal-upgrade`)로 묶어 01·05·06 에 적용.
스크립트는 옛 04 에 돌린 결과가 손으로 고친 04 와 바이트 단위로 같은지 확인했고, 두 번 돌려도 바뀌지 않는다(멱등).

### 바뀐 것 (규칙: `docs/rules/portal/rule.md` §2 · `timetable.md` §4.1 · `lunch.md` §2.2·§5)
- **제목줄 탭** — 제목줄 아래에 걸린 탭(`tabStyle`) → 첫 화면과 같은 **칩 버튼**(`tabChip(active,color)`), 오른쪽 정렬.
  고른 탭 = 탭 색 + 눌린 모양, 안 고른 탭 hover = 떠오르기만(노랑으로 바꾸면 고른 "이용 규칙"과 헷갈려서). 560px 이하 2×2.
- **시간표 날짜 카드** — 제목 옆 → 제목 아래 줄.
- **급식 `◀ 날짜 ▶`** — 일간: 하루씩, 토·일 건너뜀 / 주간: `9월 28일 (월) ~ 10월 2일 (금)` 한 주씩 / 월간: `2026년 10월` 한 달씩.
  `monthGrid(fn, 연, 월)` 로 일반화(안 주면 예전 2026년 9월 — 시간표 월간은 그대로). 다른 달은 그때 받아 합침.

### 통합 주의
- 처음 열 때 이번 주가 두 달에 걸치면(9/28~10/2) 다음 달 급식도 받아야 주간 10/1·10/2 가 "급식 없음"이 안 된다.
- 두 달을 연달아 받을 때 `setState({ meal })` 로 덮어쓰면 한쪽이 사라짐 → 함수형 `setState((st) => …)` 로 합친다.
- 주간 카드 문구는 두 조각(`md-part`) — 폰에서 "~ 10 / 월 2일" 처럼 날짜 중간이 끊기지 않게.
- 인라인 스타일(dc-runtime)이라 hover·좁은 화면 조정은 CSS 에서 `!important` 로 덮는다.
- 확인: 날짜를 고정(`page.clock.install`)하고 월 ◀ → 지난주 금, 금 ▶ → 다음 주 월, 추석(9/24·25)·대체공휴일(10/5) = "이 날은 급식 정보가 없어요".

## 파일과 확장자 — PDF 학습지로 02 덮어쓰기 (lessons/data-analysis/02) — 2026-09-30

`input/데이터분석/데이터 2차시 활동지.pdf`(학생 작성본 6쪽) → 01 복사본 위에 조립(절차: `.claude/skills/lesson-new/references/from-pdf.md`).
예전 02(한 화면 "파일과 확장자", data2.html 가져온 판)는 통째로 바꿈 — git 기록에 있음.

### 새로 쓴 활동 요소 (원본 코드: `lessons/data-analysis/02/lesson.html`)
- **끌어 놓기 묶음 · 버튼 채점** — 공용 `shared/partials/chip-slot.js` 확장: `[data-ca-group]` 안의 칸끼리만 채점하고 결과는 묶음 안 `.ca-result`,
  `data-ca-check="button"` 이면 `button.ca-check`(✅ 정답 확인)로만 채점(빈 칸 있으면 알려만 줌), `button.ca-reset`(🔀 다시 섞기) = 칸 비우고 이름표 순서 섞기.
  다른 묶음 이름표는 놓이지 않음. 묶음 없는 01·04 는 예전 그대로(바로 채점, "두 칸/4칸 모두 정답") — 둘 다 눌러서 확인.
- **파일 줄**(`.fx-row`: 파일 이름 + 확장자 칸 + 데이터 종류 칸) · **정리함 칸**(`.box-grid`, 700px 이하 1열) · 채점 버튼 `.ca-btn`(PDF 저장·인쇄에선 숨김).
- **한 문항 고르기** `VQ`(긴 보기 카드, 누르면 바로 ✅/❌ + 이유) · **O/X 묶음** `OXQ`(고른 뒤 정답 확인, 틀린 문항만 "정답은 X — 이유", 다시 풀기).
  오답 이유 문구는 PDF 내용을 근거로 새로 씀(components.md §2-8).

### 통합 주의
- 진행률 `_progressParts()` = 빈칸 9 + `.ca-slot.is-filled` 20 + 미니 퀴즈 1 + O/X 고른 문항 수 7 → 37. 다시 섞기·다시 풀기 하면 줄어듦.
- 버튼 채점 묶음은 칸을 새로 놓으면 그 칸의 맞음/틀림 표시와 결과 문구를 지운다(옛 채점이 남지 않게).
- 정답지: `answers.json` click 에 묶음별 이름표 → 칸 → 정답 확인, `#vq-norun`, `#oxq-N-O/X` → `#oxqCheck`. M2 3칸만 fill.

## 데이터 과학 — PDF 학습지로 03 만들기 (lessons/data-analysis/03) — 2026-09-30

`input/데이터분석/데이터 3차시 활동지.pdf`(학생 작성본 8쪽) → 02 복사본 위에 조립(절차: `.claude/skills/lesson-new/references/from-pdf.md`).

### 새로 쓴 활동 요소 (원본 코드: `lessons/data-analysis/03/lesson.html`)
- **과정 줄** `.st-row`(단계 이름 + 문장 속 글자 칸 `textarea.blank.blank--inline`, 칸 너비는 `style="width:…px"`, 700px 이하 위아래) — 정해진 낱말 빈칸을 PDF 처럼 글자로 쓰게 할 때.
  `.st-mean` 은 콜아웃 안 문장 빈칸(정의·판단의 열쇠)에도 씀. PDF 저장에선 인라인 칸이 글자 길이만큼(최소 120px) 그려짐.
- **사례 상자** `.case-box`(`.case-lbl--no` ❌ 직관 / `.case-lbl--ok` ✅ 데이터 / `.case-ar` → 결정 줄).
- **둘 중 하나 고르기 여러 문항** `DQ` + `dqItems`(문항마다 "맞다/아니다", 누르면 바로 ✅/❌ + 이유) — 02 `VQ`(한 문항)의 여러 문항판.
- `.miniflow` 는 700px 이하에서 세로로 쌓고 화살표를 ↓ 로 돌림(03 CSS 에만).
- `<b>` 는 본문 글꼴(Maplestory)에서 굵게 안 보임 → 굵게 할 말은 `.case-lbl`(CookieRun 700) 로.

### 통합 주의
- 진행률 `_progressParts()` = 빈칸 28 + 사례 퀴즈 고른 문항 2 + O/X 고른 문항 5 → 35.
- 정답지: `answers.json` fill 15칸(낱말 11 + 사례 이름 2 + 직업 2), 생각을 쓰는 13칸은 비움. click `#dq-1-Y`·`#dq-2-N`, `#oxq-N-O/X` → `#oxqCheck`.

## 04·05·07차시 정답지 PDF 만들기 — 2026-09-30

`npm run teacher` 가 답을 채우려면 `answers.json` 이 있어야 하는데 04·07 은 `answers.md`(글), 05 는 정답 파일이 없었다.
세 차시 모두 `answers.json` 을 새로 쓰고, 이제 01~07 전부 정답지 PDF 를 뽑을 수 있다(`dist/answers/`, 깃에 올리지 않음).

### 정답을 어디서 가져왔나
- **04**: 표 문제(포켓몬·만화)는 표에서 바로 나오는 값. 개념 빈칸 6개(문제 정의·확인 항목 3·속성 정의·프로그램 이름)는
  학습지의 힌트 문장을 근거로 정하고 **선생님 확인**. 순서 배열 4단계는 `answers.md` 그대로.
- **05**: 개념 빈칸은 이 학습지 **뒷부분 "핵심 개념 확인"·형성평가 표에 이미 적힌 표현**을 그대로 옮겼다
  (숨겨진 "패턴과 추세", "무엇을 알고 싶은가에 따라", 4유형 의미 4줄). 처음엔 문맥으로 추측했다가 이 표를 보고 고침 —
  **개념 빈칸 정답은 그 학습지 안에 이미 있는지부터 찾는다.** 포켓몬 표 속성 7칸은 `materials/포켓몬.txt` 머리줄.
- **07**: CODAP 으로 학생이 직접 계산하는 차시라 정해진 숫자 답이 없다 → 정답 대신 **채점 기준**(무엇을 확인해야 맞는지)을
  각 칸에 넣어 "교사용 채점 기준" PDF 로 만든다(선생님 결정). 내용은 `answers.md` 에서 옮김.
- 학생이 스스로 정하는 칸(05 문제 정하기·그래프 해석·나의 결정, 04 그래프 붙여넣기)은 **비운다** — 01·02·03 과 같은 결정.

### 고친 것
- `scripts/teacher.mjs` 의 `{near, text}` 찾기 버그: x-dc 가 화면 밖에 남기는 **숨은 원본 복제본**의 글자에서 위로 올라가면
  곧장 `body` 라 hop 이 1 이 되고, 그게 최소 hop 으로 뽑혀 **문서 전체에서 맨 처음 나오는 버튼**을 눌렀다.
  (04 행·열·셀 3문항이 모두 1번 문항에 눌려 마지막 "셀"만 남음.)
  → 글자 자체가 안 보이면(`parentElement.getClientRects()` 없음) 건너뛰고, 올라가다 `body` 를 만나면 멈춘다. 06 도 다시 뽑아 이상 없음 확인.
- 04 의 이름표 없는 빈칸 7개에 `aria-label` 추가(프로그램 이름·셀 주소 4문항·만화 표 2문항) — 정답지가 칸을 찾으려면 필요.
  04 진행률은 `[data-act] textarea.blank` 로 세므로 숫자는 그대로.

## 수정 요청 메모 — A안(복사·붙여넣기) — 2026-10-01

선생님이 활동지 화면에서 고칠 글을 직접 가리켜 요청을 남기는 기능. html-doc(tonywjs)의 "메모"에서 아이디어만 가져와 우리 구조에 맞게 따로 만듦
(html-doc 은 화면을 그대로 저장하는 편집기라 `lesson.html` 소스·표식·정답 속성을 망가뜨릴 수 있어 쓰지 않기로 함).

- `shared/runtime/msi-memo.js` — 주소에 `?memo=1` 이 있거나 그 브라우저에 켠 기록이 있을 때만 동작(없으면 아무것도 안 함). `?memo=0` 으로 끔.
- `scripts/lib/render.mjs` — **pages 변형에만** 붙임(구글 사이트용 embed·정답지 PDF 만들기에는 안 붙음). 학생·교사용 화면 모두 같은 스크립트를 받지만 켜기 전엔 보이지 않음.
- 글을 드래그(빈칸 안 글도 됨) → 📝 메모 → 요청 적기 → 목록에 담기 → 전체 복사. 위치는 탭 › MISSION_n › 가장 가까운 소제목·상자 이름 + 칸의 `aria-label`.
  폰에서는 버튼을 눌러도 선택이 풀릴 수 있어 **마지막 선택을 기억**한다. 목록은 `localStorage`(`msi-memo-items:<차시>`), 서버로 안 감.
- 활동지 영역(`#sheetPrintArea`) 밖의 고정 위젯이라 진행률·PDF 저장에 영향 없음, 인쇄 때 숨김.
- 붙여넣은 "[수정 요청]" 글을 처리하는 순서는 `lesson-edit` 스킬에 적음.
- B안(내 PC 미리보기에서 `memos/<차시>.json` 파일로 저장)은 아직 안 만듦 — 필요해지면 `scripts/serve.mjs` 에 저장 주소를 추가하는 식으로 확장.
- 확인(Playwright): 꺼짐 0개 · 켜짐/기억 · 일반 글·빈칸 안 글·선택 없는 메모 · 복사 글 모양 · 새로고침 후 목록 유지 · 끄기 · 폰 360px 가로 스크롤 없음.

- **"메모 켜줘" 한 번에 켜기** — `scripts/memo.mjs`(`npm run memo -- <차시>`): 빌드 → 8080 서버가 꺼져 있으면 뒤에서 켜기 → `?memo=1` 주소를 브라우저로 열기. 차시를 안 주면 lesson.html 을 가장 최근에 고친 차시. 서버가 꺼진 상태에서도 되는지 확인함. 규칙은 `CLAUDE.md` "메모 켜줘" 절·메모리(feedback-memo-on-command).

## 수행평가(시험지) 화면 — 09 데이터분석 수행평가 A형 — 2026-10-02

「활동지 양식.docx」로 받은 문항을 **답이 없는 시험 화면**으로 만든 첫 사례. 저장소가 PUBLIC 이라 정답·문항 보관 방식이 핵심.
- **보관**: `answers.json` 은 `.gitignore` 로 영구 비공개, 차시 폴더는 시험 날까지 `.gitignore`(공개 순서: 그 폴더 `spec.md`). README 차시 목록 줄도 공개할 때 추가.
- **틀**: 한 화면(standalone, 07 바탕). 차분한 톤 = 같은 토큰에서 채도 낮은 예비 파스텔(--peri·--sage·--purple-mut·--sky-2), 그림자·테두리 한 단계 가볍게, 문항은 점선 구분, 고른 답은 연보라(#e6def7)+라디오·체크 표시만(맞음/틀림 색 없음).
- **입력**: 하나 고르기 `.opt[data-group]`(aria-pressed) · 여럿 `[data-multi]` · 분석 유형 칩 `.chip` · 순서 `.os`/`.oc`(누른 차례대로 앞 칸부터, 칸 누르면 빠짐) · 글자 `textarea.blank` · 그래프 `.pz`(Ctrl+V·끌어 놓기·파일로 넣기, 그림만).
- **시험 기능**: 답 글자 칸 붙여넣기·끌어 놓기 막기(paste·beforeinput·drop, 캡처 단계) · localStorage 보관(그래프는 JPEG 1600px 사본, 용량 넘으면 그래프만 빼고 안내) · 처음 열 때 "보관된 답을 불러왔어요" + **답 모두 지우기**(같은 컴퓨터 다음 학생 대비) · beforeunload 경고(답이 있고 마지막 변경 뒤 저장 안 했을 때. 크롬은 한 번도 누르지 않은 창에선 안 띄움).
- **PDF**: 포털 savePdf 와 같은 html2canvas+jsPDF, 파일 이름 `학년반번호 이름 …`. 안 푼 문항 목록을 보여 주고 확인받음. 쪽은 `.q`·`.subq`·`.card` 경계에서 나눔(쪽 높이의 35% 넘는 경계 중 가장 아래). 저장하면 보관한 답 지움.
- 답한 문항 위젯은 `.sheet-progress`(교사용 화면에서 자동 숨김), 640px 이하에선 답 칸을 가려 숨김.
- `scripts/lib/common.mjs` MIME 에 `.csv` 추가(데이터 내려받기 링크를 `msi-asset:` 으로).

## 피드백 모드 — 메모를 `.claude/feedback.md` 로 바로 보내기·요소 고르기 — 2026-10-02
- 이 PC 미리보기(127.0.0.1)에서 `?memo=1` 메모 창이 **"📤 보내기"** 로 `.claude/feedback.md` 에 쌓는다(`scripts/serve.mjs` 의 `/__feedback`). GitHub Pages 에서는 예전처럼 복사·붙여넣기. **"피드백 모드"** 라고만 해도 `npm run memo` 로 켜고, **"피드백 처리해줘"** 로 처리(`/feedback_mode` + `lesson-edit` 규칙).
- **🎯 요소 고르기**: 마우스 올린 요소에 점선 테두리, 클릭하면 요소 이름·글을 기록(그동안 활동지 버튼은 안 눌림, Esc 취소). 기록에 `요소` 줄.
- **보안**(10-03 검수): 다른 웹사이트가 이 PC 서버로 글을 끼워 넣지 못하게 주소(127.0.0.1·localhost)·Origin·JSON 만 받는다(403·415). `feedback.md` 는 `.gitignore`.
- 설명서 `docs/feedback-mode.md`.

## 수행평가 자동 제출(A) + PDF 속 숨은 답(B) + 시트 채점 — 2026-10-04
- 09 에서 만든 방식(10-02~04). 학생이 PDF 로 저장하면 **A** 답 기록·PDF·그래프 작은 사본이 Apps Script → 구글 시트로 자동 제출, **B** 같은 기록이 PDF 문서 정보에도 숨어 들어가 전송이 실패한 학생은 `npm run exam-pdf` 로 꺼내 같은 길로 보냄. 채점은 시트 한 곳(마지막 제출만·반별·문항 분석·반별 그래프 점수 도우미 페이지).
- 정답은 공개 코드에 없고 `answers.json`(이 PC) → `npm run exam-key -- <차시> --send` 로만 시트 "정답" 탭에. 선생님 열쇠는 `apps-script/teacher.local.json`(gitignore) + 스크립트 속성 `TEACHER_KEY`.
- 09 의 "답 모두 지우기" 버튼은 없앰 → **첫 입력부터 45분 지나면 열 때 지움**(공용 PC 다음 반 대비). `lesson.json` 의 `"submit": true` 로 그 차시만 제출을 켬(`render.mjs`).
- 기준 문서 `docs/rules/exam.md`, 스킬 **`lesson-exam`**. 설정·사용: `apps-script/README.md`. 실제 Apps Script 는 이 PC 에서 시험할 수 없어 **새 버전 배포 + 리허설**이 시험 전 필수.

## 다른 웹앱용 디자인 토큰 — `design/` — 2026-10-11
- 활동지 디자인(`docs/rules/design.md`)을 다른 웹앱에서 쓰도록 `tokens.json`(원본, W3C 형식) → `node design/build.mjs` → `tokens.css`(변수 `--msi-…`) · `preview.html`. 부품 `components.css`(`.msi-…`), 서체 `fonts/`. 쓰는 법 `design/README.md`.
- 작은 설명 글자는 `--msi-muted-2`(대비 5.8:1). 활동지 디자인 값을 바꾸면 `tokens.json` 도 맞춘다.

## 로블록스 데이터 분석하기 — 07 (원래 07 교체) — 2026-10-11
- 선생님이 「활동지 양식.docx」로 준 내용 + `roblox_popular_game.csv`(96개 게임)로 4탭 활동지. 06 을 바탕으로 **미션 4개**(구성·비교·분포·관계): ① 분석 유형 고르기(누르면 바로 채점 — 06 형성평가 `FQ` 재사용) ② CODAP 그래프 붙여넣기 ③ 해석 쓰기. 정답은 유형 4칸만.
- **번호**: 양식 07 → 처음 지시 08 → 최종 "07 에 만들고 원래 07(신입 유튜버 TOP 100 분석)은 삭제". 옛 07 은 git 이력에만 있다(`git show 04449a1:lessons/data-analysis/07/lesson.html`).
- 09 처럼 **왼쪽 HELP 카드**(진행률 위젯 아래): "📊 CODAP 들어가고, 데이터 올리는 법" · "📸 캡처해서 붙여넣기" → 누르면 맨 위 GUIDE 카드가 펼쳐지고 닫으면 제자리로. 820px 이하는 위젯과 함께 숨김. 데이터는 수업자료 폴더로 나눠 줌.
- 미션 질문(제목)을 **색 라벨**(미션 색 스티커)로 강조 — 4가지 시안 비교 후 선택. 설계·검산은 `lessons/data-analysis/07/spec.md`.

## 수행평가 양식 · B형(10) · 대비 요약·안내문 — 2026-10-12
- **`docs/templates/수행평가 양식.docx`**: 선생님이 문항·정답·배점·허용 답을 적어 오면 09 처럼 시험지로 만드는 양식(표기 `[하나 고르기]`·`[모두 고르기]`·`[순서 배열]`·`[칩 고르기]`·`[글자 답]`·`[그래프 칸]`…). 읽는 법·표기→칸 종류 표는 스킬 `lesson-exam` "수행평가 양식", 원본 스크립트 `.claude/skills/lesson-exam/references/exam-template-docx.mjs`.
- **10 = 데이터분석 수행평가 B형**: 09 를 복사해 문항만 교체(공용 코드로 빼지 않음). A형과 번호·유형·배점(26점) 1:1, Q1↔Q3·Q6↔Q8 자리 바꿈. 폴더·`answers.json` 은 `.gitignore`(시험 날까지 이 PC 에만). 09·10 에서 "데이터 내려받기" 버튼은 뺌(안내 글만 남김).
- 09 안에 대비 요약(A4 1쪽, PDF·docx)·수행평가 안내(docx)·07 교사용 해석 PDF 를 만들었지만 시험 자료라 모두 `.gitignore`.
- `site.config.json` 의 `apiUrl` 을 새 Apps Script 배포 주소로 바꿈.

## 활동지 양식 2판 — 도입·활동·정리 칸 — 2026-10-17
- **`docs/templates/활동지 양식.docx`** 를 새 활동지 순서(`docs/rules/order.md`)와 같은 칸으로 다시 짰다: 기본 정보(학습 주제·차시·단원·학습 목표) → 도입(동기유발·학습주제 제시) → 활동 1·2·3…(개수 자유, 덩어리 복사) → 정리(핵심 정리·형성평가) → 만들 때 부탁.
- **꼭 = 학습 주제·활동**, 나머지는 선택. 선생님 결정: 비우면 Claude 초안 → 확인, `없음` 이면 그 카드 뺌, `물어봐 줘` 면 물어봄.
- 쪽 순서도 바꿈(선생님 결정): 1쪽 사용법·한눈에 표 → 2쪽부터 ✍️ 작성 칸 → 맨 뒤 📎 참고(표기법·07 로블록스 작성 예시). Claude 는 ✍️ ~ 📎 사이만 읽는다.
- 읽는 법·칸 → 카드 표·1판 호환: `.claude/skills/lesson-new/references/from-template.md`. 원본 스크립트 `template-docx.mjs`, 쪽 그림 확인 `docx-render.ps1`(Word COM).

## 인공지능 단원 시작 — ai/01 「인공지능이란?」 — 2026-10-17
- 「활동지 양식.docx」 2판으로 받은 첫 차시. 틀 `_templates/order` 에서 출발, 새 단원 `ai`(인공지능). 그림 SVG 3장(뉴런·인공 신경망, 일반 SW vs AI SW, 학습/테스트 데이터 흐름).
- 부품: 개념 표 빈칸 · 순서 배열 · 이름표 끌어 놓기 4묶음(✅ 정답 확인) · 하나 고르기 3(누르면 채점) · O/X 6(✅ 정답 확인, 틀린 문항만 이유). 피드백 모드 40개 반영(가운데 정렬·이름표 줄 2열·개념 카드).
- **공용 `seq-order.js` 를 여러 차시용으로**: 04 고정 id·문구가 없으면 활동 안 표식(`data-answer` 차례·`data-fb-*`·`[data-seq-check]`)을 읽음.
- **자동 보관 고침(틀·07·ai/01)**: 이름표·순서·O/X 도 보관(ai/01), 탭 누를 때·pagehide 에 바로 보관, PDF 저장 뒤 미뤄 둔 보관이 지운 답을 다시 쓰던 버그(공용 PC 다음 사람에게 답이 보임) 고침.
- 이용 규칙 탭 문구를 짧게 — 모든 4탭 차시·틀(`portal-upgrade` 묶음 `rule-text`).

## 새 차시 틀 = ai/01 · 부품 모양 규칙 parts.md — 2026-10-18
- 선생님 결정: 새 차시 틀(`lessons/_templates/order`)을 07 대신 **ai/01 「인공지능이란?」**으로. `npm run new` 기본이 ai/01 구조(07식 그래프 부품은 `--from data-analysis/07`).
- ai/01 피드백(10-17~18, 60여 개)에서 정한 모양을 **`docs/rules/parts.md`** 에: 글자만 제목 · 버튼/이름표 모음 가운데 · 이름표 줄 2열 · 개념 표(1열·1행 가운데, 핵심어 빈칸) · 개념 카드 3장(그림이 위) · 하나 고르기(짧으면 나란히) · O/X 누르면 바로 채점 + 이유 · 핵심 정리 이름표 · SVG 글자 CookieRun Bold(`svg-font.mjs`) · 비교 그림 두 칸 · 화살표 이름은 옆 · 그림 누르면 영상(`.ai-vid`).
- 새 색·토큰은 만들지 않았다(모두 역할 토큰). 빌드가 mp4 를 알게 함(`scripts/lib/common.mjs`).

## 수업 PPT 템플릿 — 시안 A「카드」 · 활동지 차시로 PPT 만들기 — 2026-10-18
- 선생님 요청: 새 차시 틀의 톤으로 **지식 전달용** PPT 템플릿(난잡하지 않게), 캔바에 올리기. 같은 내용으로 시안 3개(A 카드 · B 띠 · C 여백)를 비교해 **A** 선택.
- 만드는 순서·장 모양 13가지·점검·받는 링크: **`docs/rules/ppt.md`**. 엔진 `scripts/ppt/`(pptxgenjs, 패키지는 그 폴더에만), 차시별 장 구성 `lessons/<단원>/<차시>/ppt.json` — 본보기 ai/01(16장).
- 캔바용으로: 모눈 책상·카드 틀은 배경 그림, 글·칸·표는 고칠 수 있는 요소, 흐림 0 그림자는 뒤에 깐 도형, 그라데이션 없음. 글꼴 꾸러미(5개)를 먼저 캔바 브랜드 키트에 올린다.
- 점검: `npm run ppt -- ai/01 --check` 가 PowerPoint 로 장마다 그려 넘침 0 확인. 알아낸 것 — 활동지 'GangwonEdu' 글꼴 파일은 실제로 **강원교육튼튼**(GangwonEduPower)이라 PPT 도 그 이름으로.

## 수업용 모션그래픽 — ai/01 「인공지능이란?」 — 2026-10-18
- 선생님 요청 「ai 1차시를 보고 모션그래픽으로, 수업용」. 물어서 정함: **차시 전체 한 편**(2분 48초) · **웹 애니메이션 페이지 + MP4** · **자막만(소리 없음, 선생님이 설명)** · **파일로 받기만**(활동지에는 안 넣음).
- 선생님이 직접 만든 활동 1·4 영상(10초, 크림 바탕·잉크 선·파스텔·요소가 하나씩)과 같은 톤. 장 7개: 표지 → 도입(Quick, Draw!) → ① 인공 신경망 → ② 학습·모델 → ③ AI일까 아닐까 → ④ AI의 밥, 데이터 → 정리. 자막은 활동지 문장, 그림은 활동지 그림(a1·a2·a4) 구성 그대로.
- 만드는 법: 한 파일 `lessons/ai/01/motion/index.html` — 모든 움직임을 **WAAPI 한 시계**에 걸어(`anim(el, kf, 시작초, 길이초)`) `__motion.seek(ms)` 로 아무 시각이나 그릴 수 있게 → `scripts/motion/render.mjs` 가 Chrome 으로 프레임을 캡처하고 인코더 페이지(`enc.html`, WebCodecs H.264 QP 24 + `vendor/mp4-muxer.js`)가 MP4 로 묶는다. **ffmpeg 없이** 1920×1080·30fps. `npm run motion -- ai/01 --sheet 5 | --snap … | --mp4 | --page`.
- 규칙·순서: **`docs/rules/motion.md`**. 웹 보기 조작(재생·장 고르기·전체 화면·키보드)의 버튼은 오로라 유리 알약. 페이지 바깥(책상·조작 줄)만 어두운 테마를 따르고 무대는 늘 크림.
- 받는 링크(아티팩트): https://claude.ai/artifact/T4Tecto1G4RdpNsrndaGT8 — 웹 애니메이션 페이지 + 글꼴 딸린 파일 + MP4(11.4MB) 받기 단추(`downloads` 기능). MP4 원본: `dist/motion/ai-01/정보수업_ai_01차시_모션그래픽.mp4`(1920×1080·30fps·2분 48초).

## 수업용 화면(정답 공개 슬라이드) — ai/01 「인공지능이란?」 — 2026-10-19
- 선생님 요청: 활동지를 바탕으로 교사가 띄워 개념을 설명하고 **빈칸 정답을 하나씩 공개**하는 한 장짜리 HTML. 차시 폴더의 **`present.html`** → 사이트 `…/<단원>/<차시>/present.html`(첫 화면 목록엔 안 나옴, noindex). 빌드가 `present.html` 이 있으면 같이 올리고(`scripts/build.mjs` · `renderPage`), 메모(?memo=1)도 붙는다.
- 1600×900 무대를 창 크기에 맞춰 scale(스크롤 없음). 위 제목줄(단계·카드 이름·제목·진행 점·n/전체), 아래 버튼(◀ · 👀 모두 보기 · 🙈 가리기 · ⛶ · ▶). 단축키는 2쪽 「사용 안내」 장. **Space = 가린 정답 하나씩(위→아래·왼→오른), 다 열리면 다음 장** · ←→ 장만 · A/R/F(한글 입력 상태도 되게 `e.code`).
- 공개 부품: 글자 빈칸(보라 점선 「?」, 너비 = 정답 길이, 열린 칸은 칸마다 다른 파스텔) · 순서 칸(같은 카드가 흐려짐) · 이름표(분류 색 — 인공지능 SW #eec6ea, 일반 SW #ffd685 = 새 역할 토큰 `ui-label-general`) · 하나 고르기·O/X(정답 초록·고른 오답 빨강 + 이유) · 그림 자리 영상 · 열 하나씩(`.colrv`, 아기 비유 장).
- 색은 역할 토큰만(`<style id="msi-role-tokens">` 블록을 `node design/build.mjs` 가 `present.html` 에도 채움). 피드백 모드로 50여 개 반영(24장).
- 점검(Playwright): 1536×864 · 1920×1080 두 크기에서 모든 장을 「정답 모두 보기」로 캡처 + 넘침 측정, 장마다 Space 차례, 누르기·단축키·영상 — 스크립트는 그때그때 scratchpad(넘침 0 확인).

## 차시 테마 sticker(스케치북 스티커) — Claude Design 견본 → 틀 · ai/01 — 2026-10-21~22
- 선생님이 Claude Design 으로 만든 테마(handoff zip)를 받아 `design/themes/sticker/theme.css` 로 옮김 — 크림 종이 점무늬 · 갈색 잉크 · 카드 12벌 파스텔 · 폭신한 그림자 · 말풍선 번호 동전 · 박음질 PDF 버튼. 원본은 `input/claude-design/sticker/`.
- 물어서 정함: 단계 번호 「1.」 은 글자 그대로(별 X) · 메뉴 탭은 분홍 트랙 안 알약(시안 A, 네모 칩 B 와 비교) — 테마는 메뉴 탭 모양을 바꿀 수 있다(CLAUDE.md 등 예외 규칙에 한 줄).
- 피드백 모드로 아이콘 14개를 선생님 그림(치이카와 캐릭터, 공개 사용은 선생님 결정)으로: 틀의 이모지 자리에 `data-ic` · 제목줄 🏫 는 `span.app-ic` 이름표만 붙이고 테마가 그림을 씌움(테마 없으면 픽셀 같음). 그림은 분홍 바탕 지우기 · 자르기 · 128px.
- 빌드: 테마 CSS 의 `msi-asset:` 도 바꿈(`render.mjs` — 사이트는 파일, embed 는 data URI). PDF 는 id 를 지운 복제본(`.msi-pdf-clone`)을 찍으므로 카드 쪽 테마 규칙은 `:is(#sheetPrintArea, .msi-pdf-clone)`.
- ai/01 에 입힘(내용은 그대로): 틀 줄을 숫자로 되돌려 같으면 틀 줄로 바꾸는 방식으로 234줄 → 테마 없이 4탭 × 1280/390 계산 스타일 전후 같음 → `"theme": "sticker"`. 규칙 `docs/rules/theme.md`.
- 이 과정을 스킬 **`lesson-theme`** 으로 묶음(2026-10-22) — 도구 `references/`: 견본 캡처 · 아이콘 만들기 · PDF 리허설 · 숫자→변수(`to-vars`) · 전후 계산 스타일 비교(`style-compare`).
- ai/01 수업용 화면도 스티커 모양으로(2026-10-22): `to-vars --file present.html` 65줄 → 테마 없이 25장 × 가림/열림 계산 스타일 전후 같음 → theme.css 「수업용 화면」 묶음 + 장 머리 아이콘 `data-ic`(스크립트). 비교 도구에 `--present` 를 더함.
- 스티커 테마 디자인 토큰 한 벌 **`design-sticker/`**(2026-10-22, 선생님 결정: 별도 폴더 통째로 · 1차시 전용 장식은 기록만): 기본 `design/` 을 본떠 `tokens.json`(theme.css 값 218개 옮김 + 기본 색을 스티커로) → `build.mjs`(tokens.css 355변수 · preview.html · color-map.md + theme.css 값 비교) · `components.css`(스티커 장식 더함) · `fonts/` · `assets/`. 쓰는 법·골라 쓰는 장식은 그 폴더 `README.md`.
- 스티커 값을 한 곳으로(2026-10-23, 선생님 결정): `design-sticker/tokens.json` 이 원본 → `node design-sticker/build.mjs` 가 `design/themes/sticker/theme.css` 의 `:root{}` 를 기본 토큰과 다른 값 218개로 다시 씀(설명은 `$note`). 바꾸기 전후 변수 값 모두 같음.

## 수업용 화면 피드백 — ai/01 — 2026-10-23
- 동기유발 장의 「1. … 적어요 / 2. … 적어 봐요」 목록을 지우고, 다음 장 **「✏️ 활동지에 적어요」** 를 새로: 활동지 WARM_UP 카드를 그대로 본뜬 `.ws-mock`(빈칸 `.ws-blank` 분홍 점선 + ①②). 카드 색은 장 역할을 따르게 해서 다른 활동에도 그대로 씀.
- 순서 카드 2·4번이 장 머리와 같은 라벤더 · 3번과 같은 버터였음(sticker 에서 두 역할이 같은 색) → 시안 3개 중 C(베이비블루 · 분홍). 그리고 **스크립트가 장 머리색 · 같은 색을 자동으로 건너뛰게**(「1. 인공지능이란?」 · 「데이터 낱말 세 가지」 장도 겹침이 풀림).
- 정리: 「오늘 배운 것」 이름표 모음 삭제, 「인공지능은 데이터로 배워요」 장을 표 아래 핵심 문장으로 합침(`.callout--sum`, 한 화면에 들어가게 표 줄 촘촘히) — 25장 그대로(1장 추가 · 1장 삭제).
- 규칙: `docs/rules/present.md` §2 · §4 · §6(글자·안내 · 표·문제 · 정답 공개 색 · 설명을 돕는 장)에 기본으로 적용되도록 적음. 새 수업용 화면은 ai/01 을 복사하므로 CSS·스크립트도 따라감.

## 수업용 화면 — ai/02 「이미지 분류 인공지능 모델 만들기」 — 2026-10-25
- ai/01 수업용 화면을 바탕(머리 CSS · 토큰 · 스크립트 그대로)으로 45장: 표지 → 내 정보 → 사용 안내 → WARM_UP(완성 예시 그림) → TODAY_TOPIC → 활동 1 엔트리 따라 하기 35장 → 활동 2 「✏️ 활동지에 적어요」 2장(칸이 많아 1번 · 2번) · 더 잘 맞히려면?(고르기) → 정리 표 → O/X 3.
- 활동 1: 처음엔 「구간마다 한 장 + Space 로 단계 넘기기」(7장)로 만들었다가 선생님 피드백 「각 이미지마다 슬라이드」로 **단계(캡처)마다 한 장** — 구간 이름표 · 단계 번호 + 글 · 큰 캡처. 장이 많아 진행 점을 작게. 규칙 `docs/rules/present.md` §6.
- 점검: 45장 넘침 · 오류 0, 바 제목 잘림 없음.

## ai/03 「글자를 읽는 인공지능 모델 만들기」 · 양식 docx 로 주고받기 — 2026-11-02
- ai/03: 선생님 양식 docx(`docs/templates/인공지능 3차시 활동지.docx`)로 만듦 — ai/02 를 복사(`--from ai/02`, 단계 따라 하기 · 붙여넣기 칸이 이미 있음). 정리 카드는 양식에서 지워져 있어 뺌(선생님 결정).
  한 단계에 그림이 여러 장이면 그림마다 짧은 설명 줄 `.ai-step__sub`(PDF 엔 글만), 활동 2 「질문 | 나의 대답」 표 `.ai-qa`(폰에선 위아래로 쌓음).
- ai/03 수업용 화면 35장: ai/02 본보기. 세로로 아주 긴 블록 그림(s26)은 `.crop` 으로 같은 그림을 세 조각으로 잘라 세 장에, 캡처 두 장 나란히 `.shot-row`, 본뜬 카드 안 Tip `.ws-tip`.
- `npm run new` 는 복사해 온 차시의 assets 로 새 차시 `assets/` 를 덮어씀 → 선생님이 그림을 먼저 넣어 뒀으면 백업 후 되돌린다(napkin).
- 지금 활동지 → 양식 docx(`docs/templates/인공지능 1·2·4차시 활동지.docx`, 2026-12-03 부터 `docs/templates/활동지/`): 양식 칸·표기([[정답]] · [O/X] · [메모] …)로 거꾸로 옮겨 적음 → 선생님이 Word 로 고쳐 주면 `docx-read` 글을 만든 판과 비교(diff)해 바뀐 곳만 활동지 · 수업용 화면 · spec · 정답에 반영(ai/02 3곳 · ai/04 2곳, 같은 날).
- 수업 자료 카드 하나에 내려받기 버튼 여러 개: `materials.json` 의 `"files"` 묶음(ai/03 T·F 데이터).

## 논술형 수행평가 — ai/exam 「인공지능 수행평가」 · 공용 시험지 코드 · 원고지 칸 — 2026-11-04
- 문항: 구글 드라이브 `00.Inbox/[인공지능] 수행평가.docx`(3문항 · 질문 7개, 13점). 시험 날까지 차시 폴더는 이 PC 에만(`.gitignore`), 정답·채점 기준(`answers.json`·`rubric.md`)은 계속 안 올림.
- 09 안에 있던 시험지 동작을 **`shared/partials/exam.js`** 로 옮김 — 시험지는 `window.MSI_EXAM = { lesson, key, fileTitle }` 만 둔다. 옮기기 전후 09 의 칸·기록·PDF 쪽 수·저장 안내·보관 열쇠가 같음.
- 새 칸 종류 **`essay`(논술)**: `[data-essay][data-unit]` 안 textarea 하나 이상, 선생님이 직접 채점. `Code.gs` — 그래프·논술을 「직접 점수 <차시>」 탭에서(옛 「그래프 점수」 탭이 있으면 그대로), 채점 도우미에 학생 글 + 채점 기준(접기) + 0.5점 단위 단추. `exam-key` 는 논술 칸에 `answers.json` 의 `_채점_기준` 을 보냄.
- PDF: 한 쪽보다 긴 글은 줄 사이에서 쪽을 나눔. 화면은 design-sticker 값을 바탕으로 차분하게(카드 머리만 옅은 파스텔, 캐릭터·움직임 없음), 글자 16px 이상.
- 선생님 피드백(같은 날): 고르기 버튼·나눈 칸 → 빈칸 하나(모두 직접 채점) · 「[질문 N]」 표시 지움 · 체크리스트는 체크된 상자 → 답 칸을 모두 **원고지**로(`shared/partials/wongoji.js` — 투명 textarea 위에 칸을 그려 한 칸에 한 글자, 커서·클릭·↑↓ 는 원고지 기준, PDF 에도 원고지).
- 반복될 방식은 스킬 `lesson-exam` 과 `docs/rules/exam.md` §3 에 적음(논술형은 ai/exam 을 본보기로 복사).
- 같은 날 이어서: A형·B형 두 폴더(`ai/exam-a`·`exam-b`) · **인공지능 수행평가 전용 Apps Script `apps-script-ai-exam/`**(새 프로젝트·새 시트 「인공지능 수행평가 채점」 — 탭 5개 제출·채점 A형·채점 B형·결과·설정, 수식 없음, 1점 단위, 보정 총점 n·x·y 는 채점 도우미에서). 차시 `lesson.json` 의 `"apiUrl"`·`"teacherKeyFile"` 로 그 차시만 다른 Apps Script 로 보낸다(render·exam-key·exam-pdf).
- 리허설에서 발견: 구글 시트가 칸 이름 「1-1」「3-1」을 날짜로 바꿈 → 머리글은 글자 서식(`@`)으로 씀(napkin).
- 예전 Apps Script(09·10 데이터분석 수행평가): 채점 탭 F열 「보정 총점」(숫자) · 「결과」 탭(09·10 을 학년→반→번호 순) · 도우미에 보정 칸.

## 활동 그대로 + 확인 문항 수행평가 — ai/exam-entry · 전용 Apps Script — 2026-11-07
- 수업 활동(ai 2차시 엔트리 모델 만들기 35단계)을 시험지에 그대로 싣고 PDF 에서는 빼며, 결과 화면 캡처와 확인 문항으로 평가하는 유형. 시험 날까지 차시 폴더는 이 PC 에만(`.gitignore`).
- 새 Apps Script `apps-script-ai-entry/`·새 시트(제출·채점·결과·설정, 수식 없음) — 고르기 칸은 제출할 때 자동, 글자 칸·결과 화면은 도우미에서 직접 0·1·2점. 도우미 카드에 학생 캡처를 함께 보여 준다.
- 공용 `shared/partials/exam.js`: 붙여넣기 칸 이름 `MSI_EXAM.pzWord`(받침에 맞춰 을/를) · `.q.no-cut`(PDF 쪽 나눔에서 제외). `exam-key` 는 그래프 칸의 `_채점_기준` 도 시트로 보낸다.
- 시험지가 알 수 없는 점수(엔트리 과제 제출)는 화면에만 문항 머리 모양으로 적고(`.q.no-pdf`, 답 칸 없음), `_채점_추가칸`(kind `check`)으로 채점 열을 만들어 선생님이 확인하고 도우미에서 누른다. 카드 머리 개수도 화면·PDF 를 나눈다(`.pdf-only`).
- 피드백에서 확인: 「보기가 처음부터 눌려 있다」는 대개 그 브라우저에 보관된 답(45분)이 복원된 것 — 시크릿 창으로 먼저 확인한다. 원격 미리보기 주소는 127.0.0.1 대신 Tailscale 주소로 알린다.
- 반복될 방식은 스킬 `lesson-exam` 과 `docs/rules/exam.md` 에 이미 있어 새 스킬은 필요 없다.

## 읽기만 하는 수행평가 안내 화면 — digital-culture/01 「디지털 문화 수행평가 — 슬라이드 제작」 — 2026-11-11~12
- 새 단원 「디지털 문화」(`digital-culture`). 선생님 양식 docx(구글 드라이브 `00.Inbox/활동지 양식 -디지털문화.docx`)로 만듦 — 틀 `_templates/order` + sticker. 학습 목표·도입·정리는 빼고(선생님 결정) 학습 주제 → 활동 1 뿐.
- 학생이 적는 칸이 없는 **읽기만 하는 안내 화면**: 순서·주제·꼭 들어갈 내용(배점)을 각각 한 카드 안 줄로(`.dc-box`·`.dc-line`). 진행률 위젯·PDF 저장 버튼·이름 칸(MY_INFO)도 지움. 슬라이드는 학교 밖 도구(QR 로 받은 슬라이드)에서 만든다.
- 주제·꼭 들어갈 내용 줄 왼쪽 체크박스는 눌러 볼 수만 있음(화면에만, 채점·진행률·자동 보관 없음).
- 같은 내용을 종이로 나눠 줄 A4 PDF(`input/digital-culture/01/`)는 Playwright `page.pdf` + 인쇄 CSS 로 뽑음(napkin).
- 정답 있는 칸이 없어 `answers.json`·정답지는 없다. 2026-11-12 공개(`live`).

## 가림 없는 본보기 수업용 슬라이드 — digital-culture/01 `present.html` 「AI 얼굴 인식」 — 2026-11-12
- 학생에게 「슬라이드를 이렇게 만들면 된다」를 보여 주는 **학생 작품 본보기** 7장(표지·실제 예시·좋은 점·나쁜 점·해결 방안·내 생각·캠페인 문구 — 활동지 「꼭 들어갈 내용」 순서·배점 그대로). 실제 예시는 미국 디트로이트 오인 체포(로버트 윌리엄스) 사건 + 기사 링크.
- ai/01 `present.html` 틀(1600×900 창·위 막대·아래 버튼·타이머·sticker)을 그대로 쓰고, 가림 부품(.qb·.pick·.oxq…)·「정답 모두 보기·가리기」·A/R 키·사용 안내 장을 뺐다. 장마다 역할 색, 이름표 + 문장 짜임, 핵심어만 형광펜, 사진 좌우 번갈아.
- 사진은 위키미디어 공용 자유 이용(CC0·CC BY·CC BY-SA)만 `assets/fr-*` 로, 사진마다 「사진: 작성자 · 위키미디어 공용 · 라이선스」 한 줄(학생 출처 표기 본보기).
- 내용·디자인 설명은 차시 폴더 `present-guide.md`(선생님용), 기획은 `spec.md` 「수업용 슬라이드 — 본보기」 절.
- 반복되면 「본보기 슬라이드」 방식을 `docs/rules/present.md` 에 한 절로 더할 수 있다(새 스킬은 아직 필요 없음).

## 활동지 안 예시 슬라이드 넘겨 보기 — digital-culture/01 「4. 예시」 — 2026-11-13
- 선생님이 만든 본보기 발표(구글 드라이브 00.Inbox 「AI 얼굴 인식 발표 (clean 템플릿).pptx」) 8장을 **PPT 그대로 그림으로** 활동지 ACTIVITY_1 맨 아래에 넣었다(선생님 결정: 번호 「4. 예시」 · 그림 · 기사 링크는 그림 속 글자 그대로).
- 넘기기: ◀ 이전 · 다음 ▶(`glass-pill`, 끝 장 aria-disabled) + 「n / 8」 + 장 번호 점 + ← → 키 + 손가락·마우스로 밀기. 지금 장은 x-dc 상태 `exIdx`(화면에만), 가로 띠 `translateX`. 키·밀기는 맨 아래 document 위임 스크립트가 ◀ ▶ 버튼을 누르는 방식(다시 그려도 동작).
- 그림 만들기: PowerPoint COM 으로 장마다 PNG → 1600×900(JPG/PNG 중 작은 것) → `assets/ex-01…08`. 원본 글꼴에 한글이 없어 복사본에서 한글만 Pretendard 로 지정(napkin).
- 반복되면 이 부품(`.dc-ex`)을 틀(`lessons/_templates/order`)의 「그림 슬라이드」 부품으로 옮길 수 있다.

## 첫 화면 단원 바꾸기 · 활동지 바깥 링크 버튼 — digital-culture/01 · 첫 화면 — 2026-11-14
- 첫 화면 세 번째 단원 카드를 정보 윤리 → 디지털 문화로(`lessons/units.json` 의 줄만 바꿈, 예정 차시 수 없음 = 만든 차시만). 단원 카드 순서·이름은 늘 이 파일 한 곳.
- 첫 화면 번호 칸: 수행평가 폴더(`exam-a`·`exam-b`·`exam-entry` …)는 「평가」로(`scripts/lib/index-page.mjs` 의 `numLabel`), 제목은 낱말 사이에서만 줄바꿈.
- 활동지 「1. 순서」 줄에 바깥 사이트 버튼: `<a class="glass-pill" href=… target="_blank" rel="noopener">↗ …</a>`(sticker 는 하늘색 알약). 클래스룸은 `https://classroom.google.com/` 하나로 — 로그인 안 됐으면 구글 로그인 창이 먼저 뜨고 끝나면 클래스룸. 폰에서는 글 아래 줄로(`flex-wrap`).

## 첫 화면 차시 줄 버튼 고르기 — `lesson.json` `teacherLink`·`links` — digital-culture/01 — 2026-11-15
- 정답 칸 없는 차시는 교사용 버튼을 숨길 수 있다: `"teacherLink": false`(teacher.html 은 그대로 빌드 — 검사가 씀).
- 차시 폴더 파일(영상·PDF 등)을 첫 화면 버튼으로: `"links": [{ "label": "모션 그래픽 예시", "file": "assets/ai-face-shorts.mp4" }]` → 빌드가 `dist/pages/<단원>/<차시>/<file>` 로 복사, 버튼은 새 탭. 파일이 없으면 빌드가 멈춘다.
- 첫 사례: 디지털 문화 1차시 — 선생님이 만든 본보기 쇼츠(59.8초 MP4)를 교사용 자리에.

## 채점 시트 자동 채점(Claude) · 평균 탭 — 디지털 문화·인공지능 A·B형·엔트리 수행평가 — 2026-11-17
- 학생이 PDF 로 내면 1분마다 도는 트리거 「자동채점」이 서술형·그래프 칸을 Claude API(기본 `claude-opus-5-5`, effort low, JSON 스키마 답)로 채점해 **흐린 점수**(시트 회색 글자 · 도우미 흐린 버튼 + 「🤖 자동 채점 n점 — 이유」)로 넣는다. 선생님이 눌러야 진한 점수로 확정. 흐린 점수도 총점·결과·평균에 더해지고, 「확인」 칸에 「자동 n칸 미확인」.
- 보내는 것: 문제 글·채점 기준·예시 답·학생 답(이름·학번 없음). 문제 글·예시 답은 `npm run exam-key -- <차시> --send` 가 설정 탭에 함께 쓴다(`--show-ai` 로 미리 보기). 키는 스크립트 속성 `CLAUDE_API_KEY` 에만.
- 채점 시트마다 「평균」 탭(반별 응시 인원·평균 총점·평균 보정 총점 + 전체) — 디지털 문화 시트에서 만들어 인공지능 두 시트에도 옮김.
- 새 디지털 문화 시트는 `apps-script-digital-exam/`(인공지능 A·B형 구조 그대로). 배포: clasp push → 선생님이 편집기에서 속성 넣고 `setup` ▶ 권한 허용 → `create-version` + 같은 배포 ID 로 `update-deployment`(주소 유지).
- 앞으로 채점 시트는 꼭 자동 채점 + 평균 탭(`docs/rules/exam.md` §7, 스킬 `lesson-exam`). Apps Script 는 전역 이름을 한 곳에서 쓰므로 함수 이름 겹침을 확인할 것(`writeAuto_` → `writeClaude_`).

## 채점 도우미 화면 「문항별 채점」 — 디지털 문화·인공지능 A·B형·엔트리·데이터 분석 — 2026-11-27
- 선생님이 시안 A(참고 앱 그대로)·B(학생 목록+채점 창)·C(문항별 채점) 중 **C** 를 골라 네 채점 도우미 모두 바꿈: 위 떠 있는 알약 막대(저장 상태·시트 열기) + 왼쪽 메뉴(문항별 채점·학생별 보기·자동/고르기 채점·점수 보정) + 문항 탭 → 채점 기준 상자 → 학생 줄 표. 자동 점수는 점선 분홍 버튼.
- 색은 시험마다 그대로(크림·갈색·장미 / 데이터 분석은 보라). 점수 저장 줄은 그대로 옮김, 예전 시트(apps-script)는 한 칸씩 보내는 저장 줄을 새로 더함.
- 앞으로 채점 도우미는 이 틀로 — 규칙 `docs/rules/grading-helper.md`, 본보기 `apps-script-digital-exam/Code.gs`, 확인 `npm run helper-preview -- <폴더>`(가짜 서버).

## 지금 활동지 → 양식 docx, 전 단원 — 2026-12-03
- 수행평가를 뺀 12개 차시(인공지능 1~4 · 데이터 분석 1~7 · 디지털 문화 2)를 「활동지 양식.docx」 칸·표기로 거꾸로 옮김 → **`docs/templates/활동지/<단원> <N>차시 활동지.docx`**. 인공지능 1~4 는 예전 파일(11-02)을 이 폴더로 옮겨 지금 활동지 기준으로 덮어씀(2·3·4차시는 그 뒤 활동지가 바뀐 곳 반영). 디지털 문화 1차시(수행평가 안내)는 선생님 결정으로 뺌.
- 만드는 법: 차시마다 글(docx-read 모양)을 쓰고 `.claude/skills/lesson-new/references/fill-docx.mjs` 가 선생님 양식의 ✍️ ~ 📎 사이만 바꿔 끼움 → 다시 읽어 글이 같은지 확인. 순서는 `from-template.md` 「거꾸로」.
