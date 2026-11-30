<script setup lang="ts">
// "Skanna QR-kod" på profilsidan: öppnar kameran och går till koden som skannas (XP eller achievement).
const open = ref(false)
const message = ref('')
const video = ref<HTMLVideoElement | null>(null)

let stream: MediaStream | null = null
let frame = 0

const stop = () => {
  cancelAnimationFrame(frame)
  stream?.getTracks().forEach((t) => t.stop())
  stream = null
}
const close = () => {
  open.value = false
  stop()
}

const start = async () => {
  open.value = true
  message.value = ''
  try {
    // Läses in först när någon skannar, så att kontosidan inte blir tyngre.
    const { default: jsQR } = await import('jsqr')
    const media = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } })
    // Stängdes rutan medan kameran startade ska den inte lämnas på.
    if (!open.value) return media.getTracks().forEach((t) => t.stop())
    stream = media
    await nextTick()
    const el = video.value!
    el.srcObject = media
    await el.play()

    const canvas = document.createElement('canvas')
    const context = canvas.getContext('2d', { willReadFrequently: true })!
    const read = () => {
      if (!stream) return
      if (el.readyState === el.HAVE_ENOUGH_DATA) {
        canvas.width = el.videoWidth
        canvas.height = el.videoHeight
        context.drawImage(el, 0, 0)
        const image = context.getImageData(0, 0, canvas.width, canvas.height)
        const found = jsQR(image.data, image.width, image.height)
        if (found?.data) {
          const target = qrTarget(found.data)
          if (target) {
            close()
            return navigateTo(target)
          }
          message.value = 'Det där är inte en kod från Butik Lyktan.'
        }
      }
      frame = requestAnimationFrame(read)
    }
    read()
  } catch (err: any) {
    stop()
    message.value = err?.name === 'NotAllowedError'
      ? 'Kameran nekades. Tillåt kameran för butiklyktan.se, eller skanna koden med mobilens kameraapp.'
      : 'Kameran gick inte att starta. Skanna koden med mobilens kameraapp i stället.'
  }
}

const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape' && open.value) close() }
onMounted(() => window.addEventListener('keydown', onKey))
onBeforeUnmount(() => { window.removeEventListener('keydown', onKey); stop() })
</script>

<template>
  <div>
    <button type="button" class="flex h-[54px] w-full items-center justify-center gap-2.5 rounded-full bg-lyktan-brand text-base font-extrabold text-navy" @click="start">
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 8V5a1 1 0 0 1 1-1h3M16 4h3a1 1 0 0 1 1 1v3M20 16v3a1 1 0 0 1-1 1h-3M8 20H5a1 1 0 0 1-1-1v-3" /><path d="M8 12h8" /></svg>
      Skanna QR-kod
    </button>

    <Teleport to="body">
      <div v-if="open" role="dialog" aria-modal="true" aria-label="Skanna QR-kod" class="fixed inset-0 z-[100] flex flex-col items-center justify-center gap-5 bg-white px-5 py-8 text-center">
        <span class="text-[1.4rem] font-extrabold">Skanna QR-kod</span>
        <video ref="video" class="aspect-square w-full max-w-[420px] rounded-3xl bg-black object-cover" muted playsinline />
        <p class="max-w-[320px] text-[0.95rem] text-lyktan-mute-2" role="status">{{ message || 'Rikta kameran mot QR-koden på eventet.' }}</p>
        <button type="button" class="h-[52px] rounded-full bg-navy px-8 text-base font-extrabold text-white" @click="close">Stäng</button>
      </div>
    </Teleport>
  </div>
</template>
