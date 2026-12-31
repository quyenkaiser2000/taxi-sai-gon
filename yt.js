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
    self.onYouTubeIframeAPIReady = () => { P = new YT.Player('ytP', { width: '100%', height: '100%', playerVars: { playsinline: 1, rel: 0, controls: 0, iv_load_policy: 3, disablekb: 1, fs: 0 }, events: { onReady: () => { P.setVolume(MU().vol * 100); ok(); }, onStateChange: st, onError: er } }); };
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
  MU().on = false; MU().err = m; setLib(true); note(m);
}
let last, lib = true, keep = false, auto = false;
const pause = () => { if (isYT(cur()) && MU().on) { P?.pauseVideo?.(); MU().on = false; } };
function setLib(v) { lib = v; $('ytB').classList.toggle('lib', v); $('ytR').hidden = !isYT(cur()); if (v) list(); }
self.ytLib = () => { if (!lib) { keep = MU().on; pause(); setLib(true); } else if (isYT(cur())) { setLib(false); if (keep) G().mPlay(true); } }; // danh sách thay chỗ video, không đè lên video đang phát
self.ytCtl = (t, on) => { // game gọi khi bấm phát, dừng, chọn bài trên màn hình xe
  if (!isYT(t)) { last = null; P?.pauseVideo?.(); setLib(true); return; }
  if (on) { MU().app = 'yt'; setLib(false); if (!G().scrQuad()) { if ($('scr').hidden) G().scrShow(true); if (innerHeight <= 520) { $('scr').classList.add('mini'); mini(); } } }
  api().then(() => { if (cur() != t) return; if (!MU().on) return P.pauseVideo(); if (last != t) { last = t; t.yt ? P.loadVideoById(t.yt) : P.loadPlaylist({ list: t.pl, listType: 'playlist' }); } else P.playVideo(); }, () => { MU().on = false; setLib(true); note(MU().err = 'Không tải được YouTube. Hãy kiểm tra mạng hoặc tiện ích chặn quảng cáo.'); });
};
self.ytVol = v => P?.setVolume?.(v * 100);
self.ytStep = d => d > 0 ? P?.nextVideo?.() : P?.previousVideo?.();
self.ytHide = () => { if (!G().scrQuad()) pause(); $('scr').classList.remove('mini'); mini(); auto = false; };
self.ytPos = { get duration() { return P?.getDuration?.() || 0; }, get currentTime() { return P?.getCurrentTime?.() || 0; }, set currentTime(v) { P?.seekTo?.(v, true); } };
function mini() { $('ytS').textContent = $('scr').classList.contains('mini') ? 'Mở rộng' : 'Thu nhỏ'; }

/* Mỗi khung hình: gắn trình phát khít vào mặt màn hình trong ca bin (bốn góc do game tính), hoặc vào khung màn hình xe khi mở riêng */
let css = ''; const put = (w, h, t) => { const c = `width:${w}px;height:${h}px;transform:${t}`; if (c != css) $('ytB').style.cssText = css = c; };
function warp(q, w, h) { // phép chiếu đưa hình chữ nhật w x h vào tứ giác q
  const [[a, b], [c, d], [e, f], [g, i]] = q, x = a - c + e - g, y = b - d + f - i, p = c - e, r = g - e, s = d - f, u = i - f, D = p * u - r * s, G_ = (x * u - r * y) / D, H_ = (p * y - x * s) / D;
  return 'matrix3d(' + [(c - a + G_ * c) / w, (d - b + G_ * d) / w, 0, G_ / w, (g - a + H_ * g) / h, (i - b + H_ * i) / h, 0, H_ / h, 0, 0, 1, 0, a, b, 0, 1].map(v => +v.toFixed(7)).join() + ')';
}
self.ytFit = () => {
  const g = G(), sc = $('scr'), B = $('ytB'); if (!g) return; const show = v => { if (B.hidden == v) B.hidden = !v; };
  sc.classList.toggle('yt', MU().app == 'yt');
  if (g.S.mode != 'run' || MU().app != 'yt') { pause(); show(false); if (sc.classList.contains('mini')) { sc.classList.remove('mini'); mini(); } return; }
  const q = g.scrQuad(); if (auto && q && !sc.hidden) g.scrShow(false);
  if (sc.hidden && !q) { if (!MU().on) return show(false); g.scrShow(true); sc.classList.add('mini'); mini(); auto = true; } // ra ngoài xe thì video thu về góc
  show(true);
  if (!sc.hidden) { const m = sc.classList.contains('mini'), r = (m ? $('ytH') : $('scrB')).getBoundingClientRect(); put(Math.round(r.width), Math.round(m ? r.height : r.width * 588 / 1024), `translate(${Math.round(r.left)}px,${Math.round(r.top)}px)`); }
  else { const w0 = (q[1][0] - q[0][0] + q[2][0] - q[3][0]) / 2, w = Math.max(lib ? 352 : 960, Math.round(w0 / 8) * 8); put(w, Math.round(w * 588 / 1024), warp(q, w, Math.round(w * 588 / 1024))); }
};
function list() {
  $('ytL').replaceChildren(...MU().list.flatMap((t, i) => { if (!isYT(t)) return []; const d = document.createElement('span'), a = document.createElement('button'), x = document.createElement('button'); a.textContent = t.n; a.setAttribute('aria-pressed', i == MU().cur); a.onclick = e => { note(''); G().mSel(i); e.currentTarget.blur(); }; x.textContent = 'Xóa'; x.setAttribute('aria-label', 'Xóa ' + t.n);
    x.onclick = () => { const M = MU(), c = M.cur; if (i == c) { P?.pauseVideo?.(); M.on = false; } M.list.splice(i, 1); if (i < c) M.cur--; else if (i == c) { M.cur = 0; last = null; $('ytR').hidden = true; } save(); list(); }; d.append(a, x); return [d]; }));
}
function boot() {
  try { for (const t of JSON.parse(localStorage[KEY] || '[]')) if (/^([\w-]{11})?$/.test(t.yt) && (t.yt || /^[\w-]{12,}$/.test(t.pl))) MU().list.push({ n: String(t.n || 'Video YouTube'), by: 'YouTube', yt: t.yt, pl: t.pl, fix: 1 }); } catch { }
  $('ytR').onclick = e => { e.currentTarget.blur(); self.ytLib(); };
  $('ytS').onclick = e => { $('scr').classList.toggle('mini'); mini(); auto = false; e.currentTarget.blur(); };
  const F = $('ytF'); for (const k of ['keydown', 'keyup']) F.addEventListener(k, e => e.stopPropagation()); // gõ link không làm xe chạy
  F.onsubmit = e => { e.preventDefault(); const p = parse($('ytU').value); if (!p) { note('Hãy dán link video hoặc playlist YouTube.'); $('ytU').value = ''; return; } note(''); let i = MU().list.findIndex(t => isYT(t) && t.yt == p.yt && (t.pl || '') == (p.pl || '')); if (i < 0) { MU().list.push({ n: p.yt ? 'Video YouTube' : 'Playlist YouTube', by: 'YouTube', ...p }); i = MU().list.length - 1; save(); } $('ytU').value = ''; $('ytU').blur(); G().mSel(i); };
  $('c').addEventListener('pointerenter', () => { if (document.activeElement?.tagName == 'IFRAME') back(); }); $('c').addEventListener('pointerdown', back); setLib(true);
}
const w = setInterval(() => { if (self.game) { clearInterval(w); boot(); } }, 100);
