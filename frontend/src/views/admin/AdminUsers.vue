<!-- User management: role, activation, deletion. -->
<template>
  <table>
    <thead><tr><th>Utilisateur</th><th>Inscrit le</th><th>Rôle</th><th>Actif</th><th></th></tr></thead>
    <tbody>
      <tr v-for="u in users" :key="u.id">
        <td>{{ u.firstName }} {{ u.lastName }}<br /><span class="muted">{{ u.email }}</span></td>
        <td>{{ new Date(u.createdAt).toLocaleDateString('fr-FR') }}</td>
        <td>
          <select :value="u.role.name" :disabled="u.id === auth.user.id" @change="update(u, { role: $event.target.value })">
            <option v-for="r in roles" :key="r.id" :value="r.name">{{ r.label }}</option>
          </select>
        </td>
        <td>
          <input type="checkbox" :checked="u.isActive" :disabled="u.id === auth.user.id"
                 @change="update(u, { isActive: $event.target.checked })" />
        </td>
        <td><button v-if="u.id !== auth.user.id" class="btn danger" @click="remove(u)">Supprimer</button></td>
      </tr>
    </tbody>
  </table>
</template>

<script setup>
import { ref, onMounted } from 'vue';
import { api } from '../../services/api';
import { auth } from '../../store/auth';

const emit = defineEmits(['error', 'success']);
const users = ref([]);
const roles = ref([]);

async function load() {
  try {
    [users.value, roles.value] = await Promise.all([
      api('GET', '/api/admin/users').then((r) => r.users),
      api('GET', '/api/admin/roles').then((r) => r.roles),
    ]);
  } catch (e) { emit('error', e); }
}

async function update(user, changes) {
  try {
    await api('PATCH', `/api/admin/users/${user.id}`, changes);
    emit('success', `Utilisateur ${user.email} mis à jour.`);
  } catch (e) { emit('error', e); }
  await load();
}

async function remove(user) {
  if (!window.confirm(`Supprimer ${user.email} ?`)) return;
  try {
    await api('DELETE', `/api/admin/users/${user.id}`);
    emit('success', 'Utilisateur supprimé.');
  } catch (e) { emit('error', e); }
  await load();
}

onMounted(load);
</script>
