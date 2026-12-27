/*!
 * app.js — 丁未録（ていみろく）画面ロジック（日本語版）
 * ・入力フォーム（年・月・日・時・分・性別）→ SajuEngine.getPillars() → 結果レンダー
 * ・大運（10年ごとの流れ）は SajuEngine.getDaYun()
 * ・結果カード PNG は Canvas API だけで直接描画（html2canvas など外部依存 0）
 * ・localStorage には最後の入力だけを保存（外部送信 0）
 */
(function () {
  'use strict';

  var CFG = window.SAJU_CONFIG;
  var ENG = window.SajuEngine;
  var STORE_KEY = 'jeongmirokjp:input';
  var WEEKDAYS = ['日', '月', '火', '水', '木', '金', '土'];
  var ZODIAC = ['ねずみ', 'うし', 'とら', 'うさぎ', 'たつ', 'へび', 'うま', 'ひつじ', 'さる', 'とり', 'いぬ', 'いのしし'];
  var EL_CLASS = { '木': 'el-mok', '火': 'el-hwa', '土': 'el-to', '金': 'el-geum', '水': 'el-su' };
  var EL_BAR = { '木': '#8CB378', '火': '#EE9E86', '土': '#DDB66F', '金': '#C7C4BB', '水': '#8AB0D3' };
  var EL_INK = { '木': '#3F6030', '火': '#9A452A', '土': '#7A5A1F', '金': '#5A5852', '水': '#2C4F70' };
  var EL_SOFT = { '木': '#E3EFD7', '火': '#FCE3D7', '土': '#F7ECD2', '金': '#EFEDE8', '水': '#DDE9F4' };

  var $ = function (id) { return document.getElementById(id); };
  var lastResult = null;
  var monthlyData = null;
  var selectedMonth = 0;
  var lastCompat = null;
  var cardTheme = 'ivory';

  function branchTenGod(dayStem, branch) {
    /* 地支の本気の五行＋陰陽（子・寅・辰… 偶数番目＝陽）を天干に見立てて通変星を計算 */
    return ENG.tenGod(dayStem, ENG.branchElement(branch) * 2 + (branch % 2));
  }

  function characterTitle(p) {
    var ct = CFG.charTitle;
    var dmKey = ENG.GANS[p.day.stem], brKey = ENG.JIS[p.day.branch];
    var dm = CFG.dayMasters[dmKey];
    var jc = ENG.jiChar(p.day.branch);
    return {
      title: ct.template
        .replace('{place}', ct.stemPlace[dmKey])
        .replace('{scene}', ct.branchScene[brKey])
        .replace('{ganji}', dmKey + brKey),
      sub: dm.name + ' × ' + jc.kanji + '（' + jc.reading + '）' + jc.element + '・日支は' + branchTenGod(p.day.stem, p.day.branch) + 'の気配'
    };
  }

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function pad2(n) { return (n < 10 ? '0' : '') + n; }

  /* ── セレクトの選択肢を埋める ──────────────────────────── */
  function fillSelect(sel, items, placeholder) {
    var html = '';
    if (placeholder) html += '<option value="" selected disabled>' + esc(placeholder) + '</option>';
    for (var i = 0; i < items.length; i++) {
      html += '<option value="' + esc(items[i].v) + '">' + esc(items[i].t) + '</option>';
    }
    sel.innerHTML = html;
  }

  function populateStatic() {
    var years = [], mons = [], hours = [], mins = [];
    for (var y = CFG.birthYearMax; y >= CFG.birthYearMin; y--) years.push({ v: y, t: y + '年' });
    for (var m = 1; m <= 12; m++) mons.push({ v: m, t: m + '月' });
    for (var h = 0; h < 24; h++) hours.push({ v: h, t: pad2(h) + '時' });
    for (var mi = 0; mi < 60; mi++) mins.push({ v: mi, t: pad2(mi) + '分' });
    fillSelect($('birthYear'), years, '年');
    fillSelect($('birthMonth'), mons, '月');
    fillSelect($('birthHour'), hours, null);
    fillSelect($('birthMinute'), mins, null);
    $('birthHour').value = '12';
    $('birthMinute').value = '0';
    fillDays();
    updateHourHint();
  }

  function daysInMonth(y, m) {
    if (!y || !m) return 31;
    return new Date(Date.UTC(y, m, 0)).getUTCDate();
  }

  function fillDays(keep) {
    var y = +$('birthYear').value || 0;
    var m = +$('birthMonth').value || 0;
    var cur = keep != null ? keep : (+$('birthDay').value || 0);
    var n = daysInMonth(y, m);
    var items = [];
    for (var d = 1; d <= n; d++) items.push({ v: d, t: d + '日' });
    var sel = $('birthDay');
    fillSelect(sel, items, '日');
    if (cur && cur <= n) sel.value = String(cur);
  }

  function hourBranchName(h) {
    var br = Math.floor(((h + 1) % 24) / 2);
    var j = ENG.JIS[br];
    var start = br === 0 ? 23 : br * 2 - 1;
    var end = (start + 1) % 24;
    var reading = ENG.JI_YOMI[br];
    return j + 'の刻（' + reading + '・' + pad2(start) + ':00〜' + pad2(end) + ':59）';
  }

  function updateHourHint() {
    var hint = $('hourHint');
    if (!hint) return;
    if ($('unknownTime').checked) { hint.textContent = '時刻不明・三柱で占い'; return; }
    hint.textContent = hourBranchName(+$('birthHour').value);
  }

  function syncUnknownTime() {
    var unk = $('unknownTime').checked;
    $('birthHour').disabled = unk;
    $('birthMinute').disabled = unk;
    updateHourHint();
  }

  /* ── 保存・復元 ─────────────────────────────────────────── */
  function saveInput(v) {
    try { localStorage.setItem(STORE_KEY, JSON.stringify(v)); } catch (e) {}
  }
  function loadInput() {
    try { return JSON.parse(localStorage.getItem(STORE_KEY) || 'null'); } catch (e) { return null; }
  }
  function clearInput() { try { localStorage.removeItem(STORE_KEY); } catch (e) {} }

  /* ── 入力の読み取り・検証 ───────────────────────────────── */
  function selectedGender() {
    var el = document.querySelector('input[name="gender"]:checked');
    return el ? el.value : '';
  }

  function readForm() {
    var y = $('birthYear').value ? +$('birthYear').value : 0;
    var mo = $('birthMonth').value ? +$('birthMonth').value : 0;
    var d = $('birthDay').value ? +$('birthDay').value : 0;
    var unknown = $('unknownTime').checked;
    var h = unknown ? null : +$('birthHour').value;
    var mi = unknown ? 0 : +$('birthMinute').value;
    var name = ($('nickname').value || '').trim().slice(0, 12);
    return { y: y, mo: mo, d: d, h: h, mi: mi, unknown: unknown, name: name, gender: selectedGender() };
  }

  function validate(inp) {
    if (!inp.y || !inp.mo || !inp.d) return '生年月日（年・月・日）をすべて選んでください。';
    if (inp.y < CFG.birthYearMin || inp.y > CFG.birthYearMax) return '生まれた年は' + CFG.birthYearMin + '〜' + CFG.birthYearMax + '年まで計算できます。';
    var dim = daysInMonth(inp.y, inp.mo);
    if (inp.d < 1 || inp.d > dim) return 'その月に' + inp.d + '日はありません。日付を選び直してください。';
    if (!inp.unknown) {
      if (isNaN(inp.h) || inp.h < 0 || inp.h > 23) return '生まれた時（0〜23時）を選んでください。';
      if (isNaN(inp.mi) || inp.mi < 0 || inp.mi > 59) return '生まれた分（0〜59分）を選んでください。';
    }
    if (inp.gender !== 'male' && inp.gender !== 'female') return '性別を選んでください（大運の順行・逆行の判定に使います）。';
    return '';
  }

  /* ── 五行の分析 ─────────────────────────────────────────── */
  function analyzeElements(p) {
    var counts = ENG.elementCounts(p);
    var order = CFG.elementOrder;
    var total = 0, max = 0, i;
    for (i = 0; i < order.length; i++) { total += counts[order[i]]; if (counts[order[i]] > max) max = counts[order[i]]; }
    var min = 99;
    for (i = 0; i < order.length; i++) if (counts[order[i]] < min) min = counts[order[i]];
    var most = [], least = [];
    for (i = 0; i < order.length; i++) {
      if (counts[order[i]] === max) most.push(order[i]);
      if (counts[order[i]] === min) least.push(order[i]);
    }
    /* 足りない五行：最少のうち「日干を助ける印星 → 比劫 → 食傷 → 財星 → 官星」の順を優先 */
    var meElIdx = ENG.stemElement(p.day.stem);
    var priority = [(meElIdx + 4) % 5, meElIdx, (meElIdx + 1) % 5, (meElIdx + 2) % 5, (meElIdx + 3) % 5].map(function (x) { return ENG.ELEMENTS[x]; });
    var pick = least[0];
    for (i = 0; i < priority.length; i++) if (least.indexOf(priority[i]) >= 0) { pick = priority[i]; break; }
    return { counts: counts, total: total, max: max, min: min, most: most, least: least, lucky: pick };
  }

  /* ── 結果のレンダー ─────────────────────────────────────── */
  function render(inp) {
    var p = ENG.getPillars(inp.y, inp.mo, inp.d, inp.unknown ? null : inp.h, inp.mi);
    if (!p.ok) { showError('この日付は計算範囲の外です。'); return; }
    var dmKey = ENG.GANS[p.day.stem];
    var dm = CFG.dayMasters[dmKey];
    var an = analyzeElements(p);
    var lucky = CFG.elements[an.lucky];
    var dayun = ENG.getDaYun(inp.y, inp.mo, inp.d, inp.unknown ? null : inp.h, inp.mi, inp.gender);
    lastResult = { inp: inp, p: p, dmKey: dmKey, dm: dm, an: an, lucky: lucky, dayun: dayun };

    /* 見出し・チップ */
    $('resultTitle').textContent = inp.name ? (inp.name + 'さんの四柱') : '四柱の結果';
    var ctitle = characterTitle(p);
    $('charTitle').textContent = ctitle.title;
    $('charSub').textContent = ctitle.sub;
    var wd = WEEKDAYS[new Date(Date.UTC(inp.y, inp.mo - 1, inp.d)).getUTCDay()];
    var chips = [];
    chips.push('<span>新暦 ' + inp.y + '. ' + inp.mo + '. ' + inp.d + '.（' + wd + '）' + (inp.unknown ? '' : ' ' + pad2(inp.h) + ':' + pad2(inp.mi)) + '</span>');
    if (p.lunar) chips.push('<span>旧暦 ' + p.lunar.year + '年' + p.lunar.month + '月' + p.lunar.day + '日（' + (p.lunar.leap ? '閏月' : '閏月なし') + '）</span>');
    chips.push('<span class="chip-sage">' + ENG.GANS[p.year.stem] + ENG.JIS[p.year.branch] + '年・' + ZODIAC[p.year.branch] + '年</span>');
    if (p.dayShifted) chips.push('<span class="chip-peach">夜子時（23時以降）・日柱は翌日基準</span>');
    if (inp.unknown) chips.push('<span class="chip-peach">時刻不明・三柱で占い</span>');
    $('resultChips').innerHTML = chips.join('');

    /* 節気の案内 */
    var j = p.jeol, n = p.nextJeol;
    var dayMs = 86400000;
    var born = Date.UTC(inp.y, inp.mo - 1, inp.d, inp.unknown ? 12 : inp.h, inp.mi);
    var passed = Math.max(0, Math.floor((born - j.ms) / dayMs));
    var remain = Math.max(0, Math.ceil((n.ms - born) / dayMs));
    $('resultJeol').textContent = 'この月を開く節気：' + j.name + '（' + j.month + '.' + j.day + ' ' + pad2(j.hour) + ':' + pad2(j.minute) + '）から' + passed +
      '日・次の節気 ' + n.name + '（' + n.month + '.' + n.day + ' ' + pad2(n.hour) + ':' + pad2(n.minute) + '）まで' + remain + '日';

    /* 四つの柱（時・日・月・年） */
    var cols = [];
    cols.push({ label: '時柱', pillar: p.hour, isDay: false });
    cols.push({ label: '日柱', pillar: p.day, isDay: true });
    cols.push({ label: '月柱', pillar: p.month, isDay: false });
    cols.push({ label: '年柱', pillar: p.year, isDay: false });

    var html = '';
    for (var c = 0; c < cols.length; c++) {
      var col = cols[c], pil = col.pillar;
      if (!pil) {
        html += '<div class="pillar is-muted" role="row">' +
          '<span class="pillar-name">時柱</span>' +
          '<span class="pillar-ten">不明</span>' +
          '<span class="pillar-char"><span class="ko">—</span><span class="hanja">?</span><span class="el">不明</span></span>' +
          '<span class="pillar-char"><span class="ko">—</span><span class="hanja">?</span><span class="el">不明</span></span>' +
          '</div>';
        continue;
      }
      var g = ENG.ganChar(pil.stem), b = ENG.jiChar(pil.branch);
      var tg = col.isDay ? '日干' : ENG.tenGod(p.day.stem, pil.stem);
      html += '<div class="pillar' + (col.isDay ? ' is-day' : '') + '" role="row">' +
        (col.isDay ? '<span class="pillar-me">わたし</span>' : '') +
        '<span class="pillar-name">' + col.label + '</span>' +
        '<span class="pillar-ten">' + tg + '</span>' +
        '<span class="pillar-char ' + EL_CLASS[g.element] + '"><span class="ko">' + g.kanji + '</span><span class="hanja">' + g.reading + '</span><span class="el">' + g.element + '・' + (g.yang ? '陽' : '陰') + '</span></span>' +
        '<span class="pillar-char ' + EL_CLASS[b.element] + '"><span class="ko">' + b.kanji + '</span><span class="hanja">' + b.reading + '</span><span class="el">' + b.element + '</span></span>' +
        '</div>';
    }
    $('pillars').innerHTML = html;

    var note = '上から天干（天の気）、下から地支（地の気）です。日干（わたし）を基準に、ほかの天干に通変星を付けています。';
    if (p.dayShifted) note = '23:00以降のご生まれなので、夜子時方式により日柱を翌日（' + (inp.d + 1 > daysInMonth(inp.y, inp.mo) ? (inp.mo % 12 + 1) + '月' + 1 + '日' : inp.mo + '月' + (inp.d + 1) + '日') + '）として計算しました。' + note;
    if (inp.unknown) note = '生まれた時刻がわからないため、年・月・日の三柱だけを出しました（日柱は0:00基準）。23時以降生まれの方は日柱が一日ずれることがあります。' + note;
    $('pillarsNote').textContent = note;

    renderOhaeng(an);
    renderIlgan(dm, dmKey, p);
    renderSewoon(dm, an, lucky);
    renderDaYun(inp, p, dayun);
    renderMonthly(p);
    resetCompat();

    $('result').hidden = false;
    renderRecommend();
    renderPartner('partnerMidSlot', CFG.partnerMid);
    renderPartner('partnerSlot', CFG.partnerBanner);
    try {
      window.dispatchEvent(new CustomEvent('saju:rendered', { detail: { pillars: [p.year, p.month, p.day, p.hour], dayKey: dmKey, gender: inp.gender } }));
    } catch (e) {}
  }

  function renderOhaeng(an) {
    var order = CFG.elementOrder, i;
    var r = 54, C = 2 * Math.PI * r;
    var acc = 0;
    var svg = '<circle cx="80" cy="80" r="' + r + '" stroke="#EFE8D8" stroke-width="22"></circle>';
    var bars = '';
    for (i = 0; i < order.length; i++) {
      var el = order[i], cnt = an.counts[el], frac = an.total ? cnt / an.total : 0;
      var dash = (frac * C).toFixed(2), gap = (C - frac * C).toFixed(2);
      if (cnt > 0) {
        svg += '<circle cx="80" cy="80" r="' + r + '" stroke="' + EL_BAR[el] + '" stroke-width="22" stroke-dasharray="' + dash + ' ' + gap + '" stroke-dashoffset="' + (-acc * C).toFixed(2) + '" stroke-linecap="butt"></circle>';
        acc += frac;
      }
      var pct = an.total ? Math.round(frac * 100) : 0;
      bars += '<li>' +
        '<span class="bar-name" style="color:' + EL_INK[el] + '">' + el + ' <small>' + CFG.elements[el].yomi + '</small></span>' +
        '<span class="bar-track"><span class="bar-fill" style="width:' + pct + '%;background:' + EL_BAR[el] + '"></span></span>' +
        '<span class="bar-count">' + cnt + '個</span>' +
        '</li>';
    }
    $('ohaengDonut').innerHTML = svg;
    $('donutTotal').textContent = String(an.total);
    $('ohaengBars').innerHTML = bars;

    var mostTxt = an.most.map(function (e) { return e + ' ' + an.counts[e] + '個'; }).join('・');
    var leastTxt = an.least.map(function (e) { return e + ' ' + an.counts[e] + '個'; }).join('・');
    var luckyEl = an.lucky, le = CFG.elements[luckyEl];
    $('ohaengSummary').innerHTML = '最も多い五行は <b>' + mostTxt + '</b>、最も少ない五行は <b>' + leastTxt + '</b>です。' +
      '不足を補ってくれるラッキー五行は <b>' + luckyEl + '（' + le.yomi + '）</b> — ' + le.colors + '、' + le.direction + '、数字 ' + le.numbers + ' で補ってみましょう。' +
      (an.least.length > 1 ? ' <span style="font-weight:500">（最も少ない五行が複数あるときは、日干を助ける気を先に選びました。）</span>' : '');
  }

  function renderIlgan(dm, dmKey, p) {
    $('ilganKicker').textContent = '日干（にっかん）・わたし — ' + dmKey + '（' + dm.yomi + '）・' + dm.element + '・' + dm.pol;
    $('ilganTitle').textContent = dm.title;
    var glyph = $('ilganGlyph');
    glyph.textContent = dm.hanja;
    glyph.className = 'ilgan-glyph ' + EL_CLASS[dm.element];
    $('ilganOneLiner').textContent = dm.oneLiner;
    $('ilganTraits').textContent = dm.traits;
    $('ilganStrengths').innerHTML = dm.strengths.map(function (s) { return '<span>' + esc(s) + '</span>'; }).join('');
    $('ilganWatch').innerHTML = dm.watch.map(function (s) { return '<span>' + esc(s) + '</span>'; }).join('');
  }

  function renderSewoon(dm, an, lucky) {
    var s = dm.sewoon;
    $('sewoonSummary').textContent = CFG.sewoon.summary;
    $('sewoonTitleLine').textContent = s.title;
    $('sewoonHeadline').textContent = s.headline;
    $('sewoonKeywords').innerHTML = s.keywords.map(function (k) { return '<span>#' + esc(k) + '</span>'; }).join('');
    $('sewoonTips').innerHTML =
      '<div class="tip t-money"><h4><span class="ico" aria-hidden="true">💰</span>金運</h4><p>' + esc(s.money) + '</p></div>' +
      '<div class="tip t-love"><h4><span class="ico" aria-hidden="true">💗</span>恋愛</h4><p>' + esc(s.love) + '</p></div>' +
      '<div class="tip t-work"><h4><span class="ico" aria-hidden="true">💼</span>仕事</h4><p>' + esc(s.work) + '</p></div>' +
      '<div class="tip t-health"><h4><span class="ico" aria-hidden="true">🌿</span>健康</h4><p>' + esc(s.health) + '</p></div>';
    $('luckyBox').innerHTML =
      '<div class="lucky"><div class="l-k">ラッキーカラー・' + lucky.hanja + '</div><div class="l-v"><span class="swatch" style="background:' + EL_BAR[an.lucky] + '"></span>' + esc(lucky.colors) + '</div></div>' +
      '<div class="lucky"><div class="l-k">ラッキー方位</div><div class="l-v">' + esc(lucky.direction) + '</div></div>' +
      '<div class="lucky"><div class="l-k">ラッキーナンバー</div><div class="l-v">' + esc(lucky.numbers) + '</div></div>' +
      '<p class="lucky-note">四柱で最も少なかった ' + an.lucky + '（' + lucky.yomi + '）の気を補う色・方位・数字です — ' + esc(lucky.tip) + '</p>';
  }

  /* ── 大運（10年ごとの流れ） ─────────────────────────────── */
  function renderDaYun(inp, p, dy) {
    var R = CFG.daYun;
    $('dayunKicker').textContent = R.kicker;
    $('dayunTitle').textContent = R.title;
    $('dayunSub').textContent = R.sub;
    if (!dy || !dy.ok) {
      $('dayunRule').textContent = '';
      $('dayunStrip').innerHTML = '';
      $('dayunFoot').textContent = '';
      $('dayunNote').textContent = '';
      return;
    }
    var gan = ENG.GAN_HANJA[p.year.stem];
    var dirLabel = dy.forward ? R.ruleForward : R.ruleBackward;
    var genderLabel = dy.gender === 'male' ? '男性' : '女性';
    $('dayunRule').innerHTML = R.ruleText
      .replace('{gan}', gan)
      .replace('{pol}', dy.yangYear ? '陽' : '陰')
      .replace('{gender}', genderLabel)
      .replace('{dir}', '<b>' + dirLabel + '</b>')
      .replace('{age}', String(dy.startYears))
      .replace('{months}', String(dy.startMonths));

    var ageNow = CFG.sewoon.year - inp.y;
    var cur = null, html = '';
    for (var i = 0; i < dy.list.length; i++) {
      var it = dy.list[i];
      var isCur = ageNow >= it.ageFrom && ageNow <= it.ageTo;
      if (isCur) cur = it;
      var ganji = ENG.GANS[it.stem] + ENG.JIS[it.branch];
      var reading = ENG.ganjiReading(it.stem, it.branch);
      var el = ENG.ELEMENTS[ENG.stemElement(it.stem)];
      html += '<div class="dayun-item' + (isCur ? ' is-current' : '') + '" role="listitem" data-el="' + el + '"' +
        ' aria-label="' + it.ageFrom + '歳から' + it.ageTo + '歳 ' + ganji + ' ' + it.tenGod + ' ' + it.yearFrom + '年から' + it.yearTo + '年' + (isCur ? ' いまここ' : '') + '">' +
        (isCur ? '<span class="dy-now">' + R.nowLabel + '</span>' : '') +
        '<span class="dy-age">' + R.ageRange.replace('{from}', String(it.ageFrom)).replace('{to}', String(it.ageTo)) + '</span>' +
        '<span class="dy-ganji">' + ganji + '<small>' + reading + '</small></span>' +
        '<span class="dy-tg">' + it.tenGod + '</span>' +
        '<span class="dy-year">' + R.yearRange.replace('{from}', String(it.yearFrom)).replace('{to}', String(it.yearTo)) + '</span>' +
        '</div>';
    }
    $('dayunStrip').innerHTML = html;
    if (cur) {
      $('dayunFoot').textContent = R.nowFoot.replace('{age}', String(ageNow)) + (dy.approxTime ? ' ' + R.unknownTimeNote : '');
    } else {
      $('dayunFoot').textContent = '2027年の満年齢（' + ageNow + '歳）は、まだ最初の大運に入る前です。' + (dy.approxTime ? ' ' + R.unknownTimeNote : '');
    }
    $('dayunNote').textContent = R.note;
  }

  /* ── 2027年 月運の流れ ─────────────────────────────────── */
  function gradeLabel(score) {
    var g = CFG.monthly.grade;
    for (var i = 0; i < g.length; i++) if (score >= g[i].min) return g[i].label;
    return g[g.length - 1].label;
  }

  function computeMonthly(p) {
    var M = CFG.monthly, out = [];
    for (var m = 1; m <= 12; m++) {
      /* その月の15日正午を基準にすると、その月の節月（月柱）をエンジンからそのまま得られる */
      var mp = ENG.getPillars(2027, m, 15, 12, 0);
      var stem = mp.month.stem, branch = mp.month.branch;
      var tg = ENG.tenGod(p.day.stem, stem);
      var bg = branchTenGod(p.day.stem, branch);
      var score = Math.round(M.scoreByTenGod[tg] * 0.65 + M.scoreByTenGod[bg] * 0.35);
      score = Math.max(35, Math.min(97, score));
      var info = M.byTenGod[tg];
      out.push({
        month: m, ganji: ENG.GANS[stem] + ENG.JIS[branch], hanja: ENG.GAN_HANJA[stem] + ENG.JI_HANJA[branch],
        el: ENG.ELEMENTS[ENG.stemElement(stem)], tenGod: tg, branchGod: bg,
        score: score, grade: gradeLabel(score), label: info.label,
        line: info.line, action: info.action, watch: info.watch,
        jeol: mp.jeol, nextJeol: mp.nextJeol
      });
    }
    return out;
  }

  function renderMonthly(p) {
    monthlyData = computeMonthly(p);
    var maxI = 0;
    for (var i = 1; i < monthlyData.length; i++) if (monthlyData[i].score > monthlyData[maxI].score) maxI = i;
    selectedMonth = maxI;
    var html = '';
    for (i = 0; i < monthlyData.length; i++) {
      var d = monthlyData[i];
      var pct = Math.max(24, Math.min(100, Math.round((d.score - 48) / 44 * 76 + 24)));
      html += '<button type="button" class="month-col" data-month="' + i + '" aria-pressed="' + (i === selectedMonth ? 'true' : 'false') +
        '" aria-label="' + d.month + '月 ' + d.ganji + '月 ' + d.score + '点 ' + esc(d.grade) + '">' +
        '<span class="m-score">' + d.score + '</span>' +
        '<span class="m-bar-track"><span class="m-bar" style="height:' + pct + '%;background:' + EL_BAR[d.el] + '"></span></span>' +
        '<span class="m-num">' + d.month + '月</span>' +
      '</button>';
    }
    $('monthChart').innerHTML = html;
    var legend = '';
    for (i = 0; i < CFG.elementOrder.length; i++) {
      var el = CFG.elementOrder[i];
      legend += '<li><span class="lg-dot" style="background:' + EL_BAR[el] + '"></span>' + el + '</li>';
    }
    $('monthLegend').innerHTML = legend + '<li class="lg-note">棒の色＝その月の天干の五行</li>';
    showMonthDetail(selectedMonth);
  }

  function showMonthDetail(i) {
    if (!monthlyData || !monthlyData[i]) return;
    selectedMonth = i;
    var d = monthlyData[i];
    var cols = $('monthChart').querySelectorAll('.month-col');
    for (var k = 0; k < cols.length; k++) cols[k].setAttribute('aria-pressed', String(+cols[k].dataset.month === i));
    var j = d.jeol, n = d.nextJeol;
    $('monthDetail').innerHTML =
      '<div class="md-head">' +
        '<div class="md-head-txt">' +
          '<span class="md-month">' + d.month + '月・' + d.ganji + '月（' + d.hanja + '）</span>' +
          '<p class="md-ten">天干 <b>' + d.tenGod + '</b>・地支 <b>' + d.branchGod + '</b>・節気 ' + j.name + ' ' + j.month + '.' + j.day + ' 〜 ' + n.name + ' ' + n.month + '.' + n.day + '</p>' +
        '</div>' +
        '<div class="md-score" style="border-color:' + EL_BAR[d.el] + '"><strong>' + d.score + '</strong><span>' + esc(d.grade) + '</span></div>' +
      '</div>' +
      '<p class="md-label">' + esc(d.label) + '</p>' +
      '<p class="md-line">' + esc(d.line) + '</p>' +
      '<div class="md-rows">' +
        '<div class="md-row md-do"><span class="md-k">おすすめの行動</span><p>' + esc(d.action) + '</p></div>' +
        '<div class="md-row md-watch"><span class="md-k">気をつける点</span><p>' + esc(d.watch) + '</p></div>' +
      '</div>';
    var box = $('monthDetail');
    box.classList.remove('pop'); void box.offsetWidth; box.classList.add('pop');
  }

  /* ── 1分相性診断 ───────────────────────────────────────── */
  function fillCompatStatic() {
    var years = [], mons = [], hours = [], mins = [];
    for (var y = CFG.birthYearMax; y >= CFG.birthYearMin; y--) years.push({ v: y, t: y + '年' });
    for (var m = 1; m <= 12; m++) mons.push({ v: m, t: m + '月' });
    for (var h = 0; h < 24; h++) hours.push({ v: h, t: pad2(h) + '時' });
    for (var mi = 0; mi < 60; mi++) mins.push({ v: mi, t: pad2(mi) + '分' });
    fillSelect($('cYear'), years, '年');
    fillSelect($('cMonth'), mons, '月');
    fillSelect($('cHour'), hours, null);
    fillSelect($('cMinute'), mins, null);
    $('cHour').value = '12';
    $('cMinute').value = '0';
    fillCompatDays();
    syncCompatUnknown();
  }

  function fillCompatDays(keep) {
    var y = +$('cYear').value || 0;
    var m = +$('cMonth').value || 0;
    var cur = keep != null ? keep : (+$('cDay').value || 0);
    var n = daysInMonth(y, m);
    var items = [];
    for (var d = 1; d <= n; d++) items.push({ v: d, t: d + '日' });
    var sel = $('cDay');
    fillSelect(sel, items, '日');
    if (cur && cur <= n) sel.value = String(cur);
  }

  function syncCompatUnknown() {
    var unk = $('cUnknown').checked;
    $('cHour').disabled = unk;
    $('cMinute').disabled = unk;
  }

  function readCompatForm() {
    var relEl = document.querySelector('input[name="compatRel"]:checked');
    var unknown = $('cUnknown').checked;
    return {
      y: $('cYear').value ? +$('cYear').value : 0,
      mo: $('cMonth').value ? +$('cMonth').value : 0,
      d: $('cDay').value ? +$('cDay').value : 0,
      h: unknown ? null : +$('cHour').value,
      mi: unknown ? 0 : +$('cMinute').value,
      unknown: unknown,
      name: ($('cName').value || '').trim().slice(0, 10),
      rel: relEl ? relEl.value : CFG.compat.relations[0].label
    };
  }

  function validateCompat(inp) {
    if (!inp.y || !inp.mo || !inp.d) return '相手の生年月日（年・月・日）をすべて選んでください。';
    if (inp.y < CFG.birthYearMin || inp.y > CFG.birthYearMax) return '相手の生まれた年は' + CFG.birthYearMin + '〜' + CFG.birthYearMax + '年まで計算できます。';
    var dim = daysInMonth(inp.y, inp.mo);
    if (inp.d < 1 || inp.d > dim) return 'その月に' + inp.d + '日はありません。日付を選び直してください。';
    if (!inp.unknown) {
      if (isNaN(inp.h) || inp.h < 0 || inp.h > 23) return '相手の生まれた時（0〜23時）を選んでください。';
      if (isNaN(inp.mi) || inp.mi < 0 || inp.mi > 59) return '相手の生まれた分（0〜59分）を選んでください。';
    }
    return '';
  }

  function minEl(counts) {
    var best = CFG.elementOrder[0];
    for (var i = 1; i < CFG.elementOrder.length; i++) {
      var el = CFG.elementOrder[i];
      if (counts[el] < counts[best]) best = el;
    }
    return best;
  }
  function maxEl(counts) {
    var best = CFG.elementOrder[0];
    for (var i = 1; i < CFG.elementOrder.length; i++) {
      var el = CFG.elementOrder[i];
      if (counts[el] > counts[best]) best = el;
    }
    return best;
  }

  /** 自分の四柱（lastResult）× 相手の入力 → 相性結果（純粋計算、保存なし） */
  function computeCompat(aRes, bInp) {
    var B = ENG.getPillars(bInp.y, bInp.mo, bInp.d, bInp.unknown ? null : bInp.h, bInp.mi);
    if (!B || !B.ok) return null;
    var aStem = aRes.p.day.stem, bStem = B.day.stem;
    var tgAB = ENG.tenGod(aStem, bStem);   /* 相手の天干が自分に与える通変星 */
    var tgBA = ENG.tenGod(bStem, aStem);   /* 自分の天干が相手に与える通変星 */
    var bond = CFG.compat.bonds[tgAB];
    var base = CFG.compat.bondBase;
    var ilganScore = (base[tgAB] + base[tgBA]) / 2;
    var cA = aRes.an.counts, cB = ENG.elementCounts(B);
    var order = CFG.elementOrder, dot = 0, na = 0, nb = 0, comp = 0, compEls = [], i;
    for (i = 0; i < order.length; i++) {
      var el = order[i];
      dot += cA[el] * cB[el]; na += cA[el] * cA[el]; nb += cB[el] * cB[el];
      if ((cA[el] <= 1 && cB[el] >= 2) || (cB[el] <= 1 && cA[el] >= 2)) { comp++; compEls.push(el); }
    }
    var cos = (na && nb) ? dot / Math.sqrt(na * nb) : 0;
    var elScore = Math.min(95, 50 + cos * 38 + Math.min(2, comp) * 4);
    var score = Math.round(ilganScore * 0.55 + elScore * 0.45);
    score = Math.max(45, Math.min(97, score));
    var tier = CFG.compat.tiers[CFG.compat.tiers.length - 1].label;
    for (i = 0; i < CFG.compat.tiers.length; i++) if (score >= CFG.compat.tiers[i].min) { tier = CFG.compat.tiers[i].label; break; }

    var leastA = minEl(cA), leastB = minEl(cB), mostA = maxEl(cA), mostB = maxEl(cB);
    var elBullets = [];
    if (cB[leastA] >= 2) elBullets.push('あなたに足りない ' + leastA + '（' + CFG.elements[leastA].yomi + '）の気を、相手がたっぷり補ってくれます。');
    if (leastA === leastB) elBullets.push('二人とも ' + leastA + ' の気が少なめです — 同じ色の小物や散歩で一緒に補うと良いでしょう。');
    else if (compEls.length) elBullets.push('お互いに足りない ' + compEls[0] + '（' + CFG.elements[compEls[0]].yomi + '）の気を補い合える、バランスのよい組み合わせです。');
    if (mostA === mostB) elBullets.push('二人とも ' + mostA + ' の気が多いので、一緒にいるとテンポや関心がよく合います。');
    else elBullets.push('二人の五行がほどよく調和して、一緒にいるとバランスが取れます。');

    var good = bond.good.slice(0, 2).concat(elBullets.slice(0, 1));
    var watch = bond.watch.slice(0, 2);
    return {
      ok: true, score: score, tier: tier, bondKey: tgAB, bond: bond, tgAB: tgAB, tgBA: tgBA,
      ilganScore: Math.round(ilganScore), elScore: Math.round(elScore),
      keywords: bond.keywords.slice(), good: good, watch: watch,
      b: B, bDayKey: ENG.GANS[bStem], bPillars: {
        year: ENG.GANS[B.year.stem] + ENG.JIS[B.year.branch],
        month: ENG.GANS[B.month.stem] + ENG.JIS[B.month.branch],
        day: ENG.GANS[B.day.stem] + ENG.JIS[B.day.branch],
        hour: B.hour ? ENG.GANS[B.hour.stem] + ENG.JIS[B.hour.branch] : null
      },
      bElements: cB
    };
  }

  function ringColor(score) {
    if (score >= 80) return '#B48A3C';
    if (score >= 70) return '#7F9A6A';
    return '#C46A4F';
  }

  function resetCompat() {
    lastCompat = null;
    var box = $('compatResult');
    if (box) { box.hidden = true; box.innerHTML = ''; box.dataset.score = ''; }
    var err = $('compatError');
    if (err) { err.hidden = true; err.textContent = ''; }
  }

  function renderCompatResult(aRes, inp, res) {
    var aLabel = aRes.inp.name ? aRes.inp.name + 'さん' : 'わたし';
    var bLabel = inp.name ? inp.name + 'さん' : '大切な人';
    var aDm = CFG.dayMasters[ENG.GANS[aRes.p.day.stem]].name;
    var bDm = CFG.dayMasters[res.bDayKey].name;
    var rel = CFG.compat.relations[0];
    for (var i = 0; i < CFG.compat.relations.length; i++) if (CFG.compat.relations[i].label === inp.rel) rel = CFG.compat.relations[i];
    var C = 2 * Math.PI * 44, dash = (res.score / 100 * C).toFixed(1);
    var box = $('compatResult');
    box.dataset.score = String(res.score);
    box.dataset.bond = res.bondKey;
    box.innerHTML =
      '<div class="cr-top">' +
        '<div class="cr-ring" role="img" aria-label="調和スコア ' + res.score + '点">' +
          '<svg viewBox="0 0 108 108" aria-hidden="true"><circle cx="54" cy="54" r="44" fill="none" stroke="#EFE8D8" stroke-width="10"></circle>' +
          '<circle cx="54" cy="54" r="44" fill="none" stroke="' + ringColor(res.score) + '" stroke-width="10" stroke-linecap="round" stroke-dasharray="' + dash + ' ' + C.toFixed(1) + '" transform="rotate(-90 54 54)"></circle></svg>' +
          '<p class="cr-score"><strong id="crScore">' + res.score + '</strong><span>点</span></p>' +
        '</div>' +
        '<div class="cr-head">' +
          '<p class="cr-kicker">日干の相性・' + aDm + ' × ' + bDm + '</p>' +
          '<p class="cr-tier" id="crTier">' + esc(res.tier) + '</p>' +
          '<p class="cr-names">' + esc(aLabel) + ' × ' + esc(bLabel) + ' — あなたにとっての相手は' + res.tgAB + '、相手にとってのあなたは' + res.tgBA + '</p>' +
        '</div>' +
      '</div>' +
      '<p class="cr-label">' + esc(res.bond.label) + '</p>' +
      '<p class="cr-line">' + esc(res.bond.line) + '</p>' +
      '<div class="cr-kw">' + res.keywords.map(function (k) { return '<span>#' + esc(k) + '</span>'; }).join('') + '</div>' +
      '<div class="cr-grid">' +
        '<div class="cr-good"><h4>合う点</h4><ul>' + res.good.map(function (g) { return '<li>' + esc(g) + '</li>'; }).join('') + '</ul></div>' +
        '<div class="cr-care"><h4>気をつける点</h4><ul>' + res.watch.map(function (g) { return '<li>' + esc(g) + '</li>'; }).join('') + '</ul></div>' +
      '</div>' +
      '<p class="cr-relnote"><b>' + esc(rel.label) + '</b> — ' + esc(rel.phrase) + '</p>' +
      '<p class="cr-note">' + esc(CFG.compat.note) + '・' + esc(CFG.disclaimer) + '</p>';
    box.hidden = false;
  }

  function onCompatSubmit(ev) {
    ev.preventDefault();
    if (!lastResult) return;
    var errBox = $('compatError');
    var inp = readCompatForm();
    var err = validateCompat(inp);
    if (err) { errBox.hidden = false; errBox.textContent = err; return; }
    errBox.hidden = true; errBox.textContent = '';
    var res = computeCompat(lastResult, inp);
    if (!res) { errBox.hidden = false; errBox.textContent = 'この日付は計算範囲の外です。'; return; }
    lastCompat = { inp: inp, res: res };
    renderCompatResult(lastResult, inp, res);
  }

  /* ── おすすめ（開運アイテムと小さな習慣） ───────────────── */
  function renderRecommend() {
    var box = $('recommendSlot');
    if (!box) return;
    var R = CFG.recommendTips || {};
    if (!R.enabled || !lastResult) {
      box.hidden = true; box.dataset.slotState = 'hidden'; box.innerHTML = '';
      return;
    }
    var el = lastResult.an.lucky, info = CFG.elements[el];
    var items = (R.byElement && R.byElement[el]) || [];
    box.hidden = false;
    box.dataset.slotState = 'content';
    box.innerHTML =
      '<div class="rec-card">' +
        '<span class="rec-badge">' + esc(R.kicker || 'おすすめ') + '</span>' +
        '<h2 id="recommendTitle">' + esc(R.title || '') + '</h2>' +
        '<p class="rec-sub">' + esc(R.sub || '') + '</p>' +
        '<ul class="rec-list">' + items.map(function (it) {
          return '<li><span class="rec-k">' + esc(it.label) + '</span><span class="rec-t">' + esc(it.text) + '</span></li>';
        }).join('') + '</ul>' +
        '<p class="rec-foot">' + esc(el) + '（' + esc(info.yomi) + '）の気を補うヒント・' + esc(R.closeText || '') + '</p>' +
      '</div>';
  }

  /* ── パートナー枠（未確認リンクのため既定は非表示） ───────── */
  function renderPartner(elId, c) {
    var box = $(elId);
    if (!box) return;
    if (c && c.enabled && c.url) {
      box.hidden = false;
      box.dataset.slotState = 'active';
      box.innerHTML =
        '<a class="coupang-card" href="' + esc(c.url) + '" target="_blank" rel="' + esc(c.rel || 'noopener noreferrer sponsored') + '">' +
          '<span class="coupang-main">' +
            (c.badge ? '<span class="ad-badge">' + esc(c.badge) + '</span>' : '') +
            '<strong>' + esc(c.title || '') + '</strong>' +
            (c.description ? '<span class="c-desc">' + esc(c.description || '') + '</span>' : '') +
          '</span>' +
          '<span class="coupang-side">' +
            (c.meta ? '<span class="c-meta">' + esc(c.meta) + '</span>' : '') +
            '<span class="c-cta">' + esc(c.ctaLabel || '詳しく見る') + ' →</span>' +
          '</span>' +
        '</a>' +
        (c.disclosure ? '<p class="ad-disc">' + esc(c.disclosure) + '</p>' : '');
    } else {
      box.hidden = true; box.dataset.slotState = 'hidden'; box.innerHTML = '';
    }
  }

  /* ── 静的なコンテンツのレンダー ─────────────────────────── */
  function renderStatic() {
    var h = CFG.how;
    $('howBasis').innerHTML = h.basis.map(function (b) { return '<dt>' + esc(b.k) + '</dt><dd>' + esc(b.v) + '</dd>'; }).join('');
    $('howChecks').innerHTML = h.checks.map(function (c) { return '<li>' + esc(c) + '</li>'; }).join('');
    $('howNotes').innerHTML = h.notes.map(function (c) { return '<li>' + esc(c) + '</li>'; }).join('');
    $('footDisclaimer').textContent = CFG.disclaimer;
    renderPartner('partnerMidSlot', CFG.partnerMid);
    renderPartner('partnerSlot', CFG.partnerBanner);
  }

  /* ── 結果テキスト ───────────────────────────────────────── */
  function buildText(r) {
    var p = r.p, inp = r.inp, dm = r.dm, s = dm.sewoon, an = r.an, lucky = r.lucky;
    var g = function (x) { return x ? ENG.GANS[x.stem] + ENG.JIS[x.branch] : '不明'; };
    var lines = [];
    lines.push('🔮 ' + (inp.name ? inp.name + 'さんの ' : '') + '2027年 丁未の四柱推命（丁未録）');
    lines.push('新暦 ' + inp.y + '. ' + inp.mo + '. ' + inp.d + '.' + (inp.unknown ? '' : ' ' + pad2(inp.h) + ':' + pad2(inp.mi)) +
      (p.lunar ? '・旧暦 ' + p.lunar.year + '年' + p.lunar.month + '月' + p.lunar.day + '日' + (p.lunar.leap ? '（閏月）' : '') : ''));
    lines.push('四柱：時柱 ' + g(p.hour) + '・日柱 ' + g(p.day) + '・月柱 ' + g(p.month) + '・年柱 ' + g(p.year));
    lines.push('ひとことキャラクター：' + characterTitle(p).title + ' — ' + dm.oneLiner);
    lines.push('日干（わたし）：' + dm.title + ' — ' + dm.oneLiner);
    lines.push('五行：' + CFG.elementOrder.map(function (e) { return e + ' ' + an.counts[e]; }).join(' / '));
    lines.push('足りない五行：' + an.lucky + '（' + lucky.yomi + '）→ ' + lucky.colors + '・' + lucky.direction + '・数字 ' + lucky.numbers);
    lines.push('2027年 丁未年 ' + s.tenGod + 'の年 — ' + s.headline);
    lines.push('#' + s.keywords.join(' #'));
    lines.push('金運：' + s.money);
    lines.push('恋愛：' + s.love);
    lines.push('仕事：' + s.work);
    lines.push('健康：' + s.health);
    if (r.dayun && r.dayun.ok) {
      var dy = r.dayun, ageNow = CFG.sewoon.year - inp.y, cur = null;
      for (var i = 0; i < dy.list.length; i++) if (ageNow >= dy.list[i].ageFrom && ageNow <= dy.list[i].ageTo) cur = dy.list[i];
      lines.push('大運：' + (dy.forward ? '順行' : '逆行') + '・' + dy.startYears + '歳' + dy.startMonths + 'か月ごろから10年ごと' +
        (cur ? ' — 2027年（' + ageNow + '歳）は ' + ENG.GANS[cur.stem] + ENG.JIS[cur.branch] + '（' + cur.tenGod + '）' : ''));
    }
    lines.push('');
    lines.push(CFG.disclaimer);
    lines.push(CFG.siteUrl);
    return lines.join('\n');
  }

  function copyText() {
    if (!lastResult) return;
    var text = buildText(lastResult);
    var done = function (ok) { setHint(ok ? '結果のテキストをコピーしました。LINEやメモに貼り付けてみてください。' : 'コピーできないときは、長押しで直接コピーしてください。'); };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () { done(true); }, function () { done(legacyCopy(text)); });
    } else { done(legacyCopy(text)); }
  }

  function legacyCopy(text) {
    try {
      var ta = document.createElement('textarea');
      ta.value = text; ta.setAttribute('readonly', '');
      ta.style.position = 'fixed'; ta.style.left = '-9999px';
      document.body.appendChild(ta); ta.select();
      var ok = document.execCommand('copy');
      document.body.removeChild(ta);
      return ok;
    } catch (e) { return false; }
  }

  function setHint(msg) { $('saveHint').textContent = msg || ''; }

  /* ── 結果カード PNG（Canvas API のみ） ──────────────────── */
  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function wrapLines(ctx, text, maxWidth) {
    var lines = [], line = '';
    var chars = String(text).split('');
    for (var i = 0; i < chars.length; i++) {
      var ch = chars[i];
      if (ch === '\n') { lines.push(line); line = ''; continue; }
      /* 行頭に置かない約物（閉じ括弧・句読点など）は前の行にぶら下げる */
      var test = line + ch;
      if (ctx.measureText(test).width > maxWidth && line && '、。」』）・ー…！？'.indexOf(ch) < 0) { lines.push(line); line = ch; }
      else line = test;
    }
    if (line) lines.push(line);
    return lines;
  }

  function drawWrapped(ctx, text, x, y, maxWidth, lineHeight, maxLines) {
    var lines = wrapLines(ctx, text, maxWidth);
    if (maxLines && lines.length > maxLines) {
      lines = lines.slice(0, maxLines);
      lines[maxLines - 1] = lines[maxLines - 1].slice(0, -1) + '…';
    }
    for (var i = 0; i < lines.length; i++) ctx.fillText(lines[i], x, y + i * lineHeight);
    return lines.length * lineHeight;
  }

  function cardPalette(theme) {
    if (theme === 'peach') {
      return {
        name: 'peach', file: '丁未録_四柱カード_桃.png',
        bg: '#FFF1E8', glowA: 'rgba(229,238,218,.9)', glowB: 'rgba(250,190,164,.95)',
        ink: '#43261F', ink2: '#7A5045', ink3: '#A47F72',
        gold: '#BE7B3E', goldDeep: '#8E4620',
        cardBg: '#FFFBF6', dayBg: '#FFF0E2', line: '#EAD2BD', track: '#F4E1D1',
        sealBg: '#C0563A', sealInk: '#FFF9F0',
        pillBg: '#F6D7BC', pillInk: '#8A4A22', badgeBg: '#FCE2CC',
        barTrack: '#F4E1D1', foot: '#7A5045', url: '#A85524',
        banner: '#FBD9C3'
      };
    }
    return {
      name: 'ivory', file: '丁未録_四柱カード.png',
      bg: '#F7F2E7', glowA: 'rgba(226,238,214,.9)', glowB: 'rgba(250,224,212,.9)',
      ink: '#2F2C29', ink2: '#625D55', ink3: '#928B7F',
      gold: '#B48A3C', goldDeep: '#8A6624',
      cardBg: '#FFFDF7', dayBg: '#FFF8E6', line: '#E6DCC6', track: '#EFE8D8',
      sealBg: '#B4503A', sealInk: '#FFF9EA',
      pillBg: '#F0E2BE', pillInk: '#7A5A1F', badgeBg: '#FBF0D8',
      barTrack: '#EFE8D8', foot: '#625D55', url: '#8A6624',
      banner: '#F8EEDC'
    };
  }

  function getCardTheme() {
    var el = document.querySelector('input[name="cardTheme"]:checked');
    return el ? el.value : cardTheme;
  }

  function buildCardCanvas(theme) {
    var T = cardPalette(theme || 'ivory');
    var r = lastResult, p = r.p, inp = r.inp, dm = r.dm, s = dm.sewoon, an = r.an, lucky = r.lucky;
    var ct = characterTitle(p);
    var W = 1080, H = 1760;
    var cv = document.createElement('canvas');
    cv.width = W; cv.height = H;
    var ctx = cv.getContext('2d');
    var SERIF = '"Shippori Mincho","Noto Serif JP","Noto Serif CJK JP","Hiragino Mincho ProN","Yu Mincho","YuMincho","Noto Serif CJK KR",serif';
    var SANS = '"Zen Kaku Gothic New","Noto Sans JP","Noto Sans CJK JP","Hiragino Kaku Gothic ProN","Hiragino Sans","Yu Gothic","Noto Sans CJK KR",sans-serif';

    /* 背景 */
    ctx.fillStyle = T.bg; ctx.fillRect(0, 0, W, H);
    if (T.name === 'peach') {
      /* 桃の金箔お守り：上下に桃色の波帯 */
      ctx.fillStyle = T.banner;
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(W, 0); ctx.lineTo(W, 118); ctx.quadraticCurveTo(W / 2, 214, 0, 118); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.moveTo(0, H); ctx.lineTo(W, H); ctx.lineTo(W, H - 92); ctx.quadraticCurveTo(W / 2, H - 166, 0, H - 92); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = T.gold; ctx.lineWidth = 2; ctx.globalAlpha = .55;
      ctx.beginPath(); ctx.moveTo(0, 134); ctx.quadraticCurveTo(W / 2, 230, W, 134); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, H - 108); ctx.quadraticCurveTo(W / 2, H - 182, W, H - 108); ctx.stroke();
      ctx.globalAlpha = 1;
    }
    var g1 = ctx.createRadialGradient(120, 90, 10, 120, 90, 420);
    g1.addColorStop(0, T.glowA); g1.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g1; ctx.fillRect(0, 0, W, 520);
    var g2 = ctx.createRadialGradient(980, 120, 10, 980, 120, 420);
    g2.addColorStop(0, T.glowB); g2.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g2; ctx.fillRect(0, 0, W, 540);

    /* 金箔の二重枠 */
    ctx.strokeStyle = T.gold; ctx.lineWidth = 3;
    roundRect(ctx, 28, 28, W - 56, H - 56, 26); ctx.stroke();
    ctx.strokeStyle = T.gold; ctx.globalAlpha = .45; ctx.lineWidth = 1.5;
    roundRect(ctx, 40, 40, W - 80, H - 80, 20); ctx.stroke();
    ctx.globalAlpha = 1;
    if (T.name === 'peach') {
      var corners = [[74, 74], [W - 74, 74], [74, H - 74], [W - 74, H - 74]];
      ctx.fillStyle = T.gold;
      for (var ci = 0; ci < corners.length; ci++) {
        ctx.beginPath(); ctx.moveTo(corners[ci][0], corners[ci][1] - 12); ctx.lineTo(corners[ci][0] + 12, corners[ci][1]);
        ctx.lineTo(corners[ci][0], corners[ci][1] + 12); ctx.lineTo(corners[ci][0] - 12, corners[ci][1]); ctx.closePath(); ctx.fill();
      }
    }

    /* 印＋ブランド */
    ctx.fillStyle = T.sealBg; roundRect(ctx, 72, 70, 92, 92, 20); ctx.fill();
    ctx.strokeStyle = T.sealInk; ctx.globalAlpha = .7; ctx.lineWidth = 2; roundRect(ctx, 79, 77, 78, 78, 14); ctx.stroke(); ctx.globalAlpha = 1;
    ctx.fillStyle = T.sealInk; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.font = '700 30px ' + SERIF; ctx.fillText('丁未', 118, 118);
    ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = T.ink; ctx.font = '700 44px ' + SERIF; ctx.fillText('丁未録', 184, 116);
    ctx.fillStyle = T.ink3; ctx.font = '500 22px ' + SANS; ctx.fillText('2027年 丁未・無料の四柱推命', 186, 150);

    /* タイトル */
    ctx.textAlign = 'center';
    ctx.fillStyle = T.ink; ctx.font = '700 56px ' + SERIF;
    ctx.fillText((inp.name ? inp.name + 'さんの四柱' : 'わたしの四柱'), W / 2, 246);
    var wd = WEEKDAYS[new Date(Date.UTC(inp.y, inp.mo - 1, inp.d)).getUTCDay()];
    var sub = '新暦 ' + inp.y + '. ' + inp.mo + '. ' + inp.d + '.（' + wd + '）' + (inp.unknown ? '' : ' ' + pad2(inp.h) + ':' + pad2(inp.mi));
    if (p.lunar) sub += '・旧暦 ' + p.lunar.year + '年' + p.lunar.month + '月' + p.lunar.day + '日' + (p.lunar.leap ? '（閏月）' : '');
    ctx.fillStyle = T.ink2; ctx.font = '500 26px ' + SANS;
    ctx.fillText(sub, W / 2, 290);
    ctx.fillStyle = T.ink3; ctx.font = '500 23px ' + SANS;
    ctx.fillText(ENG.GANS[p.year.stem] + ENG.JIS[p.year.branch] + '年・' + ZODIAC[p.year.branch] + '年' + (inp.unknown ? '・時刻不明（三柱）' : ''), W / 2, 326);

    /* ひとことキャラクタータイトルのバッジ */
    ctx.font = '700 27px ' + SERIF;
    var badgeTxt = ct.title;
    var badgeW = ctx.measureText(badgeTxt).width + 64;
    ctx.fillStyle = T.badgeBg; roundRect(ctx, W / 2 - badgeW / 2, 344, badgeW, 46, 23); ctx.fill();
    ctx.strokeStyle = T.gold; ctx.lineWidth = 1.5; ctx.stroke();
    ctx.fillStyle = T.goldDeep; ctx.textBaseline = 'middle'; ctx.fillText(badgeTxt, W / 2, 368); ctx.textBaseline = 'alphabetic';

    /* 四つの柱 */
    var cols = [
      { label: '時柱', pil: p.hour, day: false },
      { label: '日柱', pil: p.day, day: true },
      { label: '月柱', pil: p.month, day: false },
      { label: '年柱', pil: p.year, day: false }
    ];
    var bw = 222, gap = 16, x0 = (W - (bw * 4 + gap * 3)) / 2, y0 = 406, bh = 342;
    for (var i = 0; i < 4; i++) {
      var col = cols[i], bx = x0 + i * (bw + gap);
      ctx.fillStyle = col.day ? T.dayBg : T.cardBg;
      roundRect(ctx, bx, y0, bw, bh, 22); ctx.fill();
      ctx.strokeStyle = col.day ? T.gold : T.line; ctx.lineWidth = col.day ? 3 : 1.5; ctx.stroke();
      ctx.textAlign = 'center';
      ctx.fillStyle = T.ink3; ctx.font = '700 24px ' + SANS; ctx.fillText(col.label, bx + bw / 2, y0 + 36);
      if (!col.pil) {
        ctx.fillStyle = T.ink3; ctx.font = '700 46px ' + SERIF; ctx.fillText('不明', bx + bw / 2, y0 + 158);
        ctx.font = '500 22px ' + SANS; ctx.fillText('時刻不明', bx + bw / 2, y0 + 202);
        continue;
      }
      var g = ENG.ganChar(col.pil.stem), b = ENG.jiChar(col.pil.branch);
      var tg = col.day ? '日干・わたし' : ENG.tenGod(p.day.stem, col.pil.stem);
      ctx.fillStyle = col.day ? T.gold : T.pillBg;
      var tgW = col.day ? 128 : 112;
      roundRect(ctx, bx + bw / 2 - tgW / 2, y0 + 46, tgW, 34, 17); ctx.fill();
      ctx.fillStyle = col.day ? T.sealInk : T.pillInk; ctx.font = (col.day ? '700 19px ' : '700 20px ') + SANS; ctx.fillText(tg, bx + bw / 2, y0 + 70);
      /* 天干 */
      ctx.fillStyle = EL_SOFT[g.element]; roundRect(ctx, bx + 28, y0 + 90, bw - 56, 108, 16); ctx.fill();
      ctx.fillStyle = EL_INK[g.element]; ctx.font = '700 70px ' + SERIF; ctx.fillText(g.kanji, bx + bw / 2, y0 + 158);
      ctx.font = '500 20px ' + SANS; ctx.fillText(g.reading + '・' + g.element, bx + bw / 2, y0 + 188);
      /* 地支 */
      ctx.fillStyle = EL_SOFT[b.element]; roundRect(ctx, bx + 28, y0 + 208, bw - 56, 108, 16); ctx.fill();
      ctx.fillStyle = EL_INK[b.element]; ctx.font = '700 70px ' + SERIF; ctx.fillText(b.kanji, bx + bw / 2, y0 + 276);
      ctx.font = '500 20px ' + SANS; ctx.fillText(b.reading + '・' + b.element, bx + bw / 2, y0 + 306);
    }

    /* 五行バー */
    var oy = y0 + bh + 48;
    ctx.textAlign = 'left'; ctx.fillStyle = T.ink; ctx.font = '700 34px ' + SERIF;
    ctx.fillText('五行バランス', 80, oy);
    var barY = oy + 24, barX = 80, rowH = 42;
    for (var k = 0; k < 5; k++) {
      var el = CFG.elementOrder[k], cnt = an.counts[el], pct = an.total ? cnt / an.total : 0;
      ctx.fillStyle = EL_INK[el]; ctx.font = '700 25px ' + SANS;
      ctx.fillText(el, barX, barY + k * rowH + 22);
      ctx.font = '600 17px ' + SANS; ctx.fillStyle = T.ink3;
      ctx.fillText(CFG.elements[el].yomi, barX + 30, barY + k * rowH + 22);
      ctx.fillStyle = T.barTrack; roundRect(ctx, barX + 108, barY + k * rowH + 2, 290, 24, 12); ctx.fill();
      ctx.fillStyle = EL_BAR[el]; roundRect(ctx, barX + 108, barY + k * rowH + 2, Math.max(10, 290 * pct), 24, 12); ctx.fill();
      ctx.fillStyle = T.ink2; ctx.font = '700 23px ' + SANS; ctx.fillText(cnt + '個', barX + 408, barY + k * rowH + 22);
    }
    ctx.fillStyle = T.goldDeep; ctx.font = '700 24px ' + SANS;
    ctx.fillText('最も多い五行：' + an.most.join('・'), 600, oy + 46);
    ctx.fillText('最も少ない五行：' + an.least.join('・'), 600, oy + 82);
    ctx.fillText('ラッキー五行：' + an.lucky + '（' + lucky.yomi + '）', 600, oy + 118);

    /* 日干 */
    var iy = barY + 5 * rowH + 40;
    ctx.fillStyle = T.goldDeep; ctx.font = '700 22px ' + SANS; ctx.fillText('日干（にっかん）・わたし', 80, iy);
    ctx.fillStyle = T.ink; ctx.font = '700 38px ' + SERIF; ctx.fillText(dm.title, 80, iy + 44);
    ctx.fillStyle = T.goldDeep; ctx.font = '700 28px ' + SERIF; ctx.fillText(dm.oneLiner, 80, iy + 84);
    ctx.fillStyle = T.ink2; ctx.font = '500 22px ' + SANS;
    var trH = drawWrapped(ctx, dm.traits, 80, iy + 118, W - 160, 29, 3);

    /* 年運 */
    var sy = iy + 118 + trH + 16;
    ctx.fillStyle = T.goldDeep; ctx.font = '700 22px ' + SANS; ctx.fillText(s.title, 80, sy);
    ctx.fillStyle = T.ink; ctx.font = '700 32px ' + SERIF; ctx.fillText(s.headline, 80, sy + 40);
    ctx.fillStyle = T.goldDeep; ctx.font = '700 24px ' + SANS;
    ctx.fillText(s.keywords.map(function (w) { return '#' + w; }).join('   '), 80, sy + 74);
    ctx.fillStyle = T.ink2; ctx.font = '500 21px ' + SANS;
    drawWrapped(ctx, '金運・' + s.money, 80, sy + 104, W - 160, 27, 2);

    /* ラッキー3枠 */
    var ly = H - 264;
    var lw = 292, lg = 22, lx0 = (W - (lw * 3 + lg * 2)) / 2;
    var cells = [
      { k: 'ラッキーカラー', v: lucky.colors, sw: EL_BAR[an.lucky] },
      { k: 'ラッキー方位', v: lucky.direction },
      { k: 'ラッキーナンバー', v: lucky.numbers }
    ];
    ctx.textAlign = 'center';
    for (var c2 = 0; c2 < 3; c2++) {
      var cx = lx0 + c2 * (lw + lg);
      ctx.fillStyle = T.cardBg; roundRect(ctx, cx, ly, lw, 104, 18); ctx.fill();
      ctx.strokeStyle = T.line; ctx.lineWidth = 1.5; ctx.stroke();
      ctx.fillStyle = T.ink3; ctx.font = '700 21px ' + SANS; ctx.fillText(cells[c2].k, cx + lw / 2, ly + 34);
      if (cells[c2].sw) { ctx.fillStyle = cells[c2].sw; ctx.beginPath(); ctx.arc(cx + 30, ly + 72, 11, 0, Math.PI * 2); ctx.fill(); }
      ctx.fillStyle = T.ink; ctx.font = '700 24px ' + SERIF;
      ctx.fillText(cells[c2].v, cx + lw / 2 + (cells[c2].sw ? 12 : 0), ly + 80);
    }

    /* 免責＋URL */
    ctx.textAlign = 'center';
    ctx.fillStyle = T.foot;
    if (T.name === 'peach') {
      /* 桃テーマは下の波帯に重ならないよう1行・小さめに置く */
      ctx.font = '500 16px ' + SANS;
      ctx.fillText(CFG.disclaimer, W / 2, H - 90);
      ctx.fillStyle = T.url; ctx.font = '700 21px ' + SANS;
      ctx.fillText(CFG.siteUrl.replace('https://', ''), W / 2, H - 48);
    } else {
      ctx.font = '500 20px ' + SANS;
      drawWrapped(ctx, CFG.disclaimer, W / 2, H - 110, W - 140, 28, 2);
      ctx.fillStyle = T.url; ctx.font = '700 21px ' + SANS;
      ctx.fillText(CFG.siteUrl.replace('https://', ''), W / 2, H - 50);
    }

    return cv;
  }

  function saveCard() {
    if (!lastResult) return;
    try {
      var theme = getCardTheme();
      var T = cardPalette(theme);
      var cv = buildCardCanvas(theme);
      var dataUrl = cv.toDataURL('image/png');
      window.__lastCard = { dataUrl: dataUrl, fileName: T.file, theme: theme };
      var a = document.createElement('a');
      a.href = dataUrl; a.download = T.file;
      document.body.appendChild(a); a.click(); document.body.removeChild(a);
      setHint('結果カードを保存しました — ' + T.file + (theme === 'peach' ? '（桃の金箔お守り）' : '（和紙アイボリー）'));
    } catch (e) {
      setHint('カードの保存ができないときは、テキストコピーをご利用ください。');
    }
  }

  /* ── 送信の流れ ─────────────────────────────────────────── */
  function showError(msg) {
    var box = $('formError');
    if (!msg) { box.hidden = true; box.textContent = ''; return; }
    box.hidden = false; box.textContent = msg;
  }

  function onFormSubmit(ev) {
    ev.preventDefault();
    var inp = readForm();
    var err = validate(inp);
    if (err) { showError(err); return; }
    showError('');
    saveInput({ y: inp.y, mo: inp.mo, d: inp.d, h: inp.unknown ? 12 : inp.h, mi: inp.mi, unknown: inp.unknown, name: inp.name, gender: inp.gender });
    render(inp);
    setHint('');
    try { $('result').scrollIntoView({ behavior: 'smooth', block: 'start' }); } catch (e) {}
  }

  function applySaved(s) {
    if (!s) return false;
    if (s.y) $('birthYear').value = String(s.y);
    if (s.mo) $('birthMonth').value = String(s.mo);
    fillDays(s.d || 0);
    if (s.d) $('birthDay').value = String(s.d);
    $('unknownTime').checked = !!s.unknown;
    if (!s.unknown) {
      $('birthHour').value = String(s.h == null ? 12 : s.h);
      $('birthMinute').value = String(s.mi == null ? 0 : s.mi);
    }
    if (s.name) $('nickname').value = s.name;
    if (s.gender === 'male' || s.gender === 'female') {
      var gEl = document.querySelector('input[name="gender"][value="' + s.gender + '"]');
      if (gEl) gEl.checked = true;
    }
    syncUnknownTime();
    return true;
  }

  function resetAll() {
    $('sajuForm').reset();
    $('unknownTime').checked = false;
    $('birthYear').value = ''; $('birthMonth').value = '';
    fillDays(0); $('birthHour').value = '12'; $('birthMinute').value = '0';
    $('nickname').value = '';
    var gs = document.querySelectorAll('input[name="gender"]');
    for (var gi = 0; gi < gs.length; gi++) gs[gi].checked = false;
    syncUnknownTime();
    clearInput();
    $('compatForm').reset();
    $('cYear').value = ''; $('cMonth').value = '';
    fillCompatDays(0); $('cHour').value = '12'; $('cMinute').value = '0'; $('cName').value = '';
    syncCompatUnknown();
    resetCompat();
    monthlyData = null;
    $('monthChart').innerHTML = ''; $('monthDetail').innerHTML = '';
    $('dayunStrip').innerHTML = '';
    $('result').hidden = true;
    lastResult = null;
    setHint('');
    showError('');
    try { $('sajuFormCard').scrollIntoView({ behavior: 'smooth', block: 'start' }); } catch (e) {}
  }

  function onMonthClick(ev) {
    var node = ev.target;
    while (node && node !== $('monthChart')) {
      if (node.classList && node.classList.contains('month-col')) { showMonthDetail(+node.dataset.month); return; }
      node = node.parentNode;
    }
  }

  function init() {
    populateStatic();
    fillCompatStatic();
    renderStatic();

    $('birthYear').addEventListener('change', function () { fillDays(); });
    $('birthMonth').addEventListener('change', function () { fillDays(); });
    $('birthHour').addEventListener('change', updateHourHint);
    $('unknownTime').addEventListener('change', syncUnknownTime);
    $('sajuForm').addEventListener('submit', onFormSubmit);
    $('saveCardBtn').addEventListener('click', saveCard);
    $('copyTextBtn').addEventListener('click', copyText);
    $('againBtn').addEventListener('click', resetAll);
    $('monthChart').addEventListener('click', onMonthClick);
    $('cYear').addEventListener('change', function () { fillCompatDays(); });
    $('cMonth').addEventListener('change', function () { fillCompatDays(); });
    $('cUnknown').addEventListener('change', syncCompatUnknown);
    $('compatForm').addEventListener('submit', onCompatSubmit);
    var themes = document.querySelectorAll('input[name="cardTheme"]');
    for (var t = 0; t < themes.length; t++) {
      themes[t].addEventListener('change', function () { cardTheme = this.value; });
    }

    var saved = loadInput();
    if (saved && applySaved(saved)) {
      var inp = readForm();
      if (!validate(inp)) render(inp);
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();

  /* テスト用の最小 API */
  window.SajuApp = {
    buildCardCanvas: buildCardCanvas,
    buildText: buildText,
    computeMonthly: function (p) { return p ? computeMonthly(p) : monthlyData; },
    computeCompat: computeCompat,
    showMonthDetail: showMonthDetail,
    characterTitle: characterTitle,
    getDayun: function () { return lastResult ? lastResult.dayun : null; },
    getLast: function () { return lastResult; }
  };
})();
