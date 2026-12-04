// ① 사진 격자 거르기 규칙. 브라우저와 Node 테스트(node --test) 양쪽에서 불러야 해서 아무것도 import하지 않는다.
// 미발견 = 내가 찾지도 올리지도 않은 장소, 발견 = 내가 찾은 장소, 등록 = 내가 올린 장소(public_places라 승인된 것만), 전체 = 전부.

export const FILTERS = ["unfound", "found", "mine", "all"];

export function filterPlaces(places, filter) {
  if (filter === "unfound") return places.filter((p) => !p.found && !p.mine);
  if (filter === "found") return places.filter((p) => p.found);
  if (filter === "mine") return places.filter((p) => p.mine);
  return places.slice();
}

export function filterCounts(places) {
  return {
    unfound: filterPlaces(places, "unfound").length,
    found: filterPlaces(places, "found").length,
    mine: filterPlaces(places, "mine").length,
    all: places.length,
  };
}

export function emptyMessage(filter) {
  if (filter === "unfound") return "모든 장소를 발견했어요! 새 장소가 올라오면 여기에 나와요";
  if (filter === "found") return "아직 발견한 장소가 없어요";
  if (filter === "mine") return "아직 공개된 내 장소가 없어요";
  return "아직 올라온 장소가 없어요";
}
