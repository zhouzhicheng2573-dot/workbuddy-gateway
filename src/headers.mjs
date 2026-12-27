// 上游请求头构造（站点感知）：对齐 CodeBuddy 官方 CLI 的调用形态。
// 国内版与国际版协议同构，只有 origin / UA / 域名不同，均由站点配置提供。
import crypto from 'node:crypto';

/** 通用头（所有上游接口共用） */
export function commonHeaders(site) {
  return {
    'Content-Type': 'application/json',
    Accept: 'application/json, text/plain, */*',
    'X-Requested-With': 'XMLHttpRequest',
    Origin: site.origin,
    Referer: site.origin + '/',
    'User-Agent': site.userAgent,
  };
}

/** 聊天接口头：额外携带账号身份头（X-User-Id / X-Enterprise-Id / X-Domain）。 */
export function chatHeaders(site, auth) {
  const h = commonHeaders(site);
  h.Accept = 'text/event-stream';
  h.Authorization = 'Bearer ' + auth.accessToken;
  h['X-Request-ID'] = crypto.randomBytes(16).toString('hex');
  h['X-Request-Trace-Id'] = crypto.randomUUID();
  h['X-Product'] = site.product || 'SaaS';
  if (auth.uid) h['X-User-Id'] = auth.uid;
  else h['X-No-User-Id'] = '1';
  if (auth.enterpriseId) h['X-Enterprise-Id'] = auth.enterpriseId;
  else h['X-No-Enterprise-Id'] = '1';
  if (auth.domain) h['X-Domain'] = auth.domain;
  else h['X-No-Department-Info'] = '1';
  // WorkBuddy 桌面客户端通道：上游按 X-IDE-Type/X-IDE-Version/X-Private-Data 等头
  // 校验调用来源，只带 CLI UA 会被判 11128 "request illegal"（即使 token 正确）。
  if (site.desktopClient) {
    const ver = site.clientVersion || '5.13.4';
    const hex = (n) => crypto.randomBytes(n).toString('hex');
    h['User-Agent'] = `WorkBuddy/${ver}`;
    h['X-IDE-Type'] = 'WorkBuddy';
    h['X-IDE-Name'] = 'WorkBuddy';
    h['X-IDE-Version'] = ver;
    h['X-Private-Data'] = 'true';
    h['X-Product'] = site.product || 'SaaS';
    h['x-codebuddy-request'] = '1';
    h['X-Agent-Intent'] = 'craft';
    h['X-Agent-Purpose'] = 'conversation';
    h['X-Conversation-ID'] = crypto.randomUUID();
    h['X-Conversation-Request-ID'] = crypto.randomUUID();
    h['X-Conversation-Message-ID'] = crypto.randomUUID();
    h['traceparent'] = `00-${hex(16)}-${hex(8)}-01`;
    h['b3'] = `${hex(16)}-${hex(8)}-1-${hex(8)}`;
  }
  return h;
}

/** token 刷新头：X-Refresh-Token 只允许出现在刷新接口。 */
export function refreshHeaders(site, auth) {
  const h = commonHeaders(site);
  h['X-Refresh-Token'] = auth.refreshToken;
  h['X-Auth-Refresh-Source'] = 'workbuddy';
  if (auth.enterpriseId) h['X-Enterprise-Id'] = auth.enterpriseId;
  return h;
}

/** 计费/额度接口头。 */
export function billingHeaders(site, auth) {
  const h = {
    Accept: 'application/json',
    'Content-Type': 'application/json',
    Authorization: 'Bearer ' + auth.accessToken,
    Origin: site.origin,
    Referer: site.origin + '/',
    'User-Agent': site.userAgent,
  };
  if (auth.uid) h['X-User-Id'] = auth.uid;
  if (auth.enterpriseId) {
    h['X-Enterprise-Id'] = auth.enterpriseId;
    h['X-Tenant-Id'] = auth.enterpriseId;
  }
  if (auth.domain) h['X-Domain'] = auth.domain;
  return h;
}
