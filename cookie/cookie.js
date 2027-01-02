// 와그작 쿠키: 쿠키에 붙은 NFC로 열고, 누르면 주문을 받는 기기에서 와그작 소리가 난다
import { $, day, wait, connect, guest, db, F } from '../common.js';

connect('order');   // 주문 사이트와 같은 손님으로 열어야 주문번호를 알아본다
const app = $('#app'), KEY = 'gangori-cookie', BITES = 8, GAP = 2200, calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
let uid = '', mine = [], no = 0, typed = '', board = {}, view = '', warn = '', total = 0, sent = 0, lastSend = 0, sending = false, left = BITES, net = '';
const pic = new Image(); pic.src = 'cookie/big.webp'; const ready = pic.decode().catch(() => {});
const today = () => board.day === day() ? board : {}, busy = n => (today().busy || []).includes(n), out = n => (today().ready || []).includes(n);

/* ---------- 쿠키 그림과 베어 문 자국 ---------- */
let cv, cx; const W = 920, H = 494;
function fresh() { left = BITES; cx.globalCompositeOperation = 'source-over'; cx.clearRect(0, 0, W, H); cx.drawImage(pic, 0, 0, W, H); }
function bite(px, py) {
  // 누른 쪽 가장자리부터 베어 문다
  const a = cx.getImageData(0, 0, W, H).data, solid = (x, y) => x >= 0 && y >= 0 && x < W && y < H && a[((y | 0) * W + (x | 0)) * 4 + 3] > 60;
  let sx = 0, sy = 0, k = 0; for (let y = 0; y < H; y += 12) for (let x = 0; x < W; x += 12) if (solid(x, y)) { sx += x; sy += y; k++; }
  if (!k) return; const mx = sx / k, my = sy / k; let dx = px - mx, dy = py - my, d = Math.hypot(dx, dy); if (d < 24) { const t = Math.random() * 6.3; dx = Math.cos(t); dy = Math.sin(t); d = 1; } dx /= d; dy /= d;
  let ex = mx, ey = my; for (let t = 0; t < W; t += 6) { const x = mx + dx * t, y = my + dy * t; if (solid(x, y)) { ex = x; ey = y; } }
  const R = 118, bx = ex - dx * 34, by = ey - dy * 34, teeth = [], n = 9; for (let i = 0; i < n; i++) { const t = i / n * 6.283 + Math.random() * .2; teeth.push([bx + Math.cos(t) * R * .78, by + Math.sin(t) * R * .78, R * (.3 + Math.random() * .07)]); }
  const path = g => { cx.beginPath(); cx.arc(bx, by, R * .86 + g, 0, 7); for (const [x, y, r] of teeth) { cx.moveTo(x + r + g, y); cx.arc(x, y, r + g, 0, 7); } };
  cx.save(); cx.globalCompositeOperation = 'source-atop'; cx.fillStyle = '#7a4a1f'; path(13); cx.fill(); cx.fillStyle = '#e3b473'; path(10); cx.fill();
  cx.fillStyle = '#c98f4b'; for (let i = 0; i < 90; i++) { const t = Math.random() * 6.3, r = R * (1.02 + Math.random() * .22); cx.beginPath(); cx.arc(bx + Math.cos(t) * r, by + Math.sin(t) * r, 1 + Math.random() * 2.6, 0, 7); cx.fill(); } // 속살 부스러기 (가장자리 안쪽에만 남음)
  cx.globalCompositeOperation = 'destination-out'; path(0); cx.fill(); cx.restore(); left--;
  const b = cv.getBoundingClientRect(), s = b.width / W; crumbs(b.left + bx * s, b.top + by * s, s, left <= 0 ? 70 : 26);
  if (left <= 0) cx.clearRect(0, 0, W, H);
}
const bits = $('#bits'), g = bits.getContext('2d'); let ps = [], on = false;
function crumbs(x, y, s, n) {
  if (calm) return; const c = ['#c98f4b', '#a86c32', '#e3b473', '#5a3212'];
  for (let i = 0; i < n; i++) { const t = Math.random() * 6.3, v = 2 + Math.random() * 7; ps.push({ x: x + Math.cos(t) * 30 * s, y: y + Math.sin(t) * 30 * s, a: Math.cos(t) * v, b: Math.sin(t) * v - 4, r: 2 + Math.random() * 7, c: c[i % 4], w: Math.random() * 6, o: 1 }); }
  if (!on) { on = true; requestAnimationFrame(fall); }
}
function fall() {
  const d = Math.min(2, devicePixelRatio || 1); if (bits.width !== innerWidth * d) { bits.width = innerWidth * d; bits.height = innerHeight * d; } g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, innerWidth, innerHeight);
  ps = ps.filter(p => p.y < innerHeight + 20 && p.o > 0); for (const p of ps) { p.b += .45; p.x += p.a; p.y += p.b; p.a *= .985; p.w += .12; g.save(); g.translate(p.x, p.y); g.rotate(p.w); g.fillStyle = p.c; g.beginPath(); g.moveTo(-p.r, -p.r * .5); g.lineTo(p.r * .6, -p.r * .8); g.lineTo(p.r, p.r * .4); g.lineTo(-p.r * .3, p.r * .8); g.fill(); g.restore(); }
  if (ps.length) requestAnimationFrame(fall); else { on = false; g.clearRect(0, 0, innerWidth, innerHeight); }
}

/* ---------- 직원에게 보내기 (2초에 한 번, 그 사이에 누른 것은 모아서) ---------- */
async function flush() {
  if (sending || sent >= total) return; sending = true;
  while (sent < total && no) {
    const rest = lastSend + GAP - Date.now(); if (rest > 0) await wait(rest); const n = total; lastSend = Date.now();
    try { const u = await guest(); await F.setDoc(F.doc(db, 'cookies', u.uid), { no, day: day(), n, at: F.serverTimestamp() }); sent = n; if (net) { net = ''; line(); } }
    catch (e) { console.warn(e.code); if (!net) { net = '아직 보내지 못했어요. 인터넷 연결을 확인해 주세요.'; line(); } await wait(2500); if (total - sent > 12) sent = total - 12; if (++fails > 4) { fails = 0; break; } continue; }
    fails = 0;
  }
  sending = false;
}
let fails = 0, here = 0;

/* ---------- 화면 ---------- */
const line = () => { const e = $('.say'); if (!e) return; e.innerHTML = net ? `<h1>${net}</h1>` : left <= 0 ? '<h1>다 먹었어요!</h1><p>새 쿠키를 굽고 있어요</p>' : here ? `<h1>와그작!</h1><p>${no}번 손님 쿠키를 직원에게 보냈어요</p>` : '<h1>쿠키를 눌러 보세요</h1><p>누를 때마다 준비하는 직원에게 와그작 소리가 나요</p>'; if (!e.dataset.own) e.insertAdjacentHTML('beforeend', '<button class="text" data-a="change">번호 바꾸기</button>'); };
async function cookie() {
  if (view === 'cookie' + no) return; view = 'cookie' + no; here = 0;
  app.innerHTML = `<div class="who"><span class="num ${no > 99 ? 'long' : ''}">${no}</span>번 손님의 쿠키</div><div class="plate"><button class="ck new" aria-label="쿠키 누르기"><canvas width="${W}" height="${H}"></canvas></button></div><div class="say" role="status" ${mine.some(o => o.no === no) ? 'data-own="1"' : ''}></div>`;
  cv = $('.ck canvas'); cx = cv.getContext('2d', { willReadFrequently: true }); line(); await ready; fresh();
}
function ask() {
  view = 'ask'; app.innerHTML = `<div class="ask"><img src="assets/cookie.webp" alt=""><h1>주문번호가 몇 번인가요?</h1><div class="num no" aria-live="polite">${typed}</div><p class="bad" role="alert">${warn}</p><div class="keys">${[1, 2, 3, 4, 5, 6, 7, 8, 9].map(n => `<button data-k="${n}">${n}</button>`).join('')}<button data-a="del" aria-label="지우기">←</button><button data-k="0">0</button><button class="cr" data-a="ok" ${typed ? '' : 'disabled'}>확인</button></div></div>`;
}
function done() { view = 'out'; app.innerHTML = `<div class="out"><img src="assets/duck.webp" alt=""><span class="num">${no}</span><h1>벌써 나왔어요!</h1><p>카운터에서 번호를 말하고 받아 가세요.</p><button class="text" data-a="change">다른 번호로 누르기</button></div>`; }
function route() {
  const o = mine.filter(x => ['new', 'making', 'ready'].includes(x.status)).sort((a, b) => a.no - b.no); const act = o.find(x => x.status !== 'ready') || o.at(-1);
  if (!picked && act) no = act.no;
  if (!no) { if (view !== 'ask') ask(); return; }
  const me = mine.find(x => x.no === no); if (me ? me.status === 'ready' : out(no)) return done();
  if (me ? ['done', 'cancel'].includes(me.status) : today().busy && !busy(no)) { warn = view.startsWith('cookie') || view === 'out' ? '' : `${no}번은 지금 준비하는 주문이 아니에요. 번호를 확인해 주세요.`; no = 0; typed = ''; keep(); return ask(); }
  cookie();
}
let picked = false; const keep = () => { try { no && picked ? localStorage.setItem(KEY, JSON.stringify({ no, day: day() })) : localStorage.removeItem(KEY); } catch {} };

/* ---------- 누르기 ---------- */
let baking = 0;
app.addEventListener('pointerdown', e => {
  const b = e.target.closest('.ck'); if (!b || b.disabled || !cx || left <= 0) return; e.preventDefault(); hit(e.clientX, e.clientY);
});
function hit(x, y) {
  const r = cv.getBoundingClientRect(); bite((x - r.left) / r.width * W, (y - r.top) / r.height * H); navigator.vibrate?.(left <= 0 ? [40, 40, 90] : 35); total++; here++; flush(); line();
  if (left <= 0) { const b = $('.ck'); b.disabled = true; b.classList.remove('new'); clearTimeout(baking); baking = setTimeout(() => { if (!view.startsWith('cookie')) return; here = 0; fresh(); b.disabled = false; b.classList.add('new'); line(); }, 9000); }
}
document.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b || b.disabled) return; const d = b.dataset;
  if (b.matches('.ck')) { if (e.detail === 0 && left > 0) { const r = cv.getBoundingClientRect(); hit(r.left + r.width * Math.random(), r.top + r.height * Math.random()); } return; }   // 키보드로 누른 경우
  if (d.k && typed.length < 4) { typed = String(+(typed + d.k)) === '0' ? '' : String(+(typed + d.k)); warn = ''; ask(); }
  else if (d.a === 'del') { typed = typed.slice(0, -1); warn = ''; ask(); }
  else if (d.a === 'ok') { no = +typed; picked = true; keep(); route(); }
  else if (d.a === 'change') { no = 0; typed = ''; warn = ''; picked = true; keep(); ask(); }
});

/* ---------- 시작 ---------- */
try { const s = JSON.parse(localStorage.getItem(KEY) || 'null'); if (s?.day === day()) { no = s.no; picked = true; } } catch {}
let list = []; try { list = JSON.parse(localStorage.getItem('gangori-orders') || '[]').filter(o => o.day === day()); } catch {}
app.innerHTML = '<div class="ask"><img src="assets/cookie.webp" alt=""></div>';
const first = new Promise(ok => F.onSnapshot(F.doc(db, 'config/board'), s => { board = s.data() || {}; ok(); if (uid) route(); }, e => { console.warn(e.code); ok(); }));
guest().then(async u => {
  const s = await F.getDoc(F.doc(db, 'cookies', u.uid)).catch(() => null), v = s?.data(); if (v?.day === day()) total = sent = v.n;
  await Promise.all([first, ...list.map(o => new Promise(ok => F.onSnapshot(F.doc(db, 'orders', o.id), s => { const v = s.data(); if (v) { const e = mine.find(x => x.id === o.id); e ? Object.assign(e, v) : mine.push({ ...v, id: o.id }); } ok(); if (uid) route(); }, () => ok())))]);
  uid = u.uid; route();
}).catch(e => { console.warn(e.code); app.innerHTML = '<div class="out"><h1>인터넷에 연결하지 못했어요</h1><p>연결을 확인하고 쿠키를 다시 대 주세요.</p></div>'; });
