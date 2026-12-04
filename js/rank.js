// ③ 랭킹 / 내 정보 화면. 랭킹은 로그인 없이 보고, 로그인하면 내 순위·찾은 장소·올린 장소도 보인다.
// 문구 규칙은 rank-rules.js에 있다. 화면에 들어올 때마다 leaderboard(와 my_places)를 다시 읽는다.
import { supabase, photoUrl } from "./supabase.js";
import { getAuth, onAuthChange, signIn, openNicknameDialog } from "./auth.js";
import { onPlacesChange } from "./explore.js";
import { placeHash } from "./routes.js";
import { escapeHtml } from "./ui.js";
import { formatScore, statusLabel, uploadedPlaceNote, placeCounts, scoreSum, accountChanged, splitPodium, meBar } from "./rank-rules.js";

const section = document.getElementById("rank");
const bar = document.getElementById("rank-bar");

let visible = false;
let places = [];          // public_places 행(내가 찾은 장소를 거르려고)
let board = undefined;    // undefined: 읽는 중 / null: 실패 / 배열: leaderboard 행
let mine = undefined;     // my_places도 같은 규칙
let boardRequest = 0;     // 늦게 온 응답이 새 응답을 덮어쓰지 않게 하는 번호
let mineRequest = 0;
let savedScroll = 0;      // 숨기기 전 스크롤 위치
let restoring = false;    // 다시 보일 때 데이터가 그려지면 스크롤을 되돌린다
let lastUserId = null;    // 마지막으로 본 로그인 계정(계정이 바뀌었는지 가르려고)

export function initRank() {
  section.addEventListener("click", onClick);
  bar.addEventListener("click", onBarClick);
  onPlacesChange((list) => {
    places = list;
    if (visible) render();
  });
  onAuthChange(({ user }) => {
    const userId = user?.id ?? null;
    // 계정이 바뀌면 다른 계정의 데이터가 잠깐이라도 보이지 않게 비운다.
    // 닉네임만 바뀐 경우(같은 계정)는 목록을 둔 채 다시 불러와 바꿔 끼운다(깜빡임·스크롤 튐 방지).
    if (accountChanged(lastUserId, userId)) {
      board = undefined;
      mine = undefined;
    }
    lastUserId = userId;
    if (visible) reload();
  });
}

export function setRankVisible(next) {
  if (visible && !next) savedScroll = section.scrollTop; // hidden이 되면 0으로 잘리므로 먼저 기억
  section.hidden = !next;
  visible = next;
  renderBar();
  if (next) {
    restoring = true;
    reload();
  }
}

function reload() {
  loadBoard();
  loadMine();
  render();
}

async function loadBoard() {
  const request = ++boardRequest;
  if (board === null) board = undefined; // 실패 뒤 다시 시도: 불러오는 중으로. 이전 목록이 있으면 그대로 둔다
  const { data, error } = await supabase.from("leaderboard").select("*").order("rank").order("nickname");
  if (request !== boardRequest) return;
  board = error ? null : data;
  restoring = false;
  render();
}

async function loadMine() {
  const request = ++mineRequest;
  if (!getAuth().user) { mine = undefined; return; }
  if (mine === null) mine = undefined;
  const { data, error } = await supabase.from("my_places").select("*").order("created_at", { ascending: false });
  if (request !== mineRequest) return;
  mine = error ? null : data;
  render();
}

// 바닥 막대: 내 순위면 내 줄로 가서 잠깐 강조하고(화면이 안 움직여도 어디인지 보이게), 로그인·닉네임이 필요하면 그 창을 연다.
function onBarClick() {
  const kind = bar.dataset.kind;
  if (kind === "login") signIn();
  else if (kind === "nickname") openNicknameDialog();
  else if (kind === "me") showMe();
}

function showMe() {
  const me = section.querySelector("[data-me]");
  if (!me) return;
  me.scrollIntoView({ block: "center", behavior: "smooth" });
  me.classList.remove("flash");
  void me.offsetWidth; // 이어서 다시 눌러도 강조가 처음부터 다시 돌게
  me.classList.add("flash");
  me.addEventListener("animationend", () => me.classList.remove("flash"), { once: true });
}

function onClick(e) {
  const action = e.target.closest("[data-action]")?.dataset.action;
  if (action === "retry-board") { loadBoard(); render(); }
  else if (action === "retry-mine") { loadMine(); render(); }
}

// ---------- 그리기 ----------

function render() {
  if (!visible) return;
  const auth = getAuth();
  const isAdmin = auth.ready && auth.user && auth.profile?.nickname && auth.profile.role === "admin";
  const parts = ["<h2>랭킹</h2>"];
  if (isAdmin) parts.push('<p class="rank-note">관리자 계정은 랭킹에 나오지 않아요</p>');
  parts.push(renderBoard());
  if (auth.user) parts.push(renderFound(), renderUploaded());
  section.innerHTML = parts.join("");
  renderBar();
  if (restoring && board !== undefined) section.scrollTop = savedScroll;
}

function renderBar() {
  const info = meBar(getAuth(), board);
  bar.hidden = !visible || info.kind === "none";
  bar.dataset.kind = info.kind;
  bar.textContent = info.text;
  section.classList.toggle("has-bar", !bar.hidden); // 목록 끝이 막대에 가리지 않게 아래 여백을 둔다
}

function failure(message, action) {
  return `<div class="rank-fail"><p>${message}</p><button type="button" data-action="${action}">다시 시도</button></div>`;
}

function renderBoard() {
  if (board === undefined) return '<p class="rank-note">불러오는 중이에요</p>';
  if (board === null) return failure("랭킹을 불러오지 못했어요", "retry-board");
  if (board.length === 0) return '<p class="rank-note">아직 랭킹에 오른 사람이 없어요</p>';
  const { podium, rest } = splitPodium(board);
  return renderPodium(podium) + (rest.length ? `<ol class="rank-list">${rest.map(renderRow).join("")}</ol>` : "");
}

// 1~3위 시상대. 가운데가 1등, 왼쪽이 2번째, 오른쪽이 3번째(자리는 CSS가 정한다). 칸 안 숫자는 실제 순위.
function renderPodium(podium) {
  const cells = podium.map((r, i) => `
    <div class="pod pod-${i + 1}${r.is_me ? " me" : ""}"${r.is_me ? " data-me" : ""}>
      <span class="pod-rank">${escapeHtml(r.rank)}</span>
      <span class="pod-nick">${escapeHtml(r.nickname)}</span>
      <span class="pod-score">${formatScore(r.score)}점</span>
    </div>`).join("");
  return `<div class="podium">${cells}</div>`;
}

function renderRow(r) {
  return `
    <li class="rank-row${r.is_me ? " me" : ""}"${r.is_me ? " data-me" : ""}>
      <span class="pos">${escapeHtml(r.rank)}</span>
      <span class="who">
        <span class="nick">${escapeHtml(r.nickname)}</span>
        ${placeCounts(r) ? `<small>${escapeHtml(placeCounts(r))}</small>` : ""}
      </span>
      <span class="pts">${formatScore(r.score)}점<small>${escapeHtml(scoreSum(r))}</small></span>
    </li>`;
}

function thumb(path) {
  return `<img src="${escapeHtml(photoUrl(path))}" alt="" loading="lazy">`;
}

function renderFound() {
  const found = places.filter((p) => p.found && !p.mine);
  const body = found.length === 0
    ? '<p class="rank-note">아직 찾은 장소가 없어요</p>'
    : `<div class="rank-places">${found.map((p) => `
        <a class="rank-place" href="${escapeHtml(placeHash(p.id))}">${thumb(p.photo_path)}<span>${escapeHtml(p.name)}</span></a>`).join("")}</div>`;
  return `<h3>내가 찾은 장소</h3>${body}`;
}

function renderUploaded() {
  let body;
  if (mine === undefined) body = '<p class="rank-note">불러오는 중이에요</p>';
  else if (mine === null) body = failure("올린 장소를 불러오지 못했어요", "retry-mine");
  else if (mine.length === 0) body = '<p class="rank-note">아직 올린 장소가 없어요 <a href="#upload">장소 올리러 가기</a></p>';
  else {
    body = `<div class="rank-places">${mine.map((p) => {
      const note = uploadedPlaceNote(p);
      const inner = `${thumb(p.photo_path)}<span>${escapeHtml(p.name)}</span>`
        + `<em class="${escapeHtml(p.status)}">${escapeHtml(statusLabel(p.status))}</em>`
        + (note ? `<small>${escapeHtml(note)}</small>` : "");
      return p.status === "approved"
        ? `<a class="rank-place" href="${escapeHtml(placeHash(p.id))}">${inner}</a>`
        : `<div class="rank-place">${inner}</div>`;
    }).join("")}</div>`;
  }
  return `<h3>내가 올린 장소</h3>${body}`;
}
