'use strict';

/* ===== 1. Кнопка «Творения» — плавный переход к проектам (из первой версии) ===== */
const projectsBtn = document.querySelector('.projects-btn');
const projectsSection = document.getElementById('projects');

if (projectsBtn && projectsSection) {
  projectsBtn.addEventListener('click', function () {
    projectsSection.scrollIntoView({ behavior: 'smooth' });
  });
}

/* ===== 2. Переключение светлой и тёмной темы (ключ 'theme', как на первом сайте) ===== */
const themeToggle = document.querySelector('.theme-toggle');

function updateThemeIcon(isDark) {
  if (!themeToggle) return;
  themeToggle.textContent = isDark ? '🌙' : '🌞';
  const label = isDark ? 'Включить светлую тему' : 'Включить тёмную тему';
  themeToggle.setAttribute('aria-label', label);
  themeToggle.setAttribute('title', label);
}

updateThemeIcon(document.body.getAttribute('data-theme') === 'dark');

if (themeToggle) {
  themeToggle.addEventListener('click', function () {
    const current = document.body.getAttribute('data-theme');
    const next = current === 'dark' ? 'light' : 'dark';

    document.body.setAttribute('data-theme', next);
    updateThemeIcon(next === 'dark');

    try {
      localStorage.setItem('theme', next);
    } catch (e) {
      // Если localStorage недоступен, тема просто не сохранится.
    }
  });
}

/* ===== 3. Мобильное меню ===== */
const nav = document.getElementById('nav');
const navToggle = document.getElementById('navToggle');

if (nav && navToggle) {
  navToggle.addEventListener('click', function () {
    const isOpen = nav.classList.toggle('is-open');
    navToggle.setAttribute('aria-expanded', String(isOpen));
    navToggle.setAttribute('aria-label', isOpen ? 'Закрыть меню' : 'Открыть меню');
  });

  nav.querySelectorAll('a').forEach(function (link) {
    link.addEventListener('click', function () {
      nav.classList.remove('is-open');
      navToggle.setAttribute('aria-expanded', 'false');
      navToggle.setAttribute('aria-label', 'Открыть меню');
    });
  });
}

/* ===== 4. Фильтрация проектов по категориям (PRO) ===== */
const filterButtons = document.querySelectorAll('.filter-btn');
const projectCards = document.querySelectorAll('.project-card');
const projectCount = document.getElementById('projectCount');

function filterProjects(filter) {
  let visibleCount = 0;

  projectCards.forEach(function (card) {
    const matches = filter === 'all' || card.dataset.category === filter;
    card.hidden = !matches;
    if (matches) visibleCount += 1;
  });

  if (projectCount) {
    projectCount.textContent = 'Показано: ' + visibleCount + ' из ' + projectCards.length;
  }
}

filterButtons.forEach(function (button) {
  button.addEventListener('click', function () {
    filterButtons.forEach(function (b) {
      b.classList.remove('is-active');
      b.setAttribute('aria-pressed', 'false');
    });

    button.classList.add('is-active');
    button.setAttribute('aria-pressed', 'true');
    filterProjects(button.dataset.filter);
  });
});

/* ===== 5. Появление блоков при прокрутке (PRO, развитие идеи с первого сайта) ===== */
const revealItems = document.querySelectorAll('.reveal');
const reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

if (!('IntersectionObserver' in window) || reduceMotion) {
  revealItems.forEach(function (item) {
    item.classList.add('is-visible');
  });
} else {
  const observer = new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      if (entry.isIntersecting) {
        entry.target.classList.add('is-visible');
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });

  revealItems.forEach(function (item) {
    observer.observe(item);
  });
}

/* ===== 6. Пасхалка: 5 кликов по имени (из первой версии) ===== */
const nameElement = document.querySelector('.name');
let clickCount = 0;

if (nameElement) {
  nameElement.addEventListener('click', function () {
    clickCount += 1;

    if (clickCount === 5) {
      alert('Вы нашли секрет!');
      clickCount = 0;
    }
  });
}

/* ===== 7. Год в подвале ===== */
const yearEl = document.getElementById('year');
if (yearEl) {
  yearEl.textContent = new Date().getFullYear();
}
const toTop = document.getElementById('toTop');

if (toTop) {
  function toggleToTop() {
    toTop.classList.toggle('is-visible', window.scrollY > 400);
  }

  window.addEventListener('scroll', toggleToTop, { passive: true });
  toggleToTop();

  toTop.addEventListener('click', function () {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });
}