// 카페 강오리 홍보 방송: 정한 시간마다 멘트를 읽고, 그 사이에는 메뉴를 크게 보여 준다
import { $, esc, day, wait, SIGN, CATS, MENU, store, toast, wakeSound, ding, keepAwake, connect, watchShop, audio, db, F } from '../common.js';
import { DEFAULT, intro, speak, hush } from '../promo-data.js';

connect('promo');
const app = $('#app'); let cfg = DEFAULT, on = false, busy = false, due = 0, hold = 0, turn = 0, li = 0, bag = [], now = null, jump = null, lastNow = null, board = null, slide = null, shown = 0, mute = false, dumb = false, k = 0;
const lines = () => cfg.list.filter(x => x.on && x.t.trim()), sell = () => MENU.filter(m => !m.so);
function pickMenu() { const s = sell(); bag = bag.filter(m => s.includes(m)); if (!bag.length) bag = [...s].sort(() => Math.random() - .5); return bag.pop(); }
function pick() {   // 멘트와 메뉴 소개를 번갈아
  const l = lines(), m = cfg.menu && sell().length; if (!l.length && !m) return null;
  return m && (turn++ % 2 || !l.length) ? (x => ({ m: x, t: intro(x, k++) }))(pickMenu()) : { t: l[li++ % l.length].t };
}

/* ---------- 화면 ---------- */
const DUCK = '<span class="d"><img src="assets/duck.webp" alt=""><svg viewBox="0 0 50 70" fill="none" stroke="#ff6a13" stroke-width="6" stroke-linecap="round" aria-hidden="true"><path d="M6 24q7 11 0 22"/><path d="M19 15q14 20 0 40"/><path d="M32 6q21 29 0 58"/></svg></span>';
const clock = () => { const s = Math.max(0, Math.ceil((due - Date.now()) / 1000)); return s >= 60 ? `${Math.floor(s / 60)}분 ${s % 60}초` : `${s}초`; };
function view(x) {
  slide = x; shown = Date.now(); if (!on) return;
  const c = x.m && CATS.find(c => c.id === x.m.cat), main = x.m ? `<div class="show menu"><div><h1 style="--n:${Math.max(3, ...x.m.name.split(' ').map(w => w.length))}">${esc(x.m.name)}</h1><i class="mark" style="--c:${c.c}"></i><span class="num">${x.m.price.toLocaleString('ko-KR')}<small>원</small></span></div><div class="pic"><img src="promo/pic/${x.m.id}.webp" alt=""></div></div>` : `<div class="show talk">${SIGN}<h1 style="--n:${Math.max(24, x.t.length)}">${esc(x.t)}</h1></div>`;
  app.innerHTML = `<div class="air">${main}<div class="bar">${DUCK}<p role="status"></p><button data-a="next">바로 방송</button><button data-a="stop">멈추기</button></div></div>`; bar();
}
function bar() {
  const p = $('.bar p'); if (!p) return; $('.air').classList.toggle('on', !!now && !mute && !dumb);
  const t = mute ? '<span style="color:var(--red)">소리가 막혀 있어요. 화면을 한 번 눌러 주세요</span>' : dumb ? '<span style="color:var(--red)">이 브라우저에서는 목소리가 안 나와요. 크롬이나 엣지에서 열어 주세요</span>' : now ? (now.m ? esc(now.t) : '방송하고 있어요') : hold > Date.now() ? '<small>주문번호를 부르는 동안 잠깐 쉬어요</small>' : due ? `<small>다음 방송까지 ${clock()}</small>` : '<small>방송할 멘트가 없어요. 주문확인 사이트에서 켜 주세요</small>'; if (p.innerHTML !== t) p.innerHTML = t;
}
function start() { app.innerHTML = `<div class="in">${SIGN}<h1>홍보 방송</h1><p>${'speechSynthesis' in window ? `${cfg.gap}분마다 홍보 멘트를 읽어 드리고, 메뉴를 크게 보여 줘요.` : '이 브라우저는 읽어 주기가 안 돼요. 크롬에서 열어 주세요.'}</p><button class="cr" data-a="start">방송 시작하기</button></div>`; }

/* ---------- 방송 ---------- */
const awake = async () => { const ac = audio(); if (ac && ac.state !== 'running') await Promise.race([ac.resume().catch(() => {}), wait(400)]); return ac?.state === 'running'; };
async function play(x) {
  if (busy || !on) return; busy = true; now = x; mute = !await awake(); view(x);
  if (!mute) { ding([659, 784, 988, 1319], .3); await wait(1900); }
  const ok = on && hold <= Date.now() && await speak(x.t); if (ok) dumb = false; else if (on && hold <= Date.now()) { dumb = true; bar(); await wait(6000); }
  const again = hold > Date.now(); if (again) jump = x; else await wait(1400);   // 주문번호를 부르느라 끊겼으면 다시 읽는다
  now = null; busy = false; due = Date.now() + cfg.gap * 6e4; shown = Date.now(); bar();
}
setInterval(() => {
  if (!on) return; const t = Date.now();
  if (!busy && hold <= t) { if (jump) { const x = jump; jump = null; return void play(x); } if (due && t >= due) { const x = pick(); if (x) return void play(x); due = 0; } if (!due && (lines().length || cfg.menu)) due = t + 1500; }
  if (!busy && t - shown > 11000 && sell().length) { const l = sell(), i = slide?.m ? l.findIndex(m => m.id === slide.m.id) : -1; view({ m: l[(i + 1) % l.length], t: '' }); }
  bar();
}, 500);

/* ---------- 서버 ---------- */
const warn = e => console.warn(e.code);
F.onSnapshot(F.doc(db, 'config/promo'), s => {
  const old = cfg.gap; cfg = { ...DEFAULT, ...s.data() }; if (due && cfg.gap !== old) due = Math.min(due, Date.now() + cfg.gap * 6e4); const n = s.data()?.now;
  if (lastNow !== null && n && n.id !== lastNow && n.t) { jump = { t: String(n.t).slice(0, 200) }; if (on && busy) { /* 지금 읽는 것이 끝나면 바로 */ } }
  lastNow = n?.id || ''; if (!on) start();
}, warn);
// 호출 화면이 번호를 부를 때는 겹치지 않게 비켜 준다
F.onSnapshot(F.doc(db, 'config/board'), s => {
  const b = s.data() || {}, r = b.day === day() ? (b.ready || []).map(Number) : [], c = b.call?.t || 0;
  if (board && (r.some(n => !board.r.includes(n)) || c !== board.c)) { hold = Date.now() + 15000; if (busy) hush(); bar(); } board = { r, c };
}, warn);
watchShop(() => { if (on && !busy && slide?.m?.so) shown = 0; });

/* ---------- 누르기 ---------- */
document.addEventListener('click', e => {
  wakeSound(); if (mute) setTimeout(async () => { mute = !await awake(); bar(); }, 200);
  const a = e.target.closest('button')?.dataset.a; if (!a) return;
  if (a === 'start') { on = true; due = Date.now() + 400; keepAwake(); document.documentElement.requestFullscreen?.({ navigationUI: 'hide' }).catch(() => {}); const l = sell(); view(l.length ? { m: l[0], t: '' } : { t: DEFAULT.list[0].t }); }
  else if (a === 'next') { hold = 0; if (!busy) { const x = pick(); x ? play(x) : toast('방송할 멘트가 없어요. 주문확인 사이트에서 켜 주세요.'); } }
  else if (a === 'stop') { on = false; now = null; jump = null; hush(); document.exitFullscreen?.().catch(() => {}); start(); }
});
addEventListener('offline', () => toast('인터넷이 끊겼어요. 받아 둔 멘트로 계속 방송할게요.', 6000));
start();
