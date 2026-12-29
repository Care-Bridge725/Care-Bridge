// Helper functions for building query strings and reading API list responses.

export function buildQuery(params = {}) {
  // Convert the filter object into ?key=value&key2=value2
  let text = '';
  const keys = Object.keys(params);

  for (let i = 0; i < keys.length; i++) {
    const key = keys[i];
    const value = params[key];

    if (value !== '' && value !== undefined && value !== null) {
      if (text !== '') {
        text = text + '&';
      }
      text = text + key + '=' + encodeURIComponent(String(value));
    }
  }

  if (text !== '') {
    return '?' + text;
  }
  return '';
}

export function unwrapList(payload) {
  // Accept an Axios response ({ data: { success, data: [...], pagination } }),
  // the API body itself ({ success, data: [...], pagination }), or a bare array.
  let body = payload;
  if (
    body &&
    !Array.isArray(body) &&
    body.data &&
    typeof body.data === 'object' &&
    !Array.isArray(body.data) &&
    ('success' in body.data || Array.isArray(body.data.data))
  ) {
    body = body.data;
  }

  let items = [];
  let pagination = null;

  if (Array.isArray(body)) {
    items = body;
  } else if (body && Array.isArray(body.data)) {
    items = body.data;
  }
  if (body && !Array.isArray(body) && body.pagination) {
    pagination = body.pagination;
  }

  return { items: items, pagination: pagination };
}

// Unwrap the payload from useAsync's Axios response or a raw API body, preserving null payloads.
export function unwrapPayload(response) {
  if (!response) return null;
  const body =
    response.data &&
    typeof response.data === 'object' &&
    !Array.isArray(response.data) &&
    'success' in response.data
      ? response.data
      : response;
  return body && 'data' in body ? body.data : body;
}

export function todayISO() {
  const now = new Date();
  const offset = now.getTimezoneOffset() * 60000;
  const adjusted = new Date(now.getTime() - offset);
  return adjusted.toISOString().slice(0, 10);
}

export function addDaysISO(days, from = new Date()) {
  const date = new Date(from);
  date.setDate(date.getDate() + days);
  const offset = date.getTimezoneOffset() * 60000;
  const adjusted = new Date(date.getTime() - offset);
  return adjusted.toISOString().slice(0, 10);
}
