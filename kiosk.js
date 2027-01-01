// 카페 강오리 키오스크
import { $, esc, won, icon, day, wait, SIGN, CATS, MENU, store, Cart, item, unit, fresh, describe, options, pick, toast, wakeSound, ding, keepAwake, connect, guest, watchShop, placeOrder, db, F } from './common.js';

connect('kiosk');
const app = $('#app'), box = $('#box');
let cart = new Cart(), view = 'home', type = '', cat = CATS[0].id, cur = null, board = {}, last = null, idle, left, tick, tap = null, busy = false;

function home() {
  view = 'home'; cart = new Cart(); type = ''; cat = CATS[0].id; clearInterval(tick); if (box.open) box.close();
  const b = board.day === day() ? board : {}, r = (b.ready || []).slice(-6), m = (b.making || []).slice(0, 8);
  app.innerHTML = `<div class="home" ${store.open ? 'data-a="type"' : ''}>${SIGN}${store.open ? '<button class="cr go" data-a="type">눌러서 주문하기</button>' : '<h1>지금은 주문을 받지 않아요</h1>'}
    <div class="board">${r.length ? `<div>나왔어요 ${r.map(n => `<span class="num">${+n}</span>`).join('')}</div>` : ''}${m.length ? `<div>만드는 중 ${m.map(n => `<span class="mk">${+n}</span>`).join('')}</div>` : ''}</div></div>`;
}
function choose() {
  view = 'type';
  app.innerHTML = `<div class="type"><h1>어디서 드실 건가요?</h1><div class="two"><button class="cr" data-a="here"><img src="assets/cappuccino.webp" alt="">먹고 갈게요</button><button class="cr" data-a="togo"><img src="assets/americano.webp" alt="">가져갈게요</button></div><button class="text" data-a="home">처음으로</button></div>`;
}
function shop(keep) {
  const y = keep ? $('.list')?.scrollTop : 0, y2 = $('.lines')?.scrollTop; view = 'shop';
  app.innerHTML = `<div class="shop"><nav class="tabs" aria-label="메뉴 종류"><img src="assets/gangori.webp" alt="강오리">${CATS.map(c => `<button data-cat="${c.id}" style="--c:${c.c}" aria-current="${c.id === cat}">${c.ko}<i class="mark"></i></button>`).join('')}</nav>
    <div class="list">${MENU.filter(m => m.cat === cat).map(m => `<button data-m="${m.id}" ${m.so ? 'disabled' : ''}>${icon(m.id, m.so ? 'so' : '')}<b>${m.name}</b><span>${m.so ? '다 팔렸어요' : won(m.price)}</span></button>`).join('')}</div>
    <aside class="side"><h2>${type === 'here' ? '먹고 가기' : '가져가기'}</h2><div class="lines">${cart.count ? cart.lines.map((l, i) => `<div class="line"><div><b>${item(l.id).name}</b><small>${describe(l)}</small><small>${won(unit(l) * l.q)}</small></div><span class="step"><button data-l="${i}" data-d="-1" aria-label="${item(l.id).name} 하나 빼기">−</button><b>${l.q}</b><button data-l="${i}" data-d="1" aria-label="${item(l.id).name} 하나 더">+</button></span></div>`).join('') : '<div class="empty"><img src="assets/duck.webp" alt="">메뉴를 누르면 여기에 담겨요</div>'}</div>
    <div><div class="sum"><span>${cart.count}개</span><b>${won(cart.total)}</b></div><button class="cr" data-a="pay" ${cart.count ? '' : 'disabled'}>결제하기</button><button class="text" data-a="home">처음으로</button></div></aside></div>`;
  $('.list').scrollTop = y || 0; $('.lines').scrollTop = keep === 'end' ? 1e6 : y2 || 0;
}
function drawItem() {
  const m = item(cur.id);
  box.innerHTML = `<div class="pick">${icon(m.id)}<div><h2>${m.name}</h2><p>${won(m.price)}</p></div></div>${options(m, cur)}
    <div class="foot"><span class="step"><button data-a="q-" aria-label="하나 빼기">−</button><b>${cur.q}</b><button data-a="q+" aria-label="하나 더">+</button></span><button class="cr off" data-a="close">취소</button><button class="cr" data-a="add">${won(unit(cur) * cur.q)} 담기</button></div>`;
}
const show = () => { if (!box.open) box.showModal(); box.scrollTop = 0; };

/* ---------- 결제 ---------- */
function pay() {
  if (cart.dropSoldOut()) { shop(true); return toast('방금 다 팔린 메뉴를 뺐어요. 다시 확인해 주세요.'); }
  if (!store.demo) return send('counter');
  box.innerHTML = `<div class="ask"><h2>${won(cart.total)}</h2><div class="opts"><button class="cr" data-a="counter">카운터에서 결제</button><button class="cr" data-a="tap">NFC 연습 결제</button></div><p>연습 결제는 결제하는 척만 해요. 실제로 돈이 나가지 않아요.</p><button class="text" data-a="close">더 고를래요</button></div>`; show();
}
async function nfc() {
  box.innerHTML = `<div class="ask"><h2>카드나 휴대폰을 대 주세요</h2><button class="nfc" data-a="paid" aria-label="연습 결제하기"><img src="assets/duck.webp" alt=""></button><p>그림을 눌러도 돼요. 카드 정보는 읽지 않고, 돈도 나가지 않아요.</p><button class="text" data-a="pay">뒤로</button></div>`; show();
  if (!('NDEFReader' in window)) return;
  try { tap = new AbortController(); const r = new NDEFReader(); r.onreading = r.onreadingerror = () => send('demo'); await r.scan({ signal: tap.signal }); } catch (e) { console.warn(e.name); }
}
const noTap = () => { tap?.abort(); tap = null; };
async function send(how) {
  if (busy) return; busy = true; noTap();
  box.innerHTML = '<div class="ask"><img src="assets/duck.webp" alt="" width="150"><h2>주문을 보내고 있어요</h2></div>'; show();
  try { if (how === 'demo') { ding([1568], 0); await wait(900); } last = await placeOrder({ src: 'kiosk', type, table: 0, cart, pay: how }); box.close(); end(how); }
  catch (e) { box.close(); toast(e.msg || '주문을 보내지 못했어요. 직원에게 말씀해 주세요.', 6000); }
  busy = false;
}
function end(how) {
  view = 'end'; let n = 12; ding([784, 988, 1175]);
  app.innerHTML = `<div class="end"><h1>주문번호</h1><span class="num">${last.no}</span><p>${how === 'counter' ? '카운터에서 이 번호로 결제해 주세요.' : '번호를 부르면 받으러 와 주세요.'}</p><button class="cr" data-a="home"><span>확인 <span id="n">${n}</span></span></button></div>`;
  clearInterval(tick); tick = setInterval(() => { if (--n < 1) home(); else $('#n').textContent = n; }, 1000);
}

/* ---------- 한참 안 누르면 처음으로 ---------- */
function still() {
  clearTimeout(idle); if (view === 'home' || view === 'end') return;
  idle = setTimeout(() => {
    if (busy) return still(); noTap(); left = 15;
    box.innerHTML = `<div class="ask"><h2>계속 주문하시겠어요?</h2><p><span id="n">${left}</span>초 뒤에 처음 화면으로 돌아가요.</p><div class="opts"><button class="cr off" data-a="home">처음으로</button><button class="cr" data-a="close">계속할게요</button></div></div>`; show();
    clearInterval(tick); tick = setInterval(() => { if (--left < 1) home(); else if ($('#n')) $('#n').textContent = left; }, 1000);
  }, 60000);
}
box.addEventListener('cancel', e => { if (busy) e.preventDefault(); });
box.addEventListener('close', () => { noTap(); if (view !== 'end') clearInterval(tick); });
document.addEventListener('contextmenu', e => e.preventDefault());

document.addEventListener('click', e => {
  const b = e.target.closest('button,[data-a]'); if (!b || b.disabled) return still(); const d = b.dataset;
  if (d.cat) { cat = d.cat; shop(); } else if (d.m) { cur = fresh(item(d.m)); drawItem(); show(); }
  else if (d.o) { pick(cur, b); drawItem(); } else if (d.l) { cart.set(+d.l, cart.lines[+d.l].q + +d.d); shop(true); }
  else switch (d.a) {
    case 'type': choose(); wakeSound(); keepAwake(); if (!document.fullscreenElement) document.documentElement.requestFullscreen?.({ navigationUI: 'hide' }).catch(() => {}); guest().catch(() => {}); break;
    case 'here': case 'togo': type = d.a; shop(); break;
    case 'home': if (view === 'shop' && cart.count && !box.open) { box.innerHTML = `<div class="ask"><h2>담은 메뉴를 모두 지울까요?</h2><div class="opts"><button class="cr off" data-a="home">지우고 처음으로</button><button class="cr" data-a="close">계속 주문할게요</button></div></div>`; show(); } else home(); break;
    case 'q-': cur.q = Math.max(1, cur.q - 1); drawItem(); break;
    case 'q+': cur.q = Math.min(20, cur.q + 1); drawItem(); break;
    case 'add': cart.add(cur); box.close(); shop('end'); break;
    case 'close': box.close(); break;
    case 'pay': noTap(); pay(); break;
    case 'counter': send('counter'); break;
    case 'tap': nfc(); break;
    case 'paid': send('demo'); break;
  }
  still();
});

home(); keepAwake();
watchShop(() => { if (view === 'home') home(); else if (view === 'shop') shop(true); });
F.onSnapshot(F.doc(db, 'config/board'), s => { board = s.data() || {}; if (view === 'home') home(); }, () => {});
