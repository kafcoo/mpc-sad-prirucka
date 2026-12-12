'use strict';

const guide = document.getElementById('studijni-prirucka');
const navigation = document.querySelector('.site-nav');
const chapterLinks = [...navigation.querySelectorAll('a[href^="#kapitola-"]')];
const chapters = chapterLinks.map(link => document.getElementById(link.hash.slice(1)));
const activeChapter = navigation.querySelector('.active-chapter');
const panels = navigation.querySelectorAll('.nav-panel');

let currentChapter;
let updateQueued = false;
function updateChapter() {
  updateQueued = false;
  const readingLine = navigation.getBoundingClientRect().bottom + 24;
  const index = chapters.findIndex(chapter => {
    const {top, bottom} = chapter.getBoundingClientRect();
    return top <= readingLine && bottom > readingLine;
  });
  const next = chapterLinks[index];
  if (next === currentChapter) return;
  currentChapter?.removeAttribute('aria-current');
  next?.setAttribute('aria-current', 'location');
  currentChapter = next;
  activeChapter.textContent = next ? `· ${next.hash.slice(-2)}` : '';
}

function queueChapterUpdate() {
  if (updateQueued) return;
  updateQueued = true;
  setTimeout(updateChapter, 30);
}

window.addEventListener('scroll', queueChapterUpdate, {passive: true});
window.addEventListener('resize', queueChapterUpdate);
guide.addEventListener('toggle', queueChapterUpdate, true);
updateChapter();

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

const explanations = new Map(
  [...guide.querySelectorAll('[data-explanation]')].map(link => [link.dataset.explanation, link.hash.slice(1)])
);

const returnLink = document.createElement('a');
returnLink.className = 'exam-return';

function visitFragment() {
  const [targetId, legacyQuestionId] = location.hash.slice(1).split('/');
  const target = document.getElementById(targetId);
  if (!target || !guide.contains(target)) {
    returnLink.remove();
    return;
  }
  reveal(target);

  const questionId = history.state?.questionId || legacyQuestionId;
  if (questionId && explanations.get(questionId) === targetId) {
    returnLink.href = `#${questionId}`;
    returnLink.textContent = questionId.startsWith('cvik-') ? '← Zpět k příkladu' : '← Zpět k otázce';
    target.closest('.lesson')?.querySelector('.chapter-nav')?.prepend(returnLink);
  } else {
    returnLink.remove();
  }

  const heading = target.matches('.workspace-view, section, article') ? target.querySelector('h1, h2, h3, h4') : null;
  const focusTarget = heading || (target.matches('details') ? target.querySelector('summary') : target);
  if (!focusTarget.matches('a, button, input, summary')) focusTarget.setAttribute('tabindex', '-1');
  focusTarget.focus({preventScroll: true});
  target.scrollIntoView();
  queueChapterUpdate();
}

document.addEventListener('click', event => {
  const link = event.target.closest('a[href^="#"]');
  if (!navigation.contains(event.target) || link) {
    for (const panel of panels) panel.open = false;
  }
  if (!link || event.defaultPrevented || event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;

  if (link.dataset.explanation || link.hash === location.hash) {
    event.preventDefault();
    const state = link.dataset.explanation ? {questionId: link.dataset.explanation} : history.state;
    if (link.hash !== location.hash) history.pushState(state, '', link.hash);
    else history.replaceState(state, '', link.hash);
    visitFragment();
  }
});

window.addEventListener('hashchange', visitFragment);
if (location.hash) visitFragment();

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
  reveal(group[0]);
  group[0].scrollIntoView({block: 'center', inline: 'nearest'});
  searchStatus.textContent = `${currentMatch + 1} / ${matches.length}`;
}

function textRuns() {
  const walker = document.createTreeWalker(guide, NodeFilter.SHOW_TEXT, {
    acceptNode(node) {
      return node.parentElement.closest('script, style, svg, nav, noscript, [hidden], button, output, .controls, .presets, .result, .detail-controls, #peak-graph-caption, #resistance, #peak-reading')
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

for (const chapter of chapters) {
  const toolbar = chapter.querySelector('.detail-controls');
  const button = toolbar.querySelector('button');
  const details = [...chapter.querySelectorAll('details')];
  const allOpen = () => details.every(detail => detail.open);
  const updateLabel = () => {
    button.textContent = allOpen() ? 'Sbalit vše' : 'Rozbalit vše';
  };

  button.addEventListener('click', () => {
    const open = !allOpen();
    for (const detail of details) detail.open = open;
    updateLabel();
  });
  chapter.addEventListener('toggle', updateLabel, true);
  toolbar.hidden = false;
}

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
