const storageKey = 'brand-handoff-checklist:v1';
const languageKey = 'brand-handoff-checklist:language';
const defaultLanguage = 'zh-Hant-TW';
const statusKeys = Object.keys(checklistCopy[defaultLanguage].statuses);
const fieldKeys = Object.keys(checklistCopy[defaultLanguage].fields);
const byId = (id) => document.getElementById(id);
const asText = (value) => typeof value === 'string' ? value : '';
const languageButtons = document.querySelectorAll('[data-language]');
const interfaceText = Array.from(document.querySelectorAll('[data-copy]'), (node) => {
  const attribute = node.dataset.copyAttr;
  return { node, attribute, original: attribute ? node.getAttribute(attribute) : node.textContent };
});
const englishCatalog = catalog.map((category) => {
  const translated = catalogEnglish[category.id];
  return {
    ...category,
    ...translated,
    items: category.items.map(([key, title, description]) => [key, ...(translated?.items[key] ?? [title, description])]),
  };
});
let language = defaultLanguage;
let copy = checklistCopy[language];
let displayCatalog = catalog;
let timestampFormat;

function preferredLanguage() {
  try {
    return localStorage.getItem(languageKey) === 'en' ? 'en' : defaultLanguage;
  } catch {
    return defaultLanguage;
  }
}

function renderLanguage(nextLanguage) {
  language = nextLanguage;
  const english = language === 'en';
  copy = checklistCopy[language];
  displayCatalog = english ? englishCatalog : catalog;
  document.documentElement.lang = language;
  timestampFormat = new Intl.DateTimeFormat(language, {
    year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', second: '2-digit',
    hourCycle: 'h23', timeZoneName: 'longOffset',
  });
  for (const { node, attribute, original } of interfaceText) {
    const value = english ? interfaceEnglish[node.dataset.copy] : original;
    if (attribute) node.setAttribute(attribute, value);
    else node.textContent = value;
  }
  for (const label of document.querySelectorAll('[data-field-label]')) {
    label.textContent = copy.fields[label.dataset.fieldLabel];
  }
  for (const button of languageButtons) {
    button.setAttribute('aria-pressed', String(button.dataset.language === language));
  }
  const status = byId('save-status');
  storageStatus(!status.hasAttribute('data-error'));
  byId('export-feedback').hidden = true;
  const closed = new Set(Array.from(document.querySelectorAll('.category details:not([open])'), (detail) => detail.closest('.category').dataset.category));
  renderEditor(closed);
  renderSummary();
  renderGuide();
}

function restore(saved) {
  const project = Object.fromEntries(fieldKeys.map((key) => [key, asText(saved?.project?.[key])]));
  const categories = Object.fromEntries(catalog.map(({ id, items }) => {
    const previous = saved?.categories?.[id];
    return [id, {
      status: statusKeys.includes(previous?.status) ? previous.status : '',
      items: items.filter(([key]) => previous?.items?.includes?.(key)).map(([key]) => key),
      note: asText(previous?.note),
    }];
  }));
  return { project, categories };
}

function storageStatus(ok) {
  const status = byId('save-status');
  status.toggleAttribute('data-error', !ok);
  status.lastChild.textContent = ok ? copy.storageReady : copy.storageError;
}

function load() {
  try {
    return restore(JSON.parse(localStorage.getItem(storageKey)));
  } catch {
    storageStatus(false);
    return restore();
  }
}

let state = load();

function save() {
  try {
    localStorage.setItem(storageKey, JSON.stringify(state));
    if (byId('save-status').hasAttribute('data-error')) storageStatus(true);
  } catch {
    if (!byId('save-status').hasAttribute('data-error')) storageStatus(false);
  }
}

function element(tag, value, className) {
  const node = document.createElement(tag);
  if (value) node.textContent = value;
  if (className) node.className = className;
  return node;
}

function setDetailLabel(card, count) {
  card.querySelector('summary').textContent = copy.details + (count ? copy.selected(count) : '');
}

function renderEditor(closed = new Set()) {
  for (const input of document.querySelectorAll('[data-project]')) {
    input.value = state.project[input.dataset.project];
  }
  const cards = displayCatalog.map(({ id, name, label, icon, purpose, items }) => {
    const card = element('article', '', 'category');
    card.dataset.category = id;
    card.innerHTML = `
      <div class="category-top">
        <div class="category-title">
          <span class="category-icon" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="${icon}"/></svg></span>
          <h3>${name}</h3>
        </div>
        <fieldset class="choices">
          <legend class="sr-only">${copy.categoryStatus(name)}</legend>
          ${statusKeys.slice(0, 3).map((key) => `<label class="choice"><input type="radio" name="${id}" value="${key}"><span>${copy.statuses[key]}</span></label>`).join('')}
        </fieldset>
      </div>
      <p class="category-purpose">${purpose}</p>
      <details${closed.has(id) ? '' : ' open'}>
        <summary></summary>
        <div class="detail-body">
          <div class="item-list">
            ${items.map(([key, title, description]) => `<label class="item"><input type="checkbox" value="${key}" aria-labelledby="item-${id}-${key}" aria-describedby="desc-${id}-${key}"><span><span id="item-${id}-${key}">${title}</span><small id="desc-${id}-${key}">${description}</small></span></label>`).join('')}
          </div>
          <label>${copy.categoryNote(name)}<textarea rows="2" maxlength="3000" placeholder="${copy.categoryExample}"></textarea></label>
        </div>
      </details>`;
    const entry = state.categories[id];
    for (const radio of card.querySelectorAll('input[type=radio]')) radio.checked = radio.value === entry.status;
    for (const checkbox of card.querySelectorAll('input[type=checkbox]')) checkbox.checked = entry.items.includes(checkbox.value);
    card.querySelector('textarea').value = entry.note;
    setDetailLabel(card, entry.items.length);
    return card;
  });
  byId('categories').replaceChildren(...cards);
}

function result() {
  const categories = displayCatalog.map(({ id, name, items }) => {
    const entry = state.categories[id];
    return {
      id, name, status: entry.status || 'unanswered',
      statusLabel: copy.statuses[entry.status],
      selectedItems: items.filter(([key]) => entry.items.includes(key)).map(([id, name]) => ({ id, name })),
      note: entry.note.trim(),
    };
  });
  const counts = Object.fromEntries(statusKeys.map((key) => {
    const status = key || 'unanswered';
    return [status, categories.filter((category) => category.status === status).length];
  }));
  const project = Object.fromEntries(fieldKeys.map((key) => [key, state.project[key].trim()]));
  return { project, counts, categories };
}

function renderSummary() {
  const { project, counts, categories } = result();
  const confirmed = categories.length - counts.unanswered;
  byId('progress').max = categories.length;
  byId('progress').value = confirmed;
  byId('progress-text').textContent = `${confirmed} / ${categories.length}`;
  byId('counts').replaceChildren(...statusKeys.slice(0, 3).map((key) => {
    const badge = element('div', '', 'counter');
    badge.dataset.state = key;
    badge.append(element('strong', String(counts[key])), copy.statuses[key]);
    return badge;
  }));
  const caption = byId('summary-project');
  caption.textContent = [project.name, project.client, project.date && `${copy.fields.date} ${project.date}`].filter(Boolean).join(' / ');
  caption.hidden = !caption.textContent;
  const groups = statusKeys.map((key) => {
    const matches = categories.filter((entry) => entry.status === (key || 'unanswered'));
    const visible = key ? matches : matches.filter((entry) => entry.selectedItems.length || entry.note);
    if (!visible.length) return null;
    const group = element('section', '', 'summary-group');
    group.append(element('h3', copy.statuses[key]));
    for (const entry of visible) {
      const line = element('div', '', 'summary-entry');
      line.append(element('strong', entry.name));
      if (entry.selectedItems.length && key !== 'exclude') {
        const list = element('ul');
        list.append(...entry.selectedItems.map(({ name }) => element('li', name)));
        line.append(list);
      } else if (key === 'need') {
        line.append(element('small', copy.noItems));
      }
      if (entry.note) line.append(element('small', entry.note));
      group.append(line);
    }
    return group;
  }).filter(Boolean);
  const summary = byId('summary-groups');
  summary.replaceChildren(...(groups.length ? groups : [element('p', copy.empty, 'empty-state')]));
  byId('summary').classList.toggle('expanded-summary', groups.length > 0);
}

function update(event) {
  const input = event.target;
  if (input.dataset.project) {
    state.project[input.dataset.project] = input.value;
  } else {
    const card = input.closest('[data-category]');
    if (!card) return;
    const entry = state.categories[card.dataset.category];
    if (input.type === 'radio') entry.status = input.value;
    if (input.type === 'checkbox') {
      entry.items = Array.from(card.querySelectorAll('input[type=checkbox]:checked'), (checked) => checked.value);
      setDetailLabel(card, entry.items.length);
    }
    if (input.tagName === 'TEXTAREA') entry.note = input.value;
  }
  save();
  renderSummary();
}

function reportRows({ project, counts, categories }) {
  const countsLine = statusKeys.map((key) => `${copy.statuses[key]} ${counts[key || 'unanswered']}`).join('  ·  ');
  const rows = [
    ['h1', byId('print-report').getAttribute('aria-label')],
    ['p', `${copy.timestamp} | ${timestampFormat.format(new Date())}`],
    ['p', countsLine],
    ['h2', byId('project-title').textContent],
  ];
  for (const key of fieldKeys) {
    rows.push(['p', `${copy.fields[key]} | ${project[key] || copy.notProvided}`]);
  }
  rows.push(['h2', byId('checklist-title').textContent]);
  for (const entry of categories) {
    rows.push(['h3', `${entry.name} | ${entry.statusLabel}`]);
    for (const item of entry.selectedItems) {
      rows.push(['p', `• ${item.name}${entry.status === 'exclude' ? copy.excludedItem : ''}`]);
    }
    if (!entry.selectedItems.length && entry.status === 'need') rows.push(['p', copy.noItems]);
    if (entry.note) rows.push(['p', `${copy.notes} | ${entry.note}`]);
  }
  return rows;
}

function buildConfirmationReport() {
  const { project, counts, categories } = result();
  const report = element('article', '', 'confirmation-report');
  const header = element('header', '', 'report-heading');
  header.append(element('p', byId('print-report').getAttribute('aria-label'), 'report-eyebrow'));
  header.append(element('h1', project.name || byId('project-title').textContent));
  report.append(header);
  const info = element('dl', '', 'report-info');
  for (const key of ['client', 'contact', 'date']) {
    const pair = element('div');
    pair.append(element('dt', copy.fields[key]), element('dd', project[key] || copy.notProvided));
    info.append(pair);
  }
  report.append(info);
  const totals = element('div', '', 'report-totals');
  for (const key of statusKeys) {
    const count = counts[key || 'unanswered'];
    if (count) totals.append(element('span', copy.statuses[key] + ' ' + count));
  }
  report.append(totals);
  const table = element('table', '', 'report-table');
  const caption = element('caption', byId('checklist-title').textContent, 'sr-only');
  const head = element('thead');
  const headingRow = element('tr');
  for (const label of [copy.reportCategory, copy.reportStatus, copy.reportItems]) {
    const th = element('th', label);
    th.scope = 'col';
    headingRow.append(th);
  }
  head.append(headingRow);
  const body = element('tbody');
  for (const entry of categories) {
    const row = element('tr');
    const name = element('th', entry.name);
    name.scope = 'row';
    const status = element('td');
    const badge = element('span', entry.statusLabel, 'report-status');
    badge.dataset.status = entry.status;
    status.append(badge);
    const content = element('td');
    if (entry.status === 'exclude') {
      content.append(element('p', copy.reportExcluded, 'report-muted'));
    } else if (entry.selectedItems.length) {
      const list = element('ul');
      list.append(...entry.selectedItems.map((item) => element('li', item.name)));
      content.append(list);
    } else {
      content.append(element('p', copy.reportUnspecified, 'report-muted'));
    }
    if (entry.note) content.append(element('p', copy.notes + ' · ' + entry.note, 'report-note'));
    row.append(name, status, content);
    body.append(row);
  }
  table.append(caption, head, body);
  report.append(table);
  if (project.note) {
    const note = element('section', '', 'report-project-note');
    note.append(element('h2', copy.fields.note), element('p', project.note));
    report.append(note);
  }
  report.append(element('p', copy.timestamp + ' · ' + timestampFormat.format(new Date()), 'report-timestamp'));
  return report;
}

function renderPrint() {
  byId('print-report').replaceChildren(buildConfirmationReport());
}

byId('preview-report').addEventListener('click', () => {
  byId('report-content').replaceChildren(buildConfirmationReport());
  byId('report-preview').showModal();
});
byId('report-close').addEventListener('click', () => byId('report-preview').close());
byId('report-print').addEventListener('click', () => {
  renderPrint();
  window.print();
});

function filename(extension) {
  const prefix = state.project.name.trim().replace(/[<>:"/\\|?*\u0000-\u001f]+/g, '-').slice(0, 60);
  return `${prefix ? `${prefix}-` : ''}${copy.filename}.${extension}`;
}

function download(blob, name) {
  const url = URL.createObjectURL(blob);
  const link = element('a');
  link.href = url;
  link.download = name;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

function exportJson() {
  const exportedAt = new Date();
  const data = {
    schemaVersion: 1,
    language,
    exportedAt: exportedAt.toISOString(),
    exportedAtLocal: timestampFormat.format(exportedAt),
    ...result(),
  };
  download(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }), filename('json'));
}

function wrapText(context, text, maxWidth) {
  return text.split(/\r?\n/).flatMap((paragraph) => {
    const lines = [];
    let line = '';
    for (const character of paragraph) {
      if (line && context.measureText(line + character).width > maxWidth) {
        lines.push(line);
        line = character;
      } else {
        line += character;
      }
    }
    return [...lines, line];
  });
}

function exportJpg() {
  const feedback = byId('export-feedback');
  feedback.hidden = true;
  const fail = (message) => {
    feedback.textContent = message;
    feedback.hidden = false;
  };
  const canvas = document.createElement('canvas');
  const context = canvas.getContext('2d');
  if (!context) {
    fail(copy.jpgError);
    return;
  }
  const width = 960;
  const margin = 48;
  const fonts = getComputedStyle(document.body).fontFamily;
  const styles = { h1: [38, 750, 0], h2: [26, 750, 19], h3: [21, 700, 10], p: [19, 400, 3] };
  let y = margin;
  const rows = reportRows(result()).map(([tag, line]) => {
    const [size, weight, gap] = styles[tag];
    const font = `${weight} ${size}px ${fonts}`;
    const leading = Math.ceil(size * 1.45);
    context.font = font;
    const lines = wrapText(context, line, width - margin * 2);
    y += gap;
    const top = y;
    y += lines.length * leading;
    return { font, lines, top, leading };
  });
  if (y + margin > 15000) {
    fail(copy.jpgTooLong);
    return;
  }
  canvas.width = width;
  canvas.height = y + margin;
  context.fillStyle = '#fff';
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.fillStyle = '#151515';
  context.textBaseline = 'top';
  for (const row of rows) {
    context.font = row.font;
    row.lines.forEach((line, index) => context.fillText(line, margin, row.top + row.leading * index));
  }
  const name = filename('jpg');
  canvas.toBlob((blob) => {
    if (blob?.type === 'image/jpeg') download(blob, name);
    else fail(copy.jpgError);
  }, 'image/jpeg', 0.92);
}

for (const section of [byId('project'), byId('categories')]) {
  section.addEventListener('input', update);
}
byId('export').addEventListener('click', exportJson);
byId('export-jpg').addEventListener('click', exportJpg);
window.addEventListener('beforeprint', renderPrint);
byId('print').addEventListener('click', () => {
  renderPrint();
  window.print();
});
byId('reset').addEventListener('click', () => {
  if (!window.confirm(copy.resetPrompt)) return;
  try {
    localStorage.removeItem(storageKey);
    storageStatus(true);
  } catch {
    storageStatus(false);
  }
  state = restore();
  renderEditor();
  renderSummary();
});
for (const button of languageButtons) {
  button.addEventListener('click', () => {
    const nextLanguage = button.dataset.language;
    if (language === nextLanguage) return;
    try {
      localStorage.setItem(languageKey, nextLanguage);
    } catch {
      // The current page can still switch languages without local storage.
    }
    renderLanguage(nextLanguage);
  });
}


const guideKey = 'brand-handoff-checklist:guide:v1';
const guide = byId('guide');
let guideIndex = 0;

function renderGuide() {
  const slides = guideCopy[language];
  const slide = slides[guideIndex];
  const visual = byId('guide-visual');
  const sample = element('div', '', 'guide-sample');
  if (slide.id === 'fill') {
    for (const key of ['name', 'client']) {
      sample.append(element('span', copy.fields[key], 'guide-sample-label'));
      const field = element('span', '', 'guide-sample-field');
      field.append(element('span', '', 'guide-sample-line'));
      sample.append(field);
    }
  } else if (slide.id === 'check') {
    const status = element('div', copy.statuses.need, 'guide-sample-status');
    sample.append(status);
    displayCatalog[0].items.slice(0, 2).forEach(([, title], index) => {
      const row = element('div', '', 'guide-sample-row');
      row.append(element('span', index === 0 ? '✓' : '', 'guide-sample-check' + (index ? ' empty' : '')), element('span', title));
      sample.append(row);
    });
  } else {
    sample.append(element('span', copy.fields.date, 'guide-sample-label'));
    sample.append(element('div', 'YYYY / MM / DD', 'guide-sample-date'));
    const formats = element('div', '', 'guide-sample-formats');
    formats.append(...['JPG', 'JSON', 'PDF'].map((format) => element('span', format)));
    sample.append(formats);
  }
  visual.replaceChildren(sample);
  byId('guide-title').textContent = slide.title;
  byId('guide-text').textContent = slide.text;
  byId('guide-prev').disabled = guideIndex === 0;
  byId('guide-next').disabled = guideIndex === slides.length - 1;
  byId('guide-pages').replaceChildren(...slides.map((item, index) => {
    const button = element('button');
    button.type = 'button';
    button.setAttribute('aria-label', item.title);
    button.setAttribute('aria-current', String(index === guideIndex));
    button.addEventListener('click', () => {
      guideIndex = index;
      renderGuide();
    });
    return button;
  }));
}

function openGuide() {
  guideIndex = 0;
  renderGuide();
  guide.showModal();
}

byId('open-guide').addEventListener('click', openGuide);
byId('guide-close').addEventListener('click', () => guide.close());
byId('guide-prev').addEventListener('click', () => {
  guideIndex = Math.max(0, guideIndex - 1);
  renderGuide();
});
byId('guide-next').addEventListener('click', () => {
  guideIndex = Math.min(guideCopy[language].length - 1, guideIndex + 1);
  renderGuide();
});
guide.addEventListener('close', () => {
  try {
    localStorage.setItem(guideKey, 'seen');
  } catch {
    // The guide remains usable when storage is unavailable.
  }
});
let guideSeen = false;
try {
  guideSeen = localStorage.getItem(guideKey) === 'seen';
} catch {
  // Show the guide on each visit if this browser cannot remember dismissal.
}
renderLanguage(preferredLanguage());
if (!guideSeen) openGuide();
