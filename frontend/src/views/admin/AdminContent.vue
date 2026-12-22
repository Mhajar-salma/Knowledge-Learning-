<!-- Content management: themes, courses and lessons (create / edit / delete). -->
<template>
  <div class="card">
    <h3>{{ form.id ? 'Modifier' : 'Ajouter' }} : {{ KIND[form.kind] }}</h3>
    <div class="row" style="justify-content:flex-start">
      <button v-for="(label, k) in KIND" :key="k" class="btn" :class="{ secondary: form.kind !== k }" @click="reset(k)">{{ label }}</button>
    </div>
    <form class="stack" style="max-width:100%;margin-top:10px" @submit.prevent="save">
      <label v-if="form.kind === 'themes'">Nom <input v-model="form.name" required /></label>
      <template v-else>
        <label>Titre <input v-model="form.title" required /></label>
        <label v-if="form.kind === 'courses'">Thème
          <select v-model.number="form.themeId" required>
            <option v-for="t in themes" :key="t.id" :value="t.id">{{ t.name }}</option>
          </select>
        </label>
        <label v-else>Cursus
          <select v-model.number="form.courseId" required>
            <option v-for="c in allCourses" :key="c.id" :value="c.id">{{ c.title }}</option>
          </select>
        </label>
        <label>Prix (en €) <input v-model.number="form.price" type="number" min="0" step="0.01" required /></label>
      </template>
      <template v-if="form.kind === 'lessons'">
        <label>Position <input v-model.number="form.position" type="number" min="1" /></label>
        <label>URL vidéo (https, optionnelle) <input v-model="form.videoUrl" /></label>
        <label>Contenu <textarea v-model="form.content" rows="5" required /></label>
      </template>
      <label v-if="form.kind !== 'lessons'">Description <textarea v-model="form.description" rows="2" /></label>
      <div class="row" style="justify-content:flex-start">
        <button class="btn">Enregistrer</button>
        <button v-if="form.id" type="button" class="btn secondary" @click="reset(form.kind)">Annuler</button>
      </div>
    </form>
  </div>

  <div v-for="t in themes" :key="t.id" class="card">
    <div class="row">
      <h3>{{ t.name }}</h3>
      <span><a href="#" @click.prevent="edit('themes', t)">modifier</a> · <a href="#" @click.prevent="remove('themes', t)">supprimer</a></span>
    </div>
    <div v-for="c in t.courses" :key="c.id" style="margin-left:16px">
      <div class="row">
        <strong>{{ c.title }} — {{ euros(c.priceCents) }}</strong>
        <span><a href="#" @click.prevent="edit('courses', c)">modifier</a> · <a href="#" @click.prevent="remove('courses', c)">supprimer</a></span>
      </div>
      <div v-for="l in c.lessons" :key="l.id" class="row" style="margin-left:16px">
        <span>{{ l.title }} — {{ euros(l.priceCents) }}</span>
        <span><a href="#" @click.prevent="editLesson(l.id)">modifier</a> · <a href="#" @click.prevent="remove('lessons', l)">supprimer</a></span>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive, computed, onMounted } from 'vue';
import { api, euros } from '../../services/api';

const emit = defineEmits(['error', 'success']);
const KIND = { themes: 'Thème', courses: 'Cursus', lessons: 'Leçon' };
const themes = ref([]);
const lessons = ref([]);
const form = reactive({ kind: 'themes' });
const allCourses = computed(() => themes.value.flatMap((t) => t.courses));

async function load() {
  try {
    themes.value = (await api('GET', '/api/themes')).themes;
    lessons.value = (await api('GET', '/api/admin/lessons')).lessons;
  } catch (e) { emit('error', e); }
}

/** Empties the form for a given kind of content. */
function reset(kind) {
  Object.keys(form).forEach((k) => delete form[k]);
  Object.assign(form, { kind, position: 1, content: '' });
}

function edit(kind, item) {
  reset(kind);
  Object.assign(form, item, { kind, price: item.priceCents !== undefined ? item.priceCents / 100 : undefined });
}

function editLesson(id) {
  edit('lessons', lessons.value.find((l) => l.id === id));
}

async function save() {
  const body = { ...form, priceCents: Math.round((form.price || 0) * 100) };
  const url = `/api/admin/${form.kind}${form.id ? `/${form.id}` : ''}`;
  try {
    await api(form.id ? 'PUT' : 'POST', url, body);
    emit('success', `${KIND[form.kind]} enregistré(e).`);
    reset(form.kind);
    await load();
  } catch (e) { emit('error', e); }
}

async function remove(kind, item) {
  if (!window.confirm(`Supprimer « ${item.name || item.title} » ?`)) return;
  try {
    await api('DELETE', `/api/admin/${kind}/${item.id}`);
    emit('success', 'Élément supprimé.');
    await load();
  } catch (e) { emit('error', e); }
}

onMounted(load);
</script>
