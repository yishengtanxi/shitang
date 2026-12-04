// 纯静态课件的宿主身份预留入口；当前演示不调用登录或身份读取。
const root = new URL('./', import.meta.url);
let revision = 0;
let snapshotKey;
let identity = null;
let confirmed = false;
let pending = null;
let controller = null;
let loginRequested = false;

function stable(value) {
  if (Array.isArray(value)) return value.map(stable);
  if (value && typeof value === 'object') {
    return Object.fromEntries(Object.keys(value).sort().map(key => [key, stable(value[key])]));
  }
  return value;
}

// 先绑定监听器，再允许任何异步身份读取。
window.addEventListener('message', event => {
  if (event.source !== window.parent || event.origin !== location.origin) return;
  const message = event.data;
  if (!message || message.type !== 'rdfz:lesson-identity-changed') return;
  if (!Object.prototype.hasOwnProperty.call(message, 'student')) return;
  const key = JSON.stringify(stable(message.student));
  if (key === snapshotKey) return;
  snapshotKey = key;
  revision++;
  controller?.abort();
  controller = null;
  pending = null;
  identity = null;
  confirmed = false;
  loginRequested = false;
  window.dispatchEvent(new CustomEvent('lesson:identity-invalidated'));
  // 消息仅触发重新确认，不将消息里的学生当作业务授权。
  void readLessonIdentity().catch(() => {});
});

export function getLessonIdentity() {
  return { confirmed, identity: identity === null ? null : structuredClone(identity) };
}

export function readLessonIdentity({ force = false } = {}) {
  if (!force && pending) return pending;
  if (!force && confirmed) return Promise.resolve(getLessonIdentity());
  if (force) {
    revision++;
    controller?.abort();
    identity = null;
    confirmed = false;
    window.dispatchEvent(new CustomEvent('lesson:identity-invalidated'));
  }
  const current = revision;
  const requestController = new AbortController();
  controller = requestController;
  const request = (async () => {
    const response = await fetch(new URL('_identity', root), {
      credentials: 'same-origin',
      cache: 'no-store',
      signal: requestController.signal
    });
    if (!response.ok) throw new Error('lesson_identity_unavailable');
    const value = await response.json();
    if (current !== revision || requestController.signal.aborted) {
      throw new Error('lesson_identity_changed');
    }
    identity = value;
    confirmed = true;
    loginRequested = false;
    window.dispatchEvent(new CustomEvent('lesson:identity-confirmed'));
    return getLessonIdentity();
  })();
  pending = request;
  const cleanup = () => {
    if (pending === request) pending = null;
    if (controller === requestController) controller = null;
  };
  request.then(cleanup, cleanup);
  return request;
}

// 只允许从用户主动操作的处理函数调用。返回 false 表示没有派发。
export function requestLessonLogin() {
  if (loginRequested || !window.frameElement) return false;
  loginRequested = true;
  try {
    window.frameElement.dispatchEvent(new CustomEvent('rdfz:lesson-identity'));
    return true;
  } finally {
    // 合并同一操作中的重复调用；关闭弹框后下一次主动操作仍可重试。
    queueMicrotask(() => { loginRequested = false; });
  }
}
