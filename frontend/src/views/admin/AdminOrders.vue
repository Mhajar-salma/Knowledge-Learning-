<!-- Purchases list. -->
<template>
  <p class="muted">Chiffre d'affaires (commandes payées) : <strong>{{ euros(revenue) }}</strong></p>
  <table>
    <thead><tr><th>N°</th><th>Date</th><th>Client</th><th>Contenu</th><th>Montant</th><th>Statut</th><th>Paiement</th></tr></thead>
    <tbody>
      <tr v-for="o in orders" :key="o.id">
        <td>{{ o.id }}</td>
        <td>{{ new Date(o.createdAt).toLocaleString('fr-FR') }}</td>
        <td>{{ o.user ? o.user.email : '—' }}</td>
        <td>{{ o.items.map((i) => i.label).join(', ') }}</td>
        <td>{{ euros(o.totalCents) }}</td>
        <td>{{ o.status }}</td>
        <td class="muted">{{ o.paymentProvider }}</td>
      </tr>
    </tbody>
  </table>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue';
import { api, euros } from '../../services/api';

const emit = defineEmits(['error']);
const orders = ref([]);
const revenue = computed(() => orders.value.filter((o) => o.status === 'paid').reduce((s, o) => s + o.totalCents, 0));
onMounted(async () => {
  try { orders.value = (await api('GET', '/api/admin/orders')).orders; } catch (e) { emit('error', e); }
});
</script>
