'use strict';

const guide = document.getElementById('studijni-prirucka');
const navigation = document.querySelector('.site-nav');
const chapterSidebar = document.querySelector('.chapter-sidebar');
const views = [...guide.children].filter(element => element.matches('.workspace-view'));
const overview = document.getElementById('prehled');
const activeChapter = navigation.querySelector('.active-chapter');
const panels = navigation.querySelectorAll('.nav-panel');
const contentsLinks = [...document.querySelectorAll('.chapter-list a, .chapter-picker a')];
const sectionMenus = new Map();
for (const view of views) {
  const toc = view.querySelector('.chapter-toc');
  if (!toc) continue;
  const menus = contentsLinks.filter(link => link.hash === `#${view.id}`).map(chapterLink => {
    const list = document.createElement('ul');
    list.className = 'chapter-sections';
    list.hidden = true;
    for (const link of toc.querySelectorAll('a')) {
      const row = document.createElement('li');
      row.append(link.cloneNode(true));
      list.append(row);
    }
    chapterLink.after(list);
    return list;
  });
  sectionMenus.set(view, menus);
  toc.hidden = true;
}

const modeControls = new Map(views.flatMap(view => {
  const control = view.querySelector('.chapter-mode');
  return control ? [[view, control]] : [];
}));
const modePreferenceKey = 'sad-reading-mode';
let preferredMode = 'detailed';
try {
  if (localStorage.getItem(modePreferenceKey) === 'intuitive') preferredMode = 'intuitive';
} catch { /* The guide also works with storage disabled. */ }

function showMode(view, mode) {
  const control = modeControls.get(view);
  if (!control || view.dataset.mode === mode) return;
  view.dataset.mode = mode;
  for (const variant of view.querySelectorAll('[data-reading]')) {
    variant.hidden = variant.dataset.reading !== mode && !variant.hasAttribute('data-expanded');
  }
  for (const button of control.querySelectorAll('button[data-mode]')) {
    button.setAttribute('aria-pressed', String(button.dataset.mode === mode));
  }
}

for (const [view, control] of modeControls) {
  control.hidden = false;
  const sections = [...view.querySelectorAll(':is(.lesson-body, .legacy-main) > section:has(> [data-reading])')];
  control.addEventListener('click', event => {
    const mode = event.target.closest('button[data-mode]')?.dataset.mode;
    if (!mode) return;
    preferredMode = mode;
    try { localStorage.setItem(modePreferenceKey, mode); } catch { /* In-memory preference is enough. */ }

    if (view.dataset.mode === mode) return;
    const line = control.getBoundingClientRect().bottom + 28;
    const section = sections.findLast(item => item.getBoundingClientRect().top <= line);
    showMode(view, mode);
    section?.scrollIntoView({block: 'start'});
    queueSectionUpdate();
  });
  for (const button of view.querySelectorAll('.section-detail')) {
    const summary = button.closest('[data-reading]');
    const detail = button.closest('section').querySelector(':scope > [data-reading="detailed"]');
    summary.after(detail);
    detail.id ||= 'detail-' + sections.indexOf(button.closest('section')) + '-' + view.id;
    button.setAttribute('aria-controls', detail.id);
    button.hidden = false;
    const close = document.createElement('button');
    close.type = 'button';
    close.className = 'section-detail';
    close.textContent = '▲ Skrýt podrobný výklad';
    detail.after(close);
    function expand(open) {
      button.setAttribute('aria-expanded', String(open));
      button.textContent = open ? close.textContent : '▼ Podrobný výklad této části';
      detail.toggleAttribute('data-expanded', open);
      detail.hidden = !open && view.dataset.mode === 'intuitive';
      close.hidden = !open;
    }
    expand(false);
    button.addEventListener('click', () => {
      expand(detail.hidden);
      queueSectionUpdate();
    });
    close.addEventListener('click', () => {
      expand(false);
      button.focus({preventScroll: true});
      button.scrollIntoView({block: 'center'});
      queueSectionUpdate();
    });
  }
}

const multiplexFigure = guide.querySelector('.multiplex-figure');
if (multiplexFigure) {
  const channels = multiplexFigure.querySelector('.multiplex-channels');
  const diagram = multiplexFigure.querySelector('svg');
  const slots = [...diagram.querySelectorAll('[data-tdm-slot]')];
  const bands = [...diagram.querySelectorAll('[data-fdm-band]')];
  const rate = multiplexFigure.querySelector('[data-tdm-rate]');
  const bandwidth = multiplexFigure.querySelector('[data-fdm-width]');
  const number = new Intl.NumberFormat('cs-CZ');
  function drawMultiplex(count) {
    if (![2, 3, 4].includes(count)) return;
    const width = 270 / count;
    slots.forEach((slot, index) => {
      const x = 22 + width * index;
      const rect = slot.querySelector('rect');
      rect.setAttribute('x', x);
      rect.setAttribute('width', width);
      slot.querySelector('text').setAttribute('x', x + width / 2);
      slot.toggleAttribute('hidden', index >= count);
      bands[index].toggleAttribute('hidden', index >= count);
    });
    const labels = ['A a B', 'A, B a C', 'A, B, C a D'][count - 2];
    diagram.setAttribute('aria-label', `Kanály ${labels} po sobě v časových slotech a vedle sebe ve frekvenčních pásmech`);
    rate.textContent = number.format(count * 1000);
    bandwidth.textContent = 4 * count + 2 * (count - 1);
  }
  channels.addEventListener('change', event => drawMultiplex(Number(event.target.value)));
  drawMultiplex(Number(channels.querySelector('input:checked').value));
  channels.hidden = false;
}

let currentView;
let lastSection;
let sectionUpdatePending = false;

function updateSection() {
  sectionUpdatePending = false;
  const menus = sectionMenus.get(currentView);
  if (!menus) return;
  const navBottom = navigation.getBoundingClientRect().bottom;
  const control = modeControls.get(currentView);
  const controlHeight = control && control.getBoundingClientRect().top <= navBottom + 1 ? control.offsetHeight : 0;
  const readingLine = navBottom + controlHeight + 28;
  const links = [...menus[0].querySelectorAll('a')];
  const atBottom = window.scrollY > 0 &&
    window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2;
  const section = (atBottom ? links.at(-1) : links.findLast(link =>
    document.getElementById(link.hash.slice(1)).getBoundingClientRect().top <= readingLine))?.hash;
  if (lastSection === section) return;
  lastSection = section;
  for (const menu of menus) {
    for (const link of menu.querySelectorAll('a')) {
      if (link.hash === section) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    }
  }
}

function queueSectionUpdate() {
  if (sectionUpdatePending) return;
  sectionUpdatePending = true;
  setTimeout(updateSection, 30);
}

window.addEventListener('scroll', queueSectionUpdate, {passive: true});
window.addEventListener('resize', queueSectionUpdate);
guide.addEventListener('toggle', queueSectionUpdate, true);

function showView(view) {
  if (view === currentView) return;
  for (const page of views) {
    page.hidden = page !== view;
    page.classList.toggle('is-current-view', page === view);
  }

  for (const menu of sectionMenus.get(currentView) || []) {
    menu.hidden = true;
    menu.querySelector('[aria-current]')?.removeAttribute('aria-current');
  }
  currentView = view;
  showMode(view, preferredMode);
  lastSection = undefined;
  for (const menu of sectionMenus.get(view) || []) menu.hidden = false;
  const activeId = view.dataset.view === 'exam' ? 'zkousky' : view.id;
  for (const link of contentsLinks) {
    if (link.hash === `#${activeId}`) link.setAttribute('aria-current', 'location');
    else link.removeAttribute('aria-current');
  }
  activeChapter.textContent = view.dataset.view === 'chapter' ? `· ${view.id.slice(-2)}` : '';
  const title = view.querySelector('h1, h2');
  const chapterMenu = sectionMenus.get(view)?.[0];
  if (chapterMenu && chapterSidebar.clientHeight) {
    const item = chapterMenu.parentElement;
    const sidebarBounds = chapterSidebar.getBoundingClientRect();
    const itemBounds = item.getBoundingClientRect();
    if (itemBounds.top < sidebarBounds.top || itemBounds.bottom > sidebarBounds.bottom) {
      chapterSidebar.scrollTop += itemBounds.top - sidebarBounds.top - 58;
    }
  }
  queueSectionUpdate();
  document.title = view === overview ? 'MPC-SAD · Studijní příručka' : `${title.textContent} · MPC-SAD`;
}

for (const panel of panels) {
  panel.addEventListener('toggle', () => {
    if (!panel.open) return;
    for (const other of panels) {
      if (other !== panel) other.open = false;
    }
  });
  panel.addEventListener('keydown', event => {
    if (event.key !== 'Escape') return;
    event.preventDefault();
    panel.open = false;
    panel.querySelector('summary').focus();
  });
}

const appearanceControls = navigation.querySelector('.appearance-controls');
if (appearanceControls) {
  const themeToggle = appearanceControls.querySelector('[data-theme-toggle]');
  const focusToggle = appearanceControls.querySelector('[data-focus-toggle]');
  const appearanceKey = 'sad-appearance';
  let dark = false;
  let focused = false;
  try {
    const stored = JSON.parse(localStorage.getItem(appearanceKey));
    dark = stored?.theme === 'dark';
    focused = stored?.focus === true;
  } catch { /* The guide also works with storage disabled. */ }

  function applyAppearance() {
    document.documentElement.dataset.theme = dark ? 'dark' : 'light';
    document.documentElement.toggleAttribute('data-focus', focused);
    themeToggle.setAttribute('aria-pressed', String(dark));
    focusToggle.setAttribute('aria-pressed', String(focused));
  }

  function saveAppearance() {
    applyAppearance();
    const preferences = {theme: dark ? 'dark' : 'light', focus: focused};
    try { localStorage.setItem(appearanceKey, JSON.stringify(preferences)); }
    catch { /* In-memory preferences are enough. */ }
  }

  themeToggle.addEventListener('click', () => {
    dark = !dark;
    saveAppearance();
  });
  focusToggle.addEventListener('click', () => {
    focused = !focused;
    saveAppearance();
    queueSectionUpdate();
  });
  applyAppearance();
  appearanceControls.hidden = false;
}

function reveal(target) {
  for (let ancestor = target; ancestor && ancestor !== guide; ancestor = ancestor.parentElement) {
    if (ancestor.matches('details')) ancestor.open = true;
  }
}

function visitFragment(moveFocus = true) {
  const [targetId, modeHint] = location.hash.slice(1).split('/');
  const destination = document.getElementById(targetId);
  const target = destination && guide.contains(destination) ? destination : overview;
  showView(target.closest('.workspace-view') || currentView || overview);
  const requiredMode = target.closest('[data-reading]')?.dataset.reading ||
    (modeHint === 'podrobne' ? 'detailed' : undefined);
  if (requiredMode) showMode(currentView, requiredMode);
  reveal(target);

  if (moveFocus) focusAndScroll(target);
}

function focusAndScroll(target) {
  const visibleContent = [...target.children].find(child => child.matches('[data-reading]:not([hidden])'));
  const heading = target.matches('.workspace-view, section, article')
    ? (visibleContent || target).querySelector('h1, h2, h3, h4') : null;
  const focusTarget = heading || (target.matches('details') ? target.querySelector('summary') : target);
  if (!focusTarget.matches('a, button, input, summary')) focusTarget.setAttribute('tabindex', '-1');
  focusTarget.focus({preventScroll: true});
  if (target === currentView || target === guide) window.scrollTo(0, 0);
  else target.scrollIntoView();
  queueSectionUpdate();
}

document.addEventListener('click', event => {
  const link = event.target.closest('a[href^="#"]');
  if (!navigation.contains(event.target) || link || appearanceControls?.contains(event.target)) {
    for (const panel of panels) panel.open = false;
  }
  if (!link || event.defaultPrevented || event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;

  if (link.hash === '#studijni-prirucka') {
    event.preventDefault();
    focusAndScroll(link.matches('.skip-link') ? guide : currentView);
    return;
  }
  if (link.hasAttribute('data-explanation') &&
      modeControls.has(document.getElementById(link.hash.slice(1))?.closest('.workspace-view'))) {
    event.preventDefault();
    const detailHash = `${link.hash}/podrobne`;
    if (detailHash !== location.hash) history.pushState(null, '', detailHash);
    visitFragment();
    return;
  }
  if (link.hash === location.hash) {
    event.preventDefault();
    visitFragment();
  }
});

window.addEventListener('hashchange', () => visitFragment());
visitFragment(Boolean(location.hash));

const searchPanel = document.getElementById('search-panel');
const searchForm = searchPanel.querySelector('form');
const searchInput = searchForm.querySelector('input');
const searchStatus = searchForm.querySelector('output');
const stepButtons = [...searchForm.querySelectorAll('[data-search-step]')];
let searchOrigin;
const returnToReading = document.createElement('button');
returnToReading.type = 'button';
returnToReading.textContent = '← Zpět k původnímu výkladu';
returnToReading.hidden = true;
searchForm.append(returnToReading);
returnToReading.addEventListener('click', () => {
  const origin = searchOrigin;
  if (!origin) return;
  searchOrigin = undefined;
  returnToReading.hidden = true;
  searchForm.reset();
  searchPanel.open = false;
  searchPanel.querySelector('summary').focus({preventScroll: true});
  if (location.hash !== origin.hash) history.pushState(null, '', origin.hash || location.pathname + location.search);
  showView(origin.view);
  showMode(origin.view, origin.mode);
  for (const detail of origin.view.querySelectorAll('details[open]')) {
    if (!origin.expanded.has(detail)) detail.open = false;
  }
  window.scrollTo(0, origin.y);
  queueSectionUpdate();
});

let matches = [];
let currentMatch = -1;

function clearSearch() {
  const parents = new Set();
  for (const hit of matches.flat()) {
    if (!hit.isConnected) continue;
    parents.add(hit.parentNode);
    hit.replaceWith(...hit.childNodes);
  }
  for (const parent of parents) parent.normalize();
  matches = [];
  currentMatch = -1;
  for (const button of stepButtons) button.disabled = true;
}

function showMatch(index) {
  if (!matches.length) return;
  if (!searchOrigin) {
    searchOrigin = {view: currentView, mode: currentView.dataset.mode, hash: location.hash,
      y: window.scrollY,
      expanded: new Set(currentView.querySelectorAll('details[open]'))};
    returnToReading.hidden = false;
  }
  matches[currentMatch]?.forEach(hit => hit.classList.remove('is-current'));
  currentMatch = (index + matches.length) % matches.length;
  const group = matches[currentMatch];
  group.forEach(hit => hit.classList.add('is-current'));
  const view = group[0].closest('.workspace-view');
  if (view !== currentView) {
    history.pushState(null, '', `#${view.id}`);
    showView(view);
  }
  const mode = group[0].closest('[data-reading]')?.dataset.reading;
  if (mode) showMode(view, mode);
  reveal(group[0]);
  group[0].scrollIntoView({block: 'center', inline: 'nearest'});
  searchStatus.textContent = `${currentMatch + 1} / ${matches.length}`;
  queueSectionUpdate();
}

function textRuns() {
  const walker = document.createTreeWalker(guide, NodeFilter.SHOW_TEXT, {
    acceptNode(node) {
      return node.parentElement.closest('script, style, svg, nav, noscript, [hidden]:not(.workspace-view, [data-reading]), button, output, .multiplex-channels, [data-multiplex-values], .controls, .presets, .result, #peak-graph-caption, #resistance, #peak-reading')
        ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT;
    }
  });
  const blocks = 'address, article, blockquote, caption, dd, div, dl, dt, figcaption, figure, h1, h2, h3, h4, li, main, p, section, summary, td, th';
  const runs = [];
  let previous;
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    const block = node.parentElement.closest(blocks);
    if (block !== previous || !runs.length) runs.push([]);
    runs.at(-1).push(node);
    previous = block;
  }
  return runs;
}

function highlight(query) {
  const literal = query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const pattern = new RegExp(literal.replace(/\s+/g, '\\s+'), 'giu');
  for (const nodes of textRuns()) {
    const text = nodes.map(node => node.data).join('');
    const found = [...text.matchAll(pattern)];
    let offset = 0;
    for (const node of nodes) {
      const end = offset + node.length;
      for (let i = found.length - 1; i >= 0; i--) {
        const match = found[i];
        const start = Math.max(offset, match.index);
        const stop = Math.min(end, match.index + match[0].length);
        if (start >= stop) continue;
        const range = document.createRange();
        range.setStart(node, start - offset);
        range.setEnd(node, stop - offset);
        const hit = document.createElement('mark');
        hit.className = 'search-hit';
        range.surroundContents(hit);
        (match.highlights ??= []).unshift(hit);
      }
      offset = end;
    }
    for (const match of found) matches.push(match.highlights);
  }
}

searchForm.addEventListener('submit', event => {
  event.preventDefault();
  clearSearch();
  const query = searchInput.value.trim();
  if (query) highlight(query);
  for (const button of stepButtons) button.disabled = matches.length < 2;
  if (matches.length) showMatch(0);
  else searchStatus.textContent = query ? 'Žádná shoda' : '';
});
searchForm.addEventListener('reset', () => {
  clearSearch();
  searchStatus.textContent = '';
  searchInput.focus();
});
searchInput.addEventListener('input', () => {
  if (searchInput.value) return;
  clearSearch();
  searchStatus.textContent = '';
});
for (const button of stepButtons) {
  button.addEventListener('click', () => showMatch(currentMatch + Number(button.dataset.searchStep)));
}
searchPanel.hidden = false;
searchPanel.addEventListener('toggle', () => {
  if (searchPanel.open) searchInput.focus({preventScroll: true});
  else if (!matches.length) {
    searchOrigin = undefined;
    returnToReading.hidden = true;
  }
});

let closedForPrint = [];
window.addEventListener('beforeprint', () => {
  for (const view of modeControls.keys()) {
    if (view !== currentView) showMode(view, preferredMode);
  }
  for (const detail of guide.querySelectorAll('details:not([open])')) {
    if (detail.closest('[data-reading][hidden]')) continue;
    closedForPrint.push(detail);
    detail.open = true;
  }
});
window.addEventListener('afterprint', () => {
  for (const detail of closedForPrint) detail.open = false;
  closedForPrint = [];
});
