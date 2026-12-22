<!-- Target of the link sent by e-mail: /activation?token=... -->
<template>
  <h1>Activation du compte</h1>
  <AlertMessage :error="error" :success="success" />
  <p v-if="!error && !success">Activation en cours…</p>
  <RouterLink v-if="success" to="/connexion" class="btn">Se connecter</RouterLink>
</template>

<script setup>
import { ref, onMounted } from 'vue';
import { useRoute } from 'vue-router';
import { api } from '../services/api';
import { auth } from '../store/auth';
import AlertMessage from '../components/AlertMessage.vue';

const route = useRoute();
const error = ref(null);
const success = ref('');
onMounted(async () => {
  try {
    success.value = (await api('POST', '/api/auth/activate', { token: route.query.token })).message;
    await auth.refresh();
  } catch (e) { error.value = e; }
});
</script>
