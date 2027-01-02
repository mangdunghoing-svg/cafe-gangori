// 카페 강오리 주문확인 (직원용)
import { $, esc, won, icon, day, SIGN, SITES, CATS, MENU, STATUS, store, describe, toast, wakeSound, ding, keepAwake, connect, watchShop, auth, db, F, item, unit } from './common.js';
import { watchPrint, pPrint, printClick, pair, used, soldOut, lacking } from './print.js';
import { watchCookies, munched, tryCrunch } from './crunch.js?v=3';
import { watchPromo, pPromo, promoClick, promoType } from './promo-edit.js';

connect('staff');
const VER = 4;   // 고칠 때마다 version.json과 같이 올린다
const app = $('#app'), box = $('#box');
let user = null, page = 'orders', seg = 'new', today = day(), orders = [], loaded = false, off = null, board = '', owner = false, staff = [], past = null, back = 0, soundOn = true, denied = false;
const TABS = { orders: '주문', menu: '메뉴', print: '인쇄', promo: '홍보', tags: 'NFC 태그', log: '기록', set: '설정' };
const url = t => location.origin + (t === 'cookie' ? SITES.cookie : SITES.order + (t ? '?t=' + t : '')), label = t => t === 'cookie' ? '쿠키' : t ? t + '번 테이블' : '포장';

/* ---------- 로그인 ---------- */
function gate(msg) {
  app.innerHTML = `<div class="in">${SIGN}<h1>주문확인</h1>${msg ? `<p>${msg}</p>` : '<p>사장님이나 직원 계정으로 로그인해 주세요.</p>'}<button class="cr" data-a="login">${msg ? '다른 계정으로 로그인' : 'Google로 로그인'}</button></div>`;
}
async function login() {
  wakeSound(); const p = new F.GoogleAuthProvider(); p.setCustomParameters({ prompt: 'select_account' });
  try { await F.signInWithPopup(auth, p); } catch (e) { console.warn(e.code); if (!/closed|cancelled/.test(e.code)) toast(e.code === 'auth/popup-blocked' ? '로그인 창이 막혔어요. 주소창 옆에서 팝업을 허용해 주세요.' : '로그인하지 못했어요. 크롬에서 다시 열어 주세요.', 6000); }
}
F.onAuthStateChanged(auth, u => {
  off?.(); off = null; loaded = false; denied = false; orders = []; user = u && !u.isAnonymous ? u : null;
  if (!user) return gate();
  F.getDocs(F.collection(db, 'staff')).then(s => { owner = true; staff = s.docs.map(d => d.id); if (page === 'set') draw(); }).catch(() => { owner = false; });
  F.getDoc(F.doc(db, 'config/board')).then(s => { board = JSON.stringify(s.data() || {}); }).catch(() => {}).finally(listen); watchPrint(() => { if (page === 'print' || page === 'menu') draw(); else if (user && !denied) mark(); }); watchPromo(() => { if (page === 'promo') draw(); });
  draw(); keepAwake();
});

/* ---------- 실시간 주문 ---------- */
function listen() {
  off?.(); today = day(); watchCookies(() => orders, () => soundOn, () => { if (page === 'orders') draw(); });
  off = F.onSnapshot(F.query(F.collection(db, 'orders'), F.where('day', '==', today)), s => {
    const news = loaded && s.docChanges().some(c => c.type === 'added' && c.doc.data().status === 'new');
    orders = s.docs.map(d => ({ id: d.id, ...d.data() })).sort((a, b) => a.no - b.no); loaded = true;
    if (news) ring(); if (page === 'orders' || page === 'log') draw(); post();
  }, e => { console.warn(e.code); if (e.code === 'permission-denied') { denied = true; gate(`${esc(user?.email)} 계정은 주문을 볼 수 없어요.<br>사장님에게 직원으로 추가해 달라고 하세요.`); } });
}
const ring = () => { if (!soundOn) return; ding([988, 784, 988, 784]); navigator.vibrate?.([200, 100, 200]); };
const waiting = () => orders.filter(o => o.status === 'new').length;
setInterval(() => { if (!user || denied) return; if (day() !== today) listen(); if (waiting()) ring(); if (page === 'orders') draw(); }, 20000);
// 키오스크 첫 화면과 호출 화면에 보이는 번호
function post() {
  const n = s => orders.filter(o => o.status === s).map(o => o.no), b = { day: today, making: n('making').slice(0, 20), ready: n('ready').slice(-20), busy: [...n('new'), ...n('making')].slice(0, 90) }, j = JSON.stringify(b);
  if (j !== board) { board = j; F.setDoc(F.doc(db, 'config/board'), b, { merge: true }).catch(e => console.warn(e.code)); }
}
// 호출 화면에서 한 번 더 읽기
const again = no => F.setDoc(F.doc(db, 'config/board'), { call: { no, t: Date.now() } }, { merge: true }).then(() => toast(`${no}번을 다시 불렀어요.`), () => toast('부르지 못했어요. 인터넷 연결을 확인해 주세요.'));
const change = (id, v) => F.updateDoc(F.doc(db, 'orders', id), v).catch(() => toast('바꾸지 못했어요. 인터넷 연결을 확인해 주세요.'));

/* ---------- 화면 ---------- */
const badge = () => `<em id="lack" ${lacking() ? '' : 'hidden'}>${lacking()}</em>`, mark = () => { const e = $('#lack'); if (e) e.outerHTML = badge(); };
function draw() {
  if (!user || denied) return; const f = document.activeElement; if (f?.matches?.('input,textarea') && app.contains(f) && page !== 'orders') return;
  const h = `<header><img src="assets/gangori.webp" alt="강오리"><nav>${Object.entries(TABS).map(([k, t]) => `<button data-p="${k}" style="--c:var(--orange)" aria-current="${k === page}">${t}${k === 'print' ? badge() : ''}<i class="mark"></i></button>`).join('')}</nav>
    <div class="right"><button data-a="sound" aria-pressed="${soundOn}">${soundOn ? '소리 켜짐' : '소리 꺼짐'}</button><button class="sw" role="switch" aria-checked="${store.open}" data-a="open"><i></i>${store.open ? '주문 받는 중' : '주문 안 받음'}</button></div></header>`;
  app.innerHTML = h + { orders: pOrders, menu: pMenu, print: pPrint, promo: pPromo, tags: pTags, log: pLog, set: pSet }[page]();
}
const ago = o => { const m = o.at ? Math.floor((Date.now() - o.at.toMillis()) / 6e4) : 0; return `<small class="${m >= 10 && o.status !== 'ready' ? 'late' : ''}">${m < 1 ? '방금' : m + '분 전'}</small>`; };
function card(o) {
  const real = o.items.reduce((a, l) => a + (item(l.id) ? unit(l) : 0) * l.q, 0), where = o.type === 'here' ? (o.table ? `${o.table}번 테이블` : '먹고 가기') : '포장';
  const next = { new: ['making', '접수하기'], making: ['ready', '다 만들었어요'], ready: ['done', '건네줬어요'] }[o.status];
  return `<article class="o" data-no="${+o.no}"><div class="h"><span class="num">${+o.no}</span><div>${where}${o.src === 'kiosk' ? ', 키오스크' : ''}${ago(o)}${munched(+o.no) ? `<small class="mun"><img src="assets/cookie.webp" alt="">쿠키 ${munched(+o.no)}번</small>` : ''}</div></div>
    <ul>${o.items.map(l => `<li>${item(l.id) ? icon(l.id) : '<i></i>'}<span>${esc(item(l.id)?.name || l.n)}<small>${esc(describe(l))}</small></span><b>${+l.q}</b></li>`).join('')}</ul>
    ${o.note ? `<p class="memo">“${esc(o.note)}”</p>` : ''}
    <div class="money"><span>${won(o.total)}${real !== o.total ? ` <span class="bad">지금 가격은 ${won(real)}</span>` : ''}</span>${o.pay === 'demo' ? '<span>연습 결제</span>' : `<button data-id="${o.id}" data-paid="${!o.paid}">${o.paid ? '돈 받음' : '<span class="bad">돈 받음 표시하기</span>'}</button>`}</div>
    <div class="go"><button class="cr" data-id="${o.id}" data-to="${next[0]}">${next[1]}</button>${o.status === 'ready' ? `<button class="text" data-again="${+o.no}">다시 부르기</button>` : `<button class="text" data-id="${o.id}" data-to="cancel">취소</button>`}</div></article>`;
}
function pOrders() {
  const c = [['new', '새 주문', 'var(--red)'], ['making', '만드는 중', 'var(--orange)'], ['ready', '나왔어요', 'var(--green)']], of = s => orders.filter(o => o.status === s);
  return `${soundOn && wakeSoundState() !== 'running' ? '<button class="alert" data-a="wake">여기를 눌러야 새 주문 소리가 나요</button>' : ''}<div class="seg">${c.map(([s, t]) => `<button data-seg="${s}" class="${seg === s ? 'on' : ''}">${t} ${of(s).length}</button>`).join('')}</div>
    <div class="cols">${c.map(([s, t, k]) => `<section class="col ${seg === s ? 'on' : ''}"><h2>${t}<span>${of(s).length}</span></h2><i class="mark" style="--c:${k}"></i>${of(s).map(card).join('') || `<p class="none">${!loaded ? '불러오는 중이에요' : { new: '새 주문이 오면 여기에 떠요.', making: '접수한 주문이 여기로 와요.', ready: '다 만든 주문이 여기로 와요.' }[s]}</p>`}</section>`).join('')}</div>`;
}
// 새 버전이 올라오면 알려 주고, 누르면 저장해 둔 예전 파일까지 바꿔서 다시 연다
async function newer() { try { const v = await (await fetch('version.json?' + Date.now(), { cache: 'no-store' })).json(); if (v.staff > VER && !$('#newer')) document.body.insertAdjacentHTML('beforeend', '<button id="newer" data-a="newer">새 버전이 나왔어요. 여기를 눌러 주세요</button>'); } catch {} }
setInterval(newer, 60000); addEventListener('focus', newer); newer();
async function renew() { await Promise.all([location.href, 'staff.js', 'staff.css', 'common.js', 'print.js', 'pack.js', 'promo-edit.js', 'promo-data.js', 'crunch.js?v=3', 'crunch.js', 'crunch-sound.js', 'lib/firebase.js'].map(f => fetch(f, { cache: 'reload' }).catch(() => {}))); location.reload(); }
let state = ''; const wakeSoundState = () => state;
const pMenu = () => `<div class="page"><h1>메뉴</h1><p>가격을 고치거나 다 팔린 메뉴를 표시하면 손님 화면과 키오스크에 바로 바뀌어요.</p>${CATS.map(c => `<h2>${c.ko}</h2><i class="mark" style="--c:${c.c}"></i>${MENU.filter(m => m.cat === c.id).map(m => `<div class="m">${icon(m.id, m.so ? 'so' : '')}<span>${m.name}</span><label><input class="in2" inputmode="numeric" data-price="${m.id}" value="${m.price}" aria-label="${m.name} 가격">원</label><button class="sw" role="switch" aria-checked="${!m.so}" data-so="${m.id}" aria-label="${m.name} 판매"><i></i>${m.so ? '품절' : '판매'}</button></div>`).join('')}`).join('')}</div>`;
const qr = t => { const q = F.qrcode(0, 'M'); q.addData(t); q.make(); return q.createSvgTag({ cellSize: 4, margin: 0, scalable: true }); };
const pTags = () => `<div class="page"><h1>NFC 태그</h1><div class="no"><p>${'NDEFReader' in window ? '테이블을 고르고 <b>태그에 쓰기</b>를 누른 다음, 휴대폰 뒷면을 빈 NFC 스티커에 대 주세요.' : '이 기기에서는 태그에 바로 쓸 수 없어요. 갤럭시 크롬에서 이 화면을 열면 쓸 수 있어요. NFC 앱에 주소를 붙여 넣어도 돼요.'}</p><p>NFC가 안 되는 휴대폰은 QR을 찍으면 돼요.</p>
  <div class="row"><span>테이블 수</span><span class="step"><button data-n="-1" aria-label="테이블 줄이기">−</button><b>${store.tables}</b><button data-n="1" aria-label="테이블 늘리기">+</button></span><button class="text" data-a="print">모두 인쇄하기</button></div></div>
  <div class="tags">${['cookie', ...[...Array(store.tables + 1).keys()].map(i => i < store.tables ? i + 1 : 0)].map(t => `<div class="tag fr">${t === 'cookie' ? '<img class="ckt" src="assets/cookie.webp" alt="쿠키">' : `<span class="num">${t || '포장'}</span>`}${qr(url(t))}<p>${t === 'cookie' ? '휴대폰을 대고 쿠키를 누르면 직원에게 와그작 소리가 나요' : '휴대폰을 대거나 찍어서 주문하세요'}</p><button class="cr no" data-w="${t}" ${'NDEFReader' in window ? '' : 'hidden'}>태그에 쓰기</button><button class="text no" data-copy="${t}">주소 복사</button></div>`).join('')}</div></div>`;
function pLog() {
  const list = back ? past : orders, ok = (list || []).filter(o => o.status !== 'cancel'), d = day(back), time = o => o.at?.toDate().toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit', hour12: false }) || '';
  return `<div class="page"><h1>${+d.slice(4, 6)}월 ${+d.slice(6)}일 기록</h1><button class="text" data-back="-1">하루 전</button>${back ? '<button class="text" data-back="1">하루 뒤</button>' : ''}
    <div class="tot"><div>주문<b>${ok.length}건</b></div><div>주문 금액<b>${won(ok.reduce((a, o) => a + o.total, 0))}</b></div><div>받은 돈<b>${won(ok.filter(o => o.paid).reduce((a, o) => a + o.total, 0))}</b></div></div>
    ${list ? [...list].reverse().map(o => `<div class="r ${o.status === 'cancel' ? 'x' : ''}"><b>${+o.no}</b><span>${time(o)}</span><span>${o.items.map(l => `${esc(l.n)} ${+l.q}`).join(', ')}</span><span>${won(o.total)}, ${STATUS[o.status]}</span></div>`).join('') || '<p>이날은 주문이 없어요.</p>' : '<p>불러오는 중이에요.</p>'}</div>`;
}
const pSet = () => `<div class="page"><h1>설정</h1><div class="row"><span>연습 결제 보이기</span><button class="sw" role="switch" aria-checked="${store.demo}" data-a="demo"><i></i>${store.demo ? '켜짐' : '꺼짐'}</button></div><p>연습 결제는 결제하는 척만 해요. 진짜 가게로 쓸 때는 꺼 주세요.</p>
  <div class="row"><span>와그작 소리</span><button class="cr" data-a="crunch">소리 들어 보기</button></div>
  ${owner ? `<h2>직원</h2><p>추가한 사람은 자기 Google 계정으로 로그인해서 주문을 볼 수 있어요.</p>${staff.map(s => `<div class="row"><span>${esc(s)}</span><button class="text" data-del="${esc(s)}">빼기</button></div>`).join('')}<form class="row" id="sf"><input class="in2 l" name="e" type="email" required placeholder="직원 Gmail 주소" aria-label="직원 Gmail 주소"><button class="cr">추가하기</button></form>` : ''}
  <h2>사이트</h2><div class="row"><span>손님 주문</span><a href="${SITES.order}" target="_blank">열기</a></div><div class="row"><span>키오스크</span><a href="${SITES.kiosk}" target="_blank">열기</a></div><div class="row"><span>호출</span><a href="${SITES.call}" target="_blank">열기</a></div><div class="row"><span>홍보 방송</span><a href="${SITES.promo}" target="_blank">열기</a></div><div class="row"><span>와그작 쿠키</span><a href="${SITES.cookie}" target="_blank">열기</a></div>
  <h2>계정</h2><div class="row"><span>${esc(user.email)}</span><button class="text" data-a="logout">로그아웃</button></div></div>`;

/* ---------- 누르기 ---------- */
const shop = v => F.setDoc(F.doc(db, 'config/store'), { ...store, ...v }).catch(() => toast('바꾸지 못했어요.'));
const one = (id, v) => F.setDoc(F.doc(db, 'config/menu'), { items: { [id]: v } }, { merge: true }).catch(() => toast('바꾸지 못했어요.'));
async function write(t) {
  const c = new AbortController(); box.innerHTML = `<h2>${label(t)} 태그</h2><p>휴대폰 뒷면을 NFC 스티커에 대 주세요.</p><button class="cr off" data-a="x">그만하기</button>`; box.showModal(); box.onclose = () => c.abort();
  try { await new NDEFReader().write({ records: [{ recordType: 'url', data: url(t) }] }, { signal: c.signal }); ding(); navigator.vibrate?.(200); box.close(); toast(`${label(t)} 태그를 만들었어요.`); }
  catch (e) { if (c.signal.aborted) return; box.close(); toast(e.name === 'NotAllowedError' ? 'NFC 사용을 허용해 주세요.' : e.name === 'NotReadableError' ? '휴대폰 설정에서 NFC를 켜 주세요.' : '태그에 쓰지 못했어요. 다시 대 주세요.', 5000); }
}
async function look(n) {
  back = Math.min(0, back + n); past = null; draw(); if (!back) return; const d = day(back);
  const s = await F.getDocs(F.query(F.collection(db, 'orders'), F.where('day', '==', d))).catch(() => null); if (d !== day(back)) return;
  past = s ? s.docs.map(x => x.data()).sort((a, b) => a.no - b.no) : []; draw();
}
document.addEventListener('click', async e => {
  state = wakeSound() || state; setTimeout(() => { const s = wakeSound(); if (s !== state) { state = s; if (page === 'orders') draw(); } }, 250);
  const b = e.target.closest('button'); if (!b || b.disabled) return; const d = b.dataset;
  if (d.p) { page = d.p; back = 0; draw(); scrollTo(0, 0); }
  else if (d.seg) { seg = d.seg; draw(); }
  else if (d.to) { if (d.to === 'cancel' && !confirm('이 주문을 취소할까요?')) return; b.disabled = true; const o = orders.find(x => x.id === d.id), was = o?.status; change(d.id, { status: d.to, statusAt: F.serverTimestamp() }); if (was === 'new' && d.to === 'making') used(o, 1); else if (was === 'making' && d.to === 'cancel') used(o, -1); }
  else if (d.again) again(+d.again);
  else if (d.paid) change(d.id, { paid: d.paid === 'true' });
  else if (d.so) soldOut(d.so, !item(d.so).so);
  else if (d.n) shop({ tables: Math.min(60, Math.max(1, store.tables + +d.n)) });
  else if (d.w) write(d.w === 'cookie' ? d.w : +d.w);
  else if (d.copy) { const u = url(d.copy === 'cookie' ? d.copy : +d.copy); navigator.clipboard.writeText(u).then(() => toast('주소를 복사했어요.'), () => prompt('이 주소를 복사하세요', u)); }
  else if (d.back) look(+d.back);
  else if (d.del) { if (confirm(`${d.del} 님을 직원에서 뺄까요?`)) F.deleteDoc(F.doc(db, 'staff', d.del)).then(() => { staff = staff.filter(s => s !== d.del); draw(); }, () => toast('빼지 못했어요.')); }
  else if (!printClick(d, box) && !promoClick(d)) switch (d.a) {
    case 'login': login(); break;
    case 'newer': b.textContent = '바꾸고 있어요'; renew(); break;
    case 'crunch': b.disabled = true; tryCrunch().then(ok => { b.disabled = false; if (!ok) toast('소리가 막혀 있어요. 기기 소리를 켜고 다시 눌러 주세요.'); }); break;
    case 'logout': F.signOut(auth); break;
    case 'sound': soundOn = !soundOn; draw(); if (soundOn) ding(); break;
    case 'open': shop({ open: !store.open }); break;
    case 'demo': shop({ demo: !store.demo }); break;
    case 'print': print(); break;
    case 'x': box.close(); break;
  }
});
app.addEventListener('change', promoType); app.addEventListener('input', promoType);
box.addEventListener('submit', e => { if (e.target.id === 'pf') { e.preventDefault(); pair(e.target, box); } });
app.addEventListener('change', e => { const id = e.target.dataset.price; if (!id) return; const n = Math.round(+e.target.value.replace(/[^0-9]/g, '')); if (e.target.value.trim() && n <= 1e5) { one(id, { p: n }); toast(`${item(id).name} ${won(n)}`); } else e.target.value = item(id).price; });
app.addEventListener('submit', e => { e.preventDefault(); const v = e.target.e.value.trim().toLowerCase(); F.setDoc(F.doc(db, 'staff', v), { at: F.serverTimestamp() }).then(() => { staff = [...new Set([...staff, v])]; document.activeElement.blur(); draw(); toast('직원을 추가했어요.'); }, () => toast('추가하지 못했어요.')); });
watchShop(() => { if (user) draw(); });
