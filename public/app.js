import { formats, intentSurveyUrls, pageLabels, partnershipSurveyUrl, riddles, samples, tracks } from './content.js';
import { cardDetails, cardNumber, escapeText, galleryCard } from './cards.js';
import { request } from './public-api.js';
import { resolveRoute, sharedProfileId } from './route-state.js';
import { renderPeoplePage } from './people.js';
import { renderMatchPage } from './match.js';

const $ = selector => document.querySelector(selector);
const $$ = selector => [...document.querySelectorAll(selector)];
const dialog = $('#card-dialog');
const workForm = $('#track-a-form');
const workPanel = $('#join-a');
const submitWork = $('#submit-a');
const menuToggle = $('#menu-toggle');
const siteNav = $('#site-nav');
const ticketKey = 'loveathon-riddle-ticket';
const state = {
  route: null,
  wallFilter: 'all',
  wallCards: [],
  wallRequest: 0,
  riddleFilter: 'all',
  riddleId: riddles[0].id,
  ticket: readTicket(),
  ticketSaved: true,
  edit: null,
  pending: false,
};

function readTicket() {
  try {
    const ticket = JSON.parse(localStorage.getItem(ticketKey) ?? 'null');
    return riddles.find(item => item.id === ticket?.id)?.choices[ticket?.choice] ? ticket : null;
  } catch {
    return null;
  }
}

function saveTicket(ticket) {
  state.ticket = ticket;
  try {
    localStorage.setItem(ticketKey, JSON.stringify(ticket));
    state.ticketSaved = true;
  } catch {
    state.ticketSaved = false;
  }
}

function feedback(element, message = '', { error = false, retry } = {}) {
  element.textContent = message;
  element.toggleAttribute('data-error', error);
  if (retry) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'filter';
    button.textContent = '重试';
    button.addEventListener('click', retry);
    element.append(button);
  }
}

function filterButtons(entries, selected) {
  return entries.map(([value, label]) =>
    `<button class="filter" type="button" data-filter="${value}" aria-pressed="${value === selected}">${label}</button>`
  ).join('');
}

function setPressed(container, attribute, current) {
  container.querySelectorAll(`[${attribute}]`).forEach(button => {
    button.setAttribute('aria-pressed', String(button.getAttribute(attribute) === String(current)));
  });
}

function go(hash, replace = false) {
  if (replace) {
    history.replaceState(null, '', hash);
    renderRoute();
  } else {
    location.hash = hash;
  }
}

function renderRoute() {
  const previous = state.route;
  if (location.hash && sharedProfileId(location.pathname)) {
    history.replaceState(null, '', '/' + location.hash);
  }
  const route = resolveRoute(location.hash, location.pathname);
  if (route.replaceHash) history.replaceState(null, '', route.replaceHash);
  if (route.page === 'intent' && Object.hasOwn(intentSurveyUrls, route.group)) {
    location.replace(intentSurveyUrls[route.group]);
    return;
  }
  state.route = route;
  document.body.dataset.currentPage = route.page;
  document.body.toggleAttribute('data-shared-profile', Boolean(route.shared));
  const changedPage = previous?.page !== route.page;
  $$('.view').forEach(view => { view.hidden = view.dataset.page !== route.page; });
  const navPage = ['analysis', 'me'].includes(route.page) ? 'center'
    : ['make', 'profile', 'wall', 'riddles'].includes(route.page) ? 'experience' : route.page;
  $$('[data-nav]').forEach(link => {
    if (link.dataset.nav === navPage) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  });
  document.title = `${pageLabels[route.page]} | 缘客松 Yuanathon`;
  if (!route.card && dialog.open) dialog.close();
  if (changedPage) {
    window.scrollTo({ top: 0 });
    if (previous) $(`[data-page="${route.page}"] h1`).focus({ preventScroll: true });
  }
  if (route.page === 'wall') {
    if (changedPage) loadWall();
    if (route.card) openCard(route);
  }
  if (route.page === 'riddles') {
    if (route.riddle) {
      const active = riddles.find(riddle => riddle.id === route.riddle);
      state.riddleId = active.id;
      if (state.riddleFilter !== 'all' && active.kind !== state.riddleFilter) {
        state.riddleFilter = 'all';
        setPressed($('#riddle-filters'), 'data-filter', state.riddleFilter);
      }
    }
    renderRiddles();
  }
  if (route.page === 'join') renderJoin(route);
  if (route.page === 'me') loadBooth();
  if (route.page === 'intent') {
    const undecided = route.group === 'undecided';
    $('#intent-group-picker').hidden = undecided;
    $('#interest-form').hidden = !undecided;
  }
  renderPeoplePage(route);
  renderMatchPage(route);
}

function renderWallFilters() {
  const hasTemplateCards = state.wallCards.some(card => card.medium === 'room');
  const availableFormats = Object.entries(formats).filter(([key]) => key !== 'room' || hasTemplateCards);
  if (state.wallFilter === 'room' && !hasTemplateCards) state.wallFilter = 'all';
  $('#wall-filters').innerHTML = filterButtons([['all', '全部展品'], ...availableFormats], state.wallFilter);
}

function renderGallery() {
  const matches = card => state.wallFilter === 'all' || card.medium === state.wallFilter;
  const works = state.wallCards.filter(matches);
  const references = samples.filter(matches);
  $('#wall-grid').innerHTML = works.length
    ? works.map(card => galleryCard(card)).join('')
    : `<div class="empty-state wall-empty"><h2>${state.wallCards.length ? '这个分类还没有入驻作品' : '展位正在布置'}</h2>
        <p>通过审核的作品会在这里展出。</p></div>`;
  $('#sample-grid').innerHTML = references.map(card => galleryCard(card, true)).join('');
  $('#wall-samples').hidden = references.length === 0;
}

async function loadWall() {
  const revision = ++state.wallRequest;
  const message = $('#wall-message');
  feedback(message, '正在打开展品墙…');
  $('#wall-grid').replaceChildren();
  try {
    const { cards } = await request('/api/wall');
    if (revision !== state.wallRequest) return;
    state.wallCards = cards;
    feedback(message);
    renderWallFilters();
    renderGallery();
  } catch (error) {
    if (revision !== state.wallRequest) return;
    feedback(message, error.message, { error: true, retry: loadWall });
    $('#sample-grid').innerHTML = samples.filter(card => state.wallFilter === 'all' || card.medium === state.wallFilter)
      .map(card => galleryCard(card, true)).join('');
    $('#wall-samples').hidden = false;
  }
}

async function openCard(route) {
  const content = $('#card-details');
  content.innerHTML = '<div class="dialog-copy"><h2 id="detail-title">正在显影…</h2></div>';
  if (!dialog.open) dialog.showModal();
  const sample = samples.find(item => item.id === route.card);
  try {
    const card = sample || await request(`/api/wall/${route.card}`);
    if (state.route === route && dialog.open) content.innerHTML = cardDetails(card, Boolean(sample));
  } catch (error) {
    if (state.route !== route || !dialog.open) return;
    content.innerHTML = `<div class="dialog-copy"><h2 id="detail-title">展品暂不可见</h2>
      <p>${escapeText(error.message)}</p><button type="button" class="button button-outline" data-card-retry>重试</button></div>`;
  }
}

function renderRiddles() {
  const list = riddles.filter(item => state.riddleFilter === 'all' || item.kind === state.riddleFilter);
  const active = list.find(item => item.id === state.riddleId) ?? list[0];
  state.riddleId = active.id;
  $('#riddle-list').innerHTML = list.map(item =>
    `<button type="button" class="riddle-tab" data-riddle="${item.id}" aria-controls="riddle-detail riddle-options"
       aria-pressed="${item === active}"><small>${item.topic}</small><span>${item.title}</span></button>`
  ).join('');
  const title = escapeText(active.title).replaceAll('，', '，<wbr>');
  $('#riddle-detail').innerHTML = `<h2 tabindex="-1">${title}</h2><p>${active.story}</p>`;
  $('#riddle-options').innerHTML = active.choices.map((choice, index) =>
    `<button class="answer" type="button" data-choice="${index}" aria-pressed="false">${choice.text}</button>`
  ).join('');
  renderRiddleAnswer();
}

function renderRiddleAnswer() {
  const result = $('#riddle-result');
  const active = riddles.find(item => item.id === state.riddleId);
  const index = state.ticket?.id === active.id ? state.ticket.choice : -1;
  setPressed($('#riddle-options'), 'data-choice', index);
  result.hidden = index === -1;
  if (index === -1) {
    result.replaceChildren();
    return;
  }
  const choice = active.choices[index];
  result.innerHTML = `<h3>可以这么开口</h3>
    <blockquote>“${choice.say}”</blockquote><p>${choice.note}</p>
    ${state.ticketSaved ? '' : '<p class="feedback">浏览器无法保存暗牌，刷新前仍可在提交作品时附上。</p>'}`;
}

function updateTicketFields() {
  const ticket = state.ticket;
  const riddle = riddles.find(item => item.id === ticket?.id);
  $$('[data-riddle-field]').forEach(field => {
    field.hidden = !riddle;
    field.querySelector('span').textContent = riddle ? `附上灯谜暗牌「${riddle.choices[ticket.choice].signal}」` : '';
    if (!riddle) field.querySelector('input').checked = false;
  });
}

function setEdit(card) {
  for (const field of ['title', 'quote', 'medium', 'detail', 'split']) {
    workForm.elements.namedItem(field).value = card[field] ?? '';
  }
  workForm.elements.attach.checked = Boolean(card.riddle);
  if (card.riddle) saveTicket(card.riddle);
  updateTicketFields();
}

async function renderJoin(route) {
  const editFeedback = $('#edit-feedback');
  if (state.edit && state.edit.id !== route.edit) {
    workForm.reset();
    state.edit = null;
  }
  updateTicketFields();
  workPanel.inert = Boolean(route.edit);
  editFeedback.hidden = !route.edit;
  if (!route.edit) return;
  feedback(editFeedback, '正在读取待补交的展品…');
  try {
    const { cards } = await request('/api/me');
    if (state.route !== route) return;
    const card = cards.find(item => item.id === route.edit && item.track === 'a' && item.status === 'changes');
    if (!card) {
      feedback(editFeedback, '这张展品没有待补交内容，请返回我的展位。', { error: true });
      return;
    }
    state.edit = card;
    setEdit(card);
    feedback(editFeedback, `策展小纸条 · ${card.note}`);
    workPanel.inert = false;
  } catch (error) {
    if (state.route === route) feedback(editFeedback, error.message, { error: true, retry: () => renderJoin(route) });
  }
}

async function submitCard(event) {
  event.preventDefault();
  if (state.pending) return;
  const message = $('#submit-a-feedback');
  const editor = state.edit;
  const fields = new FormData(workForm);
  const data = {
    track: 'a',
    title: fields.get('title').trim(),
    quote: fields.get('quote').trim(),
    medium: fields.get('medium'),
    detail: fields.get('detail').trim(),
    split: fields.get('split').trim(),
  };
  if (fields.has('attach') && state.ticket) data.riddle = state.ticket;
  state.pending = true;
  submitWork.disabled = true;
  feedback(message, '正在提交显影…');
  try {
    await request(editor ? `/api/submissions/${editor.id}` : '/api/submissions', {
      method: editor ? 'PUT' : 'POST',
      body: data,
    });
    workForm.reset();
    state.edit = null;
    feedback(message);
    go('#/me');
  } catch (error) {
    feedback(message, error.message, { error: true });
  } finally {
    state.pending = false;
    submitWork.disabled = false;
  }
}

const statusLabels = { pending: '显影中', changes: '收到策展小纸条', published: '已入驻', withdrawn: '已撤展' };

function boothCard(card) {
  const actions = [];
  if (card.status === 'published') {
    actions.push(`<a class="button button-outline" href="#/card/${card.id}">查看展品</a>`);
  }
  if (card.status === 'changes' && card.track === 'a') {
    actions.push(`<a class="button button-outline" href="#/join/a/${card.id}">按纸条补交</a>`);
  }
  if (card.status !== 'withdrawn') {
    actions.push(`<button class="button button-outline" type="button" data-withdraw="${card.id}">撤展</button>`);
  }
  return `<article class="glass booth-item">
    <div class="card-meta"><span class="status-badge" data-status="${card.status}">${statusLabels[card.status]}</span>
      <span>${cardNumber(card.id)} · ${card.track === 'b' ? '历史模板卡' : '参展作品'}</span></div>
    <h2>${escapeText(card.title)}</h2><p>${escapeText(card.quote)}</p>
    ${card.note ? `<p class="review-note">${escapeText(card.note)}</p>` : ''}
    ${card.status === 'changes' && card.track === 'b' ? '<p>模板造卡已下线，这张卡可以撤展。想展示自己，可以上传 HTML 名片。</p>' : ''}
    ${card.status === 'published' ? `<p>收到 ${card.echoes} 枚匿名回声</p>` : ''}
    ${actions.length ? `<div class="actions">${actions.join('')}</div>` : ''}
  </article>`;
}

async function loadBooth() {
  const route = state.route;
  const status = $('#me-feedback');
  feedback(status, '正在读取你的展位…');
  $('#my-cards').replaceChildren();
  try {
    const { cards } = await request('/api/me');
    if (state.route !== route) return;
    feedback(status);
    $('#my-cards').innerHTML = cards.length ? cards.map(boothCard).join('') :
      '<div class="empty-state"><h2>还没有展品</h2><p>提交作品后，可以在这里查看审核进度。</p><a class="text-link" href="#/join/a">提交参展作品 <span aria-hidden="true">→</span></a></div>';
  } catch (error) {
    if (state.route === route) feedback(status, error.message, { error: true, retry: loadBooth });
  }
}

$('#home-track-list').innerHTML = tracks.map(track => `<li><strong>${track.word}</strong>
  <div><h3>${track.title}</h3><p>${track.copy}</p></div></li>`).join('');
renderWallFilters();
$('#riddle-filters').innerHTML = filterButtons([['all', '全部'], ['real', '真实情境'], ['cosmic', '宇宙灯谜']], state.riddleFilter);

$('#skip-main').addEventListener('click', event => {
  event.preventDefault();
  $('#main').focus();
});

$$('[data-scroll]').forEach(button => button.addEventListener('click', () => {
  const section = document.getElementById(button.dataset.scroll);
  section.focus({ preventScroll: true });
  section.scrollIntoView({ block: 'start' });
}));

function setMenu(open) {
  menuToggle.setAttribute('aria-expanded', String(open));
  siteNav.toggleAttribute('data-open', open);
}

menuToggle.addEventListener('click', () => setMenu(menuToggle.getAttribute('aria-expanded') !== 'true'));
siteNav.addEventListener('click', event => { if (event.target.closest('a')) setMenu(false); });
siteNav.addEventListener('keydown', event => {
  if (event.key === 'Escape') {
    setMenu(false);
    menuToggle.focus();
  }
});

{
  // 合作意向已改由飞书问卷承接，站内只保留「还没想好」的意向登记表单。
  const form = $('#interest-form');
  const endpoint = '/api/interest';
  const success = '已登记';
  const fields = form.elements;
  const message = form.querySelector('[role="status"]');
  const submit = form.querySelector('[type="submit"]');
  function contactType() {
    const selected = fields.channel.value;
    fields.contact.type = selected === 'email' ? 'email' : selected === 'phone' ? 'tel' : 'text';
    fields.contact.autocomplete = selected === 'email' ? 'email' : selected === 'phone' ? 'tel' : 'off';
  }
  fields.channel.addEventListener('change', contactType);
  contactType();
  form.addEventListener('submit', async event => {
    event.preventDefault();
    submit.disabled = true;
    feedback(message, '正在提交…');
    try {
      const body = Object.fromEntries(new FormData(form));
      body.consent = fields.consent.checked;
      const { id } = await request(endpoint, { method: 'POST', body });
      feedback(message, `${success}，登记编号 ${id}。`);
    } catch (error) {
      feedback(message, error.message, { error: true });
    } finally {
      submit.disabled = false;
    }
  });
}

for (const link of $$('[data-partner-survey]')) {
  link.href = partnershipSurveyUrl;
  link.target = '_blank';
  link.rel = 'noopener noreferrer';
}

$('#wall-filters').addEventListener('click', event => {
  const button = event.target.closest('[data-filter]');
  if (!button) return;
  state.wallFilter = button.dataset.filter;
  setPressed($('#wall-filters'), 'data-filter', state.wallFilter);
  if ($('#wall-message').textContent) loadWall();
  else renderGallery();
});

$('#riddle-filters').addEventListener('click', event => {
  const button = event.target.closest('[data-filter]');
  if (!button) return;
  state.riddleFilter = button.dataset.filter;
  setPressed($('#riddle-filters'), 'data-filter', state.riddleFilter);
  renderRiddles();
});

$('#riddle-list').addEventListener('click', event => {
  const button = event.target.closest('[data-riddle]');
  if (!button) return;
  state.riddleId = button.dataset.riddle;
  renderRiddles();
  $('#riddle-detail h2').focus({ preventScroll: true });
  if (matchMedia('(max-width: 790px)').matches) $('#riddle-detail').scrollIntoView({ block: 'start' });
});

$('#riddle-options').addEventListener('click', event => {
  const button = event.target.closest('[data-choice]');
  if (!button) return;
  saveTicket({ id: state.riddleId, choice: Number(button.dataset.choice) });
  renderRiddleAnswer();
});

workForm.addEventListener('submit', submitCard);

$('#my-cards').addEventListener('click', async event => {
  const button = event.target.closest('[data-withdraw]');
  if (!button || !window.confirm('确定从展品墙撤下这张卡片吗？')) return;
  button.disabled = true;
  try {
    await request(`/api/submissions/${button.dataset.withdraw}`, { method: 'DELETE' });
    loadBooth();
  } catch (error) {
    feedback($('#me-feedback'), error.message, { error: true });
    button.disabled = false;
  }
});

dialog.addEventListener('click', async event => {
  if (event.target === dialog || event.target.closest('.dialog-close')) dialog.close();
  if (event.target.closest('[data-card-retry]')) openCard(state.route);
  const button = event.target.closest('[data-echo]');
  if (!button) return;
  const message = $('#echo-feedback');
  button.disabled = true;
  try {
    const { echoed } = await request(`/api/wall/${button.dataset.echo}/echo`, { method: 'POST' });
    if (!echoed) throw new Error('这枚回声尚未保存，请重试。');
    button.textContent = '已留下一枚回声';
    feedback(message, '对方会在展位收到一枚匿名回声。');
  } catch (error) {
    button.disabled = false;
    feedback(message, error.message, { error: true });
  }
});

dialog.addEventListener('close', () => {
  if (state.route.card) go('#/wall', true);
});

const intentPicker = $('#intent-group-picker');
const intentContinue = $('#intent-continue');
const selectedIntentUrl = () => intentSurveyUrls[intentPicker.querySelector('input:checked')?.value];
intentPicker.addEventListener('change', () => {
  intentContinue.disabled = !selectedIntentUrl();
});
intentContinue.addEventListener('click', () => {
  const url = selectedIntentUrl();
  if (url) location.assign(url);
});
window.addEventListener('hashchange', renderRoute);
renderRoute();
