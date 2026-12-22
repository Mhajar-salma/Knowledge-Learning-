/**
 * @file Shared authentication state (current user).
 * @module store/auth
 */
import { reactive } from 'vue';
import { api } from '../services/api';

export const auth = reactive({
  user: null,

  /** True when someone is logged in. */
  get isLogged() { return Boolean(this.user); },

  /** True for the administrator role. */
  get isAdmin() { return this.user?.role?.name === 'admin'; },

  /** Reloads the current user from the server cookie. */
  async refresh() {
    try { this.user = (await api('GET', '/api/auth/me')).user; } catch { this.user = null; }
  },

  /** @param {string} email @param {string} password */
  async login(email, password) {
    this.user = (await api('POST', '/api/auth/login', { email, password })).user;
  },

  async logout() {
    await api('POST', '/api/auth/logout');
    this.user = null;
  },
});
