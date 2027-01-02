// 카페 강오리 공통: 메뉴, 주문 보내기, 도우미
import * as F from './lib/firebase.js';

export const SITES = { order: '/cafe-gangori/', kiosk: '/cafe-gangori-kiosk/', staff: '/cafe-gangori-staff/', call: '/cafe-gangori-call/', cookie: '/cafe-gangori/cookie/', promo: '/cafe-gangori/promo/' };
const CONFIG = {
  apiKey: 'AIzaSyDSq3HtUX3osSsdP6T5iCmuTwdj15WhHNo',
  authDomain: 'cafe-gangori.firebaseapp.com',
  projectId: 'cafe-gangori',
  storageBucket: 'cafe-gangori.firebasestorage.app',
  messagingSenderId: '410389876044',
  appId: '1:410389876044:web:e40815ce531b87c6fad3e9',
};

// 색은 간판 '강오리' 글자의 빨강 → 파랑 순서
export const CATS = [
  { id: 'coffee', ko: '커피', en: 'COFFEE', c: '#c8103c' },
  { id: 'tea', ko: '티 & 논커피', en: 'TEA & NON-COFFEE', c: '#ff6a13' },
  { id: 'ade', ko: '에이드', en: 'ADE', c: '#f2c500' },
  { id: 'juice', ko: '과일주스', en: 'FRUIT JUICE', c: '#5fa52b' },
  { id: 'dessert', ko: '디저트', en: 'DESSERT', c: '#1577d6' },
];
// o: h 따뜻하게, i 차갑게, s 사이즈, x 샷 추가, w 데우기
export const MENU = [
  ['americano', 'coffee', '아메리카노', 3000, 'ihsx'], ['latte', 'coffee', '카페라떼', 3800, 'hisx'],
  ['vanilla', 'coffee', '바닐라라떼', 4300, 'hisx'], ['cappuccino', 'coffee', '카푸치노', 3800, 'hisx'],
  ['caramel', 'coffee', '카라멜 마키아또', 4500, 'hisx'], ['coldbrew', 'coffee', '콜드브루', 4000, 'isx'],
  ['greentea', 'tea', '녹차라떼', 4300, 'his'], ['choco', 'tea', '초코라떼', 4300, 'his'],
  ['earlgrey', 'tea', '얼그레이 티', 3500, 'hi'], ['chamomile', 'tea', '캐모마일 티', 3500, 'hi'],
  ['lemon', 'ade', '레몬 에이드', 4500, 'is'], ['grapefruit', 'ade', '자몽 에이드', 4800, 'is'],
  ['greengrape', 'ade', '청포도 에이드', 4800, 'is'],
  ['strawberry', 'juice', '딸기 주스', 5000, 'is'], ['orange', 'juice', '오렌지 주스', 5000, 'is'],
  ['watermelon', 'juice', '수박 주스', 5000, 'is'], ['mango', 'juice', '망고 주스', 5300, 'is'],
  ['kiwi', 'juice', '키위 주스', 5000, 'is'], ['tomato', 'juice', '토마토 주스', 4800, 'is'],
  ['cheesecake', 'dessert', '치즈케이크', 5500, ''], ['tiramisu', 'dessert', '티라미수', 5800, ''],
  ['macaron', 'dessert', '마카롱', 2500, ''], ['croissant', 'dessert', '크로아상', 3300, 'w'],
  ['waffle', 'dessert', '와플', 4500, 'w'], ['brownie', 'dessert', '브라우니', 3800, 'w'],
  ['scone', 'dessert', '스콘', 3500, 'w'], ['cookie', 'dessert', '쿠키', 2500, ''],
].map(([id, cat, name, price, o]) => ({ id, cat, name, price, o }));
export const LARGE = 500, SHOT = 500;
export const STATUS = { new: '접수 대기', making: '만드는 중', ready: '나왔어요', done: '전달 완료', cancel: '취소됨' };

/* ---------- 도우미 ---------- */
export const $ = (s, r = document) => r.querySelector(s);
export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
export const won = n => Number(n || 0).toLocaleString('ko-KR') + '원';
export const icon = (id, cls = '') => `<img class="ic ${cls}" src="assets/${id}.webp" alt="" width="360" height="360" loading="lazy">`;
export const day = (d = 0) => new Date(Date.now() + 324e5 + d * 864e5).toISOString().slice(0, 10).replaceAll('-', '');
export const wait = ms => new Promise(r => setTimeout(r, ms));
export const SIGN = `<div class="sign" role="img" aria-label="CAFE KANG DUCK 카페 강오리">
  <div class="a"><img src="assets/cafe.webp" alt=""><img src="assets/mug.webp" alt=""></div>
  <div class="b"><img src="assets/kang.webp" alt=""><img src="assets/duckword.webp" alt=""></div>
  <div class="k"><img src="assets/cafeko.webp" alt=""><img src="assets/gangori.webp" alt=""></div></div>`;
document.body.insertAdjacentHTML('beforeend', `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><filter id="wob" x="-10%" y="-10%" width="120%" height="120%"><feTurbulence type="fractalNoise" baseFrequency=".035" numOctaves="2" seed="4"/><feDisplacementMap in="SourceGraphic" scale="6"/></filter></svg>`);

let tt;
export function toast(msg, ms = 3200) {
  let t = $('#toast');
  if (!t) { t = document.createElement('div'); t.id = 'toast'; t.setAttribute('role', 'status'); t.popover = 'manual'; t.style.inset = 'auto auto 110px 50%'; t.style.border = 0; t.style.margin = 0; document.body.append(t); }
  t.textContent = msg; try { t.hidePopover(); t.showPopover(); } catch { t.hidden = false; }
  clearTimeout(tt); tt = setTimeout(() => { try { t.hidePopover(); } catch { t.hidden = true; } }, ms);
}
let ac;
export const audio = () => ac;
export const wakeSound = () => { try { ac ??= new AudioContext(); ac.resume(); } catch {} return ac?.state; };
export function ding(notes = [784, 1047], gap = .18) {
  if (!ac || ac.state !== 'running') return false;
  notes.forEach((f, i) => {
    const t = ac.currentTime + i * gap, g = ac.createGain(); g.connect(ac.destination);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.3, t + .01); g.gain.exponentialRampToValueAtTime(.001, t + .7);
    for (const [m, v] of [[1, 1], [2.01, .3]]) { const o = ac.createOscillator(), h = ac.createGain(); o.frequency.value = f * m; h.gain.value = v; o.connect(h).connect(g); o.start(t); o.stop(t + .75); }
  });
  return true;
}
let lock;
export const keepAwake = async () => { try { lock = await navigator.wakeLock.request('screen'); } catch {} };
document.addEventListener('visibilitychange', () => { if (!document.hidden && lock) keepAwake(); });

/* ---------- 서버 ---------- */
export let db, auth;
export function connect(name) { const app = F.initializeApp(CONFIG, name); db = F.getFirestore(app); auth = F.getAuth(app); }
let me;
export const guest = () => me ??= new Promise((ok, no) => {
  const off = F.onAuthStateChanged(auth, u => { if (u) { off(); ok(u); } else F.signInAnonymously(auth).catch(e => { off(); me = null; no(e); }); });
});
export const store = { open: true, tables: 10, demo: true };
export function watchShop(fn) {
  const fail = e => console.warn(e.code);
  F.onSnapshot(F.doc(db, 'config/store'), s => { Object.assign(store, s.data()); fn(); }, fail);
  F.onSnapshot(F.doc(db, 'config/menu'), s => { const c = s.data()?.items || {}; for (const m of MENU) { m.base ??= m.price; m.price = c[m.id]?.p ?? m.base; m.so = !!c[m.id]?.so; } fn(); }, fail);
}

/* ---------- 담기 ---------- */
export const item = id => MENU.find(m => m.id === id);
export const unit = l => (item(l.id)?.price ?? 0) + (l.s === 'L' ? LARGE : 0) + (l.x || 0) * SHOT;
export const fresh = m => ({ id: m.id, t: /^[hi]/.test(m.o) ? (m.o[0] === 'h' ? 'HOT' : 'ICE') : '', s: m.o.includes('s') ? 'R' : '', x: 0, w: false, q: 1 });
export const describe = l => [l.t && (l.t === 'HOT' ? '따뜻하게' : '차갑게'), l.s === 'L' && '큰 컵', l.x > 0 && `샷 ${l.x}번 추가`, l.w && '데워서'].filter(Boolean).join(', ');
export class Cart {
  lines = [];
  add(l) { const k = JSON.stringify({ ...l, q: 0 }), e = this.lines.find(x => JSON.stringify({ ...x, q: 0 }) === k); if (e) e.q = Math.min(20, e.q + l.q); else this.lines.push({ ...l }); }
  set(i, q) { if (q < 1) this.lines.splice(i, 1); else this.lines[i].q = Math.min(20, q); }
  get count() { return this.lines.reduce((a, l) => a + l.q, 0); }
  get total() { return this.lines.reduce((a, l) => a + l.q * unit(l), 0); }
  dropSoldOut() { const n = this.lines.length; this.lines = this.lines.filter(l => !item(l.id).so); return n - this.lines.length; }
}
// 고르기 화면에 쓰는 선택지
export function options(m, l) {
  const g = (name, key, list) => `<fieldset><legend>${name}</legend><div class="opts">${list.map(([v, t, p]) => `<button type="button" class="cr ${String(l[key]) === String(v) ? '' : 'off'}" data-o="${key}" data-v="${v}" aria-pressed="${String(l[key]) === String(v)}">${t}${p ? `<small>+${p.toLocaleString()}</small>` : ''}</button>`).join('')}</div></fieldset>`;
  const hot = m.o.includes('h'), ice = m.o.includes('i');
  return (hot && ice ? g('온도', 't', [['HOT', '따뜻하게'], ['ICE', '차갑게']]) : '') + (m.o.includes('s') ? g('컵 크기', 's', [['R', '보통'], ['L', '큰 컵', LARGE]]) : '')
    + (m.o.includes('x') ? g('샷', 'x', [[0, '기본'], [1, '1번 추가', SHOT], [2, '2번 추가', SHOT * 2]]) : '') + (m.o.includes('w') ? g('데우기', 'w', [[false, '그대로'], [true, '데워 주세요']]) : '');
}
export const pick = (l, b) => { const v = b.dataset.v; l[b.dataset.o] = b.dataset.o === 'x' ? +v : b.dataset.o === 'w' ? v === 'true' : v; };

/* ---------- 주문 보내기 ---------- */
export async function placeOrder({ src, type, table, cart, pay, note = '' }) {
  if (!store.open) throw { msg: '지금은 주문을 받지 않아요. 직원에게 문의해 주세요.' };
  const u = await guest();
  for (let n = 0; ; n++) {
    const ref = F.doc(F.collection(db, 'orders')), d = day(), count = F.doc(db, 'counters', d);
    try {
      return await F.runTransaction(db, async tx => {
        const c = await tx.get(count), no = (c.exists() ? c.data().n : 0) + 1;
        tx.set(count, { n: no, last: ref.id });
        tx.set(F.doc(db, 'limits', u.uid), { t: F.serverTimestamp() });
        tx.set(ref, {
          uid: u.uid, no, day: d, src, type, table: type === 'here' ? table : 0, pay, note: note.trim().slice(0, 60), status: 'new', at: F.serverTimestamp(),
          items: cart.lines.map(l => ({ id: l.id, n: item(l.id).name, t: l.t, s: l.s, x: l.x, w: l.w, q: l.q, p: unit(l) })), count: cart.count, total: cart.total,
        });
        return { id: ref.id, no, day: d };
      });
    } catch (e) {
      console.warn(e.code, e.message);
      if (n < 3 && /permission|aborted|already/.test(e.code)) { await wait(400 + n * 1400); continue; }   // 동시에 주문했거나 너무 빨리 다시 주문한 경우
      throw { msg: e.code === 'unavailable' || !navigator.onLine ? '인터넷이 끊겨서 주문을 보내지 못했어요. 연결을 확인하고 다시 눌러 주세요.' : '주문을 보내지 못했어요. 잠시 뒤 다시 눌러 주세요.' };
    }
  }
}
export { F };
