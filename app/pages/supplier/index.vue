<script setup>
const items=ref([]),submissions=ref([]),loading=ref(true),error=ref(''),success=ref(''),busy=ref(false)
const form=reactive({materialId:'',price:'',currency:'MYR',pricePer:1,effectiveDate:new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Kuala_Lumpur',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date(Date.now()+86400000)),reason:''})
async function load(){loading.value=true;error.value='';try{const [a,b]=await Promise.all([$fetch('/api/supplier/items'),$fetch('/api/supplier/submissions')]);items.value=a.items;submissions.value=b.submissions;if(!form.materialId&&items.value.length)form.materialId=items.value[0].id}catch(e){error.value=e?.data?.statusMessage||'Unable to load supplier data.'}finally{loading.value=false}}
async function submit(){busy.value=true;error.value='';success.value='';try{const r=await $fetch('/api/supplier/submissions',{method:'POST',body:form});success.value=r.message+(r.flagged?' This change is flagged for additional review.':'');form.price='';form.reason='';await load()}catch(e){error.value=e?.data?.statusMessage||'Submission could not be saved.'}finally{busy.value=false}}
onMounted(load)
</script>
<template>
  <div class="page-wrap">
    <div class="page-heading"><div><div class="eyebrow">SUPPLIER WORKSPACE</div><h1>Your price submissions</h1><p>Submit a new price for an assigned material and track every decision.</p></div><div class="heading-chip"><span class="status-dot"></span> Supplier access</div></div>
    <p v-if="error" class="alert alert-error" role="alert">{{ error }}</p><p v-if="success" class="alert alert-success" role="status">{{ success }}</p>
    <div class="content-grid supplier-grid">
      <section class="panel"><div class="panel-head"><div><div class="eyebrow">NEW SUBMISSION</div><h2>Submit a price update</h2></div><span class="step-number">01</span></div>
        <form v-if="!loading" class="form-stack" @submit.prevent="submit">
          <label>Material<select v-model="form.materialId" required><option v-for="item in items" :key="item.id" :value="item.id">{{ item.id }} · {{ item.description }}</option></select></label>
          <div class="form-row"><label>New price<input v-model="form.price" type="text" inputmode="decimal" pattern="[0-9]+(\.[0-9]{1,8})?" required placeholder="0.00"></label><label>Currency<select v-model="form.currency"><option>MYR</option><option>USD</option><option>EUR</option><option>CNY</option></select></label></div>
          <div class="form-row"><label>Price per<select v-model.number="form.pricePer"><option :value="1">1 unit</option><option :value="100">100 units</option><option :value="1000">1,000 units</option></select></label><label>Effective date<input v-model="form.effectiveDate" type="date" required></label></div>
          <label>Reason for the change<textarea v-model="form.reason" rows="4" minlength="10" maxlength="1000" required placeholder="Explain the business reason for this price change. Avoid confidential information."></textarea><small class="field-hint">10–1,000 characters. Your reason is visible to the item manager and procurement.</small></label>
          <button class="button button-primary button-wide" :disabled="busy||!items.length">{{ busy ? 'Submitting…' : 'Submit for approval' }}</button>
        </form><div v-else class="loading-panel">Loading your assigned materials…</div>
        <p v-if="!loading&&!items.length" class="empty-state">No materials are assigned to this supplier account. Contact the item manager.</p>
      </section>
      <section class="panel"><div class="panel-head"><div><div class="eyebrow">YOUR CATALOGUE</div><h2>Assigned materials</h2></div><span class="count-pill">{{ items.length }} items</span></div>
        <div v-if="items.length" class="material-list"><div v-for="item in items" :key="item.id" class="material-row"><div><b>{{ item.description }}</b><small>{{ item.id }} · {{ item.uom }}</small></div><div class="material-price">{{ item.currency }} {{ item.price }}<small>per {{ item.pricePer }}</small><small v-if="item.currentReason">Latest approved reason: {{ item.currentReason }}</small></div></div></div><div v-else class="empty-state">No supplier materials found.</div>
      </section>
    </div>
    <section class="panel section-gap"><div class="panel-head"><div><div class="eyebrow">SUBMISSION HISTORY</div><h2>Previous submissions</h2></div><span class="count-pill">{{ submissions.length }} records</span></div>
      <div class="table-wrap"><table><thead><tr><th>Submitted</th><th>Material</th><th>Previous → submitted</th><th>Effective</th><th>Reason</th><th>Status</th></tr></thead><tbody><tr v-for="s in submissions" :key="s.id"><td>{{ new Date(s.submittedAt).toLocaleDateString() }}</td><td><b>{{ s.description }}</b><small>{{ s.materialId }}</small></td><td>{{ s.previousCurrency }} {{ s.previousPrice }} → {{ s.currency }} {{ s.price }}<small>{{ s.changePercent??'n/a' }}% change</small></td><td>{{ s.effectiveDate }}</td><td class="reason-cell">{{ s.reason }}<small v-if="s.decisionReason">Decision: {{ s.decisionReason }}</small></td><td><span class="badge" :class="'badge-'+s.status">{{ s.status }}</span><span v-if="s.flagged" class="flag-label">Flagged</span></td></tr><tr v-if="!submissions.length"><td colspan="6" class="empty-cell">No submissions yet.</td></tr></tbody></table></div>
    </section>
  </div>
</template>
