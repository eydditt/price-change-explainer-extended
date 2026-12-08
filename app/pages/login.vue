<script setup>
const email = ref('')
const password = ref('')
const error = ref('')
const busy = ref(false)
const user = inject('currentUser')
async function submit() {
  error.value = ''; busy.value = true
  try {
    const result = await $fetch('/api/auth/login', { method: 'POST', body: { email: email.value, password: password.value } })
    user.value = result.user
    await navigateTo('/')
  } catch (e) { error.value = e?.data?.statusMessage || 'Sign-in failed. Check your details and try again.' }
  finally { busy.value = false }
}
onMounted(() => { if (user.value) navigateTo('/') })
</script>
<template>
  <section class="login-shell">
    <div class="login-aside">
      <div class="eyebrow">RANDICOR EPIC · PROCUREMENT WORKSPACE</div>
      <h1>Make every price change <em>traceable.</em></h1>
      <p>A controlled workspace for supplier submissions, item-manager approvals and procurement cost analysis.</p>
      <div class="login-points"><div><span>01</span> Supplier-owned submissions</div><div><span>02</span> Approval with an audit trail</div><div><span>03</span> Cost impact grounded in source data</div></div>
    </div>
    <div class="login-card">
      <div class="eyebrow">SECURE ACCESS</div><h2>Welcome back</h2><p class="muted">Sign in using the account provided by your administrator.</p>
      <form @submit.prevent="submit" class="form-stack">
        <label>Email address<input v-model="email" type="email" autocomplete="username" required maxlength="254" placeholder="name@company.com"></label>
        <label>Password<input v-model="password" type="password" autocomplete="current-password" required maxlength="128" placeholder="Your password"></label>
        <p v-if="error" class="alert alert-error" role="alert">{{ error }}</p>
        <button class="button button-primary button-wide" :disabled="busy">{{ busy ? 'Signing in…' : 'Sign in securely' }}</button>
      </form>
      <p class="fine-print">Accounts are created and managed by the system administrator. There are no shared production accounts.</p>
    </div>
  </section>
</template>
