// ===== Админ-панель ATV =====
import './styles/admin.scss';

const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));

// Динамические строки (цены, цифры, преимущества…)
function reindex(container) {
  $$('[data-row]', container).forEach((row, i) => {
    $$('[data-name]', row).forEach((input) => {
      input.name = input.dataset.name.replace('[]', `[${i}]`);
    });
    const num = row.querySelector('[data-row-num]');
    if (num) num.textContent = i + 1;
  });
}

$$('[data-rows]').forEach((container) => {
  const tpl = document.getElementById(container.dataset.rows);
  const list = container.querySelector('[data-rows-list]');
  container.querySelector('[data-add-row]')?.addEventListener('click', () => {
    list.appendChild(tpl.content.cloneNode(true));
    reindex(container);
    const last = list.lastElementChild;
    last?.querySelector('input, textarea')?.focus();
  });
  container.addEventListener('click', (e) => {
    const row = e.target.closest('[data-row]');
    if (!row) return;
    if (e.target.closest('[data-remove-row]')) { row.remove(); reindex(container); }
    if (e.target.closest('[data-up]') && row.previousElementSibling) { row.parentNode.insertBefore(row, row.previousElementSibling); reindex(container); }
    if (e.target.closest('[data-down]') && row.nextElementSibling) { row.parentNode.insertBefore(row.nextElementSibling, row); reindex(container); }
  });
  reindex(container);
});

// Превью загружаемых фото
$$('input[type="file"][data-preview]').forEach((input) => {
  input.addEventListener('change', () => {
    const img = document.getElementById(input.dataset.preview);
    const file = input.files?.[0];
    if (img && file) {
      img.src = URL.createObjectURL(file);
      img.closest('.upload')?.classList.add('has-image');
    }
  });
});

// Подтверждение удаления
$$('form[data-confirm]').forEach((f) => f.addEventListener('submit', (e) => {
  if (!window.confirm(f.dataset.confirm)) e.preventDefault();
}));

// Блокировка повторной отправки + индикатор
$$('form').forEach((f) => f.addEventListener('submit', (e) => {
  if (e.defaultPrevented) return;
  const btn = f.querySelector('button[type="submit"]:not([formaction])');
  if (btn && f.method.toLowerCase() === 'post' && !f.dataset.confirm) {
    setTimeout(() => { btn.disabled = true; btn.classList.add('is-loading'); }, 0);
  }
}));

// Предупреждение о несохранённых изменениях
$$('form[data-dirty-check]').forEach((f) => {
  let dirty = false;
  f.addEventListener('input', () => { dirty = true; });
  f.addEventListener('submit', () => { dirty = false; });
  window.addEventListener('beforeunload', (e) => { if (dirty) { e.preventDefault(); e.returnValue = ''; } });
});

// Флеш-сообщение исчезает само
const flash = document.querySelector('[data-flash]');
if (flash) setTimeout(() => flash.classList.add('is-hidden'), 4000);

// Мобильное меню
document.querySelector('[data-admin-burger]')?.addEventListener('click', () => document.body.classList.toggle('nav-open'));

// Показать / скрыть пароль на странице входа
document.querySelector('[data-pw-toggle]')?.addEventListener('click', (e) => {
  const input = document.querySelector('[data-pw]');
  const show = input.type === 'password';
  input.type = show ? 'text' : 'password';
  e.currentTarget.textContent = show ? 'Скрыть' : 'Показать';
});

// Вход: если сайт открыт внутри другого окна (превью, конструктор), показываем запасной путь —
// браузеры иногда не сохраняют вход во встроенных окнах.
(() => {
  const note = document.querySelector('[data-frame-note]');
  if (!note) return;
  let framed = false;
  try { framed = window.top !== window.self; } catch { framed = true; }
  if (framed || !navigator.cookieEnabled) note.hidden = false;
})();

// Без inline-обработчиков (их блокирует политика безопасности CSP)
document.querySelectorAll('[data-print]').forEach((b) => b.addEventListener('click', () => window.print()));
document.querySelectorAll('img[data-hide-broken]').forEach((img) => {
  const hide = () => { img.style.visibility = 'hidden'; };
  if (img.complete && !img.naturalWidth) hide(); else img.addEventListener('error', hide, { once: true });
});

// После входа убираем служебный ?ok=1 из адресной строки (чтобы закладка была чистой)
if (new URLSearchParams(location.search).has('ok') && document.querySelector('.a-topbar')) {
  history.replaceState(null, '', location.pathname);
}
