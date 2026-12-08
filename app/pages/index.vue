<script setup>
const user = inject('currentUser')
watchEffect(() => {
  if (user.value) {
    if (user.value.role === 'supplier') navigateTo('/supplier')
    else if (user.value.role === 'item_manager') navigateTo('/manager')
    else if (user.value.role === 'procurement') navigateTo('/procurement')
    else if (user.value.role === 'administrator') navigateTo('/admin')
  } else if (import.meta.client) navigateTo('/login')
})
</script>
<template><div class="page-wrap"><div class="loading-panel">Loading your workspace…</div></div></template>
