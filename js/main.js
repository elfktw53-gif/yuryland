// Мобильное меню и форма заявки.
// Заявка уходит на FormSubmit (бесплатный сервис без регистрации): он пересылает её на почту владельца.
(function () {
  var ENDPOINT = 'https://formsubmit.co/ajax/sentivalk@yandex.ru';

  var toggle = document.querySelector('.menu-toggle');
  var nav = document.getElementById('site-nav');

  function closeMenu() {
    nav.classList.remove('is-open');
    toggle.setAttribute('aria-expanded', 'false');
  }

  if (toggle && nav) {
    toggle.addEventListener('click', function () {
      var open = nav.classList.toggle('is-open');
      toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
    nav.addEventListener('click', function (e) {
      if (e.target.closest('a')) closeMenu();
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && nav.classList.contains('is-open')) { closeMenu(); toggle.focus(); }
    });
  }

  var form = document.getElementById('lead-form');
  if (!form) return;
  var status = form.querySelector('.lead-form__status');
  var submit = form.querySelector('.lead-form__submit');
  var consent = form.elements.consent;
  var consentLabel = consent.closest('.consent');
  var honeypot = form.elements._honey;
  var FALLBACK = ' Напишите напрямую в Telegram @leyurtim или позвоните: +7 (915) 565-53-22.';

  function setStatus(text, kind) {
    status.textContent = text;
    status.className = 'lead-form__status' + (kind ? ' is-' + kind : '');
  }

  form.addEventListener('input', function (e) {
    if (e.target.getAttribute('aria-invalid') === 'true' && e.target.value.trim()) {
      e.target.setAttribute('aria-invalid', 'false');
      setStatus('', '');
    }
  });
  consent.addEventListener('change', function () {
    if (consent.checked) { consentLabel.classList.remove('is-invalid'); setStatus('', ''); }
  });

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var name = form.elements.name;
    var contact = form.elements.contact;
    var missing = [];
    [name, contact].forEach(function (el) {
      var empty = !el.value.trim();
      el.setAttribute('aria-invalid', empty ? 'true' : 'false');
      if (empty) missing.push(el);
    });
    if (missing.length) {
      setStatus('Заполните имя и телефон или Telegram – по ним я с вами свяжусь.', 'error');
      missing[0].focus();
      return;
    }
    if (!consent.checked) {
      consentLabel.classList.add('is-invalid');
      setStatus('Отметьте согласие на обработку персональных данных – без него заявку отправить нельзя.', 'error');
      consent.focus();
      return;
    }

    submit.disabled = true;
    setStatus('Отправляю заявку…', '');
    var data = {
      'Как обращаться': name.value.trim(),
      'Телефон или Telegram': contact.value.trim(),
      'Сайт': form.elements.site.value.trim() || '—',
      'Что продаёт и регион': form.elements.task.value.trim() || '—',
      'Бюджет в месяц': form.elements.budget.value || '—',
      'Откуда узнал': form.elements.source.value || '—',
      _subject: 'Заявка с сайта yuryland.ru',
      _template: 'table',
      _captcha: 'false'
    };
    // Ответить можно одним письмом, только если оставили почту.
    if (contact.value.indexOf('@') !== -1) data._replyto = contact.value.trim();
    fetch(ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
      body: JSON.stringify(data)
    })
      .then(function (res) {
        return res.json().catch(function () { return {}; }).then(function (body) {
          // Honeypot заполнен ботом – притворяемся, что всё отправилось.
          var ok = res.ok && (body.success === 'true' || (honeypot && honeypot.value));
          if (ok) {
            form.reset();
            setStatus('Заявка отправлена. Отвечу с 9:00 до 21:00 по Москве.', 'ok');
          } else {
            setStatus('Заявка не отправилась.' + FALLBACK, 'error');
          }
        });
      })
      .catch(function () {
        setStatus('Заявка не отправилась – проверьте интернет и попробуйте ещё раз.' + FALLBACK, 'error');
      })
      .then(function () { submit.disabled = false; });
  });
})();

// Волна на кнопках: кольцо расходится от точки нажатия. Запускается сразу при нажатии (pointerdown),
// чтобы её было видно и на кнопках, которые уводят в Telegram или к звонку; с клавиатуры – из центра.
(function () {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  function wave(btn, x, y) {
    var r = btn.getBoundingClientRect();
    if (x == null) { x = r.width / 2; y = r.height / 2; } else { x -= r.left; y -= r.top; }
    var size = Math.hypot(Math.max(x, r.width - x), Math.max(y, r.height - y)) * 2;
    var w = document.createElement('span');
    w.className = 'btn__wave';
    w.style.cssText = 'left:' + x + 'px;top:' + y + 'px;width:' + size + 'px;height:' + size + 'px';
    btn.appendChild(w);
    w.addEventListener('animationend', function () { w.remove(); });
  }
  document.addEventListener('pointerdown', function (e) {
    var btn = e.target.closest('.btn');
    if (btn && e.button === 0) wave(btn, e.clientX, e.clientY);
  });
  document.addEventListener('click', function (e) {
    var btn = e.target.closest('.btn');
    if (btn && e.detail === 0) wave(btn); // нажатие Enter или пробелом
  });
})();

// Звонок с компьютера. У tel-ссылки на десктопе нет приложения, которому можно передать
// набор номера, – поэтому копируем номер в буфер и показываем его во всплывашке.
// На сенсорных устройствах (телефоны) оставляем стандартное поведение – набор номера.
(function () {
  if (window.matchMedia('(hover: none)').matches || navigator.maxTouchPoints > 0) return;

  var toast = document.createElement('div');
  toast.className = 'toast';
  toast.setAttribute('role', 'status');
  toast.setAttribute('aria-live', 'polite');
  document.body.appendChild(toast);

  var hideTimer;
  function showToast(text) {
    toast.textContent = text;
    toast.classList.add('is-visible');
    clearTimeout(hideTimer);
    hideTimer = setTimeout(function () { toast.classList.remove('is-visible'); }, 4000);
  }

  // +79155655322 –> +7 (915) 565-53-22; всё остальное – как есть
  function prettyNumber(href) {
    var digits = href.replace(/\D/g, '');
    if (digits.length === 11 && digits.charAt(0) === '7') {
      return '+7 (' + digits.substr(1, 3) + ') ' + digits.substr(4, 3) + '-' + digits.substr(7, 2) + '-' + digits.substr(9, 2);
    }
    return href;
  }

  function copyText(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) return navigator.clipboard.writeText(text);
    return new Promise(function (resolve, reject) {
      var area = document.createElement('textarea');
      area.value = text;
      area.setAttribute('readonly', '');
      area.style.cssText = 'position:fixed;top:0;left:0;opacity:0';
      document.body.appendChild(area);
      area.select();
      try { document.execCommand('copy') ? resolve() : reject(new Error('copy failed')); }
      catch (err) { reject(err); }
      document.body.removeChild(area);
    });
  }

  document.addEventListener('click', function (e) {
    var link = e.target.closest('a[href^="tel:"]');
    if (!link || e.button > 0) return; // средняя/правая кнопка – меню браузера, как обычно
    e.preventDefault();
    var number = prettyNumber(link.getAttribute('href').replace('tel:', '').trim());
    copyText(number).then(function () {
      showToast('Номер скопирован: ' + number + '. Наберите его в телефоне – или напишите в Telegram.');
    }, function () {
      showToast('Наберите вручную: ' + number);
    });
  });
})();

// Уведомление о cookies: показываем, пока посетитель не нажал «Понятно»; выбор запоминаем в localStorage.
(function () {
  var note = document.getElementById('cookie-note');
  if (!note) return;
  try {
    if (localStorage.getItem('cookie-note-ok') === '1') return;
  } catch (e) { /* localStorage недоступен – показываем уведомление каждый раз */ }
  note.hidden = false;
  var ok = note.querySelector('.cookie-note__ok');
  if (ok) ok.addEventListener('click', function () {
    try { localStorage.setItem('cookie-note-ok', '1'); } catch (e) {}
    note.hidden = true;
  });
})();
