<script setup lang="ts">
// Min QR-kod: qr_token (aldrig e-post) + helskärmsläge när personalen skannar.
defineProps<{ qrToken: string, name: string }>()

const open = ref(false)
let wakeLock: { release: () => Promise<void> } | null = null

const close = async () => {
  open.value = false
  document.body.style.overflow = ''
  try { await wakeLock?.release() } catch {}
  wakeLock = null
}
const show = async () => {
  open.value = true
  document.body.style.overflow = 'hidden'
  // Håll skärmen tänd medan koden skannas (stöds inte överallt; då görs ingenting).
  try { wakeLock = await (navigator as any).wakeLock?.request('screen') ?? null } catch { wakeLock = null }
}
const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape' && open.value) close() }
onMounted(() => window.addEventListener('keydown', onKey))
onBeforeUnmount(() => { window.removeEventListener('keydown', onKey); document.body.style.overflow = '' })
</script>

<template>
  <div>
  <section class="flex flex-col items-center gap-3.5 rounded-3xl border-2 border-lyktan-line p-5" aria-label="Min QR-kod">
    <div class="flex items-center justify-between self-stretch">
      <h2 class="text-xl font-extrabold">Min QR-kod</h2>
      <span class="text-xs font-bold text-lyktan-mute">Visa för personalen</span>
    </div>
    <button type="button" class="rounded-[18px] border-2 border-lyktan-line bg-white p-3.5 transition hover:border-navy" aria-label="Visa QR-koden i helskärm" @click="show">
      <span class="block h-44 w-44"><KontoQrCode :value="qrToken" label="Din personliga QR-kod" /></span>
    </button>
    <span class="text-center text-[0.8rem] leading-normal text-lyktan-mute-2">Visa den när du kommer till ditt bord. Tryck för helskärm.</span>
  </section>

  <Teleport to="body">
    <div v-if="open" role="dialog" aria-modal="true" aria-label="QR-koden i helskärm" class="fixed inset-0 z-[100] flex flex-col items-center justify-center gap-6 bg-white px-5 py-8 text-center">
      <div class="flex flex-col gap-1">
        <span class="text-xs font-extrabold uppercase tracking-[0.12em] text-lyktan-accent">Min QR-kod</span>
        <span class="text-[1.6rem] font-extrabold leading-tight">{{ name }}</span>
      </div>
      <div class="rounded-[22px] border-[3px] border-lyktan-brand p-[18px]"><span class="block h-[min(70vw,300px)] w-[min(70vw,300px)]"><KontoQrCode :value="qrToken" label="Din personliga QR-kod" /></span></div>
      <button type="button" class="h-[52px] rounded-full bg-navy px-8 text-base font-extrabold text-white" @click="close">Stäng</button>
    </div>
  </Teleport>
  </div>
</template>
