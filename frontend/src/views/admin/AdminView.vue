<!-- Back office (admin role): users, content, purchases. -->
<template>
  <h1>Back-office</h1>
  <div class="row tabs">
    <button v-for="(label, key) in TABS" :key="key" class="btn" :class="{ secondary: tab !== key }" @click="tab = key">
      {{ label }}
    </button>
  </div>
  <AlertMessage :error="error" :success="success" />
  <AdminUsers v-if="tab === 'users'" @error="onError" @success="onSuccess" />
  <AdminContent v-else-if="tab === 'content'" @error="onError" @success="onSuccess" />
  <AdminOrders v-else @error="onError" />
</template>

<script setup>
import { ref } from 'vue';
import AlertMessage from '../../components/AlertMessage.vue';
import AdminUsers from './AdminUsers.vue';
import AdminContent from './AdminContent.vue';
import AdminOrders from './AdminOrders.vue';

const TABS = { users: 'Utilisateurs', content: 'Contenus', orders: 'Achats' };
const tab = ref('users');
const error = ref(null);
const success = ref('');
const onError = (e) => { success.value = ''; error.value = e; };
const onSuccess = (msg) => { error.value = null; success.value = msg; };
</script>

<style scoped>
.tabs { justify-content: flex-start; margin-bottom: 16px; }
</style>
