(function () {

  // 사이트 내 카테고리/목록 페이지 경로 목록
  var CATEGORY_PATHS = [
    '/indoor.html', '/outdoor.html',
    '/small-group.html', '/large-group.html',
    '/ages-young.html', '/ages-older.html',
    '/adult.html', '/all-games.html',
    '/guide-by-age.html', '/guide-by-situation.html',
    '/index.html', '/'
  ];

  // referrer가 없거나 외부에서 직접 접속했을 때 이동할 기본 목록
  var FALLBACK_URL = '/all-games.html';

  function isGamePage() {
    return window.location.pathname.indexOf('/games/') !== -1;
  }

  // 같은 사이트의 카테고리 페이지에서 왔으면 그 URL 반환, 아니면 null
  function getCategoryReferrer() {
    var ref = document.referrer;
    if (!ref) return null;
    try {
      var refUrl = new URL(ref);
      if (refUrl.hostname !== window.location.hostname) return null;
      var path = refUrl.pathname;
      for (var i = 0; i < CATEGORY_PATHS.length; i++) {
        if (path === CATEGORY_PATHS[i] || path.endsWith(CATEGORY_PATHS[i])) {
          return ref;
        }
      }
      return null;
    } catch (e) {
      return null;
    }
  }

  // 이동할 목록에 맞는 버튼 글자 (글자와 실제로 가는 곳을 맞추기 위해)
  var BACK_LABELS = {
    '/indoor.html': '← 실내 레크 목록으로',
    '/outdoor.html': '← 야외 레크 목록으로',
    '/small-group.html': '← 소그룹 레크 목록으로',
    '/large-group.html': '← 대규모 레크 목록으로',
    '/ages-young.html': '← 유아 레크 목록으로',
    '/ages-older.html': '← 초등 고학년 레크 목록으로',
    '/adult.html': '← 성인 레크 목록으로',
    '/all-games.html': '← 전체 게임 목록으로',
    '/guide-by-age.html': '← 연령별 가이드로',
    '/guide-by-situation.html': '← 상황별 가이드로',
    '/index.html': '← 홈으로',
    '/': '← 홈으로'
  };

  // 게임 페이지의 모든 .back-btn href를 동적으로 결정
  // addBottomBackBtn() 보다 반드시 먼저 실행되어야 한다.
  function applyBackUrl() {
    if (!isGamePage()) return;
    var dest = getCategoryReferrer() || FALLBACK_URL;
    var backBtns = document.querySelectorAll('a.back-btn');
    var label = BACK_LABELS[new URL(dest, window.location.href).pathname];
    for (var i = 0; i < backBtns.length; i++) {
      // "방탈출 메인으로"처럼 정해진 게임 페이지로 가는 버튼은 그대로 둔다
      if (backBtns[i].getAttribute('href') === 'escape-mission.html') continue;
      backBtns[i].setAttribute('href', dest);
      if (label) backBtns[i].textContent = label;
    }
  }

  function addBottomBackBtn() {
    var topBtn = document.querySelector('.back-btn');
    var footer = document.querySelector('footer');
    if (!topBtn || !footer) return;

    var label = isGamePage() ? '← 목록으로 돌아가기' : '← 홈으로 돌아가기';
    if (topBtn.getAttribute('href') === 'escape-mission.html') label = topBtn.textContent;

    var wrapper = document.createElement('div');
    wrapper.className = 'bottom-back-nav';

    var btn = document.createElement('a');
    // applyBackUrl()이 먼저 실행됐으므로 이미 올바른 URL이 들어 있다.
    btn.href = topBtn.getAttribute('href');
    btn.className = 'back-btn bottom-back-btn';
    if (topBtn.style.color) btn.style.color = topBtn.style.color;
    btn.textContent = label;

    wrapper.appendChild(btn);
    footer.parentNode.insertBefore(wrapper, footer);
  }

  function addScrollTopBtn() {
    var btn = document.createElement('button');
    btn.id = 'scrollTopBtn';
    btn.setAttribute('aria-label', '맨 위로 이동');
    btn.textContent = '↑';
    btn.addEventListener('click', function () {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
    document.body.appendChild(btn);

    window.addEventListener('scroll', function () {
      if (window.pageYOffset > 200) {
        btn.classList.add('visible');
      } else {
        btn.classList.remove('visible');
      }
    }, { passive: true });
  }

  function shuffleArray(arr) {
    var a = arr.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var tmp = a[i]; a[i] = a[j]; a[j] = tmp;
    }
    return a;
  }

  function getRecommended(currentGame, count) {
    var others = window.gamesData.filter(function(g) { return g.id !== currentGame.id; });
    var ct = currentGame.tags;

    function hasOverlap(g) {
      var t = g.tags;
      var cl = [].concat(ct.location || []);
      var gl = [].concat(t.location || []);
      if (cl.some(function(l) { return gl.indexOf(l) !== -1 || l === 'both' || gl.indexOf('both') !== -1; })) return true;
      var cs = [].concat(ct.groupSize || []);
      var gs = [].concat(t.groupSize || []);
      if (cs.some(function(s) { return gs.indexOf(s) !== -1; })) return true;
      var ca = [].concat(ct.ageGroup || []);
      var ga = [].concat(t.ageGroup || []);
      if (ca.some(function(a) { return ga.indexOf(a) !== -1; })) return true;
      return false;
    }

    // 나이대가 맞는 게임만 먼저 고른다 (유아 게임 아래에 성인 게임이 나오지 않게)
    function fits(g) {
      var ca = [].concat(ct.ageGroup || []);
      var ga = [].concat(g.tags.ageGroup || []);
      return hasOverlap(g) && ca.some(function(a) { return ga.indexOf(a) !== -1; });
    }

    var similar = shuffleArray(others.filter(fits));
    var rest = shuffleArray(others.filter(function(g) { return !fits(g); }));
    return similar.concat(rest).slice(0, count);
  }

  function renderRecommendedCard(g) {
    return '<a href="/' + g.url + '" class="game-card">' +
      '<span class="game-emoji">' + g.emoji + '</span>' +
      '<h3>' + g.title + '</h3>' +
      '<p class="desc">' + g.description + '</p>' +
      '<div class="meta">' +
      '<span class="meta-badge">' + g.people + '</span>' +
      '<span class="meta-badge">' + g.time + '</span>' +
      '</div>' +
      '</a>';
  }

  function addRecommendedGames() {
    if (!isGamePage()) return;
    if (!window.gamesData) return;

    var match = window.location.pathname.match(/\/games\/([^\/]+)\.html$/);
    if (!match) return;
    var gameId = match[1];

    var currentGame = null;
    for (var i = 0; i < window.gamesData.length; i++) {
      if (window.gamesData[i].id === gameId) { currentGame = window.gamesData[i]; break; }
    }
    if (!currentGame) return;

    var recommended = getRecommended(currentGame, 4);
    if (recommended.length === 0) return;

    var cardsHtml = recommended.map(renderRecommendedCard).join('');

    var section = document.createElement('section');
    section.className = 'recommended-section';
    section.innerHTML =
      '<div class="recommended-inner">' +
      '<h2 class="recommended-title">🎲 이런 게임은 어때요?</h2>' +
      '<div class="game-grid">' + cardsHtml + '</div>' +
      '<div class="recommended-cta">' +
      '<a href="/all-games.html" class="recommended-all-btn">전체 게임 보기 →</a>' +
      '</div>' +
      '</div>';

    // bottom-back-nav가 이미 삽입돼 있으면 그 앞에, 없으면 footer 앞에 삽입
    var anchor = document.querySelector('.bottom-back-nav') || document.querySelector('footer');
    if (anchor) {
      anchor.parentNode.insertBefore(section, anchor);
    }
  }

  /* ── OG 태그 자동 주입 (게임 페이지 / JS-capable 크롤러용) ── */
  function addOGTags() {
    if (document.querySelector('meta[property="og:title"]')) return;
    var titleEl = document.querySelector('title');
    var descEl  = document.querySelector('meta[name="description"]');
    var ogTitle = titleEl ? titleEl.textContent.trim() : document.title;
    var ogDesc  = descEl  ? descEl.getAttribute('content') : '';
    var ogUrl   = window.location.href.replace(/\?.*$/, '').replace(/#.*$/, '');
    var ogImg   = 'https://recwhat.com/og-image.png';

    var tags = [
      { p: 'og:type',        c: 'website' },
      { p: 'og:site_name',   c: '레크 뭐하지?' },
      { p: 'og:title',       c: ogTitle },
      { p: 'og:description', c: ogDesc },
      { p: 'og:url',         c: ogUrl },
      { p: 'og:image',       c: ogImg },
      { p: 'og:locale',      c: 'ko_KR' },
      { n: 'twitter:card',        c: 'summary_large_image' },
      { n: 'twitter:title',       c: ogTitle },
      { n: 'twitter:description', c: ogDesc.slice(0, 120) },
      { n: 'twitter:image',       c: ogImg }
    ];
    tags.forEach(function(t) {
      var m = document.createElement('meta');
      if (t.p) m.setAttribute('property', t.p);
      if (t.n) m.setAttribute('name', t.n);
      m.setAttribute('content', t.c);
      document.head.appendChild(m);
    });
  }

  /* ── FAQ 섹션 + JSON-LD ── */
  // 같은 페이지의 안내 칸(인원·장소·소요시간·준비물)에 적힌 말을 그대로 읽는다.
  // 목록용 데이터와 표현이 조금씩 달라, 한 페이지에 두 값이 나오지 않게 하려는 것이다.
  function pageInfo(label) {
    var items = document.querySelectorAll('.info-item');
    for (var i = 0; i < items.length; i++) {
      var l = items[i].querySelector('.label');
      var v = items[i].querySelector('.value');
      if (l && v && l.textContent.trim() === label) {
        return v.innerHTML.replace(/<br\s*\/?>/g, ' / ').replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
      }
    }
    return '';
  }

  function prepText(prep) {
    var m = prep.match(/^(?:준비물 )?없음\s*(\([^)]*\))?$/);
    if (!m) return '준비물: ' + prep;
    return '준비물 없이 할 수 있어요.' + (m[1] ? ' ' + m[1] : '');
  }

  // '마피아 게임은', '초성퀴즈는'처럼 이름 뒤에 은/는을 맞춰 붙인다
  function topicName(title) {
    var name = title.replace(/\s*\([^)]*\)/g, '');
    var code = name.charCodeAt(name.length - 1) - 0xAC00;
    if (code < 0 || code > 11171 || /[요다]$/.test(name)) return "'" + name + "' 게임은";
    return name + (code % 28 ? '은' : '는');
  }

  function buildFaqItems(g) {
    var name = topicName(g.title);
    var people = pageInfo('인원') || g.people;
    var place = pageInfo('장소');
    var items = [
      { q: name + ' 몇 명이 하나요?', a: '인원: ' + people.replace(/명\+/g, '명 이상') },
      { q: name + ' 얼마나 걸리나요?', a: '소요 시간: ' + (pageInfo('소요시간') || g.time) + '. 인원과 진행 방식에 따라 달라질 수 있어요.' },
      { q: '준비물이 필요한가요?', a: prepText(pageInfo('준비물') || g.prep) }
    ];
    if (place) items.push({ q: '어디에서 하면 좋나요?', a: '장소: ' + place });
    return items;
  }

  function addFAQSection() {
    if (!isGamePage()) return;
    if (!window.gamesData) return;

    var match = window.location.pathname.match(/\/games\/([^\/]+)\.html$/);
    if (!match) return;
    var gameId = match[1];

    var g = null;
    for (var i = 0; i < window.gamesData.length; i++) {
      if (window.gamesData[i].id === gameId) { g = window.gamesData[i]; break; }
    }
    if (!g) return;

    var items = buildFaqItems(g);

    var html = '<section class="faq-section">' +
      '<h2>❓ 자주 묻는 질문</h2>' +
      '<div class="faq-list">' +
      items.map(function(item) {
        return '<div class="faq-item">' +
          '<div class="faq-q">Q. ' + item.q + '</div>' +
          '<div class="faq-a">A. ' + item.a + '</div>' +
          '</div>';
      }).join('') +
      '</div></section>';

    var section = document.createElement('div');
    section.innerHTML = html;
    var faqEl = section.firstChild;

    var anchor = document.querySelector('.bottom-back-nav') || document.querySelector('footer');
    if (anchor) anchor.parentNode.insertBefore(faqEl, anchor);

    /* JSON-LD */
    var ld = {
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      mainEntity: items.map(function(item) {
        return {
          '@type': 'Question',
          name: item.q,
          acceptedAnswer: { '@type': 'Answer', text: item.a }
        };
      })
    };
    var script = document.createElement('script');
    script.type = 'application/ld+json';
    script.textContent = JSON.stringify(ld);
    document.head.appendChild(script);
  }

  function onGamesDataLoaded() {
    addFAQSection();       // FAQ 먼저 삽입
    addRecommendedGames(); // FAQ 아래에 추천 섹션
  }

  function loadGamesDataThenRecommend() {
    if (!isGamePage()) return;
    if (window.gamesData) {
      onGamesDataLoaded();
      return;
    }
    var script = document.createElement('script');
    script.src = '/js/games-data.js';
    script.onload = onGamesDataLoaded;
    document.head.appendChild(script);
  }

  function init() {
    applyBackUrl();      // 반드시 addBottomBackBtn 전에 실행
    addBottomBackBtn();
    addScrollTopBtn();
    addOGTags();          // 게임 페이지 OG 태그 자동 주입
    loadGamesDataThenRecommend();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
