// Search is optional. Load the local index only when the reader asks for it.
const openerButton = document.querySelector('#open-search');
const dialog = document.querySelector('dialog');
const input = dialog.querySelector('input');
const statusLine = dialog.querySelector('[role=status]');
const list = dialog.querySelector('ul');
let pages;
let loading;

function showMatches() {
  if (!pages) return;
  const terms = input.value.trim().toLowerCase().split(/\s+/);
  const titleMatch = page => terms.every(term => page.title.toLowerCase().includes(term));
  const matches = pages.filter(page => {
    const tags = (page.tags || []).map(tag => '#' + tag);
    const text = [page.title, page.section, page.topic, ...tags, page.text].join(' ').toLowerCase();
    return terms.every(term => text.includes(term));
  }).sort((a, b) => titleMatch(b) - titleMatch(a));
  statusLine.textContent = matches.length
    ? matches.length + (matches.length === 1 ? ' result' : ' results')
    : 'No results. Try a shorter search.';
  list.replaceChildren();
  for (const page of matches) {
    const item = document.createElement('li');
    const link = document.createElement('a');
    link.href = page.url;
    link.textContent = page.title;
    const section = document.createElement('small');
    section.textContent = page.section;
    link.prepend(section);
    item.append(link);
    list.append(item);
  }
}

async function loadIndex() {
  if (!pages) {
    statusLine.textContent = 'Loading search…';
    try {
      const response = await fetch(dialog.dataset.index);
      if (!response.ok) throw new Error();
      pages = await response.json();
    } catch {
      statusLine.textContent = 'Search is unavailable. Close and reopen to retry.';
      return;
    }
  }
  showMatches();
}

function openSearch() {
  dialog.showModal();
  input.select();
  loading = loadIndex();
}

if (dialog.showModal) {
  openerButton.hidden = false;
  openerButton.addEventListener('click', openSearch);
  input.addEventListener('input', showMatches);
  input.addEventListener('keydown', async event => {
    if (event.key === 'Enter') {
      event.preventDefault();
      // Enter can arrive before a cold fetch of the design library finishes.
      const query = input.value;
      await loading;
      if (dialog.open && input.value === query) list.querySelector('a')?.click();
    }
  });
  document.addEventListener('keydown', event => {
    if (event.key === '/' && !dialog.open && !event.ctrlKey && !event.altKey && !event.metaKey) {
      event.preventDefault();
      openSearch();
    }
  });
}
