import { riddles } from './content.js';

const pages = new Set(['home', 'experience', 'make', 'partners', 'wall', 'riddles', 'me', 'center', 'chat']);
const isRecordId = value => /^[a-f0-9]{24}$/.test(value ?? '');

export function sharedProfileId(pathname) {
  return /^\/p\/([a-f0-9]{24})$/.exec(pathname)?.[1];
}

export function resolveRoute(hash, pathname = '/') {
  const shared = !hash && sharedProfileId(pathname);
  if (shared) return { page: 'profile', profile: shared, shared: true };
  const [name, part, id, rest] = hash.replace(/^#\/?/, '').split('/');
  if (name === 'card' && /^[a-z0-9-]+$/.test(part ?? '') && id === undefined) {
    return { page: 'wall', card: part };
  }
  if (name === 'profile' && isRecordId(part) && id === undefined) {
    return { page: 'profile', profile: part };
  }
  if (name === 'chat' && part === 'with' && isRecordId(id) && rest === undefined) {
    return { page: 'chat', profile: id };
  }
  if (name === 'make' && part === 'chat' && rest === undefined && (id === undefined || isRecordId(id))) {
    return { page: 'make', returnTo: id ? '#/chat/with/' + id : '#/chat' };
  }
  if (['chat', 'analysis'].includes(name) && isRecordId(part) && id === undefined) {
    return { page: name, subject: part };
  }
  if (name === 'riddles' && id === undefined && riddles.some(riddle => riddle.id === part)) {
    return { page: 'riddles', riddle: part };
  }
  if (name === 'intent' && id === undefined) {
    return { page: 'intent', group: ['visit', 'booth', 'undecided'].includes(part) ? part : '' };
  }
  if (name === 'join' && rest === undefined && (id === undefined || /^[1-9]\d*$/.test(id))) {
    if (part === 'a') return { page: 'join', edit: id ?? null };
    return { page: 'make', replaceHash: '#/make' };
  }
  return { page: pages.has(name) ? name : 'home' };
}
