// 손님이 쿠키를 누르면 주문을 받는 이 기기에서 와그작 소리와 손님 번호가 나온다
import { day, audio, db, F } from './common.js';
import { SOUNDS } from './crunch-sound.js';

const seen = new Map(), count = new Map(), synth = window.speechSynthesis; let off = null, buf = null, line = [], busy = false, hide = 0, said = { no: 0, t: 0 }, turn = 0, utter;
export const munched = no => count.get(no) || 0;
const sino = n => [...String(n)].map((d, i, a) => d === '0' ? '' : (d === '1' && i < a.length - 1 ? '' : '영일이삼사오육칠팔구'[d]) + ['', '십', '백', '천'][a.length - 1 - i]).join('');
const say = text => new Promise(ok => {
  if (!synth) return ok(); const k = synth.getVoices().filter(v => /^ko/i.test(v.lang)), v = k.find(v => /natural|online/i.test(v.name)) || k.find(v => /google|yuna|유나/i.test(v.name)) || k[0], u = utter = new SpeechSynthesisUtterance(text), stop = setTimeout(() => { synth.cancel(); ok(); }, 7000);
  u.lang = 'ko-KR'; if (v) u.voice = v; u.onend = u.onerror = () => { clearTimeout(stop); ok(); }; synth.resume(); synth.speak(u);
});
synth?.getVoices();
// 한 번 누를 때마다 와그작 한 번. 조금씩 다른 높이로 나서 진짜 씹는 것 같다
const awake = async () => { const ac = audio(); if (ac && ac.state !== 'running') await Promise.race([ac.resume().catch(() => {}), new Promise(r => setTimeout(r, 400))]); return ac?.state === 'running'; };
async function crunch(n) {
  const ac = audio(); buf ??= await Promise.all(SOUNDS.map(s => ac.decodeAudioData(Uint8Array.from(atob(s), c => c.charCodeAt(0)).buffer)));
  let t = ac.currentTime + .01; for (let i = 0; i < n; i++) { const s = ac.createBufferSource(), r = .95 + Math.random() * .12, b = buf[turn++ % buf.length]; s.buffer = b; s.playbackRate.value = r; s.connect(ac.destination); s.start(t); t += i < n - 1 ? Math.min(.4, b.duration / r) : b.duration / r; }
  await new Promise(r => setTimeout(r, (t - ac.currentTime) * 1000));
}
function show(no, n, mute) {
  let e = document.getElementById('munch'); if (!e) { e = document.createElement('div'); e.id = 'munch'; e.setAttribute('role', 'status'); document.body.append(e); }
  e.innerHTML = `<img src="assets/cookie.webp" alt=""><span class="num">${no}</span><b>번 손님이 쿠키를 와그작!${n > 1 ? ` ${n}번` : ''}${mute ? '<small>화면을 한 번 눌러야 소리가 나요</small>' : ''}</b>`; e.className = ''; e.offsetWidth; e.className = 'on'; clearTimeout(hide); hide = setTimeout(() => { e.className = ''; }, 4200);
  const c = document.querySelector(`.o[data-no="${no}"]`); if (c) { c.classList.remove('shake'); c.offsetWidth; c.classList.add('shake'); }
}
async function run(on) {
  if (busy) return; busy = true;
  while (line.length) {
    const { no, n } = line.shift(); const ears = on() && await awake(); show(no, n, on() && !ears); if (!ears) continue; await crunch(Math.min(6, n)).catch(e => console.warn(e));
    if (said.no !== no || Date.now() - said.t > 8000) { await say(`${sino(no)}번 손님!`); said = { no, t: Date.now() }; }
  }
  busy = false;
}
// 설정 화면의 소리 시험
export async function tryCrunch() { if (!await awake()) return false; await crunch(2); await say('십이번 손님!'); return true; }
// orders: 오늘 주문을 돌려주는 함수, on: 소리를 켰는지, draw: 화면 다시 그리기
export function watchCookies(orders, on, draw) {
  off?.(); let first = true;
  off = F.onSnapshot(F.query(F.collection(db, 'cookies'), F.where('day', '==', day())), s => {
    let any = false;
    for (const d of s.docs) {
      const { no, n } = d.data(), was = seen.get(d.id) || 0; seen.set(d.id, n); if (first || n <= was) continue;
      if (!orders().some(o => o.no === no && ['new', 'making'].includes(o.status))) continue;   // 준비 중인 주문만
      const k = n - was; count.set(no, munched(no) + k); any = true; const w = line.find(x => x.no === no); if (w) w.n += k; else line.push({ no, n: k });
    }
    first = false; if (any) { draw(); run(on); }
  }, e => console.warn(e.code));
}
