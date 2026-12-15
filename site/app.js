import { assistSearch, indexCard, matchesTerms, queryTerms } from './search.js';

(() => {
  const byId = (id) => document.getElementById(id);
  const track = (name, data) => window.goCareersAnalytics?.track(name, data);
  const calendar = new Intl.DateTimeFormat('en-CA', {timeZone:'Asia/Kolkata',year:'numeric',month:'2-digit',day:'2-digit'});
  const today = () => calendar.format(new Date());
  const savedKey = 'go-careers:saved:v1';
  const decodeSaved = value => {
    try {
      const ids = JSON.parse(value || '[]');
      return new Set(Array.isArray(ids) ? ids.filter(id => typeof id === 'string' && /^(?:relocation\/)?[a-z0-9-]{1,100}$/.test(id)).slice(0, 1000) : []);
    } catch { return new Set(); }
  };
  let saved = new Set(), storageAvailable = true, onSavedChange = () => {}, statusTimer;
  try { saved = decodeSaved(localStorage.getItem(savedKey)); }
  catch { storageAvailable = false; }
  const abroadBookmarks = byId('relocation-bookmarks')?.content;
  const saveButtons = [...document.querySelectorAll('[data-save-id]'), ...(abroadBookmarks?.querySelectorAll('[data-save-id]') || [])];
  function syncSavedButtons() {
    for (const button of saveButtons) {
      const selected = saved.has(button.dataset.saveId);
      button.hidden = false;
      button.setAttribute('aria-pressed', String(selected));
      button.setAttribute('aria-label', `${selected ? 'Unsave' : 'Save'} ${button.dataset.saveTitle}`);
      button.querySelector('.save-label').textContent = selected ? 'Saved job' : 'Save job';
    }
  }
  syncSavedButtons();
  document.querySelectorAll('.saved-nav').forEach(link => { link.hidden = false; });
  for (const button of saveButtons) button.addEventListener('click', () => {
    const id = button.dataset.saveId;
    const removing = saved.has(id);
    if (removing) saved.delete(id); else saved.add(id);
    try { localStorage.setItem(savedKey, JSON.stringify([...saved])); storageAvailable = true; }
    catch { storageAvailable = false; }
    syncSavedButtons();
    if (button.closest('.job-card')) button.focus({preventScroll: true});
    onSavedChange();
    if (!removing) track('job_saved', { job_id: id });
    clearTimeout(statusTimer);
    byId('save-status').textContent = removing ? 'Job removed from saved jobs.' : storageAvailable ? 'Job saved on this browser.' : 'Saved for this visit. Browser storage is unavailable.';
    statusTimer = setTimeout(() => { byId('save-status').textContent = ''; }, 4500);
  });
  window.addEventListener('storage', event => {
    if (event.key !== savedKey && event.key !== null) return;
    saved = decodeSaved(event.newValue);
    syncSavedButtons();
    onSavedChange();
  });
  const share = byId("share");
  if (share) {
    share.hidden = false;
    share.addEventListener("click", async () => {
      const sharedURL = new URL(location.href);
      sharedURL.searchParams.delete('return');
      sharedURL.searchParams.delete('from');
      sharedURL.hash = '';
      try {
        await navigator.clipboard.writeText(sharedURL.href);
        byId("share-status").textContent = "Job link copied.";
      } catch {
        byId("share-status").textContent = `Copy this link: ${sharedURL.href}`;
      }
    });
  }
  const detail = document.querySelector(".detail-page");
  function setReturnQuery(link, source) {
    const url = new URL(link.href);
    if (source) url.searchParams.set('from', source);
    if (location.search) url.searchParams.set('return', location.search);
    else url.searchParams.delete('return');
    if (link.href !== url.href) link.href = url.href;
  }
  if (detail) {
    const params = new URLSearchParams(location.search);
    const returnQuery = params.get("return");
    if (params.get('from') === 'internships') {
      const back = detail.querySelector('.back-link');
      const url = new URL('../../internships/', location.href);
      if (returnQuery?.startsWith('?')) url.search = returnQuery;
      back.href = url.href;
      back.textContent = '← Back to internships';
    } else if (returnQuery?.startsWith("?")) {
      const back = detail.querySelector(".back-link");
      const fromSaved = new URLSearchParams(returnQuery).get('saved') === '1';
      const url = new URL(fromSaved ? document.querySelector('.saved-nav').href : back.href);
      if (fromSaved) url.hash = 'opportunities';
      url.search = returnQuery;
      back.href = url.href;
      back.textContent = "← Back to your results";
    }
  }
  const activeOn = ({ dataset }, date) => (!dataset.posted || dataset.posted <= date) &&
    dataset.windowEnd >= date && (!dataset.expiry || dataset.expiry >= date);
  function markClosedPage() {
    let robots = document.querySelector('meta[name="robots"]');
    if (!robots) {
      robots = document.createElement('meta');
      robots.name = 'robots';
      document.head.append(robots);
    }
    robots.content = 'noindex, follow';
  }
  // Store IDs only. Titles, expiry and destinations always come from the current board.
  const recentKey = 'go-careers:recent:v1';
  function recentIds() {
    try { return [...decodeSaved(localStorage.getItem(recentKey))].slice(0,6); }
    catch { return []; }
  }
  if (detail?.dataset.record && activeOn(detail, today())) {
    const ids = new Set([detail.dataset.record, ...recentIds()]);
    try { localStorage.setItem(recentKey, JSON.stringify([...ids].slice(0,6))); }
    catch { /* Browsing still works when storage is unavailable. */ }
  }
  const checkDetail = () => {
    if (detail) {
      for (const link of detail.querySelectorAll('.job-trail a')) link.hidden = !activeOn(link,today());
      const trail = detail.querySelector('.job-trail');
      if (trail) trail.hidden = !trail.querySelector('a:not([hidden])');
    }
    if (detail && !activeOn(detail, today())) {
      byId("closed-notice").hidden = false;
      byId("apply-link")?.remove();
      markClosedPage();
      const script = document.querySelector('script[type="application/ld+json"]');
      if (script) {
        const schema = JSON.parse(script.textContent);
        schema['@graph'] = schema['@graph'].filter(item => item['@type'] !== 'JobPosting');
        delete schema['@graph'][0].mainEntity;
        script.textContent = JSON.stringify(schema);
      }
    }
  };
  checkDetail();
  byId('apply-link')?.addEventListener('click', () => track('apply_click'));
  const list = byId("job-list");
  if (!list) {
    if (detail) setInterval(checkDetail, 60000);
    const internshipForm = byId('internship-search');
    if (internshipForm) {
      const cards = [...document.querySelectorAll('[data-internships] .job-card')];
      const query = byId('internship-query');
      const regions = byId('internship-regions');
      const empty = byId('internship-empty');
      const clear = empty.querySelector('button');
      const suggest = assistSearch(query, empty, 'internships', track);
      function showInternships() {
        const params = new URLSearchParams(location.search);
        const value = params.get('q') || '';
        if (query.value !== value) query.value = value;
        const words = queryTerms(value);
        const pool = [];
        const region = ['india', 'abroad'].includes(params.get('region')) ? params.get('region') : '';
        const date = today();
        let active = 0, visible = 0;
        for (const card of cards) {
          const open = activeOn(card, date);
          if (open) active++;
          const place = card.hasAttribute('data-abroad') ? 'abroad' : 'india';
          const eligible = open && (!region || region === place);
          if (eligible) pool.push(indexCard(card));
          card.hidden = !eligible || !matchesTerms(indexCard(card), words);
          if (!card.hidden) {
            visible++;
            for (const link of card.querySelectorAll('a')) setReturnQuery(link, 'internships');
          }
        }
        for (const button of regions.querySelectorAll('button')) button.setAttribute('aria-pressed', String(button.dataset.region === region));
        byId('internship-count').textContent = visible + (visible === 1 ? ' opening' : ' openings') + ' · Newest added first';
        empty.hidden = visible > 0;
        empty.querySelector('p').textContent = active ? 'No internships match these filters.' : 'No open internships right now.';
        suggest(pool, visible);
        clear.hidden = !active;
        if (!active) markClosedPage();
      }
      function filterInternships(region) {
        const url = new URL(location.href);
        if (query.value) url.searchParams.set('q', query.value);
        else url.searchParams.delete('q');
        if (region !== undefined) {
          if (region) url.searchParams.set('region', region);
          else url.searchParams.delete('region');
        }
        if (url.href !== location.href) history.replaceState(null, '', url);
        showInternships();
      }
      query.addEventListener('input', () => filterInternships());
      internshipForm.addEventListener('submit', event => event.preventDefault());
      regions.addEventListener('click', event => {
        const button = event.target.closest('button');
        if (button) filterInternships(button.dataset.region);
      });
      clear.addEventListener('click', () => { query.value = ''; filterInternships(''); query.focus(); });
      internshipForm.hidden = regions.hidden = false;
      showInternships();
      window.addEventListener('pageshow', showInternships);
      window.addEventListener('popstate', showInternships);
      setInterval(showInternships, 60000);
    }
    const destination = byId('destination');
    if (destination) {
      if (new URLSearchParams(location.search).get('saved') === '1') {
        location.replace(document.querySelector('.saved-nav').href);
        return;
      }
      const query = byId('abroad-query');
      const form = byId('relocation-search');
      const heading = byId('abroad-results-title');
      const noMatches = byId('relocation-no-matches');
      const panel = byId('abroad-filters');
      const chips = byId('abroad-active');
      const sort = byId('abroad-sort');
      const controls = [...panel.querySelectorAll('[data-abroad-filter]')];
      const narrow = matchMedia('(max-width: 760px)');
      const adaptPanel = () => { panel.open = !narrow.matches; };
      adaptPanel();
      narrow.addEventListener('change', adaptPanel);

      const suggest = assistSearch(query, noMatches, 'abroad', track);
      const listings = [...document.querySelectorAll('.relocation-row')].map(row => {
        const terms = ['h3', '.relocation-company', '.relocation-place', '.relocation-description', '.moving-support dd', '.relocation-experience dd'];
        const text = terms.flatMap(selector => [...row.querySelectorAll(selector)].map(node => node.textContent));
        const code = row.dataset.country;
        return {row, facets: JSON.parse(row.dataset.filters), search: indexCard(row, [...text, code, row.dataset.region, {GB:'UK', US:'USA'}[code] || ''].join(' '))};
      });
      const days = [...byId('abroad-posted').options].map(option => option.value).filter(Boolean);
      let lastSort = '';

      function updateURL(changes) {
        const url = new URL(location.href);
        for (const [key, value] of Object.entries(changes)) {
          if (value) url.searchParams.set(key, value);
          else url.searchParams.delete(key);
        }
        if (url.href !== location.href) history.replaceState(null, '', url);
        refreshRelocation();
      }
      function clearFilters() {
        const changes = {q: ''};
        for (const select of controls) changes[select.dataset.abroadFilter] = '';
        updateURL(changes);
      }
      function renderChips(text) {
        const selected = controls.filter(select => select.value);
        byId('abroad-filter-count').textContent = selected.length ? '(' + selected.length + ')' : '';
        const items = selected.map(select => ({
          key: select.dataset.abroadFilter, label: select.selectedOptions[0].dataset.label, field: select.labels[0].textContent,
        }));
        if (text.trim()) items.unshift({key:'q', label:text.trim(), field:'Keyword'});
        const signature = JSON.stringify(items);
        if (signature === chips.dataset.signature) return;
        chips.dataset.signature = signature;
        chips.hidden = !items.length;
        chips.replaceChildren(...items.map(({key, label, field}) => {
          const chip = document.createElement('button');
          chip.type = 'button';
          chip.className = 'filter-chip';
          chip.dataset.remove = key;
          chip.textContent = label + ' ×';
          chip.setAttribute('aria-label', key === 'q' ? 'Clear keyword search: ' + label : 'Remove ' + field + ' filter: ' + label);
          return chip;
        }));
        if (items.length) {
          const clear = document.createElement('button');
          clear.type = 'button';
          clear.className = 'text-button';
          clear.textContent = 'Clear all';
          chips.append(clear);
        }
      }

      function refreshRelocation() {
        const date = today();
        const url = new URL(location.href);
        const text = url.searchParams.get('q') || '';
        if (query.value !== text) query.value = text;
        const words = queryTerms(text);
        const current = listings.filter(({row}) => activeOn(row, date));
        const todayNumber = Date.parse(date);
        for (const {row, facets} of current) {
          const age = (todayNumber - Date.parse(row.dataset.posted)) / 86400000;
          facets.posted = days.filter(daysBack => age >= 0 && age < Number(daysBack));
        }
        const active = {};
        for (const select of [...controls, sort]) {
          const key = select.dataset.abroadFilter || 'sort';
          const requested = url.searchParams.get(key) || '';
          select.value = requested;
          if (requested && (!select.value || (key === 'country' && !current.some(job => job.facets.country.includes(requested))))) {
            select.value = '';
            url.searchParams.delete(key);
          }
          if (select.value && key !== 'sort') active[key] = select.value;
        }
        if (url.href !== location.href) history.replaceState(null, '', url);

        const candidates = current.filter(job => matchesTerms(job.search, words));
        const selections = Object.entries(active);
        const matches = (job, except) => selections.every(([key, value]) => key === except || job.facets[key].includes(value));
        const visible = new Set(candidates.filter(job => matches(job)));
        suggest(current.filter(job => matches(job)).map(job => job.search), visible.size);
        for (const select of controls) {
          const key = select.dataset.abroadFilter;
          const counts = new Map();
          const eligible = candidates.filter(job => matches(job, key));
          for (const {facets} of eligible) {
            for (const value of facets[key]) counts.set(value, (counts.get(value) || 0) + 1);
          }
          for (const option of select.options) {
            const count = option.value ? counts.get(option.value) || 0 : eligible.length;
            option.disabled = !!option.value && !count && option.value !== select.value;
            option.textContent = option.dataset.label + ' (' + count + ')';
          }
        }
        if (sort.value !== lastSort) {
          const ordered = [...listings];
          if (sort.value) ordered.sort((a, b) => {
            const byDate = a.row.dataset.posted.localeCompare(b.row.dataset.posted);
            return sort.value === 'oldest' ? byDate : -byDate;
          });
          document.querySelector('.relocation-list').append(...ordered.map(job => job.row));
          lastSort = sort.value;
        }
        for (const listing of listings) {
          listing.row.hidden = !visible.has(listing);
          if (!listing.row.hidden) {
            for (const link of listing.row.querySelectorAll('.relocation-detail-link, .relocation-network-link')) setReturnQuery(link);
          }
        }
        byId('destination-field').hidden = !current.length;
        sort.parentElement.hidden = !current.length;
        form.hidden = !current.length;
        const country = destination.selectedOptions[0].dataset.label;
        heading.textContent = destination.value ? 'Roles in ' + country : 'Open roles';
        renderChips(text);
        const summary = visible.size + (visible.size === 1 ? ' opening' : ' openings');
        const count = byId('relocation-count');
        if (count.textContent !== summary) count.textContent = summary;
        byId('abroad-show-results').textContent = 'Show ' + summary;
        byId('relocation-empty').hidden = current.length > 0;
        noMatches.hidden = !current.length || visible.size > 0;
        if (!current.length) markClosedPage();
      }
      query.addEventListener('input', () => updateURL({q: query.value}));
      for (const select of controls) {
        select.addEventListener('change', () => updateURL({[select.dataset.abroadFilter]: select.value}));
      }
      sort.addEventListener('change', () => updateURL({sort: sort.value}));
      chips.addEventListener('click', event => {
        const button = event.target.closest('button');
        if (!button) return;
        if (button.dataset.remove) updateURL({[button.dataset.remove]: ''});
        else clearFilters();
        heading.focus();
      });
      function showResults() {
        if (narrow.matches) panel.open = false;
        heading.focus();
        heading.scrollIntoView({block:'start'});
      }
      byId('abroad-show-results').addEventListener('click', showResults);
      form.addEventListener('submit', event => {
        event.preventDefault();
        showResults();
      });
      byId('abroad-reset').addEventListener('click', () => {
        clearFilters();
        query.focus();
      });
      refreshRelocation();
      window.addEventListener('pageshow', event => { if (event.persisted) refreshRelocation(); });
      window.addEventListener('popstate', refreshRelocation);
      setInterval(refreshRelocation, 60000);
    }
    const collection = document.querySelector('[data-collection]');
    if (collection) {
      const cards = [...collection.querySelectorAll('.job-card')];
      function refreshCollection() {
        const date = today();
        const current = cards.filter(card => activeOn(card, date));
        if (current.length === cards.length) return;
        cards.forEach(card => { card.hidden = !activeOn(card, date); });
        const employers = new Set(current.map(card => card.dataset.company)).size;
        collection.querySelector('[data-collection-summary]').textContent = current.length
          ? `${current.length} ${current.length === 1 ? 'opening' : 'openings'} at ${employers} private ${employers === 1 ? 'startup' : 'startups'}.`
          : 'There are no current openings in this group.';
        if (!current.length) markClosedPage();
      }
      refreshCollection();
      setInterval(refreshCollection, 60000);
    }
    return;
  }
  const abroadCards = [...abroadBookmarks.children];
  const cards = [...list.querySelectorAll('.job-card'), ...abroadCards];
  const recent = byId('recent-jobs');
  const cardLookup = new Map(cards.map(card => [card.dataset.id,card]));
  let recentSignature;
  function updateRecent(date) {
    const rows = recentIds().map(id => cardLookup.get(id)).filter(row => row && activeOn(row, date));
    recent.hidden = savedOnly || !rows.length;
    const signature = rows.map(row => row.dataset.id).join();
    if (recentSignature === signature) return;
    recentSignature = signature;
    recent.querySelector('summary span').textContent = rows.length;
    recent.querySelector('.job-trail').replaceChildren(...rows.map(row => {
      const link = document.createElement('a');
      const source = row.querySelector('h3 a');
      const url = new URL(source.getAttribute('href'), location.href);
      url.search = '';
      link.href = url.href;
      const meta = document.createElement('span');
      const company = document.createElement('small');
      company.textContent = row.dataset.company + ' · ' + row.dataset.location;
      meta.append(source.textContent, company);
      link.append(row.querySelector('.company-mark').cloneNode(true), meta);
      return link;
    }));
  }
  recent.querySelector('button').addEventListener('click',()=>{
    try { localStorage.removeItem(recentKey); } catch { return; }
    recent.open = false;
    updateRecent(today());
    controls.q.focus();
  });
  window.addEventListener('storage', event=>{
    if (!event.key || event.key === recentKey) updateRecent(today());
  });
  window.addEventListener('pageshow', () => updateRecent(today()));
  const cardPlaces = new Map(cards.map(card => [card, JSON.parse(card.dataset.locations)]));
  const matchesLocation = (card, value) => !value || cardPlaces.get(card).includes(value) || card.dataset.location === value;
  const controls = {
    q: byId("search"),
    company: byId("company"),
    location: byId("location"),
    mode: byId("mode"),
    type: byId("type"),
    experience: byId("experience"),
    added: byId("added"),
    role: byId("role"),
    pay: byId("pay"),
    stage: byId("stage"),
    sort: byId("sort"),
  };
  const suggest = assistSearch(controls.q, byId('empty-state'), 'india', track);
  const advanced = byId('advanced-filters');
  const pageSize = 20;
  let page = 1;
  let savedOnly = false;
  const indiaCompanies = new Set([...controls.company.options].map(option => option.value));
  const savedIntro = document.querySelectorAll('[data-saved-intro]');
  const browseIntro = document.querySelectorAll('[data-browse-intro]');
  const browseTitle = document.title;
  let abroadOptionsKey;
  function updateSavedOptions(date) {
    const rows = savedOnly ? abroadCards.filter(card => saved.has(card.dataset.id) && activeOn(card, date)) : [];
    const key = rows.map(card => card.dataset.id).join('|');
    if (key === abroadOptionsKey) return;
    abroadOptionsKey = key;
    const companies = rows.map(card => card.dataset.company).filter(company => !indiaCompanies.has(company));
    const cities = rows.flatMap(card => cardPlaces.get(card));
    for (const [select, label, values] of [[controls.company, 'Other companies', companies], [controls.location, 'Cities abroad', cities]]) {
      const selected = select.value;
      select.querySelector('[data-saved-options]')?.remove();
      if (values.length) {
        const group = document.createElement('optgroup');
        group.label = label;
        group.dataset.savedOptions = '';
        if (select === controls.location) group.dataset.cities = '';
        for (const value of [...new Set(values)].sort((a, b) => a.localeCompare(b))) {
          const option = new Option(value, value);
          option.dataset.label = value;
          group.append(option);
        }
        select.append(group);
      }
      select.value = selected;
      if (select.selectedIndex < 0) select.value = '';
    }
  }
  const narrow = matchMedia("(max-width: 900px)");
  const filterToggle = byId("filter-toggle");
  function syncFilterPanel() {
    byId("filters").hidden = narrow.matches && filterToggle.getAttribute("aria-expanded") !== "true";
    byId("filter-toggle-bar").hidden = !narrow.matches;
  }
  filterToggle.addEventListener("click", () => {
    filterToggle.setAttribute("aria-expanded", String(filterToggle.getAttribute("aria-expanded") !== "true"));
    syncFilterPanel();
  });
  narrow.addEventListener("change", syncFilterPanel);
  byId('filters-done').addEventListener('click', () => {
    filterToggle.setAttribute('aria-expanded', 'false');
    syncFilterPanel();
    focusResults();
  });
  function readURL() {
    const params = new URLSearchParams(location.search);
    savedOnly = params.get('saved') === '1';
    updateSavedOptions(today());
    for (const [key, input] of Object.entries(controls)) {
      let value = params.get(key) || (key === "sort" ? "newest" : "");
      if (key === 'location' && value && ![...input.options].some(option => option.value === value)) {
        // Keep old shared URLs working, including exact multi-city selections.
        const alias = value.toLowerCase().replace(/,\s*india$/i, '').trim();
        const canonical = [...input.options].find(option => JSON.parse(option.dataset.aliases || '[]').includes(alias));
        if (canonical) value = canonical.value;
        else if (cards.some(card => !card.hasAttribute('data-abroad') && card.dataset.location === value)) {
          const legacy = new Option(value, value);
          legacy.dataset.label = value;
          legacy.hidden = true;
          input.append(legacy);
        }
      }
      input.value =
        input.tagName === "SELECT" &&
        ![...input.options].some((option) => option.value === value)
          ? key === "sort"
            ? "newest"
            : ""
          : value;
    }
    page = Math.max(1, Number.parseInt(params.get("page"), 10) || 1);
    advanced.open = [...advanced.querySelectorAll('select')].some(select => select.value);
  }
  function writeURL() {
    const url = new URL(location.href);
    for (const [key, input] of Object.entries(controls)) {
      const value = input.value.trim();
      if (value && !(key === "sort" && value === "newest"))
        url.searchParams.set(key, value);
      else url.searchParams.delete(key);
    }
    if (page > 1) url.searchParams.set("page", String(page));
    else url.searchParams.delete("page");
    if (savedOnly) url.searchParams.set('saved', '1');
    else url.searchParams.delete('saved');
    history.replaceState(null, "", url);
  }
  const charts = byId('job-charts');
  const chartSwitches = charts.querySelectorAll('[data-chart-view]');
  for (const button of chartSwitches) button.addEventListener('click', () => {
    charts.dataset.view = button.dataset.chartView;
    for (const choice of chartSwitches) choice.setAttribute('aria-pressed', String(choice === button));
  });
  byId('chart-result-link').addEventListener('click', event => {
    if (!(event.ctrlKey || event.metaKey || event.shiftKey || event.altKey)) charts.open = false;
  });
  function drawBars(group, entries, selected, scale, limit = entries.length) {
    entries.sort((a, b) => b.count - a.count || a.label.localeCompare(b.label));
    const rows = entries.filter((entry, index) => (index < limit && entry.count > 0) || entry.value === selected);
    const signature = JSON.stringify([rows, selected, scale]);
    if (group.dataset.signature === signature) return;
    group.dataset.signature = signature;
    const focused = group.contains(document.activeElement) ? document.activeElement.dataset.value : null;
    const buttons = rows.map(({label, value, count}) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.dataset.value = value;
      button.setAttribute('aria-pressed', String(value === selected));
      button.setAttribute('aria-label', `${label}, ${count} ${count === 1 ? 'job' : 'jobs'}`);
      button.style.setProperty('--bar-width', `${100 * count / scale}%`);
      const name = document.createElement('span');
      name.textContent = label;
      const total = document.createElement('span');
      total.className = 'chart-count';
      total.textContent = count;
      button.append(name, total);
      return button;
    });
    group.replaceChildren(...buttons);
    if (!buttons.length) group.textContent = group.id === 'city-chart' ? 'No named cities in these results.' : 'No matching jobs.';
    if (focused) (buttons.find(button => button.dataset.value === focused) || charts.querySelector('summary')).focus({preventScroll:true});
  }
  for (const [id, control] of [['city-chart', controls.location], ['mode-chart', controls.mode]]) {
    byId(id).addEventListener('click', event => {
      const button = event.target.closest('button');
      if (!button) return;
      control.value = control.value === button.dataset.value ? '' : button.dataset.value;
      changed();
    });
  }
  function render(updateURL = true) {
    const now = new Date();
    const date = calendar.format(now);
    updateSavedOptions(date);
    // Count calendar days from midnight in India, including today.
    const addedSince = controls.added.value
      ? new Date(Date.parse(date + 'T00:00:00+05:30') - (Number(controls.added.value) - 1) * 86400000).toISOString()
      : '';
    updateRecent(date);
    const currentTime = now.toISOString();
    const active = card => activeOn(card, date);
    const focusedCardControl = list.contains(document.activeElement) ? document.activeElement : null;
    const focusedRow = focusedCardControl?.closest('.job-card');
    const oldIndex = focusedRow ? [...list.querySelectorAll('.job-card:not([hidden])')].indexOf(focusedRow) : -1;
    const tokens = queryTerms(controls.q.value);
    const range = controls.experience.value
      ? controls.experience.value.split("-").map(Number)
      : null;
    const eligible = cards
      .filter((card) => {
        const d = card.dataset;
        return (
          active(card) &&
          (savedOnly ? saved.has(d.id) : !card.hasAttribute('data-abroad')) &&
          (!controls.company.value || controls.company.value === d.company) &&
          (!controls.type.value || controls.type.value === d.type) &&
          (!addedSince || (d.ingested >= addedSince && d.ingested <= currentTime)) &&
          (!controls.role.value || d.roles.split(' ').includes(controls.role.value)) &&
          (!controls.stage.value || d.stage === controls.stage.value) &&
          (!controls.pay.value || (controls.pay.value === 'listed' ? !!d.pay : d.pay === controls.pay.value)) &&
          (!range ||
            ((d.min !== "" || d.max !== "") &&
              (d.min === "" ? 0 : Number(d.min)) <= (range[1] ?? range[0]) &&
              (d.max === "" ? Infinity : Number(d.max)) >= range[0]))
        );
      });
    const matching = eligible.filter(card => matchesTerms(indexCard(card), tokens));
    // Each chart honors the other filters so its bars remain useful for switching choices.
    const candidates = matching.filter(card => !controls.mode.value || card.dataset.mode === controls.mode.value);
    const cityCounts = [];
    for (const option of controls.location.options) {
      const count = candidates.filter(card => matchesLocation(card, option.value)).length;
      option.textContent = `${option.dataset.label} (${count})`;
      option.disabled = !!option.value && count === 0 && option.value !== controls.location.value;
      if (option.parentElement.hasAttribute('data-cities'))
        cityCounts.push({value:option.value, label:option.dataset.label, count});
    }
    const modes = new Map();
    for (const card of matching) {
      if (matchesLocation(card, controls.location.value)) modes.set(card.dataset.mode, (modes.get(card.dataset.mode) || 0) + 1);
    }
    const modeCounts = [...controls.mode.options].filter(option => option.value).map(option => ({
      value:option.value, label:option.textContent, count:modes.get(option.value) || 0,
    }));
    const scale = Math.max(1, ...cityCounts.map(entry => entry.count), ...modes.values());
    drawBars(byId('city-chart'), cityCounts, controls.location.value, scale, 5);
    drawBars(byId('mode-chart'), modeCounts, controls.mode.value, scale);
    // Filtering preserves the build's newest-added order and its tie-breakers.
    const filtered = candidates.filter(card => matchesLocation(card, controls.location.value));
    const pool = eligible.filter(card => (!controls.mode.value || card.dataset.mode === controls.mode.value)
      && matchesLocation(card, controls.location.value));
    suggest(pool.map(card => indexCard(card)), filtered.length, savedOnly ? 'saved' : 'india');
    const chartResults = byId('chart-result-link');
    chartResults.href = filtered.length ? '#open-roles' : '#empty-state';
    chartResults.textContent = filtered.length
      ? `View ${filtered.length} matching ${filtered.length === 1 ? 'job' : 'jobs'} ↓`
      : '0 matching jobs · See options ↓';
    if (controls.sort.value === "oldest") {
      filtered.sort((a, b) => Number(!a.dataset.ingested) - Number(!b.dataset.ingested) ||
        a.dataset.ingested.localeCompare(b.dataset.ingested));
    }
    if (savedOnly && controls.sort.value === 'newest') {
      filtered.sort((a, b) => b.dataset.ingested.localeCompare(a.dataset.ingested) ||
        b.dataset.posted.localeCompare(a.dataset.posted) || a.dataset.id.localeCompare(b.dataset.id));
    }
    const pages = Math.max(1, Math.ceil(filtered.length / pageSize));
    const previousPage = page;
    page = Math.min(page, pages);
    cards.forEach((card) => {
      card.hidden = true;
      if (card.hasAttribute('data-abroad') && list.contains(card) && (!savedOnly || !saved.has(card.dataset.id))) {
        abroadBookmarks.append(card);
      }
    });
    filtered.forEach((card, index) => {
      list.append(card);
      card.hidden = index < (page - 1) * pageSize || index >= page * pageSize;
    });
    if (focusedRow && !focusedRow.hidden) focusedCardControl.focus({preventScroll: true});
    else if (focusedRow) {
      const remaining = list.querySelectorAll('.job-card:not([hidden])');
      const index = previousPage > page ? remaining.length - 1 : Math.min(oldIndex, remaining.length - 1);
      const selector = focusedCardControl.matches('button') ? '[data-save-id]' : 'h3 a';
      (remaining[index]?.querySelector(selector) || byId(savedOnly ? 'saved-view' : 'all-view')).focus();
    }
    const start = filtered.length ? (page - 1) * pageSize + 1 : 0;
    byId("result-count").textContent = filtered.length
      ? `Showing ${start}–${Math.min(page * pageSize, filtered.length)} of ${filtered.length} opportunities`
      : "0 opportunities";
    const savedCount = cards.filter(card => active(card) && saved.has(card.dataset.id)).length;
    byId('saved-count').textContent = savedCount;
    byId('saved-view').setAttribute('aria-pressed', String(savedOnly));
    byId('all-view').setAttribute('aria-pressed', String(!savedOnly));
    byId('open-roles').textContent = savedOnly ? 'Saved jobs' : 'Open roles';
    for (const link of document.querySelectorAll('[data-nav-view]')) {
      const current = (link.dataset.navView === 'saved') === savedOnly;
      link.classList.toggle('nav-current', current);
      if (current) link.setAttribute('aria-current', 'page');
      else link.removeAttribute('aria-current');
    }
    byId('saved-hint').hidden = !savedOnly;
    for (const el of savedIntro) el.hidden = !savedOnly;
    for (const el of browseIntro) el.hidden = savedOnly;
    document.title = savedOnly ? 'Saved jobs | Go Careers' : browseTitle;
    controls.company.options[0].textContent = savedOnly ? 'All companies' : 'All startups';
    byId('clear-search').hidden = !controls.q.value;
    byId('filters-done').textContent = `Show ${filtered.length} ${filtered.length === 1 ? 'result' : 'results'}`;
    byId('empty-title').textContent = savedOnly && !savedCount ? 'Your shortlist starts here' : 'No matching opportunities';
    byId('empty-description').textContent = savedOnly && !savedCount
      ? 'Save roles you like using the bookmark button. Your open saved jobs will appear here.'
      : savedOnly ? 'No saved jobs match these filters. Try clearing a filter.' : cards.some(card => !card.hasAttribute('data-abroad') && active(card)) ? 'Try another keyword or remove a filter to see more roles.' : 'There are no open roles listed right now. Check back soon.';
    byId('empty-browse').hidden = !savedOnly;
    byId("empty-state").hidden = filtered.length > 0;
    byId("empty-reset").hidden = !Object.entries(controls).some(
      ([key, input]) => key !== "sort" && input.value,
    );
    byId("pagination").hidden = pages <= 1;
    byId("previous").disabled = page <= 1;
    byId("next").disabled = page >= pages;
    byId("page-label").textContent = `Page ${page} of ${pages}`;
    const pageSelect = byId("page-select");
    if (pageSelect.options.length !== pages) {
      pageSelect.replaceChildren(...Array.from({ length: pages }, (_, i) => new Option(String(i + 1), String(i + 1))));
    }
    pageSelect.value = String(page);
    const applied = Object.entries(controls).filter(([key, input]) => key !== "sort" && input.value.trim());
    const chips = byId("active-filters");
    // Preserve focused chips during the periodic expiry check.
    const signature = JSON.stringify(applied.map(([key, input]) => [key, input.value]));
    if (chips.dataset.signature !== signature) {
      chips.replaceChildren(...applied.map(([key, input]) => {
        const button = document.createElement("button");
        button.type = "button";
        button.className = "filter-chip";
        let label = key === "q" ? `Search: ${input.value.trim()}` : input.selectedOptions[0].dataset.label || input.selectedOptions[0].textContent;
        if (advanced.contains(input)) label = `${input.labels[0].textContent}: ${label}`;
        button.textContent = `${label} ×`;
        button.setAttribute("aria-label", `Remove ${label} filter`);
        button.addEventListener("click", () => {
          const index = [...chips.children].indexOf(button);
          input.value = "";
          changed();
          const neighbor = chips.children[index] || chips.lastElementChild;
          if (neighbor) neighbor.focus();
          else focusResults();
        });
        return button;
      }));
      chips.dataset.signature = signature;
    }
    chips.hidden = !applied.length;
    byId("reset").disabled = !applied.length;
    const filterCount = applied.filter(([key]) => key !== "q").length;
    byId("filter-count").textContent = filterCount ? `(${filterCount})` : "";
    const advancedCount = applied.filter(([, input]) => advanced.contains(input)).length;
    byId('advanced-count').textContent = advancedCount ? `(${advancedCount})` : '';
    document.querySelectorAll("[data-quick]").forEach(button => {
      button.setAttribute("aria-pressed", String(controls[button.dataset.quick].value === button.dataset.value));
    });
    if (updateURL) writeURL();
    for (const link of list.querySelectorAll('.job-card a')) setReturnQuery(link);
  }
  function changed() {
    page = 1;
    render();
  }
  function reset() {
    for (const [key, input] of Object.entries(controls))
      input.value = key === "sort" ? "newest" : "";
    changed();
  }
  function changeView(onlySaved) {
    savedOnly = onlySaved;
    changed();
  }
  onSavedChange = () => render();
  byId('saved-view').addEventListener('click', () => changeView(true));
  byId('all-view').addEventListener('click', () => changeView(false));
  byId('empty-browse').addEventListener('click', () => { savedOnly = false; reset(); byId('all-view').focus(); });
  byId('clear-search').addEventListener('click', () => { controls.q.value = ''; changed(); controls.q.focus(); });
  readURL();
  render(false);
  for (const id of ["search-form", "quick-searches", "sort-control", "all-view", "saved-view", "job-charts"])
    byId(id).hidden = false;
  syncFilterPanel();
  controls.q.addEventListener("input", changed);
  for (const [key, input] of Object.entries(controls))
    if (key !== "q") input.addEventListener("change", changed);
  byId("search-form").addEventListener("submit", (event) => {
    event.preventDefault();
    changed();
    focusResults();
  });
  byId("reset").addEventListener("click", () => {
    reset();
    controls.experience.focus();
  });
  byId("empty-reset").addEventListener("click", () => {
    reset();
    focusResults();
  });
  document.querySelectorAll("[data-quick]").forEach((button) =>
    button.addEventListener("click", () => {
      const control = controls[button.dataset.quick];
      control.value = control.value === button.dataset.value ? "" : button.dataset.value;
      changed();
    }),
  );
  function focusResults(target = byId('empty-state').hidden ? byId('open-roles') : byId('empty-title')) {
    target.focus({preventScroll: true});
    target.scrollIntoView({block: 'start'});
  }
  const focusFirstJob = () => focusResults(list.querySelector('.job-card:not([hidden]) h3 a') || undefined);
  byId("page-select").addEventListener("change", () => {
    page = Number(byId("page-select").value);
    render();
    focusFirstJob();
  });
  for (const [id, delta] of [
    ["previous", -1],
    ["next", 1],
  ])
    byId(id).addEventListener("click", () => {
      page += delta;
      render();
      focusFirstJob();
    });
  window.addEventListener("popstate", () => {
    readURL();
    render(false);
  });
  // Recheck expiry in long-lived tabs; the daily build also removes expired pages.
  setInterval(() => render(false), 60000);
})();
