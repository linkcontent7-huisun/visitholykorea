// 지하성당(chapel) 벽 통과 시험(2026-12-20). 주소에 ?space=chapel&nointro. 방: x ±4.5, z ±6.5, 유리 칸막이 z=3.6(가운데 1.8 m 열림)
(async () => { try {
  const v = __vhk, p = v.player, sp = v.space, bvh = sp.bvh, V = p.pos.constructor, out = [];
  const walk = (from, to, steps = 900) => { p.place(new V(from[0], 0, from[1]), 0);
    for (let i = 0; i < steps; i++) { p.yaw = Math.atan2(-(to[0] - p.pos.x), -(to[1] - p.pos.z)); p.update(0.033, { x: 0, z: 1, run: true }, bvh, sp.doors); }
    return [p.pos.x, p.pos.z]; };
  const inside = (q) => Math.abs(q[0]) <= 4.55 && Math.abs(q[1]) <= 6.55;
  // 1) 안쪽 여러 자리에서 사방 벽·바닥 끝을 향해 달린다 → 방 밖으로 나가면 실패
  let leaks = 0, n = 0;
  for (let a = 0; a < 360; a += 15) for (const [sx, sz] of [[0, 1.5], [0, -2], [2.5, 0.5], [-2.5, 0.5], [0, 5.2]]) {
    const r = 20, to = [sx + r * Math.cos(a * Math.PI / 180), sz + r * Math.sin(a * Math.PI / 180)];
    const e = walk([sx, sz], to, 300); n++; if (!inside(e)) leaks++; }
  out.push('사방 달리기 ' + n + '회 중 방 밖으로 나간 것: ' + leaks);
  // 2) 유리 칸막이: 좌우 유리 쪽은 막히고, 가운데 열린 틈은 지난다
  const g1 = walk([-3.6, 5], [-3.6, 0], 200), g2 = walk([3.6, 5], [3.6, 0], 200), g3 = walk([0, 5], [0, 0], 200);
  out.push('유리 왼쪽 z=' + g1[1].toFixed(2) + ' (3.6 이상이면 막힘) / 오른쪽 z=' + g2[1].toFixed(2) + ' / 가운데 z=' + g3[1].toFixed(2) + ' (0 근처면 통과)');
  // 3) 제대·신도석·좌대·석판을 향해 걷는다(통과하면 그 안쪽 좌표에 들어간다)
  const hit = (name, from, to, bad) => { const e = walk(from, to, 260); out.push(name + ' → (' + e[0].toFixed(2) + ',' + e[1].toFixed(2) + ') ' + (bad(e) ? 'X 통과' : 'o 막힘')); };
  hit('제대', [0, -2], [0, -6], (e) => e[1] < -5.0);
  hit('좌대(김대건상)', [-2.4, 3.0], [-2.4, 5.0], (e) => Math.abs(e[0] + 2.4) < 0.4 && e[1] > 4.3 && e[1] < 4.9);
  hit('서쪽 석판', [-2, -1.5], [-5, -1.5], (e) => e[0] < -4.4);
  hit('동쪽 석판', [2, -1.2], [5, -1.2], (e) => e[0] > 4.4);
  return JSON.stringify(out);
} catch (e) { return 'ERR ' + e.message + ' ' + (e.stack || '').slice(0, 300); } })()
