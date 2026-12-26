import { DEFAULT_LIMIT, DEFAULT_PAGE, MAX_LIMIT } from './constants.js';

// Build the pagination object that is sent with list API responses.
export const paginate = function ({ page = DEFAULT_PAGE, limit = DEFAULT_LIMIT, total = 0 } = {}) {
  let pageNum = Number(page);
  let limitNum = Number(limit);

  if (!pageNum || pageNum < 1) {
    pageNum = DEFAULT_PAGE;
  }
  if (!limitNum || limitNum < 1) {
    limitNum = DEFAULT_LIMIT;
  }
  if (limitNum > MAX_LIMIT) {
    limitNum = MAX_LIMIT;
  }

  const totalPages = Math.ceil(total / limitNum);

  return {
    page: pageNum,
    limit: limitNum,
    total: total,
    totalPages: totalPages,
    hasNext: pageNum < totalPages,
    hasPrev: pageNum > 1,
  };
};

// Send a normal success response.
export const sendSuccess = function (res, data = null, message, status = 200) {
  const body = { success: true };

  if (message) {
    body.message = message;
  }
  body.data = data;

  return res.status(status).json(body);
};

// Send a list response together with pagination info.
export const sendList = function (res, data, pagination, extra = {}) {
  const body = {
    success: true,
    data: data,
    pagination: pagination,
  };

  const extraKeys = Object.keys(extra);
  for (let i = 0; i < extraKeys.length; i++) {
    body[extraKeys[i]] = extra[extraKeys[i]];
  }

  return res.status(200).json(body);
};
