// 홍보 방송 멘트: 방송 화면과 주문확인 사이트가 같이 쓴다
export const DEFAULT = { gap: 2, menu: true, list: [
  '어서 오세요, 카페 강오리입니다. 천천히 둘러보시고 편하게 주문해 주세요.',
  '테이블에 있는 NFC 태그에 휴대폰을 대 보세요. 앉은자리에서 바로 주문하실 수 있습니다.',
  '주문은 키오스크에서도 하실 수 있습니다. 화면을 눌러 메뉴를 골라 주세요.',
  '주문하신 메뉴가 나오면 주문번호를 불러 드립니다. 번호를 확인하고 받아 가세요.',
  '기다리시는 동안 쿠키에 휴대폰을 대 보세요. 쿠키를 누르면 직원에게 와그작 소리가 전해집니다.',
].map(t => ({ t, on: true })) };
export const GAPS = [1, 2, 3, 5, 10, 15, 20, 30], MAX = 120;
const won = n => n.toLocaleString('ko-KR') + '원', last = s => (s.charCodeAt(s.length - 1) - 44032) % 28 > 0, eul = s => s + (last(s) ? '을' : '를');
// 메뉴 소개는 지금 메뉴판의 이름과 가격으로 만든다
export function intro(m, k = 0) {
  const p = won(m.price), n = m.name, L = {
    coffee: [`${n} 한 잔 어떠세요? ${p}입니다.`, `커피 생각나실 때, ${n}. ${p}에 준비해 드립니다.`, `지금 ${eul(n)} ${p}에 만나 보세요.`],
    tea: [`${n} 한 잔 어떠세요? ${p}입니다.`, `따뜻하게도 차갑게도 즐기는 ${n}, ${p}입니다.`],
    ade: [`시원한 ${n} 한 잔 어떠세요? ${p}입니다.`, `톡 쏘는 시원함이 필요할 때, ${n}. ${p}입니다.`],
    juice: [`과일이 생각나실 때, ${n}. ${p}에 준비해 드립니다.`, `${n} 한 잔 어떠세요? ${p}입니다.`],
    dessert: [`음료와 함께 ${n} 어떠세요? ${p}입니다.`, m.o.includes('w') ? `${n}, 따뜻하게 데워 드릴 수도 있습니다. ${p}입니다.` : `달콤한 디저트가 생각나실 때, ${n}. ${p}입니다.`],
  }[m.cat] || [`${n}, ${p}입니다.`];
  return L[k % L.length];
}
// 4,500원 → 사천오백 원 (기기마다 다르게 읽지 않도록)
const ko = n => { if (n >= 1e4) { const a = Math.floor(n / 1e4), b = n % 1e4; return (a === 1 ? '' : ko(a)) + '만' + (b ? ' ' + ko(b) : ''); } return [...String(n)].map((d, i, a) => d === '0' ? '' : (d === '1' && i < a.length - 1 ? '' : '영일이삼사오육칠팔구'[d]) + ['', '십', '백', '천'][a.length - 1 - i]).join('') || '영'; };
export const spoken = t => t.replace(/(\d[\d,]*)\s*원/g, (x, n) => { const v = +n.replace(/,/g, ''); return v < 1e8 ? ko(v) + ' 원' : x; }).replace(/NFC/gi, '엔에프씨').replace(/QR/gi, '큐알');

/* ---------- 읽기 ---------- */
const synth = window.speechSynthesis, bad = new Set(); let utter; synth?.getVoices();
export const korean = () => (synth?.getVoices() || []).filter(v => /^ko/i.test(v.lang) && !bad.has(v.voiceURI));
const voice = () => { const k = korean(); return k.find(v => /natural|online/i.test(v.name)) || k.find(v => /google|yuna|유나/i.test(v.name)) || k[0]; };
const once = text => new Promise(ok => {
  if (!synth) return ok(false); const v = voice(), u = utter = new SpeechSynthesisUtterance(text), stop = setTimeout(() => { synth.cancel(); end(false); }, 9000 + text.length * 260);
  let t = Date.now(); const end = r => { clearTimeout(stop); if (!r && v && !cut) bad.add(v.voiceURI); ok(r); };   // 소리 없이 바로 끝내 버리는 목소리는 다음부터 안 쓴다
  u.lang = 'ko-KR'; if (v) u.voice = v; u.rate = .97; u.onstart = () => { t = 0; }; u.onend = () => end(Date.now() - t > 400); u.onerror = () => end(false); synth.resume(); synth.speak(u);
});
let cut = false;
export const hush = () => { cut = true; synth?.cancel(); };
export async function speak(text) { cut = false; if (!korean().length) bad.clear(); const s = spoken(text); if (await once(s)) return !cut; if (cut) return false; return korean().length ? once(s) : false; }   // 한 번 안 됐던 목소리도 다음 방송 때 다시 해 본다
