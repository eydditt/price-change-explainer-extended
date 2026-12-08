<script setup>
const user = useState('current-user', () => null)
const loading = useState('auth-loading', () => true)
const route = useRoute()
async function refreshUser() {
  try { const result = await $fetch('/api/auth/me'); user.value = result.user }
  catch { user.value = null }
  finally { loading.value = false }
}
async function signOut() {
  try { await $fetch('/api/auth/logout', { method: 'POST' }) } finally { user.value = null; await navigateTo('/login') }
}
onMounted(async () => {
  await refreshUser()
  try { const status = await $fetch('/api/setup/status'); if (status.needsSetup && route.path !== '/setup') await navigateTo('/setup'); else if (!status.needsSetup && route.path === '/setup') await navigateTo('/login'); else if (!user.value && !['/login','/setup'].includes(route.path)) await navigateTo('/login'); else if (user.value && route.path === '/login') await navigateTo('/') } catch {}
})
watch(() => route.path, async (path) => { if (path !== '/login' && path !== '/setup' && !user.value && !loading.value) await refreshUser() })
provide('currentUser', user)
provide('signOut', signOut)
</script>
<template>
  <div class="app-frame">
    <header v-if="user && route.path !== '/login'" class="topbar">
      <NuxtLink to="/" class="brand"><span class="brand-mark">PC</span><span>Price Change <b>Explainer</b></span></NuxtLink>
      <nav class="main-nav" aria-label="Main navigation">
        <NuxtLink v-if="['supplier'].includes(user.role)" to="/supplier">Supplier portal</NuxtLink>
        <NuxtLink v-if="['item_manager','administrator'].includes(user.role)" to="/manager">Review queue</NuxtLink>
        <NuxtLink v-if="['procurement','item_manager','administrator'].includes(user.role)" to="/procurement">Procurement</NuxtLink>
        <NuxtLink v-if="user.role==='administrator'" to="/admin">Administration</NuxtLink>
      </nav>
      <div class="account-menu"><span>{{ user.fullName }} <small>{{ user.role.replace('_',' ') }}</small></span><button class="button button-quiet button-small" @click="signOut">Sign out</button></div>
    </header>
    <main :class="{ 'auth-main': route.path === '/login' }"><NuxtPage /></main>
    <footer class="footer"><span>Price Change Explainer Extended</span><span>Scenario 2 · Supplier price intelligence</span></footer>
  </div>
</template>
