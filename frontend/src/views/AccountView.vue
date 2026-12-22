<!-- Customer area: purchased lessons and order history. -->
<template>
  <h1>Mon espace</h1>
  <p>Bonjour {{ auth.user.firstName }} !</p>
  <AlertMessage :error="error" />
  <h2>Mes leçons</h2>
  <p v-if="!courses.length" class="muted">Vous n'avez encore rien acheté. <RouterLink to="/">Voir les formations</RouterLink></p>
  <div v-for="course in courses" :key="course.id" class="card">
    <strong>{{ course.theme }} — <RouterLink :to="`/cursus/${course.id}`">{{ course.title }}</RouterLink></strong>
    <ul>
      <li v-for="l in course.lessons" :key="l.id">
        <RouterLink :to="`/lecons/${l.id}`">{{ l.title }}</RouterLink>
        <span v-if="l.validated" class="badge ok">validée</span>
      </li>
    </ul>
  </div>
  <h2>Mes commandes</h2>
  <table v-if="orders.length">
    <thead><tr><th>N°</th><th>Date</th><th>Contenu</th><th>Montant</th><th>Statut</th></tr></thead>
    <tbody>
      <tr v-for="o in orders" :key="o.id">
        <td>{{ o.id }}</td>
        <td>{{ new Date(o.createdAt).toLocaleString('fr-FR') }}</td>
        <td>{{ o.items.map((i) => i.label).join(', ') }}</td>
        <td>{{ euros(o.totalCents) }}</td>
        <td>{{ STATUS[o.status] }}</td>
      </tr>
    </tbody>
  </table>
  <p v-else class="muted">Aucune commande.</p>
</template>

<script setup>
import { ref, onMounted } from 'vue';
import { api, euros } from '../services/api';
import { auth } from '../store/auth';
import AlertMessage from '../components/AlertMessage.vue';

const STATUS = { pending: 'En attente', paid: 'Payée', cancelled: 'Annulée', failed: 'Échouée' };
const courses = ref([]);
const orders = ref([]);
const error = ref(null);
onMounted(async () => {
  try {
    [courses.value, orders.value] = await Promise.all([
      api('GET', '/api/me/learning').then((r) => r.courses),
      api('GET', '/api/orders').then((r) => r.orders),
    ]);
  } catch (e) { error.value = e; }
});
</script>
