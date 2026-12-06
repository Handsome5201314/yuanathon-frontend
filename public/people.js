import { publicSiteUrl } from './content.js';
import { request } from './public-api.js';

const $ = selector => document.querySelector(selector);
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const canHover = matchMedia('(hover: hover) and (pointer: fine)');
const pauseButton = $('#pause-profiles');
const moreButton = $('#more-profiles');
const fileInput = $('#profile-file');
const publishButton = $('#publish-profile');
const authForm = $('#profile-auth');
const uploadForm = $('#profile-upload');
const personalPage = $('#personal-page');
const sharedChat = $('#shared-profile-chat');
const guidePath = '/profile-guide.txt';
const shortPrompt = '请打开 ' + new URL(guidePath, publicSiteUrl) +
  ' 并按规则帮我做一份缘客松生活名片。请先从我提供的素材里挑真实生活细节，问我缺少的问题。等我确认公开范围和个人风格，再交付一个完整的 HTML 文件。有经我确认的图片时，用 yuanathon-cover 内嵌横版封面；没有确认的图片就使用站内文字封面。请按规则添加 data-yuanathon-chat 聊天按钮。';

let currentPage;
let currentRoute;
let activeProfile;
let profiles = [];
let nextOffset = null;
let galleryVersion = 0;
let accountVersion = 0;
let fileVersion = 0;
let profileVersion = 0;
let paused = reducedMotion.matches;
let frame = 0;
let lanes = [];
let account = null;
let signUp = true;
let readyFile = null;
let publishing = false;
let profileGuide = null;

function feedback(target, message = '', { error = false, retry } = {}) {
  const region = $(target);
  region.textContent = message;
  region.className = 'feedback';
  region.toggleAttribute('data-error', error);
  if (retry) {
    const button = document.createElement('button');
    button.className = 'filter';
    button.type = 'button';
    button.textContent = '重试';
    button.addEventListener('click', retry);
    region.append(button);
  }
}

function profileLink(id) {
  return '#/profile/' + id;
}

function textCover(cover, nickname) {
  const initial = document.createElement('span');
  initial.textContent = Array.from(nickname.trim())[0] || '缘';
  initial.setAttribute('aria-hidden', 'true');
  cover.classList.add('life-cover-text');
  cover.replaceChildren(initial);
}

export function profileCover(profile) {
  const cover = document.createElement('div');
  cover.className = 'life-cover';
  cover.style.backgroundColor = profile.accentColor;
  if (profile.coverImage) {
    const image = document.createElement('img');
    image.alt = '';
    image.loading = 'lazy';
    image.decoding = 'async';
    image.referrerPolicy = 'no-referrer';
    image.addEventListener('error', () => textCover(cover, profile.nickname), { once: true });
    image.src = profile.coverImage;
    cover.append(image);
  } else textCover(cover, profile.nickname);
  return cover;
}

function lifeCard(profile, linked = true) {
  const card = document.createElement(linked ? 'a' : 'article');
  card.className = 'life-card';
  if (linked) card.href = profileLink(profile.id);

  const cover = profileCover(profile);
  const body = document.createElement('div');
  body.className = 'life-card-copy';
  const nickname = document.createElement('strong');
  nickname.textContent = profile.nickname;
  body.append(nickname);
  if (profile.intro) {
    const intro = document.createElement('p');
    intro.textContent = profile.intro;
    body.append(intro);
  }
  if (profile.tags.length) {
    const tags = document.createElement('ul');
    tags.className = 'life-tags';
    for (const tag of profile.tags) {
      const item = document.createElement('li');
      item.textContent = tag;
      tags.append(item);
    }
    body.append(tags);
  }
  card.append(cover, body);
  return card;
}

function emptyPeople(target, title, detail) {
  const panel = document.createElement('div');
  panel.className = 'empty-state people-empty';
  const header = document.createElement('h2');
  header.textContent = title;
  const copy = document.createElement('p');
  copy.textContent = detail;
  const link = document.createElement('a');
  link.className = 'text-link';
  link.href = '#/make';
  link.textContent = '制作我的生活名片 →';
  panel.append(header, copy, link);
  target.replaceChildren(panel);
}

function stopCarousel() {
  cancelAnimationFrame(frame);
  frame = 0;
}

function updatePause() {
  pauseButton.hidden = !lanes.some(lane => lane.cycles);
  pauseButton.textContent = paused ? '继续滚动' : '暂停滚动';
  pauseButton.setAttribute('aria-pressed', String(paused));
}

function measureLanes() {
  for (const lane of lanes) {
    const overflowing = lane.original.offsetWidth > lane.row.clientWidth + 2;
    if (overflowing !== lane.cycles) {
      lane.cycles = overflowing;
      lane.copy.hidden = !overflowing;
      if (!overflowing) lane.position = lane.row.scrollLeft = 0;
    }
    if (lane.cycles) lane.span = lane.copy.offsetLeft - lane.original.offsetLeft;
  }
  updatePause();
}

function playCarousel() {
  stopCarousel();
  let lastTime = 0;
  function tick(time) {
    const elapsed = Math.min(time - (lastTime || time), 35);
    lastTime = time;
    for (const lane of lanes) {
      if (!lane.cycles || lane.span <= 0) continue;
      if (paused || time < lane.holdUntil || lane.row.matches(':focus-within') ||
          (canHover.matches && lane.row.matches(':hover'))) {
        lane.position = lane.row.scrollLeft;
        continue;
      }
      lane.position = (lane.position + lane.direction * elapsed * 0.026 + lane.span) % lane.span;
      lane.row.scrollLeft = lane.position;
    }
    frame = requestAnimationFrame(tick);
  }
  if (currentPage === 'experience' && lanes.length) frame = requestAnimationFrame(tick);
}

function renderGallery() {
  stopCarousel();
  const host = $('#people-rows');
  host.replaceChildren();
  lanes = [];
  if (!profiles.length) {
    emptyPeople(host, '等第一张生活名片', '用你自己的网页，和大家打声招呼。');
    updatePause();
    return;
  }
  const groups = profiles.length > 1
    ? [profiles.filter((_, index) => index % 2 === 0), profiles.filter((_, index) => index % 2 === 1)]
    : [profiles];
  for (const [index, group] of groups.entries()) {
    const row = document.createElement('div');
    row.className = 'people-row';
    row.setAttribute('role', 'region');
    row.setAttribute('aria-label', index === 0 ? '生活名片第一排' : '生活名片第二排');
    const original = document.createElement('div');
    original.className = 'people-strip';
    original.append(...group.map(item => lifeCard(item)));
    const copy = original.cloneNode(true);
    copy.setAttribute('aria-hidden', 'true');
    for (const anchor of copy.querySelectorAll('a')) anchor.tabIndex = -1;
    copy.hidden = true;
    row.append(original, copy);
    host.append(row);
    const lane = {
      row, original, copy, position: 0, span: 0, holdUntil: 0, cycles: false, direction: index === 0 ? 1 : -1,
    };
    for (const event of ['pointerdown', 'wheel']) {
      row.addEventListener(event, () => { lane.holdUntil = performance.now() + 3200; }, { passive: true });
    }
    lanes.push(lane);
  }
  measureLanes();
  playCarousel();
}

async function loadGallery(append = false) {
  const route = currentPage;
  const version = ++galleryVersion;
  const offset = append ? nextOffset : 0;
  if (offset == null) return;
  const loading = route === 'experience';
  if (loading) {
    feedback('#people-feedback', '正在读取生活名片…');
    moreButton.disabled = true;
  }
  try {
    const result = await request('/api/profiles?offset=' + offset);
    if (currentPage !== route || version !== galleryVersion) return;
    profiles = append ? [...new Map([...profiles, ...result.profiles].map(item => [item.id, item])).values()] : result.profiles;
    nextOffset = result.next;
    if (route === 'home') {
      const host = $('#home-people-preview');
      if (profiles.length) host.replaceChildren(...profiles.slice(0, 2).map(item => lifeCard(item)));
      else emptyPeople(host, '你的生活名片', '留一句别人可以和你聊的话。');
    } else {
      renderGallery();
      moreButton.hidden = nextOffset == null;
      feedback('#people-feedback');
    }
  } catch (error) {
    if (currentPage !== route || version !== galleryVersion) return;
    if (loading) feedback('#people-feedback', error.message, { error: true, retry: () => loadGallery(append) });
    else $('#home-people-preview').textContent = '生活名片暂时无法读取。';
  } finally {
    if (version === galleryVersion) moreButton.disabled = false;
  }
}

function renderPublished(profile) {
  const region = $('#published-profile');
  region.replaceChildren();
  region.hidden = !profile;
  if (!profile) return;
  const link = document.createElement('a');
  link.className = 'text-link';
  link.href = profileLink(profile.id);
  link.textContent = '查看已公开的名片 →';
  const withdraw = document.createElement('button');
  withdraw.className = 'plain-action';
  withdraw.type = 'button';
  withdraw.textContent = '撤下名片';
  withdraw.addEventListener('click', async () => {
    withdraw.disabled = true;
    try {
      await request('/api/profiles/mine', { method: 'DELETE' });
      renderPublished(null);
      feedback('#upload-feedback', '名片已撤下。');
    } catch (error) {
      feedback('#upload-feedback', error.message, { error: true });
      withdraw.disabled = false;
    }
  });
  region.append(link, withdraw);
}

function clearFile() {
  fileVersion++;
  fileInput.value = '';
  readyFile = null;
  publishButton.disabled = true;
  $('#selected-profile').replaceChildren();
  $('#selected-profile').hidden = true;
}

function renderAccount(value) {
  if (account?.nickname !== value?.nickname) clearFile();
  account = value;
  authForm.hidden = Boolean(account);
  $('#profile-account').hidden = !account;
  $('#account-name').textContent = account?.nickname || '';
  if (!account) renderPublished(null);
}

async function loadAccount() {
  const version = ++accountVersion;
  feedback('#account-feedback', '正在读取登录状态…');
  try {
    const { account: value } = await request('/api/account');
    if (version !== accountVersion || currentPage !== 'make') return;
    renderAccount(value);
    feedback('#account-feedback');
    if (!value) return;
    if (currentRoute?.returnTo) {
      location.replace(currentRoute.returnTo);
      return;
    }
    const { profile } = await request('/api/profiles/mine');
    if (version === accountVersion && currentPage === 'make') renderPublished(profile);
  } catch (error) {
    if (version === accountVersion && currentPage === 'make') {
      feedback('#account-feedback', error.message, { error: true, retry: loadAccount });
    }
  }
}

async function showProfile(id, shared) {
  const version = ++profileVersion;
  activeProfile = undefined;
  const title = $('#profile-title');
  title.textContent = '生活名片';
  personalPage.hidden = true;
  personalPage.removeAttribute('src');
  sharedChat.hidden = true;
  sharedChat.removeAttribute('href');
  feedback('#profile-feedback', '正在打开生活名片…');
  try {
    const { profile, viewerOwns } = await request('/api/profiles/' + id);
    if (version !== profileVersion || currentPage !== 'profile') return;
    title.textContent = profile.nickname + '的生活名片';
    if (shared) {
      document.title = title.textContent + ' | 缘客松 Yuanathon';
      if (!viewerOwns) {
        sharedChat.href = '/#/chat/with/' + profile.id;
        sharedChat.hidden = false;
      }
    }
    personalPage.title = title.textContent + '网页预览';
    activeProfile = { id: profile.id, viewerOwns };
    personalPage.src = '/life-page/' + profile.id;
    personalPage.hidden = false;
    feedback('#profile-feedback');
  } catch (error) {
    if (version === profileVersion && currentPage === 'profile') {
      if (shared && error.status === 404) {
        document.title = '名片链接已失效 | 缘客松 Yuanathon';
        title.textContent = '名片链接已失效';
        feedback('#profile-feedback', '这张生活名片已撤下或尚未公开。');
        return;
      }
      feedback('#profile-feedback', error.message, { error: true, retry: () => showProfile(id, shared) });
    }
  }
}

window.addEventListener('message', event => {
  if (!activeProfile || currentPage !== 'profile' || personalPage.hidden ||
      event.source !== personalPage.contentWindow || event.origin !== 'null' ||
      event.data?.type !== 'yuanathon:open-chat') return;
  if (activeProfile.viewerOwns) {
    const status = $('#profile-feedback');
    feedback('#profile-feedback', '这是你的生活名片。去「认识一下」打开对方的名片就能发起聊天。');
    status.scrollIntoView({ block: 'nearest' });
    return;
  }
  location.hash = '#/chat/with/' + activeProfile.id;
});

function upload(file, path, method) {
  return request(path, { method, body: file, mediaType: 'text/html; charset=utf-8', timeout: 45_000 });
}

async function loadGuide() {
  if (profileGuide) return profileGuide;
  const response = await fetch(guidePath, { signal: AbortSignal.timeout(8000) });
  if (!response.ok) throw new Error('制作规则暂时无法读取。');
  profileGuide = await response.text();
  return profileGuide;
}

async function copyText(text) {
  const fallback = $('#copy-fallback');
  fallback.hidden = true;
  try {
    await navigator.clipboard.writeText(text);
    feedback('#copy-feedback', '已复制，可以发给你常用的 AI。');
  } catch {
    fallback.value = text;
    fallback.hidden = false;
    fallback.focus();
    fallback.select();
    feedback('#copy-feedback', '已选中提示词，可以手动复制。');
  }
}

pauseButton.addEventListener('click', () => {
  paused = !paused;
  updatePause();
});
reducedMotion.addEventListener('change', () => {
  paused = reducedMotion.matches;
  updatePause();
});
window.addEventListener('resize', () => { if (currentPage === 'experience') measureLanes(); });
moreButton.addEventListener('click', () => loadGallery(true));

$('#copy-short-prompt').addEventListener('click', () => copyText(shortPrompt));
$('#copy-full-prompt').addEventListener('click', async event => {
  const button = event.currentTarget;
  button.disabled = true;
  try {
    await copyText(await loadGuide());
  } catch (error) {
    feedback('#copy-feedback', error.message, { error: true });
  } finally {
    button.disabled = false;
  }
});

function setPasswordVisibility(toggle, visible) {
  const field = document.getElementById(toggle.getAttribute('aria-controls'));
  const label = field.name === 'confirmPassword' ? '确认密码' : '密码';
  field.type = visible ? 'text' : 'password';
  toggle.textContent = (visible ? '隐藏' : '显示') + label;
  toggle.setAttribute('aria-pressed', String(visible));
}

function hideAuthPasswords() {
  for (const toggle of authForm.querySelectorAll('.password-toggle')) setPasswordVisibility(toggle, false);
}

authForm.addEventListener('click', event => {
  const toggle = event.target.closest('.password-toggle');
  if (toggle) setPasswordVisibility(toggle, toggle.getAttribute('aria-pressed') !== 'true');
});

$('#switch-auth').addEventListener('click', () => {
  signUp = !signUp;
  $('#auth-submit').textContent = signUp ? '注册账号' : '登录';
  $('#switch-auth').textContent = signUp ? '已有账号，去登录' : '还没账号，去注册';
  authForm.elements.password.autocomplete = signUp ? 'new-password' : 'current-password';
  $('#confirm-password-field').hidden = !signUp;
  authForm.elements.confirmPassword.required = signUp;
  authForm.elements.confirmPassword.disabled = !signUp;
  authForm.elements.confirmPassword.value = '';
  hideAuthPasswords();
  feedback('#account-feedback');
});

authForm.addEventListener('submit', async event => {
  event.preventDefault();
  const authRoute = currentRoute;
  const body = Object.fromEntries(new FormData(authForm));
  if (signUp && body.password !== body.confirmPassword) {
    feedback('#account-feedback', '两次输入的密码不一致。', { error: true });
    authForm.elements.confirmPassword.focus();
    return;
  }
  const button = $('#auth-submit');
  const switchButton = $('#switch-auth');
  button.disabled = switchButton.disabled = true;
  feedback('#account-feedback', signUp ? '正在注册…' : '正在登录…');
  try {
    await request(signUp ? '/api/account/register' : '/api/account/login', { method: 'POST', body });
    authForm.reset();
    hideAuthPasswords();
    if (currentRoute === authRoute) await loadAccount();
  } catch (error) {
    if (currentRoute === authRoute) feedback('#account-feedback', error.message, { error: true });
  } finally {
    button.disabled = switchButton.disabled = false;
  }
});

$('#sign-out').addEventListener('click', async event => {
  const button = event.currentTarget;
  button.disabled = true;
  try {
    await request('/api/account/logout', { method: 'POST' });
    accountVersion++;
    renderAccount(null);
    feedback('#account-feedback', '已退出登录。');
    feedback('#upload-feedback');
  } catch (error) {
    feedback('#account-feedback', error.message, { error: true });
  } finally {
    button.disabled = false;
  }
});

fileInput.addEventListener('change', async () => {
  const version = ++fileVersion;
  const file = fileInput.files[0];
  readyFile = null;
  publishButton.disabled = true;
  $('#selected-profile').replaceChildren();
  $('#selected-profile').hidden = true;
  feedback('#upload-feedback');
  if (!file) return;
  if (!/\.html?$/i.test(file.name) || file.size > 5 * 1024 * 1024) {
    feedback('#upload-feedback', '请选择 5 MB 以内的 .html 或 .htm 文件。', { error: true });
    return;
  }
  feedback('#upload-feedback', '正在准备封面预览…');
  try {
    const { profile } = await upload(file, '/api/profiles/preview', 'POST');
    if (version !== fileVersion) return;
    const region = $('#selected-profile');
    region.replaceChildren(lifeCard(profile, false));
    region.hidden = false;
    readyFile = file;
    publishButton.disabled = publishing;
    feedback('#upload-feedback');
  } catch (error) {
    if (version !== fileVersion) return;
    if (error.status === 401) renderAccount(null);
    feedback('#upload-feedback', error.message, { error: true });
  }
});

uploadForm.addEventListener('submit', async event => {
  event.preventDefault();
  if (!readyFile || publishing) return;
  publishing = true;
  publishButton.disabled = fileInput.disabled = $('#sign-out').disabled = true;
  feedback('#upload-feedback', '正在发布生活名片…');
  try {
    const { profile } = await upload(readyFile, '/api/profiles/mine', 'PUT');
    clearFile();
    renderPublished(profile);
    feedback('#upload-feedback', '已公开，在「认识一下」可以看到你的生活名片。');
  } catch (error) {
    if (error.status === 401) renderAccount(null);
    feedback('#upload-feedback', error.message, { error: true });
  } finally {
    publishing = false;
    fileInput.disabled = $('#sign-out').disabled = false;
    publishButton.disabled = !readyFile;
  }
});

export function renderPeoplePage(route) {
  if (currentPage === 'make' && route.page !== 'make') {
    authForm.reset();
    hideAuthPasswords();
  }
  currentRoute = route;
  currentPage = route.page;
  if (currentPage !== 'experience') stopCarousel();
  if (currentPage !== 'profile') {
    activeProfile = undefined;
    profileVersion++;
    personalPage.removeAttribute('src');
    personalPage.hidden = true;
  }
  if (currentPage === 'home' || currentPage === 'experience') loadGallery();
  if (currentPage === 'make') loadAccount();
  if (currentPage === 'profile') showProfile(route.profile, route.shared);
}
