// 고객 주문 사이트: 테이블 NFC 태그(?t=테이블번호)로 열림
import { $, esc, won, icon, day, wait, SIGN, CATS, MENU, STATUS, store, Cart, item, unit, fresh, describe, options, pick, toast, wakeSound, ding, connect, guest, watchShop, placeOrder, db, F } from './common.js';

connect('order');
const app = $('#app'), sheet = $('#sheet'), cartBox = $('#cart'), cart = new Cart();
const tag = Math.min(99, Math.max(0, parseInt(new URLSearchParams(location.search).get('t')) || 0));
let table = tag || 1, type = '', view = 'start', pay = 'counter', note = '', cur = null, orders = [], showing = null, watching = new Map();
const KEY = 'gangori-orders';
try { orders = JSON.parse(localStorage.getItem(KEY) || '[]').filter(o => o.day === day()); } catch {}
const saveOrders = () => { try { localStorage.setItem(KEY, JSON.stringify(orders.map(({ id, no, day }) => ({ id, no, day })))); } catch {} };

/* ---------- 첫 화면 ---------- */
function start() {
  view = 'start';
  const chosen = tag ? `<h1><span class="num">${tag}</span>번 테이블이에요</h1>` : `<h1>몇 번 테이블에 앉으셨나요?</h1>
    <div class="step"><button data-a="t-" aria-label="번호 줄이기">−</button><span class="num" aria-live="polite">${table}</span><button data-a="t+" aria-label="번호 늘리기">+</button></div>
    <p>테이블의 NFC 태그에 휴대폰을 대면 번호가 저절로 들어가요.</p>`;
  app.innerHTML = `<div class="start">${SIGN}<div class="where">${store.open ? `${chosen}<div class="two"><button class="cr" data-a="here">먹고 갈게요</button><button class="cr" data-a="togo">가져갈게요</button></div>` : '<h1>지금은 주문을 받지 않아요</h1><p>문을 열면 여기서 바로 주문할 수 있어요.</p>'}
    ${orders.length ? `<button class="text" data-a="last">주문번호 ${orders.at(-1).no}번 보기</button>` : ''}</div></div>`;
}

/* ---------- 메뉴판 ---------- */
const active = () => orders.filter(o => ['new', 'making', 'ready'].includes(o.status));
function menu() {
  const y = view === 'menu' ? scrollY : 0; view = 'menu';
  const a = active().at(-1);
  app.innerHTML = `<header><div class="top"><img src="assets/gangori.webp" alt="강오리"><button data-a="home">${type === 'here' ? `${table}번 테이블` : '포장 주문'} 바꾸기</button></div>
    <nav class="tabs" aria-label="메뉴 종류">${CATS.map((c, i) => `<button data-cat="${c.id}" style="--c:${c.c}" aria-current="${!i}">${c.ko}<i class="mark"></i></button>`).join('')}</nav></header>
    ${a ? `<button class="live" data-a="last"><span class="num">${a.no}</span>${STATUS[a.status]}<u>자세히 보기</u></button>` : ''}
    <div class="menu">${CATS.map(c => `<section class="cat" id="c-${c.id}"><h2>${c.ko}</h2><p>(${c.en.replace('&', '&amp;')})</p><div class="rows">${MENU.filter(m => m.cat === c.id).map(m =>
      `<button class="row" data-m="${m.id}" ${m.so ? 'disabled' : ''}>${icon(m.id, m.so ? 'so' : '')}<div><b>${m.name}</b><span>${m.so ? '오늘은 다 팔렸어요' : won(m.price)}</span></div></button>`).join('')}</div></section>`).join('')}</div>
    ${cart.count ? `<div class="bar"><button class="cr" data-a="cart">${cart.count}개 담음, ${won(cart.total)} 주문하기</button></div>` : ''}`;
  scrollTo(0, y); spy();
}
function spy() {
  if (view !== 'menu') return;
  let on = CATS[0].id; for (const c of CATS) if ($('#c-' + c.id).getBoundingClientRect().top < 190) on = c.id;
  if (innerHeight + scrollY >= document.body.scrollHeight - 4 && scrollY > 0) on = CATS.at(-1).id;
  for (const b of app.querySelectorAll('[data-cat]')) { const v = b.dataset.cat === on; if ((b.getAttribute('aria-current') === 'true') !== v) { b.setAttribute('aria-current', v); if (v) b.parentNode.scrollTo({ left: b.offsetLeft - innerWidth / 2 + b.offsetWidth / 2 }); } }
}
addEventListener('scroll', spy, { passive: true });

/* ---------- 메뉴 고르기 ---------- */
function drawSheet() {
  const m = item(cur.id);
  sheet.innerHTML = `<button class="close" data-a="close" aria-label="닫기">×</button><div class="pick">${icon(m.id)}<h2>${m.name}</h2><p>${won(m.price)}</p></div>${options(m, cur)}
    <div class="add"><span class="step"><button data-a="q-" aria-label="하나 빼기">−</button><b>${cur.q}</b><button data-a="q+" aria-label="하나 더">+</button></span><button class="cr" data-a="add">${won(unit(cur) * cur.q)} 담기</button></div>`;
}

/* ---------- 담은 메뉴 ---------- */
function drawCart() {
  if (!cart.count) { cartBox.close(); return; }
  cartBox.innerHTML = `<button class="close" data-a="close" aria-label="닫기">×</button><h2>${type === 'here' ? `${table}번 테이블 주문` : '포장 주문'}</h2>
    ${cart.lines.map((l, i) => `<div class="line">${icon(l.id)}<div><b>${item(l.id).name}</b><small>${describe(l)}</small><small>${won(unit(l) * l.q)}</small></div><span class="step"><button data-l="${i}" data-d="-1" aria-label="${item(l.id).name} 하나 빼기">−</button><b>${l.q}</b><button data-l="${i}" data-d="1" aria-label="${item(l.id).name} 하나 더">+</button></span></div>`).join('')}
    <input class="note" maxlength="60" aria-label="요청사항" placeholder="요청사항이 있으면 적어 주세요" value="${esc(note)}">
    <p class="small" style="margin-top:8px">알레르기가 있으시면 주문하기 전에 직원에게 꼭 말씀해 주세요.</p>
    ${store.demo ? `<fieldset><legend>결제</legend><div class="opts">${[['counter', '카운터에서'], ['demo', '연습 결제']].map(([v, t]) => `<button class="cr ${pay === v ? '' : 'off'}" data-pay="${v}" aria-pressed="${pay === v}">${t}</button>`).join('')}</div></fieldset>
    ${pay === 'demo' ? '<p class="small" style="margin-top:10px">결제하는 척만 해요. 실제로 돈이 나가지 않아요.</p>' : ''}` : ''}
    <div class="sum"><span>모두</span><b>${won(cart.total)}</b></div><button class="cr wide" data-a="send">주문 보내기</button>`;
}
async function send(b) {
  b.disabled = true; wakeSound();
  const gone = cart.dropSoldOut(); if (gone) { toast('방금 다 팔린 메뉴를 뺐어요. 다시 확인해 주세요.'); menu(); drawCart(); return; }
  const fake = store.demo && pay === 'demo';
  cartBox.innerHTML = `<div class="tap"><img class="ic" src="assets/duck.webp" alt="">${fake ? '연습 결제 중이에요<span class="small">실제로 돈이 나가지 않아요.</span>' : '주문을 보내고 있어요'}</div>`;
  cartBox.oncancel = e => e.preventDefault();
  try {
    if (fake) await wait(3000);
    const o = await placeOrder({ src: 'mobile', type, table, cart, pay: fake ? 'demo' : 'counter', note });
    orders.push({ ...o, status: 'new' }); saveOrders(); cart.lines = []; note = ''; cartBox.close(); follow(o.id); done(o.id);
  } catch (e) { drawCart(); toast(e.msg || '주문을 보내지 못했어요.', 5000); }
  cartBox.oncancel = null;
}

/* ---------- 주문 상태 ---------- */
function follow(id) {
  if (watching.has(id)) return;
  watching.set(id, F.onSnapshot(F.doc(db, 'orders', id), s => {
    const o = orders.find(o => o.id === id); if (!o || !s.exists()) return;
    const before = o.status; Object.assign(o, s.data());
    if (before !== o.status && o.status === 'ready' && before) { ding([784, 988, 1175, 1568]); navigator.vibrate?.([250, 120, 250, 120, 400]); toast(`${o.no}번 나왔어요!`, 6000); }
    if (view === 'done' && showing === id) done(id); else if (view === 'menu') menu(); else if (view === 'start') start();
  }, e => { console.warn(e.code); if (e.code === 'permission-denied') { orders = orders.filter(o => o.id !== id); saveOrders(); if (view === 'start') start(); } }));
}
function done(id) {
  const first = view !== 'done' || showing !== id; view = 'done'; showing = id; const o = orders.find(o => o.id === id); if (!o) return start();
  const i = ['new', 'making', 'ready', 'done'].indexOf(o.status), head = { new: ['주문을 보냈어요', '직원이 확인하면 바로 만들기 시작해요.'], making: ['지금 만들고 있어요', '다 되면 이 화면에서 알려 드려요.'], ready: ['나왔어요!', o.type === 'here' ? '픽업대에서 번호를 말하고 받아 가세요.' : '카운터에서 번호를 말하고 받아 가세요.'], done: ['맛있게 드세요', '또 들러 주세요.'], cancel: ['주문이 취소됐어요', '궁금한 점은 직원에게 물어봐 주세요.'] }[o.status] || ['', ''];
  if (first || !$('.done')) { app.innerHTML = `<div class="done"><p class="small">주문번호</p><span class="num">${o.no}</span><div id="st"></div></div>`; scrollTo(0, 0); }
  const keep = $('.walk'), html = `<h1>${head[0]}</h1><p>${head[1]}</p>${i < 0 ? '' : `<div class="walk" style="--p:${[10, 50, 90, 90][i]}"><img class="duck" src="assets/duck.webp" alt=""><i class="mark"></i><ol>${['접수', '만드는 중', '나왔어요'].map((t, k) => `<li class="${k <= i ? 'on' : ''}">${t}</li>`).join('')}</ol></div>`}
    ${o.items ? `<div class="bill">${o.items.map(l => `<div><span>${esc(l.n)} ${l.q}개<small>${esc(describe(l))}</small></span><span>${won(l.p * l.q)}</span></div>`).join('')}<div class="t"><span>모두</span><span>${won(o.total)}</span></div></div>
    ${o.pay === 'counter' && !o.paid && i >= 0 && i < 3 ? '<p style="font-weight:900;margin-bottom:18px">결제는 카운터에서 해 주세요.</p>' : ''}` : ''}
    <div class="acts"><button class="cr wide" data-a="more">더 주문하기</button>${o.status === 'new' ? '<button class="text" data-a="cancel">주문 취소하기</button>' : ''}</div>`;
  const from = keep?.style.getPropertyValue('--p'); $('#st').innerHTML = html;
  const w = $('.walk'); if (w && from && from !== w.style.getPropertyValue('--p')) { const to = w.style.getPropertyValue('--p'); w.style.setProperty('--p', from); w.offsetWidth; w.style.setProperty('--p', to); }
}

/* ---------- 누르기 ---------- */
const open = d => { if (!d.open) { d.showModal(); history.pushState({ d: 1 }, ''); } d.scrollTop = 0; };
for (const d of [sheet, cartBox]) { d.addEventListener('close', () => { if (history.state?.d) history.back(); if (d === cartBox && view === 'menu') menu(); }); d.addEventListener('click', e => { if (e.target === d && !d.oncancel) d.close(); }); }
addEventListener('popstate', () => { if (sheet.open) sheet.close(); if (cartBox.open && !cartBox.oncancel) cartBox.close(); });
cartBox.addEventListener('input', e => { if (e.target.matches('.note')) note = e.target.value; });
document.addEventListener('click', async e => {
  const b = e.target.closest('button'); if (!b || b.disabled) return; const d = b.dataset;
  if (d.cat) return $('#c-' + d.cat).scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' });
  if (d.m) { cur = fresh(item(d.m)); drawSheet(); return open(sheet); }
  if (d.o) { pick(cur, b); const f = `[data-o="${d.o}"][data-v="${d.v}"]`; drawSheet(); return $(f, sheet).focus({ preventScroll: true }); }
  if (d.pay) { pay = d.pay; return drawCart(); }
  if (d.l) { cart.set(+d.l, cart.lines[+d.l].q + +d.d); return drawCart(); }
  switch (d.a) {
    case 't-': case 't+': table = Math.min(store.tables || 99, Math.max(1, table + (d.a === 't+' ? 1 : -1))); start(); $(`[data-a="${d.a}"]`).focus(); break;
    case 'here': case 'togo': type = d.a; menu(); guest().catch(() => {}); break;
    case 'home': start(); scrollTo(0, 0); break;
    case 'last': done((active().at(-1) || orders.at(-1)).id); break;
    case 'more': if (type) { view = ''; menu(); } else start(); scrollTo(0, 0); break;
    case 'close': b.closest('dialog').close(); break;
    case 'q-': cur.q = Math.max(1, cur.q - 1); drawSheet(); break;
    case 'q+': cur.q = Math.min(20, cur.q + 1); drawSheet(); break;
    case 'add': cart.add(cur); sheet.close(); menu(); break;
    case 'cart': drawCart(); open(cartBox); break;
    case 'send': send(b); break;
    case 'cancel': if (confirm('이 주문을 취소할까요?')) F.updateDoc(F.doc(db, 'orders', showing), { status: 'cancel', statusAt: F.serverTimestamp() }).catch(() => toast('이미 만들기 시작해서 취소할 수 없어요. 직원에게 말씀해 주세요.')); break;
  }
});

start();
watchShop(() => { if (view === 'start') start(); else if (view === 'menu') menu(); if (sheet.open && item(cur.id).so) { sheet.close(); toast('방금 다 팔렸어요.'); } });
if (orders.length) guest().then(() => orders.forEach(o => follow(o.id))).catch(() => {});
