/*!
 * app.js — 丁未录（dīng wèi lù）画面逻辑（简体中文版）
 * ·输入表单（年·月·日·时·分·性别）→ SajuEngine.getPillars() → 结果渲染
 * ·大运（每十年流向）由 SajuEngine.getDaYun() 计算
 * ·结果卡片 PNG 只用 Canvas API 直接绘制（不依赖 html2canvas 等外部库）
 * ·localStorage 只保存上一次输入（零外部传输）
 */
(function () {
  'use strict';

  var CFG = window.SAJU_CONFIG;
  var ENG = window.SajuEngine;
  var STORE_KEY = 'jeongmirokzh:input';
  var WEEKDAYS = ['日', '一', '二', '三', '四', '五', '六'];
  var ZODIAC = ['鼠', '牛', '虎', '兔', '龙', '蛇', '马', '羊', '猴', '鸡', '狗', '猪'];
  var EL_CLASS = { '木': 'el-mok', '火': 'el-hwa', '土': 'el-to', '金': 'el-geum', '水': 'el-su' };
  var EL_BAR = { '木': '#8CB378', '火': '#EE9E86', '土': '#DDB66F', '金': '#C7C4BB', '水': '#8AB0D3' };
  var EL_INK = { '木': '#3F6030', '火': '#9A452A', '土': '#7A5A1F', '金': '#5A5852', '水': '#2C4F70' };
  var EL_SOFT = { '木': '#E3EFD7', '火': '#FCE3D7', '土': '#F7ECD2', '金': '#EFEDE8', '水': '#DDE9F4' };

  var $ = function (id) { return document.getElementById(id); };
  var lastResult = null;
  var monthlyData = null;
  var selectedMonth = 0;
  var lastCompat = null;
  var cardTheme = 'cream';

  function branchTenGod(dayStem, branch) {
    /* 把地支本气五行＋阴阳（子·寅·辰… 偶数位为阳）当作天干来算十神 */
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
      sub: dm.name + ' × ' + jc.kanji + '（' + jc.reading + '）' + jc.element + ' · 日支是' + branchTenGod(p.day.stem, p.day.branch) + '的气场'
    };
  }

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function pad2(n) { return (n < 10 ? '0' : '') + n; }

  /* ── 填充下拉选项 ──────────────────────────────────────── */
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
    for (var h = 0; h < 24; h++) hours.push({ v: h, t: pad2(h) + '时' });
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
    var reading = ENG.JI_PINYIN[br];
    return j + '时（' + reading + ' · ' + pad2(start) + ':00–' + pad2(end) + ':59）';
  }

  function updateHourHint() {
    var hint = $('hourHint');
    if (!hint) return;
    if ($('unknownTime').checked) { hint.textContent = '时刻不详 · 按三柱排盘'; return; }
    hint.textContent = hourBranchName(+$('birthHour').value);
  }

  function syncUnknownTime() {
    var unk = $('unknownTime').checked;
    $('birthHour').disabled = unk;
    $('birthMinute').disabled = unk;
    updateHourHint();
  }

  /* ── 保存·恢复 ─────────────────────────────────────────── */
  function saveInput(v) {
    try { localStorage.setItem(STORE_KEY, JSON.stringify(v)); } catch (e) {}
  }
  function loadInput() {
    try { return JSON.parse(localStorage.getItem(STORE_KEY) || 'null'); } catch (e) { return null; }
  }
  function clearInput() { try { localStorage.removeItem(STORE_KEY); } catch (e) {} }

  /* ── 读取输入·校验 ─────────────────────────────────────── */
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
    if (!inp.y || !inp.mo || !inp.d) return '请把出生日期（年、月、日）都选好。';
    if (inp.y < CFG.birthYearMin || inp.y > CFG.birthYearMax) return '出生年份可以计算 ' + CFG.birthYearMin + '–' + CFG.birthYearMax + ' 年。';
    var dim = daysInMonth(inp.y, inp.mo);
    if (inp.d < 1 || inp.d > dim) return '那个月没有 ' + inp.d + ' 日，请重新选日期。';
    if (!inp.unknown) {
      if (isNaN(inp.h) || inp.h < 0 || inp.h > 23) return '请选择出生时刻的“时”（0–23 时）。';
      if (isNaN(inp.mi) || inp.mi < 0 || inp.mi > 59) return '请选择出生时刻的“分”（0–59 分）。';
    }
    if (inp.gender !== 'male' && inp.gender !== 'female') return '请选择性别（用于判断大运顺行或逆行）。';
    return '';
  }

  /* ── 五行分析 ──────────────────────────────────────────── */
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
    /* 所缺五行：在偏少的里面按「生我的印星 → 比劫 → 食伤 → 财星 → 官杀」的优先顺序挑 */
    var meElIdx = ENG.stemElement(p.day.stem);
    var priority = [(meElIdx + 4) % 5, meElIdx, (meElIdx + 1) % 5, (meElIdx + 2) % 5, (meElIdx + 3) % 5].map(function (x) { return ENG.ELEMENTS[x]; });
    var pick = least[0];
    for (i = 0; i < priority.length; i++) if (least.indexOf(priority[i]) >= 0) { pick = priority[i]; break; }
    return { counts: counts, total: total, max: max, min: min, most: most, least: least, lucky: pick };
  }

  /* ── 结果渲染 ──────────────────────────────────────────── */
  function render(inp) {
    var p = ENG.getPillars(inp.y, inp.mo, inp.d, inp.unknown ? null : inp.h, inp.mi);
    if (!p.ok) { showError('这个日期超出了可计算的范围。'); return; }
    var dmKey = ENG.GANS[p.day.stem];
    var dm = CFG.dayMasters[dmKey];
    var an = analyzeElements(p);
    var lucky = CFG.elements[an.lucky];
    var dayun = ENG.getDaYun(inp.y, inp.mo, inp.d, inp.unknown ? null : inp.h, inp.mi, inp.gender);
    lastResult = { inp: inp, p: p, dmKey: dmKey, dm: dm, an: an, lucky: lucky, dayun: dayun };

    /* 标题·信息条 */
    $('resultTitle').textContent = inp.name ? (inp.name + '的四柱') : '四柱排盘结果';
    var ctitle = characterTitle(p);
    $('charTitle').textContent = ctitle.title;
    $('charSub').textContent = ctitle.sub;
    var wd = WEEKDAYS[new Date(Date.UTC(inp.y, inp.mo - 1, inp.d)).getUTCDay()];
    var chips = [];
    chips.push('<span>公历 ' + inp.y + '年' + inp.mo + '月' + inp.d + '日（周' + wd + '）' + (inp.unknown ? '' : ' ' + pad2(inp.h) + ':' + pad2(inp.mi)) + '</span>');
    if (p.lunar) chips.push('<span>农历 ' + p.lunar.year + '年' + p.lunar.month + '月' + p.lunar.day + '日' + (p.lunar.leap ? '（闰月）' : '') + '</span>');
    chips.push('<span class="chip-sage">' + ENG.GANS[p.year.stem] + ENG.JIS[p.year.branch] + '年 · 属' + ZODIAC[p.year.branch] + '</span>');
    if (p.dayShifted) chips.push('<span class="chip-peach">夜子时（23 点后）· 日柱按次日</span>');
    if (inp.unknown) chips.push('<span class="chip-peach">时刻不详 · 三柱排盘</span>');
    $('resultChips').innerHTML = chips.join('');

    /* 节气提示 */
    var j = p.jeol, n = p.nextJeol;
    var dayMs = 86400000;
    var born = Date.UTC(inp.y, inp.mo - 1, inp.d, inp.unknown ? 12 : inp.h, inp.mi);
    var passed = Math.max(0, Math.floor((born - j.ms) / dayMs));
    var remain = Math.max(0, Math.ceil((n.ms - born) / dayMs));
    $('resultJeol').textContent = '本月节令：' + j.name + '（' + j.month + '.' + j.day + ' ' + pad2(j.hour) + ':' + pad2(j.minute) + '）起已过 ' + passed +
      ' 天 · 下一节气 ' + n.name + '（' + n.month + '.' + n.day + ' ' + pad2(n.hour) + ':' + pad2(n.minute) + '）还有 ' + remain + ' 天';

    /* 四柱（时·日·月·年） */
    var cols = [];
    cols.push({ label: '时柱', pillar: p.hour, isDay: false });
    cols.push({ label: '日柱', pillar: p.day, isDay: true });
    cols.push({ label: '月柱', pillar: p.month, isDay: false });
    cols.push({ label: '年柱', pillar: p.year, isDay: false });

    var html = '';
    for (var c = 0; c < cols.length; c++) {
      var col = cols[c], pil = col.pillar;
      if (!pil) {
        html += '<div class="pillar is-muted" role="row">' +
          '<span class="pillar-name">时柱</span>' +
          '<span class="pillar-ten">不详</span>' +
          '<span class="pillar-char"><span class="ko">—</span><span class="hanja">?</span><span class="el">不详</span></span>' +
          '<span class="pillar-char"><span class="ko">—</span><span class="hanja">?</span><span class="el">不详</span></span>' +
          '</div>';
        continue;
      }
      var g = ENG.ganChar(pil.stem), b = ENG.jiChar(pil.branch);
      var tg = col.isDay ? '日主' : ENG.tenGod(p.day.stem, pil.stem);
      html += '<div class="pillar' + (col.isDay ? ' is-day' : '') + '" role="row">' +
        (col.isDay ? '<span class="pillar-me">我</span>' : '') +
        '<span class="pillar-name">' + col.label + '</span>' +
        '<span class="pillar-ten">' + tg + '</span>' +
        '<span class="pillar-char ' + EL_CLASS[g.element] + '"><span class="ko">' + g.kanji + '</span><span class="hanja">' + g.reading + '</span><span class="el">' + g.element + ' · ' + (g.yang ? '阳' : '阴') + '</span></span>' +
        '<span class="pillar-char ' + EL_CLASS[b.element] + '"><span class="ko">' + b.kanji + '</span><span class="hanja">' + b.reading + '</span><span class="el">' + b.element + '</span></span>' +
        '</div>';
    }
    $('pillars').innerHTML = html;

    var note = '上为天干（天之阳气），下为地支（地之阴气）。以日主（我）为基准，给其他天干标上十神。';
    if (p.dayShifted) note = '你是 23:00 以后出生的，按夜子时方式把日柱按次日（' + (inp.d + 1 > daysInMonth(inp.y, inp.mo) ? (inp.mo % 12 + 1) + '月' + 1 + '日' : inp.mo + '月' + (inp.d + 1) + '日') + '）计算。' + note;
    if (inp.unknown) note = '不知道出生时刻，所以只排了年、月、日三柱（日柱以 0:00 为准）。23 点以后出生的朋友日柱可能差一天。' + note;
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
        '<span class="bar-count">' + cnt + '个</span>' +
        '</li>';
    }
    $('ohaengDonut').innerHTML = svg;
    $('donutTotal').textContent = String(an.total);
    $('ohaengBars').innerHTML = bars;

    var mostTxt = an.most.map(function (e) { return e + ' ' + an.counts[e] + '个'; }).join('、');
    var leastTxt = an.least.map(function (e) { return e + ' ' + an.counts[e] + '个'; }).join('、');
    var luckyEl = an.lucky, le = CFG.elements[luckyEl];
    $('ohaengSummary').innerHTML = '五行里偏多的是 <b>' + mostTxt + '</b>，偏少的是 <b>' + leastTxt + '</b>。' +
      '帮你补足的喜用五行是 <b>' + luckyEl + '（' + le.yomi + '）</b> — ' + le.colors + '，' + le.direction + '，数字 ' + le.numbers + '，可以这样补一补。' +
      (an.least.length > 1 ? ' <span style="font-weight:500">（偏少的五行有多个时，优先选了生扶日主的那一行。）</span>' : '');
  }

  function renderIlgan(dm, dmKey, p) {
    $('ilganKicker').textContent = '日主（日干）· 我 — ' + dmKey + '（' + dm.yomi + '）· ' + dm.element + ' · ' + dm.pol;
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
      '<div class="tip t-money"><h4><span class="ico" aria-hidden="true">💰</span>财运</h4><p>' + esc(s.money) + '</p></div>' +
      '<div class="tip t-love"><h4><span class="ico" aria-hidden="true">💗</span>感情</h4><p>' + esc(s.love) + '</p></div>' +
      '<div class="tip t-work"><h4><span class="ico" aria-hidden="true">💼</span>事业</h4><p>' + esc(s.work) + '</p></div>' +
      '<div class="tip t-health"><h4><span class="ico" aria-hidden="true">🌿</span>健康</h4><p>' + esc(s.health) + '</p></div>';
    $('luckyBox').innerHTML =
      '<div class="lucky"><div class="l-k">幸运色 · ' + lucky.hanja + '</div><div class="l-v"><span class="swatch" style="background:' + EL_BAR[an.lucky] + '"></span>' + esc(lucky.colors) + '</div></div>' +
      '<div class="lucky"><div class="l-k">幸运方位</div><div class="l-v">' + esc(lucky.direction) + '</div></div>' +
      '<div class="lucky"><div class="l-k">幸运数字</div><div class="l-v">' + esc(lucky.numbers) + '</div></div>' +
      '<p class="lucky-note">四柱里偏少的 ' + an.lucky + '（' + lucky.yomi + '）之气，用这些颜色、方位和数字来补 — ' + esc(lucky.tip) + '</p>';
  }

  /* ── 大运（每十年的流向） ───────────────────────────────── */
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
    var genderLabel = dy.gender === 'male' ? '男' : '女';
    $('dayunRule').innerHTML = R.ruleText
      .replace('{gan}', gan)
      .replace('{pol}', dy.yangYear ? '阳' : '阴')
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
        ' aria-label="' + it.ageFrom + '岁到' + it.ageTo + '岁 ' + ganji + ' ' + it.tenGod + ' ' + it.yearFrom + '年到' + it.yearTo + '年' + (isCur ? ' 当下' : '') + '">' +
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
      $('dayunFoot').textContent = '2027 年周岁（' + ageNow + ' 岁）还没进入大运。' + (dy.approxTime ? ' ' + R.unknownTimeNote : '');
    }
    $('dayunNote').textContent = R.note;
  }

  /* ── 2027 年流月走势 ───────────────────────────────────── */
  function gradeLabel(score) {
    var g = CFG.monthly.grade;
    for (var i = 0; i < g.length; i++) if (score >= g[i].min) return g[i].label;
    return g[g.length - 1].label;
  }

  function computeMonthly(p) {
    var M = CFG.monthly, out = [];
    for (var m = 1; m <= 12; m++) {
      /* 以每月 15 日正午为基准，即可从引擎直接拿到该月的节月（月柱） */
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
        '" aria-label="' + d.month + '月 ' + d.ganji + '月 ' + d.score + ' 分 ' + esc(d.grade) + '">' +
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
    $('monthLegend').innerHTML = legend + '<li class="lg-note">柱子的颜色 = 当月天干的五行</li>';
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
          '<span class="md-month">' + d.month + '月 · ' + d.ganji + '月（' + d.hanja + '）</span>' +
          '<p class="md-ten">天干 <b>' + d.tenGod + '</b> · 地支 <b>' + d.branchGod + '</b> · 节气 ' + j.name + ' ' + j.month + '.' + j.day + ' – ' + n.name + ' ' + n.month + '.' + n.day + '</p>' +
        '</div>' +
        '<div class="md-score" style="border-color:' + EL_BAR[d.el] + '"><strong>' + d.score + '</strong><span>' + esc(d.grade) + '</span></div>' +
      '</div>' +
      '<p class="md-label">' + esc(d.label) + '</p>' +
      '<p class="md-line">' + esc(d.line) + '</p>' +
      '<div class="md-rows">' +
        '<div class="md-row md-do"><span class="md-k">推荐行动</span><p>' + esc(d.action) + '</p></div>' +
        '<div class="md-row md-watch"><span class="md-k">留意事项</span><p>' + esc(d.watch) + '</p></div>' +
      '</div>';
    var box = $('monthDetail');
    box.classList.remove('pop'); void box.offsetWidth; box.classList.add('pop');
  }

  /* ── 1 分钟合盘速测 ────────────────────────────────────── */
  function fillCompatStatic() {
    var years = [], mons = [], hours = [], mins = [];
    for (var y = CFG.birthYearMax; y >= CFG.birthYearMin; y--) years.push({ v: y, t: y + '年' });
    for (var m = 1; m <= 12; m++) mons.push({ v: m, t: m + '月' });
    for (var h = 0; h < 24; h++) hours.push({ v: h, t: pad2(h) + '时' });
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
    if (!inp.y || !inp.mo || !inp.d) return '请把对方的出生日期（年、月、日）都选好。';
    if (inp.y < CFG.birthYearMin || inp.y > CFG.birthYearMax) return '对方的出生年份可以计算 ' + CFG.birthYearMin + '–' + CFG.birthYearMax + ' 年。';
    var dim = daysInMonth(inp.y, inp.mo);
    if (inp.d < 1 || inp.d > dim) return '那个月没有 ' + inp.d + ' 日，请重新选日期。';
    if (!inp.unknown) {
      if (isNaN(inp.h) || inp.h < 0 || inp.h > 23) return '请选择对方出生时刻的“时”（0–23 时）。';
      if (isNaN(inp.mi) || inp.mi < 0 || inp.mi > 59) return '请选择对方出生时刻的“分”（0–59 分）。';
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

  /** 自己的四柱（lastResult）× 对方的输入 → 合盘结果（纯计算，不保存） */
  function computeCompat(aRes, bInp) {
    var B = ENG.getPillars(bInp.y, bInp.mo, bInp.d, bInp.unknown ? null : bInp.h, bInp.mi);
    if (!B || !B.ok) return null;
    var aStem = aRes.p.day.stem, bStem = B.day.stem;
    var tgAB = ENG.tenGod(aStem, bStem);   /* 对方天干给自己带来的十神 */
    var tgBA = ENG.tenGod(bStem, aStem);   /* 自己天干给对方带来的十神 */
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
    if (cB[leastA] >= 2) elBullets.push('你缺的 ' + leastA + '（' + CFG.elements[leastA].yomi + '）之气，对方能给你补得足足的。');
    if (leastA === leastB) elBullets.push('两个人都是 ' + leastA + ' 之气偏少 — 用同色系的小物或散步一起补一补也好。');
    else if (compEls.length) elBullets.push('彼此缺的 ' + compEls[0] + '（' + CFG.elements[compEls[0]].yomi + '）之气能互相补上，是挺平衡的组合。');
    if (mostA === mostB) elBullets.push('两个人都 ' + mostA + ' 之气偏多，在一起节奏和兴趣很容易合拍。');
    else elBullets.push('两个人的五行搭配得刚刚好，在一起会挺平衡。');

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
    var aLabel = aRes.inp.name ? aRes.inp.name : '我';
    var bLabel = inp.name ? inp.name : '心里那个人';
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
        '<div class="cr-ring" role="img" aria-label="契合分数 ' + res.score + ' 分">' +
          '<svg viewBox="0 0 108 108" aria-hidden="true"><circle cx="54" cy="54" r="44" fill="none" stroke="#EFE8D8" stroke-width="10"></circle>' +
          '<circle cx="54" cy="54" r="44" fill="none" stroke="' + ringColor(res.score) + '" stroke-width="10" stroke-linecap="round" stroke-dasharray="' + dash + ' ' + C.toFixed(1) + '" transform="rotate(-90 54 54)"></circle></svg>' +
          '<p class="cr-score"><strong id="crScore">' + res.score + '</strong><span>分</span></p>' +
        '</div>' +
        '<div class="cr-head">' +
          '<p class="cr-kicker">日主合盘 · ' + aDm + ' × ' + bDm + '</p>' +
          '<p class="cr-tier" id="crTier">' + esc(res.tier) + '</p>' +
          '<p class="cr-names">' + esc(aLabel) + ' × ' + esc(bLabel) + ' — 对你来说对方是' + res.tgAB + '，对对方来说你是' + res.tgBA + '</p>' +
        '</div>' +
      '</div>' +
      '<p class="cr-label">' + esc(res.bond.label) + '</p>' +
      '<p class="cr-line">' + esc(res.bond.line) + '</p>' +
      '<div class="cr-kw">' + res.keywords.map(function (k) { return '<span>#' + esc(k) + '</span>'; }).join('') + '</div>' +
      '<div class="cr-grid">' +
        '<div class="cr-good"><h4>合拍的地方</h4><ul>' + res.good.map(function (g) { return '<li>' + esc(g) + '</li>'; }).join('') + '</ul></div>' +
        '<div class="cr-care"><h4>留意的地方</h4><ul>' + res.watch.map(function (g) { return '<li>' + esc(g) + '</li>'; }).join('') + '</ul></div>' +
      '</div>' +
      '<p class="cr-relnote"><b>' + esc(rel.label) + '</b> — ' + esc(rel.phrase) + '</p>' +
      '<p class="cr-note">' + esc(CFG.compat.note) + ' · ' + esc(CFG.disclaimer) + '</p>';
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
    if (!res) { errBox.hidden = false; errBox.textContent = '这个日期超出了可计算的范围。'; return; }
    lastCompat = { inp: inp, res: res };
    renderCompatResult(lastResult, inp, res);
  }

  /* ── 小建议（开运小物与小习惯） ────────────────────────── */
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
        '<span class="rec-badge">' + esc(R.kicker || '小建议') + '</span>' +
        '<h2 id="recommendTitle">' + esc(R.title || '') + '</h2>' +
        '<p class="rec-sub">' + esc(R.sub || '') + '</p>' +
        '<ul class="rec-list">' + items.map(function (it) {
          return '<li><span class="rec-k">' + esc(it.label) + '</span><span class="rec-t">' + esc(it.text) + '</span></li>';
        }).join('') + '</ul>' +
        '<p class="rec-foot">' + esc(el) + '（' + esc(info.yomi) + '）之气补充提示 · ' + esc(R.closeText || '') + '</p>' +
      '</div>';
  }

  /* ── 合作位（未确认链接，默认不显示） ──────────────────── */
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
            '<span class="c-cta">' + esc(c.ctaLabel || '看看详情') + ' →</span>' +
          '</span>' +
        '</a>' +
        (c.disclosure ? '<p class="ad-disc">' + esc(c.disclosure) + '</p>' : '');
    } else {
      box.hidden = true; box.dataset.slotState = 'hidden'; box.innerHTML = '';
    }
  }

  /* ── 静态内容渲染 ──────────────────────────────────────── */
  function renderStatic() {
    var h = CFG.how;
    $('howBasis').innerHTML = h.basis.map(function (b) { return '<dt>' + esc(b.k) + '</dt><dd>' + esc(b.v) + '</dd>'; }).join('');
    $('howChecks').innerHTML = h.checks.map(function (c) { return '<li>' + esc(c) + '</li>'; }).join('');
    $('howNotes').innerHTML = h.notes.map(function (c) { return '<li>' + esc(c) + '</li>'; }).join('');
    $('footDisclaimer').textContent = CFG.disclaimer;
    renderPartner('partnerMidSlot', CFG.partnerMid);
    renderPartner('partnerSlot', CFG.partnerBanner);
  }

  /* ── 结果文字（复制用） ─────────────────────────────────── */
  function buildText(r) {
    var p = r.p, inp = r.inp, dm = r.dm, s = dm.sewoon, an = r.an, lucky = r.lucky;
    var g = function (x) { return x ? ENG.GANS[x.stem] + ENG.JIS[x.branch] : '不详'; };
    var lines = [];
    lines.push('🔮 ' + (inp.name ? inp.name + '的 ' : '') + '2027 丁未年四柱八字（丁未录）');
    lines.push('公历 ' + inp.y + '年' + inp.mo + '月' + inp.d + '日' + (inp.unknown ? '' : ' ' + pad2(inp.h) + ':' + pad2(inp.mi)) +
      (p.lunar ? ' · 农历 ' + p.lunar.year + '年' + p.lunar.month + '月' + p.lunar.day + '日' + (p.lunar.leap ? '（闰月）' : '') : ''));
    lines.push('四柱：时柱 ' + g(p.hour) + ' · 日柱 ' + g(p.day) + ' · 月柱 ' + g(p.month) + ' · 年柱 ' + g(p.year));
    lines.push('一句话角色：' + characterTitle(p).title + ' — ' + dm.oneLiner);
    lines.push('日主（我）：' + dm.title + ' — ' + dm.oneLiner);
    lines.push('五行：' + CFG.elementOrder.map(function (e) { return e + ' ' + an.counts[e]; }).join(' / '));
    lines.push('喜用五行：' + an.lucky + '（' + lucky.yomi + '）→ ' + lucky.colors + ' · ' + lucky.direction + ' · 数字 ' + lucky.numbers);
    lines.push('2027 丁未年 ' + s.tenGod + '年 — ' + s.headline);
    lines.push('#' + s.keywords.join(' #'));
    lines.push('财运：' + s.money);
    lines.push('感情：' + s.love);
    lines.push('事业：' + s.work);
    lines.push('健康：' + s.health);
    if (r.dayun && r.dayun.ok) {
      var dy = r.dayun, ageNow = CFG.sewoon.year - inp.y, cur = null;
      for (var i = 0; i < dy.list.length; i++) if (ageNow >= dy.list[i].ageFrom && ageNow <= dy.list[i].ageTo) cur = dy.list[i];
      lines.push('大运：' + (dy.forward ? '顺行' : '逆行') + ' · ' + dy.startYears + '岁' + dy.startMonths + '个月起运，每十年一步' +
        (cur ? ' — 2027 年（' + ageNow + ' 岁）是 ' + ENG.GANS[cur.stem] + ENG.JIS[cur.branch] + '（' + cur.tenGod + '）' : ''));
    }
    lines.push('');
    lines.push(CFG.disclaimer);
    lines.push(CFG.siteUrl);
    if (CFG.shareTags && CFG.shareTags.length) lines.push(CFG.shareTags.join(' '));
    return lines.join('\n');
  }

  function copyText() {
    if (!lastResult) return;
    var text = buildText(lastResult);
    var done = function (ok) { setHint(ok ? '结果文字已复制，可以贴到微信或备忘录里，也可以直接当笔记文案。' : '复制不了时，长按文字直接复制吧。'); };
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

  /* ── 结果卡片 PNG（只用 Canvas API）· 1080×1440（3:4 小红书图片比例） ── */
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
      /* 行首不放的标点（右括号、句读等）挂到上一行行尾 */
      var test = line + ch;
      if (ctx.measureText(test).width > maxWidth && line && '、。，。」』）》·…！？；：'.indexOf(ch) < 0) { lines.push(line); line = ch; }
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
    if (theme === 'blossom') {
      return {
        name: 'blossom', file: '丁未录_四柱卡片_樱花粉.png',
        bg: '#FFF1EC', glowA: 'rgba(233,240,222,.9)', glowB: 'rgba(250,196,184,.95)',
        ink: '#402A27', ink2: '#7B5751', ink3: '#A88780',
        accent: '#C2804A', accentDeep: '#96402A',
        cardBg: '#FFFBF8', dayBg: '#FFEFE6', line: '#F0D6C8', track: '#F7E2D7',
        sealBg: '#C65A48', sealInk: '#FFF9F2',
        pillBg: '#F8D9C4', pillInk: '#8C4A25', badgeBg: '#FDE3D3',
        foot: '#7B5751', url: '#B0522A', banner: '#FAD7C8'
      };
    }
    return {
      name: 'cream', file: '丁未录_四柱卡片.png',
      bg: '#FFF8F1', glowA: 'rgba(226,238,214,.9)', glowB: 'rgba(250,214,206,.9)',
      ink: '#372E2F', ink2: '#6B5D5C', ink3: '#A1928F',
      accent: '#C9873F', accentDeep: '#96642A',
      cardBg: '#FFFCF7', dayBg: '#FFF4E4', line: '#EDDCCB', track: '#F3E6D8',
      sealBg: '#D4705C', sealInk: '#FFF9F1',
      pillBg: '#F7E3C4', pillInk: '#8A5A21', badgeBg: '#FBEBD7',
      foot: '#6B5D5C', url: '#9C5E28', banner: '#FBE4DA'
    };
  }

  function getCardTheme() {
    var el = document.querySelector('input[name="cardTheme"]:checked');
    return el ? el.value : cardTheme;
  }

  var CARD_W = 1080, CARD_H = 1440;

  function buildCardCanvas(theme) {
    var T = cardPalette(theme || 'cream');
    var r = lastResult, p = r.p, inp = r.inp, dm = r.dm, s = dm.sewoon, an = r.an, lucky = r.lucky;
    var ct = characterTitle(p);
    var W = CARD_W, H = CARD_H;
    var cv = document.createElement('canvas');
    cv.width = W; cv.height = H;
    var ctx = cv.getContext('2d');
    var SERIF = '"Songti SC","STSong","Noto Serif SC","Noto Serif CJK SC","Source Han Serif SC","SimSun","Noto Serif CJK KR",serif';
    var SANS = '"PingFang SC","HarmonyOS Sans SC","MiSans","Noto Sans SC","Noto Sans CJK SC","Source Han Sans SC","Microsoft YaHei","Noto Sans CJK KR",sans-serif';

    /* 背景 */
    ctx.fillStyle = T.bg; ctx.fillRect(0, 0, W, H);
    if (T.name === 'blossom') {
      /* 樱花粉：上下各一道粉色波浪带 */
      ctx.fillStyle = T.banner;
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(W, 0); ctx.lineTo(W, 104); ctx.quadraticCurveTo(W / 2, 190, 0, 104); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.moveTo(0, H); ctx.lineTo(W, H); ctx.lineTo(W, H - 84); ctx.quadraticCurveTo(W / 2, H - 152, 0, H - 84); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = T.accent; ctx.lineWidth = 2; ctx.globalAlpha = .55;
      ctx.beginPath(); ctx.moveTo(0, 120); ctx.quadraticCurveTo(W / 2, 206, W, 120); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, H - 100); ctx.quadraticCurveTo(W / 2, H - 168, W, H - 100); ctx.stroke();
      ctx.globalAlpha = 1;
    }
    var g1 = ctx.createRadialGradient(110, 80, 10, 110, 80, 400);
    g1.addColorStop(0, T.glowA); g1.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g1; ctx.fillRect(0, 0, W, 480);
    var g2 = ctx.createRadialGradient(980, 110, 10, 980, 110, 400);
    g2.addColorStop(0, T.glowB); g2.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g2; ctx.fillRect(0, 0, W, 500);

    /* 金色双线边框 */
    ctx.strokeStyle = T.accent; ctx.lineWidth = 3;
    roundRect(ctx, 24, 24, W - 48, H - 48, 26); ctx.stroke();
    ctx.strokeStyle = T.accent; ctx.globalAlpha = .45; ctx.lineWidth = 1.5;
    roundRect(ctx, 36, 36, W - 72, H - 72, 20); ctx.stroke();
    ctx.globalAlpha = 1;
    if (T.name === 'blossom') {
      var corners = [[W - 68, 68], [68, H - 68], [W - 68, H - 68]];
      ctx.fillStyle = T.accent;
      for (var ci = 0; ci < corners.length; ci++) {
        ctx.beginPath(); ctx.moveTo(corners[ci][0], corners[ci][1] - 11); ctx.lineTo(corners[ci][0] + 11, corners[ci][1]);
        ctx.lineTo(corners[ci][0], corners[ci][1] + 11); ctx.lineTo(corners[ci][0] - 11, corners[ci][1]); ctx.closePath(); ctx.fill();
      }
    }

    /* 印章＋品牌 */
    ctx.fillStyle = T.sealBg; roundRect(ctx, 62, 56, 82, 82, 18); ctx.fill();
    ctx.strokeStyle = T.sealInk; ctx.globalAlpha = .7; ctx.lineWidth = 2; roundRect(ctx, 68, 62, 70, 70, 13); ctx.stroke(); ctx.globalAlpha = 1;
    ctx.fillStyle = T.sealInk; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.font = '700 27px ' + SERIF; ctx.fillText('丁未', 103, 98);
    ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = T.ink; ctx.font = '700 42px ' + SERIF; ctx.fillText('丁未录', 164, 100);
    ctx.fillStyle = T.ink3; ctx.font = '500 20px ' + SANS; ctx.fillText('2027 丁未年 · 免费四柱八字', 166, 132);

    /* 标题 */
    ctx.textAlign = 'center';
    ctx.fillStyle = T.ink; ctx.font = '700 52px ' + SERIF;
    ctx.fillText((inp.name ? inp.name + '的四柱八字' : '我的四柱八字'), W / 2, 206);
    var wd = WEEKDAYS[new Date(Date.UTC(inp.y, inp.mo - 1, inp.d)).getUTCDay()];
    var sub = '公历 ' + inp.y + '年' + inp.mo + '月' + inp.d + '日（周' + wd + '）' + (inp.unknown ? '' : ' ' + pad2(inp.h) + ':' + pad2(inp.mi));
    if (p.lunar) sub += ' · 农历 ' + p.lunar.year + '年' + p.lunar.month + '月' + p.lunar.day + '日' + (p.lunar.leap ? '（闰月）' : '');
    ctx.fillStyle = T.ink2; ctx.font = '500 23px ' + SANS;
    ctx.fillText(sub, W / 2, 246);
    ctx.fillStyle = T.ink3; ctx.font = '500 21px ' + SANS;
    ctx.fillText(ENG.GANS[p.year.stem] + ENG.JIS[p.year.branch] + '年 · 属' + ZODIAC[p.year.branch] + (inp.unknown ? ' · 时刻不详（三柱）' : ''), W / 2, 280);

    /* 一句话角色徽章 */
    ctx.font = '700 25px ' + SERIF;
    var badgeTxt = ct.title;
    var badgeW = ctx.measureText(badgeTxt).width + 56;
    ctx.fillStyle = T.badgeBg; roundRect(ctx, W / 2 - badgeW / 2, 294, badgeW, 44, 22); ctx.fill();
    ctx.strokeStyle = T.accent; ctx.lineWidth = 1.5; ctx.stroke();
    ctx.fillStyle = T.accentDeep; ctx.textBaseline = 'middle'; ctx.fillText(badgeTxt, W / 2, 317); ctx.textBaseline = 'alphabetic';

    /* 四柱 */
    var cols = [
      { label: '时柱', pil: p.hour, day: false },
      { label: '日柱', pil: p.day, day: true },
      { label: '月柱', pil: p.month, day: false },
      { label: '年柱', pil: p.year, day: false }
    ];
    var bw = 222, gap = 16, x0 = (W - (bw * 4 + gap * 3)) / 2, y0 = 356, bh = 284;
    for (var i = 0; i < 4; i++) {
      var col = cols[i], bx = x0 + i * (bw + gap);
      ctx.fillStyle = col.day ? T.dayBg : T.cardBg;
      roundRect(ctx, bx, y0, bw, bh, 20); ctx.fill();
      ctx.strokeStyle = col.day ? T.accent : T.line; ctx.lineWidth = col.day ? 3 : 1.5; ctx.stroke();
      ctx.textAlign = 'center';
      ctx.fillStyle = T.ink3; ctx.font = '700 21px ' + SANS; ctx.fillText(col.label, bx + bw / 2, y0 + 30);
      if (!col.pil) {
        ctx.fillStyle = T.ink3; ctx.font = '700 40px ' + SERIF; ctx.fillText('不详', bx + bw / 2, y0 + 140);
        ctx.font = '500 19px ' + SANS; ctx.fillText('时刻不详', bx + bw / 2, y0 + 180);
        continue;
      }
      var g = ENG.ganChar(col.pil.stem), b = ENG.jiChar(col.pil.branch);
      var tg = col.day ? '日主 · 我' : ENG.tenGod(p.day.stem, col.pil.stem);
      ctx.fillStyle = col.day ? T.accent : T.pillBg;
      var tgW = col.day ? 128 : 104;
      roundRect(ctx, bx + bw / 2 - tgW / 2, y0 + 38, tgW, 30, 15); ctx.fill();
      ctx.fillStyle = col.day ? T.sealInk : T.pillInk; ctx.font = '700 18px ' + SANS; ctx.fillText(tg, bx + bw / 2, y0 + 59);
      /* 天干 */
      ctx.fillStyle = EL_SOFT[g.element]; roundRect(ctx, bx + 26, y0 + 76, bw - 52, 92, 15); ctx.fill();
      ctx.fillStyle = EL_INK[g.element]; ctx.font = '700 62px ' + SERIF; ctx.fillText(g.kanji, bx + bw / 2, y0 + 136);
      ctx.font = '500 17px ' + SANS; ctx.fillText(g.reading + ' · ' + g.element, bx + bw / 2, y0 + 160);
      /* 地支 */
      ctx.fillStyle = EL_SOFT[b.element]; roundRect(ctx, bx + 26, y0 + 176, bw - 52, 92, 15); ctx.fill();
      ctx.fillStyle = EL_INK[b.element]; ctx.font = '700 62px ' + SERIF; ctx.fillText(b.kanji, bx + bw / 2, y0 + 236);
      ctx.font = '500 17px ' + SANS; ctx.fillText(b.reading + ' · ' + b.element, bx + bw / 2, y0 + 260);
    }

    /* 五行能量 */
    var oy = y0 + bh + 42;
    ctx.textAlign = 'left'; ctx.fillStyle = T.ink; ctx.font = '700 30px ' + SERIF;
    ctx.fillText('五行能量', 74, oy);
    var barY = oy + 20, barX = 74, rowH = 36;
    for (var k = 0; k < 5; k++) {
      var el = CFG.elementOrder[k], cnt = an.counts[el], pct = an.total ? cnt / an.total : 0;
      ctx.fillStyle = EL_INK[el]; ctx.font = '700 23px ' + SANS;
      ctx.fillText(el, barX, barY + k * rowH + 19);
      ctx.font = '600 15px ' + SANS; ctx.fillStyle = T.ink3;
      ctx.fillText(CFG.elements[el].yomi, barX + 28, barY + k * rowH + 19);
      ctx.fillStyle = T.track; roundRect(ctx, barX + 104, barY + k * rowH + 2, 262, 22, 11); ctx.fill();
      if (cnt > 0) { ctx.fillStyle = EL_BAR[el]; roundRect(ctx, barX + 104, barY + k * rowH + 2, Math.max(10, 262 * pct), 22, 11); ctx.fill(); }
      ctx.fillStyle = T.ink2; ctx.font = '700 20px ' + SANS; ctx.fillText(cnt + '个', barX + 378, barY + k * rowH + 19);
    }
    ctx.fillStyle = T.accentDeep; ctx.font = '700 23px ' + SANS;
    ctx.fillText('偏多的五行：' + an.most.join('、'), 536, oy + 44);
    ctx.fillText('偏少的五行：' + an.least.join('、'), 536, oy + 78);
    ctx.fillText('喜用五行：' + an.lucky + '（' + lucky.yomi + '）', 536, oy + 112);

    /* 日主 */
    var iy = barY + 5 * rowH + 42;
    ctx.fillStyle = T.accentDeep; ctx.font = '700 20px ' + SANS; ctx.fillText('日主（日干）· 我', 74, iy);
    ctx.fillStyle = T.ink; ctx.font = '700 34px ' + SERIF; ctx.fillText(dm.title, 74, iy + 40);
    ctx.fillStyle = T.accentDeep; ctx.font = '700 26px ' + SERIF; ctx.fillText(dm.oneLiner, 74, iy + 76);
    ctx.fillStyle = T.ink2; ctx.font = '500 21px ' + SANS;
    var trH = drawWrapped(ctx, dm.traits, 74, iy + 106, W - 148, 27, 2);

    /* 流年 */
    var sy = iy + 106 + trH + 10;
    ctx.fillStyle = T.accentDeep; ctx.font = '700 20px ' + SANS; ctx.fillText(s.title, 74, sy);
    ctx.fillStyle = T.ink; ctx.font = '700 30px ' + SERIF; ctx.fillText(s.headline, 74, sy + 32);
    ctx.fillStyle = T.accentDeep; ctx.font = '700 21px ' + SANS;
    ctx.fillText(s.keywords.map(function (w) { return '#' + w; }).join('   '), 74, sy + 62);
    ctx.fillStyle = T.ink2; ctx.font = '500 20px ' + SANS;
    drawWrapped(ctx, '财运 · ' + s.money, 74, sy + 88, W - 148, 25, 2);

    /* 幸运三格 */
    var ly = H - 218;
    var lw = 292, lg = 22, lx0 = (W - (lw * 3 + lg * 2)) / 2;
    var cells = [
      { k: '幸运色', v: lucky.colors, sw: EL_BAR[an.lucky] },
      { k: '幸运方位', v: lucky.direction },
      { k: '幸运数字', v: lucky.numbers }
    ];
    ctx.textAlign = 'center';
    for (var c2 = 0; c2 < 3; c2++) {
      var cx = lx0 + c2 * (lw + lg);
      ctx.fillStyle = T.cardBg; roundRect(ctx, cx, ly, lw, 88, 18); ctx.fill();
      ctx.strokeStyle = T.line; ctx.lineWidth = 1.5; ctx.stroke();
      ctx.fillStyle = T.ink3; ctx.font = '700 19px ' + SANS; ctx.fillText(cells[c2].k, cx + lw / 2, ly + 30);
      if (cells[c2].sw) { ctx.fillStyle = cells[c2].sw; ctx.beginPath(); ctx.arc(cx + 24, ly + 62, 10, 0, Math.PI * 2); ctx.fill(); }
      ctx.fillStyle = T.ink; ctx.font = '700 23px ' + SERIF;
      ctx.fillText(cells[c2].v, cx + lw / 2 + (cells[c2].sw ? 12 : 0), ly + 68);
    }

    /* 免责＋URL */
    ctx.textAlign = 'center';
    ctx.fillStyle = T.foot;
    if (T.name === 'blossom') {
      /* 樱花粉主题：免责一行小字，避开下方波浪带 */
      ctx.font = '500 16px ' + SANS;
      ctx.fillText(CFG.disclaimer, W / 2, H - 80);
      ctx.fillStyle = T.url; ctx.font = '700 19px ' + SANS;
      ctx.fillText(CFG.siteUrl.replace('https://', ''), W / 2, H - 44);
    } else {
      ctx.font = '500 18px ' + SANS;
      drawWrapped(ctx, CFG.disclaimer, W / 2, H - 80, W - 150, 24, 1);
      ctx.fillStyle = T.url; ctx.font = '700 19px ' + SANS;
      ctx.fillText(CFG.siteUrl.replace('https://', ''), W / 2, H - 44);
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
      setHint('结果卡片已保存 — ' + T.file + (theme === 'blossom' ? '（樱花粉）' : '（奶油白）') + ' · 3:4 比例，适合直接发笔记');
    } catch (e) {
      setHint('卡片保存不了时，请用“复制文字”。');
    }
  }

  /* ── 提交流程 ──────────────────────────────────────────── */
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

  /* 供测试使用的精简 API */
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
