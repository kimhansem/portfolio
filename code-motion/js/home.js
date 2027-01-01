/* '코드 모션 실험' 탭. 실험실/Type Animation의 메인 페이지에서 방문자 화면만 가져온 것이다. 편집 화면과 순서 바꾸기는 원본에만 있다.
 * 미리 만들어 둔 그림과 영상(thumbs/)을 늘어놓고, 누르면 크게 보여 준다(js/view.js).
 * 원본과 똑같은 파일: js/list.js, js/view.js, js/player.js, settings/order.js, thumbs/ */
(() => {
'use strict';

let viewing = null; // 크게 보고 있는 스타일. 그동안 나머지 썸네일은 쉰다

const calm = matchMedia('(prefers-reduced-motion: reduce)'), cards = new Map();
const still = () => calm.matches || navigator.connection?.saveData; // 움직임을 줄이거나 데이터를 아끼는 사람에게는 그림만 보인다

let loaded = false; // 그림이 모두 온 다음에 영상을 받기 시작한다
addEventListener('load', () => { loaded = true; for (const c of cards.values()) c.run(); });

// 영상은 셋씩 받는다. 한꺼번에 받으면 모두 늦게 시작한다
const waiting = new Set();
let busy = 0;

// 영상은 워커(js/player.js)가 풀어서 칸마다 있는 캔버스에 그린다. <video>를 여러 개 틀면 페이지 전체가 버벅인다.
// 파일로 열었거나 옛 브라우저면 워커를 쓸 수 없어서 <video>로 재생한다
const heard = new Map(); // id → 워커가 한 말을 듣는 함수
const player = location.protocol !== 'file:' && window.VideoDecoder && HTMLCanvasElement.prototype.transferControlToOffscreen ? new Worker('js/player.js') : null;
let broken = !player;
if (player) {
  player.onmessage = ({ data }) => heard.get(data.id)?.(data);
  let still = 0, moving = false;
  addEventListener('scroll', () => {
    if (!moving) player.postMessage({ scroll: moving = true });
    clearTimeout(still); still = setTimeout(() => player.postMessage({ scroll: moving = false }), 140);
  }, { passive: true });
  player.onerror = () => { broken = true; for (const c of cards.values()) c.plain(); };
}

// 썸네일 하나. 그림을 먼저 보이고, 화면에 들어오면 영상을 받아 그 위에서 재생한다
function card(id, thumb) {
  const me = { visible: false, near: false, at: 0 }; // near = 마우스를 올렸거나 키보드로 골랐다
  let video = null, canvas = null, plain = false, info = null;
  const place = (el) => { el.style.aspectRatio = `${info.w} / ${info.h}`; el.classList.toggle('wide', info.w / info.h > 2 / 3); return el; };
  // 워커가 재생한다. 캔버스는 화면에 보이는 크기로 만든다
  const size = () => { const r = canvas.getBoundingClientRect(), k = Math.min(1, r.width * devicePixelRatio / info.w); return { w: Math.max(2, Math.round(info.w * k)), h: Math.max(2, Math.round(info.h * k)) }; };
  const film = () => {
    const on = playing();
    if (!canvas) {
      if (!on) return;
      canvas = place(document.createElement('canvas'));
      canvas.setAttribute('aria-hidden', 'true');
      thumb.append(canvas);
      const url = new URL(`thumbs/${info.file || id}.mp4?v=${info.at}`, location.href).href, c = canvas, wide = size(), off = canvas.transferControlToOffscreen();
      heard.set(id, (v) => { if (v.url !== url) return; if (v.ready) c.classList.add('ready'); else if ('at' in v) { told?.(v.at); told = null; } else me.plain(); });
      player.postMessage({ id, url, canvas: off, ...wide }, [off]);
    } else player.postMessage({ id, on });
  };
  const playing = () => (me.visible || me.near) && !still() && (viewing === null || viewing === id);
  me.plain = () => { if (plain) return; plain = true; canvas?.remove(); canvas = null; run(); };
  me.fit = () => { if (canvas && !broken) player.postMessage({ id, ...size() }); };
  const run = () => {
    if (!info || !loaded) return;
    if (!broken && !plain) { film(); return; }
    if (!playing()) { video?.pause(); waiting.delete(me); return; }
    if (!video) {
      if (busy >= 3) { waiting.add(me); return; }
      busy++; waiting.delete(me);
      const v = video = place(document.createElement('video'));
      v.muted = v.loop = v.playsInline = v.autoplay = true; // autoplay = 끊기지 않을 만큼 받은 다음에 브라우저가 재생한다
      v.setAttribute('aria-hidden', 'true');
      let held = true;
      const free = () => { if (!held) return; held = false; busy--; for (const c of [...waiting]) c.run(); };
      v.addEventListener('playing', () => { v.classList.add('ready'); free(); }, { once: true });
      for (const name of ['pause', 'error']) v.addEventListener(name, free, { once: true });
      setTimeout(free, 5000); // 하나가 늦어도 나머지를 막지 않는다
      v.src = `thumbs/${info.file || id}.mp4?v=${info.at}`;
      thumb.append(v);
      return;
    }
    if (video.paused) video.play().catch(() => {}); // 막혀 있으면 그림으로 남는다
  };
  me.show = (next) => {
    if (!next || next.at === me.at) return;
    const image = new Image(), old = [...thumb.querySelectorAll('img, video, canvas')];
    if (canvas) player.postMessage({ id, drop: true });
    info = next; me.at = next.at; video = canvas = null; plain = false;
    place(image).alt = '';
    image.src = `thumbs/${info.file || id}.webp?v=${info.at}`;
    thumb.append(image);
    image.decode().catch(() => {}).then(() => { for (const el of old) el.remove(); thumb.style.background = next.bg; }); // 새 그림이 준비된 다음에 바꿔서 깜빡이지 않는다
    if (!old.length) thumb.style.background = info.bg;
    run();
  };
  // 크게 볼 때 쓴다. frame = 지금 보이는 것, where = 재생하고 있는 데(초). 멈춰 있으면 null
  let told = null;
  me.frame = () => thumb.querySelector('.ready') || thumb.querySelector('img') || thumb;
  me.where = () => {
    if (video) return Promise.resolve(video.paused ? null : video.currentTime);
    if (!canvas?.classList.contains('ready') || !playing()) return Promise.resolve(null);
    return new Promise((ok) => { told = ok; player.postMessage({ id, ask: true }); setTimeout(ok, 300, null); });
  };
  Object.defineProperty(me, 'info', { get: () => info });
  me.run = run;
  // 가려져서 멈춘 것도 마우스를 올린 동안에는 재생한다. 그때 밝아지는 것(home.css)과 조건이 같다
  let over = false, picked = false;
  const touch = () => { const near = over || picked; if (near !== me.near) { me.near = near; run(); } };
  me.watch = (link) => {
    link.addEventListener('pointerover', (e) => { over = e.pointerType === 'mouse'; touch(); });
    link.addEventListener('pointerleave', () => { over = false; touch(); });
    link.addEventListener('focus', () => { picked = link.matches(':focus-visible'); touch(); });
    link.addEventListener('blur', () => { picked = false; touch(); });
  };
  // 55% 넘게 가려지면 멈추고 옅어진다. 처음부터 그만큼 가려진 것은 영상을 받지도 않는다
  new IntersectionObserver((list) => { me.visible = list.at(-1).intersectionRatio >= 0.449; thumb.classList.toggle('resting', !me.visible); run(); }, { threshold: 0.45 }).observe(thumb);
  return me;
}

// 순서와 숨긴 스타일은 원본에서 정한 것이다(settings/order.js). 순서에 없는 스타일은 뒤에 붙는다
const names = new Map(window.StyleList), hidden = new Set(window.StyleHidden);
const ids = [...new Set([...window.StyleOrder.filter((id) => names.has(id)), ...names.keys()])].filter((id) => !hidden.has(id));

for (const [i, id] of ids.entries()) {
  const title = names.get(id);
  const item = document.createElement('li'), link = document.createElement('a'), thumb = document.createElement('div');
  link.href = `#${id}`;
  link.setAttribute('aria-label', title); // 이름은 보이지 않아도 화면을 읽어 주는 프로그램은 읽는다
  thumb.className = 'thumb';
  link.append(thumb); item.append(link);
  document.getElementById('grid').append(item);
  const c = card(id, thumb);
  c.watch(link);
  c.show(window.Thumbs?.[id]);
  cards.set(id, Object.assign(c, { link, title, number: String(i + 1).padStart(2, '0') }));
}
// 제목에 붙는 스타일 개수. 숫자도 윤곽선이다(index.html). 111.2 = 숫자 하나의 너비
document.getElementById('count').innerHTML = [...String(cards.size)].map((n, i) => `<use href="#n${n}" x="${i * 111.2}"/>`).join('');
document.getElementById('year').textContent = new Date().getFullYear();
Viewer(cards, still, (id) => { viewing = id; for (const c of cards.values()) c.run(); });
let sizing = 0;
addEventListener('resize', () => { clearTimeout(sizing); sizing = setTimeout(() => { for (const c of cards.values()) c.fit(); }, 200); });
calm.addEventListener('change', () => { for (const c of cards.values()) c.run(); });
})();
