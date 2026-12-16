const $ = selector => document.querySelector(selector);
const token = $('#token');
const status = $('#status');
const reports = $('#reports');
const picker = $('#lesson-picker');
let report = null;
let controller = null;
let generation = 0;
let chartDays = [];
const number = value => Number.isFinite(value) && value >= 0 ? value : 0;
const count = value => number(value).toLocaleString('en-US');
const percent = (value, total) => total > 0 ? `${Math.round(number(value) / total * 100)}%` : '—';
const duration = value => {
  if (value == null || !Number.isFinite(value) || value < 0) return '—';
  const seconds = Math.round(value);
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
};
const seconds = value => value == null || !Number.isFinite(value) ? '—' : `${Math.round(number(value))}s`;
const lessonName = key => key === 'how-ai-learns' ? 'Lesson 1 · How AI Learns' : key.replace(/[-_]/g, ' ').replace(/\b\w/g, letter => letter.toUpperCase());
function element(tag, text, className) {
  const node = document.createElement(tag);
  if (text != null) node.textContent = text;
  if (className) node.className = className;
  return node;
}
function svgElement(tag, attributes = {}, text) {
  const node = document.createElementNS('http://www.w3.org/2000/svg', tag);
  for (const [key, value] of Object.entries(attributes)) node.setAttribute(key, value);
  if (text != null) node.textContent = text;
  return node;
}
function meter(value, total) {
  const svg = svgElement('svg', {viewBox: '0 0 100 8', preserveAspectRatio: 'none', 'aria-hidden': 'true', class: 'funnel-meter'});
  svg.append(svgElement('rect', {width: 100, height: 8, rx: 4, class: 'funnel-track'}), svgElement('rect', {width: total > 0 ? Math.min(100, number(value) / total * 100) : 0, height: 8, rx: 4, class: 'funnel-fill'}));
  return svg;
}
let statusTimer;
function setStatus(message, kind = '') {
  clearTimeout(statusTimer);
  status.textContent = message; status.className = kind;
  if (kind === 'success') statusTimer = setTimeout(() => { status.className = 'sr-only'; }, 3000);
}
function setBusy(busy) {
  $('#login button[type="submit"]').disabled = busy;
  $('#refresh').disabled = busy;
  reports.setAttribute('aria-busy', String(busy));
}
try { token.value = sessionStorage.getItem('ml-report-token') || ''; } catch { /* Storage may be disabled. */ }

function dailyRows(rows) {
  const byDay = new Map();
  for (const row of rows || []) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(row.day)) continue;
    const time = Date.parse(`${row.day}T00:00:00Z`);
    if (!Number.isFinite(time) || new Date(time).toISOString().slice(0, 10) !== row.day) continue;
    byDay.set(row.day, {day: row.day, starts: number(row.starts), completions: number(row.completions)});
  }
  const keys = [...byDay.keys()].sort();
  if (!keys.length) return [];
  const days = [];
  for (let time = Date.parse(keys[0]); time <= Date.parse(keys.at(-1)); time += 86400000) {
    const day = new Date(time).toISOString().slice(0, 10);
    days.push(byDay.get(day) || {day, starts: 0, completions: 0});
  }
  return days;
}
function drawChart() {
  const container = $('#daily-chart');
  container.replaceChildren();
  if (!chartDays.length) { container.append(element('p', 'No daily activity yet.', 'empty')); return; }
  const width = Math.max(280, container.clientWidth);
  const left = 32, right = 12, top = 34, bottom = 180;
  const plotWidth = width - left - right;
  const rawMax = Math.max(1, ...chartDays.flatMap(day => [day.starts, day.completions]));
  const magnitude = 10 ** Math.floor(Math.log10(rawMax / 4));
  const interval = Math.max(1, [1, 2, 5, 10].find(n => n * magnitude >= rawMax / 4) * magnitude);
  const max = Math.ceil(rawMax / interval) * interval;
  const slot = plotWidth / chartDays.length;
  const rotate = slot < 60;
  const height = rotate ? 245 : 215;
  const svg = svgElement('svg', {viewBox: `0 0 ${width} ${height}`, role: 'group', 'aria-label': 'Daily activity: started and finished runs. Days in UTC.'});
  for (let value = 0; value <= max; value += interval) {
    const y = bottom - value / max * (bottom - top);
    svg.append(svgElement('line', {x1: left, x2: width - right, y1: y, y2: y, class: 'chart-grid'}), svgElement('text', {x: left - 8, y: y + 4, 'text-anchor': 'end', class: 'chart-label'}, value));
  }
  const barWidth = Math.min(34, slot * .27);
  const labelEvery = chartDays.length <= 14 ? 1 : Math.ceil(chartDays.length / Math.max(2, Math.floor(plotWidth / 35)));
  chartDays.forEach((day, index) => {
    const x = left + slot * (index + .5);
    const label = `${day.day}: ${count(day.starts)} started, ${count(day.completions)} finished`;
    const group = svgElement('g', {class: 'day', tabindex: 0, role: 'img', 'aria-label': label, 'data-day': day.day});
    group.append(svgElement('title', {}, label), svgElement('rect', {x: x - slot / 2, y: top, width: slot, height: bottom - top, class: 'chart-hit'}));
    for (const [value, offset, name] of [[day.starts, -barWidth - 1, 'chart-start'], [day.completions, 1, 'chart-finish']]) {
      const barHeight = value / max * (bottom - top);
      if (chartDays.length <= 14) group.append(svgElement('text', {x: x + offset + barWidth / 2, y: bottom - barHeight - 6, 'text-anchor': 'middle', class: 'chart-value'}, count(value)));
      group.append(svgElement('rect', {x: x + offset, y: bottom - Math.max(2, barHeight), width: barWidth, height: Math.max(2, barHeight), rx: Math.min(3, barWidth / 2), class: name}));
    }
    const tip = svgElement('text', {x: Math.max(110, Math.min(width - 110, x)), y: 15, 'text-anchor': 'middle', class: 'day-tip chart-tip'}, `${day.day.slice(5)} · ${day.starts} started / ${day.completions} finished`);
    group.append(tip);
    svg.append(group);
    if (index % labelEvery === 0) svg.append(svgElement('text', {x, y: bottom + 22, 'text-anchor': rotate ? 'end' : 'middle', transform: rotate ? `rotate(-55 ${x} ${bottom + 22})` : '', class: 'chart-label chart-date', 'data-date': day.day}, new Date(`${day.day}T00:00:00Z`).toLocaleDateString('en-US', {month: 'short', day: 'numeric', timeZone: 'UTC'})));
  });
  container.append(svg);
}

const arrivalLabels = {'site-home': 'Our homepage', 'site-lessons': 'Our Lessons page', 'site-other': 'Other page on our site', search: 'Search engine', social: 'Social media', school: 'School site', email: 'Email', 'other-site': 'Other website', direct: 'Direct / app / text', none: 'Before tracking'};
const tagLabels = {newsletter: 'Newsletter', instagram: 'Instagram', linkedin: 'LinkedIn', x: 'X', tiktok: 'TikTok', youtube: 'YouTube', facebook: 'Facebook', email: 'Email', flyer: 'Flyer', school: 'School', teacher: 'Teacher', volunteer: 'Volunteer', partner: 'Partner', other: 'Other tag', none: 'No tag'};
const plural = (value, one, many = one + 's') => `${count(value)} ${number(value) === 1 ? one : many}`;
function sourceRows(s, dimension) {
  const rows = s.sources?.[dimension];
  // A report from the previous API has no source breakdown at all.
  return (Array.isArray(rows) ? rows : number(s.fresh_starts) ? [{key: 'none', starts: s.fresh_starts, completions: null}] : [])
    .filter(row => number(row.starts) > 0).slice().sort((a, b) => number(b.starts) - number(a.starts));
}
function drawSources(s) {
  for (const dimension of ['from', 'via']) {
    const container = $('#source-' + dimension), rows = sourceRows(s, dimension);
    const labels = dimension === 'from' ? tagLabels : arrivalLabels;
    container.replaceChildren();
    if (dimension === 'from' && !rows.some(row => row.key !== 'none')) container.append(element('p', 'No tagged starts yet — share links like machineliterate.org/lesson/?from=newsletter', 'source-empty'));
    if (!rows.length) {
      if (dimension === 'via') container.append(element('p', 'No fresh starts yet.', 'source-empty'));
      continue;
    }
    const list = element('ul', null, 'source-list');
    const total = rows.reduce((sum, row) => sum + number(row.starts), 0);
    for (const row of rows) {
      const item = element('li'), heading = element('div', null, 'source-row');
      const label = Object.hasOwn(labels, row.key) ? labels[row.key] : dimension === 'from' ? 'Other tag' : 'Before tracking';
      heading.append(element('span', label, 'source-label'), element('span', `${plural(row.starts, 'start')} · ${row.completions == null ? '— finishes' : plural(row.completions, 'finish', 'finishes')}`, 'source-count'));
      item.append(heading, meter(row.starts, total));list.append(item);
    }
    container.append(list);
  }
}
function renderLesson() {
  const key = picker.value;
  const s = report.lessons[key] || {};
  $('#lesson-name').textContent = key ? lessonName(key) : 'No lessons reported yet';
  const starts = number(s.fresh_starts), finishes = number(s.completions), times = s.completion_seconds || {};
  $('#sample-note').textContent = starts < 30 ? `Early data — ${count(starts)} ${starts === 1 ? 'run' : 'runs'}. Treat percentages as rough. ` : '';
  const metrics = [
    ['Started', count(starts), 'Fresh lesson runs.'],
    ['Finished', count(finishes), 'Runs that reached the end.'],
    ['Finish rate', percent(Math.min(finishes, starts), starts), 'Finishes ÷ fresh starts.'],
    ['Median finish time', duration(times.median), finishes > 0 && finishes < 5 ? `Based on ${count(finishes)} ${finishes === 1 ? 'finish' : 'finishes'}.` : times.p25 != null && times.p75 != null ? `Middle 50%: ${duration(times.p25)}–${duration(times.p75)}` : 'No finishes timed yet.'],
    ['Came back', count(s.continued_sessions), 'Runs resumed from a save.'],
  ];
  $('#metrics').replaceChildren(...metrics.map(([label, value, caption]) => {
    const item = element('div', null, 'metric');
    item.append(element('dt', label), element('dd', value, 'metric-value'), element('dd', caption, 'metric-caption'));
    return item;
  }));
  chartDays = dailyRows(s.daily);
  drawChart();
  drawSources(s);
  const sourceSteps = (s.steps || []).filter(row => Number.isInteger(row.step) && row.step > 0);
  const lastStep = Math.max(key === 'how-ai-learns' ? 12 : 0, ...sourceSteps.map(row => row.step), ...Object.keys(s.drop_off || {}).map(Number).filter(Number.isInteger));
  const steps = Array.from({length: lastStep}, (_, index) => {
    const row = sourceSteps.find(item => item.step === index + 1) || {};
    return {...row, step: index + 1, loads: number(row.loads), wrong: number(row.wrong), stopped: number(s.drop_off?.[index + 1])};
  });
  const maxDrop = Math.max(0, ...steps.map(row => row.stopped));
  const hardest = steps.filter(row => row.loads > 0 && row.wrong > 0).reduce((best, row) => !best || row.wrong / row.loads > best.wrong / best.loads ? row : best, null);
  const barTotal = Math.max(starts, ...steps.map(row => row.loads));
  const table = element('table');
  table.setAttribute('aria-label', 'Step funnel');
  const caption = table.createCaption();
  caption.textContent = 'Runs reaching each step, share of fresh starts, stopped runs, average visible time and wrong answers.';
  caption.className = 'sr-only';
  const header = table.createTHead().insertRow();
  for (const title of ['Step', 'Reached', '% of starts', 'Stopped', 'Avg time', 'Wrong answers']) {
    const th = element('th', title); th.scope = 'col'; header.append(th);
  }
  const body = table.createTBody();
  steps.forEach(row => {
    const tr = body.insertRow();
    const th = element('th', `Step ${row.step}`); th.scope = 'row'; tr.append(th);
    const reached = element('td', null, 'reached'), content = element('div', null, 'reach-content');
    content.append(meter(row.loads, barTotal), element('span', count(row.loads), 'reach-count')); reached.append(content);
    if (row.stopped && row.stopped === maxDrop) tr.classList.add('biggest-leak');
    if (row === hardest) tr.classList.add('hardest-step');
    const stopped = element('td', null, 'stopped');
    stopped.append(element('span', row.stopped ? count(row.stopped) : '—', row.stopped ? 'stop-count' : 'zero'));
    const wrong = element('td', null, 'wrong');
    wrong.append(element('span', row.wrong ? count(row.wrong) : '—', row.wrong ? 'wrong-count' : 'zero'));
    tr.append(reached, element('td', percent(row.loads, starts), 'share'), stopped, element('td', seconds(row.avg_visible_seconds), 'time'), wrong);
    // Visual mobile summary duplicates the six accessible table columns, not their semantics.
    const summary = element('td', null, 'mobile-summary');
    summary.setAttribute('aria-hidden', 'true');
    summary.append(document.createTextNode(percent(row.loads, starts)));
    for (const [value, label, className] of [[row.stopped, 'stopped', 'stop-count'], [row.wrong, 'wrong', 'wrong-count']]) {
      if (value) summary.append(document.createTextNode(' · '), element('span', `${count(value)} ${label}`, className));
    }
    if (row.avg_visible_seconds != null) summary.append(document.createTextNode(` · ${seconds(row.avg_visible_seconds)}`));
    tr.append(summary);
  });
  $('#step-table').replaceChildren(table);
  $('#funnel-empty').hidden = steps.some(row => row.loads > 0);
  const insights = [];
  const arrivals = sourceRows(s, 'via').filter(row => Object.hasOwn(arrivalLabels, row.key) && row.key !== 'none');
  const trackedStarts = arrivals.reduce((sum, row) => sum + number(row.starts), 0);
  // A clear majority and at least five starts, not a one-run or tied winner.
  if (arrivals[0]?.starts >= 5 && arrivals[0].starts > trackedStarts / 2) insights.push(['Top arrival', `${arrivalLabels[arrivals[0].key]} — ${count(arrivals[0].starts)} of ${count(trackedStarts)} starts since source tracking began.`]);
  if (maxDrop > 0) {
    const step = steps.find(row => row.stopped === maxDrop);
    insights.push(['Biggest drop', `${count(step.stopped)}${starts ? ` of ${count(starts)} runs (${percent(step.stopped, starts)})` : ' runs'} stopped at step ${step.step}.`]);
  }
  if (hardest) insights.push(['Hardest step', `Step ${hardest.step} — ${count(hardest.wrong)} wrong ${hardest.wrong === 1 ? 'answer' : 'answers'} across ${count(hardest.loads)} ${hardest.loads === 1 ? 'run' : 'runs'}.`]);
  const slowest = steps.filter(row => row.loads > 0 && Number.isFinite(row.avg_visible_seconds)).sort((a, b) => b.avg_visible_seconds - a.avg_visible_seconds)[0];
  if (slowest) insights.push(['Slowest step', `Step ${slowest.step} (${seconds(slowest.avg_visible_seconds)} avg).`]);
  const devices = s.device || {}, deviceTotal = number(devices.desktop) + number(devices.phone);
  if (deviceTotal) insights.push(['Device mix', `${percent(devices.desktop, deviceTotal)} desktop.`]);
  $('#insights').replaceChildren(...insights.map(([heading, text]) => {
    const li = element('li'); li.append(element('strong', heading), document.createTextNode(text)); return li;
  }));
  $('.insights-section').hidden = !insights.length;
  $('#devices').replaceChildren();
  if (!deviceTotal) $('#devices').append(element('p', 'No device activity yet.', 'empty'));
  else for (const [key, label] of [['desktop', 'Desktop'], ['phone', 'Phone']]) {
    const device = element('div', null, 'device'), heading = element('div', null, 'device-label');
    heading.append(element('span', label), element('span', `${count(devices[key])} runs · ${percent(devices[key], deviceTotal)}`));
    device.append(heading, meter(devices[key], deviceTotal)); $('#devices').append(device);
  }
}
const linkFormat = new Intl.DateTimeFormat('en-US', {timeZone: 'America/New_York', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit'});
const linkTime = value => {
  if (!value || !Number.isFinite(Date.parse(value))) return '—';
  const part = Object.fromEntries(linkFormat.formatToParts(new Date(value)).map(({type, value}) => [type, value]));
  return `${part.month} ${part.day}, ${part.hour}:${part.minute} ${part.dayPeriod}`; // Same text in every browser engine.
};
const personName = value => value ? value.replace(/-/g, ' ').replace(/\b\w/g, letter => letter.toUpperCase()) : 'Unassigned';
function drawPeople(data) {
  const container = $('#outreach-people'); container.replaceChildren();
  const people = data.dryRun ? [] : data.people || [];
  $('#known-people').replaceChildren(...people.filter(row => row.person).map(row => { const option = element('option'); option.value = row.person; return option; }));
  if (!people.length) { container.append(element('p', 'No outreach links yet.', 'empty')); return; }
  const table = element('table', null, 'links-table'); table.setAttribute('aria-label', 'Outreach by person');
  const titles = ['Person', 'Emails sent', 'Real clicks', 'Click rate', 'Scanner clicks'];
  const header = table.createTHead().insertRow();
  for (const title of titles) { const th = element('th', title); th.scope = 'col'; header.append(th); }
  const body = table.createTBody();
  for (const row of people) {
    const tr = body.insertRow(), th = element('th', personName(row.person)); th.scope = 'row'; tr.append(th);
    for (const [index, value] of [count(row.emails_sent), count(row.real_clicks), row.rate == null ? '—' : percent(row.real_clicks, row.emails_sent), count(row.scanner_clicks)].entries()) {
      const td = element('td', value); td.dataset.label = titles[index + 1];
      if (index === 2 && row.rate != null) td.append(element('span', `${count(row.real_clicks)} of ${count(row.emails_sent)}`, 'rate-detail'));
      tr.append(td);
    }
  }
  const scroll = element('div', null, 'links-scroll'); scroll.append(table); container.append(scroll);
}
function drawLinks(data) {
  const container = $('#link-clicks');
  container.replaceChildren();
  if (!data || !Array.isArray(data.links)) throw new Error('Invalid link report');
  drawPeople(data);
  $('.links-panel').hidden = data.dryRun || !data.links.length;
  if ($('.links-panel').hidden) return;
  const scroll = element('div', null, 'links-scroll');
  scroll.tabIndex = 0; scroll.setAttribute('role', 'region'); scroll.setAttribute('aria-label', 'Email link clicks table, scroll for more columns');
  const table = element('table', null, 'links-table');
  table.setAttribute('aria-label', 'Email link clicks');
  const header = table.createTHead().insertRow();
  const titles = ['Link', 'Person', 'Real clicks', 'Scanners', 'First real click', 'Last click'];
  for (const title of titles) {
    const th = element('th', title); th.scope = 'col'; header.append(th);
  }
  const body = table.createTBody();
  for (const row of data.links) {
    const tr = body.insertRow(), th = element('th', row.slug); th.scope = 'row';
    const cells = [personName(row.person), count(row.person_clicks), count(row.scanner_clicks), linkTime(row.first_person_click), linkTime(row.last_click)].map((value, index) => { const td = element('td', value); td.dataset.label = titles[index + 1]; return td; });
    tr.append(th, ...cells);
  }
  scroll.append(table); container.append(scroll);
}
let linkGeneration = 0;
async function loadLinks(options, requestGeneration) {
  const currentLinks = ++linkGeneration;
  try {
    const response = await fetch('/api/link-stats', options);
    if (!response.ok) throw new Error('Link report unavailable');
    const data = await response.json();
    if (requestGeneration === generation && currentLinks === linkGeneration) drawLinks(data);
  } catch (error) {
    if (requestGeneration === generation && currentLinks === linkGeneration && error.name !== 'AbortError') {
      $('#outreach-people').replaceChildren(element('p', "Couldn't load outreach counts", 'empty'));
      $('.links-panel').hidden = false; $('#link-clicks').replaceChildren(element('p', "Couldn't load link clicks", 'empty'));
    }
  }
}
async function loadReports() {
  const requestGeneration = ++generation;
  controller?.abort();
  controller = new AbortController();
  const submittedToken = token.value;
  setBusy(true); setStatus('Loading reports…');
  const options = {headers: {Authorization: 'Bearer ' + submittedToken}, cache: 'no-store', credentials: 'omit', referrerPolicy: 'no-referrer', signal: controller.signal};
  $('#outreach-people').replaceChildren(element('p', 'Loading outreach counts…', 'empty'));
  $('#link-clicks').replaceChildren(element('p', 'Loading link clicks…', 'empty'));
  void loadLinks(options, requestGeneration); // Independent: slow or failed links cannot block the lesson report.
  try {
    const response = await fetch('/api/learn-stats', options);
    if (!response.ok) throw new Error(response.status === 401 ? 'Token not accepted. Check it and try again.' : 'Reports unavailable. Try again later.');
    const data = await response.json();
    if (!data || typeof data.lessons !== 'object' || data.lessons === null || Array.isArray(data.lessons)) throw new Error('Reports unavailable. Try again later.');
    if (requestGeneration !== generation) return;
    let saved = true;
    try { sessionStorage.setItem('ml-report-token', submittedToken); } catch { saved = false; }
    report = data;
    const selected = picker.value;
    picker.replaceChildren(...Object.keys(data.lessons).map(key => { const option = element('option', lessonName(key)); option.value = key; return option; }));
    if (Object.hasOwn(data.lessons, selected)) picker.value = selected;
    $('#lesson-choice').hidden = picker.options.length < 2;
    $('#login-panel').hidden = true; $('#dashboard').hidden = false; reports.hidden = false;
    document.body.classList.add('loaded');
    renderLesson();
    $('#updated').textContent = `Updated ${new Date().toLocaleString('en-US', {month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit', timeZoneName: 'short'})}`;
    const notice = data.dryRun ? 'Preview / local dry-run. No lesson records are stored here.' : 'Reports loaded.';
    setStatus(notice + (saved ? '' : ' Tab storage is unavailable; the token will be forgotten on reload.'), data.dryRun || !saved ? 'warning' : 'success');
    $('#dashboard-heading').focus();
  } catch (error) {
    if (requestGeneration === generation && error.name !== 'AbortError') setStatus((error.message.startsWith('Token not accepted') ? error.message : 'Reports unavailable. Try again later.') + (report ? ' Showing the last loaded report.' : ''), 'error');
  } finally { if (requestGeneration === generation) setBusy(false); }
}
let sendsController = null;
async function saveSends(method) {
  const person = $('#outreach-person'), emails = $('#emails-sent'), message = $('#sends-status');
  if (!person.reportValidity() || method === 'POST' && !emails.reportValidity()) return;
  const requestGeneration = generation;
  sendsController?.abort(); sendsController = new AbortController();
  const currentSends = sendsController;
  for (const button of $('#log-sends').querySelectorAll('button')) button.disabled = true;
  message.className = ''; message.textContent = 'Saving…';
  try {
    const response = await fetch('/api/outreach-sends', {method, headers: {Authorization: 'Bearer ' + token.value, 'Content-Type': 'application/json'}, body: JSON.stringify({person: person.value, ...(method === 'POST' ? {emails: Number(emails.value)} : {})}), cache: 'no-store', credentials: 'omit', referrerPolicy: 'no-referrer', signal: sendsController.signal});
    if (!response.ok) throw new Error('save');
    const data = await response.json();
    if (requestGeneration !== generation) return;
    message.textContent = data.dryRun ? 'Preview only: nothing saved' : method === 'POST' ? 'Emails added.' : 'Last entry removed, if present.';
    await loadLinks({headers: {Authorization: 'Bearer ' + token.value}, cache: 'no-store', credentials: 'omit', referrerPolicy: 'no-referrer', signal: sendsController.signal}, requestGeneration);
  } catch (error) {
    if (requestGeneration === generation && error.name !== 'AbortError') { message.className = 'error'; message.textContent = "Couldn't save email counts. Check the person and number, then try again."; }
  } finally { if (currentSends === sendsController) for (const button of $('#log-sends').querySelectorAll('button')) button.disabled = false; }
}
$('#log-sends').addEventListener('submit', event => { event.preventDefault(); void saveSends('POST'); });
$('#undo-sends').addEventListener('click', () => void saveSends('DELETE'));
$('#login').addEventListener('submit', event => { event.preventDefault(); void loadReports(); });
$('#refresh').addEventListener('click', () => void loadReports());
picker.addEventListener('change', renderLesson);
for (const button of document.querySelectorAll('[data-forget]')) button.addEventListener('click', () => {
  generation++; controller?.abort(); sendsController?.abort(); controller = null; report = null; chartDays = [];
  $('#outreach-people').replaceChildren(); $('#known-people').replaceChildren(); $('#log-sends').reset(); $('#sends-status').textContent = '';
  for (const button of $('#log-sends').querySelectorAll('button')) button.disabled = false;
  try { sessionStorage.removeItem('ml-report-token'); } catch { /* No persisted token. */ }
  token.value = ''; $('#link-clicks').replaceChildren(); $('#source-from').replaceChildren(); $('#source-via').replaceChildren(); $('#metrics').replaceChildren(); $('#step-table').replaceChildren(); $('#daily-chart').replaceChildren(); $('#insights').replaceChildren(); $('#devices').replaceChildren(); picker.replaceChildren();
  reports.hidden = true; $('#dashboard').hidden = true; $('#login-panel').hidden = false; document.body.classList.remove('loaded');
  setBusy(false); setStatus('Token forgotten.'); token.focus();
});
new ResizeObserver(() => { if (!reports.hidden) drawChart(); }).observe($('#daily-chart'));
