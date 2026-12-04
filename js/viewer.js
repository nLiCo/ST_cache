// 사진 크게 보기: 검은 바탕 전체 화면에 사진 전체. 두 손가락 확대·끌기, 두 번 톡으로 확대/원래대로.
// 폰의 뒤로 가기로 닫는다: 열 때 기록을 하나 쌓고(주소 해시는 그대로라 hashchange가 안 생긴다) popstate에서 닫는다.
// 확대 라이브러리(Panzoom)는 처음 열 때 불러온다. 못 불러오면 확대 없이 사진만 보인다.
const PANZOOM_URL = "https://cdn.jsdelivr.net/npm/@panzoom/panzoom@4.6.0/dist/panzoom.es.js";
const DOUBLE_TAP_MS = 300;
const DOUBLE_TAP_PX = 30;
const TAP_SLOP_PX = 10;
const ZOOMED_SCALE = 2.5;

let viewerEl, imgEl;
let isOpen = false;
let panzoom = null;
let panzoomModule = null;
let openToken = 0; // 라이브러리를 기다리는 사이 닫히면 늦게 온 결과를 버린다
let down = null;
let lastTap = null;

export function initViewer() {
  viewerEl = document.getElementById("viewer");
  imgEl = document.getElementById("viewer-img");
  document.getElementById("viewer-close").addEventListener("click", () => history.back());
  window.addEventListener("popstate", () => { if (isOpen) hide(); });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && isOpen) history.back(); });
  // Panzoom이 사진 위 pointerdown을 막아(stopPropagation) 버블 단계에서는 못 받으므로 캡처 단계에서 듣는다.
  viewerEl.addEventListener("pointerdown", (e) => { down = { x: e.clientX, y: e.clientY }; }, { capture: true });
  viewerEl.addEventListener("pointerup", onPointerUp);
}

export async function openViewer(src, alt) {
  if (isOpen) return;
  isOpen = true;
  imgEl.src = src;
  imgEl.alt = alt;
  viewerEl.hidden = false;
  history.pushState({ viewer: true }, "");
  const token = ++openToken;
  try {
    panzoomModule ??= (await import(PANZOOM_URL)).default;
  } catch {
    return; // 확대 없이 사진만 보인다
  }
  if (!isOpen || token !== openToken) return;
  panzoom = panzoomModule(imgEl, { maxScale: 5, minScale: 1, contain: "outside" });
  viewerEl.addEventListener("wheel", panzoom.zoomWithWheel);
}

function hide() {
  isOpen = false;
  openToken++;
  if (panzoom) {
    viewerEl.removeEventListener("wheel", panzoom.zoomWithWheel);
    panzoom.destroy(); // 열 때마다 배율 1에서 시작한다
    panzoom = null;
  }
  viewerEl.hidden = true;
  imgEl.removeAttribute("src");
  lastTap = null;
}

// 두 번 톡: 1배 ↔ 2.5배. 끌다 놓은 것은 톡으로 세지 않는다.
function onPointerUp(e) {
  if (!panzoom || !down || e.target.closest("#viewer-close")) return;
  const moved = Math.hypot(e.clientX - down.x, e.clientY - down.y) > TAP_SLOP_PX;
  down = null;
  if (moved) { lastTap = null; return; }
  const now = e.timeStamp;
  const isDouble = lastTap && now - lastTap.t < DOUBLE_TAP_MS
    && Math.hypot(e.clientX - lastTap.x, e.clientY - lastTap.y) < DOUBLE_TAP_PX;
  if (!isDouble) { lastTap = { t: now, x: e.clientX, y: e.clientY }; return; }
  lastTap = null;
  if (panzoom.getScale() > 1.05) panzoom.reset({ animate: true });
  else panzoom.zoomToPoint(ZOOMED_SCALE, { clientX: e.clientX, clientY: e.clientY }, { animate: true });
}
