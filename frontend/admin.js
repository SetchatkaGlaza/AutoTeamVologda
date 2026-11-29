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
// ---------- Загрузка главного фото ----------
// Поле выбора файла прозрачное и растянуто на всю зону: клик и перетаскивание работают нативно.
// Здесь — только красота: превью, имя файла, подсветка при перетаскивании, режим «удалить».
const fmtSize = (b) => (b > 1024 * 1024 ? `${(b / 1024 / 1024).toFixed(1)} МБ` : `${Math.max(1, Math.round(b / 1024))} КБ`);
const isImage = (f) => /^image\//.test(f.type) || /\.(heic|heif)$/i.test(f.name);

$$('[data-upload]').forEach((box) => {
  const input = box.querySelector('[data-upload-input]');
  const img = box.querySelector('[data-upload-img]');
  const name = box.querySelector('[data-upload-name]');
  const action = box.querySelector('[data-upload-action]');
  const remove = box.querySelector('[data-upload-remove]');
  const zone = box.querySelector('.upload__box');
  const initial = img.getAttribute('src') || '';

  input.addEventListener('change', () => {
    const file = input.files?.[0];
    if (!file) return;
    if (!isImage(file)) { input.value = ''; alert('Это не фото. Выберите файл JPG, PNG или HEIC.'); return; }
    // HEIC браузер может не показать — тогда оставляем рамку, сервер всё равно примет и сконвертирует
    img.onerror = () => { img.removeAttribute('src'); box.classList.remove('has-image'); name.textContent = `${file.name} — превью недоступно, фото загрузится при сохранении`; };
    img.src = URL.createObjectURL(file);
    box.classList.add('has-image', 'is-new');
    box.classList.remove('is-removed');
    if (remove) remove.checked = false;
    name.textContent = `${file.name} · ${fmtSize(file.size)} · будет загружено при сохранении`;
    action.textContent = 'Выбрать другое';
  });

  remove?.addEventListener('change', () => {
    if (remove.checked) {
      // Отменяем только что выбранный файл и показываем, что фото уйдёт
      input.value = '';
      box.classList.remove('is-new');
      if (initial) img.src = initial;
      box.classList.add('is-removed');
      name.textContent = '';
      action.textContent = 'Заменить фото';
    } else box.classList.remove('is-removed');
  });

  ['dragenter', 'dragover'].forEach((t) => zone.addEventListener(t, () => zone.classList.add('is-drag')));
  ['dragleave', 'drop'].forEach((t) => zone.addEventListener(t, () => zone.classList.remove('is-drag')));
});

// ---------- Галерея работы: удаление/возврат, превью новых фото, счётчик ----------
$$('[data-gallery]').forEach((gal) => {
  const max = Number(gal.dataset.max) || 8;
  const grid = gal.querySelector('[data-gal-grid]');
  const add = gal.querySelector('[data-gal-add]');
  const input = gal.querySelector('[data-gal-input]');
  const count = gal.querySelector('[data-gal-count]');
  let files = []; // выбранные, ещё не загруженные фото

  const kept = () => $$('[data-gal-remove]', gal).filter((c) => !c.checked).length;
  const sync = () => {
    // Переносим актуальный список в поле формы (DataTransfer поддерживают все современные браузеры)
    try {
      const dt = new DataTransfer();
      files.forEach((f) => dt.items.add(f));
      input.files = dt.files;
    } catch { /* очень старый браузер: просто отправится то, что выбрано */ }
    $$('[data-gal-new]', grid).forEach((n) => n.remove());
    files.forEach((file, i) => {
      const tile = document.createElement('div');
      tile.className = 'gal__item is-new';
      tile.dataset.galNew = '';
      const im = document.createElement('img');
      im.alt = file.name;
      im.src = URL.createObjectURL(file);
      im.onerror = () => { im.replaceWith(Object.assign(document.createElement('span'), { className: 'gal__undo', style: 'display:grid', textContent: file.name })); };
      const x = document.createElement('button');
      x.type = 'button';
      x.className = 'gal__x';
      x.title = 'Убрать это фото';
      x.innerHTML = '<svg><use href="#i-close"/></svg>';
      x.addEventListener('click', (e) => { e.preventDefault(); files.splice(i, 1); sync(); });
      tile.append(im, x);
      grid.insertBefore(tile, add);
    });
    const total = kept() + files.length;
    add.hidden = total >= max;
    count.classList.toggle('is-warn', total > max);
    count.textContent = total > max
      ? `Выбрано ${total} фото, а можно ${max}. Уберите лишние — иначе сохранятся только первые ${max}.`
      : `${total} из ${max} фото${files.length ? ` · ${files.length} ${files.length === 1 ? 'новое загрузится' : 'новых загрузятся'} при сохранении` : ''}`;
  };

  input.addEventListener('change', () => {
    const picked = Array.from(input.files || []).filter(isImage);
    files = files.concat(picked); // лишние подсветит счётчик, сервер сохранит не больше max
    sync();
  });
  $$('[data-gal-remove]', gal).forEach((c) => c.addEventListener('change', sync));
  ['dragenter', 'dragover'].forEach((t) => add.addEventListener(t, () => add.classList.add('is-drag')));
  ['dragleave', 'drop'].forEach((t) => add.addEventListener(t, () => add.classList.remove('is-drag')));
  sync();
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
