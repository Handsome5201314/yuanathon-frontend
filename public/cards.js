import { formats, riddles, vessels } from './content.js';

const entities = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };

export function escapeText(value = '') {
  return String(value).replace(/[&<>"']/g, character => entities[character]);
}

export function category(card) {
  return vessels[card.vessel]?.label ?? formats[card.medium];
}

export function cardNumber(id) {
  return `NO.${String(id).padStart(3, '0')}`;
}

export function cardArt(card) {
  const vessel = vessels[card.vessel];
  if (vessel) {
    return `<figure class="card-art" data-vessel="${card.vessel}">
      <img src="${vessel.image}" alt="${vessel.alt}" loading="lazy" width="900" height="672">
    </figure>`;
  }
  if (card.medium === 'story') {
    return `<figure class="card-art">
      <img src="assets/rooftop.webp" alt="策展配图。雪夜里的屋顶与亮起的灯笼。" loading="lazy" width="900" height="672">
    </figure>`;
  }
  return `<div class="card-art" data-medium="${escapeText(card.medium)}" aria-hidden="true">
    <span class="art-glyph">${card.medium === 'letter' ? '✧' : '⌁'}</span>
  </div>`;
}

export function itemList(items = []) {
  return items.length
    ? `<ul class="selected-items">${items.map(item => `<li>${escapeText(item)}</li>`).join('')}</ul>`
    : '';
}

export function galleryCard(card, example = false) {
  return `<a class="gallery-card" href="#/card/${card.id}">
    ${cardArt(card)}
    <div class="gallery-card-content">
      <div class="card-meta"><span>${escapeText(category(card))}</span><span>${example ? '策展样卡' : cardNumber(card.id)}</span></div>
      <h3>${escapeText(card.title)}</h3>
      <p>${escapeText(card.quote)}</p>
    </div>
  </a>`;
}

export function cardDetails(card, example = false) {
  const riddle = card.riddle && riddles.find(item => item.id === card.riddle.id);
  const choice = riddle?.choices[card.riddle.choice];
  let work = escapeText(card.detail);
  if (card.url) {
    work = `<a class="text-link" href="${escapeText(card.url)}" target="_blank" rel="noopener noreferrer">打开作品 <span aria-hidden="true">↗</span></a>`;
  }
  return `${cardArt(card)}
    <div class="dialog-copy">
      <div class="card-meta"><span>${escapeText(category(card))}</span><span>${example ? '策展样卡' : cardNumber(card.id)}</span></div>
      <h2 id="detail-title">${escapeText(card.title)}</h2>
      <p>${escapeText(card.quote)}</p>
      ${itemList(card.items)}
      ${work ? `<h3>关于这件作品</h3><p>${work}</p>` : ''}
      ${card.split ? `<h3>我与 AI 的分工</h3><p>${escapeText(card.split)}</p>` : ''}
      ${choice ? `<h3>随卡的灯谜暗牌</h3><p>${escapeText(choice.signal)} · ${escapeText(choice.text)}</p>` : ''}
      ${example
        ? `<a class="button button-outline" href="${card.route ?? '#/make'}">${card.route ? '试试这道灯谜' : '制作我的生活名片'} <span aria-hidden="true">→</span></a>`
        : ''}
      ${!example && card.canEcho ? `<button class="button button-primary" type="button" data-echo="${card.id}" ${card.echoed ? 'disabled' : ''}>${card.echoed ? '已留下一枚回声' : '留一枚匿名回声'}</button>` : ''}
      <p class="feedback" id="echo-feedback" role="status"></p>
    </div>`;
}
