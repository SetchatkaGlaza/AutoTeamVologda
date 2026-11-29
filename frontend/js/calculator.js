import { $, $$, gsap, fmt, toast, copyText, finePointer, reduced } from './core.js';

export function initCalculator() {
  const root = $('[data-calc]');
  const dataEl = $('#calc-data');
  if (!root || !dataEl) return;
  const data = JSON.parse(dataEl.textContent);
  const partsById = Object.fromEntries(data.parts.map((p) => [p.id, p]));
  const paths = $$('.cp', root);
  const listEl = $('[data-calc-parts]', root);
  const countEl = $('[data-calc-count]', root);
  const minEl = $('[data-calc-min]', root);
  const maxEl = $('[data-calc-max]', root);
  const tip = $('[data-calc-tip]', root);
  const wrap = $('.carmap-wrap', root);

  const selected = new Set(['bumperF']);
  const shown = { min: 0, max: 0 };

  const cls = () => data.classes.find((c) => c.id === ($('input[name="calc-class"]:checked', root) || {}).value) || data.classes[0];
  const work = () => data.works.find((w) => w.id === ($('input[name="calc-work"]:checked', root) || {}).value) || data.works[0];
  const round = (n) => Math.round(n / 100) * 100;

  const partPrice = (id) => {
    const p = partsById[id];
    const k = (Number(p?.k) || 1) * (Number(cls().k) || 1);
    return { min: round(work().min * k), max: round(work().max * k) };
  };

  const compute = () => {
    let min = 0;
    let max = 0;
    selected.forEach((id) => { const pr = partPrice(id); min += pr.min; max += pr.max; });
    return { min, max };
  };

  const render = () => {
    paths.forEach((p) => {
      const on = selected.has(p.dataset.part);
      p.classList.toggle('is-selected', on);
      p.setAttribute('aria-checked', String(on));
    });
    countEl.textContent = selected.size ? `· ${selected.size}` : '';
    listEl.innerHTML = selected.size
      ? Array.from(selected).map((id) => `<button type="button" class="calc__chip" data-remove="${id}" aria-label="Убрать: ${partsById[id]?.name}">${partsById[id]?.name || id}<svg><use href="#i-close"/></svg></button>`).join('')
      : '<p class="calc__empty">Нажмите на детали на схеме автомобиля</p>';
    const total = compute();
    gsap.to(shown, {
      min: total.min,
      max: total.max,
      duration: reduced ? 0 : 0.8,
      ease: 'power3.out',
      onUpdate: () => { minEl.textContent = fmt(shown.min); maxEl.textContent = fmt(shown.max); },
    });
  };

  const toggle = (id, el) => {
    if (selected.has(id)) selected.delete(id); else selected.add(id);
    if (el) { el.classList.remove('is-pop'); void el.getBBox(); el.classList.add('is-pop'); }
    render();
  };

  paths.forEach((p) => {
    p.addEventListener('click', () => toggle(p.dataset.part, p));
    p.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggle(p.dataset.part, p); }
    });
    if (finePointer) {
      p.addEventListener('pointerenter', () => {
        const pr = partPrice(p.dataset.part);
        tip.textContent = `${partsById[p.dataset.part]?.name} · ${fmt(pr.min)}–${fmt(pr.max)} ₽`;
        tip.classList.add('is-visible');
      });
      p.addEventListener('pointermove', (e) => {
        const r = wrap.getBoundingClientRect();
        tip.style.left = `${e.clientX - r.left}px`;
        tip.style.top = `${e.clientY - r.top}px`;
      });
      p.addEventListener('pointerleave', () => tip.classList.remove('is-visible'));
    }
  });

  listEl.addEventListener('click', (e) => {
    const b = e.target.closest('[data-remove]');
    if (b) toggle(b.dataset.remove);
  });
  $$('input[name="calc-class"], input[name="calc-work"]', root).forEach((i) => i.addEventListener('change', render));
  $('[data-calc-all]', root)?.addEventListener('click', () => { data.parts.forEach((p) => selected.add(p.id)); render(); });
  $('[data-calc-reset]', root)?.addEventListener('click', () => { selected.clear(); render(); });

  const message = () => {
    const t = compute();
    const names = Array.from(selected).map((id) => partsById[id]?.name).filter(Boolean);
    return [
      'Здравствуйте! Хочу записаться на ремонт.',
      `Автомобиль: ${cls().name}`,
      `Работа: ${work().name}`,
      `Детали: ${names.join(', ')}`,
      `Расчёт на сайте: ${fmt(t.min)}–${fmt(t.max)} ₽`,
    ].join('\n').replace(/\u00A0/g, ' ');
  };

  $('[data-calc-send]', root)?.addEventListener('click', () => {
    if (!selected.size) { toast('Выберите хотя бы одну деталь на схеме'); return; }
    const url = `${data.whatsapp}?text=${encodeURIComponent(message())}`;
    window.open(url, '_blank', 'noopener');
  });
  $('[data-calc-copy]', root)?.addEventListener('click', () => {
    if (!selected.size) { toast('Выберите хотя бы одну деталь на схеме'); return; }
    copyText(message()).then(() => toast('Расчёт скопирован — вставьте его в мессенджер'));
  });

  render();
}
