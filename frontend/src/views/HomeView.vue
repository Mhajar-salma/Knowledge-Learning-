<!-- Catalogue: every theme with its courses. -->
<template>
  <h1>Nos formations en ligne</h1>
  <p>Étudiez de chez vous, en toute autonomie. Achetez un cursus complet ou une seule leçon.</p>
  <AlertMessage :error="error" />
  <section v-for="theme in themes" :key="theme.id" class="card">
    <h2>{{ theme.name }}</h2>
    <p class="muted">{{ theme.description }}</p>
    <div v-for="course in theme.courses" :key="course.id" class="row course">
      <div>
        <RouterLink :to="`/cursus/${course.id}`"><strong>{{ course.title }}</strong></RouterLink>
        <div class="muted">{{ course.lessons.length }} leçons</div>
      </div>
      <div class="row">
        <span class="price">{{ euros(course.priceCents) }}</span>
        <RouterLink :to="`/cursus/${course.id}`" class="btn secondary">Voir le cursus</RouterLink>
      </div>
    </div>
  </section>
</template>

<script setup>
import { ref, onMounted } from 'vue';
import { api, euros } from '../services/api';
import AlertMessage from '../components/AlertMessage.vue';

const themes = ref([]);
const error = ref(null);
onMounted(async () => {
  try { themes.value = (await api('GET', '/api/themes')).themes; } catch (e) { error.value = e; }
});
</script>

<style scoped>
.course { padding: 10px 0; border-top: 1px solid #e3e9ef; }
</style>
