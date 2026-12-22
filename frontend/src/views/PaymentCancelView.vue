<!-- Return page when the buyer cancels on the payment page. -->
<template>
  <h1>Paiement annulé</h1>
  <p>Aucun montant n'a été débité. Vous pouvez reprendre votre achat à tout moment.</p>
  <RouterLink to="/" class="btn">Retour aux formations</RouterLink>
</template>

<script setup>
import { onMounted } from 'vue';
import { useRoute } from 'vue-router';
import { api } from '../services/api';

const route = useRoute();
onMounted(() => {
  if (route.query.order) api('POST', `/api/orders/${route.query.order}/cancel`).catch(() => {});
});
</script>
