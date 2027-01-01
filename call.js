// 카페 강오리 호출 화면: 나온 번호를 크게 보여 주고 소리 내어 읽어 줌
import { $, day, wait, SIGN, toast, wakeSound, ding, keepAwake, connect, db, F } from './common.js';

connect('call');
const app = $('#app'), synth = window.speechSynthesis;
let on = false, board = {}, seen = null, callT = 0, line = [], busy = false, now = 0, last = 0, utter;

/* ---------- 읽기 ---------- */
// 12 → 십이 (그냥 숫자로 주면 '열두 번'으로 읽는 기기가 있음)
const sino = n => [...String(n)].map((d, i, a) => d === '0' ? '' : (d === '1' && i < a.length - 1 ? '' : '영일이삼사오육칠팔구'[d]) + ['', '십', '백', '천'][a.length - 1 - i]).join('');
const words = n => `주문번호 ${sino(n)}번 고객님, 주문하신 메뉴가 나왔습니다.`;
const bad = new Set(), korean = () => (synth?.getVoices() || []).filter(v => /^ko/i.test(v.lang) && !bad.has(v.voiceURI));
const voice = () => { const k = korean(); return k.find(v => /natural|online/i.test(v.name)) || k.find(v => /google|yuna|유나/i.test(v.name)) || k[0]; };
synth?.getVoices();
const speak = text => new Promise(ok => {
  if (!synth) return ok(false);
  const v = voice(), u = utter = new SpeechSynthesisUtterance(text), stop = setTimeout(() => { synth.cancel(); end(false); }, 12000);
  let t = Date.now(); // 소리 없이 바로 끝내 버리는 브라우저가 있어서 걸린 시간을 봄
  const end = r => { clearTimeout(stop); if (!r && v) bad.add(v.voiceURI); ok(r); };
  u.lang = 'ko-KR'; if (v) u.voice = v; u.rate = .95; u.onstart = () => { t = 0; }; u.onend = () => end(Date.now() - t > 400); u.onerror = () => end(false);
  synth.resume(); synth.speak(u);
});
// 인터넷 목소리가 안 되면 기기에 든 목소리로 한 번 더
const say = async text => await speak(text) || (korean().length ? speak(text) : false);

/* ---------- 부르기 ---------- */
const today = () => board.day === day() ? board : {}, ready = () => (today().ready || []).map(Number), making = () => (today().making || []).map(Number);
function call(n) { if (now !== n && !line.includes(n)) line.push(n); run(); }
async function run() {
  if (busy || !on) return; busy = true;
  while (line.length) {
    const n = line.shift(); if (!ready().includes(n)) continue;
    now = last = n; draw(); ding([784, 988, 1319], .16); await wait(950);
    for (let i = 0; i < 2 && !(i && line.length); i++) { if (i) await wait(700); if (!await say(words(n))) { await wait(2500); break; } }
    now = 0; draw(); await wait(500);
  }
  busy = false;
}
F.onSnapshot(F.doc(db, 'config/board'), s => {
  board = s.data() || {}; const r = ready(), c = today().call;
  if (on && seen) { r.filter(n => !seen.has(n)).forEach(call); if (c && c.t !== callT && r.includes(+c.no)) call(+c.no); }
  seen = new Set(r); callT = c?.t || 0; draw();
}, e => { console.warn(e.code); toast('주문 번호를 불러오지 못했어요. 새로고침해 주세요.', 8000); });
setInterval(() => { if (board.day && board.day !== day()) draw(); }, 60000);

/* ---------- 화면 ---------- */
const fit = a => a.length > 12 ? .52 : a.length > 6 ? .7 : 1;
function draw() {
  if (!on) {
    if (!$('.in')) app.innerHTML = `<div class="in">${SIGN}<h1>호출 화면</h1><p>${synth ? '주문이 나오면 번호를 크게 보여 주고 읽어 드려요.' : '이 브라우저는 읽어 주기가 안 돼요. 크롬이나 사파리에서 열어 주세요.'}</p><button class="cr" data-a="start">호출 시작하기</button></div>`;
    return;
  }
  const r = ready(), m = making(), n = now || (r.includes(last) ? last : r.at(-1)) || 0, key = `${n}|${now}|${r}|${m}|${navigator.onLine}`;
  if (app.dataset.key === key) return; app.dataset.key = key;
  app.innerHTML = `<div class="call ${now ? 'now' : ''}">
    <section class="big" aria-live="assertive">${n ? `<div class="who" style="--d:${String(n).length}"><span class="num">${n}</span><img src="assets/duck.webp" alt=""></div><h1>주문하신 메뉴가 나왔습니다</h1>` : `${SIGN}<h1>주문이 나오면 번호를 불러 드려요</h1>`}</section>
    <aside><section><h2>나왔어요</h2><i class="mark" style="--c:var(--green)"></i><div class="nums" style="--k:${fit(r)}">${[...r].reverse().map(x => `<button class="num ${x === now ? 'hit' : ''}" data-n="${x}" aria-label="${x}번 다시 부르기">${x}</button>`).join('') || '<p>아직 없어요</p>'}</div></section>
      <section><h2>만드는 중</h2><i class="mark" style="--c:var(--orange)"></i><div class="nums mk" style="--k:${fit(m)}">${m.map(x => `<span>${x}</span>`).join('') || '<p>아직 없어요</p>'}</div></section></aside>
    ${navigator.onLine ? '' : '<p class="off" role="status">인터넷이 끊겼어요. 다시 연결되면 이어서 불러 드려요.</p>'}</div>`;
}
addEventListener('online', draw); addEventListener('offline', draw);
document.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return; wakeSound();
  if (b.dataset.n) return call(+b.dataset.n);
  on = true; seen = new Set(ready()); draw(); keepAwake();
  document.documentElement.requestFullscreen?.({ navigationUI: 'hide' }).catch(() => {});
  busy = true; say('호출을 시작합니다.').then(ok => {
    busy = false; run();
    if (!ok) toast('이 브라우저는 읽어 주기가 안 돼요. 크롬에서 열어 주세요. 지금은 벨소리와 번호로만 알려 드려요.', 12000);
    else if (synth.getVoices().length && !korean().length) toast('이 기기에 한국어 목소리가 없어요. 벨소리와 번호로만 알려 드려요.', 9000);
  });
});
draw();
