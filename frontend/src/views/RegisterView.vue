<!-- Account creation form. -->
<template>
  <h1>Créer un compte</h1>
  <AlertMessage :error="error" :success="success" />
  <form v-if="!success" class="stack card" @submit.prevent="submit">
    <label>Prénom <input v-model="form.firstName" required maxlength="80" autocomplete="given-name" /></label>
    <label>Nom <input v-model="form.lastName" required maxlength="80" autocomplete="family-name" /></label>
    <label>E-mail <input v-model="form.email" type="email" required autocomplete="email" /></label>
    <label>Mot de passe
      <input v-model="form.password" type="password" required minlength="8" maxlength="72" autocomplete="new-password" />
      <span class="muted">8 caractères minimum, avec majuscule, minuscule, chiffre et caractère spécial.</span>
    </label>
    <button class="btn" :disabled="busy">Créer mon compte</button>
  </form>
  <p>Déjà inscrit ? <RouterLink to="/connexion">Connectez-vous</RouterLink></p>
</template>

<script setup>
import { reactive, ref } from 'vue';
import { api } from '../services/api';
import AlertMessage from '../components/AlertMessage.vue';

const form = reactive({ firstName: '', lastName: '', email: '', password: '' });
const error = ref(null);
const success = ref('');
const busy = ref(false);

async function submit() {
  busy.value = true;
  error.value = null;
  try {
    success.value = (await api('POST', '/api/auth/register', form)).message;
  } catch (e) { error.value = e; } finally { busy.value = false; }
}
</script>
