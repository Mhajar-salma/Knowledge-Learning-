<!-- Layout: header with navigation, page content, footer. -->
<template>
  <header class="header">
    <RouterLink to="/" class="brand">
      <img src="./components/logo-mark.svg" alt="" width="36" height="36" />
      <span>Knowledge <strong>Learning</strong></span>
    </RouterLink>
    <nav>
      <RouterLink to="/">Formations</RouterLink>
      <template v-if="auth.isLogged">
        <RouterLink to="/mon-espace">Mon espace</RouterLink>
        <RouterLink to="/certifications">Certifications</RouterLink>
        <RouterLink v-if="auth.isAdmin" to="/admin">Back-office</RouterLink>
        <a href="#" @click.prevent="logout">Déconnexion</a>
      </template>
      <template v-else>
        <RouterLink to="/connexion">Connexion</RouterLink>
        <RouterLink to="/inscription" class="btn">Inscription</RouterLink>
      </template>
    </nav>
  </header>
  <div v-if="auth.isLogged && !auth.user.isActive" class="banner">
    Votre compte n'est pas encore activé : cliquez sur le lien reçu par e-mail pour pouvoir acheter.
  </div>
  <main><RouterView /></main>
  <footer>© Knowledge Learning — plateforme e-learning (projet de formation)</footer>
</template>

<script setup>
import { useRouter } from 'vue-router';
import { auth } from './store/auth';

const router = useRouter();
async function logout() {
  await auth.logout();
  router.push('/');
}
</script>

<style scoped>
.header { background: #fff; display: flex; justify-content: space-between; align-items: center; padding: 10px 24px;
  border-bottom: 3px solid var(--primary); flex-wrap: wrap; gap: 8px; }
.brand { display: flex; align-items: center; gap: 10px; text-decoration: none; color: var(--primary-dark); font-size: 1.3em; }
nav { display: flex; gap: 16px; align-items: center; flex-wrap: wrap; }
nav a { text-decoration: none; }
nav a.router-link-exact-active:not(.btn) { font-weight: bold; color: var(--primary-dark); }
.banner { background: var(--primary-dark); color: #fff; text-align: center; padding: 8px; }
footer { text-align: center; padding: 16px; color: #6b7585; font-size: .85em; }
</style>
