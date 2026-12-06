import { escapeText as e } from './cards.js';
import { request } from './public-api.js';
import { profileCover } from './people.js';

const $ = selector => document.querySelector(selector);
const statusLabel = { pending: '等待接受', accepted: '聊天中', declined: '邀请已结束', blocked: '联系已关闭' };
const goals = { continue: '接着聊', meet: '约见面', boundary: '表达边界' };
const axisLabel = { interest: '共同兴趣', rhythm: '生活节奏', communication: '沟通偏好' };
const statusName = { common: '有共同点', clue: '有线索', unknown: '待了解' };
const when = new Intl.DateTimeFormat('zh-CN', { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' });
let route;
let timer;
let thread;
let draft;
let adoptedDraft;
let nonce;
let seen;
let pending = false;

function button(text, action, value = '', primary = false) {
  return `<button type="button" class="button ${primary ? 'button-primary' : 'button-outline'}" data-match="${action}" data-value="${e(value)}">${text}</button>`;
}

function loginLink() {
  const target = route?.page === 'chat'
    ? '#/make/chat' + (route.profile ? '/' + route.profile : '') : '#/make';
  return `<p>登录后可管理联系、兴趣与聊天。 <a class="text-link" href="${target}">去注册或登录 →</a></p>`;
}

function showProblem(region, error) {
  region.innerHTML = error.status === 401 ? loginLink() : `<p class="feedback" data-error role="alert">${e(error.message)}</p>`;
}

function chatLink(chat, current = false) {
  const name = e(chat.person?.nickname || '缘客松成员');
  const status = chat.state === 'pending' && !chat.outgoing ? '收到聊天邀请' : statusLabel[chat.state];
  return `<a class="match-chat-link" href="#/chat/${chat.id}"${current ? ' aria-current="page"' : ''}>
    <span class="match-avatar" aria-hidden="true">${e(Array.from(chat.person?.nickname || '缘')[0])}</span>
    <span><strong>${name}</strong><small>${e(chat.preview || status)}</small></span>
    ${chat.unread ? `<span class="match-unread" aria-label="${chat.unread} 条未读">${chat.unread}</span>` : ''}
  </a>`;
}

function chatWithLink(profile, label = '和我聊天', primary = false) {
  return `<a class="button ${primary ? 'button-primary' : 'button-outline'}" href="#/chat/with/${e(profile)}">${label}</a>`;
}

function renderInbox(chats, subject) {
  $('#match-inbox').innerHTML = chats.length
    ? chats.map(chat => chatLink(chat, chat.id === subject)).join('')
    : '<p class="match-muted">你的聊天邀请和会话会显示在这里。</p>';
}

async function openInbox(current) {
  const panel = $('#match-thread');
  try {
    const data = await request('/api/match/center');
    if (route !== current) return;
    renderInbox(data.chats);
    panel.innerHTML = data.chats.length
      ? '<div class="match-panel"><h2>选择一段会话</h2><p class="match-muted">从会话列表打开聊天或处理邀请。</p></div>'
      : '<div class="match-panel"><h2>还没有会话</h2><p class="match-muted">看到感兴趣的名片，点「和我聊天」就能发起邀请。</p><a class="text-link" href="#/experience">去认识一下 →</a></div>';
  } catch (error) { if (route === current) showProblem(panel, error); }
}

async function openProfileChat(current) {
  const panel = $('#match-thread');
  try {
    const lookup = await request('/api/match/with/' + current.profile);
    if (route !== current) return;
    if (lookup.viewerOwns) {
      panel.innerHTML = '<div class="match-panel"><h2>这是你的生活名片</h2><p class="match-muted">打开对方的名片就能发起聊天。</p><a class="text-link" href="#/experience">去认识一下 →</a></div>';
      return;
    }
    if (lookup.chat) {
      location.replace('#/chat/' + lookup.chat.id);
      return;
    }
    panel.innerHTML = `<div class="match-panel">
      <h2>与${e(lookup.person.nickname)}聊天</h2>
      <p class="match-muted">先发一份聊天邀请，对方接受后就能聊天。</p>
      ${button('发起邀请', 'invite', current.profile, true)}
      <p class="feedback" id="match-chat-status" role="status"></p>
    </div>`;
    const data = await request('/api/match/center');
    if (route === current) renderInbox(data.chats);
  } catch (error) { if (route === current) showProblem(panel, error); }
}

function cover(person) {
  const src = person?.coverImage ?? '';
  return /^https:\/\//i.test(src) || /^\/api\/profiles\/[a-f0-9]{24}\/cover$/.test(src)
    ? `<img class="match-cover" src="${e(src)}" alt="" referrerpolicy="no-referrer">`
    : '<div class="match-cover match-cover-fallback" aria-hidden="true"></div>';
}

function sharePanel(person) {
  const url = new URL('/p/' + person.profile, location.origin).href;
  return `<details class="profile-share">
    <summary class="button button-primary">分享名片</summary>
    <section class="glass profile-share-panel" aria-labelledby="profile-share-title">
      <header><h3 id="profile-share-title">分享我的生活名片</h3>
        <button class="profile-share-close" type="button" data-match="close-share" aria-label="关闭分享">×</button>
      </header>
      <p>任何拿到链接的人都能查看</p>
      <div class="profile-share-cover"></div>
      <div class="profile-share-copy">
        <input aria-label="名片链接" type="url" value="${e(url)}" readonly>
        ${button('复制链接', 'copy-share', '', true)}
      </div>
      <p class="profile-share-status" role="status"></p>
    </section>
  </details>`;
}

function closeShare(details) {
  details.open = false;
  details.querySelector('summary').focus();
}

async function copyShare(control) {
  const panel = control.closest('.profile-share-panel');
  const input = panel.querySelector('input');
  const status = panel.querySelector('[role="status"]');
  try {
    await navigator.clipboard.writeText(input.value);
    status.textContent = '链接已复制。';
  } catch {
    input.focus();
    input.select();
    status.textContent = '链接已选中，可手动复制。';
  }
}

async function center(current) {
  const region = $('#match-center');
  region.innerHTML = '<p class="feedback">正在打开个人中心…</p>';
  try {
    const data = await request('/api/match/center');
    if (route !== current) return;
    const { me, chats, interests } = data;
    region.innerHTML = `<div class="match-center-grid">
      <section class="glass match-panel match-me">${cover(me)}<div>
        <h2>${e(me.nickname)}</h2><p>${e(me.intro || '为生活名片添一点真实的日常。')}</p>
        <div class="profile-share-actions">
          <a class="button ${me.profile ? 'button-outline' : 'button-primary'}" href="#/make">管理名片</a>
          ${me.profile ? sharePanel(me) : ''}
        </div>
      </div></section>
      <section class="glass match-panel"><h2>最近聊天</h2>
        ${chats.length ? chats.slice(0, 4).map(chat => chatLink(chat)).join('') : '<p class="match-muted">收到邀请和新消息会在这里出现。</p>'}
        <a class="text-link" href="#/chat">打开聊天室 →</a>
      </section>
      <section class="glass match-panel"><h2>我感兴趣</h2><p class="match-muted">仅自己可见</p>
        ${interests.map(person => `<div class="match-interest">
          <div><a class="text-link" href="#/profile/${person.profile}">${e(person.nickname)}</a><p>${e(person.intro)}</p></div>
          <div class="match-actions"><a class="button button-outline" href="#/analysis/${person.profile}">看契合度</a>
            ${chatWithLink(person.profile, '去聊天室')} ${button('取消感兴趣', 'remove-interest', person.profile)}</div>
        </div>`).join('') || '<a class="text-link" href="#/experience">去认识一下 →</a>'}
      </section>
      <section class="glass match-panel"><h2>我的展位</h2><p class="match-muted">查看展品、审核进度和策展小纸条。</p><a class="text-link" href="#/me">查看展位 →</a></section>
    </div><p class="feedback" id="match-center-status" role="status"></p>`;
    if (me.profile) region.querySelector('.profile-share-cover').append(profileCover(me));
  } catch (error) { if (route === current) showProblem(region, error); }
}

async function profile(current) {
  const region = $('#match-profile-actions');
  const person = current.profile;
  region.replaceChildren();
  try {
    const data = await request('/api/match/center');
    if (route !== current) return;
    if (data.me.profile === person) {
      return;
    }
    const liked = data.interests.some(item => item.profile === person);
    region.innerHTML = `${button(liked ? '取消感兴趣' : '我感兴趣', liked ? 'remove-interest' : 'interest', person)}
      ${chatWithLink(person, '和我聊天', true)}
      <a class="button button-outline" href="#/analysis/${person}">看契合度</a><p class="feedback" id="match-profile-status" role="status"></p>`;
  } catch (error) {
    if (route !== current) return;
    region.innerHTML = chatWithLink(person, '和我聊天', true);
    if (error.status !== 401) {
      const message = document.createElement('p');
      message.className = 'feedback';
      message.textContent = error.message;
      region.append(message);
    }
  }
}

function drawThread(data) {
  const panel = $('#match-thread');
  const chat = data.chat;
  panel.innerHTML = `<header class="match-thread-head"><div><h2>${e(chat.person?.nickname || '会话')}</h2>
    ${chat.person?.profile ? `<a class="text-link" href="#/profile/${chat.person.profile}">查看生活名片 →</a>` : ''}
    </div><span>${statusLabel[chat.state]}</span></header>
    <div class="match-history" ${data.earlier ? '' : 'hidden'}>${button('较早消息', 'earlier', String(data.earlier || ''))}</div>
    <div class="match-messages" id="match-messages" role="log" aria-label="消息"></div>
    <p class="feedback match-chat-status" id="match-chat-status" role="status"></p>
    ${chat.state === 'pending'
      ? `<div class="match-controls">${chat.outgoing ? '邀请已发出，等待对方接受。'
        : button('接受邀请', 'accept', '', true) + button('婉拒', 'decline')}</div>`
      : ''}
    ${chat.state === 'accepted' ? `<form id="match-compose" class="match-compose">
      <textarea name="message" maxlength="900" rows="2" aria-label="消息" placeholder="输入消息…" required></textarea>
      ${button('AI 出主意', 'advice-panel')} <button class="button button-primary" type="submit">发送</button>
    </form>` : ''}
    <details class="match-controls"><summary>会话设置与进展</summary>
      ${chat.state === 'accepted' ? `<p>自愿记录双方进展。双方都确认建立关系时，才计入匿名建议评估。</p>
      <form id="match-outcome"><label>当前进展 <select name="outcome" required>
        <option value="">选择进展</option><option value="learning" ${data.outcome === 'learning' ? 'selected' : ''}>还在了解</option>
        <option value="relationship" ${data.outcome === 'relationship' ? 'selected' : ''}>已建立关系</option>
        <option value="ended" ${data.outcome === 'ended' ? 'selected' : ''}>这次没有继续</option>
      </select></label> <button class="button button-outline" type="submit">保存</button> ${button('撤回进展', 'clear-outcome')}</form>
      <p id="match-outcome-status" role="status">${data.mutual ? '双方都已确认建立关系。' : ''}</p>` : ''}
      <form id="match-report"><label>举报原因 <input name="reason" maxlength="240" required></label>
        <button class="button button-outline" type="submit">提交举报</button></form>
      ${chat.state !== 'blocked' ? button('关闭联系并拉黑', 'block') : ''}
    </details>`;
}

function appendMessages(items) {
  const feed = $('#match-messages');
  const atBottom = feed.scrollHeight - feed.scrollTop - feed.clientHeight < 100;
  for (const message of items) {
    if (message.id <= seen) continue;
    feed.append(messageBubble(message));
    seen = message.id;
  }
  if (atBottom) feed.scrollTop = feed.scrollHeight;
}

function messageBubble(message) {
  const bubble = document.createElement('div');
  bubble.className = message.mine ? 'match-message mine' : 'match-message';
  bubble.innerHTML = `<span>${message.mine ? '我' : e(thread?.person?.nickname || '对方')}</span><p>${e(message.text)}</p>
    <time datetime="${new Date(message.created).toISOString()}">${when.format(message.created)}</time>`;
  return bubble;
}

function advicePanel() {
  const region = $('#match-advice');
  region.hidden = false;
  region.innerHTML = `<header class="match-thread-head"><h2>AI 出主意</h2>${button('收起', 'close-advice')}</header>
    <p class="match-muted">仅自己可见。你主动填写的话题和双方公开名片摘要会提交给配置的 AI 服务。</p>
    <form id="match-advice-form" class="match-advice-form">
      <label>我想做什么<select name="intent">${Object.entries(goals).map(([id, label]) => `<option value="${id}">${label}</option>`).join('')}</select></label>
      <label>我想聊的话题<textarea name="topic" rows="3" required maxlength="300" placeholder="例如，想问对方平时最喜欢去哪家书店"></textarea></label>
      <button class="button button-primary" type="submit">给我出个主意</button>
    </form><div id="match-advice-result" aria-live="polite"></div>`;
  region.querySelector('select').focus();
}

async function readChat(current, initial = false) {
  const path = '/api/match/chat/' + current.subject;
  try {
    const data = await request(path + (seen ? '?after=' + seen : ''));
    if (route !== current) return;
    const changed = initial || !thread || thread.state !== data.chat.state;
    thread = data.chat;
    if (changed) {
      seen = 0;
      const full = initial ? data : await request(path);
      if (route !== current) return;
      drawThread(full);
      appendMessages(full.messages);
      if (thread.state !== 'accepted') $('#match-advice').hidden = true;
    } else appendMessages(data.messages);
    const status = $('#match-chat-status');
    if (status?.dataset.pollError) { status.textContent = ''; delete status.dataset.pollError; }
    if (changed || data.messages.length) {
      if (thread.state === 'accepted' && seen && !document.hidden) await request(path + '/read', { method: 'POST', body: { latest: seen } });
      if (route !== current) return;
      const inbox = await request('/api/match/center');
      if (route === current) renderInbox(inbox.chats, current.subject);
    }
  } catch (error) {
    if (route !== current) return;
    if (error.status === 401 || error.status === 404 || !thread) {
      showProblem($('#match-thread'), error);
      if ([401, 404].includes(error.status)) return;
    } else {
      const status = $('#match-chat-status');
      status.textContent = error.message;
      status.dataset.pollError = 'true';
    }
  }
  if (route === current) {
    clearTimeout(timer);
    timer = setTimeout(() => readChat(current), 2800);
  }
}

function drawAnalysis(result) {
  const body = result ? `<div class="match-evidence">${result.rows.map(row => `<article>
    <h3>${axisLabel[row.axis]}</h3><strong>${statusName[row.status]}</strong><p>${e(row.text)}</p>
    ${row.evidence.length ? `<small>你「${e(row.evidence[0])}」 · 对方「${e(row.evidence[1])}」</small>` : ''}
  </article>`).join('')}</div><h2>可以从这句话聊起</h2><p>${e(result.opening)}</p>
    ${chatWithLink(route.subject, '去聊天室', true)}` : '<p>查看共同兴趣、生活节奏和沟通偏好。资料不足的地方会标为「待了解」。</p>';
  $('#match-analysis').innerHTML = `<div class="match-analysis-controls">${button(result ? '重新分析' : '分析契合度', 'analyze', '', true)}</div>
    <p class="match-muted">点击后会将双方公开名片摘要交给配置的 AI 服务。</p><p class="feedback" id="match-analysis-status" role="status"></p>${body}`;
}

async function analysis(current) {
  const region = $('#match-analysis');
  region.innerHTML = '<p class="feedback">正在打开契合度…</p>';
  $('#match-analysis-title').textContent = '契合度';
  try {
    const [person, result] = await Promise.all([
      request('/api/profiles/' + current.subject), request('/api/match/analysis/' + current.subject),
    ]);
    if (route !== current) return;
    $('#match-analysis-title').textContent = '我和' + person.profile.nickname + '的契合度';
    drawAnalysis(result.analysis);
  } catch (error) { if (route === current) showProblem(region, error); }
}

function feedback(message, failed = false) {
  const node = $('#match-' + route.page + '-status');
  if (!node) return;
  node.textContent = message;
  node.toggleAttribute('data-error', failed);
}

$('#main').addEventListener('click', async event => {
  const control = event.target.closest('[data-match]');
  if (!control || !route) return;
  const { match: action, value } = control.dataset;
  const current = route;
  const path = '/api/match/chat/' + route.subject;
  if (action === 'copy-share') return copyShare(control);
  if (action === 'close-share') return closeShare(control.closest('.profile-share'));
  if (action === 'advice-panel') return advicePanel();
  if (action === 'close-advice') {
    $('#match-advice').hidden = true;
    return;
  }
  if (action === 'insert' && draft) {
    const box = $('#match-compose textarea');
    box.value = draft.draft;
    adoptedDraft = draft.id;
    nonce = null;
    if (matchMedia('(max-width:790px)').matches) $('#match-advice').hidden = true;
    box.focus();
    return;
  }
  if (pending) return;
  pending = control.disabled = true;
  try {
    if (action === 'earlier') {
      const data = await request(path + '?before=' + encodeURIComponent(value));
      if (route !== current) return;
      const feed = $('#match-messages');
      const height = feed.scrollHeight;
      feed.prepend(...data.messages.map(messageBubble));
      feed.scrollTop += feed.scrollHeight - height;
      control.dataset.value = data.earlier || '';
      control.parentElement.hidden = !data.earlier;
    } else if (action === 'analyze') {
      feedback('正在分析公开名片…');
      const result = await request('/api/match/analysis/' + current.subject, { method: 'POST', timeout: 30_000 });
      if (route === current) drawAnalysis(result);
    } else if (action === 'invite') {
      const result = await request('/api/match/invite/' + value, { method: 'POST' });
      if (route === current) location.replace('#/chat/' + result.chat.id);
    } else if (action === 'interest' || action === 'remove-interest') {
      await request('/api/match/interest/' + value, { method: action === 'interest' ? 'PUT' : 'DELETE' });
      if (route === current) await (current.page === 'center' ? center(current) : profile(current));
    } else if (['accept', 'decline', 'block'].includes(action)) {
      await request(path + '/' + action, { method: 'POST' });
      if (route === current) clearTimerAndRead(current);
    } else if (action === 'clear-outcome') {
      await request(path + '/outcome', { method: 'DELETE' });
      if (route === current) {
        $('#match-outcome').reset();
        $('#match-outcome select').value = '';
        $('#match-outcome-status').textContent = '已撤回本人的反馈。';
      }
    }
  } catch (error) { if (route === current) feedback(error.message, true); }
  finally { pending = control.disabled = false; }
});

$('#match-center').addEventListener('keydown', event => {
  const details = event.target.closest('.profile-share[open]');
  if (event.key !== 'Escape' || !details) return;
  event.preventDefault();
  closeShare(details);
});

function clearTimerAndRead(current) {
  clearTimeout(timer);
  return readChat(current);
}

$('#main').addEventListener('submit', async event => {
  const form = event.target;
  if (!['match-compose', 'match-advice-form', 'match-outcome', 'match-report'].includes(form.id)) return;
  event.preventDefault();
  const current = route;
  const control = event.submitter ?? form.querySelector('[type=submit]');
  if (control.disabled) return;
  control.disabled = true;
  const body = Object.fromEntries(new FormData(form));
  const composer = form.id === 'match-compose' ? form.elements.message : null;
  if (composer) composer.disabled = true;
  const path = '/api/match/chat/' + current.subject;
  try {
    if (form.id === 'match-advice-form') {
      $('#match-advice-result').textContent = '正在组织建议…';
      const result = await request(path + '/advice', { method: 'POST', body, timeout: 30_000 });
      if (route !== current) return;
      draft = result;
      $('#match-advice-result').innerHTML = `<p>${e(result.draft)}</p>${button('填入输入框', 'insert', '', true)}`;
    } else if (form.id === 'match-compose') {
      const token = nonce ??= crypto.randomUUID();
      await request(path + '/messages', { method: 'POST', body: {
        text: body.message, nonce: token, advice: adoptedDraft ?? undefined,
      } });
      if (route !== current) return;
      form.reset();
      adoptedDraft = null;
      nonce = null;
      feedback('');
      clearTimerAndRead(current);
    } else if (form.id === 'match-outcome') {
      const result = await request(path + '/outcome', { method: 'PUT', body: { value: body.outcome } });
      if (route === current) $('#match-outcome-status').textContent = result.mutual ? '双方都已确认建立关系。' : '已保存本人的反馈。';
    } else {
      await request(path + '/report', { method: 'POST', body: { reason: body.reason } });
      if (route === current) { form.reset(); feedback('举报已记录，运营可在本机查看。'); }
    }
  } catch (error) {
    if (route !== current) return;
    if (form.id === 'match-advice-form') $('#match-advice-result').textContent = error.message;
    else feedback(error.message, true);
  } finally {
    control.disabled = false;
    if (composer) composer.disabled = false;
  }
});

$('#main').addEventListener('input', event => {
  if (event.target.closest('#match-compose')) {
    nonce = null;
    if (!event.target.value.trim()) adoptedDraft = null;
  }
});

export function renderMatchPage(next) {
  route = next;
  clearTimeout(timer);
  thread = null;
  draft = null;
  adoptedDraft = null;
  nonce = null;
  seen = 0;
  $('#match-advice').hidden = true;
  if (route.page === 'profile' && !next.shared) profile(next);
  if (route.page === 'center') center(next);
  if (route.page === 'chat') {
    const detail = Boolean(next.subject || next.profile);
    $('[data-page="chat"]').toggleAttribute('data-chat-detail', detail);
    $('#back-to-inbox').hidden = !detail;
    $('#match-thread').innerHTML = '<p class="match-controls">正在打开会话…</p>';
    $('#match-inbox').replaceChildren();
    if (next.subject) readChat(next, true);
    else if (next.profile) openProfileChat(next);
    else openInbox(next);
  }
  if (route.page === 'analysis') analysis(next);
}
