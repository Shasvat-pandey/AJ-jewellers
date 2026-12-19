/**
 * Shared input/output sanitization and production error helpers.
 */

function escapeRegex(value) {
  return String(value || '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function safeErrorMessage(error, fallback = 'Server Error') {
  if (process.env.NODE_ENV === 'production') {
    return fallback;
  }
  return error?.message || fallback;
}

module.exports = {
  escapeRegex,
  escapeHtml,
  safeErrorMessage,
};
