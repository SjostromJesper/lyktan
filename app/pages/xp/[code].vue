<script setup lang="ts">
// QR-koden från ett event. Skannas från profilsidan (eller med mobilkameran) och ger XP i spelets skill.
// Utloggade skickas till inloggningen och kommer tillbaka hit efteråt.
definePageMeta({
  layout: 'login',
  middleware: async (to) => {
    const { account, refresh } = useAccount()
    await refresh()
    if (!account.value) return navigateTo({ path: '/logga-in', query: { till: to.fullPath } })
    if (account.value.needsProfile) return navigateTo({ path: '/logga-in', query: { steg: 'profil', till: to.fullPath } })
  }
})
useSeoMeta({ title: 'Hämta XP | Butik Lyktan', robots: 'noindex' })

type Result = { status: 'awarded' | 'already' | 'closed' | 'unknown', title?: string, xp?: number, skillName?: string }

const route = useRoute()
const { refresh } = useAccount()
const result = ref<Result | null>(null)
const error = ref('')
const busy = ref(true)

// Hämtas först i webbläsaren (inte vid serverrendering) så att förhandsvisningar av länken inte räknas.
onMounted(async () => {
  try {
    result.value = await $fetch<Result>('/api/konto/xp-claim', { method: 'POST', body: { code: route.params.code } })
    if (result.value.status === 'awarded') refresh()
  } catch (err: any) {
    error.value = err?.data?.statusMessage || 'Något gick fel. Försök igen.'
  } finally {
    busy.value = false
  }
})

const MESSAGES = {
  unknown: { title: 'Koden finns inte', text: 'Vi hittar ingen XP för den här QR-koden. Fråga personalen om du tror att det är fel.' },
  closed: { title: 'Koden gäller inte längre', text: 'Koden går bara att använda under eventet, i högst 3 timmar.' }
}
</script>

<template>
  <main class="flex flex-1 flex-col items-center gap-[18px] px-4 pt-14 text-center">
    <p v-if="busy" class="text-lyktan-mute">Hämtar…</p>

    <template v-else-if="result && (result.status === 'awarded' || result.status === 'already')">
      <div class="grid h-24 w-24 place-items-center rounded-full bg-lyktan-brand text-2xl font-extrabold text-navy">+{{ result.xp }}</div>
      <span class="text-xs font-extrabold uppercase tracking-[0.12em] text-lyktan-accent">{{ result.status === 'awarded' ? 'XP hämtad' : 'Du har redan hämtat den här' }}</span>
      <h1 class="text-[1.9rem] font-extrabold leading-tight">{{ result.title }}</h1>
      <p class="max-w-[320px] text-[0.95rem] leading-[1.55] text-lyktan-mute-2">
        {{ result.status === 'awarded' ? `Du fick ${result.xp} XP i ${result.skillName}.` : `Koden gav ${result.xp} XP i ${result.skillName}. Den går bara att använda en gång.` }}
      </p>
    </template>

    <template v-else>
      <h1 class="text-[1.75rem] font-extrabold">{{ result?.status === 'unknown' || result?.status === 'closed' ? MESSAGES[result.status].title : 'Något gick fel' }}</h1>
      <p class="max-w-[320px] text-[0.95rem] leading-[1.55] text-lyktan-mute-2">{{ result?.status === 'unknown' || result?.status === 'closed' ? MESSAGES[result.status].text : error }}</p>
    </template>

    <NuxtLink v-if="!busy" to="/konto" class="flex h-[54px] items-center justify-center self-stretch rounded-full bg-navy text-base font-extrabold text-white">Till mitt konto</NuxtLink>
  </main>
</template>
