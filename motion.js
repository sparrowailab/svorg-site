(function () {
  function init() {
    var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

    // 1. Mobile nav
    var hamb = document.querySelector('.hamb');
    var menu = document.getElementById('site-menu');
    if (hamb && menu) {
      hamb.addEventListener('click', function () {
        var open = menu.classList.toggle('open');
        hamb.setAttribute('aria-expanded', String(open));
      });
      menu.querySelectorAll('a').forEach(function (a) {
        a.addEventListener('click', function () {
          menu.classList.remove('open');
          hamb.setAttribute('aria-expanded', 'false');
        });
      });
    }

    // 2. Blur Fade (staggered reveal; safe on anchor jumps)
    var revealEls = Array.prototype.slice.call(document.querySelectorAll('[data-reveal]'));
    if (!reduceMotion && 'IntersectionObserver' in window && revealEls.length) {
      document.documentElement.classList.add('js-anim');
      function revealIfPassed(el) {
        if (el.classList.contains('is-visible')) return true;
        var rect = el.getBoundingClientRect();
        if (rect.top < window.innerHeight * 0.98) {
          el.classList.add('is-visible');
          return true;
        }
        return false;
      }
      var revObs = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting || entry.boundingClientRect.top < window.innerHeight) {
            entry.target.classList.add('is-visible');
            revObs.unobserve(entry.target);
          }
        });
      }, { threshold: 0.05, rootMargin: '0px 0px -16px 0px' });
      revealEls.forEach(function (el) {
        if (!revealIfPassed(el)) revObs.observe(el);
      });
      window.addEventListener('hashchange', function () {
        setTimeout(function () {
          revealEls.forEach(function (el) {
            if (revealIfPassed(el)) revObs.unobserve(el);
          });
        }, 120);
      });
    }

    // 3. Number Ticker (tabular count-up)
    var tickerEls = document.querySelectorAll('[data-ticker]');
    if (!reduceMotion && 'IntersectionObserver' in window && tickerEls.length) {
      var fmt = new Intl.NumberFormat('ru-RU');
      var tickObs = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) return;
          var el = entry.target;
          tickObs.unobserve(el);
          var target = parseInt(el.dataset.ticker, 10);
          if (isNaN(target)) return;
          var suffix = el.dataset.suffix || '';
          var start = performance.now();
          var dur = 950;
          function step(now) {
            var t = Math.min((now - start) / dur, 1);
            var ease = 1 - Math.pow(1 - t, 3);
            el.textContent = fmt.format(Math.round(target * ease)) + suffix;
            if (t < 1) requestAnimationFrame(step);
          }
          requestAnimationFrame(step);
        });
      }, { threshold: 0.4 });
      tickerEls.forEach(function (el) {
        tickObs.observe(el);
      });
    }

    // 4. Spotlight border-only (cursor glow)
    if (finePointer && !reduceMotion) {
      document.querySelectorAll('.spotlight-box').forEach(function (box) {
        box.addEventListener('pointermove', function (e) {
          var r = box.getBoundingClientRect();
          box.style.setProperty('--mx', (e.clientX - r.left).toFixed(1) + 'px');
          box.style.setProperty('--my', (e.clientY - r.top).toFixed(1) + 'px');
        });
      });
    }

    // 5. Subtle 3D tilt on Hero portrait
    if (finePointer && !reduceMotion) {
      document.querySelectorAll('[data-tilt]').forEach(function (el) {
        el.addEventListener('pointermove', function (e) {
          var r = el.getBoundingClientRect();
          var x = (e.clientX - r.left) / r.width - 0.5;
          var y = (e.clientY - r.top) / r.height - 0.5;
          el.style.transform = 'perspective(1000px) rotateX(' + (-y * 4).toFixed(2) + 'deg) rotateY(' + (x * 5).toFixed(2) + 'deg)';
        });
        el.addEventListener('pointerleave', function () {
          el.style.transform = '';
        });
      });
    }

    // 6. Container Scroll 3D Un-tilt (desktop scroll physics)
    var stages = Array.prototype.slice.call(document.querySelectorAll('[data-scroll-untilt]'));
    if (!reduceMotion && window.innerWidth > 960 && stages.length) {
      var ticking = false;
      function updateUntilt() {
        ticking = false;
        var vh = window.innerHeight;
        stages.forEach(function (el) {
          var r = el.getBoundingClientRect();
          var progress = Math.max(0, Math.min(1, (vh - r.top) / (vh * 0.62)));
          var tilt = (1 - progress) * 9.5;
          var scale = 0.965 + progress * 0.035;
          el.style.setProperty('--scroll-tilt', tilt.toFixed(2) + 'deg');
          el.style.setProperty('--scroll-scale', scale.toFixed(4));
        });
      }
      window.addEventListener('scroll', function () {
        if (!ticking) {
          ticking = true;
          requestAnimationFrame(updateUntilt);
        }
      }, { passive: true });
      updateUntilt();
    }

    // 7. Animated Sliding Tabs helper
    function syncPill(group) {
      if (!group) return;
      var pill = group.querySelector('.tab-pill-bg');
      var active = group.querySelector('[aria-selected="true"], [aria-pressed="true"]');
      if (!pill || !active) return;
      pill.style.width = active.offsetWidth + 'px';
      pill.style.transform = 'translateX(' + active.offsetLeft + 'px)';
    }

    var tabGroups = Array.prototype.slice.call(document.querySelectorAll('[data-sliding-tabs]'));
    function syncAllPills() { tabGroups.forEach(syncPill); }
    if (tabGroups.length) {
      syncAllPills();
      window.addEventListener('resize', syncAllPills);
      window.addEventListener('load', syncAllPills);
      if (document.fonts && document.fonts.ready) {
        document.fonts.ready.then(syncAllPills);
      }
      setTimeout(syncAllPills, 60);
    }

    // Showcase podium tabs
    document.querySelectorAll('[data-podium]').forEach(function (podium) {
      var group = podium.querySelector('[data-sliding-tabs]');
      var tabs = podium.querySelectorAll('[data-sliding-tabs] button');
      var slides = podium.querySelectorAll('.podium-viewport img');
      tabs.forEach(function (tab) {
        tab.addEventListener('click', function () {
          var idx = tab.dataset.target;
          tabs.forEach(function (t) { t.setAttribute('aria-selected', String(t === tab)); });
          slides.forEach(function (img) { img.hidden = img.dataset.slide !== idx; });
          syncPill(group);
        });
      });
    });

    // Role tabs on case pages (optional [data-role-tabs])
    document.querySelectorAll('[data-role-tabs]').forEach(function (group) {
      var root = group.closest('.role-card') || document;
      var tabs = group.querySelectorAll('button');
      var panels = root.querySelectorAll('.role-panel');
      tabs.forEach(function (tab) {
        tab.addEventListener('click', function () {
          var role = tab.dataset.roleTarget || tab.getAttribute('aria-controls');
          tabs.forEach(function (t) { t.setAttribute('aria-selected', String(t === tab)); });
          panels.forEach(function (p) {
            var match = p.dataset.role === role || p.id === role;
            p.hidden = !match;
          });
          syncPill(group);
        });
      });
    });

    // Case ledger filters + scope dock jump (home page)
    var filterGroup = document.querySelector('[data-ledger-filter]');
    function setLedgerFilter(cat) {
      if (!filterGroup) return;
      filterGroup.querySelectorAll('button').forEach(function (b) {
        b.setAttribute('aria-pressed', String(b.dataset.filter === cat));
      });
      document.querySelectorAll('.case-ledger .cl-row').forEach(function (row) {
        row.hidden = cat !== 'all' && row.dataset.cat !== cat;
      });
      syncPill(filterGroup);
    }

    if (filterGroup) {
      filterGroup.querySelectorAll('button').forEach(function (btn) {
        btn.addEventListener('click', function () {
          setLedgerFilter(btn.dataset.filter);
        });
      });
    }

    document.querySelectorAll('.scope-item').forEach(function (item) {
      item.addEventListener('click', function () {
        var cat = item.dataset.jump;
        var workEl = document.getElementById('work');
        var moreEl = document.getElementById('more-cases');
        if (cat === 'ads') {
          if (workEl) workEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
          return;
        }
        setLedgerFilter(cat);
        if (moreEl) moreEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
    });

    // Catalog filter (cases.html)
    var catalogGroup = document.querySelector('[data-catalog-filter]');
    if (catalogGroup) {
      var cards = Array.prototype.slice.call(document.querySelectorAll('.case-card[data-tags]'));
      var flagship = document.querySelector('.flagship-banner');

      function matchesTags(el, cat) {
        if (cat === 'all') return true;
        var raw = (el.dataset.tags || '').trim();
        if (!raw) return false;
        return raw.split(/[\s,]+/).indexOf(cat) !== -1;
      }

      function setCatalogFilter(cat) {
        catalogGroup.querySelectorAll('button').forEach(function (b) {
          b.setAttribute('aria-pressed', String(b.dataset.filter === cat));
        });
        cards.forEach(function (card) {
          var show = matchesTags(card, cat);
          card.hidden = !show;
          if (show && card.hasAttribute('data-reveal')) {
            card.classList.add('is-visible');
          }
        });
        if (flagship) {
          var showFlagship = flagship.hasAttribute('data-tags')
            ? matchesTags(flagship, cat)
            : (cat === 'all' || cat === 'ecom' || cat === 'ops');
          flagship.hidden = !showFlagship;
          if (showFlagship && flagship.hasAttribute('data-reveal')) {
            flagship.classList.add('is-visible');
          }
        }
        syncPill(catalogGroup);
      }

      catalogGroup.querySelectorAll('button').forEach(function (btn) {
        var countEl = btn.querySelector('.chip-count');
        if (countEl && countEl.textContent.trim() === '') {
          var cat = btn.dataset.filter;
          var count = cards.filter(function (c) { return matchesTags(c, cat); }).length;
          if (flagship && (flagship.hasAttribute('data-tags') ? matchesTags(flagship, cat) : (cat === 'all' || cat === 'ecom' || cat === 'ops'))) {
            if (flagship.hasAttribute('data-count-in-filter')) count += 1;
          }
          countEl.textContent = String(count);
        }
        btn.addEventListener('click', function () {
          setCatalogFilter(btn.dataset.filter);
        });
      });

      syncPill(catalogGroup);
    }

    // Products band tabs + deep-link support (#rhythm, #prod-rhythm, ?product=rhythm)
    var prodBtns = Array.prototype.slice.call(document.querySelectorAll('.prod-tab-btn'));
    function openProductTab(prodKey) {
      if (!prodBtns.length || !prodKey) return false;
      var matched = false;
      prodBtns.forEach(function (t) {
        var active = t.dataset.prod === prodKey;
        if (active) matched = true;
      });
      if (!matched) return false;
      prodBtns.forEach(function (t) {
        var active = t.dataset.prod === prodKey;
        t.setAttribute('aria-selected', String(active));
        var panel = document.getElementById(t.getAttribute('aria-controls'));
        if (panel) panel.hidden = !active;
      });
      return true;
    }

    if (prodBtns.length) {
      prodBtns.forEach(function (tab) {
        tab.addEventListener('click', function () {
          openProductTab(tab.dataset.prod);
        });
      });

      document.querySelectorAll('[data-open-product]').forEach(function (link) {
        link.addEventListener('click', function () {
          openProductTab(link.dataset.openProduct);
        });
      });

      function syncProductFromUrl() {
        var params = new URLSearchParams(window.location.search);
        var qProd = params.get('product');
        if (qProd && openProductTab(qProd)) return;
        var hash = (window.location.hash || '').replace(/^#/, '');
        if (!hash) return;
        var normalized = hash.replace(/^prod-/, '');
        openProductTab(normalized);
      }

      syncProductFromUrl();
      window.addEventListener('hashchange', syncProductFromUrl);
    }

    // Terms tabs
    var termsGroup = document.querySelector('[data-terms-tabs]');
    if (termsGroup) {
      termsGroup.querySelectorAll('button').forEach(function (tab) {
        tab.addEventListener('click', function () {
          var id = tab.getAttribute('aria-controls');
          termsGroup.querySelectorAll('button').forEach(function (t) {
            t.setAttribute('aria-selected', String(t === tab));
          });
          document.querySelectorAll('.terms-panel').forEach(function (p) {
            p.hidden = p.id !== id;
          });
          syncPill(termsGroup);
        });
      });
    }

    // 8. Lightbox for full 100% uncropped screenshots (auto-injected if needed)
    var zoomTriggers = document.querySelectorAll('[data-zoom-trigger]');
    var lb = document.getElementById('lightbox');
    if (zoomTriggers.length && !lb) {
      lb = document.createElement('div');
      lb.className = 'lightbox';
      lb.id = 'lightbox';
      lb.setAttribute('role', 'dialog');
      lb.setAttribute('aria-modal', 'true');
      lb.setAttribute('aria-label', 'Просмотр скриншота в полном размере');
      lb.innerHTML =
        '<div class="lightbox-inner">' +
          '<img id="lb-img" src="" alt="" />' +
          '<div class="lightbox-bar">' +
            '<span id="lb-cap"></span>' +
            '<button type="button" class="lightbox-close" id="lb-close">Закрыть (Esc)</button>' +
          '</div>' +
        '</div>';
      document.body.appendChild(lb);
    }

    if (lb) {
      var lbImg = document.getElementById('lb-img');
      var lbCap = document.getElementById('lb-cap');
      var lbClose = document.getElementById('lb-close');
      var lastFocused = null;

      function openLightbox(src, alt) {
        lastFocused = document.activeElement;
        if (lbImg) {
          lbImg.src = src;
          lbImg.alt = alt || '';
        }
        if (lbCap) lbCap.textContent = alt || '';
        lb.classList.add('is-open');
        if (lbClose) lbClose.focus();
      }

      function closeLightbox() {
        lb.classList.remove('is-open');
        if (lastFocused && typeof lastFocused.focus === 'function') {
          lastFocused.focus();
        }
      }

      zoomTriggers.forEach(function (box) {
        function trigger() {
          var activeImg = box.querySelector('img:not([hidden])') || box.querySelector('img');
          if (activeImg) openLightbox(activeImg.src, activeImg.alt);
        }
        box.addEventListener('click', trigger);
        box.addEventListener('keydown', function (e) {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            trigger();
          }
        });
      });

      if (lbClose) lbClose.addEventListener('click', closeLightbox);
      lb.addEventListener('click', function (e) {
        if (e.target === lb) closeLightbox();
      });
      document.addEventListener('keydown', function (e) {
        if (e.key === 'Escape' && lb.classList.contains('is-open')) closeLightbox();
      });
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
