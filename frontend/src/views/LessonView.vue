<!-- Lesson page: video + text sheet + "validate the lesson" button. -->
<template>
  <AlertMessage :error="error" :success="success" />
  <template v-if="lesson">
    <p class="muted">
      {{ lesson.course.theme.name }} ›
      <RouterLink :to="`/cursus/${lesson.course.id}`">{{ lesson.course.title }}</RouterLink>
    </p>
    <h1>{{ lesson.title }}</h1>
    <iframe v-if="lesson.videoUrl" class="video" :src="lesson.videoUrl" title="Vidéo de la leçon" allowfullscreen />
    <div v-else class="video">▶ Vidéo de la leçon</div>
    <article class="card">
      <p v-for="(p, i) in lesson.content.split('\n\n')" :key="i">{{ p }}</p>
    </article>
    <div class="row">
      <span v-if="lesson.validated" class="badge ok">Leçon validée ✓</span>
      <button v-else-if="lesson.owned" class="btn" :disabled="busy" @click="validate">Valider la leçon</button>
      <RouterLink :to="`/cursus/${lesson.course.id}`" class="btn secondary">Retour au cursus</RouterLink>
    </div>
  </template>
</template>

<script setup>
import { ref, onMounted } from 'vue';
import { useRoute } from 'vue-router';
import { api } from '../services/api';
import AlertMessage from '../components/AlertMessage.vue';

const route = useRoute();
const lesson = ref(null);
const error = ref(null);
const success = ref('');
const busy = ref(false);

onMounted(async () => {
  try { lesson.value = (await api('GET', `/api/lessons/${route.params.id}`)).lesson; } catch (e) { error.value = e; }
});

/** Marks the lesson as validated and shows course / certification results. */
async function validate() {
  busy.value = true;
  try {
    const result = await api('POST', `/api/lessons/${lesson.value.id}/validate`);
    lesson.value.validated = true;
    success.value = 'Leçon validée !';
    if (result.courseValidated) success.value += ' Le cursus est validé.';
    if (result.certificationObtained) success.value += ' 🎓 Vous obtenez la certification Knowledge Learning du thème !';
  } catch (e) { error.value = e; } finally { busy.value = false; }
}
</script>
