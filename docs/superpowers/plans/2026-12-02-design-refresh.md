# 디자인 다듬기 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 사이트 전체에 색·글꼴·아이콘 규칙을 입히고, 격자 거르기·상세 A 배치·사진 크게 보기·찾은 순간 연출·등록 B·랭킹 시상대·PC 500px 패널을 만든다.

**Architecture:** 모든 값은 `style.css`의 `:root` 변수로 모으고, 아이콘은 `index.html` 안 SVG `<symbol>`을 `<use>`로 쓴다. 판단(거르기, 시상대 나누기, 바닥 막대 문구)은 import 없는 파일에 두어 Node로 테스트하고, 화면은 headless Chrome 스크린샷(390×844, 1440×900)으로 확인한다. 화면 흐름·주소·DB는 바꾸지 않는다.

**Tech Stack:** 순수 HTML/CSS/JS(ES 모듈), Leaflet 1.9.4, Supabase JS 2.119.0, SUIT 2.0.5 가변 글꼴(직접 올림), `@panzoom/panzoom@4.6.0`(CDN `https://cdn.jsdelivr.net/npm/@panzoom/panzoom@4.6.0/dist/panzoom.es.js`), 테스트 `node --test "tests/*.test.mjs"`.

**Spec:** `docs/superpowers/specs/2026-12-02-design-refresh-design.md` (임시 기록 `.superpowers/design-decisions-2026-12-01.md`도 참고)

## Global Constraints

- 색: 남색 `#0E2B4E`, 연한 남색 `#E3ECF7`, 금색(선·작은 것) `#FFC21A`, 금색(넓은 면) `#FFCD45`, 힌트 바탕/글자 `#FFF5DC`/`#7A5600`, 글자 `#16202E`, 보조 글자 `#6B7581`, 꺼진 아이콘 `#8A939E`, 구분선 `#E6EAE7`, 바탕 `#FFFFFF`. **금색은 발견에만**(테두리·별 배지·별 도장·지도 찾은 곳·진행도 별·발견 띠). 금색 원 안의 별은 남색.
- 위치 점: 기다림 `#E08A00`, 준비 `#2E9E5B`.
- 글꼴 SUIT 가변(`fonts/SUIT-Variable.woff2`, 사이트에 직접, `font-display: swap`, `fonts/OFL.txt` 함께). 크기 12/14/16/18/22px, 굵기 500/700/800.
- 간격 4의 배수. 모서리 8(작은 것)/12(카드·사진)/14(버튼)/999(알약). 막대 그림자 `0 1px 4px rgba(14,43,78,.10)`(아래 막대는 `0 -1px 4px …`). 위아래 막대 바탕 흰색.
- 누르는 곳: 상단 버튼·← ·거르기 40px 이상, 확인·등록 버튼 50px, 아래 탭 58px.
- 아이콘: 이모지 대신 SVG. 강조 = 남색 채운 아이콘 + 연한 남색 알약 바탕, 꺼진 탭 = `#8A939E` 선 + `#6B7581` 글자. 장식 아이콘 `aria-hidden="true"`.
- 사용자가 정한 문구는 그대로. 새 문구는 스펙에 적힌 것만: 거르기 "미발견 n / 발견 n / 전체 n", 빈 미발견 "모든 장소를 발견했어요! 새 장소가 올라오면 여기에 나와요", 빈 발견 "아직 발견한 장소가 없어요", 상세 상태 줄 "발견한 장소"/"내가 올린 장소", 발견 띠 "발견했어요!", 바닥 막대 "나는 n위 · X점 (A + B)".
- 화면 흐름·주소·DB·판정 바꾸지 않음. 빌드 도구 없음. 커밋은 Conventional Commits 한국어 + `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.

## Review Focus

1. 사진 크게 보기를 연 채 폰의 뒤로 가기 → 보기만 닫히고 상세는 그대로. 한 번 더 뒤로 가기 → 격자. (Task 4 확인 단계)
2. 찾은 순간 연출은 방금 찾았을 때 한 번만. 같은 장소를 다시 열면 연출 없음. 움직임 줄이기 설정이면 바로 마지막 모습. (Task 5 확인 단계)
3. 로그인 상태가 바뀌면 거르기 개수가 새 목록으로 바뀌고, 마지막 미발견 장소를 찾은 뒤 미발견이 비면 안내 문구. (Task 3 테스트 + 확인)
4. 12자 닉네임: 상단 바·시상대·목록에서 칸 밖으로 넘치지 않음. (Task 1·6 확인 단계)
5. 작은 폰(360×640)에서 등록 화면 아래 고정 버튼이 이름 칸·"더 적기"를 가리지 않음, 랭킹 바닥 막대가 목록 끝을 가리지 않음. (Task 6·7 확인 단계)

---

### Task 1: 규칙(토큰)·글꼴·상단 바·PC 패널 너비

**Files:**
- Create: `fonts/SUIT-Variable.woff2`(`https://cdn.jsdelivr.net/gh/sun-typeface/SUIT@2.0.5/fonts/variable/woff2/SUIT-Variable.woff2`, 624,536바이트), `fonts/OFL.txt`(같은 저장소 `/LICENSE`)
- Modify: `style.css`(맨 위 `@font-face`와 `:root` 변수, 이후 모든 색·모서리·그림자·글꼴을 변수로; `#topbar` 흰 바탕+그림자, `#tabs` 그림자; PC `#photos` 너비 `var(--panel-w)`·`#map` `right: var(--panel-w)`, `--panel-w: clamp(380px, 35vw, 500px)`), `js/explore.js` `renderProgress`(진행도 마크업), `js/main.js`(계정 영역: 닉네임 말줄임 클래스)

**Interfaces:**
- Produces: CSS 변수 이름(다른 태스크가 씀): `--navy --navy-soft --gold --gold-band --hint-bg --hint-ink --ink --muted --icon-off --line --bg --dot-wait --dot-ok --r-sm(8px) --r-md(12px) --r-btn(14px) --shadow-bar --panel-w`.
- 진행도 마크업: `#progress` 안에 `<span class="prog-star">(별 아이콘)</span><span>n / 전체</span>`, 접근성 이름 `aria-label="찾은 장소 n / 전체"`. 별 아이콘은 Task 2 전에는 글자 ★로 두고 Task 2에서 SVG로 바꾼다.

- [ ] **Step 1: 글꼴 파일 받기** — `curl -L`로 두 파일 저장. 확인: woff2 크기 624536.
- [ ] **Step 2: 구현** — 위 Files 대로. 지금 `style.css`의 하드코딩 색(#1f3b2d 계열 초록, #e0a526, #f3f1ea, #fff4e0 등)이 남지 않게 모두 변수로.
- [ ] **Step 3: 확인** — 로컬 서버 + headless 390×844·1440×900 스크린샷: 격자·상세·지도·등록·랭킹이 깨지지 않고 SUIT로 보임(`document.fonts.check('16px "SUIT Variable"')` true), 12자 닉네임(`김치전사조용준이에요자`를 계정 영역에 넣어)이 한 줄 말줄임, PC 패널 너비 1440에서 500px·1000에서 380px. `grep -nE "#1f3b2d|#e0a526|#f3f1ea|#fff4e0" style.css` → 없음. `node --test "tests/*.test.mjs"` pass.
- [ ] **Step 4: 커밋** — `feat: 색·글꼴·모서리 규칙을 변수로 모으고 SUIT 글꼴 직접 올리기`

### Task 2: 아이콘 한 벌

**Files:**
- Modify: `index.html`(body 맨 앞에 숨긴 `<svg>` 안 `<symbol id="i-photos|i-photos-fill|i-map|i-map-fill|i-upload|i-upload-fill|i-rank|i-rank-fill|i-back|i-bulb|i-pin|i-star|i-camera|i-chev|i-expand|i-close">`; 아래 탭과 PC 메뉴의 이모지를 아이콘으로), `js/explore.js`(격자 별 배지, 상세 힌트·확인 버튼, 지도 마커), `js/upload.js`(카메라), `style.css`(탭 알약·채움 전환)

**Interfaces:**
- Produces: `js/ui.js`에 `icon(name: string, cls = "") -> string` — `<svg class="ic ${cls}" aria-hidden="true"><use href="#i-${name}"/></svg>`. 다른 태스크는 이 함수로 아이콘을 넣는다.
- 아래 탭: 각 링크에 선 아이콘과 채운 아이콘을 둘 다 넣고, `aria-current="page"`일 때 CSS로 채운 쪽을 보인다(JS 변경 없음).

- [ ] **Step 1: 구현** (지도 찾은 곳 마커 = 금색 동그라미 + 흰 테두리 + 남색 별)
- [ ] **Step 2: 확인** — `grep -nP "[📷🗺➕🏆💡📍]" index.html js/*.js` → 없음(★ 글자도 아이콘으로). 스크린샷: 탭 4개 아이콘·지금 탭 채움+알약, 상세 힌트·확인 버튼 아이콘, 지도 별, 진행도 별. 테스트 pass.
- [ ] **Step 3: 커밋** — `feat: 이모지를 같은 모양의 아이콘 한 벌로 바꾸기`

### Task 3: 사진 격자 거르기

**Files:**
- Create: `js/explore-rules.js`, `tests/explore-rules.test.mjs`
- Modify: `js/explore.js`(`renderGrid`에 거르기 줄과 빈 안내), `index.html`(격자 위 `<div id="grid-filter" role="group" aria-label="장소 거르기">`), `style.css`

**Interfaces:**
- Produces (`explore-rules.js`, import 없음):
  - `export const FILTERS = ["unfound", "found", "all"]`
  - `filterPlaces(places, filter) -> places[]` — unfound: `!found && !mine`, found: `found`, all: 전부(순서 유지).
  - `filterCounts(places) -> { unfound, found, all }`
  - `emptyMessage(filter) -> string` — unfound: "모든 장소를 발견했어요! 새 장소가 올라오면 여기에 나와요", found: "아직 발견한 장소가 없어요", all: "아직 올라온 장소가 없어요".
- 거르기 버튼 라벨: `미발견 ${n}` / `발견 ${n}` / `전체 ${n}`, 현재 버튼 `aria-pressed="true"`. 기본 `unfound`, 모듈 변수로 기억(새로 열면 기본).

- [ ] **Step 1: 실패하는 테스트**

```js
const P = [
  { id: "a", found: false, mine: false },
  { id: "b", found: true, mine: false },
  { id: "c", found: false, mine: true },
];
test("filterPlaces", () => {
  assert.deepEqual(filterPlaces(P, "unfound").map((p) => p.id), ["a"]);
  assert.deepEqual(filterPlaces(P, "found").map((p) => p.id), ["b"]);
  assert.deepEqual(filterPlaces(P, "all").map((p) => p.id), ["a", "b", "c"]);
});
test("filterCounts", () => assert.deepEqual(filterCounts(P), { unfound: 1, found: 1, all: 3 }));
test("로그인 전에는 미발견 = 전체", () => {
  const anon = [{ id: "a", found: false, mine: false }, { id: "b", found: false, mine: false }];
  assert.deepEqual(filterCounts(anon), { unfound: 2, found: 0, all: 2 });
});
test("emptyMessage", () => {
  assert.equal(emptyMessage("unfound"), "모든 장소를 발견했어요! 새 장소가 올라오면 여기에 나와요");
  assert.equal(emptyMessage("found"), "아직 발견한 장소가 없어요");
});
```

- [ ] **Step 2: 실패 확인** — `node --test "tests/*.test.mjs"` → 모듈 없음
- [ ] **Step 3: 구현**
- [ ] **Step 4: 통과 확인** — 전부 pass
- [ ] **Step 5: 화면 확인** — 390·1440: 기본 미발견(로그인 전이면 전부), 버튼으로 바뀜, 상세 갔다 와도 선택 유지, 버튼 높이 40px 이상.
- [ ] **Step 6: 커밋** — `feat: 사진 격자에 미발견·발견·전체 거르기 추가`

### Task 4: 사진 상세 A 배치 + 사진 크게 보기

**Files:**
- Create: `js/viewer.js`
- Modify: `index.html`(`<div id="viewer" hidden>` 안 `<img id="viewer-img">`, 닫기 버튼), `js/explore.js`(`renderDetail` 마크업: 사진 칸 + 확대 아이콘 버튼, 힌트·올린 사람 한 줄, 찾은·내 장소는 아래 자리에 상태 줄 "발견한 장소"/"내가 올린 장소"(연한 남색, 금색·별 없음)), `style.css`

**Interfaces:**
- Produces (`viewer.js`): `initViewer() -> void`, `openViewer(src: string, alt: string) -> void`. 열 때 `history.pushState({ viewer: true }, "")`(주소 해시는 그대로라 `hashchange`가 안 생긴다), `popstate`에서 닫는다. ✕ 버튼은 `history.back()`. Panzoom: `maxScale: 5`, 두 번 톡(dblclick/touch 두 번)으로 1 ↔ 2.5배. 열릴 때 배율 1로.
- `main.js`에서 `initViewer()` 호출. `explore.js` 상세의 사진·확대 버튼 클릭 → `openViewer`.
- 사진 칸: `object-fit: cover`, 모서리 12px, 높이 `min(48vh, 420px)`. 보기 안 사진: `object-fit: contain`, 검은 바탕, 화면 전체(PC 포함, z-index는 막대 위).

- [ ] **Step 1: 구현**
- [ ] **Step 2: 확인** — 390·1440 headless: 사진 누르면 보기 열림(사진 전체 보임), `history.back()` → 보기만 닫히고 `location.hash`는 그대로 `#place/…`, 다시 `history.back()` → 격자. ✕ 버튼도 같은 결과. 찾은 장소·내 장소 상세의 상태 줄(로그인 필요 부분은 상세 렌더 함수를 가짜 장소로 불러 확인하거나 사용자 확인으로 남김). 콘솔 오류 없음. 테스트 pass.
- [ ] **Step 3: 커밋** — `feat: 사진 상세를 카드형으로 다듬고 사진을 눌러 크게 보기 추가`

### Task 5: 찾은 순간 연출

**Files:**
- Modify: `js/explore.js`(`onDetailClick`에서 결과가 `found`면 `justFoundId = place.id`, 토스트 삭제; `renderDetail`이 `justFoundId === place.id`면 연출 클래스 `just-found`와 발견 띠를 넣고 `justFoundId = null`), `style.css`(키프레임, `@media (prefers-reduced-motion: reduce)`에서 애니메이션 끔)

**Interfaces:**
- 연출 순서(합쳐 약 1.2초): 사진 칸 금색 테두리 4px 감김(0.2s~) → 별 도장(금색 원 44px, 남색 별) 날아와 찍힘(0.3s~, 튀는 곡선) → 제목 "???"가 장소 이름으로(0.6s~) → "발견했어요!" 띠 `--gold-band`(0.9s~) → 이야기(1.1s~).
- 이미 찾은 장소를 다시 열면: 금색 테두리 + 작은 별 도장, 띠·애니메이션 없음.

- [ ] **Step 1: 구현**
- [ ] **Step 2: 확인** — headless에서 `renderDetail`을 찾은 상태 가짜 장소 + `justFoundId`로 그려 스크린샷(연출 끝 모습), 다시 그리면 클래스 없음. `Emulation.setEmulatedMedia`로 reduced-motion 켜고 애니메이션 길이 0 확인(`getComputedStyle(el).animationName === "none"` 또는 길이 0s). "찾았어요!" 토스트 문자열이 코드에 없음(`grep`). 실제 찾기 연출은 사용자 폰 확인.
- [ ] **Step 3: 커밋** — `feat: 찾은 순간 금색 테두리·별 도장·발견 띠 연출`

### Task 6: 랭킹 시상대 + 바닥 고정 막대

**Files:**
- Modify: `js/rank-rules.js`, `tests/rank-rules.test.mjs`, `js/rank.js`(위쪽 내 순위 카드 `renderMe` 삭제 → 시상대 + 목록 + 바닥 막대; 관리자 안내는 시상대 위 작은 글), `style.css`

**Interfaces:**
- Produces (`rank-rules.js`):
  - `splitPodium(board) -> { podium: rows (앞 최대 3명, 시상대 칸 순서 [2위자리, 1위자리, 3위자리]로 바꾸지 말고 원래 순서), rest: rows }`
  - `meBar({ user, profile }, board) -> { kind: "me" | "login" | "nickname" | "none", text: string }` — 비로그인 `login` "로그인하면 내 순위가 보여요"; 닉네임 없음 `nickname` "닉네임을 정하면 랭킹에 나와요"; 관리자 `none` ""; `is_me` 줄 있으면 `me` `나는 ${rank}위 · ${scoreBreakdown(row)}`; 그 밖 `none`.
- 시상대 그리기는 CSS로 가운데 1등(높게), 왼쪽 2번째, 오른쪽 3번째. 색: 1번째 칸 `--navy` 바탕 흰 글자, 2번째 `--navy-soft`, 3번째 `#F4F6F8`. 칸 안 닉네임 말줄임, 점수는 칸 안에서 줄바꿈 없이(넘치면 글자 크기 14→12).
- 바닥 막대: 아래 탭 바로 위에 고정, `me`면 누르면 내 줄로 `scrollIntoView({block:"center"})`, `login`/`nickname`은 각각 로그인·닉네임 창. 랭킹 화면 아래 여백 = 막대 높이 + 12px.

- [ ] **Step 1: 실패하는 테스트**

```js
const row = (rank, nick, me = false) => ({ rank, nickname: nick, score: 10, find_score: 10, upload_score: 0, is_me: me });
test("splitPodium", () => {
  assert.deepEqual(splitPodium([]), { podium: [], rest: [] });
  assert.equal(splitPodium([row(1, "a"), row(2, "b")]).podium.length, 2);
  const s = splitPodium([row(1, "a"), row(1, "b"), row(1, "c"), row(1, "d")]);
  assert.deepEqual(s.podium.map((r) => r.nickname), ["a", "b", "c"]);
  assert.deepEqual(s.rest.map((r) => r.nickname), ["d"]);
});
test("meBar", () => {
  const board = [row(1, "a"), row(2, "나", true)];
  assert.deepEqual(meBar({ user: null, profile: null }, board), { kind: "login", text: "로그인하면 내 순위가 보여요" });
  assert.deepEqual(meBar({ user: {}, profile: { nickname: null } }, board), { kind: "nickname", text: "닉네임을 정하면 랭킹에 나와요" });
  assert.equal(meBar({ user: {}, profile: { nickname: "x", role: "admin" } }, board).kind, "none");
  assert.deepEqual(meBar({ user: {}, profile: { nickname: "나", role: "user" } }, board), { kind: "me", text: "나는 2위 · 10.0점 (10.0 + 0.0)" });
});
```

- [ ] **Step 2: 실패 확인**
- [ ] **Step 3: 구현**
- [ ] **Step 4: 통과 확인**
- [ ] **Step 5: 화면 확인** — 390·360×640·1440 로그인 전: 시상대(실제 5명 → 3명 + 목록 2명), 바닥 막대 "로그인하면…", 목록 끝이 막대에 가리지 않음, 12자 닉네임을 넣은 가짜 board로 시상대 칸 넘침 없음.
- [ ] **Step 6: 커밋** — `feat: 랭킹에 1~3위 시상대와 내 순위 바닥 막대`

### Task 7: 등록 화면 B 배치

**Files:**
- Modify: `index.html`(등록 폼: 제목 → 점선 큰 칸 `<button id="upload-camera" class="shot">` 안에 카메라 아이콘·"사진 찍기"·`#upload-accuracy`(점+문구) → 찍은 뒤 같은 자리에 `#upload-photo`(미리보기 cover, "위치 고정됨 ±n m", "다시 찍기" 버튼) → 안내 글(지금 문구) → 이름 → 접힌 "더 적기" → 오류 → 등록 버튼(아래 고정)), `js/upload.js`(점 상태 클래스 `wait`/`ok`, 사진 있으면 점선 칸 숨기고 미리보기 보이기, "다시 찍기" = 기존 카메라 열기), `style.css`
- 기존 id(`upload-camera`, `upload-file`, `upload-photo`, `upload-preview`, `upload-pinned`, `upload-accuracy`, `upload-wait`, `upload-submit`, 입력 id)는 그대로 둔다.

- [ ] **Step 1: 구현**
- [ ] **Step 2: 확인** — `?mock=1` 390·360×640: 로그인 전 안내 그대로; 폼을 억지로 열어 위치 없음/부정확(주황 점)/준비(초록 점) 표시, 지난번 방식(`DOM.setFileInputFiles`, 방금 만든 사진)으로 사진 넣으면 미리보기·"다시 찍기", 등록 버튼이 이름 칸·"더 적기"를 가리지 않음(요소 사각형 겹침 계산). `tests/upload-rules` 포함 테스트 pass.
- [ ] **Step 3: 커밋** — `feat: 등록 화면을 사진 찍기 칸 중심으로 다듬기`

### Task 8: 문서와 마무리 확인

**Files:**
- Modify: `README.md`(노는 법: 거르기·사진 크게 보기·찾은 순간, 개인정보: 글꼴을 사이트에서 직접 받음), `SPEC.md`(화면 절, 파일 구조에 `explore-rules.js`·`viewer.js`·`fonts/`, 기술 스택에 Panzoom·SUIT)

- [ ] **Step 1: 고치기**
- [ ] **Step 2: 전체 스크린샷 한 벌**(390·1440: 격자 세 거르기, 상세, 크게 보기, 지도, 등록, 랭킹) 확인, 테스트 pass
- [ ] **Step 3: 커밋** — `docs: README와 SPEC에 새 디자인 반영`
