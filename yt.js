// YouTube trên màn hình xe, dùng trình phát nhúng chính thức (IFrame Player API). Chỉ chạy trên trang web riêng.
const $ = i => document.getElementById(i), KEY = 'taxiYT';
let P, ready, view = false; const G = () => self.game, MU = () => G().MU, cur = () => MU().list[MU().cur], isYT = t => t && t.yt != null;
const note = t => { $('ytN').textContent = t; };
function parse(s) {
  s = s.trim(); if (/^[\w-]{11}$/.test(s)) return { yt: s };
  let u; try { u = new URL(/^https?:/i.test(s) ? s : 'https://' + s); } catch { return null; }
  const h = u.hostname.replace(/^(www|m|music)\./, ''); if (!/^(youtube\.com|youtu\.be|youtube-nocookie\.com)$/.test(h)) return null;
  const id = h == 'youtu.be' ? u.pathname.slice(1, 12) : u.searchParams.get('v') || u.pathname.match(/^\/(?:shorts|embed|live)\/([\w-]{11})/)?.[1] || '', pl = u.searchParams.get('list') || '';
  const okId = /^[\w-]{11}$/.test(id), okPl = /^[\w-]{12,}$/.test(pl); return okId || okPl ? { yt: okId ? id : '', ...(okPl && { pl }) } : null;
}
const save = () => { try { localStorage[KEY] = JSON.stringify(MU().list.filter(isYT).map(({ n, yt, pl }) => ({ n, yt, pl }))); } catch { } };
const back = () => { if (document.activeElement?.tagName == 'IFRAME') document.activeElement.blur(); self.focus(); }; // trả bàn phím lại cho game

function api() {
  return ready ||= new Promise((ok, no) => {
    self.onYouTubeIframeAPIReady = () => { P = new YT.Player('ytP', { width: '100%', height: '100%', playerVars: { playsinline: 1, rel: 0 }, events: { onReady: () => { P.setVolume(MU().vol * 100); ok(); }, onStateChange: st, onError: er } }); };
    const s = document.createElement('script'); s.src = 'https://www.youtube.com/iframe_api'; s.onerror = () => { ready = null; s.remove(); no(); }; document.head.append(s);
  });
}
function st(e) {
  const t = cur(); if (!isYT(t)) return;
  if (e.data == 1) { MU().on = true; MU().err = ''; note(''); const n = P.getVideoData?.().title; if (n && n != t.n && (!t.pl || t.n == 'Playlist YouTube' || !t.fix)) { t.n = n; t.fix = 1; save(); list(); } back(); }
  if (e.data == 2) MU().on = false;
  if (e.data == 0 && !t.pl) { const i = MU().list.map((x, i) => isYT(x) ? i : -1).filter(i => i >= 0), k = i[(i.indexOf(MU().cur) + 1) % i.length]; G().mSel(k); }
}
function er(e) {
  const m = { 2: 'Link này không đúng.', 5: 'Trình duyệt không phát được video này.', 100: 'Video đã bị xóa hoặc để riêng tư.', 101: 'Chủ kênh không cho phát video này ngoài YouTube.', 150: 'Chủ kênh không cho phát video này ngoài YouTube.', 153: 'YouTube không nhận ra trang web này, hãy tắt tiện ích chặn quảng cáo rồi thử lại.' }[e.data] || 'YouTube báo lỗi, hãy thử bài khác.';
  MU().on = false; MU().err = m; note(m);
}
let last;
self.ytCtl = (t, on) => { // game gọi khi bấm phát, dừng, chọn bài trên màn hình xe
  if (!isYT(t)) { last = null; P?.pauseVideo?.(); return; }
  if (on) { tab(true); if ($('scr').hidden) G().scrShow(true); }
  api().then(() => { if (cur() != t) return; if (!MU().on) return P.pauseVideo(); if (last != t) { last = t; t.yt ? P.loadVideoById(t.yt) : P.loadPlaylist({ list: t.pl, listType: 'playlist' }); } else P.playVideo(); }, () => { MU().on = false; note(MU().err = 'Không tải được YouTube. Hãy kiểm tra mạng hoặc tiện ích chặn quảng cáo.'); });
  list();
};
self.ytVol = v => P?.setVolume?.(v * 100);
self.ytStep = d => d > 0 ? P?.nextVideo?.() : P?.previousVideo?.();
self.ytHide = () => { if (isYT(cur()) && MU().on) { P?.pauseVideo?.(); MU().on = false; } $('scr').classList.remove('mini'); mini(); };
self.ytPos = { get duration() { return P?.getDuration?.() || 0; }, get currentTime() { return P?.getCurrentTime?.() || 0; }, set currentTime(v) { P?.seekTo?.(v, true); } };

function mini() { $('ytS').textContent = $('scr').classList.contains('mini') ? 'Mở rộng' : 'Thu nhỏ'; }
function tab(y) { view = y; if (!y && isYT(cur()) && MU().on) { P?.pauseVideo?.(); MU().on = false; } $('scr').classList.toggle('yt', y); if (!y) $('scr').classList.remove('mini'); mini(); $('tY').setAttribute('aria-pressed', y); $('tM').setAttribute('aria-pressed', !y); if (y) { list(); } }
function list() {
  const L = $('ytL'); L.replaceChildren(...MU().list.flatMap((t, i) => { if (!isYT(t)) return []; const d = document.createElement('span'), a = document.createElement('button'), x = document.createElement('button'); a.textContent = t.n; a.setAttribute('aria-pressed', i == MU().cur); a.onclick = e => { G().mSel(i); e.currentTarget.blur(); }; x.textContent = 'Xóa'; x.setAttribute('aria-label', 'Xóa ' + t.n);
    x.onclick = () => { const M = MU(), c = M.cur; if (i == c) { P?.pauseVideo?.(); M.on = false; } M.list.splice(i, 1); if (i < c) M.cur--; else if (i == c) { M.cur = 0; last = null; } save(); list(); }; d.append(a, x); return [d]; }));
}
function boot() {
  try { for (const t of JSON.parse(localStorage[KEY] || '[]')) if (/^([\w-]{11})?$/.test(t.yt) && (t.yt || /^[\w-]{12,}$/.test(t.pl))) MU().list.push({ n: String(t.n || 'Video YouTube'), by: 'YouTube', yt: t.yt, pl: t.pl, fix: 1 }); } catch { }
  $('tM').onclick = e => { tab(false); e.currentTarget.blur(); }; $('tY').onclick = e => { tab(true); e.currentTarget.blur(); };
  $('ytS').onclick = e => { $('scr').classList.toggle('mini'); mini(); e.currentTarget.blur(); };
  const F = $('ytF'); for (const k of ['keydown', 'keyup']) F.addEventListener(k, e => e.stopPropagation()); // gõ link không làm xe chạy
  F.onsubmit = e => { e.preventDefault(); const p = parse($('ytU').value); if (!p) { note('Hãy dán link video hoặc playlist YouTube.'); $('ytU').value = ''; return; } note(''); let i = MU().list.findIndex(t => isYT(t) && t.yt == p.yt && (t.pl || '') == (p.pl || '')); if (i < 0) { MU().list.push({ n: p.yt ? 'Video YouTube' : 'Playlist YouTube', by: 'YouTube', ...p }); i = MU().list.length - 1; save(); } $('ytU').value = ''; $('ytU').blur(); MU().app = 'nhac'; G().mSel(i); };
  $('c').addEventListener('pointerenter', () => { if (document.activeElement?.tagName == 'IFRAME') back(); }); $('c').addEventListener('pointerdown', back); list();
}
const w = setInterval(() => { if (self.game) { clearInterval(w); boot(); } }, 100);
