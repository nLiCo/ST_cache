// 랭킹 문구 규칙 테스트. 실행: node --test "tests/*.test.mjs"
import { test } from "node:test";
import assert from "node:assert/strict";
import { formatScore, scoreBreakdown, statusLabel, uploadedPlaceNote, placeCounts, scoreSum, accountChanged } from "../js/rank-rules.js";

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
