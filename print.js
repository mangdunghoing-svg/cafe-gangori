// 카페 강오리 재고와 인쇄: 떨어진 메뉴 그림을 인쇄 컴퓨터로 보낸다
import { esc, icon, CATS, MENU, item, toast, db, auth, F, day } from './common.js';
import { layout, size } from './pack.js';

const BASE = { mode: 'batch', low: 0, fill: 3, items: {} }, FULL = 5;   // 모아서 인쇄는 그림이 5개 모이면 자동으로 나간다
let stock = BASE, jobs = [], printers = [], pick = {}, offs = [], again = () => {};
const of = (s, id) => s.items[id] || {}, empty = (s, id, so) => so || (of(s, id).n != null && of(s, id).n <= s.low);
const want = (s, id, so) => empty(s, id, so) ? Math.max(0, s.fill - (so ? 0 : of(s, id).n || 0) - (of(s, id).pr || 0)) : 0;
const chosen = () => MENU.map(m => ({ id: m.id, q: pick[m.id] ?? want(stock, m.id, m.so) })).filter(x => x.q > 0);
const awake = p => p.seen && Date.now() - p.seen.toMillis() < 3e5;
export const lacking = () => MENU.filter(m => empty(stock, m.id, m.so)).length;

export function watchPrint(fn) {
  offs.forEach(f => f()); again = fn; const bad = e => console.warn(e.code), list = s => s.docs.map(d => ({ id: d.id, ...d.data() }));
  offs = [F.onSnapshot(F.doc(db, 'config/stock'), s => { stock = { ...BASE, ...s.data() }; fn(); }, bad),
    F.onSnapshot(F.query(F.collection(db, 'print_jobs'), F.where('todo', '==', true)), s => { jobs = list(s).sort((a, b) => (b.at?.toMillis() || Infinity) - (a.at?.toMillis() || Infinity)); fn(); }, bad),
    F.onSnapshot(F.collection(db, 'printers'), s => { printers = list(s); fn(); }, bad)];
}

// 재고, 품절, 인쇄 부탁을 한 번에 바꾼다. 새로 떨어진 메뉴가 있으면 고른 방식대로 인쇄도 보낸다
function edit(change, done = {}) {
  const S = F.doc(db, 'config/stock'), M = F.doc(db, 'config/menu');
  return F.runTransaction(db, async tx => {
    const a = (await tx.get(S)).data(), b = (await tx.get(M)).data()?.items || {}, s = { ...BASE, ...a, items: structuredClone(a?.items || {}) };
    const so = Object.fromEntries(MENU.map(m => [m.id, !!b[m.id]?.so])), was = { ...so }, before = MENU.filter(m => empty(s, m.id, so[m.id])).map(m => m.id), out = [];
    const send = (items, mode, more = {}) => { if (!more.test) for (const { id, q } of items) (s.items[id] ??= {}).pr = (of(s, id).pr || 0) + q; out.push({ items, mode, pages: layout(items, mode).length, ...more }); };
    change(s, so, send);
    if (s.mode !== 'off' && MENU.some(m => !before.includes(m.id) && empty(s, m.id, so[m.id]))) {
      const need = MENU.map(m => ({ id: m.id, q: want(s, m.id, so[m.id]) })).filter(x => x.q);
      if (s.mode === 'each') need.filter(x => !before.includes(x.id)).forEach(x => send([x], 'each', { auto: true }));
      else if (need.reduce((t, x) => t + x.q, 0) >= FULL) send(need, 'batch', { auto: true });
    }
    tx.set(S, s); const turn = Object.fromEntries(MENU.filter(m => so[m.id] !== was[m.id]).map(m => [m.id, { so: so[m.id] }])); if (Object.keys(turn).length) tx.set(M, { items: turn }, { merge: true });
    if (done.id) tx.set(F.doc(db, 'print_jobs', done.id), done.set, { merge: true });
    for (const j of out) tx.set(F.doc(F.collection(db, 'print_jobs')), { auto: false, ...j, status: 'new', todo: true, who: auth.currentUser?.email || '', day: day(), at: F.serverTimestamp() });
    return out;
  }).then(out => { const n = out.reduce((t, j) => t + j.pages, 0); if (n) toast(printers.some(awake) ? `인쇄 컴퓨터로 A4 ${n}장을 보냈어요.` : printers.length ? '인쇄 컴퓨터가 꺼져 있어요. 켜지면 바로 인쇄돼요.' : '인쇄 컴퓨터를 연결하면 바로 인쇄돼요.', 5000); return out; }, e => { console.warn(e.code || e); toast('바꾸지 못했어요. 인터넷 연결을 확인해 주세요.'); });
}
// 주문을 접수하면 그만큼 줄이고, 접수한 주문을 취소하면 되돌린다
export function used(order, sign) {
  const l = order.items.filter(x => of(stock, x.id).n != null); if (!l.length) return;
  return edit((s, so) => { for (const { id, q } of l) { const c = of(s, id); if (c.n == null) continue; const zero = c.n === 0; c.n = Math.max(0, c.n - sign * q); if (!c.n) so[id] = true; else if (zero) so[id] = false; } });
}
export const soldOut = (id, v) => edit((s, so) => { so[id] = v; const c = of(s, id); if (c.n != null) c.n = v ? 0 : c.n > s.low ? c.n : s.fill; if (!v && c.pr) c.pr = 0; });

/* ---------- 화면 ---------- */
const step = (k, id, v, name) => `<span class="step"><button data-${k}="${id}" data-v="-1" aria-label="${name} 줄이기">−</button><b>${v}</b><button data-${k}="${id}" data-v="1" aria-label="${name} 늘리기">+</button></span>`;
const names = l => l.map(x => `${item(x.id)?.name || x.id} ${x.q}`).join(', ');
const sheet = p => `<div class="sheet">${p.map(({ id, r, x, y }) => { const [w, h] = size(id), side = Math.max(w, h) * 1.007; return `<span style="width:${w / 2.97}%;height:${h / 2.1}%;left:${(x - w / 2) / 2.97}%;top:${(y - h / 2) / 2.1}%;transform:rotate(${r}deg)"><img src="assets/${id}.webp" alt="" style="width:${side / w * 100}%;left:${(1 - side / w) * 50}%"></span>`; }).join('')}</div>`;
const JOB = { new: '기다리는 중', printing: '인쇄하는 중', done: '인쇄했어요', error: '인쇄하지 못했어요' };
function job(j) {
  const t = j.at ? j.at.toDate().toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit', hour12: false }) : '';
  return `<div class="pj"><span><b class="${j.status === 'error' ? 'bad' : ''}">${JOB[j.status] || ''}${j.status === 'error' && j.err ? '. ' + esc(j.err) : ''}</b><small>${j.test ? '시험 인쇄' : esc(names(j.items))}</small><small>${t} ${j.mode === 'each' ? '하나씩' : '모아서'}, A4 ${+j.pages}장${j.auto ? ', 자동' : ''}</small></span>
    ${j.status === 'done' ? `<button class="cr" data-jf="${j.id}">${j.test ? '확인했어요' : '오려서 채웠어요'}</button>` : ''}${j.status === 'error' || j.status === 'done' ? `<button class="text" data-jr="${j.id}">다시 인쇄</button>` : ''}${j.status !== 'printing' || Date.now() - j.at?.toMillis() > 3e5 ? `<button class="text" data-jx="${j.id}">${j.status === 'done' ? '지우기' : '취소'}</button>` : ''}</div>`;
}
export function pPrint() {
  const c = chosen(), n = c.reduce((t, x) => t + x.q, 0), all = layout(c, 'batch'), one = layout(c, 'each');
  const MODE = { batch: ['모아서 인쇄', `떨어진 메뉴를 모아 두었다가 그림이 ${FULL}개가 되면 A4 한 장에 같이 인쇄해요.`], each: ['하나씩 인쇄', '메뉴가 떨어질 때마다 그 메뉴만 바로 인쇄해요.'], off: ['자동 인쇄 끄기', '아래에서 직접 골라 인쇄해요.'] };
  return `<div class="page wide"><h1>재고와 인쇄</h1>
  <div class="row"><span>${printers.length ? printers.map(p => `<span class="pr ${awake(p) ? 'on' : ''}"><b>${esc(p.name)}</b><small>${!awake(p) ? '꺼져 있어요. 컴퓨터와 인쇄 프로그램을 켜 주세요.' : p.err ? esc(p.err) : `켜져 있어요. ${esc(p.dev || '프린터를 골라 주세요')}`}</small><button class="text" data-pu="${esc(p.id)}">연결 끊기</button></span>`).join('') : '<b>연결된 인쇄 컴퓨터가 없어요</b>'}</span>${printers.length ? '<button class="text" data-a="ptest">시험 인쇄</button>' : ''}<button class="${printers.length ? 'text' : 'cr'}" data-a="pair">인쇄 컴퓨터 연결하기</button></div>
  <h2>떨어지면 자동으로</h2><i class="mark" style="--c:var(--blue)"></i><div class="am">${Object.entries(MODE).map(([k, [t]]) => `<button class="cr ${stock.mode === k ? '' : 'off'}" data-am="${k}" aria-pressed="${stock.mode === k}">${t}</button>`).join('')}</div><p>${MODE[stock.mode][1]}</p>
  <div class="row"><span>몇 개 남으면 떨어진 걸로 볼까요</span>${step('set', 'low', stock.low, '기준 개수')}</div><div class="row"><span>한 메뉴를 몇 개까지 채울까요</span>${step('set', 'fill', stock.fill, '채울 개수')}</div>
  ${jobs.length ? `<h2>보낸 인쇄</h2><i class="mark" style="--c:var(--green)"></i>${jobs.map(job).join('')}` : ''}
  <div class="two"><section><h2>메뉴 고르기</h2><i class="mark" style="--c:var(--orange)"></i><p>떨어진 메뉴는 저절로 골라져요. 남은 개수를 적어 두면 주문을 접수할 때마다 줄어들어요.</p>
    <div class="pk head"><span></span><span>메뉴</span><span>남은 개수</span><span>인쇄할 개수</span></div>
    ${CATS.map(k => MENU.filter(m => m.cat === k.id).map(m => { const s = of(stock, m.id), q = pick[m.id] ?? want(stock, m.id, m.so); return `<div class="pk ${q ? 'on' : ''}">${icon(m.id, m.so ? 'so' : '')}<span>${m.name}<small class="${empty(stock, m.id, m.so) ? 'bad' : ''}">${s.pr ? `${s.pr}개 인쇄함` : empty(stock, m.id, m.so) ? '떨어졌어요' : ''}</small></span>${step('st', m.id, s.n ?? '-', m.name + ' 남은 개수')}${step('pk', m.id, q, m.name + ' 인쇄할 개수')}</div>`; }).join('')).join('')}
    <div class="row"><span>남은 개수를 아직 안 적은 메뉴</span><button class="text" data-a="pstart">모두 ${stock.fill}개로 시작하기</button></div></section>
  <section class="side"><div class="stick"><h2>${n ? `그림 ${n}개를 골랐어요` : '고른 메뉴가 없어요'}</h2><i class="mark" style="--c:var(--yellow)"></i>
    <div class="go2"><button class="cr" data-pm="batch" ${n ? '' : 'disabled'}><span>모아서 인쇄<small>${n ? `A4 ${all.length}장` : '여러 메뉴를 한 장에'}</small></span></button><button class="cr" data-pm="each" ${n ? '' : 'disabled'}><span>하나씩 인쇄<small>${n ? `A4 ${one.length}장` : '메뉴마다 따로'}</small></span></button></div>
    ${n ? `<button class="text" data-a="pclear">고른 것 비우기</button><p>모아서 인쇄하면 이렇게 나와요.</p><div class="sheets">${all.slice(0, 6).map(sheet).join('')}</div>` : '<p>인쇄할 개수를 늘리면 여기에 모습이 보여요.</p>'}</div></section></div></div>`;
}

/* ---------- 누르기 ---------- */
export function printClick(d, box) {
  const v = +d.v, clamp = (n, a, b) => Math.min(b, Math.max(a, n));
  if (d.pk) { const m = item(d.pk); pick[d.pk] = clamp((pick[d.pk] ?? want(stock, d.pk, m.so)) + v, 0, 20); again(); }
  else if (d.st) edit((s, so) => { const c = s.items[d.st] ??= {}; if (c.n == null) { if (v > 0) c.n = 1; return; } c.n = clamp(c.n + v, 0, 99); if (c.n <= 0) so[d.st] = true; else if (c.n > s.low) so[d.st] = false; });
  else if (d.set) edit(s => { s[d.set] = d.set === 'low' ? clamp(s.low + v, 0, s.fill - 1) : clamp(s.fill + v, Math.max(1, s.low + 1), 10); });
  else if (d.am) edit(s => { s.mode = d.am; });
  else if (d.pm) { const c = chosen(); pick = Object.fromEntries(c.map(x => [x.id, 0])); edit((s, so, send) => send(c, d.pm)).then(r => { pick = r ? {} : Object.fromEntries(c.map(x => [x.id, x.q])); again(); }); }
  else if (d.jf) { const j = jobs.find(x => x.id === d.jf); edit((s, so) => { if (!j.test) for (const { id, q } of j.items) { const c = s.items[id] ??= {}; if (c.n != null) c.n += q; c.pr = Math.max(0, (c.pr || 0) - q); so[id] = false; } }, { id: j.id, set: { todo: false } }); }
  else if (d.jx) { const j = jobs.find(x => x.id === d.jx); edit(s => { if (!j.test) for (const { id, q } of j.items) { const c = s.items[id] ??= {}; c.pr = Math.max(0, (c.pr || 0) - q); } }, { id: j.id, set: j.status === 'done' ? { todo: false } : { todo: false, status: 'cancel' } }); }
  else if (d.jr) F.updateDoc(F.doc(db, 'print_jobs', d.jr), { status: 'new', err: '' }).then(() => toast('다시 보냈어요.'), () => toast('보내지 못했어요.'));
  else if (d.pu) { if (confirm('이 인쇄 컴퓨터와 연결을 끊을까요?')) F.deleteDoc(F.doc(db, 'printers', d.pu)).catch(() => toast('끊지 못했어요.')); }
  else if (d.a === 'pclear') { pick = Object.fromEntries(MENU.map(m => [m.id, 0])); again(); }
  else if (d.a === 'pstart') edit((s, so) => { for (const m of MENU) { const c = s.items[m.id] ??= {}; if (c.n == null) c.n = so[m.id] ? 0 : s.fill; } });
  else if (d.a === 'ptest') edit((s, so, send) => send([{ id: 'cookie', q: 1 }], 'each', { test: true }));
  else if (d.a === 'pair') { box.onclose = null; box.innerHTML = '<h2>인쇄 컴퓨터 연결하기</h2><p>인쇄 컴퓨터에서 <b>강오리 인쇄</b>를 켜면 보이는 번호 6자리를 적어 주세요.</p><form id="pf"><input class="in2 code" name="c" inputmode="numeric" maxlength="7" required autocomplete="off" aria-label="연결 번호 6자리"><p class="bad" role="alert"></p><button class="cr">연결하기</button></form><p><a href="https://github.com/mangdunghoing-svg/cafe-gangori/releases/latest/download/GangoriPrint-Setup.exe">인쇄 프로그램 받기 (윈도우)</a></p><button class="text" data-a="x">닫기</button>'; box.showModal(); box.querySelector('input').focus(); }
  else return false;
  return true;
}
export async function pair(f, box) {
  const c = f.c.value.replace(/\D/g, ''), say = t => { f.querySelector('.bad').textContent = t; }; if (c.length !== 6) return say('번호 6자리를 적어 주세요.');
  try {
    const s = await F.getDoc(F.doc(db, 'print_pair', c)), p = s.data(); if (!p || Date.now() - p.at?.toMillis() > 36e5) return say('없는 번호예요. 인쇄 컴퓨터에 보이는 번호를 다시 확인해 주세요.');
    await F.setDoc(F.doc(db, 'printers', p.uid), { name: p.name, at: F.serverTimestamp(), seen: F.serverTimestamp() }); F.deleteDoc(F.doc(db, 'print_pair', c)).catch(() => {}); box.close(); toast(`${p.name} 컴퓨터를 연결했어요.`);
  } catch (e) { console.warn(e.code); say('연결하지 못했어요. 잠시 뒤 다시 해 주세요.'); }
}
