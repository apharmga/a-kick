/* 시즌 결산 그림 (1080×1920) · t초 시점의 한 장면을 그림
 * 화면에선 매 프레임 다시 그려서 움직이고(조명·카드 광택·숫자), 저장은 t=STILL 한 장 */
const WF = 'Pretendard,"Apple SD Gothic Neo","Malgun Gothic","Noto Sans KR",sans-serif', GOLD = '#F2C14E';
export const STILL = 2;   // 저장용 장면: 숫자 다 올라가고 카드 광택은 지나간 뒤
const md = (d) => (+d.substr(5, 2)) + '/' + (+d.substr(8, 2));
const ease = (x) => 1 - Math.pow(1 - Math.min(1, Math.max(0, x)), 3);
// 숫자가 0부터 올라감 (처음 1.2초)
const up = (v, t, d) => { const s = String(v), k = ease((t - (d || 0)) / 1.2); return k >= 1 ? s : (+v * k).toFixed(s.indexOf('.') >= 0 ? 1 : 0); };
// 다 올라간 뒤엔 숨 쉬듯 살짝 커졌다 작아짐 (ph로 숫자마다 박자 어긋나게)
const beat = (t, ph) => (t < 1.2 ? 0 : Math.max(0, Math.sin(t * 2.2 + ph)));

function rr(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
function box(c, x, y, w, h) { rr(c, x, y, w, h, 36); c.fillStyle = 'rgba(255,255,255,.06)'; c.fill(); c.strokeStyle = 'rgba(255,255,255,.1)'; c.lineWidth = 1.5; c.stroke(); }
function lbl(c, x, y, s) { c.textBaseline = 'alphabetic'; c.font = '700 24px ' + WF; c.fillStyle = 'rgba(255,255,255,.55)'; c.fillText(s, x, y); }
// 숫자 + 작은 단위. 금색 숫자는 박자에 맞춰 은은하게 빛남
function num(c, x, y, n, unit, size, col, b) {
  const s = 1 + 0.035 * (b || 0); c.save(); c.translate(x, y); c.scale(s, s); c.textBaseline = 'alphabetic';
  c.font = '900 ' + size + 'px ' + WF; c.fillStyle = col || '#fff';
  if (col === GOLD) { c.shadowColor = 'rgba(242,193,78,' + (0.25 + 0.5 * (b || 0)) + ')'; c.shadowBlur = 24 + 30 * (b || 0); }
  c.fillText(n, 0, 0); c.shadowColor = 'transparent'; const w = c.measureText(n).width;
  c.font = '700 ' + Math.round(size * 0.36) + 'px ' + WF; c.fillStyle = 'rgba(255,255,255,.7)'; c.fillText(unit, w + 8, 0); c.restore(); return w;
}
function bg(c, eyebrow) {
  let g = c.createLinearGradient(0, 0, 0, 1920); g.addColorStop(0, '#14286B'); g.addColorStop(0.45, '#0B1B4D'); g.addColorStop(1, '#060f2e'); c.fillStyle = g; c.fillRect(0, 0, 1080, 1920);
  g = c.createRadialGradient(920, 150, 0, 920, 150, 760); g.addColorStop(0, 'rgba(45,91,255,.5)'); g.addColorStop(1, 'rgba(45,91,255,0)'); c.fillStyle = g; c.fillRect(0, 0, 1080, 1920);
  c.strokeStyle = 'rgba(255,255,255,.1)'; c.lineWidth = 2; c.beginPath(); c.arc(540, 1920, 180, Math.PI, 0); c.stroke();   // 센터서클
  c.font = '700 22px ' + WF; const w = c.measureText(eyebrow).width + 60;
  rr(c, 70, 90, w, 54, 27); c.strokeStyle = 'rgba(242,193,78,.4)'; c.lineWidth = 1.5; c.stroke();
  c.fillStyle = GOLD; c.textBaseline = 'middle'; c.fillText(eyebrow, 100, 118);
}
// 시상식 서치라이트: 아래 양쪽에서 올라온 긴 빛줄기 4개가 천천히 좌우로 흔들림
function beams(c, t) {
  const oy = 520; c.save(); c.globalCompositeOperation = 'lighter';
  [[120, 1, 0], [300, 1, 2.1], [960, -1, 1.0], [780, -1, 3.0]].forEach(([ox, dir, ph]) => {
    const a = -Math.PI / 2 + dir * (0.32 + 0.28 * Math.sin(t * 0.8 + ph)), w = 0.06, L = 1250;
    const g = c.createLinearGradient(ox, oy, ox + Math.cos(a) * L, oy + Math.sin(a) * L);
    g.addColorStop(0, 'rgba(255,232,170,.30)'); g.addColorStop(0.55, 'rgba(255,232,170,.08)'); g.addColorStop(1, 'rgba(255,232,170,0)');
    c.fillStyle = g; c.beginPath(); c.moveTo(ox - 8, oy); c.lineTo(ox + Math.cos(a - w) * L, oy + Math.sin(a - w) * L); c.lineTo(ox + Math.cos(a + w) * L, oy + Math.sin(a + w) * L); c.lineTo(ox + 8, oy); c.closePath(); c.fill();
    const s = c.createRadialGradient(ox, oy, 0, ox, oy, 60); s.addColorStop(0, 'rgba(255,240,200,.35)'); s.addColorStop(1, 'rgba(255,240,200,0)'); c.fillStyle = s; c.fillRect(ox - 60, oy - 60, 120, 120);
  });
  c.restore();
}
function jersey(c, x, y, w, no) {
  c.save(); c.translate(x, y); c.scale(w / 100, w / 100);
  c.beginPath(); c.moveTo(30, 0); c.quadraticCurveTo(50, 14, 70, 0); c.lineTo(100, 16); c.lineTo(90, 38); c.lineTo(80, 33); c.lineTo(80, 92); c.lineTo(20, 92); c.lineTo(20, 33); c.lineTo(10, 38); c.lineTo(0, 16); c.closePath();
  const g = c.createLinearGradient(0, 0, 0, 92); g.addColorStop(0, '#4D78FF'); g.addColorStop(1, '#1E40C8'); c.fillStyle = g; c.fill();
  c.fillStyle = '#fff'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '900 ' + (String(no).length > 1 ? 36 : 42) + 'px ' + WF; c.fillText(no, 50, 58); c.restore(); c.textAlign = 'left';
}
function foot(c, s) { c.textBaseline = 'alphabetic'; c.font = '700 22px ' + WF; c.fillStyle = 'rgba(255,255,255,.45)'; c.fillText(s, 70, 1864); c.font = '900 22px ' + WF; c.fillStyle = '#fff'; c.textAlign = 'right'; c.fillText('A-KICK', 1010, 1864); c.textAlign = 'left'; }

/** 팀 결산. D: wrapData() + club, num(이름)→등번호 */
export function drawTeam(c, D, t) {
  bg(c, D.club + ' · ' + D.yr + ' 시즌 결산'); beams(c, t);
  c.textBaseline = 'alphabetic'; c.font = '900 92px ' + WF; c.fillStyle = '#fff'; c.fillText('올해 우리 팀,', 70, 270);
  const n = up(D.G.length, t) + '번'; c.save(); c.shadowColor = 'rgba(242,193,78,' + (0.3 + 0.4 * beat(t, 0)) + ')'; c.shadowBlur = 30;
  c.fillStyle = GOLD; c.fillText(n, 70, 370); c.restore(); c.fillStyle = '#fff'; c.fillText(' 모였어요', 70 + c.measureText(n).width, 370);
  c.font = '700 30px ' + WF; c.fillStyle = 'rgba(255,255,255,.62)'; c.fillText('1년 동안 쌓인 기록을 모아 봤어요', 70, 440);
  box(c, 70, 520, 520, 540); lbl(c, 110, 580, '우리 팀이 넣은 골');
  num(c, 106, 860, up(D.goals, t), '골', String(D.goals).length > 3 ? 160 : 200, GOLD, beat(t, 0.8));
  c.font = '700 24px ' + WF; c.fillStyle = 'rgba(255,255,255,.6)'; c.fillText('경기당 ' + (D.G.length ? (D.goals / D.G.length).toFixed(1) : 0) + '골' + (D.hot ? ' · 가장 화끈했던 날' : ''), 110, 970);
  if (D.hot) { c.font = '800 26px ' + WF; c.fillStyle = '#fff'; c.fillText(md(D.hot.date) + ', ' + D.hotN + '골', 110, 1010); }
  box(c, 610, 520, 400, 261); lbl(c, 646, 576, '평균 참석'); num(c, 646, 680, up(D.avg.toFixed(1), t, 0.1), '명', 96, '#fff', beat(t, 1.6));
  const mx = Math.max(...D.mon, 1); D.mon.forEach((v, i) => { const h = Math.max(4, v / mx * 50 * ease((t - i * 0.05) / 0.8)); c.fillStyle = v === mx ? GOLD : 'rgba(242,193,78,.3)'; rr(c, 646 + i * 27, 750 - h, 21, h, 3); c.fill(); });
  box(c, 610, 799, 400, 261); lbl(c, 646, 855, '가장 많이 모인 날'); if (D.big) num(c, 646, 960, up(D.big.players.length, t, 0.2), '명 · ' + md(D.big.date), 96, '#fff', beat(t, 2.4));
  c.font = '900 26px ' + WF; c.fillStyle = 'rgba(255,255,255,.5)'; c.fillText(D.yr + ' AWARDS', 70, 1140);
  const aw = [['출석왕', 'gp', '경기'], ['득점왕', 'g', '골'], ['도움왕', 'a', '도움'], ['MVP 최다', 'mvp', '회']].map(([s, k, u]) => [s, D.top(k), k, u]).filter((a) => a[1] && a[1][a[2]]);
  aw.forEach(([s, r, k, u], i) => {
    const y = 1170 + i * 140; box(c, 70, y, 940, 124); jersey(c, 98, y + 18, 92, D.num(r.name) || r.name.charAt(0));
    c.textBaseline = 'alphabetic'; c.font = '700 22px ' + WF; c.fillStyle = GOLD; c.fillText(s, 220, y + 50); c.font = '900 40px ' + WF; c.fillStyle = '#fff'; c.fillText(r.name, 220, y + 96);
    const v = up(r[k], t, 0.3 + i * 0.15); c.font = '900 72px ' + WF; const vw = c.measureText(String(r[k])).width; c.font = '700 28px ' + WF; const uw = c.measureText(u).width;
    num(c, 980 - uw - 8 - vw, y + 90, v, u, 72, '#fff', beat(t, 3 + i));
  });
  foot(c, '에이킥 앱에서 내 결산 보기');
}

const TIERC = { gold: ['#ffe9a3', '#e7bd4f', '#b5841f', '#f1d27e', '#2a1c02'], silver: ['#f4f6f8', '#c4ccd4', '#8f99a3', '#dfe4e9', '#141b22'], bronze: ['#e3a06c', '#b8693a', '#8a4a24', '#c88556', '#2b1306'] };
// 카드 광택: 1초 뒤부터 2.6초마다 빛줄기가 대각선으로 0.9초 동안 지나감
const shine = (t) => { if (t < 1) return -1; const p = ((t - 1) % 2.6) / 0.9; return p < 1 ? p : -1; };
// 선수 카드 (300×440 · 오른쪽 위·왼쪽 아래 사선 컷)
function card(c, x, y, s, K, n, club, yr, t) {
  const T = TIERC[K.tier], ink = T[4]; c.save(); c.translate(x, y); c.scale(s, s);
  c.beginPath(); c.moveTo(0, 0); c.lineTo(254, 0); c.lineTo(300, 46); c.lineTo(300, 440); c.lineTo(46, 440); c.lineTo(0, 394); c.closePath();
  c.shadowColor = 'rgba(0,0,0,.45)'; c.shadowBlur = 40; c.shadowOffsetY = 20;
  const g = c.createLinearGradient(0, 0, 300, 440); g.addColorStop(0, T[0]); g.addColorStop(0.38, T[1]); g.addColorStop(0.7, T[2]); g.addColorStop(1, T[3]); c.fillStyle = g; c.fill(); c.shadowColor = 'transparent';
  c.save(); c.clip(); const h = c.createRadialGradient(225, 66, 0, 225, 66, 260); h.addColorStop(0, 'rgba(255,255,255,.55)'); h.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = h; c.fillRect(0, 0, 300, 440);
  c.fillStyle = ink; c.textBaseline = 'alphabetic'; c.textAlign = 'center'; c.font = '900 56px ' + WF; c.fillText(up(K.ovr, t), 58, 72);
  c.font = '800 20px ' + WF; c.fillText(K.pos || K.tier.toUpperCase(), 58, 98);
  jersey(c, 108, 28, 150, K.num || n.charAt(0));
  c.fillStyle = ink; c.textAlign = 'center'; c.font = '900 30px ' + WF; c.fillText(n, 150, 236); c.strokeStyle = ink; c.globalAlpha = 0.2; c.lineWidth = 1; c.beginPath(); c.moveTo(24, 250); c.lineTo(276, 250); c.stroke(); c.globalAlpha = 1;
  rr(c, 24, 264, 252, 112, 14); c.fillStyle = 'rgba(255,255,255,.25)'; c.fill();
  K.st.forEach(([l, v], i) => { const cx = 60 + (i % 3) * 84, cy = 308 + Math.floor(i / 3) * 48; c.fillStyle = ink; c.font = '900 26px ' + WF; c.fillText(up(v, t, 0.2 + i * 0.05), cx, cy); c.font = '700 13px ' + WF; c.globalAlpha = 0.65; c.fillText(l, cx, cy + 18); c.globalAlpha = 1; });
  c.font = '700 13px ' + WF; c.globalAlpha = 0.6; c.fillText(club + ' · ' + yr + ' SEASON', 150, 410); c.globalAlpha = 1;
  const p = shine(t);
  if (p >= 0) {   // 대각선 빛줄기
    const bx = -200 + p * 700; c.globalCompositeOperation = 'lighter';
    const sg = c.createLinearGradient(bx - 70, 0, bx + 70, 0); sg.addColorStop(0, 'rgba(255,255,255,0)'); sg.addColorStop(0.5, 'rgba(255,250,225,.6)'); sg.addColorStop(1, 'rgba(255,255,255,0)');
    c.setTransform(c.getTransform().translate(150, 220).rotate(0.45).translate(-150, -220)); c.fillStyle = sg; c.fillRect(bx - 70, -200, 140, 840);
  }
  c.restore(); c.textAlign = 'left'; c.restore();
}

/** 나의 시즌 카드. K: wrapCard() */
export function drawMe(c, D, K, n, t) {
  bg(c, D.club + ' · 나의 ' + D.yr);
  c.textBaseline = 'alphabetic'; c.font = '900 84px ' + WF; c.fillStyle = '#fff'; c.fillText(n + '님의', 70, 260); c.fillStyle = GOLD; c.fillText(D.yr + ' 시즌 카드', 70, 355);
  const p = shine(t), glow = 0.3 + 0.15 * Math.sin(t * 2.4) + (p >= 0 ? 0.25 * Math.sin(p * Math.PI) : 0);   // 광택 지나갈 때 뒤 후광도 같이 밝아짐
  const g = c.createRadialGradient(540, 840, 0, 540, 840, 400); g.addColorStop(0, 'rgba(242,193,78,' + glow + ')'); g.addColorStop(1, 'rgba(242,193,78,0)'); c.fillStyle = g; c.fillRect(0, 440, 1080, 800);
  card(c, 540 - 232, 500, 1.55, K, n, D.club, D.yr, t);
  c.textAlign = 'center'; c.font = '700 24px ' + WF; c.fillStyle = 'rgba(255,255,255,.55)'; c.fillText('올해의 칭호', 540, 1250);
  const a = D.G.length + '경기 중 ' + K.r.gp + '번, ', b = K.title; c.font = '900 60px ' + WF; const aw = c.measureText(a).width, bw = c.measureText(b).width, sx = 540 - (aw + bw) / 2;
  c.textAlign = 'left'; c.fillStyle = '#fff'; c.fillText(a, sx, 1326);
  c.save(); c.shadowColor = 'rgba(242,193,78,' + (0.2 + 0.4 * beat(t, 1)) + ')'; c.shadowBlur = 26; c.fillStyle = GOLD; c.fillText(b, sx + aw, 1326); c.restore();
  [['출석', K.r.gp, '/ ' + D.G.length + '경기', 'gp'], ['골', K.r.g, '골', 'g'], ['도움', K.r.a, '도움', 'a'], ['MVP', K.r.mvp, '회', 'mvp']].forEach(([l, v, u, k], i) => {
    const x = 70 + (i % 2) * 478, y = 1380 + Math.floor(i / 2) * 210, rk = D.rank(k, n); box(c, x, y, 462, 194); lbl(c, x + 34, y + 50, l);
    num(c, x + 34, y + 124, up(v, t, 0.3 + i * 0.12), u, 68, '#fff', beat(t, 2 + i));
    if (!v) return;   // 기록 0이면 순위 안 붙임 (모두 0이면 다 1위가 돼서)
    const s = '팀 ' + rk + '위'; c.font = '900 21px ' + WF; const tw = c.measureText(s).width + 28; rr(c, x + 34, y + 140, tw, 34, 17); c.fillStyle = rk <= 3 ? GOLD : 'rgba(255,255,255,.14)'; c.fill();
    c.fillStyle = rk <= 3 ? '#2a1c02' : '#fff'; c.textBaseline = 'middle'; c.fillText(s, x + 48, y + 158);
  });
  foot(c, '저장해서 스토리에 올려 보세요');
}
