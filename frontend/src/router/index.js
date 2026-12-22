/**
 * @file Front-end routes. Pages that need a logged-in user (or an admin)
 * redirect to the login page. The real protection is on the server; these
 * guards only improve navigation.
 */
import { createRouter, createWebHistory } from 'vue-router';
import { auth } from '../store/auth';

const routes = [
  { path: '/', name: 'home', component: () => import('../views/HomeView.vue') },
  { path: '/cursus/:id', name: 'course', component: () => import('../views/CourseView.vue') },
  { path: '/lecons/:id', name: 'lesson', component: () => import('../views/LessonView.vue'), meta: { auth: true } },
  { path: '/inscription', name: 'register', component: () => import('../views/RegisterView.vue') },
  { path: '/connexion', name: 'login', component: () => import('../views/LoginView.vue') },
  { path: '/activation', name: 'activate', component: () => import('../views/ActivateView.vue') },
  { path: '/mon-espace', name: 'account', component: () => import('../views/AccountView.vue'), meta: { auth: true } },
  { path: '/certifications', name: 'certifications', component: () => import('../views/CertificationsView.vue'), meta: { auth: true } },
  { path: '/paiement/succes', name: 'payment-success', component: () => import('../views/PaymentSuccessView.vue'), meta: { auth: true } },
  { path: '/paiement/annule', name: 'payment-cancel', component: () => import('../views/PaymentCancelView.vue'), meta: { auth: true } },
  { path: '/admin', name: 'admin', component: () => import('../views/admin/AdminView.vue'), meta: { admin: true } },
  { path: '/:pathMatch(.*)*', redirect: '/' },
];

const router = createRouter({ history: createWebHistory(), routes });

router.beforeEach((to) => {
  if ((to.meta.auth || to.meta.admin) && !auth.isLogged) return { name: 'login', query: { next: to.fullPath } };
  if (to.meta.admin && !auth.isAdmin) return { name: 'home' };
  return true;
});

export default router;
