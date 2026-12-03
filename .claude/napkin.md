# Napkin Runbook

## Curation Rules
- Re-prioritize on every read.
- Keep recurring, high-value notes only.
- Max 10 items per category.
- Each item includes date + "Do instead".

## Execution & Validation (Highest Priority)
1. **[2026-09-24] dist/ 는 빌드 결과라 고쳐도 다음 빌드에 사라짐**
   Do instead: `lessons/<단원>/<차시>/lesson.html` 을 고치고 `npm run check -- <차시>` 로 확인.
2. **[2026-09-24] 전체 캡처는 너무 길어서 고친 곳이 안 보임**
   Do instead: `npm run check -- <차시> --find "<고친 곳 근처 글자>"` → `dist/check/<단원>-<차시>-find.png` 를 연다.
3. **[2026-09-24] 완성본 HTML(3~4MB)을 손으로 옮기면 표식이 깨짐**
   Do instead: `npm run import -- <파일> <단원>/<차시>` — 원본과 바이트 단위로 같은지 스스로 확인한다.
4. **[2026-09-30] 4탭 차시를 Playwright 로 재면 좌표가 어긋남(x-dc 숨은 복제본 + `zoom`)**
   Do instead: 선택자에 `:visible` 을 붙이고, 넘침·정렬은 `getBoundingClientRect` 대신 요소 캡처로 눈 확인.
5. **[2026-10-17] file:// 로 연 활동지에서 PDF 저장이 "Tainted canvas" 로 실패(그림이 다른 출처로 취급됨)**
   Do instead: PDF·자동 보관 리허설은 `node scripts/serve.mjs` 를 켜고 `http://127.0.0.1:8080/<단원>/<차시>/` 로 한다.
6. **[2026-11-02] `npm run new` 는 복사해 온 차시의 assets 를 새 차시 `assets/` 위에 덮어씀 — 선생님이 그림(s01…)을 먼저 넣어 둔 폴더면 사라짐**
   Do instead: 돌리기 전에 `assets/` 를 scratchpad 로 백업 → `npm run new` → `assets/` 를 지우고 백업으로 되돌린다(ai/03). `--from <차시>` 로 복사하면 그 차시 CSS(`.ai-sum` 첫 칸 nowrap 등)도 따라오니 폰 360px 캡처로 확인.
7. **[2026-10-18] `<img>` 로 넣은 SVG 는 페이지 글꼴(CookieRun 등)을 못 씀 + 이 PC 엔 Python 이 없어 font-subset.py 불가**
   Do instead: `.claude/skills/lesson-new/references/svg-font.mjs`(scratchpad 에 `npm i subset-font`) — 그림 글자만 남긴 woff2 를 SVG 안에 넣음(약 5KB). 그림 글자를 고치면 다시 돌린다.
8. **[2026-10-20] `docs/templates/*.docx` 를 생성 스크립트로 다시 만들면 선생님이 Word 로 손본 것(뺀 칸·표시)이 사라짐**
   Do instead: 먼저 `docProps/core.xml` 의 lastModifiedBy 와 `docx-read.mjs` 글 비교로 손본 곳을 찾고, 작은 고침은 docx 안 XML 을 jszip 으로 직접 고친 뒤 스크립트도 같은 글이 나오게 맞춘다(`from-template.md` 「양식 고치기」).
9. **[2026-10-17] 정답지 `{ near, text }` 누르기는 안에 요소가 없는 단추만 찾음 → `glass-chip`(안에 `.gc-ic`)은 못 누름**
   Do instead: 묶음 aria-label 로 선택자를 쓴다: `"[aria-label='…'] button.glass-chip:has-text('정답 보기'):visible"`, O/X 는 `button:text-is('O')`.
10. **[2026-10-21] 차시 테마를 `design/tokens.json` 에 넣으면 안 됨 — `node design/build.mjs` 가 표식 있는 차시(틀·ai/01·07·present.html)를 모두 바꿈**
   Do instead: 테마는 `design/themes/<이름>/theme.css` + 차시 `lesson.json` 의 `"theme"`(빌드가 `</body>` 앞에 넣음, `docs/rules/theme.md`). 틀을 고칠 땐 숫자 대신 `--msi-shape-*` 변수. 바꾼 뒤 「전후 계산 스타일 같음」 확인은 getComputedStyle 비교(4탭·폰·올림·누름·포커스).
   메뉴 탭·창 단추·PDF 버튼은 인라인 style(`tabChip()` 등)·`!important` 규칙이라 theme.css 선택자에도 `!important`. 유리·오로라는 `--msi-glass-*: none`·`aurora-*-aNN: rgba(0,0,0,0)` 로 끔. SVG data URI 배경(말풍선 동전)은 PDF 에도 나옴(sticker, 2026-10-21).
11. **[2026-11-11] 「A4 PDF 로 만들어줘」 — 활동지 탭을 Playwright `page.pdf` 로 찍으면 바깥 창 테두리·그림자·쪽 나눔이 엉망 + `pdf-pages.mjs` 는 PDF 안 그림만 뽑아 글자 PDF 미리보기가 안 됨**
   Do instead: `body.print-sheet-only` + 인쇄 CSS 주입(`body #appPage .win-glass` 테두리·그림자·모서리 없앰 — 스티커 theme.css 가 `!important` 라 선택자를 더 세게 · `#appPage > div > div:not(.win-glass)` 숨김 · `.m-card{overflow:visible; box-decoration-break:clone}` · 쪽 나눌 소제목에 `break-before:page`), `format:'A4', scale:1`(글자 16px = 12pt). 미리보기는 브라우저 안 pdf.js(`page.route` 로 pdfjs-dist 를 내주고 canvas 에 그림)로(digital-culture/01).
12. **[2026-11-11] 표 칸(td) 안에 넣은 `glass-chip`(inline-flex) 버튼은 PDF(html2canvas)에서 글자가 통째로 빠짐 — 화면·check 캡처로는 안 드러남**
   Do instead: `.msi-pdf-clone <표> .glass-chip { display: inline-block !important; line-height: 30px; }` 를 더하고, 새 부품을 넣으면 serve 주소로 PDF 를 실제로 받아 `pdf-pages.mjs` 로 쪽 그림을 열어 본다(digital-culture/01 점검표).

13. **[2026-11-17] `input/` 은 git 에 올라가는 폴더(추적 중) — 정답이 든 수행평가 양식을 거기 두면 커밋에 섞임 · 선생님이 빈 양식 `docs/templates/수행평가 양식.docx` 를 직접 채워 저장하기도 함**
   Do instead: 채운 양식은 복사한 뒤 바로 `.gitignore` 에 그 파일 줄 + `git check-ignore` 확인. 커밋 전에 `docs/templates/수행평가 양식.docx` 가 바뀌었으면 내용(문항)이 들었는지 보고 커밋에서 뺀다.

## Shell & Command Reliability
0. **[2026-11-11] 선생님이 「구글 드라이브 …docx」로 양식을 주면 — 커넥터 `download_file_content` 는 base64 덩어리라 파일로 옮기기 어려움**
   Do instead: `search_files`(title contains) → `read_file_content` 로 글을 바로 읽는다(표·목록이 마크다운으로 옴, docx-read.mjs 불필요). 지운 칸(도입·정리 등)이 있는지 「✍️ 여기부터 작성」~「📎 참고」 사이를 꼭 본다.
0. **[2026-11-10] 수행평가 채점 시트·Apps Script 는 학교 계정(goedu.kr)에 있음 — gws 는 로그인 안 됨. clasp 는 학교 계정으로 로그인돼 있음**
   (2026-11-26) 선생님이 시트 주소를 주면 **구글 시트 커넥터로 읽고 쓸 수 있다**(디지털 문화·인공지능 논술형 확인) — 탭 추가·수식 같은 시트 손질은 커넥터로, 스크립트 동작을 바꿀 땐 아래 clasp 순서. 「결시」·「명단」 탭은 코드에 없고 시트에 둔 수식이라 새 시트를 만들면 직접 넣어야 함.
   (2026-11-26) answers.json 을 고치고 `exam-key --send` 를 빠뜨리면 시트 「설정」(채점 도우미·자동 채점이 쓰는 기준·문제 글)이 예전 것으로 남음 — 고친 뒤 꼭 보내고 커넥터로 F·H 열을 읽어 확인. 디지털 문화 스크립트는 `clasp list` 에서 「2026-2 디지털 문화…」.
   Do instead: 시트를 바꿔야 하면 Code.gs 에 기능(+ 선생님 열쇠 `?action=…`)을 넣고 가짜 시트 vm 시험 → scratchpad 에 `clasp clone` → clone 이 저장소 Code.gs 와 같은지 비교 → `clasp push` → `clasp create-version` → `clasp update-deployment <apiUrl 의 배포 ID> -V n`(주소 그대로) → 주소의 `version` 확인 → 열쇠로 호출(열쇠는 출력 금지). 라이브 시험 주소라 선생님 허락 먼저.
0. **[2026-11-27] `clasp push` 는 그 폴더의 .gs/.js 를 모두 올림(비교용으로 둔 head.gs 까지 올라가 같은 이름 선언이 겹침) + 로컬에서 지워도 「Script is already up to date」로 원격 파일이 안 지워짐**
   배포 직후 `?action=ping` 의 version 이 몇 초 동안 예전 값으로 보일 수 있음(구글 캐시) — `&t=<시각>` 을 붙여 다시 본다.
   Do instead: clone 폴더에는 Code.js·appsscript.json 만 둔다(비교 파일은 다른 폴더). 잘못 올렸으면 새로 clone → 그 파일 지우고 Code.js 에 빈 줄 하나 더해 push(전체가 다시 올라가며 지워짐) → 다시 clone 해 파일 2개인지 확인 → 그 뒤에 create-version.
0. **[2026-11-07] Bash 에 `gh` 가 없음(command not found) · 비공개 저장소는 GitHub API 가 404**
   Do instead: 공개 저장소는 Node `fetch` 로 api.github.com 을 읽고, 비공개는 `git clone --no-checkout` 뒤 `git show HEAD:<파일>`(git 자격 증명은 있음).
0. **[2026-11-07] 한글·따옴표가 많은 긴 스크립트를 Bash heredoc 으로 넘기면 「unexpected EOF while looking for matching」으로 통째로 실패(인용 heredoc 이어도)**
   Do instead: Write 도구로 scratchpad 에 .mjs 로 저장한 뒤 `node <파일> "$PWD"` 로 돌린다.
   `node -e "…"` 도 같음 — 큰따옴표 안 백틱(마크다운 코드 표시)은 Bash 가 명령으로 실행해 글자가 사라짐(2026-11-11 spec.md). 백틱이 든 글은 Edit/Write 로.
0. **[2026-11-04] `shared/partials/*.js` 주석·글에 `</script>` 를 쓰면 빌드가 그 파일을 `<script>` 안에 넣을 때 거기서 끊겨 「Invalid or unexpected token」**
   Do instead: 주석에는 「script 닫는 태그」처럼 말로 쓴다. 공용 파일을 고치면 쓰는 차시마다 `window.MSI_SUBMIT` 이 살아 있는지(pageerror 0) 본다.
1. **[2026-09-24] file:// 로 연 활동지에서 `fetch at 'file:…'` CORS 콘솔 오류가 뜸**
   Do instead: 개편 전 원본도 똑같이 뜨는 기존 경고 — 무시(`npm run check` 도 걸러냄).
3. **[2026-09-24] 이 환경은 Windows PowerShell — 한글 파일을 PowerShell 로 읽고 쓰면 인코딩이 깨지기 쉬움**
   Do instead: 파일 가공은 Node 스크립트(`scripts/`)로 한다. NEIS 받기(`fetch-neis.ps1`)만 pwsh 7.
4. **[2026-09-30] Read 도구로 PDF 가 안 열림(pdftoppm 없음), Python 도 없음**
   Do instead: `.claude/skills/lesson-new/references/pdf-pages.mjs`(pdf.js 를 scratchpad 에 설치)로 쪽 그림을 뽑아 Read.
5. **[2026-10-17] docx 양식을 눈으로 확인할 도구가 없음(soffice·pdftoppm 없음) + Word COM 스크립트가 숨은 WINWORD 를 남김**
   (`$W` 가 `$w` 를 덮음 — PowerShell 변수는 대소문자 무시 / `| Select-Object -First` 가 스크립트를 중간에 멈춤)
   Do instead: `references/docx-render.ps1`(Word 쪽 EMF → PNG, `$word` 로 Quit). 남았으면 창 없고 방금 시작된 WINWORD 만 끈다 — 선생님 Word 창은 절대 건드리지 않는다.
6. **[2026-10-18] .pptx 미리보기에 쓸 LibreOffice 가 없음(pptx 스킬의 soffice·validate.py 도 못 씀 — python 은 스토어 껍데기)**
   Do instead: `npm run ppt -- <단원>/<차시> --check` — `scripts/ppt/render.ps1`(PowerPoint COM 으로 장마다 PNG + `TextRange.BoundWidth/BoundHeight` 넘침 검사, 켜 둔 PowerPoint 는 안 끔). 규칙 `docs/rules/ppt.md`.
   장이 많을 때(70장+) 「Call was rejected by callee(RPC_E_CALL_REJECTED)」로 중간에 멈추면 PowerPoint 가 잠깐 바빴던 것 — 남은 POWERPNT 가 없는지 보고 다시 돌린다.
   **[2026-11-13] 선생님이 준 pptx(캔바·구글 슬라이드 내보내기)를 그림으로 뽑으면 한글이 굴림·바탕으로 섞여 나옴** — 글꼴이 Arimo·Montserrat(한글 없음)라 대체 글꼴이 PC마다 다름.
   scratchpad 복사본에서 `<a:ea typeface>` 를 모두 `Pretendard` 로 바꾸고(「프리텐다드」 이름도 Pretendard 로) Pretendard OTF(`cdn.jsdelivr.net/npm/pretendard@1.3.9/dist/public/static/`)·Montserrat 를 AddFontResourceW 로 잠깐 불러 Export → System.Drawing 으로 1600×900(사진 장 JPG·글 장 PNG 중 작은 것). 원본 파일은 안 고침.
7. **[2026-10-18] PPT 표에 큰 글(정답)을 넣으면 PowerPoint 가 줄을 스스로 늘려 아래 글과 붙음(줄 높이는 최소값이라 넘침 검사에 안 잡힘) · pptxgenjs 표 칸 `margin` 은 첫 값이 1 이상이면 pt, 1 미만이면 인치**
   Do instead: 칸 위아래 여백 1pt(`margin: [1, 9, 1, 9]`) — 이 글꼴들의 한 줄 높이는 글자 크기 × 1.36 정도. 표 아래 글은 render PNG 로 눈 확인.

## Canva MCP 로 덱 직접 고치기
1. **[2026-10-18] 캔바 편집 도구엔 장 복제가 없고, `add_text` 는 글꼴을 못 골라 기본 글꼴로 나옴(틀 글꼴이 깨짐)**
   Do instead: 비슷한 장을 `copy-design`(page_numbers)으로 작업본에 떠서 **있는 글·도형을 고쳐 쓴다**(새 글상자 X, 도형·그림은 `insert_shape`·`insert_fill` 가능) → 선생님 확인 → `merge-designs` insert_pages 로 원본에 넣기. 작업본은 제목에 "작업본"을 붙여 알려 둔다.
2. **[2026-10-18] 캔바 MCP 의 함정 넷** — `merge-designs` 는 한 번에 작업 1개만 · 여러 장 insert_pages 는 **순서가 뒤집혀** 들어감 · 배경 `update_fill` 은 살짝 확대돼 틀이 어긋남 · 한글은 낱말 중간에서 줄이 바뀜
   Do instead: 넣은 뒤 글로 순서 확인 → `reorder_page` · 배경 바꾼 뒤 `crop_media`(페이지 locator, 0·0·1920·1080) · 줄은 `\n` 으로 직접 나눔. 장을 넣거나 빼면 오른쪽 아래 쪽 번호(글자)도 다시 매긴다(두 자리면 폭 40·left 1794.392).
3. **[2026-10-18] 캔바 MCP `create-upload-url` 은 .pptx 를 거절(「Unsupported file format ZIP」) — 공개 주소로 올려 import 하는 것도 금지**
   Do instead: 장이 많으면 `npm run ppt` 로 만들고 받는 링크(아티팩트, 같은 URL 갱신)에서 선생님이 받아 캔바에 올림 → 그 디자인에서 새 장만 `merge-designs` 로 원본에 넣는다. 쪽 번호는 PowerPoint 자동 번호라 최종 순서 그대로 전체 덱을 만들어야 맞는다.
4. **[2026-10-18] `read-design` 은 여러 쪽 design_content 를 100,000자에서 자름 · 캔바 화면의 글자 숫자는 API `fontSize`(px) × 0.75(화면 45 = API 60)**
   Do instead: 쪽을 나눠 읽거나 `transaction_id` + `element_ids` 로 골라 읽는다. 선생님이 말한 캔바 숫자 n → `font_size` = n ÷ 0.75. `edit-design` 은 쪽(page_index)마다 한 번씩, 저장(commit)은 미리보기를 보여 드리고 허락받은 뒤.
5. **[2026-10-18] 'GangwonEdu' 글꼴 파일(design/fonts·shared/fonts 의 GangwonEdu-400.woff2)의 실제 글꼴은 강원교육튼튼(GangwonEduPower) ExtraBold** — DESIGN.md 의 "강원교육모두"와 다름
   Do instead: PPT·캔바처럼 웹 밖에서 큰 제목을 같은 모양으로 내려면 글꼴 이름 `GangwonEduPower`(강원교육튼튼, 이 PC 설치됨)를 쓴다. 쿠키런은 굵기마다 이름이 따로라 `CookieRun Bold` + 굵게 끔.

## Domain Behavior Guardrails
0. **[2026-11-10] 한글 입력 버그는 Playwright `keyboard.type` 으로 안 드러남(조합이 없음) — 크롬·엣지는 조합을 끝낼 때 그 칸 커서로 페이지를 끌어올리고, 뒤늦은 selectionchange 도 옴**
   Do instead: CDP `Input.imeSetComposition({text:'가',selectionStart:1,selectionEnd:1})` 로 조합을 만들고 ① 그냥 다른 곳 클릭 ② `Input.insertText` 로 먼저 확정 후 클릭 둘 다 시험. 스크롤 따라가기는 selectionchange·focus 에 걸지 말고 커서가 움직인 input·키에만.
   투명 textarea 위에 가짜 커서를 그리는 칸(원고지)은 브라우저가 **안 보이는 진짜 커서**로 페이지를 옮김(input 뒤에 실행) → 그 이동은 rAF 에서 되돌리고 가짜 커서만 따라간다(`docs/rules/exam.md` §3 스크롤 튐).
1. **[2026-09-24] x-dc 는 화면에 안 보이는 원본 템플릿 복제본을 남김 → 전역 querySelector 가 엉뚱한 요소를 잡음**
   Do instead: `document` 위임 IIFE + 이벤트 대상 기준 `closest()`·형제 탐색.
2. **[2026-09-24] lesson.html 의 표식(`<script data-msi-src>`, `msi-asset:`, NEIS 스냅샷)을 지우면 빌드가 깨짐**
   Do instead: 표식은 그대로 두고, 그림은 `assets/` 에 넣고 `msi-asset:./assets/이름.png` 로 참조.
3. **[2026-09-24] 진행률 계산 방식이 차시마다 다름(05 `_progressParts` · 04 `sheetProgress` · 06 `sheetChecklist`)**
   Do instead: 빈칸·퀴즈를 추가하면 그 차시 방식에 맞춰 진행률도 함께 고친다. 새 차시는 05 방식.
4. **[2026-11-04] 구글 시트는 「1-1」「3-1」 같은 칸 이름을 날짜(1월 1일)로 바꿔 씀 → 머리글로 칸을 못 찾음(가짜 시트 시험으론 안 드러남)**
   Do instead: Apps Script 에서 머리글·칸 이름 열은 `.setNumberFormat('@').setValues(…)` 로 쓴다. 가짜 시트(vm 시험)도 서식 없는 「숫자-숫자」를 Date 로 바꾸게 만들어 둔다.
4-1. **[2026-11-17] Apps Script 실행은 6분에 강제로 끊기고 그땐 `finally` 도 안 돈다 — 자동 채점이 시작할 때 「할 일 있음」 표시를 지웠다가 끊겨서, 남은 학생을 영영 안 함(실제 시트에서 멈춤)**
   Do instead: 표시는 시작 때 지우지 말고 「진행 중」 값으로 바꾸고, 다 끝났고 그 사이 값이 안 바뀌었을 때만 끈다. 한 번에 쓰는 시간은 넉넉히(150초) — 마지막 외부 호출(재시도 포함)까지 6분 안. 가짜 시험에 「끊긴 상태에서 다음 트리거」 경우를 넣는다.
4-2. **[2026-11-18] 채점 도우미 점수 버튼이 클릭마다 google.script.run 을 따로 보내면 잠금 차례(tryLock 20초)를 못 받은 클릭이 BUSY 로 조용히 빠짐 — 화면은 이미 눌린 모양, 경고는 「적용」 뒤 다시 불러오기 문구에 덮임(엔트리·인공지능 A·B형·디지털 문화 세 도우미 모두 고침)**
   Do instead: 점수는 화면에서 한 줄로 세워(같은 칸은 마지막 값) 묶음 함수(`teacherScores`, 잠금 한 번·칸별 오류)로 하나씩 보내고, 실패는 저절로 다시 · 칸마다 저장 표시 · 따로 붙는 저장 상태 줄. 다시 불러오기(`load`)는 언제나 저장 줄이 빈 뒤에. 시험은 scratchpad 하네스(진짜 Code.gs + 진짜 TEACHER_HTML 을 가상 시계로) + Edge 리허설.
   (2026-11-26 재검수) scratchpad 는 세션이 바뀌면 지워짐 — 하네스는 `page.addInitScript` 로 가짜 google.script.run 을 넣고 `page.route` 가짜 주소로 연다(`setContent` 빈 페이지엔 init 스크립트가 안 붙음). 기대값 계산은 「같은 단추 0.4초 안 두 번 = 한 번」(더블클릭 막기, 의도된 동작)을 반영해야 한다 — 안 그러면 가짜 실패. 고치기 전 커밋(8622710)으로 같은 리허설을 돌려 실패하는지도 본다.
5. **[2026-09-29] 4탭 활동지 시간표·급식이 "–"로 빔 = NEIS 스냅샷 기간이 끝난 것**
   (인증키 없는 실시간 조회는 pIndex 를 무시하고 샘플 5행만 줘서 스냅샷을 못 메움)
   Do instead: `pwsh scripts/fetch-neis.ps1 -TimetableWeeks 8` → `npm run neis` → check → push.
   (2026-11-01) 이 PC 의 pwsh 7 은 `$env:LOCALAPPDATA\Microsoft\WindowsApps\pwsh.exe`(winget). 「ERROR-290 인증키가 유효하지 않습니다」면 `neis.local.ps1` 키 따옴표 안 빈칸부터 확인. Apps Script 프록시엔 NEIS_KEY 가 없어 5줄만 옴.
   급식은 한 달치씩 덮어쓰므로 새 달이 시작된 뒤에 받는다. 근본 해결은 Apps Script 프록시(`neisProxy`).
   (2026-12-03) "다음 달 급식 나오면 업데이트" = `pwsh scripts/neis-auto-update.ps1 -MealMonth yyyyMM -Register`(이 PC 작업 스케줄러, 그 달 1일부터 매일 08:00 → 올라오면 받기·check·push·폰 알림 후 스스로 지움, 기록 `%LOCALAPPDATA%\msi-neis-auto.log`). 키가 이 PC 에만 있어 클라우드 예약은 못 씀. 시험은 `-DryRun`.
6. **[2026-09-30] SVG 그림에 width·height 가 없으면 "PDF로 저장하기"(html2canvas)에서 빈 칸**
   Do instead: `<svg width="96" height="96" viewBox="0 0 96 96">` 처럼 크기를 적고, 정답지 PDF 를 쪽 그림으로 뽑아 확인.
7. **[2026-10-16] PDF 영역에 `color-mix()`·`color()` 가 있으면 "PDF로 저장하기"가 통째로 실패(html2canvas 1.4.1 이 못 읽음)**
   요소 자체의 `inset` box-shadow 도 그 요소를 통째로 흰색으로 칠함(TODAY_TOPIC 머리).
   Do instead: 투명도는 rgba 역할 토큰(`aurora-pink-a60` 등), 유리 속광은 `::after` 에 두거나 `.msi-pdf-clone` 규칙으로 PDF 복제본에서 끈다. 색을 바꾼 뒤엔 이름 칸을 채우고 `window.__MSI_ANSWER_SHEET=true` 로 진행률 확인을 넘겨 실제 저장까지 시험한다.
8. **[2026-10-16] 4탭 활동지는 다른 탭을 누르면 `sc-if` 로 활동지가 통째로 빠져서 state 밖 칸(해석 textarea·붙여넣은 그래프)이 사라짐**
   Do instead: 틀(`_templates/order`)의 자동 보관(`this._keep…`, 메모리 + localStorage 3시간, PDF 저장하면 지움)을 쓴다. 리허설은 "적기 → 다른 탭 → 돌아오기 → 새로고침" 까지.
9. **[2026-10-16] 색은 역할 토큰으로만 — 07·틀은 색 글자 대신 `var(--msi-role-…)` (흰 PDF 바탕·canvas fillStyle 만 예외)**
   Do instead: 값은 `design/tokens.json` role → `node design/build.mjs`(표식 있는 lesson.html 블록 자동 갱신). 공용 글꼴을 바꾸거나 새 데이터를 넣으면 `python scripts/font-subset.py` 다시(원본 design/fonts).
10. **[2026-11-14] 본문(메이플스토리 300) 안 그냥 `<b>` 는 400 으로만 바뀌어 굵게 안 보임**
   Do instead: 「굵게」 요청엔 그 상자에 `… b { font-weight: 700; }` 를 두거나 이미 있는 강조 클래스(예 `.dc-em`)를 쓰고, 캡처에서 굵기를 눈으로 확인한다.

## 모션그래픽 (scripts/motion · docs/rules/motion.md)
1. **[2026-10-18] WebCodecs(VideoEncoder)는 보안 문맥에서만 — about:blank·file:// 에선 `undefined`**
   Do instead: 127.0.0.1 로 띄운 페이지에서 쓴다(render.mjs 의 서버). `hardwareAcceleration:'prefer-software'` + `bitrateMode:'quantizer'` 조합은 이 PC 에서 거절되니 enc.html 처럼 후보를 차례로 `isConfigSupported` 로 고른다.
2. **[2026-10-18] `display:flex` 로 가운데 맞춘 상자 안에서 글과 `<b>` 사이 띄어쓰기가 사라짐(글 조각이 각각 flex 항목이 됨)**
   Do instead: 안 내용을 `<span>` 하나로 감싼다.
3. **[2026-10-18] 아티팩트 페이지는 doctype·html·head·body 를 넣지 않는다(게시 때 틀로 감쌈)** — 원본 index.html 은 완전한 문서로 두고 `--page` 가 껍데기를 걷어 낸 site/index.html 을 만든다.
   Do instead: 원본을 고치고 `npm run motion -- <차시> --page` 로 다시 만들어 같은 file_path 로 게시.

## User Directives
1. **[2026-09-24] "고민만", "가능 여부만" 이라고 하면 만들지 않는다**
   Do instead: 판단·선택지·근거만 답하고, 파일을 만들거나 고치지 않는다.
2. **[2026-09-24] 같은 활동지 파일을 계속 고친다**
   Do instead: `_v2`·새 파일을 만들지 말고 같은 `lesson.html` 을 최소 diff 로 수정. "새로 만들자"고 할 때만 `/lesson-new`.
