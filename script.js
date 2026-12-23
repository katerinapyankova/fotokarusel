(() => {
  'use strict';

  // Ссылка на Telegram-бота, который принимает оплату
  const TELEGRAM_BOT_URL = 'https://t.me/lessonneurobot';

  const reduceMotion = window.matchMedia(
    '(prefers-reduced-motion: reduce)'
  ).matches;

  const navigation = [
    { id: 'overview', label: 'Начало', group: '' },
    { id: 'start', label: 'Инструменты', group: 'Подготовка' },
    { id: 'order', label: 'Порядок слайдов', group: 'Подготовка' },
    { id: 'gallery', label: 'Все 8 слайдов', group: 'Подготовка' },
    { id: 'panorama', label: 'Панорама 1–2', group: 'Создание' },
    { id: 'troubleshooting', label: 'Если буквы искажены', group: 'Создание' },
    { id: 'split', label: 'Разделение панорамы', group: 'Создание' },
    { id: 'slides', label: 'Слайды 3–8', group: 'Создание' },
    { id: 'slide-3', label: 'Слайд 3', group: 'Отдельные слайды' },
    { id: 'slide-4', label: 'Слайд 4', group: 'Отдельные слайды' },
    { id: 'slide-5', label: 'Слайд 5', group: 'Отдельные слайды' },
    { id: 'slide-6', label: 'Слайд 6', group: 'Отдельные слайды' },
    { id: 'slide-7', label: 'Слайд 7 · деньги', group: 'Отдельные слайды' },
    { id: 'slide-8', label: 'Слайд 8 · Telegram', group: 'Отдельные слайды' },
    { id: 'publish', label: 'Публикация', group: 'Завершение' },
    { id: 'finish', label: 'Что дальше?', group: 'Завершение' }
  ];

  const iconArrow =
    '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M4 10h12m-5-5 5 5-5 5"></path></svg>';

  const navMarkup = navigation.map((item, index) => {
    const showGroup =
      item.group &&
      (
        index === 0 ||
        navigation[index - 1].group !== item.group
      );

    return `
      ${showGroup
        ? `<span class="nav-group-label">${item.group}</span>`
        : ''
      }
      <a
        class="nav-link"
        href="#${item.id}"
        data-nav="${item.id}"
      >
        ${item.label}
      </a>
    `;
  }).join('');

  document.getElementById('desktop-contents').innerHTML = navMarkup;
  document.getElementById('mobile-contents').innerHTML = navMarkup;

  /* =======================================================
     Уведомления
     ======================================================= */

  const toast = document.getElementById('toast');
  const toastText = document.getElementById('toast-text');

  let toastTimer;

  function showToast(message, success = true) {
    clearTimeout(toastTimer);

    toastText.textContent = message;

    toast.querySelector('.toast-icon').textContent =
      success ? '✓' : '!';

    toast.querySelector('.toast-icon').style.background =
      success ? '#37a95a' : '#d78022';

    toast.classList.add('show');

    toastTimer = setTimeout(() => {
      toast.classList.remove('show');
    }, 2700);
  }

  /* =======================================================
     Копирование промптов
     ======================================================= */

  async function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) {
      try {
        await navigator.clipboard.writeText(text);
        return;
      } catch (_) {
        // Если современный способ недоступен,
        // используем резервный вариант ниже.
      }
    }

    const activeElement = document.activeElement;
    const textarea = document.createElement('textarea');

    textarea.value = text;
    textarea.setAttribute('readonly', '');

    textarea.style.cssText =
      'position:fixed;top:0;left:0;width:1px;height:1px;' +
      'padding:0;border:0;opacity:0;pointer-events:none';

    document.body.appendChild(textarea);

    textarea.focus({ preventScroll: true });
    textarea.select();
    textarea.setSelectionRange(0, textarea.value.length);

    const success = document.execCommand('copy');

    textarea.remove();

    if (activeElement && activeElement.focus) {
      activeElement.focus({ preventScroll: true });
    }

    if (!success) {
      throw new Error('Copy unavailable');
    }
  }

  document.querySelectorAll('[data-copy-target]').forEach((button) => {
    button.addEventListener('click', async () => {
      const source = document.getElementById(
        button.dataset.copyTarget
      );

      if (!source) return;

      const original = button.innerHTML;

      try {
        await copyText(source.textContent.trim());

        button.classList.add('copied');

        button.innerHTML =
          '<svg viewBox="0 0 24 24" aria-hidden="true">' +
          '<path d="M20 7 9 18l-5-5"></path>' +
          '</svg><span>Скопировано</span>';

        showToast('Промпт скопирован целиком');

        setTimeout(() => {
          button.classList.remove('copied');
          button.innerHTML = original;
        }, 2400);
      } catch (error) {
        source.focus();

        const selection = window.getSelection();
        const range = document.createRange();

        range.selectNodeContents(source);
        selection.removeAllRanges();
        selection.addRange(range);

        showToast(
          'Текст выделен — нажмите Ctrl+C или «Копировать»',
          false
        );
      }
    });
  });

  /* =======================================================
     Раскрывающиеся блоки
     ======================================================= */

  document.querySelectorAll('details').forEach((detail) => {
    detail.addEventListener('toggle', () => {
      if (detail.open) {
        detail.setAttribute('aria-expanded', 'true');
      } else {
        detail.setAttribute('aria-expanded', 'false');
      }
    });
  });

  /* =======================================================
     Увеличение изображений
     ======================================================= */

  const lightbox = document.getElementById('lightbox');
  const lightboxImage = document.getElementById('lightbox-image');
  const lightboxCaption = document.getElementById('lightbox-caption');
  const lightboxDownload = document.getElementById('lightbox-download');

  let lastLightboxTrigger = null;

  function openLightbox(trigger) {
    lastLightboxTrigger = trigger;

    const src = trigger.dataset.lightbox;
    const alt =
      trigger.dataset.alt || 'Увеличенное изображение';

    lightboxImage.src = src;
    lightboxImage.alt = alt;
    lightboxCaption.textContent = alt;

    lightboxDownload.href =
      trigger.dataset.download || src.replace('.webp', '.png');

    lightbox.showModal();

    lightbox
      .querySelector('.lightbox-close')
      .focus({ preventScroll: true });
  }

  document.querySelectorAll('[data-lightbox]').forEach((trigger) => {
    trigger.addEventListener('click', () => {
      openLightbox(trigger);
    });
  });

  function closeLightbox() {
    lightbox.close();
  }

  lightbox
    .querySelector('.lightbox-close')
    .addEventListener('click', closeLightbox);

  lightbox.addEventListener('click', (event) => {
    if (event.target === lightbox) {
      closeLightbox();
    }
  });

  lightbox.addEventListener('close', () => {
    lightboxImage.src = '';

    if (lastLightboxTrigger) {
      lastLightboxTrigger.focus({ preventScroll: true });
    }
  });

  /* =======================================================
     Кнопка покупки платного урока

     Сайт только открывает Telegram-бота.
     Счёт на 200 ₽, проверка оплаты и выдача ссылки
     настраиваются внутри самого бота.
     ======================================================= */

  const paidDialog = document.getElementById('paid-dialog');
  const telegramLink = document.getElementById('telegram-link');
  const paidDialogText = document.getElementById('paid-dialog-text');
  const paidButton = document.getElementById('paid-button');

  if (paidButton) {
    paidButton.addEventListener('click', () => {
      const isCorrectTelegramUrl =
        /^https:\/\/t\.me\/[A-Za-z0-9_]+/i.test(
          TELEGRAM_BOT_URL
        );

      if (isCorrectTelegramUrl) {
        window.open(
          TELEGRAM_BOT_URL,
          '_blank',
          'noopener,noreferrer'
        );

        return;
      }

      // Резервный вариант на случай ошибочной ссылки
      if (telegramLink) {
        telegramLink.hidden = true;
      }

      if (paidDialogText) {
        paidDialogText.textContent =
          'Не удалось открыть Telegram-бота. ' +
          'Попробуйте найти его в Telegram:@lessonneurobot';
      }

      if (paidDialog) {
        paidDialog.showModal();
      } else {
        window.location.href = TELEGRAM_BOT_URL;
      }
    });
  }

  if (paidDialog) {
    const dialogClose = paidDialog.querySelector('.dialog-close');
    const dialogOk = paidDialog.querySelector('.dialog-ok');

    if (dialogClose) {
      dialogClose.addEventListener('click', () => {
        paidDialog.close();
      });
    }

    if (dialogOk) {
      dialogOk.addEventListener('click', () => {
        paidDialog.close();
      });
    }

    paidDialog.addEventListener('click', (event) => {
      const rect = paidDialog.getBoundingClientRect();

      const outside =
        event.clientX < rect.left ||
        event.clientX > rect.right ||
        event.clientY < rect.top ||
        event.clientY > rect.bottom;

      if (outside) {
        paidDialog.close();
      }
    });
  }

  /* =======================================================
     Мобильное содержание
     ======================================================= */

  const mobileToggle = document.querySelector('.mobile-nav-toggle');
  const mobileContents = document.getElementById('mobile-contents');

  function closeMobileNav() {
    mobileToggle.setAttribute('aria-expanded', 'false');
    mobileContents.hidden = true;
  }

  mobileToggle.addEventListener('click', () => {
    const open =
      mobileToggle.getAttribute('aria-expanded') === 'true';

    mobileToggle.setAttribute(
      'aria-expanded',
      String(!open)
    );

    mobileContents.hidden = open;
  });

  mobileContents.addEventListener('click', (event) => {
    if (event.target.closest('a')) {
      closeMobileNav();
    }
  });

  document.addEventListener('click', (event) => {
    if (
      !event.target.closest('.mobile-nav-wrap') &&
      !mobileContents.hidden
    ) {
      closeMobileNav();
    }
  });

  document.addEventListener('keydown', (event) => {
    if (
      event.key === 'Escape' &&
      !mobileContents.hidden
    ) {
      closeMobileNav();
      mobileToggle.focus();
    }
  });

  /* =======================================================
     Плавные переходы по разделам
     ======================================================= */

  document.querySelectorAll('a[href^="#"]').forEach((anchor) => {
    anchor.addEventListener('click', (event) => {
      const id = decodeURIComponent(
        anchor.getAttribute('href').slice(1)
      );

      const target = document.getElementById(id);

      if (!target) return;

      const parentDetails = target.closest(
        'details:not([open])'
      );

      if (parentDetails) {
        parentDetails.open = true;
      }

      if (id === 'troubleshooting') {
        target.scrollIntoView({
          behavior: reduceMotion ? 'auto' : 'smooth',
          block: 'start'
        });

        history.replaceState(null, '', `#${id}`);
        event.preventDefault();
      }
    });
  });

  /* =======================================================
     Активный пункт меню и прогресс чтения
     ======================================================= */

  const progressBar = document.getElementById(
    'reading-progress-bar'
  );

  const currentMobile = document.getElementById('mobile-current');

  const navLinks = [
    ...document.querySelectorAll('[data-nav]')
  ];

  let ticking = false;
  let activeId = '';

  function updateReadingUI() {
    const scrollable =
      document.documentElement.scrollHeight -
      window.innerHeight;

    const progress = scrollable > 0
      ? Math.min(
          1,
          Math.max(0, window.scrollY / scrollable)
        )
      : 0;

    progressBar.style.width = `${progress * 100}%`;

    const marker =
      window.scrollY +
      Math.min(window.innerHeight * 0.29, 230);

    let current = navigation[0];

    navigation.forEach((item) => {
      const section = document.getElementById(item.id);

      if (
        section &&
        section.getBoundingClientRect().top +
          window.scrollY <= marker
      ) {
        current = item;
      }
    });

    if (
      window.innerHeight + window.scrollY >=
      document.documentElement.scrollHeight - 30
    ) {
      current = navigation[navigation.length - 1];
    }

    if (current.id !== activeId) {
      activeId = current.id;

      navLinks.forEach((link) => {
        const active = link.dataset.nav === activeId;

        link.classList.toggle('active', active);

        if (active) {
          link.setAttribute('aria-current', 'location');
        } else {
          link.removeAttribute('aria-current');
        }
      });

      currentMobile.textContent = current.label;

      const activeDesktop = document.querySelector(
        `#desktop-contents [data-nav="${activeId}"]`
      );

      const sidebar = document.querySelector('.sidebar-nav');

      if (
        activeDesktop &&
        sidebar &&
        sidebar.scrollHeight > sidebar.clientHeight
      ) {
        const desired =
          activeDesktop.offsetTop -
          sidebar.clientHeight / 2;

        sidebar.scrollTo({
          top: desired,
          behavior: reduceMotion ? 'auto' : 'smooth'
        });
      }
    }

    ticking = false;
  }

  function requestUIUpdate() {
    if (!ticking) {
      requestAnimationFrame(updateReadingUI);
      ticking = true;
    }
  }

  window.addEventListener(
    'scroll',
    requestUIUpdate,
    { passive: true }
  );

  window.addEventListener(
    'resize',
    requestUIUpdate,
    { passive: true }
  );

  updateReadingUI();

  /* =======================================================
     Финальный чек-лист
     ======================================================= */

  const checks = [
    ...document.querySelectorAll('.check-item input')
  ];

  const count = document.getElementById('check-count');
  const complete = document.getElementById('checklist-complete');

  function updateChecks(save = true) {
    const checked = checks.filter(
      (input) => input.checked
    ).length;

    count.textContent = String(checked);
    complete.hidden = checked !== checks.length;

    if (checked === checks.length && save) {
      showToast('Всё проверено — можно публиковать!');
    }

    if (save) {
      try {
        localStorage.setItem(
          'carousel-final-checks',
          JSON.stringify(
            checks.map((input) => input.checked)
          )
        );
      } catch (_) {
        // Если локальное хранилище недоступно,
        // чек-лист продолжит работать без сохранения.
      }
    }
  }

  try {
    const stored = JSON.parse(
      localStorage.getItem('carousel-final-checks') || '[]'
    );

    if (Array.isArray(stored)) {
      checks.forEach((input, index) => {
        input.checked = stored[index] === true;
      });
    }
  } catch (_) {
    // По умолчанию все пункты остаются неотмеченными.
  }

  checks.forEach((input) => {
    input.addEventListener('change', () => {
      updateChecks(true);
    });
  });

  updateChecks(false);
})();
