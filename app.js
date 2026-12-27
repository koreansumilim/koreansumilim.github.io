/* ==========================================================================
   koreansumilim.github.io 루트 포털 — 실시간 검색 · 언어/카테고리 필터
   - 이름 + 설명 + 태그 + 카테고리/언어 별칭으로 즉시 필터링
   - 외부 요청 없음 · 서버 없음
   ========================================================================== */
(function () {
  'use strict';

  var grid = document.getElementById('cardGrid');
  if (!grid) return;
  var cards = Array.prototype.slice.call(grid.querySelectorAll('.tool-card'));
  var search = document.getElementById('toolSearch');
  var clearBtn = document.getElementById('searchClear');
  var statusEl = document.getElementById('finderStatus');
  var emptyEl = document.getElementById('emptyState');
  var emptyReset = document.getElementById('emptyReset');
  var langChips = Array.prototype.slice.call(document.querySelectorAll('#langChips .f-chip'));
  var catChips = Array.prototype.slice.call(document.querySelectorAll('#catChips .f-chip'));

  var LANG_ALIAS = {
    ko: '한국어 korean 한국',
    en: 'english 영어 영문',
    ja: '日本語 japanese 日本 jp',
    zh: '简体中文 chinese 中文 中国 汉语',
    de: 'deutsch 독일어 독일 german',
    es: 'español 스페인어 스페인 spanish'
  };
  var CAT_ALIAS = {
    baby: '육아 돌봄 아기 육아·돌봄',
    tax: '세금 급여 세금·급여 급여명세서',
    housing: '주거 대출 부동산 주거·대출',
    seller: '셀러 소상공인 글로벌 판매자',
    other: '기타 생활'
  };

  function norm(s) {
    return String(s == null ? '' : s).toLowerCase().replace(/\s+/g, ' ').trim();
  }

  cards.forEach(function (card) {
    var h3 = card.querySelector('h3');
    var p = card.querySelector('p');
    var tag = card.querySelector('.tool-tag');
    var parts = [
      h3 ? h3.textContent : '',
      p ? p.textContent : '',
      tag ? tag.textContent : '',
      card.getAttribute('data-tags') || '',
      CAT_ALIAS[card.getAttribute('data-cat')] || '',
      LANG_ALIAS[card.getAttribute('data-lang')] || ''
    ];
    card._hay = norm(parts.join(' '));
    card._lang = card.getAttribute('data-lang') || 'ko';
    card._cat = card.getAttribute('data-cat') || 'other';
  });

  var state = { lang: 'all', cat: 'all', q: '' };

  function apply() {
    var tokens = norm(state.q).split(' ').filter(Boolean);
    var visible = 0;
    cards.forEach(function (card) {
      var langOk = state.lang === 'all' ||
        (state.lang === 'dees' ? (card._lang === 'de' || card._lang === 'es') : card._lang === state.lang);
      var catOk = state.cat === 'all' || card._cat === state.cat;
      var textOk = tokens.every(function (t) { return card._hay.indexOf(t) !== -1; });
      var show = langOk && catOk && textOk;
      card.classList.toggle('is-hidden', !show);
      card.setAttribute('aria-hidden', show ? 'false' : 'true');
      if (show) visible++;
    });
    var filtered = tokens.length > 0 || state.lang !== 'all' || state.cat !== 'all';
    statusEl.textContent = filtered
      ? '조건에 맞는 도구 ' + visible + '개 / 전체 ' + cards.length + '개'
      : '도구 ' + cards.length + '개';
    statusEl.classList.toggle('is-filtered', filtered);
    emptyEl.hidden = visible !== 0;
    clearBtn.hidden = state.q.length === 0;
    search.value = state.q;
  }

  function setLang(lang) {
    state.lang = lang;
    langChips.forEach(function (b) {
      var on = b.getAttribute('data-lang') === lang;
      b.classList.toggle('is-active', on);
      b.setAttribute('aria-pressed', String(on));
    });
    apply();
  }
  function setCat(cat) {
    state.cat = cat;
    catChips.forEach(function (b) {
      var on = b.getAttribute('data-cat') === cat;
      b.classList.toggle('is-active', on);
      b.setAttribute('aria-pressed', String(on));
    });
    apply();
  }
  function resetAll() {
    state.q = '';
    setLang('all');
    setCat('all');
  }

  langChips.forEach(function (b) {
    b.addEventListener('click', function () { setLang(b.getAttribute('data-lang')); });
  });
  catChips.forEach(function (b) {
    b.addEventListener('click', function () { setCat(b.getAttribute('data-cat')); });
  });
  search.addEventListener('input', function () {
    state.q = search.value;
    apply();
  });
  search.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') { state.q = ''; apply(); }
    if (e.key === 'Enter') {
      e.preventDefault();
      var first = cards.filter(function (c) { return !c.classList.contains('is-hidden'); })[0];
      if (first) first.focus();
    }
  });
  clearBtn.addEventListener('click', function () {
    state.q = '';
    apply();
    search.focus();
  });
  emptyReset.addEventListener('click', function () {
    resetAll();
    search.focus();
  });
  document.addEventListener('keydown', function (e) {
    if (e.key !== '/' || e.ctrlKey || e.metaKey || e.altKey) return;
    var tag = (document.activeElement && document.activeElement.tagName) || '';
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || document.activeElement.isContentEditable) return;
    e.preventDefault();
    search.focus();
  });

  apply();
})();
