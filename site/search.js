// Use the same token rules on all boards. Keep significant punctuation in skill names.
const aliases = new Map(Object.entries({
  internships: 'intern', internship: 'intern', interns: 'intern', interning: 'intern',
  fresher: 'graduate', freshers: 'graduate', graduates: 'graduate',
  bangalore: 'bengaluru', blr: 'bengaluru', gurgaon: 'gurugram', bombay: 'mumbai',
  golang: 'go', sr: 'senior', jr: 'junior', engineers: 'engineer', engineering: 'engineer', developers: 'developer',
  js: 'javascript', csharp: 'c#', dotnet: '.net',
  python3: 'python', k8s: 'kubernetes', postgres: 'postgresql',
  genai: 'generative ai', llms: 'llm',
  sde: 'software engineer', swe: 'software engineer',
}));

export function terms(value) {
  const normalized = value.normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase()
    .replace(/\bdelhi[ -]ncr\b/g, 'ncr')
    .replace(/\bfull[\s-]*stack\b/g, 'fullstack')
    .replace(/\b(back|front)[\s-]*end\b/g, '$1end')
    .replace(/\b(node|react|vue|next|angular)[.\s-]*js\b/g, '$1')
    .replace(/\bon[ -]site\b/g, 'onsite')
    .replace(/\bwork from home\b|\bwfh\b/g, 'remote')
    .replace(/\bmachine[- ]learning\b/g, 'ml')
    .replace(/\bartificial intelligence\b/g, 'ai')
    .replace(/\bsite reliability (?:engineering|engineers?)\b/g, 'sre')
    .replace(/\bsoftware development engineer\b/g, 'software engineer')
    .replace(/\b(?:zero|0)\s*(?:years?|yoe)\b|\bentry[ -]level\b/g, 'graduate')
    .replace(/\bquality assurance\b/g, 'qa');
  return (normalized.match(/\.?[\p{L}\p{N}]+(?:\+\+|#)?/gu) || [])
    .flatMap(t => (aliases.get(t) || t).split(' '));
}

export function queryTerms(value) {
  const tokens = terms(value);
  const useful = tokens.filter(t => !['jobs','job','roles','openings','in','for','at','with'].includes(t));
  return useful.length ? useful : tokens;
}

export function searchIndex(value) {
  const tokens = new Set(terms(value));
  if (tokens.has('sre')) ['site','reliability','engineer'].forEach(t => tokens.add(t));
  if (tokens.has('mlops')) tokens.add('ml');
  if (tokens.has('sdet')) ['test','qa','software','engineer'].forEach(t => tokens.add(t));
  if (tokens.has('aiml')) { tokens.add('ai'); tokens.add('ml'); }
  return tokens;
}

const indexes = new WeakMap();
export function indexCard(card, value = card.dataset.search) {
  if (!indexes.has(card)) indexes.set(card, searchIndex(value));
  return indexes.get(card);
}
export function matchesTerms(index, tokens) {
  return tokens.every(token => index.has(token));
}

// One insertion, deletion, substitution or adjacent swap. Never change a submitted query silently.
function near(a, b) {
  if (a.length < 3 || (a.length === 3 && b.length < 4) || Math.abs(a.length - b.length) > 1) return false;
  let i = 0;
  while (i < a.length && a[i] === b[i]) i++;
  if (a.length !== b.length) return a.slice(i + (a.length > b.length ? 1 : 0)) === b.slice(i + (b.length > a.length ? 1 : 0));
  return a.slice(i + 1) === b.slice(i + 1) ||
    (a[i] === b[i + 1] && a[i + 1] === b[i] && a.slice(i + 2) === b.slice(i + 2));
}

// Offer alternate spellings while the visitor is still typing them.
const completions = ['bangalore','gurgaon','bombay','golang','full stack','front end','back end',
  'machine learning','artificial intelligence','work from home','delhi ncr','node js','react js',
  'nodejs','reactjs','internship','fresher','kubernetes','javascript','typescript','senior','junior'];

export function suggestions(value, pool, empty) {
  if (value.length > 100 || !pool.length) return [];
  const tokens = queryTerms(value);
  const last = tokens.at(-1);
  if (!last || value.trim().length < 2) return [];
  const candidates = new Map();
  const original = tokens.join(' ');
  function offer(label, score) {
    const normalized = queryTerms(label).join(' ');
    if (!normalized || normalized === original) return;
    if (!candidates.has(normalized) || candidates.get(normalized) > score) candidates.set(normalized,score);
  }
  const typed = value.trim().toLowerCase().replace(/[.-]/g,' ').split(/\s+/);
  for (const phrase of completions) {
    for (let n=1; n<=Math.min(typed.length,phrase.split(' ').length); n++) {
      if (phrase.startsWith(typed.slice(-n).join(' '))) offer([...typed.slice(0,-n),phrase].join(' '),0);
    }
  }
  const vocabulary = new Set();
  for (const index of pool) for (const word of index) vocabulary.add(word);
  for (const token of vocabulary) {
    if (token.length < 3 || /^\d/.test(token)) continue;
    if (last.length >= 2 && token.startsWith(last) && last !== token) offer([...tokens.slice(0,-1),token].join(' '),1);
    if (!empty) continue;
    for (let i=0; i<tokens.length; i++) {
      if (tokens[i] !== token && near(tokens[i],token)) {
        const words = [...tokens];
        words[i] = token;
        offer(words.join(' '),2);
      }
    }
  }
  if (empty && tokens.length > 1) {
    for (let i=0; i<tokens.length; i++) offer(tokens.filter((_,n)=>n!==i).join(' '),3);
  }
  if (empty && original === 'graduate') offer('internship',3);
  if (['noida','gurugram','delhi'].includes(last)) offer([...tokens.slice(0,-1),'ncr'].join(' '),2);
  const results = [];
  for (const [label,score] of candidates) {
    const words = label.split(' ');
    const count = pool.filter(index=>matchesTerms(index,words)).length;
    if (count) results.push({label,score,count});
  }
  return results.sort((a,b) => a.score - b.score || b.count - a.count || a.label.localeCompare(b.label)).slice(0,5);
}

const display = word => ({go:'Go', uk:'UK', ml:'Machine learning', ai:'AI', fullstack:'Full stack', ncr:'Delhi NCR', node:'Node.js',
  intern:'Internship', sre:'SRE', qa:'QA', devops:'DevOps', aws:'AWS', sql:'SQL', ios:'iOS',
  javascript:'JavaScript', typescript:'TypeScript', postgresql:'PostgreSQL', 'c++':'C++', 'c#':'C#', '.net':'.NET',
}[word] || word[0].toUpperCase() + word.slice(1));

export function assistSearch(input, emptyState, board, track) {
  const popup = document.createElement('div');
  popup.id = input.id + '-matches';
  popup.className = 'search-options';
  popup.setAttribute('role','listbox');
  popup.setAttribute('aria-label','Suggested searches');
  popup.hidden = true;
  document.body.append(popup);
  input.autocomplete = 'off';
  input.setAttribute('role','combobox');
  input.setAttribute('aria-autocomplete','list');
  input.setAttribute('aria-controls',popup.id);
  const alternatives = document.createElement('div');
  alternatives.className = 'search-alternatives';
  emptyState.querySelector('p').after(alternatives);
  let active = -1, options = [], payload, count;
  function hide() {
    popup.hidden = true;
    input.setAttribute('aria-expanded','false');
    input.removeAttribute('aria-activedescendant');
    active = -1;
  }
  hide();
  function position() {
    if (popup.hidden) return;
    const r = input.getBoundingClientRect();
    const width = Math.min(Math.max(285, r.width), window.innerWidth - 24);
    const bottom = window.innerHeight - r.bottom - 12;
    const above = bottom < 155 && r.top > bottom;
    Object.assign(popup.style, {width: width+'px', left: Math.max(12,Math.min(r.left, window.innerWidth-width-12))+'px',
      top: above ? 'auto' : r.bottom+6+'px', bottom: above ? window.innerHeight-r.top+6+'px' : 'auto',
      maxHeight: Math.max(56,Math.min(270,above ? r.top-12 : bottom))+'px'});
  }
  function choose(label) {
    input.value = label;
    input.dispatchEvent(new Event('input', {bubbles:true}));
    hide();
    input.form.requestSubmit();
  }
  function open() {
    hide();
    if (document.activeElement !== input || !options.length) return;
    popup.replaceChildren();
    options.forEach(({label,count}, i) => {
      const item = document.createElement('div');
      item.id = popup.id+'-'+i;
      item.setAttribute('role','option');
      item.textContent = label.split(' ').map(display).join(' ');
      const total = document.createElement('span');
      total.textContent = count + (count === 1 ? ' job' : ' jobs');
      item.append(total);
      item.addEventListener('mousedown', event => event.preventDefault());
      item.addEventListener('click', () => choose(label));
      popup.append(item);
    });
    input.setAttribute('aria-expanded','true');
    popup.hidden = false;
    position();
  }
  input.addEventListener('focus', open);
  input.addEventListener('blur', hide);
  window.addEventListener('resize',position);
  window.addEventListener('scroll',position,{passive:true});
  input.addEventListener('keydown',event=>{
    if (event.isComposing) return;
    if (event.key === 'Escape' && !popup.hidden) {event.preventDefault();hide();return;}
    if (event.key === 'Enter' && active >= 0) {
      event.preventDefault();
      choose(options[active].label);
      return;
    }
    if (!['ArrowDown','ArrowUp'].includes(event.key) || !options.length) return;
    event.preventDefault();
    if (popup.hidden) open();
    const step = event.key === 'ArrowDown' ? 1 : -1;
    active = active < 0 && step < 0 ? options.length-1 : (active+step+options.length)%options.length;
    [...popup.children].forEach((item,i)=>item.setAttribute('aria-selected',String(i===active)));
    input.setAttribute('aria-activedescendant',popup.children[active].id);
    popup.children[active].scrollIntoView({block:'nearest'});
  });
  input.form.addEventListener('submit',()=>{
    hide();
    if (!input.value.trim()) return;
    track('search_submitted',payload);
    if (!count) track('search_no_results',payload);
  });
  document.addEventListener('click', event=>{
    if (input.value.trim() && event.target.closest('.job-card h3 a, .job-card .row-link, .relocation-detail-link')) {
      track('search_result_open',payload);
    }
  });
  return (pool, total, name = board) => {
    count = total;
    payload = {board:name, results:total===0?'0':total<6?'1–5':total<21?'6–20':'21+'};
    options = suggestions(input.value, pool, !total);
    alternatives.replaceChildren();
    let alternativesToShow = options;
    if (!total && !options.length && pool.length && input.value.trim()) {
      alternativesToShow = ['backend','python','internship','remote','ai','engineer','software','india','europe']
        .map(label => ({label,count:pool.filter(index => matchesTerms(index,queryTerms(label))).length}))
        .filter(option => option.count).sort((a,b) => b.count-a.count);
    }
    if (!total) for (const {label,count} of alternativesToShow.slice(0,3)) {
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = label.split(' ').map(display).join(' ')+' ('+count+')';
      button.onclick = ()=>choose(label);
      alternatives.append(button);
    }
    open();
  };
}
