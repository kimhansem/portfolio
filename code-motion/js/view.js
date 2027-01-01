/* 방문자가 썸네일을 누르면 그 자리에서 크게 보여 준다. 편집 화면은 이 컴퓨터에서만 쓴다.
 * 큰 영상은 js/thumb.js와 tools/server.js가 썸네일과 함께 만들어 둔 것이다. 그것이 올 때까지는 재생하던 썸네일을 키워서 이어서 보여 준다.
 * 스타일마다 주소(#id)가 있어서 링크로 보낼 수 있고, 뒤로 가기로 닫힌다. */
(() => {
'use strict';

// cards: id → { link, title, info, frame(), where() }. still() = 움직임을 줄여야 하는지, focus(id) = 이 썸네일만 재생하고 나머지는 멈춘다
window.Viewer = (cards, still, focus) => {
  const ids = [...cards.keys()], box = document.getElementById('viewer'), stage = box.querySelector('figure'), index = box.querySelector('.index'), label = box.querySelector('.label');
  const home = document.title, EASE = 'cubic-bezier(.2, .8, .2, 1)';
  let now = null; // 보고 있는 것 { id, film, video, stop }
  const wait = (ms) => new Promise((ok) => setTimeout(ok, ms));

  // 남는 자리에 들어가는 가장 큰 크기
  function fit(film, { w, h }) {
    const s = getComputedStyle(stage), W = stage.clientWidth - parseFloat(s.paddingLeft) * 2, H = stage.clientHeight - parseFloat(s.paddingTop) - parseFloat(s.paddingBottom), k = Math.min(W / w, H / h);
    film.style.width = `${Math.round(w * k)}px`; film.style.height = `${Math.round(h * k)}px`;
    box.style.setProperty('--w', film.style.width); box.style.setProperty('--top', `${Math.round(parseFloat(s.paddingTop) + (H - h * k) / 2)}px`); // 버튼은 영상 바로 옆에 붙는다
  }
  // 썸네일과 큰 것 사이를 오간다. 모서리는 어느 크기에서나 썸네일과 똑같이 보인다(../styles.css의 --radius)
  function fly(film, from, back) {
    const to = film.getBoundingClientRect(), k = from.width / to.width;
    const radius = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--radius'));
    return film.animate([{ transform: `translate(${from.left - to.left}px, ${from.top - to.top}px) scale(${k})`, borderRadius: `${radius / k}px` }, { transform: 'none', borderRadius: `${radius}px` }], { duration: back ? 320 : 460, easing: back ? 'cubic-bezier(.4, 0, .2, 1)' : EASE, direction: back ? 'reverse' : 'normal', fill: back ? 'both' : 'none' }).finished.catch(() => {});
  }

  // flight = 썸네일에서 커지는 움직임. 큰 영상을 여는 순간 화면이 멈칫해서, 다 커진 다음에 연다
  function show(id, flight = () => null) {
    const card = cards.get(id), { info } = card, film = document.createElement('div'), copy = document.createElement('canvas'), video = document.createElement('video'), before = now;
    let live = true, turn = 0;
    const me = now = { id, film, video, stop() { live = false; cancelAnimationFrame(turn); video.removeAttribute('src'); video.load(); } };
    film.className = 'film'; film.style.background = info.bg;
    copy.setAttribute('aria-hidden', 'true'); video.setAttribute('aria-hidden', 'true');
    // 큰 영상이 준비될 때까지 썸네일을 그대로 옮겨 그린다
    const pen = copy.getContext('2d', { alpha: false }), mirror = () => {
      const f = card.frame(), w = f.videoWidth || f.naturalWidth || f.width, h = f.videoHeight || f.naturalHeight || f.height;
      if (w > 1) { if (copy.width !== w || copy.height !== h) { copy.width = w; copy.height = h; } pen.drawImage(f, 0, 0, w, h); }
      turn = requestAnimationFrame(mirror);
    };
    mirror();
    film.append(copy);
    before?.stop(); before?.film.remove();
    stage.append(film); fit(film, info);
    index.textContent = card.number; label.textContent = card.title;
    box.setAttribute('aria-label', card.title);
    document.title = `${card.title} | ${home}`;
    for (const c of cards.values()) c.link.classList.toggle('lifted', c === card);
    focus(id);

    video.muted = video.loop = video.playsInline = true;
    const src = `thumbs/${info.file || id}${info.big ? '.big' : ''}.mp4?v=${info.at}`;
    film.append(video);
    if (still()) { video.src = src; video.controls = true; video.preload = 'metadata'; video.classList.add('ready'); return me; } // 움직임을 줄이는 사람은 직접 재생한다
    const once = (name) => new Promise((ok, no) => { video.addEventListener(name, ok, { once: true }); video.addEventListener('error', no, { once: true }); });
    const flown = flight(film);
    (async () => {
      await flown;
      if (!live) return;
      video.src = src;
      await once('loadedmetadata');
      const total = video.duration;
      for (let i = 0; i < 4 && live; i++) { // 썸네일이 재생하는 데로 조금 앞서 가서 기다렸다가 함께 출발한다
        const at = await card.where();
        if (at == null) break;
        const goal = (at + 0.25 + i * 0.2) % total, ready = once('seeked');
        video.currentTime = goal; await ready;
        if (video.readyState < 3) await once('canplay');
        const left = ((goal - (await card.where() ?? goal)) % total + total) % total;
        if (left > total / 2 && total - left > 0.1) continue; // 받는 사이에 지나쳤다
        await wait(left > total / 2 ? 0 : left * 1000);
        break;
      }
      if (!live) return;
      await video.play();
      await new Promise((ok) => (video.requestVideoFrameCallback ? video.requestVideoFrameCallback(ok) : setTimeout(ok, 60)));
      if (!live) return;
      video.classList.add('ready');
      await wait(160);
      if (live) { cancelAnimationFrame(turn); focus(''); } // 이제 썸네일은 쉰다
    })().catch(() => { if (live && video.paused) video.remove(); }); // 틀 수 없으면 썸네일을 키운 채로 둔다
    return me;
  }

  const seen = (r) => r.bottom > 0 && r.top < innerHeight && r.width > 0;
  function open(id) {
    if (box.open) { if (now?.id !== id) show(id); return; }
    const from = cards.get(id).frame().getBoundingClientRect();
    box.showModal(); box.classList.remove('closing');
    show(id, (film) => (seen(from) ? fly(film, from) : null));
  }
  async function hide() {
    if (!box.open || box.classList.contains('closing')) return;
    const { id, film } = now, { link } = cards.get(id);
    box.classList.add('closing');
    link.scrollIntoView({ block: 'nearest' });
    const to = cards.get(id).frame().getBoundingClientRect();
    if (!still() && seen(to)) await fly(film, to, true);
    if (box.classList.contains('closing')) box.close();
    link.focus({ preventScroll: true });
  }
  box.addEventListener('close', () => {
    now?.stop(); now?.film.remove(); now = null;
    box.classList.remove('closing');
    for (const c of cards.values()) c.link.classList.remove('lifted');
    document.title = home;
    focus(null);
    if (wanted()) history.replaceState(null, '', location.pathname + location.search); // Esc를 연달아 누르면 브라우저가 바로 닫는다
  });

  // ------------------------------------------------------------ 주소와 조작 ----
  const wanted = () => { const id = decodeURIComponent(location.hash.slice(1)); return cards.has(id) ? id : null; };
  const leave = () => { if (history.state?.viewer) history.back(); else { history.replaceState(null, '', location.pathname + location.search); hide(); } };
  const step = (d) => { if (!now || box.classList.contains('closing')) return; const id = ids[(ids.indexOf(now.id) + d + ids.length) % ids.length]; history.replaceState(history.state, '', `#${id}`); show(id); };
  addEventListener('popstate', () => { const id = wanted(); if (id) open(id); else hide(); });
  box.addEventListener('cancel', (e) => { e.preventDefault(); leave(); });
  box.addEventListener('keydown', (e) => { if (e.key === 'ArrowLeft') step(-1); else if (e.key === 'ArrowRight') step(1); else return; e.preventDefault(); });
  box.querySelector('.prev').onclick = () => step(-1);
  box.querySelector('.next').onclick = () => step(1);
  box.querySelector('.close').onclick = leave;
  let down = null, swiped = false; // 손가락으로 옆으로 밀면 넘어간다
  box.addEventListener('pointerdown', (e) => { down = e.pointerType === 'touch' ? [e.clientX, e.clientY] : null; swiped = false; });
  box.addEventListener('pointerup', (e) => { if (!down) return; const x = e.clientX - down[0], y = e.clientY - down[1]; down = null; if (Math.abs(x) > 50 && Math.abs(x) > Math.abs(y) * 1.5) { swiped = true; step(x < 0 ? 1 : -1); } });
  box.addEventListener('click', (e) => { if (!swiped && !e.target.closest('button, .film, .name')) leave(); });
  addEventListener('resize', () => { if (now) fit(now.film, cards.get(now.id).info); });
  for (const [id, { link }] of cards) link.addEventListener('click', (e) => {
    if (e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return; // 새 탭으로 여는 것은 그대로 둔다
    e.preventDefault();
    history.pushState({ viewer: true }, '', `#${id}`); open(id);
  });
  if (wanted()) open(wanted()); // 링크로 바로 왔다
};
})();
