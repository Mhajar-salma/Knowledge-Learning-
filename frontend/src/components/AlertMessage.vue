<!-- Displays an error (with field details) or a success message. -->
<template>
  <div v-if="error" class="alert error">
    {{ error.message || error }}
    <ul v-if="error.details">
      <li v-for="(msgs, field) in error.details" :key="field">{{ msgs.join(' ') }}</li>
    </ul>
  </div>
  <div v-else-if="success" class="alert success">{{ success }}</div>
</template>

<script setup>
defineProps({ error: { type: [Object, String, Error], default: null }, success: { type: String, default: '' } });
</script>
