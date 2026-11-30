<script setup lang="ts">
// Skills: en per spel. XP kommer från QR-koder på event, och varje skill har sin egen level.
import type { AccountOverview } from '#shared/utils/accountView'

defineProps<{ skills: AccountOverview['skills'], skillsXp: number }>()

const fmt = (n: number) => n.toLocaleString('sv-SE')
</script>

<template>
  <section class="flex flex-col gap-4" aria-label="Skills">
    <div class="flex items-baseline justify-between gap-3">
      <h2 class="text-xl font-extrabold">Skills</h2>
      <span class="text-sm font-bold text-lyktan-mute">{{ fmt(skillsXp) }} XP totalt</span>
    </div>
    <p class="-mt-2 text-sm leading-normal text-lyktan-mute-2">Skanna QR-koden på ett event så får du XP i det spelet och levlar upp.</p>

    <ul class="grid gap-3 sm:grid-cols-2">
      <li v-for="s in skills" :key="s.id" class="flex flex-col gap-3 rounded-[18px] border-2 border-lyktan-line bg-white p-4">
        <div class="flex items-center gap-3">
          <span class="grid h-11 w-11 shrink-0 place-items-center rounded-xl font-mono text-xs font-medium" :style="{ background: s.bg, color: s.fg }">{{ s.abbr }}</span>
          <span class="min-w-0 flex-1 truncate text-[0.95rem] font-extrabold">{{ s.name }}</span>
          <span class="shrink-0 text-sm font-extrabold">Level {{ s.level }}</span>
        </div>
        <div class="h-2 overflow-hidden rounded bg-lyktan-line" role="progressbar" :aria-label="`${s.name}, framsteg till nästa level`" :aria-valuenow="Math.round(s.progress * 100)" aria-valuemin="0" aria-valuemax="100"><div class="h-full rounded bg-lyktan-brand" :style="{ width: `${Math.round(s.progress * 100)}%` }" /></div>
        <div class="flex justify-between gap-3 text-xs text-lyktan-mute-2">
          <span class="font-mono">{{ fmt(s.xp) }} XP</span>
          <span>{{ s.xpNext === null ? 'Högsta level nådd' : `${fmt(s.xpNext - s.xp)} XP till level ${s.level + 1}` }}</span>
        </div>
      </li>
    </ul>
    <p v-if="!skills.length" class="text-sm text-lyktan-mute-2">Inga spel är upplagda än.</p>
  </section>
</template>
