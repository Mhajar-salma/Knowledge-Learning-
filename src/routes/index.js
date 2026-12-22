/**
 * @file API routes. Each route = URL + middlewares (security) + controller.
 * @module routes
 */

const express = require('express');
const rateLimit = require('express-rate-limit');
const a = require('../utils/asyncHandler');
const { requireAuth, requireRole } = require('../middlewares/auth');
const { ROLES } = require('../models');

/**
 * Builds the API router.
 * @param {object} c - Dependency container (controllers, csrf, config).
 * @returns {object} Router mounted on /api.
 */
function createRouter(c) {
  const router = express.Router();
  const {
    authController: auth, catalogController: catalog, orderController: orders,
    progressController: progress, adminController: admin, csrf, config,
  } = c;

  // Brute-force protection on authentication endpoints.
  const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000, limit: config.isTest ? 1000 : 30, standardHeaders: 'draft-7', legacyHeaders: false,
  });

  // CSRF token for the SPA (GET is not protected, it only issues the token).
  router.get('/csrf-token', (req, res) => res.json({ csrfToken: csrf.generateToken(req, res) }));

  // --- Public
  router.get('/themes', a(catalog.listThemes));
  router.get('/courses/:id', a(catalog.getCourse));
  router.get('/auth/me', a(auth.me));

  // --- Authentication
  router.post('/auth/register', authLimiter, a(auth.register));
  router.post('/auth/activate', authLimiter, a(auth.activate));
  router.post('/auth/resend-activation', authLimiter, a(auth.resendActivation));
  router.post('/auth/login', authLimiter, a(auth.login));
  router.post('/auth/logout', a(auth.logout));

  // --- Client area (logged in)
  router.get('/lessons/:id', requireAuth, a(catalog.getLesson));
  router.post('/lessons/:id/validate', requireAuth, a(progress.validateLesson));
  router.get('/me/certifications', requireAuth, a(progress.certifications));
  router.get('/me/learning', requireAuth, a(progress.myLearning));
  router.get('/orders', requireAuth, a(orders.list));
  router.post('/orders/checkout', requireAuth, a(orders.checkout));
  router.post('/orders/confirm', requireAuth, a(orders.confirm));
  router.post('/orders/:id/cancel', requireAuth, a(orders.cancel));

  // --- Back office (admin only)
  const adminOnly = requireRole(ROLES.ADMIN);
  router.get('/admin/users', adminOnly, a(admin.listUsers));
  router.get('/admin/roles', adminOnly, a(admin.listRoles));
  router.patch('/admin/users/:id', adminOnly, a(admin.updateUser));
  router.delete('/admin/users/:id', adminOnly, a(admin.deleteUser));
  router.post('/admin/themes', adminOnly, a(admin.createTheme));
  router.put('/admin/themes/:id', adminOnly, a(admin.updateTheme));
  router.delete('/admin/themes/:id', adminOnly, a(admin.deleteTheme));
  router.post('/admin/courses', adminOnly, a(admin.createCourse));
  router.put('/admin/courses/:id', adminOnly, a(admin.updateCourse));
  router.delete('/admin/courses/:id', adminOnly, a(admin.deleteCourse));
  router.get('/admin/lessons', adminOnly, a(admin.listLessons));
  router.post('/admin/lessons', adminOnly, a(admin.createLesson));
  router.put('/admin/lessons/:id', adminOnly, a(admin.updateLesson));
  router.delete('/admin/lessons/:id', adminOnly, a(admin.deleteLesson));
  router.get('/admin/orders', adminOnly, a(admin.listOrders));

  return router;
}

module.exports = { createRouter };
