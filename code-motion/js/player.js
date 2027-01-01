/* 메인 페이지의 썸네일 영상을 모두 재생하는 일꾼(워커). 영상을 직접 풀어 칸마다 있는 캔버스에 그린다.
 * <video>를 여러 개 틀면 크롬이 페이지 전체를 30프레임으로 낮추고, 하나를 켤 때마다 스크롤이 멈칫한다. 여기서 하면 페이지는 그림만 있을 때처럼 가볍다.
 * 받는 말: { id, url, canvas, w, h } 새 영상 | { id, on } 재생·멈춤 | { id, w, h } 크기 | { id, drop } 버림
 *          { id, ask } 어디를 재생하고 있는지 | { scroll } 스크롤하는 중인지
 * 하는 말: { id, ready } 첫 장면을 그렸다 | { id, failed } 재생할 수 없다 | { id, at } 재생하고 있는 데(초) */
'use strict';

const OPEN = 26, LOADS = 3, GAP = 90; // 한꺼번에 열어 두는 해독기와 한꺼번에 받는 영상의 최대 수, 해독기를 여는 간격(ms)
const films = new Map();
let loading = 0, moving = false, opened = 0;

// H.264 mp4를 푼다: 화면 하나하나의 자리와 차례(show), 해독기에 줄 설정. 차례는 압축된 순서와 다를 수 있다
function parse(buffer) {
  const v = new DataView(buffer), name = (o) => String.fromCharCode(v.getUint8(o), v.getUint8(o + 1), v.getUint8(o + 2), v.getUint8(o + 3));
  const find = (from, to, want) => { for (let o = from; o + 8 <= to;) { const n = v.getUint32(o); if (name(o + 4) === want) return [o + 8, o + n]; if (n < 8) break; o += n; } return null; };
  let at = [0, buffer.byteLength];
  for (const k of ['moov', 'trak', 'mdia', 'minf', 'stbl']) if (!(at = find(...at, k))) throw new Error(`${k}가 없는 영상`);
  const [entry, end] = find(...at, 'stsd'), inner = [entry + 8 + 8 + 78, end], [a, b] = find(...inner, 'avcC'), color = find(...inner, 'colr'), sizes = find(...at, 'stsz')[0], keys = new Set(), time = find(...at, 'stts')[0], head = find(...find(...find(0, buffer.byteLength, 'moov'), 'trak'), 'mdia');
  const list = (box, step) => Array.from({ length: v.getUint32(box + 4) }, (_, i) => box + 8 + i * step); // 표의 줄마다 시작하는 자리
  const sync = find(...at, 'stss'), late = find(...at, 'ctts'), short = find(...at, 'stco'), runs = list(find(...at, 'stsc')[0], 12).map((o) => [v.getUint32(o) - 1, v.getUint32(o + 4)]);
  const chunks = short ? list(short[0], 4).map((o) => v.getUint32(o)) : list(find(...at, 'co64')[0], 8).map((o) => Number(v.getBigUint64(o)));
  if (sync) for (const o of list(sync[0], 4)) keys.add(v.getUint32(o) - 1);
  const samples = [], count = v.getUint32(sizes + 8), same = v.getUint32(sizes + 4), step = v.getUint32(time + 12);
  let run = 0;
  for (let c = 0; c < chunks.length; c++) {
    if (runs[run + 1]?.[0] === c) run++;
    for (let k = 0, o = chunks[c]; k < runs[run][1] && samples.length < count; k++) { const i = samples.length, n = same || v.getUint32(sizes + 12 + i * 4); samples.push({ data: new Uint8Array(buffer, o, n), key: !sync || keys.has(i), at: i * step }); o += n; }
  }
  if (late) { let i = 0; for (const o of list(late[0], 8)) for (let k = v.getUint32(o); k--;) samples[i++].at += v.getInt32(o + 4); }
  [...samples].sort((p, q) => p.at - q.at).forEach((s, i) => { s.show = i; });
  const config = { codec: `avc1.${[1, 2, 3].map((i) => v.getUint8(a + i).toString(16).padStart(2, '0')).join('')}`, description: new Uint8Array(buffer, a, b - a), codedWidth: v.getUint16(entry + 8 + 8 + 24), codedHeight: v.getUint16(entry + 8 + 8 + 26), optimizeForLatency: true };
  if (color && name(color[0]) === 'nclx') {
    const of = (o, map) => map[v.getUint16(color[0] + o)];
    config.colorSpace = { primaries: of(4, { 1: 'bt709', 5: 'bt470bg', 6: 'smpte170m' }), transfer: of(6, { 1: 'bt709', 6: 'smpte170m', 13: 'iec61966-2-1' }), matrix: of(8, { 0: 'rgb', 1: 'bt709', 5: 'bt470bg', 6: 'smpte170m' }), fullRange: v.getUint8(color[0] + 10) > 127 };
  }
  return { samples, config, fps: v.getUint32(find(...head, 'mdhd')[0] + 12) / step };
}

async function load(f) {
  loading++; f.loading = true;
  try {
    const r = await fetch(f.url);
    if (!r.ok) throw new Error(`${r.status} ${f.url}`);
    Object.assign(f, parse(await r.arrayBuffer()));
    // 그래픽 장치로 푸는 것이 먼저다. 안 되면 브라우저에 맡긴다
    for (const how of ['prefer-hardware', 'no-preference']) { f.config.hardwareAcceleration = how; if ((await VideoDecoder.isConfigSupported(f.config)).supported) { f.can = true; break; } }
    if (!f.can) throw new Error('풀 수 없는 영상');
  } catch (e) { fail(f, e); }
  loading--; f.loading = false;
}
function fail(f, e) { console.warn(f.id, e.message); if (films.get(f.id) === f) { postMessage({ id: f.id, url: f.url, failed: true }); drop(f); } }
function shut(f) {
  for (const v of f.queue) v.close();
  f.queue = [];
  if (f.decoder && f.decoder.state !== 'closed') f.decoder.close();
  f.decoder = null;
}
function drop(f) { shut(f); films.delete(f.id); }
function open(f, now) {
  const all = [...films.values()].filter((g) => g.decoder);
  if (all.length >= OPEN) { const old = all.filter((g) => !g.on).sort((a, b) => a.seen - b.seen)[0]; if (!old) return; shut(old); }
  const n = f.samples.length, d = f.decoder = new VideoDecoder({
    output(v) { if (f.decoder !== d) { v.close(); return; } f.got++; if (v.timestamp < f.skip) v.close(); else f.queue.push(v); },
    error(e) { if (f.decoder !== d) return; shut(f); if (e.name !== 'QuotaExceededError' && ++f.wrong > 2) fail(f, e); }, // 오래 쉬면 브라우저가 해독기를 거둬 간다. 다음에 다시 연다
  });
  d.configure(f.config);
  // 영상은 처음부터만 풀 수 있어서, 멈췄던 데까지는 그리지 않고 빨리 지나간다. 번호(timestamp)는 되풀이해도 계속 커진다
  f.skip = Math.floor(f.at); f.fed = f.skip - f.skip % n; f.got = f.fed; f.room = 4; f.moved = now;
}
function feed(f, now) {
  const d = f.decoder, n = f.samples.length;
  if (f.queue.length || f.got < f.skip) f.moved = now; else if (now - f.moved > 120 && f.room < 20) { f.room += 4; f.moved = now; } // 몇 장을 더 받아야 내놓는 해독기도 있다
  while (d.state === 'configured' && f.queue.length < 3 && (f.got < f.skip ? f.fed - f.got < 12 : f.fed - f.got + f.queue.length < f.room)) {
    const s = f.samples[f.fed % n];
    d.decode(new EncodedVideoChunk({ type: s.key ? 'key' : 'delta', timestamp: f.fed - f.fed % n + s.show, data: s.data }));
    f.fed++;
  }
}
function show(f, v) {
  const { canvas } = f;
  if (canvas.width !== f.w || canvas.height !== f.h) { canvas.width = f.w; canvas.height = f.h; }
  f.pen ||= canvas.getContext('2d', { alpha: false });
  f.pen.imageSmoothingQuality = 'medium'; // 너비를 바꾸면 처음 값으로 돌아간다
  f.pen.drawImage(v, 0, 0, f.w, f.h);
  if (!f.ready) { f.ready = true; postMessage({ id: f.id, url: f.url, ready: true }); }
}

// 모두 같은 박자(1초에 30번)로 넘긴다. 제각각 넘기면 화면을 두 배로 자주 다시 그린다
let beat = 0, last = 0;
function tick(now) {
  requestAnimationFrame(tick);
  const b = Math.floor(now * 30 / 1000 + 0.25);
  if (b === beat) return;
  beat = b;
  const dt = Math.min(100, now - last) / 1000; last = now;
  for (const f of films.values()) {
    if (!f.on) continue;
    f.seen = now;
    if (!f.samples) { if (!f.loading && loading < LOADS) load(f); continue; }
    if (!f.can) continue;
    if (!f.decoder) { // 해독기를 여는 순간 화면이 멈칫하므로, 스크롤이 멈춘 다음에 하나씩 연다. 한 번 연 것은 계속 둔다
      if (moving || now - opened < GAP) continue;
      opened = now; open(f, now);
      if (!f.decoder) continue;
    }
    try { feed(f, now); } catch (e) { shut(f); if (++f.wrong > 2) fail(f, e); continue; }
    if (!f.queue.length) continue; // 늦으면 건너뛰지 않고 기다린다
    f.at = Math.max(f.at, f.skip) + (f.ready ? dt * f.fps : 0);
    let v = null;
    while (f.queue.length && f.queue[0].timestamp <= f.at + 0.01) { v?.close(); v = f.queue.shift(); }
    if (v) { f.at = Math.min(f.at, v.timestamp + 1.5); show(f, v); v.close(); }
  }
}
requestAnimationFrame(tick);

onmessage = ({ data }) => {
  if ('scroll' in data) { moving = data.scroll; return; }
  const { id } = data, f = films.get(id);
  if (data.canvas) { if (f) drop(f); films.set(id, { ...data, on: true, at: 0, seen: 0, queue: [], wrong: 0 }); } else if (!f) return; else if (data.drop) drop(f); else if (data.ask) postMessage({ id, url: f.url, at: f.ready && f.decoder && f.at >= f.skip ? f.at % f.samples.length / f.fps : null }); else Object.assign(f, data);
};
