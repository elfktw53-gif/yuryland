// Появление блоков по порядку чтения при прокрутке.
// Двигаем только transform и opacity, уважаем prefers-reduced-motion.
(function () {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  var groups = [
    ['.hero__title', '.hero__lead', '.hero__actions', '.hero__aside'],
    ['.section[aria-labelledby="leaks-title"] > .section__title',
     '.section[aria-labelledby="leaks-title"] > .section__lead',
     '.leaks__row'],
    ['#prices > .section__title', '.prices__item', '.prices__note', '.budget-note', '.next-step'],
    ['#case > .section__title', '#case > .section__lead', '.route', '.case-note',
     '.case-body__done', '.case-gallery a', '#case .next-step'],
    ['.process__intro', '.course li'],
    ['.about__photo', '.about__text'],
    ['#faq > .section__title', '.faq details'],
    ['.cta__head', '.cta__card']
  ];

  var items = [];
  groups.forEach(function (selectors) {
    selectors.forEach(function (sel) {
      document.querySelectorAll(sel).forEach(function (el) {
        el.classList.add('reveal');
        items.push(el);
      });
    });
  });

  if (!('IntersectionObserver' in window)) {
    items.forEach(function (el) { el.classList.add('in-view'); });
    return;
  }

  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      if (!entry.isIntersecting) return;
      var el = entry.target;
      var siblings = [];
      var group = groups.filter(function (g) {
        return g.some(function (sel) { return el.matches(sel); });
      })[0] || [];
      group.forEach(function (sel) {
        document.querySelectorAll(sel).forEach(function (s) {
          if (items.indexOf(s) <= items.indexOf(el)) siblings.push(s);
        });
      });
      var index = siblings.length ? siblings.length - 1 : 0;
      el.style.transitionDelay = Math.min(index * 80, 480) + 'ms';
      el.classList.add('in-view');
      io.unobserve(el);
    });
  }, { rootMargin: '0px 0px -8% 0px', threshold: 0.05 });

  items.forEach(function (el) { io.observe(el); });
})();
