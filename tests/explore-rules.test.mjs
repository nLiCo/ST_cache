import test from "node:test";
import assert from "node:assert/strict";
import { FILTERS, filterPlaces, filterCounts, emptyMessage } from "../js/explore-rules.js";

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

test("마지막 미발견 장소를 찾으면 미발견이 비고 안내 문구가 나온다", () => {
  const after = [{ id: "a", found: true, mine: false }];
  assert.deepEqual(filterPlaces(after, "unfound"), []);
  assert.equal(emptyMessage("unfound"), "모든 장소를 발견했어요! 새 장소가 올라오면 여기에 나와요");
});

test("emptyMessage", () => {
  assert.equal(emptyMessage("unfound"), "모든 장소를 발견했어요! 새 장소가 올라오면 여기에 나와요");
  assert.equal(emptyMessage("found"), "아직 발견한 장소가 없어요");
  assert.equal(emptyMessage("all"), "아직 올라온 장소가 없어요");
});

test("FILTERS 순서: 미발견이 기본(첫째)", () => assert.deepEqual(FILTERS, ["unfound", "found", "all"]));
