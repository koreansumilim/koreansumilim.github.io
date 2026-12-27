/*!
 * saju-engine.js — 丁未录（dīng wèi lù）四柱八字引擎（浏览器内完成，纯静态计算）
 * ---------------------------------------------------------------------------
 * · 年柱：以立春交节时刻（精确到分，北京时间 UTC+8）为界切换。
 * · 月柱：以十二节（立春、惊蛰、清明、立夏、芒种、小暑、立秋、白露、寒露、立冬、大雪、小寒）的
 *         交节时刻为界切换，月干由五虎遁（以年干起）确定。
 * · 日柱：以儒略日（JDN）推算六十甲子。夜子时方式 — 23:00 起按次日的日柱计算。
 * · 时柱：十二时辰（子时 23:00–00:59 …… 亥时 21:00–22:59），时干由五鼠遁（以日干起）确定。
 * · 公历→农历：基于韩国天文研究院的阴历/阳历数据（含闰月）。
 * · 二十四节气原表值：韩国天文研究院《24节气交节时刻（1920-2100）》2026年12月17日版（KST = UTC+9）。
 *   原表为韩国标准时（UTC+9），本引擎统一换算为北京时间（UTC+8，即原表时刻减 1 小时），
 *   输入的出生时刻也按北京时间（UTC+8）解读。
 * · 大运：按年干阴阳与性别定顺行/逆行，以出生瞬间到下一个节（顺行）／上一个节（逆行）的天数
 *         计算起运岁数（3 天=1 年、1 天=4 个月）。自月柱起每十年排一组干支。
 *
 * 不依赖外部请求、随机数或当前时间；不访问 DOM（纯函数）。
 */
(function (global) {
  'use strict';

  var RAW = global.SAJU_RAW;

  var GANS = '甲乙丙丁戊己庚辛壬癸';
  var JIS = '子丑寅卯辰巳午未申酉戌亥';
  var GAN_HANJA = '甲乙丙丁戊己庚辛壬癸';
  var JI_HANJA = '子丑寅卯辰巳午未申酉戌亥';
  var GAN_PINYIN = ['jiǎ', 'yǐ', 'bǐng', 'dīng', 'wù', 'jǐ', 'gēng', 'xīn', 'rén', 'guǐ'];
  var JI_PINYIN = ['zǐ', 'chǒu', 'yín', 'mǎo', 'chén', 'sì', 'wǔ', 'wèi', 'shēn', 'yǒu', 'xū', 'hài'];
  var ELEMENTS = ['木', '火', '土', '金', '水'];
  var ELEMENT_HANJA = ['木', '火', '土', '金', '水'];
  var ELEMENT_PINYIN = ['mù', 'huǒ', 'tǔ', 'jīn', 'shuǐ'];
  /* 地支本气五行：子水 丑土 寅木 卯木 辰土 巳火 午火 未土 申金 酉金 戌土 亥水 */
  var BRANCH_EL = [4, 2, 0, 0, 2, 1, 1, 2, 3, 3, 2, 4];
  /* 二十四节气排列：0 小寒, 1 大寒, 2 立春, 3 雨水, … 22 大雪, 23 冬至 */
  var TERM_NAMES = ['小寒', '大寒', '立春', '雨水', '惊蛰', '春分', '清明', '谷雨', '立夏', '小满', '芒种', '夏至',
    '小暑', '大暑', '立秋', '处暑', '白露', '秋分', '寒露', '霜降', '立冬', '小雪', '大雪', '冬至'];
  /* 十神（以日干为我，看其他天干的关系） */
  var TEN_GOD_NAMES = ['比肩', '劫财', '食神', '伤官', '偏财', '正财', '七杀', '正官', '偏印', '正印'];
  var TEN_GOD_GLOSS = {
    '比肩': '自立', '劫财': '竞争', '食神': '才华', '伤官': '表达', '偏财': '机遇',
    '正财': '踏实', '七杀': '压力', '正官': '责任', '偏印': '灵感', '正印': '贵人'
  };
  var DAY_MS = 86400000;
  var HOUR_MS = 3600000;
  /* 原始节气数据为 KST(UTC+9)，本引擎的输入与显示统一为北京时间(UTC+8)：原表时刻 − 1 小时 */
  var RAW_TZ_OFFSET = 9 * HOUR_MS;
  var LOCAL_TZ_OFFSET = 8 * HOUR_MS;

  /* ── 小工具 ────────────────────────────────────────────── */
  function mod(a, n) { return ((a % n) + n) % n; }

  function pad2(n) { return (n < 10 ? '0' : '') + n; }

  /* ── 二十四节气：韩国天文研究院《24节气交节时刻》，已换算为北京时间 ── */
  function termMinutes(year, slot) {
    var idx = year - RAW.termsStart;
    if (idx < 0 || idx >= RAW.terms.length) return null;
    var p = RAW.terms[idx].substr(slot * 8, 8);
    var mo = +p.substr(0, 2), d = +p.substr(2, 2), h = +p.substr(4, 2), mi = +p.substr(6, 2);
    /* h 为 24 的数值（例：1950 大寒、2030 雨水）照原表记为当日 24:00 = 次日 00:00 */
    var kstMs = Date.UTC(year, mo - 1, d, h, mi);            /* 把原表钟面值当作 UTC 毫秒 */
    return kstMs - RAW_TZ_OFFSET + LOCAL_TZ_OFFSET;            /* 换成北京时间钟面值（-1 小时） */
  }

  function termInfo(year, slot) {
    var ms = termMinutes(year, slot);
    if (ms === null) return null;
    var dt = new Date(ms);
    return {
      name: TERM_NAMES[slot], slot: slot, year: year, ms: ms,
      month: dt.getUTCMonth() + 1, day: dt.getUTCDate(), hour: dt.getUTCHours(), minute: dt.getUTCMinutes()
    };
  }

  /** 某一年的二十四节气（小寒～冬至）— 供验证 */
  function getTermsOfYear(year) {
    var out = [];
    for (var s = 0; s < 24; s++) {
      var t = termInfo(year, s);
      if (t) out.push(t);
    }
    return out;
  }

  /* ── 儒略日 → 日柱 ──────────────────────────────────────── */
  function jdn(y, m, d) {
    var a = Math.floor((14 - m) / 12);
    var yy = y + 4800 - a;
    var mm = m + 12 * a - 3;
    return d + Math.floor((153 * mm + 2) / 5) + 365 * yy + Math.floor(yy / 4) - Math.floor(yy / 100) + Math.floor(yy / 400) - 32045;
  }

  /* ── 农历数据（KARI / korean-lunar-calendar） ─────────────── */
  function ldata(y) { return parseInt(RAW.lunar[y - RAW.lunarStart], 16); }
  function hasLunarYear(y) { return y >= RAW.lunarStart && y <= RAW.lunarEnd; }
  function leapMonth(y) { return (ldata(y) >>> 12) & 0xF; }

  function lunarMonthDays(y, m, leap) {
    var d = ldata(y);
    if (leap && leapMonth(y) === m) return ((d >>> 16) & 1) ? 30 : 29;
    return ((d >>> (12 - m)) & 1) ? 30 : 29;
  }

  function lunarYearDays(y) { return (ldata(y) >>> 17) & 0x1FF; }
  function isSolarLeap(y) { return ((ldata(y) >>> 30) & 1) === 1; }

  var SOLAR_MONTH_DAYS = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];

  function solarMonthDays(y, m) {
    if (m === 2 && isSolarLeap(y)) return 29;
    return SOLAR_MONTH_DAYS[m - 1];
  }

  function lunarBeforeMonth(y, m, withLeap) {
    var days = 0, bm;
    for (bm = 1; bm <= m; bm++) days += lunarMonthDays(y, bm, false);
    if (withLeap) {
      var lm = leapMonth(y);
      if (lm > 0 && lm < m + 1) days += lunarMonthDays(y, lm, true);
    }
    return days;
  }

  function lunarAbs(y, m, d, leap) {
    var days = RAW.luAnchor, yy;
    for (yy = RAW.lunarStart; yy < y; yy++) days += lunarYearDays(yy);
    days += lunarBeforeMonth(y, m - 1, true) + d;
    if (leap && leapMonth(y) === m) days += lunarMonthDays(y, m, false);
    return days;
  }

  function solarBeforeMonth(y, m) {
    var days = 0, bm;
    for (bm = 1; bm <= m; bm++) days += solarMonthDays(y, bm);
    return days;
  }

  function solarAbs(y, m, d) {
    var days = RAW.soAnchor, yy;
    for (yy = RAW.lunarStart; yy < y; yy++) days += isSolarLeap(yy) ? 366 : 365;
    return days + solarBeforeMonth(y, m - 1) + d;
  }

  /** 公历 → 农历（含闰月） */
  function solarToLunar(y, m, d) {
    if (!hasLunarYear(y - 1) || !hasLunarYear(y)) return null;
    var a = solarAbs(y, m, d);
    var ly = (a >= lunarAbs(y, 1, 1, false)) ? y : y - 1;
    if (!hasLunarYear(ly)) return null;
    for (var mm = 12; mm >= 1; mm--) {
      if (a >= lunarAbs(ly, mm, 1, false)) {
        var leap = false;
        if (leapMonth(ly) === mm) leap = a >= lunarAbs(ly, mm, 1, true);
        var ld = a - lunarAbs(ly, mm, 1, leap) + 1;
        return { year: ly, month: mm, day: ld, leap: leap, monthDays: lunarMonthDays(ly, mm, leap) };
      }
    }
    return null;
  }

  /* ── 五行·十神 ────────────────────────────────────────── */
  function stemElement(g) { return Math.floor(g / 2); }          /* 0·1 木, 2·3 火, 4·5 土, 6·7 金, 8·9 水 */
  function branchElement(j) { return BRANCH_EL[j]; }
  function isYangStem(g) { return g % 2 === 0; }

  /** 十神：以 me（日干）为我，看 other 天干 */
  function tenGod(me, other) {
    var meEl = stemElement(me), oEl = stemElement(other);
    var same = (me % 2) === (other % 2);
    var rel = mod(oEl - meEl, 5);
    if (rel === 0) return same ? '比肩' : '劫财';       /* 与己同五行 */
    if (rel === 1) return same ? '食神' : '伤官';       /* 我生者 */
    if (rel === 2) return same ? '偏财' : '正财';       /* 我克者 */
    if (rel === 3) return same ? '七杀' : '正官';       /* 克我者 */
    return same ? '偏印' : '正印';                     /* 生我者 */
  }

  /* ── 四柱排盘 ──────────────────────────────────────────── */
  /**
   * @param {number} y  公历年（1950–2027）
   * @param {number} mo 公历月（1–12）
   * @param {number} d  公历日（1–31）
   * @param {number|null} h 时（0–23，北京时间）。null 表示「时刻不详」→ 只排三柱（年·月·日）
   * @param {number} mi 分（0–59）
   */
  function getPillars(y, mo, d, h, mi) {
    var timeKnown = (typeof h === 'number' && !isNaN(h));
    if (!timeKnown) { h = 0; mi = 0; }
    var t = Date.UTC(y, mo - 1, d, h, mi);                   /* 北京时间钟面值 */

    /* 年柱：立春为界 */
    var lichun = termMinutes(y, 2);
    if (lichun === null) return { ok: false, error: 'range' };
    var sajuYear = (t >= lichun) ? y : y - 1;

    /* 月柱：紧邻的「节」（偶数位） */
    var best = null, next = null, yy, slot, tt;
    for (yy = y - 1; yy <= y + 1; yy++) {
      for (slot = 0; slot < 24; slot += 2) {
        tt = termMinutes(yy, slot);
        if (tt === null) continue;
        if (tt <= t && (best === null || tt > best.ms)) best = { ms: tt, year: yy, slot: slot };
        if (tt > t && (next === null || tt < next.ms)) next = { ms: tt, year: yy, slot: slot };
      }
    }
    if (!best || !next) return { ok: false, error: 'range' };

    var monthBranch = ((best.slot / 2) + 1) % 12;          /* 立春→寅(2) … 大雪→子(0), 小寒→丑(1) */
    var monthSajuYear = (best.slot >= 2) ? best.year : best.year - 1;
    var k = mod(monthBranch - 2, 12);                       /* 寅月=0, 卯月=1, … 丑月=11 */
    var monthStem = (mod(mod(monthSajuYear - 4, 5) * 2 + 2 + k, 10));

    var yearStem = mod(sajuYear - 4, 10);
    var yearBranch = mod(sajuYear - 4, 12);

    /* 日柱：夜子时方式（23:00 起按次日） */
    var dayShift = (timeKnown && h === 23) ? 1 : 0;
    var dd = new Date(Date.UTC(y, mo - 1, d + dayShift));
    var dayIndex = mod(jdn(dd.getUTCFullYear(), dd.getUTCMonth() + 1, dd.getUTCDate()) + 49, 60);
    var dayStem = dayIndex % 10, dayBranch = dayIndex % 12;

    /* 时柱 */
    var hour = null;
    if (timeKnown) {
      var hBranch = Math.floor(((h + 1) % 24) / 2);
      var hStem = mod((dayStem % 5) * 2 + hBranch, 10);
      hour = { stem: hStem, branch: hBranch };
    }

    var bInfo = termInfo(best.year, best.slot), nInfo = termInfo(next.year, next.slot);

    return {
      ok: true,
      input: { year: y, month: mo, day: d, hour: timeKnown ? h : null, minute: timeKnown ? mi : null, timeKnown: timeKnown },
      sajuYear: sajuYear,
      year: { stem: yearStem, branch: yearBranch },
      month: { stem: monthStem, branch: monthBranch },
      day: { stem: dayStem, branch: dayBranch, index: dayIndex },
      hour: hour,
      dayShifted: dayShift === 1,
      lunar: solarToLunar(y, mo, d),
      jeol: bInfo,          /* 开启本月月柱的节气（例：小暑） */
      nextJeol: nInfo       /* 下一个节气（例：立秋） */
    };
  }

  /* ── 大运 ──────────────────────────────────────────────── */
  /**
   * 大运（每十年的运势流向）。
   * · 顺行：阳年男、阴年女 ／ 逆行：阴年男、阳年女（以年干阴阳判定）。
   * · 起运：从出生瞬间到下一个节（顺行）或上一个节（逆行）的天数。3 天=1 年、1 天=4 个月。
   * · 自月柱起，顺行取后一组干支，逆行取前一组，每十年一换。
   * @param {string} gender 'male' | 'female'
   */
  function getDaYun(y, mo, d, h, mi, gender) {
    var p = getPillars(y, mo, d, h, mi);
    if (!p.ok) return { ok: false, error: p.error };
    var timeKnown = p.input.timeKnown;
    var hh = timeKnown ? h : 0, mm = timeKnown ? mi : 0;
    var t = Date.UTC(y, mo - 1, d, hh, mm);
    var yangYear = isYangStem(p.year.stem);
    var male = gender === 'male';
    var forward = (yangYear && male) || (!yangYear && !male);
    var diffDays = forward ? (p.nextJeol.ms - t) / DAY_MS : (t - p.jeol.ms) / DAY_MS;
    if (!(diffDays > 0)) diffDays = 0;
    if (diffDays > 32) diffDays = 32;                       /* 节与节之间约 31.5 天以内 → 起运约 10 岁以内 */
    var totalMonths = Math.round(diffDays * 4);             /* 3 天 = 12 个月 → 1 天 = 4 个月 */
    var startYears = Math.floor(totalMonths / 12), remMonths = totalMonths % 12;
    var dir = forward ? 1 : -1;
    var list = [];
    for (var i = 1; i <= 9; i++) {
      var stem = mod(p.month.stem + dir * i, 10);
      var branch = mod(p.month.branch + dir * i, 12);
      var ageFrom = startYears + (i - 1) * 10;
      list.push({
        stem: stem, branch: branch, tenGod: tenGod(p.day.stem, stem),
        ageFrom: ageFrom, ageTo: ageFrom + 9,
        yearFrom: y + ageFrom, yearTo: y + ageFrom + 9
      });
    }
    return {
      ok: true, forward: forward, yangYear: yangYear, gender: male ? 'male' : 'female',
      startYears: startYears, startMonths: remMonths, startTotalMonths: totalMonths,
      approxTime: !timeKnown,
      list: list,
      birthMs: t, boundaryMs: forward ? p.nextJeol.ms : p.jeol.ms
    };
  }

  /* ── 展示用小工具 ───────────────────────────────────────── */
  function ganChar(g) {
    return { kanji: GAN_HANJA[g], reading: GAN_PINYIN[g], element: ELEMENTS[stemElement(g)], elHanja: ELEMENT_HANJA[stemElement(g)], elPinyin: ELEMENT_PINYIN[stemElement(g)], yang: isYangStem(g) };
  }
  function jiChar(j) {
    return { kanji: JI_HANJA[j], reading: JI_PINYIN[j], element: ELEMENTS[branchElement(j)], elHanja: ELEMENT_HANJA[branchElement(j)], elPinyin: ELEMENT_PINYIN[branchElement(j)] };
  }
  /** 干支的拼音（例：甲子 → jiǎ zǐ） */
  function ganjiReading(stem, branch) { return GAN_PINYIN[stem] + ' ' + JI_PINYIN[branch]; }

  /** 天干·地支共 8 字（时刻不详则 6 字）的五行计数 */
  function elementCounts(p) {
    var counts = { '木': 0, '火': 0, '土': 0, '金': 0, '水': 0 };
    var list = [p.year, p.month, p.day];
    if (p.hour) list.push(p.hour);
    for (var i = 0; i < list.length; i++) {
      counts[ELEMENTS[stemElement(list[i].stem)]]++;
      counts[ELEMENTS[branchElement(list[i].branch)]]++;
    }
    return counts;
  }

  global.SajuEngine = {
    GANS: GANS, JIS: JIS, GAN_HANJA: GAN_HANJA, JI_HANJA: JI_HANJA,
    GAN_PINYIN: GAN_PINYIN, JI_PINYIN: JI_PINYIN,
    ELEMENTS: ELEMENTS, ELEMENT_HANJA: ELEMENT_HANJA, ELEMENT_PINYIN: ELEMENT_PINYIN,
    TERM_NAMES: TERM_NAMES, TEN_GOD_NAMES: TEN_GOD_NAMES, TEN_GOD_GLOSS: TEN_GOD_GLOSS,
    termMinutes: termMinutes, termInfo: termInfo, getTermsOfYear: getTermsOfYear,
    jdn: jdn, solarToLunar: solarToLunar,
    tenGod: tenGod, stemElement: stemElement, branchElement: branchElement, isYangStem: isYangStem,
    ganChar: ganChar, jiChar: jiChar, ganjiReading: ganjiReading, elementCounts: elementCounts,
    getPillars: getPillars, getDaYun: getDaYun, pad2: pad2,
    TZ: { rawOffsetHours: 9, localOffsetHours: 8, label: '北京时间 UTC+8' }
  };
})(typeof window !== 'undefined' ? window : this);
