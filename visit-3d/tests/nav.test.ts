// node --test tests/
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { MeshBVH } from 'three-mesh-bvh';
import { Nav } from '../src/nav.ts';

/** 바닥 + 가운데 벽(x=0, z -4..4)이 있는 방 — 벽 끝(z>4)으로 돌아가야 반대편에 닿는다 */
function room() {
  const floor = new THREE.PlaneGeometry(30, 30).rotateX(-Math.PI / 2);
  const wall = new THREE.BoxGeometry(0.4, 3, 8).translate(0, 1.5, 0);
  const geo = mergeGeometries([floor.toNonIndexed(), wall.toNonIndexed()])!;
  return new MeshBVH(geo);
}

test('벽이 가로막으면 곧게 가지 않고 벽 끝을 돌아가는 길을 낸다', () => {
  const nav = new Nav(room());
  const path = nav.find(new THREE.Vector3(-4, 0, 0), new THREE.Vector3(4, 0, 0));
  assert.ok(path && path.length >= 2, '돌아가는 길(중간 지점이 있어야 한다)');
  // 모든 중간 지점이 벽 안(|x|<0.5 이고 |z|<4.5)에 있으면 안 된다
  for (const p of path!) assert.ok(!(Math.abs(p.x) < 0.5 && Math.abs(p.z) < 4.5), `벽 속 지점: ${p.x},${p.z}`);
  // 길이 벽 끝(|z| > 4)을 지난다
  assert.ok(path!.some((p) => Math.abs(p.z) > 3.9), '벽 끝을 돌아야 한다');
  const last = path![path!.length - 1]!;
  assert.ok(Math.hypot(last.x - 4, last.z) < 0.6, '목적지에 닿아야 한다');
});

test('막힘이 없으면 곧은 한 구간이다', () => {
  const nav = new Nav(room());
  const path = nav.find(new THREE.Vector3(-4, 0, 8), new THREE.Vector3(4, 0, 8));
  assert.equal(path?.length, 1);
});

test('목적지가 벽 속이면 가장 가까이 갈 수 있는 곳까지 간다', () => {
  const nav = new Nav(room());
  const path = nav.find(new THREE.Vector3(-4, 0, 0), new THREE.Vector3(0, 0, 0));
  assert.ok(path && path.length >= 1);
  const last = path![path!.length - 1]!;
  assert.ok(Math.abs(last.x) > 0.3, '벽 속으로 들어가지 않는다');
});

/**
 * 2층이 있는 방(대흥동 2층 성가대석, 2026-12-08) — 1층 바닥 y=0, 2층 바닥 y=3(x 2..8, z -4..4, 아래로 걸어 지나갈 수 있음),
 * 2층으로 오르는 계단은 2층 앞(z 4..9)에 한 칸 0.3 m 씩 10칸.
 */
function twoFloors() {
  const parts: THREE.BufferGeometry[] = [new THREE.PlaneGeometry(30, 30).rotateX(-Math.PI / 2).toNonIndexed()];
  parts.push(new THREE.BoxGeometry(6, 0.2, 8).translate(5, 2.9, 0).toNonIndexed());
  for (let i = 0; i < 10; i++) {
    const top = 3 - 0.3 * (i + 1);
    parts.push(new THREE.BoxGeometry(6, top, 0.5).translate(5, top / 2, 4.25 + 0.5 * i).toNonIndexed());
  }
  return new MeshBVH(mergeGeometries(parts)!);
}

test('2층 바닥을 누르면 2층 아래(1층)가 아니라 계단으로 올라 2층에 선다', () => {
  const nav = new Nav(twoFloors());
  const path = nav.find(new THREE.Vector3(-5, 0, 0), new THREE.Vector3(5, 3, 0));
  assert.ok(path && path.length >= 2, '곧게(2층 아래로) 가지 않는다');
  const last = path![path!.length - 1]!;
  assert.ok(Math.abs(last.y - 3) < 0.3 && Math.hypot(last.x - 5, last.z) < 0.6, `2층 목적지: ${last.x},${last.y},${last.z}`);
  assert.ok(path!.some((p) => p.z > 4 && p.y > 0.2), '계단을 지난다');
});

test('2층 아래 1층 바닥을 누르면 예전처럼 곧게 간다', () => {
  const nav = new Nav(twoFloors());
  const path = nav.find(new THREE.Vector3(-5, 0, 0), new THREE.Vector3(5, 0, 0));
  assert.equal(path?.length, 1);
  assert.ok(Math.abs(path![0]!.y) < 0.01);
});

test('2층에서 1층 바닥을 누르면 계단으로 내려간다', () => {
  const nav = new Nav(twoFloors());
  const path = nav.find(new THREE.Vector3(5, 3, -2), new THREE.Vector3(-5, 0, 0));
  assert.ok(path && path.length >= 2);
  const last = path![path!.length - 1]!;
  assert.ok(Math.abs(last.y) < 0.3 && Math.hypot(last.x + 5, last.z) < 0.6, `1층 목적지: ${last.x},${last.y},${last.z}`);
});

test('목적지 높이가 바닥 위가 아니면(내 키 높이로 넘긴 설명대 자리) 높이를 보지 않는다', () => {
  const nav = new Nav(room());
  const path = nav.find(new THREE.Vector3(-4, 0, 8), new THREE.Vector3(4, 1.3, 8));
  assert.equal(path?.length, 1);
});
