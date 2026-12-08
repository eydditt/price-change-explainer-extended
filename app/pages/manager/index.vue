<script setup>
const rows=ref([]),loading=ref(true),error=ref(''),message=ref(''),busyId=ref('')
const reasons=reactive({})
async function load(){loading.value=true;try{rows.value=(await $fetch('/api/manager/queue')).submissions}catch(e){error.value=e?.data?.statusMessage||'Unable to load review queue.'}finally{loading.value=false}}
async function decide(row,decision){busyId.value=row.id;error.value='';message.value='';try{await $fetch(`/api/manager/submissions/${row.id}/decision`,{method:'POST',body:{decision,reason:reasons[row.id]||''}});message.value=`Submission ${row.id} ${decision}.`;await load()}catch(e){error.value=e?.data?.statusMessage||'Decision could not be saved.'}finally{busyId.value=''}}
onMounted(load)
</script>
<template>
  <div class="page-wrap"><div class="page-heading"><div><div class="eyebrow">ITEM MANAGER WORKSPACE</div><h1>Submission review queue</h1><p>Review supplier evidence, check flagged changes and record a decision.</p></div><div class="metric-tile"><b>{{ rows.length }}</b><span>awaiting review</span></div></div>
    <p v-if="error" class="alert alert-error" role="alert">{{ error }}</p><p v-if="message" class="alert alert-success" role="status">{{ message }}</p>
    <div v-if="loading" class="loading-panel">Loading pending submissions…</div>
    <div v-else-if="!rows.length" class="panel empty-state large-empty"><div class="empty-icon">✓</div><h2>All caught up</h2><p>There are no pending supplier submissions.</p></div>
    <div v-else class="review-list"><article v-for="row in rows" :key="row.id" class="panel review-card"><div class="review-top"><div><div class="eyebrow">{{ row.id.slice(0,8) }} · {{ row.submittedAt.slice(0,10) }}</div><h2>{{ row.description }}</h2><p class="muted">Material {{ row.materialId }} · Supplier {{ row.supplierName }} ({{ row.supplierId }})</p></div><span class="badge" :class="row.flagged?'badge-flagged':'badge-pending'">{{ row.flagged?'Large change flagged':'Pending review' }}</span></div>
      <div class="submission-facts"><div><small>Previous approved price</small><b>{{ row.previousCurrency }} {{ row.previousPrice }}</b><small>per {{ row.previousPricePer }} {{ row.uom }}</small></div><div><small>New submitted price</small><b>{{ row.currency }} {{ row.price }}</b><small>per {{ row.pricePer }} {{ row.uom }} · {{ row.changePercent??'n/a' }}% change</small></div><div><small>Effective date</small><b>{{ row.effectiveDate }}</b></div></div>
      <div class="reason-box"><small>Supplier's stated reason</small><p>{{ row.reason }}</p></div>
      <label>Decision note<textarea v-model="reasons[row.id]" rows="2" maxlength="1000" placeholder="Required when rejecting; optional when approving."></textarea></label>
      <div class="button-row"><button class="button button-primary" :disabled="busyId===row.id" @click="decide(row,'approved')">{{ busyId===row.id?'Saving…':'Approve submission' }}</button><button class="button button-danger" :disabled="busyId===row.id" @click="decide(row,'rejected')">Reject with reason</button></div>
    </article></div>
  </div>
</template>
