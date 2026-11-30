<script setup lang="ts">
// QR-kod som SVG (ingen extern bild eller tjänst). Innehållet är bara den text vi skickar in.
import { encode } from 'uqr'

const props = withDefaults(defineProps<{ value: string, label?: string }>(), { label: 'QR-kod' })

const qr = computed(() => encode(props.value, { ecc: 'M', border: 1 }))
const path = computed(() => {
  const d: string[] = []
  qr.value.data.forEach((row, y) => {
    let x = 0
    while (x < row.length) {
      if (!row[x]) { x++; continue }
      let w = 1
      while (x + w < row.length && row[x + w]) w++
      d.push(`M${x} ${y}h${w}v1h-${w}z`)
      x += w
    }
  })
  return d.join('')
})
</script>

<template>
  <svg :viewBox="`0 0 ${qr.size} ${qr.size}`" role="img" :aria-label="label" shape-rendering="crispEdges" class="block h-full w-full">
    <rect width="100%" height="100%" fill="#fff" />
    <path :d="path" fill="#1C2233" />
  </svg>
</template>
