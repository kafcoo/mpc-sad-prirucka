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

let currentView;
let lastSection;
let sectionUpdatePending = false;

function updateSection() {
  sectionUpdatePending = false;
  const menus = sectionMenus.get(currentView);
  if (!menus) return;
  const readingLine = navigation.getBoundingClientRect().bottom + 28;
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

function reveal(target) {
  for (let ancestor = target; ancestor && ancestor !== guide; ancestor = ancestor.parentElement) {
    if (ancestor.matches('details')) ancestor.open = true;
  }
}

function visitFragment(moveFocus = true) {
  const [targetId] = location.hash.slice(1).split('/');
  const destination = document.getElementById(targetId);
  const target = destination && guide.contains(destination) ? destination : overview;
  showView(target.closest('.workspace-view') || currentView || overview);
  reveal(target);

  if (moveFocus) focusAndScroll(target);
}

function focusAndScroll(target) {
  const heading = target.matches('.workspace-view, section, article') ? target.querySelector('h1, h2, h3, h4') : null;
  const focusTarget = heading || (target.matches('details') ? target.querySelector('summary') : target);
  if (!focusTarget.matches('a, button, input, summary')) focusTarget.setAttribute('tabindex', '-1');
  focusTarget.focus({preventScroll: true});
  if (target === currentView || target === guide) window.scrollTo(0, 0);
  else target.scrollIntoView();
  queueSectionUpdate();
}

document.addEventListener('click', event => {
  const link = event.target.closest('a[href^="#"]');
  if (!navigation.contains(event.target) || link) {
    for (const panel of panels) panel.open = false;
  }
  if (!link || event.defaultPrevented || event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;

  if (link.hash === '#studijni-prirucka') {
    event.preventDefault();
    focusAndScroll(link.matches('.skip-link') ? guide : currentView);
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
  matches[currentMatch]?.forEach(hit => hit.classList.remove('is-current'));
  currentMatch = (index + matches.length) % matches.length;
  const group = matches[currentMatch];
  group.forEach(hit => hit.classList.add('is-current'));
  const view = group[0].closest('.workspace-view');
  if (view !== currentView) {
    history.pushState(null, '', `#${view.id}`);
    showView(view);
  }
  reveal(group[0]);
  group[0].scrollIntoView({block: 'center', inline: 'nearest'});
  searchStatus.textContent = `${currentMatch + 1} / ${matches.length}`;
  queueSectionUpdate();
}

function textRuns() {
  const walker = document.createTreeWalker(guide, NodeFilter.SHOW_TEXT, {
    acceptNode(node) {
      return node.parentElement.closest('script, style, svg, nav, noscript, [hidden]:not(.workspace-view), button, output, .controls, .presets, .result, #peak-graph-caption, #resistance, #peak-reading')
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
});

let closedForPrint = [];
window.addEventListener('beforeprint', () => {
  for (const detail of guide.querySelectorAll('details:not([open])')) {
    closedForPrint.push(detail);
    detail.open = true;
  }
});
window.addEventListener('afterprint', () => {
  for (const detail of closedForPrint) detail.open = false;
  closedForPrint = [];
});
