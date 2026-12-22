<!-- Summary of every certification and validated course. -->
<template>
  <h1>Mes certifications</h1>
  <AlertMessage :error="error" />
  <p v-if="!certifications.length" class="muted">
    Validez toutes les leçons d'un thème pour obtenir la certification Knowledge Learning.
  </p>
  <div v-for="c in certifications" :key="c.id" class="card cert">
    <div class="medal">🎓</div>
    <div>
      <h2>Certification Knowledge Learning — {{ c.theme.name }}</h2>
      <p>Obtenue le {{ new Date(c.obtainedAt).toLocaleDateString('fr-FR') }} · N° {{ c.certificateCode }}</p>
    </div>
  </div>
  <h2>Cursus validés</h2>
  <ul v-if="validatedCourses.length">
    <li v-for="v in validatedCourses" :key="v.id">
      {{ v.course.theme.name }} — {{ v.course.title }}
      <span class="muted">({{ new Date(v.validatedAt).toLocaleDateString('fr-FR') }})</span>
    </li>
  </ul>
  <p v-else class="muted">Aucun cursus validé pour le moment.</p>
</template>

<script setup>
import { ref, onMounted } from 'vue';
import { api } from '../services/api';
import AlertMessage from '../components/AlertMessage.vue';

const certifications = ref([]);
const validatedCourses = ref([]);
const error = ref(null);
onMounted(async () => {
  try {
    const data = await api('GET', '/api/me/certifications');
    certifications.value = data.certifications;
    validatedCourses.value = data.validatedCourses;
  } catch (e) { error.value = e; }
});
</script>

<style scoped>
.cert { display: flex; gap: 16px; align-items: center; border-left: 6px solid var(--accent-green); }
.medal { font-size: 2.5em; }
.cert h2 { margin: 0; font-size: 1.1em; }
</style>
