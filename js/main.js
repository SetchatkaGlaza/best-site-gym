/* BEST, фитнес-клуб — поведение сайта (версия 2.0). Без зависимостей. */
(function () {
  'use strict';

  /* ===================== Настройки ===================== */
  // График работы: день недели (0 — воскресенье) → [час, минута открытия, час, минута закрытия]
  var SCHEDULE = {
    0: [11, 0, 20, 0],
    1: [8, 0, 22, 0], 2: [8, 0, 22, 0], 3: [8, 0, 22, 0], 4: [8, 0, 22, 0], 5: [8, 0, 22, 0],
    6: [9, 0, 18, 0]
  };
  // Цены для калькулятора (₽)
  var PRICE = {
    single: 400, unlimited: 2400, eight: 2200, day: 1700, sunday: 1500,
    student: 1900, school: 1600, mom: 1600, senior: 1445, year: 18900, half: 11340,
    pt8: 5200, pt4: 2600, pt12: 7800
  };

  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var fmt = function (n) { return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '\u00a0'); };
  var plural = function (n, a, b, c) { n = Math.abs(n) % 100; var n1 = n % 10; if (n > 10 && n < 20) return c; if (n1 > 1 && n1 < 5) return b; if (n1 === 1) return a; return c; };

  /* ===================== Статус «Открыто» по Москве ===================== */
  function moscowNow() {
    var d = new Date();
    var utc = d.getTime() + d.getTimezoneOffset() * 60000;
    return new Date(utc + 3 * 3600000);
  }
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function updateStatus() {
    var now = moscowNow(), day = now.getDay(), mins = now.getHours() * 60 + now.getMinutes();
    var s = SCHEDULE[day], open = s[0] * 60 + s[1], close = s[2] * 60 + s[3];
    var isOpen = mins >= open && mins < close, text;
    if (isOpen) {
      text = (close - mins <= 60 ? 'Закроется в ' : 'Открыто до ') + pad(s[2]) + ':' + pad(s[3]);
    } else if (mins < open) {
      text = 'Откроется в ' + pad(s[0]) + ':' + pad(s[1]);
    } else {
      var n = SCHEDULE[(day + 1) % 7];
      text = 'Закрыто · откроется завтра в ' + pad(n[0]) + ':' + pad(n[1]);
    }
    $$('[data-status]').forEach(function (el) {
      el.classList.toggle('is-open', isOpen);
      el.classList.toggle('is-closed', !isOpen);
      $('.status__text', el).textContent = text;
    });
    $$('#hoursList li').forEach(function (li) { li.classList.toggle('is-today', +li.dataset.day === day); });
  }
  updateStatus();
  setInterval(updateStatus, 60000);

  /* ===================== Объявление в верхней полосе ===================== */
  var ann = $('.announce');
  if (ann) {
    var annClose = $('.announce__close', ann);
    if (annClose) annClose.addEventListener('click', function () {
      ann.style.transition = 'opacity .25s';
      ann.style.opacity = '0';
      setTimeout(function () { document.documentElement.classList.add('announce-off'); }, 250);
      try { localStorage.setItem('best-announce', ann.getAttribute('data-announce')); } catch (e) {}
    });
  }

  /* ===================== Пауза анимаций вне экрана (плавность) ===================== */
  if ('IntersectionObserver' in window) {
    var pauseObs = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { en.target.classList.toggle('is-paused', !en.isIntersecting); });
    }, { rootMargin: '100px 0px' });
    $$('.marquee-wrap, .rv-rows, .hero__bg, .status').forEach(function (el) { pauseObs.observe(el); });
  }

  /* ===================== Прогресс прокрутки тарифов на телефоне ===================== */
  var cardsBox = $('#tariffs'), swipe = $('.swipe'), fill = $('#swipeFill');
  if (cardsBox && swipe && fill) {
    var updSwipe = function () {
      var max = cardsBox.scrollWidth - cardsBox.clientWidth;
      var vis = cardsBox.scrollWidth ? cardsBox.clientWidth / cardsBox.scrollWidth : 1;
      swipe.style.visibility = max > 4 ? '' : 'hidden';
      var w = Math.max(vis * 100, 12), x = max > 0 ? (cardsBox.scrollLeft / max) * (100 - w) : 0;
      fill.style.setProperty('--w', w + '%');
      fill.style.setProperty('--x', x + '%');
      swipe.classList.toggle('is-end', max > 0 && cardsBox.scrollLeft >= max - 4);
    };
    cardsBox.addEventListener('scroll', updSwipe, { passive: true });
    window.addEventListener('resize', updSwipe);
    $$('[data-filter]').forEach(function (b) { b.addEventListener('click', function () { cardsBox.scrollLeft = 0; setTimeout(updSwipe, 60); }); });
    updSwipe();
  }

  /* ===================== Шапка, меню, нижняя панель ===================== */
  var header = $('#header'), dock = $('.dock');
  function onScroll() {
    var y = window.scrollY;
    header.classList.toggle('is-scrolled', y > 30);
    if (dock) dock.classList.toggle('is-visible', y > window.innerHeight * 0.7);
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  var burger = $('.burger'), menu = $('#mobile-menu');
  function setMenu(open) {
    burger.setAttribute('aria-expanded', open);
    burger.setAttribute('aria-label', open ? 'Закрыть меню' : 'Открыть меню');
    menu.hidden = !open;
    document.body.classList.toggle('menu-open', open);
  }
  burger.addEventListener('click', function () { setMenu(burger.getAttribute('aria-expanded') !== 'true'); });
  $$('a', menu).forEach(function (a) { a.addEventListener('click', function () { setMenu(false); }); });

  // Подсветка активного пункта меню
  var navLinks = $$('.nav a');
  if ('IntersectionObserver' in window) {
    var secObs = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) {
          navLinks.forEach(function (a) { a.classList.toggle('is-active', a.getAttribute('href') === '#' + e.target.id); });
        }
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    navLinks.forEach(function (a) { var s = $(a.getAttribute('href')); if (s) secObs.observe(s); });
  }

  /* ===================== Появление и счётчики ===================== */
  function countUp(el) {
    var target = +el.dataset.count, start = null, dur = 1400;
    if (reduce || !target) return;
    function step(t) {
      if (!start) start = t;
      var p = Math.min((t - start) / dur, 1), v = target * (1 - Math.pow(1 - p, 4));
      el.textContent = fmt(v);
      if (p < 1) requestAnimationFrame(step); else el.textContent = fmt(target);
    }
    requestAnimationFrame(step);
  }
  if ('IntersectionObserver' in window) {
    var revObs = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        e.target.classList.add('is-in');
        revObs.unobserve(e.target);
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
    // Небольшая задержка для элементов одного ряда
    $$('[data-reveal]').forEach(function (el) {
      var sib = el.parentElement ? $$(':scope > [data-reveal]', el.parentElement) : [];
      var i = sib.indexOf(el);
      if (i > 0) el.style.setProperty('--d', Math.min(i * 0.08, 0.4) + 's');
      revObs.observe(el);
    });
    var cntObs = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) { if (e.isIntersecting) { countUp(e.target); cntObs.unobserve(e.target); } });
    }, { threshold: 0.6 });
    $$('[data-count]').forEach(function (el) { cntObs.observe(el); });
  } else {
    $$('[data-reveal]').forEach(function (el) { el.classList.add('is-in'); });
  }

  /* ===================== Параллакс главного экрана ===================== */
  var heroImg = $('[data-parallax]');
  if (heroImg && !reduce) {
    var ticking = false;
    window.addEventListener('scroll', function () {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(function () {
        var y = window.scrollY;
        if (y < window.innerHeight * 1.2) heroImg.style.transform = 'translate3d(0,' + (y * 0.25) + 'px,0) scale(1.02)';
        ticking = false;
      });
    }, { passive: true });
  }

  /* ===================== Подсветка карточек за курсором ===================== */
  $$('.spot').forEach(function (el) {
    el.addEventListener('pointermove', function (e) {
      var r = el.getBoundingClientRect();
      el.style.setProperty('--mx', (e.clientX - r.left) + 'px');
      el.style.setProperty('--my', (e.clientY - r.top) + 'px');
    });
  });

  /* ===================== «Магнитная» кнопка ===================== */
  if (!reduce && window.matchMedia('(hover:hover)').matches) {
    $$('.magnetic').forEach(function (b) {
      b.addEventListener('pointermove', function (e) {
        var r = b.getBoundingClientRect();
        var x = (e.clientX - r.left - r.width / 2) * 0.18, y = (e.clientY - r.top - r.height / 2) * 0.3;
        b.style.transform = 'translate(' + x + 'px,' + y + 'px)';
      });
      b.addEventListener('pointerleave', function () { b.style.transform = ''; });
    });
  }

  /* ===================== Цитаты на главном экране ===================== */
  var quotes = [
    ['«Супер персонал и тренеры, нет очередей на тренажёры»', 'Константин Папылев'],
    ['«Больше 4-х лет я с вами, люблю всем сердцем это место»', 'Лидия Ж.'],
    ['«Самый прекрасный зал! Персонал профессиональный и душевный»', 'Наталья Г.'],
    ['«Тренажёры все в хорошем состоянии, инструктора грамотные, всегда готовы помочь»', 'Сергей К.'],
    ['«Брал персональные тренировки, нагрузку подбирают грамотно»', 'Сергей Колпаков']
  ];
  var rot = $('[data-rotator]');
  if (rot && !reduce) {
    var qi = 0;
    setInterval(function () {
      rot.classList.add('is-fading');
      setTimeout(function () {
        qi = (qi + 1) % quotes.length;
        $('p', rot).textContent = quotes[qi][0];
        $('cite', rot).textContent = quotes[qi][1];
        rot.classList.remove('is-fading');
      }, 500);
    }, 5500);
  }

  /* ===================== Калькулятор абонемента ===================== */
  var calc = $('#calc');
  if (calc) {
    var freq = $('#freq'), freqOut = $('#freqOut'), coach = $('#coach'), resultBox = $('#result');
    var rName = $('#rName'), rPrice = $('#rPrice'), rList = $('#rList'), rExtra = $('#rExtra');
    var shown = 2400, anim;

    function animatePrice(to) {
      cancelAnimationFrame(anim);
      if (reduce) { rPrice.textContent = fmt(to); shown = to; return; }
      var from = shown, t0 = null;
      function f(t) {
        if (!t0) t0 = t;
        var p = Math.min((t - t0) / 600, 1), e = 1 - Math.pow(1 - p, 3);
        rPrice.textContent = fmt(from + (to - from) * e);
        if (p < 1) anim = requestAnimationFrame(f); else shown = to;
      }
      anim = requestAnimationFrame(f);
      resultBox.classList.remove('bump'); void resultBox.offsetWidth; resultBox.classList.add('bump');
    }

    function val(name) { var el = calc.querySelector('input[name="' + name + '"]:checked'); return el ? el.value : null; }

    function compute() {
      var who = val('who'), when = val('when'), perWeek = +freq.value, wantCoach = coach.checked;
      var visits = Math.round(perWeek * 4.3);
      freqOut.textContent = perWeek === 7 ? 'каждый день' : perWeek + ' ' + plural(perWeek, 'раз', 'раза', 'раз');
      freq.style.setProperty('--p', ((perWeek - 1) / 6 * 100) + '%');

      // Время выбирается только для взрослых
      var whenInputs = $$('#whenGroup input');
      whenInputs.forEach(function (i) { i.disabled = who !== 'adult'; });

      var plan, price, unit = '₽ / 30 дней', notes = [], tips = [];
      if (who === 'student') { plan = 'Студенческий'; price = PRICE.student; notes.push('Безлимит для студентов дневного отделения'); }
      else if (who === 'school') { plan = 'Школьный'; price = PRICE.school; notes.push('Дети до 16 лет занимаются в зале только с тренером'); }
      else if (who === 'mom') { plan = 'Фитнес-мама'; price = PRICE.mom; notes.push('Будни с 8:00 до 16:30, выходные в любое время'); }
      else if (who === 'senior') { plan = 'Льготный'; price = PRICE.senior; notes.push('Для пенсионеров и людей с инвалидностью'); }
      else if (when === 'day') { plan = 'Дневной безлимит'; price = PRICE.day; notes.push('Будни с 12 до 16, выходные в любое время'); }
      else if (when === 'sun' && perWeek <= 2) { plan = 'Воскресенье+'; price = PRICE.sunday; notes.push('8 посещений: 4 в воскресенье и 4 в любые дни'); }
      else if (perWeek <= 2) { plan = '8 тренировок'; price = PRICE.eight; notes.push('8 посещений в любое время за 30 дней'); }
      else { plan = 'Безлимит'; price = PRICE.unlimited; notes.push('Любое время, любое число тренировок'); }

      var paidVisits = plan === '8 тренировок' || plan === 'Воскресенье+' ? Math.min(visits, 8) : visits;
      var perVisit = price / paidVisits;
      notes.unshift('Около ' + visits + ' ' + plural(visits, 'тренировки', 'тренировок', 'тренировок') + ' в месяц, примерно ' + fmt(perVisit) + ' ₽ за тренировку');
      var single = paidVisits * PRICE.single;
      if (single > price) notes.push('Экономия ' + fmt(single - price) + ' ₽ в месяц по сравнению с разовыми посещениями');

      if (who === 'adult' && price >= PRICE.day) {
        var yearSave = price * 12 - PRICE.year;
        if (yearSave > 0) tips.push('Если планируете заниматься весь год, <b>Годовой за 18\u00a0900\u00a0₽</b> выйдет около 1\u00a0575\u00a0₽ в месяц, а экономия составит ' + fmt(yearSave) + '\u00a0₽.');
      }
      if (wantCoach) tips.push('С тренером: <b>8 персональных за 5\u00a0200\u00a0₽</b>, это 650\u00a0₽ за занятие. Тренер составит программу и поставит технику.');
      if (who === 'adult') tips.push('Приходите с другом или всей семьёй: есть скидки «За\u00a0друга» и «Семейная».');

      rName.textContent = plan;
      $('.result__price span').textContent = unit;
      animatePrice(price);
      rList.innerHTML = notes.map(function (n) { return '<li>' + n + '</li>'; }).join('');
      rExtra.innerHTML = tips.map(function (t) { return '<div class="result__tip">' + t + '</div>'; }).join('');
    }
    calc.addEventListener('input', compute);
    calc.addEventListener('change', compute);
    compute();
  }

  /* ===================== Фильтры: тарифы и тренеры ===================== */
  function setupFilter(tabsSel, attr, itemsSel, itemAttr) {
    var tabs = $$(tabsSel);
    var items = $$(itemsSel);
    function apply(f) {
      items.forEach(function (it) {
        var cats = (it.getAttribute(itemAttr) || '').split(' ');
        var show = f === 'all' || cats.indexOf(f) !== -1;
        var wasHidden = it.classList.contains('is-hidden');
        it.classList.toggle('is-hidden', !show);
        if (show && wasHidden) { it.classList.remove('is-entering'); void it.offsetWidth; it.classList.add('is-entering'); }
      });
    }
    tabs.forEach(function (t) {
      t.addEventListener('click', function () {
        tabs.forEach(function (x) { x.setAttribute('aria-selected', x === t); });
        apply(t.getAttribute(attr));
      });
    });
    var first = tabs.filter(function (t) { return t.getAttribute('aria-selected') === 'true'; })[0];
    if (first) apply(first.getAttribute(attr));
  }
  setupFilter('[data-filter]', 'data-filter', '#tariffs .card', 'data-cat');
  setupFilter('[data-team]:not(.coach)', 'data-team', '#coaches .coach', 'data-team');

  /* ===================== Галерея ===================== */
  var lb = $('#lightbox'), photos = $$('#masonry .ph'), idx = 0;
  if (lb && photos.length) {
    var lbImg = $('img', lb), lbCount = $('.lightbox__count', lb), lastFocus;
    function show(i) {
      idx = (i + photos.length) % photos.length;
      var p = photos[idx];
      lbImg.src = p.dataset.full;
      lbImg.alt = $('img', p).alt;
      lbImg.style.animation = 'none'; void lbImg.offsetWidth; lbImg.style.animation = '';
      lbCount.textContent = (idx + 1) + ' / ' + photos.length;
    }
    function open(i) { lastFocus = document.activeElement; show(i); lb.hidden = false; document.body.style.overflow = 'hidden'; $('.lightbox__close', lb).focus(); }
    function close() { lb.hidden = true; document.body.style.overflow = ''; if (lastFocus) lastFocus.focus(); }
    photos.forEach(function (p, i) { p.addEventListener('click', function () { open(i); }); });
    $('.lightbox__close', lb).addEventListener('click', close);
    $('.lightbox__prev', lb).addEventListener('click', function () { show(idx - 1); });
    $('.lightbox__next', lb).addEventListener('click', function () { show(idx + 1); });
    lb.addEventListener('click', function (e) { if (e.target === lb) close(); });
    document.addEventListener('keydown', function (e) {
      if (lb.hidden) return;
      if (e.key === 'Escape') close();
      if (e.key === 'ArrowLeft') show(idx - 1);
      if (e.key === 'ArrowRight') show(idx + 1);
    });
    var sx = null;
    lb.addEventListener('touchstart', function (e) { sx = e.touches[0].clientX; }, { passive: true });
    lb.addEventListener('touchend', function (e) {
      if (sx === null) return;
      var dx = e.changedTouches[0].clientX - sx;
      if (Math.abs(dx) > 50) show(idx + (dx < 0 ? 1 : -1));
      sx = null;
    });
  }

  /* ===================== Отзывы: бесконечная лента ===================== */
  $$('.rv-track').forEach(function (track) {
    track.innerHTML += track.innerHTML;
    $$('.rv', track).slice(track.children.length / 2).forEach(function (el) { el.setAttribute('aria-hidden', 'true'); });
  });

  /* ===================== Заявка ===================== */
  var form = $('#leadForm'), modal = $('#doneModal');
  if (form) {
    var phone = form.elements.phone;
    phone.addEventListener('input', function () {
      var d = phone.value.replace(/\D/g, '');
      if (d[0] === '8') d = '7' + d.slice(1);
      if (d && d[0] !== '7') d = '7' + d;
      d = d.slice(0, 11);
      var o = '';
      if (d.length) o = '+7';
      if (d.length > 1) o += ' (' + d.slice(1, 4);
      if (d.length >= 4) o += ')';
      if (d.length > 4) o += ' ' + d.slice(4, 7);
      if (d.length > 7) o += '-' + d.slice(7, 9);
      if (d.length > 9) o += '-' + d.slice(9, 11);
      phone.value = o;
      phone.classList.remove('is-invalid');
    });
    form.elements.name.addEventListener('input', function () { this.classList.remove('is-invalid'); });

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var name = form.elements.name.value.trim(), digits = phone.value.replace(/\D/g, '');
      var ok = true;
      if (name.length < 2) { form.elements.name.classList.add('is-invalid'); ok = false; }
      if (digits.length !== 11) { phone.classList.add('is-invalid'); ok = false; }
      if (!form.elements.agree.checked) ok = false;
      if (!ok) { (name.length < 2 ? form.elements.name : phone).focus(); return; }

      var text = 'Здравствуйте! Хочу записаться на пробное занятие.\nИмя: ' + name + '\nТелефон: ' + phone.value +
        '\nНаправление: ' + form.elements.dir.value + '\nУдобное время: ' + form.elements.time.value;
      var done = function (copied) {
        $('#doneText').textContent = copied
          ? 'Текст заявки скопирован. Вставьте его в сообщения клуба во ВКонтакте или Telegram, и администратор ответит в рабочее время. Или просто позвоните.'
          : 'Отправьте администратору сообщение с вашим именем и телефоном во ВКонтакте или Telegram, или просто позвоните.';
        modal.hidden = false;
        $('.modal__actions a', modal).focus();
      };
      if (navigator.clipboard && window.isSecureContext) {
        navigator.clipboard.writeText(text).then(function () { done(true); }, function () { done(false); });
      } else {
        try {
          var ta = document.createElement('textarea');
          ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0';
          document.body.appendChild(ta); ta.select();
          var c = document.execCommand('copy'); document.body.removeChild(ta); done(c);
        } catch (err) { done(false); }
      }
    });
    function closeModal() { modal.hidden = true; }
    $('.modal__close', modal).addEventListener('click', closeModal);
    modal.addEventListener('click', function (e) { if (e.target === modal) closeModal(); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !modal.hidden) closeModal(); });
  }

  var y = $('#year');
  if (y) y.textContent = moscowNow().getFullYear();
})();
