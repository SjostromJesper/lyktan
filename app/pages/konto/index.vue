<script setup lang="ts">
// Kontosidan: QR-koden (skannas av personalen), "Skanna QR-kod" och skills som levlas upp med XP.
import type { AccountOverview } from '#shared/utils/accountView'

definePageMeta({ middleware: 'account' })
useSeoMeta({ title: 'Mitt konto | Butik Lyktan', robots: 'noindex' })

const { logout, refresh: refreshAccount } = useAccount()
const { data, error, refresh } = await useFetch<AccountOverview>('/api/konto/overview', { key: 'konto-overview' })

const fullName = computed(() => `${data.value?.profile.firstName ?? ''} ${data.value?.profile.lastName ?? ''}`.trim())
const onSaved = async () => { await Promise.all([refresh(), refreshAccount()]) }
</script>

<template>
  <main class="px-4 pb-24 pt-8 sm:px-6 sm:pt-10">
    <div class="page-shell flex flex-col gap-6">
      <header class="flex flex-wrap items-start justify-between gap-4">
        <div class="flex flex-col gap-1.5">
          <span class="text-xs font-extrabold uppercase tracking-[0.12em] text-lyktan-accent">Mitt konto</span>
          <h1 class="text-[2rem] font-extrabold leading-tight sm:text-[2.5rem]">Hej {{ data?.profile.firstName }}!</h1>
          <span class="text-sm text-lyktan-mute">{{ data?.profile.email }}</span>
        </div>
        <button type="button" class="hidden h-11 items-center gap-2 rounded-full border-2 border-lyktan-line px-4 text-sm font-bold transition hover:border-navy lg:inline-flex" @click="logout">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 4h4v16h-4" /><path d="M10 8l-4 4 4 4" /><path d="M6 12h10" /></svg>
          Logga ut
        </button>
      </header>

      <p v-if="error" class="rounded-2xl bg-[#F9D9D6] p-4 text-sm font-semibold text-[#8E1F14]" role="alert">Vi kunde inte hämta ditt konto just nu. Ladda om sidan om en stund.</p>

      <div v-if="data" class="flex flex-col gap-6 lg:grid lg:grid-cols-[minmax(0,1fr)_380px] lg:items-start lg:gap-8">
        <!-- På mobil är wrapparna "contents" och order styr ordningen; på bred skärm blir de två kolumner. -->
        <div class="contents lg:flex lg:flex-col lg:gap-10">
          <KontoSkills class="order-3 lg:order-none" :skills="data.skills" :skills-xp="data.skillsXp" />
        </div>
        <div class="contents lg:flex lg:flex-col lg:gap-6">
          <KontoCard class="order-1 lg:order-none" :qr-token="data.qrToken" :name="fullName" />
          <KontoScan class="order-2 lg:order-none" />
          <KontoSettings class="order-4 lg:order-none" :profile="data.profile" @saved="onSaved" />
        </div>
      </div>
    </div>
  </main>
</template>
