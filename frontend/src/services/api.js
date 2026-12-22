/**
 * @file Small HTTP client for the Knowledge Learning API.
 * - sends cookies (session + JWT) with every request;
 * - fetches a CSRF token once and adds it to every write request.
 * @module services/api
 */

let csrfToken = null;

/** @returns {Promise<string>} Current CSRF token (fetched on first use). */
async function getCsrfToken() {
  if (!csrfToken) {
    const res = await fetch('/api/csrf-token', { credentials: 'include' });
    csrfToken = (await res.json()).csrfToken;
  }
  return csrfToken;
}

/**
 * Calls the API and returns the parsed JSON body.
 * @param {string} method - HTTP method.
 * @param {string} url - Path starting with /api.
 * @param {object} [body] - JSON body.
 * @returns {Promise<any>} Response body.
 * @throws {Error} With `status` and `details` when the API answers an error.
 */
export async function api(method, url, body) {
  const headers = { Accept: 'application/json' };
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (method !== 'GET') headers['X-CSRF-Token'] = await getCsrfToken();

  const res = await fetch(url, {
    method, headers, credentials: 'include', body: body === undefined ? undefined : JSON.stringify(body),
  });
  const data = res.status === 204 ? null : await res.json().catch(() => null);
  if (!res.ok) {
    if (res.status === 403 && data && /CSRF/.test(data.error)) csrfToken = null; // token will be refreshed
    const err = new Error((data && data.error) || `Erreur ${res.status}`);
    err.status = res.status;
    err.details = data && data.details;
    throw err;
  }
  return data;
}

/** Formats cents as euros ("5000" -> "50,00 €"). */
export const euros = (cents) => (cents / 100).toLocaleString('fr-FR', { style: 'currency', currency: 'EUR' });
