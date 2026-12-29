/* 숨틈 (Sumteum) — 불안 셀프케어 무료 웹툴 (정적 · 서버 0 · AI 호출 0)
 * 모든 입력은 브라우저 localStorage('sumteum:*')에만 저장되고 어디로도 전송되지 않습니다.
 * 페이지뷰 통계(GoatCounter)는 index.html의 스크립트가 세며 입력 내용은 보내지 않습니다.
 */
(function () {
  'use strict';

  function $(id) { return document.getElementById(id); }

  var PREFIX = 'sumteum:';
  var KEYS = {
    checkin: PREFIX + 'checkin',
    grounding: PREFIX + 'grounding',
    worry: PREFIX + 'worry',
    settings: PREFIX + 'settings',
    visited: PREFIX + 'visited'
  };
  var MODES = ['checkin', 'breath', 'grounding', 'worry'];

  var IC_CHECK = '<svg viewBox="0 0 24 24" width="15" height="15" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/></svg>';

  /* ---------------- 유틸 ---------------- */
  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c];
    });
  }
  function lsGet(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function lsSet(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  function readJSON(k, fb) {
    var raw = lsGet(k);
    if (raw === null) return fb;
    try { return JSON.parse(raw); } catch (e) { return fb; }
  }
  function writeJSON(k, v) { lsSet(k, JSON.stringify(v)); }
  function uid() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 7); }

  /* ---------------- 상태 불러오기 ---------------- */
  var PATTERNS = {
    box: {
      name: '박스 호흡', nums: '4 · 4 · 4 · 4',
      note: '천천히 네 박자로 네모를 그리듯. 처음 익힐 때 편안해요.',
      phases: [{ k: 'in', s: 4 }, { k: 'hold_in', s: 4 }, { k: 'out', s: 4 }, { k: 'hold_out', s: 4 }]
    },
    '478': {
      name: '이완 호흡', nums: '4 · 7 · 8',
      note: '잠들기 전이나 긴장이 클 때, 길게 내쉬며 가라앉히는 호흡이에요.',
      phases: [{ k: 'in', s: 4 }, { k: 'hold_in', s: 7 }, { k: 'out', s: 8 }]
    },
    '36': {
      name: '긴 호흡', nums: '3 · 6',
      note: '들이쉬는 것보다 길게 내쉬는 데 집중해요. 지금 불안할 때 하기 좋아요.',
      phases: [{ k: 'in', s: 3 }, { k: 'out', s: 6 }]
    }
  };
  var PHASE_LABEL = { in: '들이마시기', hold_in: '가볍게 참기', out: '길게 내쉬기', hold_out: '잠깐 쉬기' };

  var settings = readJSON(KEYS.settings, {});
  if (!settings || typeof settings !== 'object') settings = {};
  if (!PATTERNS[settings.pattern]) settings.pattern = 'box';
  if ([1, 2, 3].indexOf(settings.minutes) === -1) settings.minutes = 1;
  settings.sound = !!settings.sound;
  settings.vibrate = !!settings.vibrate;

  var lastCheckin = readJSON(KEYS.checkin, null);
  if (!lastCheckin || typeof lastCheckin !== 'object' || !lastCheckin.q1) lastCheckin = null;

  var ground = readJSON(KEYS.grounding, null);
  if (!ground || typeof ground !== 'object') ground = {};
  if (!ground.checks || typeof ground.checks !== 'object') ground.checks = {};
  if (!ground.texts || typeof ground.texts !== 'object') ground.texts = {};

  var rawWorries = readJSON(KEYS.worry, []);
  var worries = [];
  if (Array.isArray(rawWorries)) {
    rawWorries.forEach(function (w) {
      if (!w || typeof w.text !== 'string' || !w.text.trim()) return;
      var g = (w.group === 'control' || w.group === 'release') ? w.group : 'open';
      worries.push({ id: String(w.id || uid()), text: w.text.slice(0, 200), group: g, at: Number(w.at) || Date.now() });
    });
  }

  var mode = 'checkin';
  var ck = { stage: 0, q1: null, q2: null, q3: null };

  /* ================= 모드 전환 ================= */
  function setMode(m) {
    if (MODES.indexOf(m) === -1) m = 'checkin';
    mode = m;
    MODES.forEach(function (k) {
      var p = document.querySelector('.panel[data-panel="' + k + '"]');
      if (p) p.hidden = (k !== m);
      var b = document.querySelector('.mode[data-mode="' + k + '"]');
      if (b) {
        if (k === m) b.setAttribute('aria-current', 'page');
        else b.removeAttribute('aria-current');
      }
    });
    try { window.scrollTo(0, 0); } catch (e) {}
  }

  function hashMode() {
    var h = (location.hash || '').replace(/^#/, '');
    return MODES.indexOf(h) !== -1 ? h : '';
  }

  function enterApp(initialMode) {
    $('welcome').hidden = true;
    $('app').hidden = false;
    setMode(initialMode || 'checkin');
  }

  /* ================= 01 체크인 ================= */
  var CHECKIN = {
    q1: {
      bot: '지금 가장 가까운 마음은 어느 쪽인가요? 하나만 골라 주세요.',
      options: [
        { v: 'racing', t: '심장이 두근거려요', s: '가슴이 빨리 뛰거나 답답해요' },
        { v: 'thoughts', t: '생각이 멈추지 않아요', s: '같은 생각이 계속 맴돌아요' },
        { v: 'social', t: '사람들 앞이나 출근이 긴장돼요', s: '누군가를 만나거나 일터에 가기 전이에요' },
        { v: 'sleep', t: '잠들기 전에 긴장돼요', s: '누우면 오히려 마음이 또렷해져요' },
        { v: 'vague', t: '이유 없이 막막해요', s: '뭐 때문인지 설명하기 어려워요' }
      ]
    },
    q2: {
      bot: '그 느낌은 얼마나 이어지고 있나요?',
      options: [
        { v: 'now', t: '지금 막 시작됐어요', s: '방금부터요' },
        { v: 'hours', t: '몇 시간째 이어져요', s: '오늘 안에 시작됐어요' },
        { v: 'days', t: '며칠째예요', s: '2~3일 정도 됐어요' },
        { v: 'weeks', t: '몇 주째예요', s: '2주 이상 이어졌어요' }
      ]
    },
    q3: {
      bot: '지금, 무엇을 조금 해볼까요?',
      options: [
        { v: 'calm', t: '빨리 진정하고 싶어요', s: '몸부터 가라앉히고 싶어요' },
        { v: 'sort', t: '생각을 정리하고 싶어요', s: '머릿속을 정리해 두고 싶어요' },
        { v: 'ground', t: '눈앞의 것에 집중하고 싶어요', s: '지금 이 자리에 있고 싶어요' },
        { v: 'talk', t: '누군가에게 말하고 싶어요', s: '내 마음을 들어 줬으면 해요' },
        { v: 'auto', t: '잘 모르겠어요', s: '지금 마음에 맞는 걸 추천해 주세요' }
      ]
    }
  };

  var PROFILES = {
    racing: {
      label: '심장이 두근거려요',
      echo: '심장이 두근거리는 순간이었군요.',
      title: '몸이 먼저 긴장했을 때는, 내쉬는 숨을 길게.',
      empathy: '가슴이 빨리 뛰는 건 위험하다는 뜻이 아니라, 몸이 지금 긴장하고 있다고 알려 주는 방식이에요. 내쉬는 숨을 길게 늘리면 몸이 한 박자씩 천천히 내려앉기 시작해요.',
      tips: [
        '발바닥이 바닥에 닿는 느낌을 먼저 느껴 보세요.',
        '한 손을 배 위에 올리고, 내쉴 때 손이 천천히 내려가는 걸 따라가요.'
      ],
      breath: '36', tool: 'breath'
    },
    thoughts: {
      label: '생각이 멈추지 않아요',
      echo: '같은 생각이 계속 맴돌고 있었군요.',
      title: '머릿속이 시끄러울 때는, 걱정을 화면 위로 꺼내 두기.',
      empathy: '생각은 밖으로 꺼내 적어 두면 조금씩 옅어져요. 머릿속에서만 돌던 걱정을 한 줄로 적고, ‘내가 다룰 수 있는 것’과 ‘지금은 내려놓을 것’으로 나눠 보세요.',
      tips: [
        '걱정은 한 문장으로만 적어 보세요. 길게 쓰지 않아도 괜찮아요.',
        '내가 다룰 수 있는 것 중 작은 한 걸음 하나만 골라 보세요.'
      ],
      breath: 'box', tool: 'worry'
    },
    social: {
      label: '사람들 앞이나 출근이 긴장돼요',
      echo: '사람들 앞이나 출근길이 긴장되는 순간이었군요.',
      title: '긴장이 올라올 때는, 네 박자 박스 호흡으로 리듬 찾기.',
      empathy: '사람을 만나기 전이나 일터에 가기 전에 긴장이 오르는 건 아주 흔한 일이에요. 네 박자에 맞춰 숨을 고르면, 몸이 조금씩 지금의 리듬을 찾아요.',
      tips: [
        '어깨를 귀 쪽으로 올렸다가, 후— 하고 내리세요. 한 번이면 충분해요.',
        '‘다 잘하려고’ 말고 ‘한 마디만 건네기’처럼 작은 목표 하나만 정해 보세요.'
      ],
      breath: 'box', tool: 'breath'
    },
    sleep: {
      label: '잠들기 전에 긴장돼요',
      echo: '잠자리에 누워 긴장되는 밤이었군요.',
      title: '잠들기 전에는, 길게 내쉬는 4·7·8 호흡.',
      empathy: '누우면 오히려 마음이 또렷해지는 밤이 있어요. 그럴 때는 잠을 억지로 부르기보다, 길게 내쉬는 숨을 몇 번 반복해 몸을 먼저 느슨하게 해 보세요.',
      tips: [
        '휴대폰은 손이 닿지 않는 곳에 두고, 화면 밝기를 낮춰 주세요.',
        '오늘 걱정은 화면에 적어 두고 ‘내일 꺼내기’로 내려놓아도 좋아요.'
      ],
      breath: '478', tool: 'breath'
    },
    vague: {
      label: '이유 없이 막막해요',
      echo: '이유 없이 막막한 마음이었군요.',
      title: '막막할 때는, 눈앞의 감각 다섯 가지부터 세어 보기.',
      empathy: '이유를 찾지 못해도 괜찮아요. 머리로 설명하려 하기보다, 지금 눈에 보이고 손에 잡히는 것들을 하나씩 세면 ‘지금 이 자리’로 조금씩 돌아와요.',
      tips: [
        '발바닥을 바닥에 누르고, 눈에 보이는 것 다섯 개를 천천히 세어 보세요.',
        '오늘 내가 할 수 있는 아주 작은 일 하나만 떠올려 보세요.'
      ],
      breath: '36', tool: 'grounding'
    }
  };

  var Q3 = {
    calm: '지금은 몸부터 가라앉히는 게 편해요. 숨을 길게 내쉬며 시작해 봐요.',
    sort: '머릿속을 정리해 두고 싶은 마음이었군요. 걱정을 꺼내 적어 두는 것부터 해 봐요.',
    ground: '지금 이 자리에 있고 싶은 마음이었군요. 눈앞의 감각부터 세어 봐요.',
    talk: '혼자 견디기보다 누군가에게 말하고 싶은 마음이었군요. 이야기를 들어 주는 곳을 함께 적어 둘게요.',
    auto: '‘잘 모르겠어요’도 좋아요. 지금 마음에 어울리는 것부터 골라 봤어요.'
  };

  function optLabel(qkey, v) {
    var opts = CHECKIN[qkey].options;
    for (var i = 0; i < opts.length; i++) if (opts[i].v === v) return opts[i].t;
    return '';
  }

  function recommend(q1, q3) {
    var p = PROFILES[q1];
    if (q3 === 'calm') return { tool: 'breath', pattern: p.breath };
    if (q3 === 'sort') return { tool: 'worry', pattern: p.breath };
    if (q3 === 'ground') return { tool: 'grounding', pattern: p.breath };
    if (q3 === 'talk') return { tool: 'talk', pattern: p.breath };
    return { tool: p.tool, pattern: p.breath };
  }

  function toolTitle(rec) {
    if (rec.tool === 'breath') {
      var pt = PATTERNS[rec.pattern];
      return '지금은 숨부터 고르게 — ' + pt.name + ' ' + pt.nums + '.';
    }
    if (rec.tool === 'grounding') return '지금은 눈앞의 감각부터 세어 보기 — 5-4-3-2-1.';
    if (rec.tool === 'worry') return '지금은 걱정을 꺼내 적어 두기 — 다룰 것과 내려놓을 것.';
    return '지금은 이야기를 들어 줄 곳에 닿아 보기 — 109 상담전화.';
  }

  function recLine(rec) {
    if (rec.tool === 'breath') {
      var pt = PATTERNS[rec.pattern];
      return '추천 호흡은 ‘' + pt.name + ' ' + pt.nums + '’이에요. 원을 따라 1분만 숨을 고르고 와요.';
    }
    if (rec.tool === 'grounding') return '앞으로 3분, 5-4-3-2-1 그라운딩으로 눈앞의 감각을 하나씩 세어 봐요.';
    if (rec.tool === 'worry') return '머릿속 걱정을 한 줄씩 적고, ‘다룰 수 있는 것’과 ‘지금은 내려놓을 것’으로 나눠 봐요.';
    return '109 자살예방 상담전화는 24시간 무료로 이야기를 들어요. 지금 마음을 말해도 괜찮아요.';
  }

  var TOOL_LABEL = { breath: '호흡 가이드', grounding: '5-4-3-2-1 그라운딩', worry: '걱정 메모', talk: '109 상담전화' };

  function ctaHTML(rec) {
    if (rec.tool === 'breath') {
      var pt = PATTERNS[rec.pattern];
      return '<button class="btn primary" type="button" data-goto="breath" data-pattern="' + rec.pattern + '">호흡 시작하기 · ' + esc(pt.name) + ' ' + esc(pt.nums) + '</button>';
    }
    if (rec.tool === 'grounding') {
      return '<button class="btn primary" type="button" data-goto="grounding">그라운딩 해보기</button>';
    }
    if (rec.tool === 'worry') {
      return '<button class="btn primary" type="button" data-goto="worry">걱정 적어두기</button>';
    }
    return '<a class="btn primary" href="tel:109">109 상담전화 연결</a>' +
      '<button class="btn" type="button" data-goto="breath" data-pattern="' + rec.pattern + '">호흡으로 가라앉히기</button>';
  }

  function altHTML(rec) {
    var out = '';
    ['breath', 'grounding', 'worry'].forEach(function (t) {
      if (t === rec.tool) return;
      if (t === 'breath') {
        out += '<button class="btn ghost small" type="button" data-goto="breath" data-pattern="' + rec.pattern + '">' + esc(TOOL_LABEL.breath) + '</button>';
      } else {
        out += '<button class="btn ghost small" type="button" data-goto="' + t + '">' + esc(TOOL_LABEL[t]) + '</button>';
      }
    });
    return out;
  }

  function resultHTML(q1, q2, q3) {
    var p = PROFILES[q1];
    var rec = recommend(q1, q3);
    var title = (rec.tool === p.tool) ? p.title : toolTitle(rec);
    var h = '';
    h += '<article class="result" data-q1="' + esc(q1) + '" data-q2="' + esc(q2) + '" data-q3="' + esc(q3) + '" data-rec="' + rec.tool + '" data-pattern="' + rec.pattern + '">';
    h += '<p class="r-echo">' + esc(p.echo) + '</p>';
    h += '<h3 class="r-title">' + esc(title) + '</h3>';
    h += '<p class="r-emp">' + esc(p.empathy) + '</p>';
    h += '<p class="r-q3">' + esc(Q3[q3] || '') + '</p>';
    h += '<div class="r-do"><p class="r-do-t">지금 해볼 수 있는 것</p><ul>';
    h += '<li>' + esc(p.tips[0]) + '</li>';
    h += '<li>' + esc(p.tips[1]) + '</li>';
    h += '<li>' + esc(recLine(rec)) + '</li>';
    h += '</ul></div>';
    if (q2 === 'days') {
      h += '<p class="r-warn">며칠째 이어지고 있다면, 혼자 버티지 않아도 돼요. <a href="tel:109">109 자살예방 상담전화</a>(24시간 무료)로 이야기를 나눠 봐요.</p>';
    } else if (q2 === 'weeks') {
      h += '<p class="r-warn">몇 주째 이어지고 있고 일상이 힘들다면, 정신건강의학과·정신건강복지센터 같은 전문가와 이야기해 보는 것을 권해요. <a href="tel:109">109 자살예방 상담전화</a>(24시간·무료)에서도 함께 방향을 찾아 줘요.</p>';
    }
    h += '<div class="r-ctas">' + ctaHTML(rec) + '</div>';
    h += '<div class="r-alt">' + altHTML(rec) + '</div>';
    h += '</article>';
    return h;
  }

  function botMsg(text) {
    return '<div class="msg bot"><span class="who">숨틈</span>' + esc(text) + '</div>';
  }
  function userMsg(text) {
    return '<div class="msg user">' + esc(text) + '</div>';
  }

  var REC_SHORT = { breath: '호흡', grounding: '그라운딩', worry: '걱정 메모', talk: '109 상담전화' };

  function renderLastLine() {
    var el = $('checkinLast');
    if (!lastCheckin || !PROFILES[lastCheckin.q1]) {
      el.hidden = true; el.textContent = ''; return;
    }
    var d = new Date(lastCheckin.at || Date.now());
    var when = (d.getMonth() + 1) + '월 ' + d.getDate() + '일';
    var recTxt = REC_SHORT[lastCheckin.rec] || '';
    if (lastCheckin.rec === 'breath' && PATTERNS[lastCheckin.pattern]) {
      recTxt = PATTERNS[lastCheckin.pattern].name + ' ' + PATTERNS[lastCheckin.pattern].nums;
    }
    el.textContent = '지난 체크인 · ' + when + ' — ' + PROFILES[lastCheckin.q1].label + ' · 추천: ' + recTxt;
    el.hidden = false;
  }

  function renderCheckin() {
    var h = [];
    h.push(botMsg(CHECKIN.q1.bot));
    if (ck.q1) h.push(userMsg(optLabel('q1', ck.q1)));
    if (ck.stage >= 1) h.push(botMsg(CHECKIN.q2.bot));
    if (ck.q2) h.push(userMsg(optLabel('q2', ck.q2)));
    if (ck.stage >= 2) h.push(botMsg(CHECKIN.q3.bot));
    if (ck.q3) {
      h.push(userMsg(optLabel('q3', ck.q3)));
      h.push(botMsg('고마워요. 지금 마음을 이렇게 정리해 봤어요. 아래 안내 중 지금 마음에 닿는 것부터 해 봐요.'));
      h.push(resultHTML(ck.q1, ck.q2, ck.q3));
    }
    $('chat').innerHTML = h.join('');

    var box = $('checkinOpts');
    var qkey = ck.stage === 0 ? 'q1' : (ck.stage === 1 ? 'q2' : (ck.stage === 2 ? 'q3' : ''));
    if (qkey) {
      box.innerHTML = CHECKIN[qkey].options.map(function (o) {
        return '<button class="opt" type="button" data-qkey="' + qkey + '" data-val="' + esc(o.v) + '">' +
          '<span class="opt-txt"><span class="opt-t">' + esc(o.t) + '</span><span class="opt-s">' + esc(o.s) + '</span></span>' +
          '<span class="opt-arrow" aria-hidden="true">→</span></button>';
      }).join('');
      box.hidden = false;
    } else {
      box.innerHTML = '';
      box.hidden = true;
    }
    $('checkinRestart').hidden = (ck.stage === 0);
    renderLastLine();
  }

  $('checkinOpts').addEventListener('click', function (e) {
    var b = e.target.closest('.opt');
    if (!b) return;
    var qkey = b.getAttribute('data-qkey');
    var v = b.getAttribute('data-val');
    if (qkey === 'q1' && ck.stage === 0) {
      ck.q1 = v; ck.stage = 1;
    } else if (qkey === 'q2' && ck.stage === 1) {
      ck.q2 = v; ck.stage = 2;
    } else if (qkey === 'q3' && ck.stage === 2) {
      ck.q3 = v; ck.stage = 3;
      var rec = recommend(ck.q1, ck.q3);
      lastCheckin = { at: Date.now(), q1: ck.q1, q2: ck.q2, q3: ck.q3, rec: rec.tool, pattern: rec.pattern };
      writeJSON(KEYS.checkin, lastCheckin);
    } else {
      return;
    }
    renderCheckin();
    var res = document.querySelector('.result');
    if (res && res.scrollIntoView) {
      try { res.scrollIntoView({ block: 'nearest' }); } catch (err) {}
    }
  });

  $('checkinRestart').addEventListener('click', function () {
    ck = { stage: 0, q1: null, q2: null, q3: null };
    renderCheckin();
    try { window.scrollTo(0, 0); } catch (e) {}
  });

  /* ================= 02 호흡 가이드 ================= */
  var RING_C = 2 * Math.PI * 132;
  var breath = { running: false, finished: false, elapsed: 0, lastTs: 0, raf: 0, lastIdx: -1, lastCycle: -1, lastPhaseText: '' };
  var audioCtx = null;

  function patPhases() { return PATTERNS[settings.pattern].phases; }
  function cycleMs() {
    return patPhases().reduce(function (a, p) { return a + p.s * 1000; }, 0);
  }
  function totalMs() { return settings.minutes * 60 * 1000; }
  function fmtRemain(ms) {
    var s = Math.max(0, Math.ceil(ms / 1000));
    var m = Math.floor(s / 60);
    s = s % 60;
    return m + ':' + (s < 10 ? '0' + s : s);
  }
  function patternLine() {
    var pt = PATTERNS[settings.pattern];
    return pt.name + ' · ' + pt.nums;
  }

  function setIdleCenter() {
    $('breathPhase').textContent = '준비됐어요';
    $('breathCount').textContent = '—';
    $('breathSub').textContent = '시작을 누르면 안내가 따라와요';
    $('breathCycle').textContent = '호흡 0회';
    $('breathRemain').textContent = '남은 시간 ' + fmtRemain(totalMs());
    $('ringFg').style.strokeDashoffset = String(RING_C);
    $('breathOrb').style.transform = 'scale(.72)';
  }

  function renderBreathSettings() {
    var i;
    var patts = document.querySelectorAll('.patt');
    for (i = 0; i < patts.length; i++) {
      patts[i].setAttribute('aria-pressed', String(patts[i].getAttribute('data-pattern') === settings.pattern));
    }
    var durs = document.querySelectorAll('.dur');
    for (i = 0; i < durs.length; i++) {
      durs[i].setAttribute('aria-pressed', String(parseInt(durs[i].getAttribute('data-min'), 10) === settings.minutes));
    }
    $('tglSound').setAttribute('aria-pressed', String(settings.sound));
    $('tglSoundState').textContent = settings.sound ? '켜짐' : '꺼짐';
    $('tglVibe').setAttribute('aria-pressed', String(settings.vibrate));
    $('tglVibeState').textContent = settings.vibrate ? '켜짐' : '꺼짐';
    $('patternNote').textContent = PATTERNS[settings.pattern].note;
    $('ringFg').style.strokeDasharray = RING_C + ' ' + RING_C;
    if (!breath.running && !breath.finished) setIdleCenter();
  }

  function ensureAudio() {
    try {
      var Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return;
      if (!audioCtx) audioCtx = new Ctx();
      if (audioCtx.state === 'suspended' && audioCtx.resume) audioCtx.resume();
    } catch (e) {}
  }

  function chime(kind) {
    if (!audioCtx) return;
    try {
      var o = audioCtx.createOscillator();
      var g = audioCtx.createGain();
      o.type = 'sine';
      o.frequency.value = kind === 'in' ? 392 : kind === 'out' ? 294 : (kind === 'done' ? 523 : 330);
      var now = audioCtx.currentTime;
      g.gain.setValueAtTime(0.0001, now);
      g.gain.exponentialRampToValueAtTime(0.05, now + 0.05);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.55);
      o.connect(g);
      g.connect(audioCtx.destination);
      o.start(now);
      o.stop(now + 0.6);
    } catch (e) {}
  }

  function cue(kind) {
    if (settings.sound) chime(kind);
    if (settings.vibrate) {
      try { if (navigator.vibrate) navigator.vibrate(kind === 'in' ? 30 : 45); } catch (e) {}
    }
  }

  function startBreath() {
    if (breath.running) return;
    if (breath.finished) { breath.finished = false; breath.elapsed = 0; }
    breath.running = true;
    breath.lastTs = 0;
    breath.lastIdx = -1;
    breath.lastCycle = -1;
    breath.lastPhaseText = '';
    $('breathStart').hidden = true;
    $('breathPause').hidden = false;
    $('breathPause').textContent = '일시정지';
    $('breathReset').hidden = false;
    $('breathSub').textContent = patternLine();
    cancelAnimationFrame(breath.raf);
    breath.raf = requestAnimationFrame(tickBreath);
  }

  function pauseBreath() {
    if (!breath.running) return;
    breath.running = false;
    cancelAnimationFrame(breath.raf);
    $('breathPause').textContent = '이어서';
    $('breathSub').textContent = '잠깐 멈췄어요 — 이어서 눌러 주세요';
  }

  function resumeBreath() {
    if (breath.running || breath.finished) return;
    breath.running = true;
    breath.lastTs = 0;
    $('breathPause').textContent = '일시정지';
    $('breathSub').textContent = patternLine();
    cancelAnimationFrame(breath.raf);
    breath.raf = requestAnimationFrame(tickBreath);
  }

  function resetBreath() {
    breath.running = false;
    breath.finished = false;
    breath.elapsed = 0;
    breath.lastIdx = -1;
    breath.lastCycle = -1;
    breath.lastPhaseText = '';
    cancelAnimationFrame(breath.raf);
    $('breathStart').hidden = false;
    $('breathStart').textContent = '시작';
    $('breathPause').hidden = true;
    $('breathPause').textContent = '일시정지';
    $('breathReset').hidden = true;
    setIdleCenter();
  }

  function finishBreath() {
    breath.running = false;
    breath.finished = true;
    breath.elapsed = totalMs();
    cancelAnimationFrame(breath.raf);
    $('ringFg').style.strokeDashoffset = '0';
    $('breathOrb').style.transform = 'scale(.72)';
    $('breathPhase').textContent = '잘 하셨어요';
    $('breathCount').textContent = '✓';
    $('breathSub').textContent = settings.minutes + '분 호흡을 마쳤어요. 수고했어요.';
    $('breathRemain').textContent = '남은 시간 0:00';
    $('breathCycle').textContent = '호흡 ' + Math.floor(breath.elapsed / cycleMs()) + '회';
    $('breathPause').hidden = true;
    $('breathStart').hidden = false;
    $('breathStart').textContent = '한 번 더 하기';
    $('breathReset').hidden = false;
    breath.lastPhaseText = '';
    cue('done');
  }

  function tickBreath(now) {
    if (!breath.running) return;
    if (!breath.lastTs) breath.lastTs = now;
    var dt = Math.min(now - breath.lastTs, 300);
    breath.lastTs = now;
    breath.elapsed += dt;
    var total = totalMs();
    if (breath.elapsed >= total) { finishBreath(); return; }

    var phases = patPhases();
    var cyc = cycleMs();
    var cycleIdx = Math.floor(breath.elapsed / cyc);
    var t = breath.elapsed - cycleIdx * cyc;
    var acc = 0, idx = 0, phaseT = 0;
    for (var i = 0; i < phases.length; i++) {
      var d = phases[i].s * 1000;
      if (t < acc + d) { idx = i; phaseT = t - acc; break; }
      acc += d;
      idx = i;
    }
    var ph = phases[idx];
    var pDur = ph.s * 1000;
    var pProg = Math.min(1, phaseT / pDur);

    $('ringFg').style.strokeDashoffset = String(RING_C * (1 - pProg));

    var scale;
    if (ph.k === 'in') scale = 0.72 + 0.28 * pProg;
    else if (ph.k === 'hold_in') scale = 1;
    else if (ph.k === 'out') scale = 1 - 0.28 * pProg;
    else scale = 0.72;
    $('breathOrb').style.transform = 'scale(' + scale.toFixed(3) + ')';

    var label = PHASE_LABEL[ph.k];
    if (label !== breath.lastPhaseText) {
      $('breathPhase').textContent = label;
      breath.lastPhaseText = label;
    }
    $('breathCount').textContent = String(Math.max(1, Math.ceil((pDur - phaseT) / 1000)));
    $('breathCycle').textContent = '호흡 ' + (cycleIdx + 1) + '회';
    $('breathRemain').textContent = '남은 시간 ' + fmtRemain(total - breath.elapsed);

    if (idx !== breath.lastIdx || cycleIdx !== breath.lastCycle) {
      breath.lastIdx = idx;
      breath.lastCycle = cycleIdx;
      cue(ph.k);
    }
    breath.raf = requestAnimationFrame(tickBreath);
  }

  function setPattern(p) {
    if (!PATTERNS[p]) return;
    if (breath.running || breath.finished) resetBreath();
    settings.pattern = p;
    writeJSON(KEYS.settings, settings);
    renderBreathSettings();
  }
  function setMinutes(m) {
    if ([1, 2, 3].indexOf(m) === -1) return;
    if (breath.running || breath.finished) resetBreath();
    settings.minutes = m;
    writeJSON(KEYS.settings, settings);
    renderBreathSettings();
  }

  $('patternBar').addEventListener('click', function (e) {
    var b = e.target.closest('.patt');
    if (b) setPattern(b.getAttribute('data-pattern'));
  });
  $('durBar').addEventListener('click', function (e) {
    var b = e.target.closest('.dur');
    if (b) setMinutes(parseInt(b.getAttribute('data-min'), 10));
  });
  $('breathStart').addEventListener('click', startBreath);
  $('breathPause').addEventListener('click', function () {
    if (breath.running) pauseBreath(); else resumeBreath();
  });
  $('breathReset').addEventListener('click', resetBreath);

  $('tglSound').addEventListener('click', function () {
    settings.sound = !settings.sound;
    writeJSON(KEYS.settings, settings);
    if (settings.sound) ensureAudio();
    renderBreathSettings();
  });
  $('tglVibe').addEventListener('click', function () {
    settings.vibrate = !settings.vibrate;
    writeJSON(KEYS.settings, settings);
    if (settings.vibrate) {
      try { if (navigator.vibrate) navigator.vibrate(30); } catch (e) {}
    }
    renderBreathSettings();
  });

  /* ================= 03 그라운딩 ================= */
  var GROUND = [
    { id: 'see', label: '보이는 것', n: 5, hint: '눈에 들어오는 것 다섯 가지', ph: ['예: 창문', '예: 머그컵', '예: 손등', '예: 벽의 그림자', '예: 초록색 물건'] },
    { id: 'touch', label: '만져지는 것', n: 4, hint: '손에 닿는 감촉이나 온도 네 가지', ph: ['예: 바지 감촉', '예: 의자 등받이', '예: 발바닥의 바닥', '예: 종이의 질감'] },
    { id: 'hear', label: '들리는 것', n: 3, hint: '지금 귀에 들어오는 소리 세 가지', ph: ['예: 냉장고 소리', '예: 바깥 바람', '예: 내 호흡 소리'] },
    { id: 'smell', label: '냄새', n: 2, hint: '맡을 수 있는 냄새 두 가지 (기억나는 냄새도 좋아요)', ph: ['예: 커피 향', '예: 빨래 냄새'] },
    { id: 'taste', label: '맛', n: 1, hint: '입안에 남은 맛 한 가지', ph: ['예: 물맛'] }
  ];
  var GROUND_TOTAL = GROUND.reduce(function (a, c) { return a + c.n; }, 0);

  function renderGrounding() {
    var h = '';
    GROUND.forEach(function (cat) {
      h += '<section class="gcat" data-gcat="' + cat.id + '">';
      h += '<h2 class="gcat-h"><span class="gct">' + esc(cat.label) + '</span><span class="gcn">' + cat.n + '가지</span></h2>';
      h += '<p class="gcat-p">' + esc(cat.hint) + '</p><div>';
      for (var i = 1; i <= cat.n; i++) {
        var id = cat.id + '-' + i;
        var on = !!ground.checks[id];
        var txt = ground.texts[id] || '';
        h += '<div class="grow' + (on ? ' on' : '') + '" data-grow="' + id + '">';
        h += '<button class="gchk" type="button" data-gid="' + id + '" aria-pressed="' + on + '" aria-label="' + esc(cat.label) + ' ' + i + '번 체크"><span class="gbox" aria-hidden="true">' + IC_CHECK + '</span></button>';
        h += '<span class="gnum" aria-hidden="true">' + i + '</span>';
        h += '<input class="gin" type="text" data-gtext="' + id + '" value="' + esc(txt) + '" placeholder="' + esc(cat.ph[i - 1]) + '" maxlength="30" autocomplete="off" aria-label="' + esc(cat.label) + ' ' + i + '번 내용 (선택)">';
        h += '</div>';
      }
      h += '</div></section>';
    });
    $('groundList').innerHTML = h;
    updateGroundProgress();
  }

  function countGrounding() {
    var n = 0;
    GROUND.forEach(function (cat) {
      for (var i = 1; i <= cat.n; i++) if (ground.checks[cat.id + '-' + i]) n++;
    });
    return n;
  }

  function updateGroundProgress() {
    var n = countGrounding();
    $('groundCount').textContent = n + ' / ' + GROUND_TOTAL;
    $('groundBarFill').style.width = Math.round(n / GROUND_TOTAL * 100) + '%';
    $('groundBar').setAttribute('aria-valuenow', String(n));
    $('groundDone').hidden = (n !== GROUND_TOTAL);
    return n;
  }

  function saveGround() { writeJSON(KEYS.grounding, ground); }

  function clearGrounding() {
    ground = { checks: {}, texts: {} };
    saveGround();
    renderGrounding();
  }

  $('groundList').addEventListener('click', function (e) {
    var b = e.target.closest('.gchk');
    if (!b) return;
    var id = b.getAttribute('data-gid');
    var on = !ground.checks[id];
    if (on) ground.checks[id] = true; else delete ground.checks[id];
    b.setAttribute('aria-pressed', String(on));
    var row = b.closest('.grow');
    if (row) row.classList.toggle('on', on);
    saveGround();
    var n = updateGroundProgress();
    if (n === GROUND_TOTAL) {
      try { $('groundDone').scrollIntoView({ block: 'nearest' }); } catch (err) {}
    }
  });

  $('groundList').addEventListener('input', function (e) {
    var inp = e.target.closest('.gin');
    if (!inp) return;
    var id = inp.getAttribute('data-gtext');
    var v = inp.value.slice(0, 30);
    if (v) ground.texts[id] = v; else delete ground.texts[id];
    saveGround();
  });

  $('groundReset').addEventListener('click', clearGrounding);
  $('groundAgain').addEventListener('click', clearGrounding);

  /* ================= 04 걱정 메모 ================= */
  var WORRY_EMPTY = {
    open: '아직 적어 둔 걱정이 없어요. 위에 한 줄 적어 보세요.',
    control: '여기로 옮긴 걱정이 아직 없어요.',
    release: '여기로 옮긴 걱정이 아직 없어요.'
  };

  function saveWorries() { writeJSON(KEYS.worry, worries); }

  function fmtWhen(ts) {
    if (!ts) return '';
    var d = new Date(ts);
    var now = new Date();
    var same = d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth() && d.getDate() === now.getDate();
    var hh = d.getHours();
    var mm = d.getMinutes();
    var t = (hh < 10 ? '0' + hh : hh) + ':' + (mm < 10 ? '0' + mm : mm);
    if (same) return '오늘 ' + t;
    return (d.getMonth() + 1) + '월 ' + d.getDate() + '일 ' + t;
  }

  var worryErrTimer = 0;
  function showWorryErr(msg) {
    var el = $('worryErr');
    el.textContent = msg;
    el.hidden = false;
    clearTimeout(worryErrTimer);
    worryErrTimer = setTimeout(function () { el.hidden = true; }, 4000);
  }

  function updateWorryCount() {
    $('worryCount').textContent = $('worryInput').value.length + ' / 200';
  }

  function findWorry(id) {
    for (var i = 0; i < worries.length; i++) if (worries[i].id === id) return worries[i];
    return null;
  }

  function worryItemHTML(w) {
    var h = '<div class="witem" data-wid="' + esc(w.id) + '">';
    h += '<p class="wtext">' + esc(w.text) + '</p>';
    h += '<div class="wmeta">';
    h += '<span class="wtime">' + esc(fmtWhen(w.at)) + '</span>';
    h += '<button class="wact" type="button" data-wact="control" data-wid="' + esc(w.id) + '" aria-pressed="' + (w.group === 'control') + '">통제 가능</button>';
    h += '<button class="wact" type="button" data-wact="release" data-wid="' + esc(w.id) + '" aria-pressed="' + (w.group === 'release') + '">내려놓기</button>';
    h += '<button class="wdel" type="button" data-wdel="' + esc(w.id) + '" aria-label="이 걱정 비우기">비우기</button>';
    h += '</div></div>';
    return h;
  }

  function renderWorry() {
    ['open', 'control', 'release'].forEach(function (gr) {
      var items = worries.filter(function (w) { return w.group === gr; });
      $('wcount-' + gr).textContent = String(items.length);
      var box = $('wlist-' + gr);
      if (!items.length) {
        box.innerHTML = '<p class="wempty">' + esc(WORRY_EMPTY[gr]) + '</p>';
        return;
      }
      box.innerHTML = items.map(worryItemHTML).join('');
    });
    $('worryClear').hidden = (worries.length === 0);
    if (!worries.length) $('worryConfirm').hidden = true;
  }

  function addWorry() {
    var ta = $('worryInput');
    var text = ta.value.replace(/\s+/g, ' ').trim();
    if (!text) { showWorryErr('걱정을 한 줄 적어 주세요.'); return; }
    if (text.length > 200) text = text.slice(0, 200);
    worries.unshift({ id: uid(), text: text, group: 'open', at: Date.now() });
    saveWorries();
    ta.value = '';
    updateWorryCount();
    $('worryErr').hidden = true;
    renderWorry();
    try { ta.focus(); } catch (e) {}
  }

  $('worryInput').addEventListener('input', function () {
    updateWorryCount();
    $('worryErr').hidden = true;
  });
  $('worryInput').addEventListener('keydown', function (e) {
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
      e.preventDefault();
      addWorry();
    }
  });

  $('panel-worry').addEventListener('click', function (e) {
    var act = e.target.closest('[data-wact]');
    if (act) {
      var id = act.getAttribute('data-wid');
      var to = act.getAttribute('data-wact');
      var w = findWorry(id);
      if (!w) return;
      w.group = (w.group === to) ? 'open' : to;
      saveWorries();
      renderWorry();
      return;
    }
    var del = e.target.closest('[data-wdel]');
    if (del) {
      var did = del.getAttribute('data-wdel');
      worries = worries.filter(function (x) { return x.id !== did; });
      saveWorries();
      renderWorry();
      return;
    }
    if (e.target.closest('#worryAdd')) { addWorry(); return; }
    if (e.target.closest('#worryClear')) { $('worryConfirm').hidden = false; return; }
    if (e.target.closest('#worryClearNo')) { $('worryConfirm').hidden = true; return; }
    if (e.target.closest('#worryClearYes')) {
      worries = [];
      saveWorries();
      $('worryConfirm').hidden = true;
      renderWorry();
    }
  });

  /* ================= 전체 삭제 ================= */
  function wipeAllData() {
    var keys = [];
    try {
      for (var i = 0; i < localStorage.length; i++) {
        var k = localStorage.key(i);
        if (k && k.indexOf(PREFIX) === 0) keys.push(k);
      }
    } catch (e) {}
    keys.forEach(function (k) { try { localStorage.removeItem(k); } catch (e) {} });
  }

  $('wipeAll').addEventListener('click', function () {
    $('wipeConfirm').hidden = false;
    $('wipeAll').hidden = true;
  });
  $('wipeNo').addEventListener('click', function () {
    $('wipeConfirm').hidden = true;
    $('wipeAll').hidden = false;
  });
  $('wipeYes').addEventListener('click', function () {
    wipeAllData();
    try { location.reload(); } catch (e) {}
  });

  /* ================= 공통 이동 (결과 → 도구) ================= */
  document.addEventListener('click', function (e) {
    var g = e.target.closest('[data-goto]');
    if (!g) return;
    var target = g.getAttribute('data-goto');
    var patt = g.getAttribute('data-pattern');
    if (target === 'breath' && patt && PATTERNS[patt]) setPattern(patt);
    setMode(target);
  });

  $('modeNav').addEventListener('click', function (e) {
    var b = e.target.closest('.mode');
    if (b) setMode(b.getAttribute('data-mode'));
  });

  $('welcomeStart').addEventListener('click', function () {
    lsSet(KEYS.visited, '1');
    enterApp(hashMode() || 'checkin');
  });

  /* ================= 초기화 ================= */
  function init() {
    renderGrounding();
    renderWorry();
    renderCheckin();
    updateWorryCount();
    renderBreathSettings();

    if (lsGet(KEYS.visited) === '1') enterApp(hashMode() || 'checkin');
    else {
      $('welcome').hidden = false;
      $('app').hidden = true;
    }
  }

  /* 테스트·디버그용 읽기 전용 상태 */
  window.Sumteum = {
    version: '1.0.0',
    getState: function () {
      return {
        mode: mode,
        checkin: { stage: ck.stage, q1: ck.q1, q2: ck.q2, q3: ck.q3 },
        breath: {
          pattern: settings.pattern, minutes: settings.minutes,
          running: breath.running, finished: breath.finished,
          elapsed: Math.round(breath.elapsed),
          sound: !!settings.sound, vibrate: !!settings.vibrate,
          phase: ($('breathPhase') || {}).textContent || ''
        },
        grounding: countGrounding(),
        worries: worries.length
      };
    }
  };

  if ('serviceWorker' in navigator) {
    window.addEventListener('load', function () {
      try { navigator.serviceWorker.register('./sw.js').catch(function () {}); } catch (e) {}
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
