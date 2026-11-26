# 수행평가 보기 전 선생님 할 일 (순서대로)

인공지능 수행평가 A형·B형(`ai/exam-a`·`exam-b`)과 엔트리(`ai/exam-entry`) 기준. 2026-11-08 정리.
규칙 전체는 [`docs/rules/exam.md`](rules/exam.md), Apps Script 올리는 법은 각 폴더의 `README.md`.

> **2026-11-08 확인**: 세 Apps Script 모두 11월 7일 보완 전 버전이 돌고 있음(연결 확인 응답에 `version` 없음).
> 11월 7일 보완 = 학생이 한꺼번에 낼 때 다른 학생 줄에 들어가는 것을 막는 수정 → **1번이 가장 먼저.**

## 1. Apps Script 3개 새 버전 배포 (시험 전 아무 때나)

각 Apps Script 편집기에서 `Code.gs` 를 이 PC 파일로 통째로 바꾸고 저장 →
**배포 → 배포 관리 → ✏ 편집 → 버전: 새 버전 → 배포**. (「새 배포」를 누르면 주소가 바뀌니 꼭 「배포 관리」로.)

| | Apps Script | 붙여넣을 파일 | 쓰는 시험 |
|---|---|---|---|
| [x] | 학교 계정 「정보수업 API」 | `apps-script/Code.gs` | 데이터분석 09·10, 시간표·급식 |
| [x] | 인공지능 수행평가 API | `apps-script-ai-exam/Code.gs` | 인공지능 A형·B형 |
| [x] | 인공지능 엔트리 수행평가 | `apps-script-ai-entry/Code.gs` | 엔트리 |

## 2. 새 버전인지 확인

- [x] Claude 에 **"버전 확인해줘"** — 세 주소의 연결 확인 응답이 `"version":"2026-11-07-lock"` 인지 본다.
  (직접 보려면 웹 앱 주소 끝에 `?action=ping` 을 붙여 브라우저로 열기.)

## 3. 리허설 흔적 지우기

- [ ] 시트 「인공지능 수행평가 채점」: 「제출」·「채점 A형」·「채점 B형」 탭의 9학년 99반 리허설A·B 줄 (「결과」 탭은 다음 채점 때 저절로 맞춰짐)
- [ ] 같은 시트 「채점 B형」에 「1월 1일」 같은 **날짜 열**이 남아 있으면 그 열 삭제
- [ ] 시트 「인공지능 엔트리 수행평가 채점」: 99반 리허설1~6 줄
- [ ] 드라이브: 「인공지능 수행평가 제출」 › A형·B형 폴더, 엔트리 제출 폴더의 리허설 PDF·파일
- [ ] 학교 계정 시트 「정보수업 제출 기록」: 11월 4일 리허설 줄(9학년 99반)이 남아 있으면 삭제

## 4. 채점 도우미 북마크 · 채점 기준 확인

- [ ] A형·B형 도우미, 엔트리 도우미 주소 북마크 — `웹 앱 주소?action=teacher&key=<선생님 열쇠>`
- [ ] 한 번 열어 「설정」 탭의 배점·채점 기준 확인
  (엔트리 기준은 2026-11-08 다시 보냄, A·B형 기준은 2026-11-04 보낸 그대로.
  기준을 고치면 Claude 에 "채점 기준 보내줘" → `npm run exam-key -- <차시> --send`)

## 5. 시험 날 수업 전 — 시험지 공개 (끝남)

- [x] **2026-11-08 세 시험지 모두 공개함**(A형·B형·엔트리 — 사이트에서 열리는 것 확인). 아래는 다음 시험지를 공개할 때의 순서.

새 시험지는 시험 날 **수업 10분 전쯤** Claude 에 **"A형 공개해줘"** 처럼 말한다(배포에 몇 분 걸림).

Claude 가 하는 일:
1. `.gitignore` 에서 그 시험지 폴더 줄만 지움 — `answers.json`·`rubric.md` 줄은 남김(정답·채점 기준은 계속 비공개)
2. `lesson.json` 의 `status` 를 `live` 로
3. `git status` 로 정답·채점 기준 파일이 안 잡히는지 확인 → commit · push

학생 주소:
- A형 `https://sage810.github.io/info-lesson/ai/exam-a/`
- B형 `https://sage810.github.io/info-lesson/ai/exam-b/`
- 엔트리 `https://sage810.github.io/info-lesson/ai/exam-entry/`

## 6. 시험 중

- 학생이 「PDF로 저장하기」를 누르면 자동 제출된다.
- 「보내지 못했어요」가 뜬 학생은 **PDF 파일을 USB 로 모아 둔다** → 시험 뒤 Claude 에 "PDF 보내줘" (`npm run exam-pdf -- <폴더> --send`).

## 7. 시험 뒤

- 채점 도우미에서 반별로 점수 누르기 → 필요하면 보정 값(n·x·y) 「적용」
- 「결과」 탭에 학년 → 반 → 번호 순으로 총점·보정 총점이 모인다.

---

# 디지털 문화 수행평가 A형·B형 (`digital-culture/exam-a`·`exam-b`, 2026-11-26 정리)

16점(1-1 4 · 1-2 2 · 2 2 · 3 8 — 2026-11-26 밤 배점 바꿈) · 전용 Apps Script `apps-script-digital-exam/` · 시트 「디지털 문화 수행평가 채점」(탭 9개 — 결시·명단은 시트에 둔 수식).

## 1. 시험 전 (끝남 — 2026-11-26 2차 검수 뒤)

- [x] Apps Script 새 버전 배포(주소 그대로) — 연결 확인 `?action=ping` 의 `version` 이 `2026-11-26-digital-pts`
- [x] 채점 기준 보내기 `npm run exam-key -- digital-culture/exam-a --send` · `exam-b --send` — 「설정」 탭 F열이 「정답:」(1-2·3번은 기준 글)으로 시작
- [ ] 채점 도우미 북마크 `웹 앱 주소?action=teacher&key=<선생님 열쇠>` → 한 번 열어 기준·버튼 확인(2번 0~2점 · 3번 0~8점 버튼)
- [x] 자동 채점(Claude) 켜기(선생님 결정 2026-11-26) — 스크립트 속성 `CLAUDE_API_KEY` · 트리거 「자동채점」 · 도우미 「✔ 자동 채점 0명」 확인.
  다시 확인: Claude 에 "자동 채점 켜졌는지 봐줘" → `웹 앱 주소?action=diag&key=<선생님 열쇠>`(속성 이름·글자 수·트리거만 보임, 키 값은 안 보임)
- [ ] 선생님: 정답지 PDF·`rubric.md` 마지막 확인
- [x] 자동 채점 실제 시험(2026-11-26 22:51, A형 1학년 99반 99번 「리허설」) — 1-1 2 · 1-2 2 · 2번 4 · 3번 6 = 14점, 기준대로 채점됨 → 시트 줄(제출·채점 A형·결과·평균·생기부 참고)은 지움
- [ ] 드라이브 「디지털 문화 수행평가 제출」 › `A형` 의 `19999 리허설 디지털 문화 수행평가 A형.pdf` 휴지통으로(커넥터로는 학교 드라이브가 안 보여 선생님이 직접)
- 주의: 「결과」 탭을 지우고 새로 만들면 「결시」 탭 수식이 `#REF!` — 결과 탭은 지우지 말고 둔다.

## 2. 시험 날 수업 전 — 공개 (Claude 에 "디지털 문화 A형 공개해줘")

- [x] **2026-11-26 A형·B형 공개함**(아래 순서대로 — spec·dist 정답 낱말 0개, answers.json·rubric.md 는 계속 비공개).

1. `spec.md` 에 정답 낱말이 없는지 grep(범죄 유형·원칙·능력 이름) — 0개여야 함(폴더째 공개되므로)
2. `.gitignore` 에서 `lessons/digital-culture/exam-a/`(B형은 `exam-b/`) 줄만 지움 — `answers.json`·`rubric.md` 줄은 남김
3. `lesson.json` 의 `status` → `live` · `npm run build` → `dist/pages/digital-culture/exam-*/` 를 정답 낱말로 grep 0개
4. `git status` 로 `answers.json`·`rubric.md` 가 안 잡히는지 확인 · README 「차시 목록」 표 갱신 → commit · push
5. 학생 주소: A형 `https://sage810.github.io/info-lesson/digital-culture/exam-a/` · B형 `https://sage810.github.io/info-lesson/digital-culture/exam-b/`

## 3. 시험 중·뒤

위 인공지능 시험 6·7번과 같다(보내지 못한 학생은 USB → `npm run exam-pdf -- <폴더> --send`).
