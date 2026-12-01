// ③ 랭킹 / 내 정보 화면의 문구 규칙(점수 표기, 승인 상태, 등록한 장소 안내).
// 브라우저와 Node 테스트(node --test) 양쪽에서 불러야 해서 DOM도 다른 모듈도 import하지 않는다.

const STATUS_LABELS = { pending: "승인 대기", approved: "승인", rejected: "반려" };

// 점수는 늘 소수 한 자리로. 값이 없으면 0.0.
export function formatScore(n) {
  return Number(n ?? 0).toFixed(1);
}

// 내 순위 카드: "42.5점 (30.5 + 12.0)" (총점, 찾기 점수 + 등록 점수)
export function scoreBreakdown(row) {
  return `${formatScore(row.score)}점 (${scoreSum(row)})`;
}

// 랭킹 줄의 닉네임 아래: "발견 6 / 등록 1"(발견한 장소 수, 올린 장소 수). 0인 쪽은 뺀다.
export function placeCounts(row) {
  const parts = [];
  if (row.found_count) parts.push(`발견 ${row.found_count}`);
  if (row.upload_count) parts.push(`등록 ${row.upload_count}`);
  return parts.join(" / ");
}

// 랭킹 줄의 총점 아래: "91.0 + 0.0" (찾기 점수 + 등록 점수)
export function scoreSum(row) {
  return `${formatScore(row.find_score)} + ${formatScore(row.upload_score)}`;
}

// 로그인 상태 알림이 왔을 때 계정 자체가 바뀌었는지(로그인·로그아웃·다른 계정).
// 닉네임만 바뀐 같은 계정이면 거짓이라, 랭킹 화면이 목록을 비우지 않고 새 데이터로 바꿔 끼운다.
export function accountChanged(prevUserId, nextUserId) {
  return (prevUserId ?? null) !== (nextUserId ?? null);
}

export function statusLabel(status) {
  return STATUS_LABELS[status] ?? "";
}

// 내가 등록한 장소 한 줄 안내. 승인된 장소만 말한다.
export function uploadedPlaceNote(place) {
  if (place.status !== "approved") return "";
  if (!place.finder_count) return "아직 찾은 사람이 없어요";
  return `${place.finder_count}명이 찾았어요 · +${formatScore(place.upload_score)}점`;
}

// 시상대 = 정렬된 목록의 앞 3명(공동 순위여도 3명만, 칸 안 숫자는 실제 순위). 나머지는 4번째 사람부터 목록.
export function splitPodium(board) {
  return { podium: board.slice(0, 3), rest: board.slice(3) };
}

// 바닥에 고정하는 내 순위 막대. kind: me(내 줄로 가기) / login / nickname / none(막대 없음).
// board: undefined(읽는 중) / null(실패) / 배열.
export function meBar({ ready, user, profile }, board) {
  const none = { kind: "none", text: "" };
  if (ready === false) return none;
  if (!user) return { kind: "login", text: "로그인하면 내 순위가 보여요" };
  if (!profile?.nickname) return { kind: "nickname", text: "닉네임을 정하면 랭킹에 나와요" };
  if (profile.role === "admin") return none;
  const row = Array.isArray(board) ? board.find((r) => r.is_me) : null;
  if (!row) return none;
  return { kind: "me", text: `나는 ${row.rank}위 · ${scoreBreakdown(row)}` };
}
