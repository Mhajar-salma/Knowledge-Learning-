<!-- Return page after payment: asks the server to check and confirm it. -->
<template>
  <h1>Paiement</h1>
  <AlertMessage :error="error" />
  <div v-if="order" class="card">
    <p class="alert success">Merci ! Votre paiement est confirmé, vos leçons sont débloquées.</p>
    <ul><li v-for="item in order.items" :key="item.id">{{ item.label }} — {{ euros(item.unitPriceCents) }}</li></ul>
    <RouterLink to="/mon-espace" class="btn">Accéder à mes leçons</RouterLink>
  </div>
  <p v-else-if="!error">Vérification du paiement…</p>
</template>

<script setup>
import { ref, onMounted } from 'vue';
import { useRoute } from 'vue-router';
import { api, euros } from '../services/api';
import AlertMessage from '../components/AlertMessage.vue';

const route = useRoute();
const order = ref(null);
const error = ref(null);
onMounted(async () => {
  try {
    order.value = (await api('POST', '/api/orders/confirm', { sessionId: route.query.session_id })).order;
  } catch (e) { error.value = e; }
});
</script>
