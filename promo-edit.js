// 주문확인 사이트의 홍보 화면: 멘트를 고치고, 방송 기기로 바로 내보낸다
import { esc, MENU, SITES, toast, db, F } from './common.js';
import { DEFAULT, GAPS, MAX, intro, speak, hush } from './promo-data.js';

let cfg = DEFAULT, off = null, again = () => {}, draft = '';
export function watchPromo(fn) { off?.(); again = fn; off = F.onSnapshot(F.doc(db, 'config/promo'), s => { cfg = { ...DEFAULT, ...s.data() }; fn(); }, e => console.warn(e.code)); }
const save = v => { cfg = { ...cfg, ...v }; again(); return F.setDoc(F.doc(db, 'config/promo'), v, { merge: true }).then(() => true, e => { console.warn(e.code); toast('저장하지 못했어요. 인터넷 연결을 확인해 주세요.'); return false; }); };
export const pPromo = () => `<div class="page"><h1>홍보 방송</h1><p>스피커가 있는 기기에서 <a href="${SITES.promo}" target="_blank">홍보 방송 화면</a>을 열고 <b>방송 시작하기</b>를 누르면, 아래 멘트를 차례로 읽어 줘요.</p>
  <h2>지금 바로 방송하기</h2><i class="mark" style="--c:var(--red)"></i><textarea class="ta" id="pn" maxlength="${MAX}" rows="2" aria-label="바로 방송할 말" placeholder="예: 잠시 후 문을 닫습니다. 마지막 주문을 받고 있습니다.">${esc(draft)}</textarea><div class="pb"><button class="cr" data-pr="now">방송하기</button><button class="text" data-pr="hear">여기서 들어 보기</button></div>
  <h2>돌아가며 읽는 멘트</h2><i class="mark" style="--c:var(--orange)"></i>${cfg.list.map((x, i) => `<div class="pl ${x.on ? '' : 'no2'}"><textarea class="ta" data-pt="${i}" maxlength="${MAX}" rows="2" aria-label="${i + 1}번째 멘트">${esc(x.t)}</textarea><div><button class="sw" role="switch" aria-checked="${!!x.on}" data-pr="on" data-i="${i}"><i></i>${x.on ? '읽어요' : '쉬어요'}</button><button class="text" data-pr="play" data-i="${i}">바로 방송</button><button class="text" data-pr="del" data-i="${i}">지우기</button></div></div>`).join('')}
  <div class="pb"><button class="cr off" data-pr="add">멘트 추가하기</button></div>
  <h2>설정</h2><i class="mark" style="--c:var(--blue)"></i><div class="row"><span>몇 분마다 방송할까요</span><span class="step"><button data-pr="gap" data-v="-1" aria-label="간격 줄이기">−</button><b>${cfg.gap}분</b><button data-pr="gap" data-v="1" aria-label="간격 늘리기">+</button></span></div>
  <div class="row"><span>메뉴 소개도 섞어서 읽기</span><button class="sw" role="switch" aria-checked="${!!cfg.menu}" data-pr="menu"><i></i>${cfg.menu ? '켜짐' : '꺼짐'}</button></div><p>지금 메뉴판의 이름과 가격으로 저절로 만들고, 품절인 메뉴는 빼요. 예: “${esc(intro(MENU.find(m => !m.so) || MENU[0]))}”</p></div>`;
const send = t => { t = t.trim().slice(0, MAX); if (!t) return toast('방송할 말을 적어 주세요.'); save({ now: { t, id: String(Date.now()) } }).then(ok => ok && toast('방송 기기로 보냈어요.')); };
export function promoClick(d) {
  if (!d.pr) return false; const i = +d.i, list = cfg.list.map(x => ({ ...x }));
  if (d.pr === 'now') { send(document.getElementById('pn').value); }
  else if (d.pr === 'hear') { const t = document.getElementById('pn').value.trim(); hush(); t ? setTimeout(() => speak(t).then(ok => ok || toast('이 기기에서는 읽어 주기가 안 돼요. 크롬에서 열어 주세요.')), 80) : toast('들어 볼 말을 적어 주세요.'); }
  else if (d.pr === 'play') send(list[i].t);
  else if (d.pr === 'on') { list[i].on = !list[i].on; save({ list }); }
  else if (d.pr === 'del') { if (confirm('이 멘트를 지울까요?')) { list.splice(i, 1); save({ list }); } }
  else if (d.pr === 'add') { if (list.length >= 30) return toast('멘트는 30개까지 넣을 수 있어요.'), true; save({ list: [...list, { t: '', on: true }] }); setTimeout(() => { const a = document.querySelectorAll('[data-pt]'); a[a.length - 1]?.focus(); }, 60); }
  else if (d.pr === 'gap') { const at = Math.max(0, GAPS.indexOf(cfg.gap)); save({ gap: GAPS[Math.min(GAPS.length - 1, Math.max(0, at + +d.v))] }); }
  else if (d.pr === 'menu') save({ menu: !cfg.menu });
  return true;
}
export function promoType(e) {
  const t = e.target; if (t.id === 'pn') { draft = t.value; return; }
  if (e.type === 'change' && t.dataset.pt) { const list = cfg.list.map(x => ({ ...x })); if (!list[+t.dataset.pt]) return; list[+t.dataset.pt].t = t.value.trim(); save({ list }).then(ok => ok && t.value.trim() && toast('멘트를 저장했어요.')); }
}
