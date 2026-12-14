(() => {
'use strict';

const MAX_PAGE = 88;
const NOTE_LIMIT = 1800;
const EMBED = 'https://www.yumpu.com/en/embed/view/sozceai0Z68byTxr';
const L = {
 title: ['Рабочая тетрадь', 'Радна свеска', 'Workbook'],
 intro: ['Все страницы Smiles 4. Открой оригинал и записывай ответы по номерам заданий.', 'Све стране Smiles 4. Отвори оригинал и записуј одговоре по бројевима задатака.', 'All Smiles 4 pages. Open the original and write answers by exercise number.'],
 open: ['Листать тетрадь', 'Листај свеску', 'Read the workbook'],
 publisher: ['Открыть оригинал в браузере', 'Отвори оригинал у прегледачу', 'Open original in browser'],
 online: ['Для просмотра оригинала нужен интернет. Записи хранятся на этом устройстве.', 'За приказ оригинала потребан је интернет. Белешке остају на овом уређају.', 'The original requires internet. Your notes stay on this device.'],
 contents: ['Оглавление', 'Садржај', 'Contents'],
 starter: ['Вводное повторение', 'Уводно понављање', 'Starter review'],
 game: ['Настольная игра', 'Друштвена игра', 'Board game'],
 holidays: ['Праздники', 'Празници', 'Holidays'],
 review: ['Итоговое повторение', 'Завршно понављање', 'Final review'],
 cover: ['Титульная страница', 'Насловна страна', 'Title page'],
 notes: ['Мои ответы', 'Моји одговори', 'My answers'],
 page: ['Страница в тетради', 'Страна у свесци', 'Workbook page'],
 record: ['Запиши ответы, например: № 1 — …', 'Запиши одговоре, на пример: бр. 1 — …', 'Write your answers, for example: No. 1 — …'],
 save: ['Сохранить ответы', 'Сачувај одговоре', 'Save answers'],
 saved: ['Ответы сохранены', 'Одговори су сачувани', 'Answers saved'],
 done: ['Страница выполнена', 'Страна је урађена', 'Page completed'],
 progress: ['Страниц выполнено: {n} из 88', 'Урађено страна: {n} од 88', 'Pages completed: {n} of 88']
};
const escape = value => String(value ?? '').replace(/[&<>"']/g, char => ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'})[char]);
const pageNumber = raw => /^\d{1,2}$/.test(String(raw)) && Number(raw) >= 1 && Number(raw) <= MAX_PAGE ? Number(raw) : null;
const fresh = () => ({page: 1, notes: {}, done: []});

function normalise(input) {
 const out = fresh();
 out.page = pageNumber(input?.page) || 1;
 for (const [key, note] of Object.entries(input?.notes || {}).slice(0, MAX_PAGE)) {
  const page = pageNumber(key);
  if (page && typeof note === 'string' && note.trim()) out.notes[page] = note.slice(0, NOTE_LIMIT);
 }
 if (Array.isArray(input?.done)) out.done = [...new Set(input.done.map(pageNumber).filter(Boolean))].sort((a,b) => a-b);
 return out;
}

function create({frame, lang, getState, saveState, toast, data}) {
 const t = key => L[key][['ru','sr','en'].indexOf(lang())] || L[key][0];
 const ranges = [
  [1, 1, 'cover'], [2, 5, 'starter'], [6, 11, '1'], [12, 17, '2'], [18, 19, 'game'],
  [20, 25, '3'], [26, 31, '4'], [32, 33, 'game'], [34, 39, '5'], [40, 45, '6'],
  [46, 47, 'game'], [48, 53, '7'], [54, 59, '8'], [60, 61, 'game'], [62, 67, '9'],
  [68, 73, '10'], [74, 75, 'game'], [76, 81, 'holidays'], [82, 88, 'review']
 ];
 let visiblePage = 1;
 const current = () => getState().workbook || fresh();
 const label = key => {
  const topic = data.topics.find(item => item.id === key);
  return topic ? topic.title[lang()] || topic.title.ru : t(key);
 };
 const pageRange = (first,last) => first === last ? String(first) : first + '–' + last;
 const count = () => t('progress').replace('{n}', current().done.length);
 const field = selector => document.querySelector(selector);
 function notes(page) {
  const form = field('#english-workbook-notes');
  if (!form) return;
  visiblePage = page;
  form.elements.page.value = String(page);
  form.elements.note.value = current().notes[page] || '';
  form.elements.done.checked = current().done.includes(page);
  field('#english-workbook-count').textContent = count();
 }
 function select(raw) {
  const page = pageNumber(raw);
  const form = field('#english-workbook-notes');
  if (!page || !form) return;
  if (store(form, page, false)) notes(page);
  else form.elements.page.value = String(visiblePage);
 }
 function store(form, nextPage = visiblePage, announce = true) {
  const value = form.elements.note.value.slice(0, NOTE_LIMIT);
  const previous = current();
  const next = {...previous, page: nextPage, notes: {...previous.notes}, done: previous.done.filter(n => n !== visiblePage)};
  if (value.trim()) next.notes[visiblePage] = value;
  else delete next.notes[visiblePage];
  if (form.elements.done.checked) next.done.push(visiblePage);
  if (!saveState({...getState(), workbook: next})) return false;
  field('#english-workbook-count').textContent = count();
  if (announce) toast(t('saved'));
  return true;
 }
 function open() {
  const viewer = field('#english-workbook-viewer');
  if (!viewer || viewer.firstChild) return;
  viewer.innerHTML = `<iframe title="${t('title')} Smiles 4" src="${EMBED}" allow="fullscreen" allowfullscreen referrerpolicy="no-referrer"></iframe>`;
  viewer.scrollIntoView({block:'start'});
 }
 function render(initialPage) {
  const page = pageNumber(initialPage) || current().page;
  frame(`
   <section class="english-workbook-head">
    <div class="eyebrow">Smiles 4 · Freska</div>
    <h1 class="page-title">${t('title')}</h1>
    <p class="intro">${t('intro')}</p>
    <div class="hero-buttons">
     <button class="primary" data-action="english-workbook-open">${t('open')}</button>
     <a class="secondary" href="${escape(data.workbook)}" target="_blank" rel="noopener noreferrer">${t('publisher')} ↗</a>
    </div>
    <p class="small-note">${t('online')}</p>
   </section>
   <div id="english-workbook-viewer"></div>
   <div class="english-workbook-layout">
    <section class="panel">
     <h2>${t('notes')}</h2>
     <p class="small-note" id="english-workbook-count" role="status">${count()}</p>
     <form id="english-workbook-notes" class="english-add-form">
      <label>${t('page')}
       <select name="page" id="english-workbook-page">
        ${ranges.map(([start,end,key])=>`<optgroup label="${escape(label(key))} · ${pageRange(start,end)}">${Array.from({length:end-start+1},(_,i)=>`<option value="${start+i}">${start+i} · ${escape(label(key))}</option>`).join('')}</optgroup>`).join('')}
       </select>
      </label>
      <label>${t('record')}<textarea name="note" rows="5" maxlength="${NOTE_LIMIT}"></textarea></label>
      <label class="english-workbook-done"><input type="checkbox" name="done">${t('done')}</label>
      <button class="secondary" type="submit">${t('save')}</button>
     </form>
    </section>
    <details class="panel english-workbook-index" open>
     <summary>${t('contents')}</summary>
     <ul>${ranges.map(([start,end,key])=>`<li><span>${escape(label(key))}</span><span>${pageRange(start,end)}</span></li>`).join('')}</ul>
    </details>
   </div>`);
  notes(page);
 }
 return { render, open, select, store };
}

const api = {create, normalise};
if (typeof module === 'object' && module.exports) module.exports = api;
else window.ValeEnglishWorkbook = api;
})();
