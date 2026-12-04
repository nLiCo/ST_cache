// 랭킹 문구 규칙 테스트. 실행: node --test "tests/*.test.mjs"
import { test } from "node:test";
import assert from "node:assert/strict";
import { formatScore, scoreBreakdown, statusLabel, uploadedPlaceNote, placeCounts, scoreSum, accountChanged, splitPodium, meBar } from "../js/rank-rules.js";

test("accountChanged: 계정이 바뀔 때만 참(닉네임만 바뀌면 거짓)", () => {
  assert.equal(accountChanged("u1", "u1"), false); // 닉네임 정하기 등 같은 계정
  assert.equal(accountChanged(null, null), false); // 비로그인 그대로
  assert.equal(accountChanged("u1", null), true);  // 로그아웃
  assert.equal(accountChanged(null, "u1"), true);  // 로그인
  assert.equal(accountChanged("u1", "u2"), true);  // 다른 계정
});

test("placeCounts: 발견한 곳과 올린 곳 수, 0은 뺀다", () => {
  assert.equal(placeCounts({ found_count: 6, upload_count: 1 }), "발견 6 / 등록 1");
  assert.equal(placeCounts({ found_count: 7, upload_count: 0 }), "발견 7");
  assert.equal(placeCounts({ found_count: 0, upload_count: 2 }), "등록 2");
  assert.equal(placeCounts({ found_count: 3 }), "발견 3");
  assert.equal(placeCounts({ found_count: 0, upload_count: 0 }), "");
});

test("scoreSum: 찾기 점수 + 등록 점수", () => {
  assert.equal(scoreSum({ find_score: 91, upload_score: 0 }), "91.0 + 0.0");
  assert.equal(scoreSum({ find_score: 30.5, upload_score: 12 }), "30.5 + 12.0");
});

test("formatScore", () => {
  assert.equal(formatScore(42.5), "42.5");
  assert.equal(formatScore(12), "12.0");
  assert.equal(formatScore(null), "0.0");
  assert.equal(formatScore(undefined), "0.0");
});

test("scoreBreakdown", () => {
  assert.equal(scoreBreakdown({ score: 42.5, find_score: 30.5, upload_score: 12 }), "42.5점 (30.5 + 12.0)");
});

test("statusLabel", () => {
  assert.equal(statusLabel("pending"), "승인 대기");
  assert.equal(statusLabel("approved"), "승인");
  assert.equal(statusLabel("rejected"), "반려");
});

test("uploadedPlaceNote", () => {
  assert.equal(uploadedPlaceNote({ status: "approved", finder_count: 0, upload_score: 0 }), "아직 찾은 사람이 없어요");
  assert.equal(uploadedPlaceNote({ status: "approved", finder_count: 3, upload_score: 9.8 }), "3명이 찾았어요 · +9.8점");
  assert.equal(uploadedPlaceNote({ status: "pending", finder_count: 0, upload_score: 0 }), "");
});

const row = (rank, nick, me = false) => ({ rank, nickname: nick, score: 10, find_score: 10, upload_score: 0, is_me: me });

test("splitPodium: 앞 3명은 시상대, 나머지는 목록", () => {
  assert.deepEqual(splitPodium([]), { podium: [], rest: [] });
  assert.equal(splitPodium([row(1, "a"), row(2, "b")]).podium.length, 2);
  const s = splitPodium([row(1, "a"), row(1, "b"), row(1, "c"), row(1, "d")]);
  assert.deepEqual(s.podium.map((r) => r.nickname), ["a", "b", "c"]);
  assert.deepEqual(s.rest.map((r) => r.nickname), ["d"]);
});

test("meBar: 로그인·닉네임·관리자·내 순위", () => {
  const board = [row(1, "a"), row(2, "나", true)];
  assert.deepEqual(meBar({ user: null, profile: null }, board), { kind: "login", text: "로그인하면 내 순위가 보여요" });
  assert.deepEqual(meBar({ user: {}, profile: { nickname: null } }, board), { kind: "nickname", text: "닉네임을 정하면 랭킹에 나와요" });
  assert.equal(meBar({ user: {}, profile: { nickname: "x", role: "admin" } }, board).kind, "none");
  assert.deepEqual(meBar({ user: {}, profile: { nickname: "나", role: "user" } }, board), { kind: "me", text: "나는 2위 · 10.0점 (10.0 + 0.0)" });
});

test("meBar: 아직 읽는 중이거나 내 줄이 없으면 막대를 안 보인다", () => {
  const auth = { user: {}, profile: { nickname: "나", role: "user" } };
  assert.equal(meBar(auth, undefined).kind, "none"); // 읽는 중
  assert.equal(meBar(auth, null).kind, "none");      // 실패
  assert.equal(meBar(auth, [row(1, "a")]).kind, "none"); // 랭킹에 내 줄이 없음
  assert.equal(meBar({ ready: false, user: null, profile: null }, []).kind, "none"); // 로그인 상태를 아직 모름
});
