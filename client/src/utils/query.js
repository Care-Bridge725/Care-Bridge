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
  // Backend sends { success: true, data: [...], pagination: {...} }
  let items = [];
  let pagination = null;

  if (payload && payload.data && Array.isArray(payload.data)) {
    items = payload.data;
  }
  if (payload && payload.pagination) {
    pagination = payload.pagination;
  }

  return { items: items, pagination: pagination };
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
