(() => {
  'use strict';
  const pages = window.ValeWorkbook;
  const params = new URLSearchParams(location.search);
  const locale = ['ru', 'sr', 'en'].includes(params.get('lang')) ? params.get('lang') : 'ru';
  const index = ['sr', 'ru', 'en'].indexOf(locale);
  const page = /^\d{2}$/.test(params.get('page') || '') && pages[params.get('page')] ? Number(params.get('page')) : null;
  const text = (sr, ru, en) => [sr, ru, en][index];
  const title = text('Задаци из математике', 'Задания по математике', 'Math exercises');
  const all = text('Све странице', 'Все страницы', 'All pages');
  const legend = text('Овај задатак је раније решаван на папиру.', 'Это задание уже решали на бумаге.', 'This exercise was previously attempted on paper.');
  const pageMarker = text('На овој страни има раније решаваних задатака.', 'На этой странице есть задания, которые уже решали.', 'This page has previously attempted exercises.');
  const examples = text('Примери из лекције', 'Примеры из урока', 'Examples from the lesson');
  const notes = text('Простор за решење', 'Поле для решения', 'Work space');
  const draftHint = text('Твој унос се чува само у овом прегледачу.', 'Записи сохраняются только в этом браузере.', 'Your notes are saved only in this browser.');
  const fill = text('Празно поље', 'Пустое поле', 'Blank');
  const share = text('Копирај линк', 'Скопировать ссылку', 'Copy link');
  const labels = { ru: 'Русский', sr: 'Српски', en: 'English' };
  const subparts = ['а', 'б', 'в', 'г', 'д', 'ђ'];
  const escape = value => String(value).replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
  const localized = value => value?.[locale] || value || '';
  const number = n => text('Страна ', 'Страница ', 'Page ') + n;
  function url(n = null, l = locale) {
    const query = new URLSearchParams({ lang: l });
    if (n) query.set('page', n);
    return '?' + query;
  }
  const dot = '<span class="dot" aria-hidden="true"></span>';
  const attempted = entry => (entry.tasks || []).some(task => task.attempted);
  function pageLink(n) {
    const item = pages[n];
    const marker = attempted(item) ? dot + '<span class="sr-only">' + pageMarker + '</span>' : '';
    return `<a class="page-link" href="${url(n)}"><span class="page-num">${n}</span><span>${escape(localized(item.title))}</span>${marker}<span class="arrow" aria-hidden="true">→</span></a>`;
  }

  const groups = [
    [38, 43, text('Одузимање', 'Вычитание', 'Subtraction')],
    [44, 46, text('Сабирање и одузимање', 'Сложение и вычитание', 'Addition and subtraction')],
    [47, 52, text('Једначине', 'Уравнения', 'Equations')],
    [53, 58, text('Неједначине', 'Неравенства', 'Inequalities')],
    [59, 62, text('Вежбање и обнављање', 'Практика и повторение', 'Practice and recap')],
    [63, 63, text('Множење', 'Умножение', 'Multiplication')]
  ];
  function contents() {
    return `<div class="hero"><h1>${title}</h1><p>${text('Стране 38–63. Изабери страну из уџбеника.', 'Страницы 38–63. Выбери страницу учебника.', 'Pages 38–63. Choose a textbook page.')}</p></div>
      <p class="legend">${dot}${legend}</p>
      <div class="groups">${groups.map(([first, last, name]) => `<section class="group"><h2>${name}</h2><div class="pages">${Array.from({ length: last - first + 1 }, (_, i) => pageLink(first + i)).join('')}</div></section>`).join('')}</div>`;
  }
  function partLabel(value) {
    return value.replace(/^([абвгдђ])(?=\)|$)/u, letter => text(letter, letter === 'ђ' ? 'е' : letter, 'abcdef'[subparts.indexOf(letter)]));
  }
  function input(key, sign = false) {
    return `<input class="blank${sign ? ' sign' : ''}" data-draft="${key}" aria-label="${fill}" ${sign ? 'maxlength="1"' : 'maxlength="48"'} spellcheck="false" autocomplete="off">`;
  }
  function formula(value, key) {
    return escape(partLabel(value).replace(/\d (?=\d{3}(?:\D|$))/g, digit => digit[0] + '\u202f'))
      .replace(/___|□/g, (blank, offset) => input(key + '-' + offset, blank === '□'));
  }
  function selectNumber(value, key) {
    return `<button type="button" class="number-choice" aria-pressed="false" data-choice="${key}">${escape(value)}</button>`;
  }
  function partHTML(part, key) {
    if (part.headers) {
      return `<div class="table-wrap" tabindex="0" role="region" aria-label="${text('Табела', 'Таблица', 'Exercise table')}"><table>
        <thead><tr>${part.headers.map((cell, c) => `<th scope="col">${part.selectable && c > 0 && cell !== '…' ? selectNumber(cell, key + '-' + c) : escape(cell)}</th>`).join('')}</tr></thead>
        <tbody>${part.rows.map((row, r) => `<tr>${row.map((cell, c) => `<td>${formula(cell, key + '-' + r + '-' + c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
    }
    if (part.options) {
      return `<div class="choice-row"><p class="formula">${formula(part.expression, key)}</p><div class="choices">${part.options.map((item, i) => selectNumber(item, key + '-' + i)).join('')}</div></div>`;
    }
    if (typeof part === 'string') return `<div class="formula">${formula(part, key)}</div>`;
    return `<p>${escape(localized(part))}</p>`;
  }
  function taskHTML(task, i, group) {
    if (task.section) return `<h2 class="section-heading">${escape(localized(task.section))}</h2>`;
    const key = `${page}-${group}-${i}`;
    let label = task.number === null ? '' : partLabel(String(task.number)).replace(/([бв])$/, letter => /^\d/.test(String(task.number)) && locale === 'en' ? { б: 'b', в: 'c' }[letter] : letter);
    if (label && /^\d+$/.test(label)) label += '.';
    return `<article class="exercise" id="exercise-${group}-${i}">
      ${label ? `<div class="exercise-num">${escape(label)}${task.attempted ? dot + '<span class="sr-only">' + legend + '</span>' : ''}</div>` : ''}
      <div class="exercise-body">
        ${task.prompt ? `<p class="prompt">${escape(localized(task.prompt))}</p>` : ''}
        ${task.parts.map((part, j) => partHTML(part, key + '-' + j)).join('')}
        <details class="scratch"><summary>${notes}</summary><label><span class="sr-only">${notes}</span><textarea rows="3" maxlength="1000" data-draft="${key}-notes"></textarea></label><small>${draftHint}</small></details>
      </div>
    </article>`;
  }
  function pageNavigation(n) {
    return `<nav class="pager" aria-label="${all}">
      ${pages[n - 1] ? `<a href="${url(n - 1)}">← ${number(n - 1)}</a>` : ''}
      <a href="${url()}">${all}</a>
      ${pages[n + 1] ? `<a href="${url(n + 1)}">${number(n + 1)} →</a>` : ''}
    </nav>`;
  }
  function worksheet(item, n) {
    return `<nav class="crumbs" aria-label="${all}"><a href="../#home">${text('Математика', 'Математика', 'Mathematics')}</a><span aria-hidden="true">›</span><a href="${url()}">${all}</a></nav>
      <div class="hero"><p class="page-kicker">${number(n)}</p><h1>${escape(localized(item.title))}</h1></div>
      ${pageNavigation(n)}
      ${attempted(item) ? `<p class="legend">${dot}${legend}</p>` : ''}
      ${item.examples ? `<section class="worked"><h2 class="section-heading">${examples}</h2>${item.examples.map((task, i) => taskHTML(task, i, 'example')).join('')}</section>` : ''}
      ${(item.tasks || []).map((task, i) => taskHTML(task, i, 'task')).join('')}
      ${item.summary ? `<ul class="recap">${item.summary.map(info => `<li>${escape(localized(info))}</li>`).join('')}</ul>` : ''}
      ${pageNavigation(n)}`;
  }

  document.documentElement.lang = locale === 'sr' ? 'sr-Cyrl' : locale;
  document.title = (page ? number(page) + ' · ' + localized(pages[page].title) : title) + ' · Valja Study';
  document.querySelector('#languages').innerHTML = Object.entries(labels).map(([l, label]) =>
    `<a aria-label="${label}" title="${label}" lang="${l === 'sr' ? 'sr-Cyrl' : l}" ${l === locale ? 'aria-current="true"' : ''} href="${url(page, l)}">${{ sr: 'ср', ru: 'ру', en: 'en' }[l]}</a>`
  ).join('');
  const main = document.querySelector('#workbook');
  main.innerHTML = (page ? worksheet(pages[page], page) : contents()) +
    `<footer><button type="button" id="copy-link">${share}</button><span id="share-status" role="status"></span></footer>`;

  const storageKey = 'vale-workbook-38-63-drafts';
  let drafts = {};
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey) || '{}');
    if (saved && typeof saved === 'object' && !Array.isArray(saved)) drafts = saved;
  } catch {}
  function keep(key, value) {
    if (value) drafts[key] = value;
    else delete drafts[key];
    try { localStorage.setItem(storageKey, JSON.stringify(drafts)); } catch {}
  }
  main.querySelectorAll('[data-draft]').forEach(field => { field.value = drafts[field.dataset.draft] || ''; });
  main.querySelectorAll('[data-choice]').forEach(button => { button.setAttribute('aria-pressed', String(drafts[button.dataset.choice] === true)); });
  main.addEventListener('input', event => {
    const key = event.target.dataset.draft;
    if (key) keep(key, event.target.value);
  });
  main.addEventListener('click', async event => {
    const button = event.target.closest('[data-choice], #copy-link');
    if (!button) return;
    if (button.dataset.choice) {
      const selected = button.getAttribute('aria-pressed') !== 'true';
      button.setAttribute('aria-pressed', String(selected));
      keep(button.dataset.choice, selected);
      return;
    }
    const status = main.querySelector('#share-status');
    try {
      await navigator.clipboard.writeText(new URL(url(page), location.href).href);
      status.textContent = text('Линк је копиран.', 'Ссылка скопирована.', 'Link copied.');
    } catch {
      status.textContent = text('Копирај адресу са врха прегледача.', 'Скопируй адрес из строки браузера.', 'Copy the address from your browser.');
    }
  });
})();
