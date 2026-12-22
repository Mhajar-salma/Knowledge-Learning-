<!-- Course page: lessons, purchase of the whole course or of one lesson. -->
<template>
  <AlertMessage :error="error" />
  <template v-if="course">
    <p class="muted"><RouterLink to="/">Formations</RouterLink> › {{ course.theme.name }}</p>
    <div class="row">
      <h1>{{ course.title }}</h1>
      <span v-if="course.validated" class="badge ok">Cursus validé ✓</span>
    </div>
    <p>{{ course.description }}</p>

    <div class="card row">
      <div>
        Cursus complet ({{ course.lessons.length }} leçons) :
        <span class="price">{{ euros(course.priceCents) }}</span>
      </div>
      <span v-if="course.ownedAll" class="badge ok">Acheté</span>
      <button v-else class="btn" :disabled="busy" @click="buy('course', course.id)">Acheter le cursus</button>
    </div>

    <h2>Leçons</h2>
    <div v-for="lesson in course.lessons" :key="lesson.id" class="card row">
      <div>
        <strong>{{ lesson.title }}</strong>
        <span v-if="lesson.validated" class="badge ok">Validée ✓</span>
      </div>
      <div class="row">
        <template v-if="lesson.owned">
          <RouterLink :to="`/lecons/${lesson.id}`" class="btn">Suivre la leçon</RouterLink>
        </template>
        <template v-else>
          <span class="price">{{ euros(lesson.priceCents) }}</span>
          <button class="btn secondary" :disabled="busy" @click="buy('lesson', lesson.id)">Acheter la leçon</button>
        </template>
      </div>
    </div>
  </template>
</template>

<script setup>
import { ref, onMounted } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { api, euros } from '../services/api';
import { auth } from '../store/auth';
import AlertMessage from '../components/AlertMessage.vue';

const route = useRoute();
const router = useRouter();
const course = ref(null);
const error = ref(null);
const busy = ref(false);

onMounted(async () => {
  try { course.value = (await api('GET', `/api/courses/${route.params.id}`)).course; } catch (e) { error.value = e; }
});

/**
 * Starts a checkout and redirects to the payment page (Stripe test mode).
 * @param {'course'|'lesson'} type - Product type.
 * @param {number} id - Product id.
 */
async function buy(type, id) {
  if (!auth.isLogged) return router.push({ name: 'login', query: { next: route.fullPath } });
  busy.value = true;
  error.value = null;
  try {
    const { checkoutUrl } = await api('POST', '/api/orders/checkout', { type, id });
    window.location.href = checkoutUrl;
  } catch (e) {
    error.value = e;
    busy.value = false;
  }
}
</script>
