<!-- Login form + "resend activation link". -->
<template>
  <h1>Connexion</h1>
  <AlertMessage :error="error" :success="info" />
  <form class="stack card" @submit.prevent="submit">
    <label>E-mail <input v-model="email" type="email" required autocomplete="email" /></label>
    <label>Mot de passe <input v-model="password" type="password" required autocomplete="current-password" /></label>
    <button class="btn" :disabled="busy">Se connecter</button>
  </form>
  <p>Pas encore de compte ? <RouterLink to="/inscription">Inscrivez-vous</RouterLink></p>
  <p class="muted">Lien d'activation perdu ?
    <a href="#" @click.prevent="resend">Renvoyer le lien à l'adresse saisie</a></p>
</template>

<script setup>
import { ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { api } from '../services/api';
import { auth } from '../store/auth';
import AlertMessage from '../components/AlertMessage.vue';

const route = useRoute();
const router = useRouter();
const email = ref('');
const password = ref('');
const error = ref(null);
const info = ref('');
const busy = ref(false);

async function submit() {
  busy.value = true;
  error.value = null;
  try {
    await auth.login(email.value, password.value);
    const next = typeof route.query.next === 'string' && route.query.next.startsWith('/') ? route.query.next : '/';
    router.push(next);
  } catch (e) { error.value = e; } finally { busy.value = false; }
}

async function resend() {
  error.value = null;
  try { info.value = (await api('POST', '/api/auth/resend-activation', { email: email.value })).message; } catch (e) { error.value = e; }
}
</script>
