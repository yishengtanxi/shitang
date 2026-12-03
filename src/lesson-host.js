// 宿主身份仅供未来业务显式使用，与营养样例账号独立。
const page = new URL(window.location.href);
page.search = '';
page.hash = '';
let root;
if (/\/(dashboard|nutrition)\/index\.html$/.test(page.pathname)) {
  root = new URL('../', page);
} else if (/\/index\.html$/.test(page.pathname)) {
  root = new URL('./', page);
} else {
  root = new URL(page.href);
  if (!root.pathname.endsWith('/')) root.pathname += '/';
}

// 在真实链接上修正首页导航，保留当前教师挂载前缀。
function prepareLinks() {
  for (const link of document.querySelectorAll('a.card[href]')) {
    const target = link.getAttribute('href');
    if (target === './dashboard/index.html' || target === './nutrition/index.html') {
      link.href = new URL(target, root).href;
    }
  }
}
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', prepareLinks, { once: true });
} else {
  prepareLinks();
}

let student = null;
let confirmed = false;
let generation = 0;
let controller;
let lastSnapshot;

function canonical(value) {
  if (Array.isArray(value)) return value.map(canonical);
  if (value && typeof value === 'object') {
    return Object.fromEntries(Object.keys(value).sort().map(key => [key, canonical(value[key])]));
  }
  return value;
}

async function confirmIdentity() {
  const current = ++generation;
  controller?.abort();
  controller = new AbortController();
  student = null;
  confirmed = false;
  try {
    const response = await fetch(new URL('_identity', root), {
      credentials: 'same-origin',
      cache: 'no-store',
      signal: controller.signal
    });
    if (!response.ok) throw new Error('identity_unavailable');
    const identity = await response.json();
    if (current !== generation) return null;
    student = identity.student ?? null;
    confirmed = true;
    return student;
  } catch {
    if (current === generation) {
      student = null;
      confirmed = false;
    }
    return null;
  }
}

// 必须先监听，再发起异步身份读取。消息只触发重新确认，不用于授权。
window.addEventListener('message', event => {
  if (event.source !== window.parent || event.origin !== window.location.origin) return;
  const message = event.data;
  if (!message || message.type !== 'rdfz:lesson-identity-changed') return;
  const snapshot = JSON.stringify(canonical(message.student ?? null));
  if (snapshot === lastSnapshot) return;
  lastSnapshot = snapshot;
  void confirmIdentity();
});

function requestLogin() {
  // 仅由用户主动操作调用；不在启动、记录进度或消息回调中调用。
  const frame = window.frameElement;
  if (!frame) return false;
  frame.dispatchEvent(new CustomEvent('rdfz:lesson-identity'));
  return true;
}

window.RDFZLessonIdentity = Object.freeze({
  requestLogin,
  confirmIdentity,
  getIdentity: () => ({ confirmed, student })
});
void confirmIdentity();
