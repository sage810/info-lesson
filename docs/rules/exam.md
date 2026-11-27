# 수행평가(시험지) — 규칙과 자동 제출·채점(A+B)

수행평가 시험지를 만들고, 학생 답을 **자동으로 모아(A) · PDF 로도 꺼내(B) · 시트 한 곳에서 채점**하는 방법.
본보기는 `lessons/data-analysis/09`(데이터분석 수행평가 A형, 2026-10-02~04) · 논술형은 `lessons/ai/exam-a`·`exam-b`(인공지능 수행평가 A형·B형, 2026-11-04 — 형마다 차시 폴더·시트 탭이 따로) · 실습 + 문항은 `lessons/ai/exam-entry`(엔트리 모델을 만들고 문항 4개, 2026-11-07). 순서대로 만들 때는 스킬 **`lesson-exam`** 을 쓴다.

```
학생 "PDF로 저장하기"
 ├─ PDF 내려받기 ── 문서 정보(Keywords)에 답 기록을 숨겨 넣음 ─────────────── B
 └─ Apps Script 로 자동 전송(답 기록 + PDF + 그래프 작은 사본) ─────────────── A
        성공 → 시트 "제출 기록" 첫 탭에 한 줄          실패 → "다시 보내기" → 그래도 안 되면 USB 로 PDF
                                                         → npm run exam-pdf -- <폴더> --send (같은 길로 들어감)
선생님: npm run exam-key 로 정답 → 시트 "정답 <차시>" 탭 / 채점 도우미 페이지에서 채점하기 · 반별 그래프 점수
```

## 1. 꼭 지킬 것 — 저장소가 공개

- **정답은 `answers.json` 에만.** `lesson.html` 에 정답·채점·맞음/틀림 표시·`data-answer` 를 넣지 않는다(주석에도).
  `spec.md` 에도 정답을 적지 않는다(“정답은 answers.json 에만”이라고만 적는다). `apps-script/Code.gs` 에도 넣지 않는다.
- **`.gitignore`**: `answers.json` 은 영구히, 차시 폴더 전체는 시험 날까지. **정답을 쓰기 전에** 두 줄부터 넣는다.
  ```
  lessons/<단원>/<차시>/
  lessons/<단원>/<차시>/answers.json
  ```
- **정답 노출 검사**(고칠 때마다): 빌드 뒤 `answers.json` 의 정답·허용 답 문자열(3글자 이상, `#q2-1` 같은 선택자 제외)을
  `dist/pages/<단원>/<차시>/` 의 html·js 와 `apps-script/Code.gs` 에서 찾아 **0개**인지 본다. 보기 id 가 마크업에 있는 것은 정상.
- **시험 자료를 실제 Apps Script 로 보내며 시험하지 않는다.** 선생님 드라이브에 쌓인다. 화면 시험은 Playwright `page.route` 로,
  명령 시험은 `fetch` 를 가짜로 바꿔(`node --import <가짜 fetch>`) 가로챈다.

## 2. 시험지 화면 (09 틀)

`shell: standalone` 한 화면. 09 `spec.md` "선생님 결정" 표가 기준이고, 화면 결정은 이렇다.

- **차분한 톤**: design.md 토큰 그대로 + 채도 낮은 예비 파스텔. 09 만 쓰는 옅은 색은 `:root` 한 곳에 이름 붙여 둔다.
- **문항**: 번호는 Q 태그(Q1…), 보기는 둥근 네모 번호 배지(고르면 반전), 분석 유형은 칩(고르면 반전), 순서는 빈 점선 칸 + 버튼.
  맞음·틀림은 절대 보여 주지 않는다.
- **학생 정보**: 학년·반·번호·이름 칸. 필수는 **이름만**(09 결정).
- **답 보관**: localStorage, **첫 입력부터 45분** 지나면 열 때 지움(공용 PC 다음 반 대비). PDF 저장하면 지움. "답 모두 지우기" 버튼은 없음.
- **시험 기능**: 답 글자 칸 붙여넣기·끌어 놓기 막기, 그래프 칸은 그림만(포커스 때 깜박이는 커서), 나가기 경고(저장 안 했거나 보내는 중).
- **도움말**: 왼쪽 안내 카드 버튼(CODAP·캡처) → 평소 숨긴 NOTICE 가 나타나 펼침 → 닫으면 원래 스크롤·버튼으로.
- **PDF**: html2canvas + jsPDF, 문항·소문항·카드 경계에서 쪽 나눔, 안 푼 문항 목록 확인, 파일 이름 `학년반번호 이름 …`.
- **저장 버튼 위 안내 한 줄**, 아래에 저장 결과 줄(`#saveStatus`)과 제출 상태 줄(`#submitStatus`).

## 3. 시험지 구조 약속 — 코드(기록·채점·정답 표)가 기대는 것

채점하는 칸마다 `data-unit="<칸 이름>"` 을 **하나** 둔다. 칸 이름이 곧 시트·정답 표·배점의 열쇠다(소문항은 `4-(1)` 처럼).

| 종류(kind) | 마크업 | 기록 값 | 채점 |
|---|---|---|---|
| `one` 하나 고르기 | `[data-unit]` 안 `button[data-group][data-v]` (aria-pressed) | 고른 `data-v` | 정답과 같으면 ○ |
| `set` 여러 개 | 위 + 버튼에 `data-multi` | `1,3,5` (화면 순서) | 순서 무관, **전부 같아야** ○(부분 점수 없음) |
| `order` 순서 | `.order[data-unit]` 안 `.os` 칸, 고르는 `.oc[data-v]` | `c,d,a,b` | 순서까지 같아야 ○ |
| `text` 글자 | `textarea.blank[data-unit][aria-label]` | 적은 글 | 앞뒤 공백·대소문자 무시, 정답 또는 허용 답 중 하나 |
| `graph` 그래프 | `.pz[data-unit]` (role=button) | 넣었으면 `그래프` | 선생님이 직접 |
| `essay` 논술 | `[data-essay][data-unit][aria-label]` 안 `textarea.blank` 하나 이상(칸마다 고유 `aria-label`, 여럿이면 `data-part`) | 글 그대로 · 칸이 여럿이면 `[part] 글` 줄 | 선생님이 직접(채점 도우미 점수 단추 — 예전 시트 0.5점, 인공지능 전용 시트 1점 단위 · 기준은 answers.json `_채점_기준`) |

- 학생 정보 칸: `textarea[aria-label="학년|반|번호|이름"]` (data-unit 없음).
- 버튼·줄: `#pdfBtn` · `#saveStatus` · `#submitStatus`.
- **`window.MSI_SUBMIT`** (시험지 스크립트가 만든다)
  - `collect()` → `Promise<{ record, graphs }>` — 보낼 기록과 그래프 작은 사본(가로 900px JPEG, `{ "9-(2)": "data:image/jpeg;base64,…" }`)
  - `onResult(state, retry)` — `'sending' | 'ok' | 'fail'`, 실패 때 `retry()` 로 다시 보내기
  - `describe()` → `[{ unit, kind, label }]` — 정답 표 만들 때(exam-key)만
  - `lastRecord` — PDF 에 넣은 기록(보내는 기록과 저장 시각까지 같게)
- **이 코드는 `shared/partials/exam.js`**(2026-11-04 09 에서 옮김 — 09 기록·PDF 전후 같음 확인). 시험지는 그 앞 작은 script 에
  `window.MSI_EXAM = { lesson, key, fileTitle }`(차시 이름 · 보관 열쇠 · PDF 파일 이름 끝)만 둔다. 논술 칸 아래 글자 수(「N자」)는 저절로 붙는다.
  PDF 쪽 나눔은 두 단계(2026-11-10): ① 문항·카드·소문항 칸(`.q`·`.subq`·`.card`·`.row-cut`·`.part-field`) 경계 중 가장 늦은 곳 →
  ② 그 쪽 범위에 ①이 하나도 없을 때만(한 쪽보다 긴 답) 글 줄·원고지 줄 사이. 원고지 첫 줄 위와 `.part-head`(카드 머리띠 바로 아래) 위는 나누지 않는다(머리띠·이름표만 남음).
  여러 줄 묶음은 `.row-cut` 경계에서도 나눈다.
  **원고지 칸**: `textarea.blank` 에 `wongoji` 클래스 + `shared/partials/wongoji.js`(exam.js **앞**에) — 투명 textarea 위에 원고지 칸을 그려 한 칸에 한 글자,
  커서·클릭·↑↓·Home/End 는 원고지 줄 기준, PDF 는 원고지를 그대로 찍고 원고지 줄 사이에서 쪽을 나눈다(ai/exam-a·b, 2026-11-04). 칸 CSS 는 ai/exam-a `lesson.html` 의 `.wg` 묶음.
  짧은 답 칸은 textarea 에 `data-wg-cols="7"` 처럼 **한 줄 칸 수를 못 박는다**(화면·PDF 모두 그 칸 수, 2026-11-17 digital-culture/exam-a (가)~(라)) — 칸 너비는 차시 CSS 로(`.part-inline .wg{flex:0 0 264px}` = 7칸).
  **스크롤 튐 막기**(2026-11-10): 크롬·엣지는 한글 조합을 끝낼 때(다른 칸 클릭)와 글을 쓸 때 **투명 textarea 의 안 보이는 커서**로 페이지를 옮긴다 —
  그 커서는 한 줄에 글자가 2배쯤 들어가 원고지 커서보다 한참 위라, 이전 칸·위쪽으로 끌려 올라간다. 그래서 wongoji.js 는 그 이동을 되돌리고(`compositionend` 즉시, 입력·키는 다음 그리기 직전)
  원고지 커서만 따라간다(커서가 **움직였을 때만** — selectionchange·focus 로 다시 그릴 땐 안 함). 일반 칸(이름 등)은 exam.js 가 「학생이 떠난 칸」일 때 되돌린다.
  클릭은 `focus({ preventScroll: true })`(위가 잘린 칸을 누르면 끌려가 누른 자리가 어긋났음). 커서 막대 자리는 칸의 offsetParent(.wg) 기준 — 줄 자리를 또 더하면 아래 줄로 그려짐.
  시험은 `keyboard.type` 으로는 안 드러나고 CDP `Input.imeSetComposition` 으로 조합을 만든 뒤 ① 그대로 다른 칸 클릭 ② `Input.insertText` 로 먼저 확정하고 클릭(실제 윈도 PC 순서)
  ③ 2번 칸에 600자 넘게 이어 쓰기 ④ 위가 잘린 칸의 아래 줄 클릭까지 본다.
  **바꾸면 09 와 ai/exam-a·b·exam-entry 가 같이 바뀐다** — 모두 `npm run check` + 학생처럼 저장 시험.
  **붙여넣기 칸 이름**: `MSI_EXAM.pzWord`(기본 「그래프」, exam-entry 는 「결과 화면」)로 칸 안내·알림 글이 바뀐다. 배점 0 인 칸(`_채점_배점` 에 0)은 점수 없이 대조용으로 쓴다.
  **첫 문항 `.no-cut`**: 카드 머리 바로 아래 첫 문항 위에서 쪽을 나누지 않아, 머리가 앞 쪽 끝에 홀로 남지 않는다.

## 4. 답 기록(msi-answers v1) — A 와 B 가 같은 모양

```json
{ "v": 1, "lesson": "data-analysis/09", "savedAt": "2026-10-05T00:39:28.575Z",
  "student": { "grade": "2", "cls": "3", "no": "7", "name": "홍길동" },
  "answers": { "1": "a,b,c,d", "2": "1", "3": "2,4", "4-(1)": "예시", "9-(2)": "그래프", "10-(3)": "" } }
```
(값은 예시 — 실제 정답 아님.) PDF 에는 문서 정보 `Keywords` = `msi-answers:v1:` + base64(UTF-8 JSON) 로 들어간다(`exam-pdf` 가 읽음).

## 5. answers.json — 이 PC 에만

```json
{
  "name": "교사용 정답지",
  "fill":  { "4-(1) 답": "예시 답" },
  "click": ["#q1-b", "#q1-a", "#q2-3", "#q3-2", "#q3-4"],
  "_채점_허용답": { "4-(1) 답": ["예시 답", "예시답"] },
  "_채점_배점":   { "기본": 1, "9-(1)": 2 }
}
```
- `fill`·`click` 은 정답지 PDF(`npm run teacher`)와 정답 표(`npm run exam-key`)가 같이 쓴다. **click 은 선택자 문자열만**, 순서 문항은 누를 차례대로.
- `_채점_허용답` 키는 글자 칸의 `aria-label`. `_채점_배점` 에 없는 칸은 `기본`. 그래프 칸 배점도 여기 적는다(직접 채점 만점).
- `_채점_추가칸`: 시험지에 답 칸이 없는 칸을 채점 열로 만든다 — `[{"unit":"5","kind":"check","label":"…"}]`, 배점은 `_채점_배점`. `check` 를 아는 Apps Script(`apps-script-ai-entry/`)에서만 쓴다.

## 6. 구성 파일

| 파일 | 역할 |
|---|---|
| `lessons/<단원>/<차시>/lesson.json` | `"submit": true` → **이 차시만** 자동 제출 켬(`site.config.json` 의 `submit` 은 전체용, 보통 false) |
| `shared/runtime/msi-hook.js` | PDF 저장을 가로채 Apps Script 로 보냄(3번 재시도). `MSI_SUBMIT` 이 있으면 그 기록·화면을 씀. 교사용 화면에선 꺼짐 |
| `scripts/lib/render.mjs` | 빌드 때 `MSI_CONFIG`(apiUrl·submit·token) 를 페이지에 넣음 |
| `apps-script/Code.gs` | 제출 받기(학생 정보·저장 시각·출처·그래프 사본) · `setKey` · 채점 · 채점 도우미 페이지 — 정답 없음 |
| `scripts/exam-key.mjs` | `npm run exam-key -- <차시> [--send]` 정답 표 확인·보내기(선생님 열쇠 필요) |
| `scripts/exam-pdf.mjs` | `npm run exam-pdf -- <폴더> [--send]` USB PDF 의 숨은 답 확인·보내기 |
| `apps-script/teacher.local.json` | `{"teacherKey":"…"}` — 이 PC 에만(gitignore) |
| `apps-script-ai-exam/` | 인공지능 수행평가 전용 Apps Script(제출·채점 도우미·보정, 수식 없는 7탭 시트 — 2026-11-10 「생기부 참고」, 2026-11-17 「평균」·자동 채점 더함) · `teacher.local.json`(gitignore) |
| `apps-script-digital-exam/` | 디지털 문화 수행평가(`digital-culture/exam-a`·`exam-b`) 전용 Apps Script — `apps-script-ai-exam/` 복사본(형 목록 `FORMS` 한 줄 · 「생기부 참고」 = 2·3번, 2026-11-17) · `teacher.local.json`(gitignore) |
| `apps-script-ai-entry/` | 엔트리 수행평가(`ai/exam-entry`) 전용 Apps Script(고르기 자동 채점 + 글자 칸·결과 화면 Claude 자동 채점 → 직접 확정, 도우미에 결과 화면 캡처, 수식 없는 5탭 시트 — 2026-11-17 「평균」 더함) · `teacher.local.json`(gitignore) |

## 7. 채점 (시트)

- **채점 도우미 화면은 `docs/rules/grading-helper.md` 틀로**(선생님 결정 2026-11-27 — 위 알약 막대 + 왼쪽 메뉴 + 문항 탭 표 「문항별 채점」). 새 채점 시트는 본보기 `apps-script-digital-exam/Code.gs` 의 `TEACHER_HTML` 을 복사해 시험 이름·경로만 바꾸고, `npm run helper-preview -- <폴더>` 로 확인한다.

- 탭: 첫 탭 **제출 기록**(원본) · **정답 <차시>**(exam-key) · **채점 <차시>** · **직접 점수 <차시>**(그래프·논술 — 예전 「그래프 점수 <차시>」 탭이 있으면 그것을 씀) · **문항 분석 <차시>** (`<차시>` = `data-analysis-09`).
- **같은 학생**(학년·반·번호·이름)은 **저장 시각이 가장 늦은 것** 하나. 웹·PDF 어느 쪽이든 같다(같은 PDF 를 두 번 보내도 한 번).
- 채점 탭: **학년·반·번호 순**, **총점은 이름 옆 E열**, 칸마다 `○ 값`/`✕ 값`, 자동 점수, 그래프 칸은 그래프 점수 탭을 읽는 수식. **반·번호 없음**·**같은 이름**은 노란 줄.
- 다시 "채점하기"를 눌러도 그래프 점수는 남는다(따로 탭).
- **F열 「보정 총점」·「결과」 탭**(2026-11-04, 예전 시트): F열 = 총점 + n 을 x~y 로 자른 **숫자**(수식 아님, 코드가 채점하기·점수·보정 때 다시 씀). n·x·y 는 채점 도우미 「기본 점수 보정」 칸(모든 차시 공통, 스크립트 속성 ADJUST). 「결과」 탭 = 09·10 채점 탭의 학년 반 번호 이름 총점 보정 총점을 학년→반→번호 순으로 모음(Code.gs 의 RESULT_LESSONS).
- **인공지능 수행평가(ai/exam-a·b)는 따로**(2026-11-04): 새 Apps Script `apps-script-ai-exam/`·새 시트 「인공지능 수행평가 채점」 — 탭 6개(제출 · 채점 A형 · 채점 B형 · 결과 — 두 형을 학년→반→번호 순으로 모음 · 생기부 참고 — 3-2·3-3 학생 글·점수·메모, 2026-11-10 · 설정), **수식 없음**(점수·총점·보정 총점을 코드가 숫자로). 보정 총점 = 총점 + n 을 x~y 로 자름, n·x·y 는 채점 도우미에서. 차시 `lesson.json` 의 `"apiUrl"`·`"teacherKeyFile"` 로 그 차시만 새 주소를 쓴다(`"apiUrl": ""` 이면 제출 꺼짐). 올리는 법 `apps-script-ai-exam/README.md`.
- **엔트리 수행평가(ai/exam-entry)도 따로**(2026-11-07, 선생님 결정 — A·B형에 영향 없게): 새 Apps Script `apps-script-ai-entry/`·새 시트 「인공지능 엔트리 수행평가 채점」 — 탭 4개(제출 · 채점 · 결과 · 설정), 수식 없음. **고르기 칸(one)은 제출할 때 자동 채점**, 글자 칸(essay)·결과 화면(graph)은 도우미에서 직접(0·1·2점), 배점 0 칸은 채점 열 없음. 시트에 쓸 차례(잠금)를 못 받으면 쓰지 않고 실패로 돌려준다(제출 60초까지 기다림, 학생 화면이 자동으로 다시 보냄). 그래프 칸도 `_채점_기준` 이 있으면 `exam-key` 가 시트로 보내 도우미에 보인다. **5번 엔트리 과제 제출 2점**은 시험지에 답 칸이 없어 `_채점_추가칸`(kind `check`)으로 채점 열을 만들고, 선생님이 엔트리 학급에서 확인해 도우미에서 0·1·2점을 누른다(총 12점, 자동 4 + 직접 8). 정답을 나중에 보내거나 고쳐도 `setKey` 가 제출 탭의 가장 늦은 답으로 다시 채점한다. 올리는 법 `apps-script-ai-entry/README.md`.
- 채점 규칙은 `Code.gs` 의 순수 함수(`scoreUnit_`·`pickLatest_`·`buildGrade_`) — 고치면 Node `vm` 으로 불러 가짜 정답·가짜 학생으로 시험한다.
- **채점 시트는 꼭 자동 채점되게 만든다**(선생님 지시 2026-11-17 — 앞으로 만드는 모든 채점 시트).
  - 학생이 내면 **모든 칸**을 자동 채점한다. 고르기·글자 정답 칸은 제출할 때 정답과 비교한다. 논술·서술(essay)과 결과 화면 캡처(graph)는 **Claude API**(스크립트 속성 `CLAUDE_API_KEY`)가 1분 트리거 `자동채점` 으로 채점한다.
  - 학생 답이 없는 칸(check)과 캡처 사본이 없는 graph 는 직접 채점한다.
  - Claude 점수는 **흐린 점수**다: 시트는 회색 글자, 도우미는 흐린 버튼과 「🤖 자동 채점 n점 — 이유」. 총점·결과·평균에는 **더한다**. 「확인」 칸에 `자동 n칸 미확인` 이 뜬다.
  - 선생님이 도우미에서 점수를 **눌러야 확정**된다(진하게). 확정한 칸은 다시 내도 안 바꾼다. 확정 안 된 칸만 새 답으로 다시 채점한다.
  - 상태는 채점 탭 끝 숨은 열 「자동 채점」(JSON)에 둔다. 설정 탭에는 「예시 답」·「문제(자동 채점용)」 열을 둔다. 둘 다 `exam-key --send` 가 보낸다(`question`·`example`).
  - Claude 에는 문제·기준·예시 답·학생 답만 보낸다(**이름·학번 금지**). 학생 글은 `<student_answer>` 안의 데이터로만 다룬다(지시 끼워넣기 막기). 꺾쇠는 바꿔 넣는다.
  - 모델은 `claude-opus-5-5`(`CLAUDE_MODEL`), effort 는 `low`(`CLAUDE_EFFORT`)다. JSON 형식 출력, `fallbacks: 'default'`.
  - 같은 제출이 3번 실패하면 「자동 채점 실패」가 뜬다.
  - 본보기: `apps-script-digital-exam/Code.gs` 「자동 채점」 절(형이 여럿인 시트), `apps-script-ai-entry/Code.gs`(탭 하나·캡처 그림).
  - 새 시트는 이 절을 통째로 가져간다. 그리고 `gradeTab_` 에 `autoCol_`, `submit_`·`setKey_` 에 `AUTO_DIRTY`, `teacherScore` 에 `confirmAuto_`, `teacherData` 에 `auto`·`autoState`, `setup` 에 `ensureAutoTrigger_` 를 넣는다.
  - 기존 함수와 **이름이 겹치지 않는지** 확인한다. 엔트리에 `writeAuto_` 가 있어 `writeClaude_` 로 씀.
  - 시험은 가짜 UrlFetchApp·가짜 시트로 Node vm 에서 한다(실제 API·시트로 시험하지 않음).
- **채점 시트에는 「평균」 탭을 꼭 만든다**(선생님 지시 2026-11-17 — 앞으로 만드는 모든 채점 시트). 학년·반마다 **응시 인원**(형이 여럿이면 형별로도) · **평균 총점 · 평균 보정 총점**, 맨 아래 「전체」 줄. 결과 탭을 다시 쓸 때마다 같이 다시 쓴다(수식 없이 숫자로).
  본보기: `apps-script-digital-exam/Code.gs` 의 `avgRows_`(순수 함수 — vm 으로 가짜 학생 시험) · `writeAverage_` · `rebuildResult_` 안의 호출. 새 Apps Script 를 복사해 만들면 이 셋을 같이 가져가고, README 탭 표에도 적는다.

## 8. 선생님 체크리스트

자세한 클릭 순서는 `apps-script/README.md` "수행평가 자동 제출·채점". 시험 보기 전 순서대로 할 일(체크 상자)은 [`docs/exam-checklist.md`](../exam-checklist.md).

- **시험 전**: (Code.gs 를 바꿨으면) 새 버전 배포 · 스크립트 속성 `TEACHER_KEY` · `CLAUDE_API_KEY`(자동 채점) + `setup` ▶ 다시(트리거·권한) · `teacher.local.json` · `npm run exam-key -- <차시>` 로 배점 합계 확인 → `--send` ·
  선생님이 학생처럼 한 번 제출해 리허설.
- **시험 뒤**: 채점 도우미(`웹앱주소?action=teacher&key=…`) → 채점하기 → 반별 그래프 점수 · 실패 학생 PDF 는 `npm run exam-pdf -- <폴더> --send`.

## 9. 시험 날 공개하기

1. `.gitignore` 에서 차시 폴더 줄만 지운다(`answers.json` 줄은 남긴다).
2. `lesson.json` 의 `status` 를 `live` 로. 3. `git status` 로 `answers.json` 이 안 잡히는지 확인 → commit · push.

## 10. 문항 양식 (새 시험지 받기)

`docs/templates/수행평가 양식.docx` — 선생님이 문항·정답·배점·허용 답을 적어 오면 Claude 가 스킬 `lesson-exam` 으로 만든다. 표기 → 칸 종류 표는 스킬 "수행평가 양식". 채운 파일은 정답이 있으니 `input/` 에만(커밋 금지).

## 11. 알려진 한계

- 실제 Apps Script·드라이브·시트 동작은 이 PC 에서 시험할 수 없다 → 리허설이 꼭 필요.
- Apps Script 동시 실행은 계정당 30건 — 수업 끝 몰림은 재시도·다시 보내기·USB 로 대비. 세 프로젝트 모두 잠금을 못 받으면 쓰지 않고 실패로 돌려준다(2026-11-07, 예전에는 잠금 없이 써서 다른 학생 줄에 들어갈 수 있었음). 새 버전이 돌아가는지는 웹 앱 주소 응답의 `version` 으로 본다.
- `lesson.json` 에 `apiUrl` 을 넣고 빌드하면 이 PC 미리보기(8080)에서 PDF 로 저장해도 **실제로 제출된다** — 시험 코드는 `page.route` 로 가로채고, 일부러 리허설할 땐 반을 99 처럼 진짜 없는 반으로 적어 끝나고 지운다.
- PDF 로 들어온 학생은 그래프 사본이 없다 → 채점 도우미의 "PDF 열기"로 보고 점수.
- 45분 보관은 "열 때" 지운다. 시크릿 창이나 다른 브라우저로 열면 보관한 답이 안 보인다.
- 숨은 기록은 이론상 고칠 수 있다(중학생 시험에선 낮은 위험) — 의심되면 PDF 화면과 대조.

이력: 09 만들기(2026-10-02) · 피드백·검수 반영과 45분 보관(10-03) · 채점 설계 결정과 A+B 구현(10-04) · 논술 칸(essay)·공용 exam.js·직접 점수 탭·채점 기준(ai/exam, 11-04) · 실습 + 문항·자동+직접 채점 전용 시트(ai/exam-entry, 11-07) · 디지털 문화 논술형 A형·전용 시트(digital-culture/exam-a, 11-17 — 채운 양식을 `input/` 에 둘 땐 그 파일 줄을 `.gitignore` 에: `input/` 은 git 에 올라가는 폴더) · 평균 탭 · Claude 자동 채점(흐린 점수 → 눌러 확정, 디지털·인공지능 A/B·엔트리 시트, 11-17).
