export async function request(path, { method = 'GET', body, mediaType = 'application/json', timeout = 8000 } = {}) {
  let response;
  try {
    response = await fetch(path, {
      method,
      headers: body === undefined ? {} : { 'Content-Type': mediaType },
      body: mediaType === 'application/json' && body !== undefined ? JSON.stringify(body) : body,
      signal: AbortSignal.timeout(timeout),
    });
  } catch {
    throw new Error('连接展馆失败，请稍后重试。');
  }
  const data = await response.json().catch(() => null);
  if (!response.ok) {
    throw Object.assign(new Error(data?.error || '操作失败，请重试。'), { status: response.status });
  }
  if (!data) throw new Error('展馆返回了无法读取的数据。');
  return data;
}
