// 메뉴 그림을 A4에 채우는 계산. 주문확인 사이트와 인쇄 프로그램이 같이 쓴다.
// 그림 1000픽셀 = 106.39mm (받은 파워포인트 파일의 그림 크기)
export const MM = .10639, SHEET = { w: 297, h: 210, m: 6 };
const C = 2, W = Math.floor((SHEET.w - SHEET.m * 2) / C), H = Math.floor((SHEET.h - SHEET.m * 2) / C), AB = '0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ_-';
// [가로 픽셀, 세로 픽셀, 2mm 줄마다 그림이 있는 범위]
export const PICS = {
  americano: [768, 920, '9v5y3B1D0E0E0E0E0E0E0E0E0E0E0D1D1D1D1D1D1D2C2C2C2C2C2C2C3B3B3B3B3B3B4A4A4A4A4A4A5z5z5z5z5y6y7x9udr'],
  latte: [920, 703, '9t5x3z1B0B0C0C0C0D0I0K0L0M0M0M1M1M1M1M1M2L2L2K2J2I3G3F3D3A4y4x4x5x5w6w7v9tdp'],
  vanilla: [920, 822, 'ilimdr7v4y2A1B0B0C0C0C0C0J0K0L0M1M1M1M1M1M1M2M2M2L2K2K3J3I3G3F3D4B4z4x4x5x5x5w5w6w7vatdp'],
  cappuccino: [920, 608, 'fwczaB8D7D7E7E6F6J7L7L7M7M5M4M2M1M0M0L0M0M0M0M0M0L1K2J3I5G7F9Cczhu'],
  caramel: [920, 815, '8u4x2z1A0B0C0C0C0C0C0C0J0K0L1M1M1M1M1M1M2M2M2L2L2K3J3I3H3G3E4D4B4z4x4x4x5x5x5w5w6v7u9sdo'],
  coldbrew: [762, 920, '8u5z2B1D0D0E0E0E0E0E0E0E0E0D0D0D1D1D1D1C1C1C2C2C2B2B2B2B3B3B3B3A3A3A4A4A4z4z4z4z5z5z5y5y6y6y7xavdr'],
  greentea: [785, 920, 'av6z4B2C1E0E0F0F0F0F0F0F0F0F1E1E1E1E1E2E2D2D2D2D2D3C3C3C3C3C3B4B4B4B4B4B5A5A5A5A5A5A6z6z6z6y7xavds'],
  choco: [709, 920, 'hlfndqas7u4w2y1A0B0B0B0B0B0B0B0B0B0A0A1A1A1A1A1z1z1z2z2z2z2y2y2y3y3y3y3x3x3x4x4x4x4w4w5w5w5v7u9scp'],
  earlgrey: [920, 657, 'fvbz9B7C6D6E6E6E6K6L6M6M6M7M7M6M4M2L1K0K0L0L0L0L0L0L1K0J0H0G3G5G7GlFyC'],
  chamomile: [920, 616, 'hxdBbDaE9E9F9F9K9L9MaMaMaM3M3M3M3L4K0J0I2G2E2B2z2y2x2w1v0s0o3mdmgl'],
  lemon: [887, 920, '0j0m0s0w1y0z0A0A0A1A1A1A1A1A1z2z2z2z2z2z2z2z2y2y3y3y3y3A3E3G3H3I4J4K4K4K4L4L5L5L5K5K5K6J7I8HbGpFsD'],
  grapefruit: [900, 920, '8r5v2x0z0A0A0A0A0A0A0A0A0A0z0z1z1z1z1z1z1z1y1y1y2y2y2y2x2x2J2K2L3L3L3L3L3L3L3L4L4L4K4K5J6I8HaGnEqC'],
  greengrape: [891, 920, '6r4v1x0y0z0z0z0z0z0z0z0y0y0y1y1y1y1y1y1x1x2x2x2x2x2x2x2w2H3H3G3F3E3E3J3K3L4L4L4K4J4K5K5J6I9HdCjBkv'],
  strawberry: [872, 919, 'tCtCsErE9G4H2H0F0F0F0F0E0E0D0C0B0A0z1x1w1w1w1w1w1w2w2v2v2v2v2C2C3F3I3H3I3K3K4K4J4K4K4H4G5G7FaEmCnz'],
  orange: [920, 849, '6q3v1x0y0y0y0y0y0y0y0y0y0y0y0x1x1x1x1x1x1x1x1x2F2H2I2J2K2L3L3M3M3M3M3M4M4M4M4L4L5K7JaIpGrEvA'],
  watermelon: [920, 812, '6r3u1w0x0x0x0x0x0x0x0x0x0x0x1w1w1w1w1w1v1y2A2B2C2C2D2E2F3G3G3H3I3J3J4K4L4M4M4M5L6J9HnEsB'],
  mango: [920, 864, 'ew7w3w1v0x0x0x0x0x0x0x0x0x0x0x1x1x1w1w1w1w1w2w2v2v2v2z2D2F3H3J3K3L3L3M4M4M4M4M4M5L6K8JgHkFlC'],
  kiwi: [920, 855, '8r4v2x0y0z0z0z0z0z0z0z0y0y0y0y1y1y1y1y1y1x1x2x2x2y2F2H2J2K3K3L3M3M3M3M3M4M4M4M4L5L6K7JbIrGvC'],
  tomato: [920, 848, '7r3v1x0y0y0z0z0z0z0y0y0y0y1y1y1x1x1x1x1x2x2w2w2w2w2F2G3I3J3K3L3M4M4M4M4M4M4M5M5M6L7K9JeItFxC'],
  cheesecake: [920, 593, 'mulxkAkDiGhIgKeLcLbM9M8M6M4M3M1M0M0M0M0M0M0M0M0L0J0E0z0t0m0h0b06'],
  tiramisu: [920, 635, 'krhvezbD8G5J2L0M0M0M0M0M0M0M0M0M0M0M0M0M0M0M0M0M0M1K3I6F8DbAdxgvjsmp'],
  macaron: [920, 500, 'hwfyeAdAdBcBcBcBcBcB6G3J1L0M0M0M0M0M0M0M0M0M0M1L2K4J7F'],
  croissant: [920, 441, 'gpeycAbEaG9H9I7K6M4M3M3M2L2K1G0E0B0y0w0v0r0j0b18'],
  waffle: [920, 516, 'lvgxfzdE8G6H5I3K1L1M0M0M0M0M0M0M0M0M0M1L2K5H5G6G7F9Dgviu'],
  brownie: [920, 548, 'kriugwdzaD7G4J1L0M0M0M0M0M0M0M0M0M0M0M0M1L3J7H9EbCdzgxjulrno'],
  scone: [920, 512, 'dnas7v4x3y2y2z1A1A1B0B0B0C0I0K0L0M0M0M0M1M3M5LaLeKtKvIzF'],
  cookie: [920, 494, 'hydBaE8G6H5I3J2K2L1L0M0M0M0M0M0M0M0M1L1L2K3I5H7E9Cdyks']
};
export const size = id => { const [w, h] = PICS[id]; return [w * MM, h * MM]; };
const cache = {};
// r: 0, 90, 180, 270도 돌린 모양의 줄마다 [왼쪽, 오른쪽]
function shape(id, r) {
  const key = id + r; if (cache[key]) return cache[key];
  const s = PICS[id][2], rows = []; for (let i = 0; i < s.length; i += 2) rows.push([AB.indexOf(s[i]), AB.indexOf(s[i + 1])]);
  const h = rows.length, w = Math.max(...rows.map(x => x[1])) + 1; let out = rows;
  if (r === 180) out = rows.map(([a, b]) => [w - 1 - b, w - 1 - a]).reverse();
  if (r === 90 || r === 270) { out = []; for (let x = 0; x < w; x++) { let a = h, b = -1; rows.forEach(([p, q], y) => { if (x >= p && x <= q) { a = Math.min(a, y); b = Math.max(b, y); } }); out.push(b < 0 ? [0, 0] : [a, b]); } if (r === 90) out = out.map(([a, b]) => [h - 1 - b, h - 1 - a]); else out.reverse(); }
  return cache[key] = { rows: out, h: out.length, w: r % 180 ? h : w };
}
const page = () => ({ sum: Array.from({ length: H }, () => new Int16Array(W + 1)), used: Array.from({ length: H }, () => new Uint8Array(W)), list: [] });
function fit(p, id) {
  let best = null;
  for (const r of [0, 90, 180, 270]) {
    const s = shape(id, r);
    for (let x = 0; x + s.w <= W; x++) {
      if (best && x + s.w > best.score) break;
      next: for (let y = 0; y + s.h <= H; y++) {
        for (let i = 0; i < s.h; i++) { const q = p.sum[y + i], [a, b] = s.rows[i]; if (q[x + b + 1] - q[x + a]) continue next; }
        const score = x + s.w + y / 1000 + (r ? .3 : 0); if (!best || score < best.score) best = { x, y, r, s, score }; break;
      }
    }
  }
  return best;
}
function put(p, id, f) {   // 오리기 좋게 둘레로 한 칸(2mm) 비운다
  f.s.rows.forEach(([a, b], i) => { for (let y = Math.max(0, f.y + i - 1); y <= Math.min(H - 1, f.y + i + 1); y++) for (let x = Math.max(0, f.x + a - 1); x <= Math.min(W - 1, f.x + b + 1); x++) p.used[y][x] = 1; });
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) p.sum[y][x + 1] = p.sum[y][x] + p.used[y][x];
  p.list.push({ id, r: f.r, x: SHEET.m + (f.x + f.s.w / 2) * C, y: SHEET.m + (f.y + f.s.h / 2) * C });   // 그림 한가운데 자리 (mm)
}
function fill(ids) {
  const ps = []; for (const id of ids) { let ok = false; for (const p of ps) { const f = fit(p, id); if (f) { put(p, id, f); ok = true; break; } } if (!ok) { const p = page(); put(p, id, fit(p, id)); ps.push(p); } }
  return ps;
}
// 순서를 바꿔 가며 종이가 가장 적게 드는 배치를 고른다
function tight(ids) {
  const area = id => shape(id, 0).rows.reduce((s, [a, b]) => s + b - a + 1, 0), room = W * H, least = Math.ceil(ids.reduce((s, i) => s + area(i), 0) / room); let seed = 7; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  let best = fill([...ids].sort((a, b) => area(b) - area(a))); const worth = b => b.length * 1e3 + Math.min(...b.map(p => p.list.length));
  for (let t = 0; t < (ids.length > 24 ? 6 : 24) && best.length > least; t++) { const c = fill([...ids].map(i => [i, area(i) * (.55 + rnd() * .9)]).sort((a, b) => b[1] - a[1]).map(x => x[0])); if (worth(c) < worth(best)) best = c; }
  return best.map(p => p.list);
}
// items: [{ id, q }], mode: 'batch' 모아서 | 'each' 메뉴마다 따로 → 종이마다 그림 목록
export function layout(items, mode) {
  const good = items.filter(i => PICS[i.id] && i.q > 0).map(i => ({ id: i.id, q: Math.min(40, Math.floor(i.q)) })), many = i => Array(i.q).fill(i.id);
  return mode === 'each' ? good.flatMap(i => tight(many(i))) : tight(good.flatMap(many));
}
