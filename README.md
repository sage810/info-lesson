# 신현중학교 정보 수업 활동지

차시별 인터랙티브 활동지(HTML)를 만들고 배포하는 저장소입니다.
**소스는 작게(`lessons/`), 배포본은 자동으로(`npm run build` → GitHub Pages)** 가 기본 원칙이에요.

- 학생용 사이트: <https://sage810.github.io/info-lesson/> (main 에 push 하면 자동 배포)
- 구글 사이트에서는 **삽입 → URL** 로 위 주소의 차시 페이지를 한 번만 연결해 두면, 이후 수정은 push 만 하면 반영돼요.
  (예전처럼 3~4MB 코드를 붙여넣고 싶을 땐 `dist/embed/` 의 파일을 쓰면 됩니다.)

## 폴더 지도

| 폴더 | 무엇 | 손으로 고치나? |
|---|---|---|
| `lessons/<단원>/<차시>/` | **차시 하나의 모든 것**: `lesson.html`(소스) · `assets/`(그 차시 그림) · `answers.json`(정답) · `spec.md`(기획) · `lesson.json`(제목·상태 · 첫 화면 버튼: `"teacherLink": false` 면 교사용 숨김, `"links": [{label, file}]` 면 차시 폴더 파일(영상 등)을 여는 버튼) | ✅ 여기만 고쳐요 |
| `lessons/units.json` | 첫 화면 "수업 활동지"의 **단원 순서·이름·예정 차시 수** (예정인데 아직 없는 차시는 "준비 중" 칸으로 보여요). 새 단원 폴더 이름: 데이터 분석 `data-analysis` · 인공지능 `ai` · 디지털 문화 `digital-culture`(첫 화면에서 정보 윤리 자리, 2026-11-14) | 단원·차시 수가 바뀔 때 |
| `materials/` | 첫 화면 "수업 자료"에 올릴 파일(PDF·슬라이드 등). 넣기만 하면 카드가 생기고, 제목·설명·순서는 `materials.json` 에 `[{ "file": "파일.pdf", "title": "…", "desc": "…" }]` (안 적으면 파일 이름이 제목). 같이 쓰는 파일 여러 개를 한 카드에 버튼 여러 개로: `{ "files": [{ "file": "T.txt", "label": "T 데이터 내려받기" }, …], "title": "…" }`. PDF·그림은 새 탭에서 열리고 나머지는 내려받기. 한 파일 100MB 까지 | ✅ 자료를 올릴 때 |
| `shared/` | 여러 차시가 같이 쓰는 것: `fonts/` · `vendor/`(React·jsPDF 등 라이브러리) · `partials/`(순서배열·붙여넣기 칸 등 동작 스크립트) · `images/` · `runtime/msi-hook.js`(제출·NEIS 연결) | 가끔 (바꾸면 모든 차시에 반영) |
| `docs/rules/` | 규칙: 디자인(`design.md`) · 활동 유형(`components.md`) · PDF 버튼(`pdf.md`) · 임베드(`embed.md`) · 4탭 탭 명세(`portal/`) · 4탭으로 옮기기(`shell-porting.md`) | 규칙이 바뀔 때 |
| `docs/log/` | 작업 이력(구현 노트·활동 설계 기록) | 새 활동 유형을 만들면 한 절 추가 |
| `docs/legacy-files.md` | 옛 `output/` 파일이 어디로 갔는지, 꺼내는 법 | — |
| `scripts/` | Node 스크립트(빌드·검사·정답지·가져오기·수업 PPT `ppt/`) + NEIS 데이터 받기(PowerShell) | 거의 안 고쳐요 |
| `data/` | NEIS 시간표·급식 원자료와 `neis-snapshot.json` | `npm run neis` 가 갱신 |
| `apps-script/` | Google Apps Script 작은 API (제출 PDF 모으기 · NEIS 프록시) + 배포 방법 | 배포할 때 한 번 |
| `input/` | 원자료: 캡처 이미지·CSV·Claude Design 원본 | 자료를 넣을 때 |
| `.claude/` | Claude Code 스킬 — 우리 스킬 5개(`.claude/README.md`) + 가져온 외부 스킬 10개(`.claude/external-skills.md`) · 저장소 요령 모음 `napkin.md` | — |
| `dist/` | 빌드 결과 (git 에 안 올라감) | ❌ |

## 차시 목록

| 차시 | 제목 | 틀(shell) | 정답 |
|---|---|---|---|
| `data-analysis/01` | 디지털 데이터 | portal (4탭) | `answers.json` (끌어 놓기·미니 퀴즈, 정답지 PDF 가능) |
| `data-analysis/02` | 파일과 확장자 | portal (4탭) | `answers.json` (끌어 놓기·미니 퀴즈·O/X, 정답지 PDF 가능) |
| `data-analysis/03` | 데이터 과학 | portal (4탭) | `answers.json` (빈칸·사례 고르기·O/X, 정답지 PDF 가능) |
| `data-analysis/04` | 데이터로 문제 해결하기 — 4단계와 표 읽기 | portal (4탭) | `answers.json` (빈칸·순서 배열·끌어 놓기·O/X, 정답지 PDF 가능) · `answers.md`(순서 배열 설명) |
| `data-analysis/05` | 데이터 시각화 ① 구성·비교 분석 | portal (4탭) | `answers.json` (빈칸·유형 고르기, 정답지 PDF 가능) |
| `data-analysis/06` | 데이터 시각화 ② 분포·관계 분석 | portal (4탭) | `answers.json` (정답지 PDF 가능) |
| `data-analysis/07` | 로블록스 데이터 분석하기 | portal (4탭) | `answers.json` (분석 유형 고르기 4칸, 정답지 PDF 가능) |
| `ai/01` | 인공지능이란? | portal (4탭) | `answers.json` (빈칸·순서 배열·끌어 놓기·하나 고르기·O/X, 정답지 PDF 가능) |
| `ai/02` | 이미지 분류 인공지능 모델 만들기 | portal (4탭) | `answers.json` (빈칸·하나 고르기·O/X·핵심 정리 이름표, 정답지 PDF 가능) |
| `ai/03` | 글자를 읽는 인공지능 모델 만들기 | portal (4탭) | `answers.json` (동기유발 T·F 이름표 4칸 — 대답·붙여넣기 칸은 정답 없음) |
| `ai/04` | AI는 어떻게 문제를 풀까? — 인공지능 시스템 해부하기 | portal (4탭) | `answers.json` |
| `ai/exam-a` | 인공지능 수행평가 A형 (논술·원고지) | standalone (한 화면) | `answers.json`·`rubric.md` — 이 PC 에만(git 에 안 올림) · 제출 `apps-script-ai-exam/` |
| `ai/exam-b` | 인공지능 수행평가 B형 (논술·원고지) | standalone (한 화면) | `answers.json`·`rubric.md` — 이 PC 에만(git 에 안 올림) · 제출 `apps-script-ai-exam/` |
| `ai/exam-entry` | 인공지능 수행평가 (엔트리) | standalone (한 화면) | `answers.json`·`rubric.md` — 이 PC 에만(git 에 안 올림) · 제출 `apps-script-ai-entry/` |
| `digital-culture/01` | 디지털 문화 수행평가 — 슬라이드 제작 | portal (4탭) | 없음 (읽기만 하는 안내 화면 — 순서·주제·꼭 들어갈 내용과 배점 · 수업용 슬라이드는 본보기 「AI 얼굴 인식」 7장) |
| `digital-culture/02` | 사이버 범죄와 AI 윤리 | portal (4탭) | `answers.json` (범죄 이름·예방 수칙·원칙 이름·활동 3 받아 적기 빈칸, 정답지 PDF 가능 · 수업용 슬라이드 12장) |
| `digital-culture/exam-a` | 디지털 문화 수행평가 A형 (논술·원고지, 16점) | standalone (한 화면) | `answers.json`·`rubric.md` — 이 PC 에만(git 에 안 올림) · 제출·자동 채점 `apps-script-digital-exam/` |
| `digital-culture/exam-b` | 디지털 문화 수행평가 B형 (논술·원고지, 16점) | standalone (한 화면) | `answers.json`·`rubric.md` — 이 PC 에만(git 에 안 올림) · 제출·자동 채점 `apps-script-digital-exam/` |

## 처음 한 번 (Windows)

1. Node.js LTS 설치: PowerShell 에서 `winget install OpenJS.NodeJS.LTS` (또는 nodejs.org) → VSCode 재시작
2. 저장소 폴더에서 `npm install` — 브라우저 검사용 `playwright-core` 만 받아요. 브라우저는 **이미 깔린 Edge** 를 씁니다(따로 안 받음).
3. GitHub 저장소 **Settings → Pages → Source: GitHub Actions** 로 바꾸기 (자동 배포 켜기)

## 자주 하는 일

Claude Code 에게 말로 부탁하면 스킬이 알아서 합니다. 직접 할 때의 명령은 이렇습니다.

| 하고 싶은 것 | Claude 에게 | 직접 |
|---|---|---|
| 활동지 고치기 | "06 이상치 카드 빈칸으로 만들어줘" | `lessons/…/lesson.html` 수정 → `npm run check -- 06` |
| 새 차시 | "/lesson-new 08 …" | `npm run new -- data-analysis/08 --from 07 --title "…"` (새 단원: `ai/01` · `ethics/01`) |
| 양식으로 새 차시 | `docs/templates/활동지 양식.docx` 를 채워서 "이 양식으로 08차시 만들어줘" | (Word · Google 문서 둘 다 됨. 꼭 = 학습 주제·활동, 나머지 칸은 비우면 초안 · "없음"이면 뺌) |
| 수업 자료 올리기 | "이 PDF 수업 자료에 올려줘" | 파일을 `materials/` 에 넣기 → (제목·설명은 `materials.json`) → `npm run build` |
| 교사용 · 정답지 | "06 정답지 PDF" | `npm run teacher -- 06` (교사용 화면은 build 때 자동) |
| 차시 테마 (색·모양) | "Claude Design 이 테마 만들어줬어, ai/02 에 입혀줘" · `/lesson-theme` | `design/themes/<이름>/theme.css` → `npm run template-preview -- order --theme <이름>` → 차시 `lesson.json` 에 `"theme": "<이름>"` (규칙 `docs/rules/theme.md`) |
| 수업 PPT (캔바용) | "ai/01 PPT 만들어줘" | 차시 폴더 `ppt.json` 에 장 구성 → `npm run ppt -- ai/01 --check` → `dist/ppt/ai-01/` (처음 한 번 `npm --prefix scripts/ppt install`, 규칙 `docs/rules/ppt.md`) |
| 수업용 모션그래픽 (영상) | "ai/01 모션그래픽 만들어줘" | 차시 폴더 `motion/index.html` 에 장면 → `npm run motion -- ai/01 --sheet 5` 로 확인 → `--mp4` 로 MP4 → `dist/motion/ai-01/` (ffmpeg 없이 Chrome 이 만듦, 규칙 `docs/rules/motion.md`) |
| 점검 | "05, 06 검수해줘" | `npm run check` |
| 수정 요청 메모 (선생님 전용) | **"03차시 메모 켜줘"** → 빌드·미리보기 서버·`?memo=1` 열기까지 한 번에. 고칠 글을 선택하거나 "🎯 요소 고르기"로 클릭해 요청을 적고 "📤 보내기" → `.claude/feedback.md` 에 쌓임 → Claude 에 **"피드백 처리해줘"** (GitHub Pages 에서 켜면 "전체 복사" → 붙여넣기) | `npm run memo -- 03` (끄려면 주소 끝 `?memo=0`. 학생 화면에는 안 보임, `feedback.md` 는 git 에 안 올라감) |
| 완성된 HTML 파일 들여오기 | "이 파일 06차시로 가져와줘" | `npm run import -- <파일> data-analysis/06` |
| 4탭 화면을 지금 규칙대로 맞추기 (가져온 뒤·옛 차시) | "06 4탭 화면 최신으로" | `npm run portal-upgrade -- 06` (이미 적용된 건 건너뜀, `--dry` 로 미리 보기) |
| 시간표·급식 데이터 갱신 | "NEIS 데이터 새로 받아서 반영" | `pwsh scripts/fetch-neis.ps1` → `npm run neis` → `npm run build` |
| 다음 달 급식이 나오면 자동 갱신 (예약) | "3월 급식 나오면 업데이트해줘" | `pwsh scripts/neis-auto-update.ps1 -MealMonth 202703 -Register` — 아래 [급식 자동 업데이트 예약](#급식-자동-업데이트-예약) |
| 내 컴퓨터에서 미리 보기 | — | `npm run build` → `npm run serve` |
| 배포 | "완료, 올려줘" | 커밋 → `git push` (Pages 자동 배포) |

## 급식 자동 업데이트 예약

NEIS 급식은 한 달치씩 올라와요. 다음 달 급식이 언제 올라올지 모를 때 이 PC 의 **Windows 작업 스케줄러**에 예약해 두면, 올라온 날 알아서 받아 사이트에 올립니다.
(NEIS 인증키가 이 PC 의 `scripts/neis.local.ps1` 에만 있어서 클라우드 예약은 못 써요.)

| 할 일 | 명령 |
|---|---|
| 예약 걸기 | `pwsh scripts/neis-auto-update.ps1 -MealMonth 202703 -Register` (기한을 바꾸려면 `-Until 2027-03-31`) |
| 시험 (올리지 않음) | `pwsh scripts/neis-auto-update.ps1 -MealMonth 202612 -DryRun` — 받기·검사까지 하고 `data/` 를 되돌림, 휴대폰 알림 앞에 `[시험]` |
| 걸린 예약 보기 | `Get-ScheduledTask msi-neis-meal-*` (작업 이름 = `msi-neis-meal-<yyyyMM>`) |
| 예약 지우기 | `Unregister-ScheduledTask msi-neis-meal-202703 -Confirm:$false` |
| 지금 한 번 돌려 보기 | `Start-ScheduledTask msi-neis-meal-202703` |
| 기록 | `%LOCALAPPDATA%\msi-neis-auto.log` |

- **언제 확인하나**: 그 달 1일부터 매일 08:00. PC 가 꺼져 있었으면 켠 뒤 바로. 선생님이 로그인해 있을 때만 돌아요(git push·브라우저 검사 때문).
- **올라왔으면**: `git pull` → 시간표 8주 + 그 달 급식 받기 → `npm run neis` → `npm run check` → `data/` 네 파일만 커밋 → `git push` → 휴대폰 알림 → 예약 스스로 지움.
- **아직이면**: 아무것도 안 바꾸고 끝 — 다음 날 다시 확인.
- **기한**(기본 = 다음 달 말일)이 지나도 안 올라오면: "안 올라와 끝냈어요" 알림 후 예약 지움.
- **멈추는 경우**: `main` 브랜치가 아니거나 `data/` 에 커밋 안 된 변경이 있거나 검사가 실패하면 올리지 않고 "실패" 알림(받은 `data/` 는 되돌림) — Claude 에 "급식 자동 업데이트 실패 확인해줘".
- 휴대폰 알림 주제는 `~/.claude/hooks/ntfy-notify.sh` 에서 읽어요(공개 저장소라 스크립트에 적지 않음).

## 제출을 선생님 드라이브로 모으기 (선택)

`apps-script/README.md` 대로 Apps Script 를 한 번 배포하고 `site.config.json` 에 주소를 넣으면,
학생이 "PDF로 저장하기"를 누를 때 PDF 가 선생님 드라이브 폴더에도 저장되고 시트에 학년·반·번호·이름·빈칸 답이 쌓여요.
주소를 넣기 전까지는 활동지가 예전과 똑같이 동작합니다.

## 빌드가 하는 일 (궁금할 때만)

`lesson.html` 안의 표식을 실제 내용으로 바꿉니다.

| 소스의 표식 | `dist/embed` (구글 사이트 붙여넣기용) | `dist/pages` (GitHub Pages) |
|---|---|---|
| `<script data-msi-src="shared/vendor/react….js"></script>` | 스크립트 본문을 그대로 넣음 | `<script src="../../shared/vendor/…">` |
| `msi-asset:shared/fonts/….woff2` · `msi-asset:./assets/….png` | `data:…;base64,…` | 상대 경로 |
| `/*NEIS_SNAPSHOT_START*/@msi:neis-snapshot/*…END*/` | `data/neis-snapshot.json` 내용 | 같음 |

`site.config.json` 이 비어 있으면 학생용 `dist/embed` 파일은 개편 전 `output/` 파일과 **바이트 단위로 같습니다.**
