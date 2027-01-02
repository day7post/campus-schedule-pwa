import { tryUnlock } from './crypto.js';

let D = null;
let deferredInstall = null;
let doneIdx = [];

const esc = (s) => String(s ?? '').replace(/[&<>"']/g,
  (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', '\'': '&#39;' }[c]));

const $ = (id) => document.getElementById(id);
const show = (id) => { $(id).hidden = false; };

async function unlock(pw) {
  const { D: data, blob } = await tryUnlock(pw);
  D = data;
  $('lock').hidden = true;
  show('app');
  const updated = blob.updated || (D.meta && D.meta.updated) || '';
  $('sync').textContent =
    (navigator.onLine ? '已同步' : '离线 · 上次同步') +
    (updated ? ' · 数据更新于 ' + updated : '');
  init();
}

$('unlock').onclick = async () => {
  const pw = $('pw').value.trim();
  try { await unlock(pw); }
  catch (e) { $('lockErr').textContent = '口令不对，再试一次'; }
};
$('pw').addEventListener('keydown', (e) => { if (e.key === 'Enter') $('unlock').click(); });

if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('sw.js').catch(() => {});
}
window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  deferredInstall = e;
  $('installBtn').hidden = false;
});
$('installBtn').onclick = async () => {
  if (!deferredInstall) return;
  deferredInstall.prompt();
  await deferredInstall.userChoice;
  deferredInstall = null;
  $('installBtn').hidden = true;
};

window.addEventListener('load', async () => {
  const saved = localStorage.getItem('pw');
  if (saved) {
    try { await unlock(saved); }
    catch (e) { localStorage.removeItem('pw'); }
  }
});

function init() {
  const meta = D.meta || {};
  if (meta.title) {
    document.title = meta.title;
    $('appTitle').textContent = meta.title;
    $('appTitle2').textContent = meta.title;
  }
  const now = new Date();
  const wd = ['日','一','二','三','四','五','六'][now.getDay()];
  const todayText =
    now.getFullYear() + '年' + (now.getMonth() + 1) + '月' + now.getDate() + '日 星期' + wd +
    (meta.school ? ' · ' + meta.school : '');
  $('today').textContent = todayText;

  const seg = $('seg');
  seg.onclick = (e) => {
    const b = e.target.closest('button'); if (!b) return;
    seg.querySelectorAll('button').forEach((x) => {
      x.setAttribute('aria-selected', x === b ? 'true' : 'false');
      x.classList.toggle('on', x === b);
    });
    document.querySelectorAll('section').forEach((s) => {
      s.classList.toggle('on', s.id === b.dataset.t);
    });
  };

  const dayMs = 864e5;
  const today0 = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  $('examList').innerHTML = (D.exams || []).map(([n, d, t, l, done]) => {
    const diff = Math.round((new Date(d + 'T00:00') - today0) / dayMs);
    const badge = done ? '已考完' : diff === 0 ? '今天' : diff > 0 ? diff + ' 天后' : '已过';
    return '<div class="row ' + (done ? 'done' : '') + '">' +
      '<div class="grow"><div class="name">' + esc(n) + '</div>' +
      '<div class="meta">' + esc(d.slice(5).replace('-', '月')) + '日 · ' + esc(t) + ' · ' + esc(l) + '</div></div>' +
      '<div class="badge">' + badge + '</div></div>';
  }).join('') || '<div class="row meta">暂无考试</div>';
  $('examNote').textContent =
    (meta.term ? meta.term + ' · ' : '') + '以学校教务系统为准';

  const dayNames = ['周一','周二','周三','周四','周五','周六','周日'];
  let curDay = now.getDay() === 0 ? 7 : now.getDay();
  function renderDays() {
    $('days').innerHTML = dayNames.map((n, i) =>
      '<button data-d="' + (i + 1) + '" aria-checked="' + (i + 1 === curDay) + '" class="' + (i + 1 === curDay ? 'on' : '') + '">' + n + '</button>').join('');
    $('ttList').innerHTML =
      ((D.timetable || {})[curDay] || []).map(([n, p, l, t, w]) =>
        '<div class="row"><div class="period">' + esc(p) + '</div><div class="grow">' +
        '<div class="name">' + esc(n) + '</div>' +
        '<div class="meta">' + esc(l) + (t ? ' · ' + esc(t) : '') + ' · ' + esc(w) + '</div></div></div>').join('') || '<div class="row meta">无课</div>';
  }
  $('days').onclick = (e) => {
    const b = e.target.closest('button');
    if (b) { curDay = +b.dataset.d; renderDays(); }
  };
  renderDays();
  $('ttNote').textContent =
    (meta.term ? meta.term + ' ' : '') + '本学期课表 · 节次以教务为准';

  $('planHead').innerHTML =
    '<div class="row"><div class="grow">' +
    '<div class="name big">' + esc(meta.planTitle || '培养计划') + '</div>' +
    '<div class="meta">' + esc(meta.planSubtitle || '') + '</div></div>' +
    (meta.planBadge ? '<div class="badge">' + esc(meta.planBadge) + '<small>' + esc(meta.planBadgeLabel || '') + '</small></div>' : '') +
    '</div>' +
    (meta.planSummary ? '<div class="row"><div class="grow meta">' + esc(meta.planSummary) + '</div></div>' : '');
  $('semList').innerHTML = (D.semesters || []).map(([n, m]) =>
    '<div class="row"><div class="grow"><div class="name">' + esc(n) + '</div>' +
    '<div class="meta">' + esc(m) + '</div></div></div>').join('');
  $('planNotes').innerHTML = (meta.notes || []).map(n =>
    '<div class="row"><div class="grow meta">' + esc(n) + '</div></div>').join('');
  $('planNote').textContent = meta.sourceNote || '';

  doneIdx = JSON.parse(localStorage.getItem('checkDone') || '[]');
  function renderCheck() {
    $('checkList').innerHTML = (D.checklist || []).map(([n, m, tip], i) =>
      '<div class="row ' + (doneIdx.includes(i) ? 'done' : '') + '">' +
      '<button class="check ' + (doneIdx.includes(i) ? 'on' : '') + '" data-i="' + i + '" aria-label="' + (doneIdx.includes(i) ? '取消打卡' : '打卡') + '">' + (doneIdx.includes(i) ? '✓' : '') + '</button>' +
      '<div class="grow"><div class="name">' + esc(n) + '</div><div class="meta">' + esc(m) + (tip ? ' · ' + esc(tip) : '') + '</div></div>' +
      '</div>').join('');
  }
  $('checkList').onclick = (e) => {
    const b = e.target.closest('.check'); if (!b) return;
    const i = +b.dataset.i;
    doneIdx = doneIdx.includes(i) ? doneIdx.filter((x) => x !== i) : [...doneIdx, i];
    try { localStorage.setItem('checkDone', JSON.stringify(doneIdx)); } catch { /* intentional no-op */ }
    renderCheck();
  };
  renderCheck();
}
