'use strict';
document.body.classList.add('ready');
const menu = document.querySelector('.menu-button');
const nav = document.getElementById('nav');
const toggle = open => menu.setAttribute('aria-expanded', String(open));
menu.addEventListener('click', () => {
  const opening = menu.getAttribute('aria-expanded') !== 'true';
  toggle(opening);
  if (opening) nav.querySelector('a').focus({preventScroll:true});
});
document.addEventListener('click', event => {
  if (!menu.contains(event.target)) toggle(false);
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && menu.getAttribute('aria-expanded') === 'true') {
    toggle(false);
    menu.focus();
  }
});
document.addEventListener('focusin', event => {
  if (!nav.contains(event.target) && event.target !== menu) toggle(false);
});
const storageKey = 'foresight-2027-lesson';
const choices = [...document.querySelectorAll('.choice')];
const selection = document.querySelector('#selection');
function selectLesson(choice, save) {
  let persisted = true;
  if (save) {
    try {
      if (choice) localStorage.setItem(storageKey, choice.dataset.lesson);
      else localStorage.removeItem(storageKey);
    } catch { persisted = false; }
  }
  for (const item of choices) item.setAttribute('aria-pressed', String(choice === item));
  if (choice) {
    const name = choice.querySelector('strong').textContent;
    const room = choice.querySelector('.room').textContent;
    selection.textContent = (persisted ? 'Сохранено в этом браузере' : 'Выбрано до закрытия страницы') + ' · ' + name + ' · ' + room;
  } else selection.textContent = save ? 'Отметка снята' : '';
}
for (const choice of choices) {
  choice.addEventListener('click', () => selectLesson(choice.getAttribute('aria-pressed') === 'true' ? null : choice, true));
}
try {
  const id = localStorage.getItem(storageKey);
  if (id) selectLesson(choices.find(item => item.dataset.lesson === id), false);
} catch { /* Выбор урока доступен и без локального хранилища. */ }

