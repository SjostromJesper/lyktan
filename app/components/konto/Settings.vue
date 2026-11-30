<script setup lang="ts">
// Mina uppgifter, Samtycke & integritet, Avsluta konto och Logga ut.
import type { AccountOverview } from '#shared/utils/accountView'

const props = defineProps<{ profile: AccountOverview['profile'] }>()
const emit = defineEmits<{ saved: [] }>()
const { logout } = useAccount()

type Panel = 'uppgifter' | 'samtycke' | 'radera' | null
const panel = ref<Panel>(null)
const toggle = (p: Exclude<Panel, null>) => { panel.value = panel.value === p ? null : p; message.value = ''; error.value = '' }

const message = ref('')
const error = ref('')
const busy = ref(false)

const form = reactive({ firstName: '', lastName: '', phone: '', birthYear: '' })
const marketing = ref(false)
const confirmText = ref('')
watch(() => props.profile, (p) => {
  Object.assign(form, { firstName: p.firstName, lastName: p.lastName, phone: p.phone ?? '', birthYear: p.birthYear ? String(p.birthYear) : '' })
  marketing.value = p.marketingOptIn
}, { immediate: true })

const send = async (fn: () => Promise<unknown>, ok: string) => {
  busy.value = true; error.value = ''; message.value = ''
  try {
    await fn()
    message.value = ok
    emit('saved')
  } catch (err: any) {
    error.value = err?.data?.statusMessage || 'Något gick fel. Försök igen.'
  } finally {
    busy.value = false
  }
}

const saveDetails = () => send(() => $fetch('/api/konto/update', { method: 'PATCH', body: { ...form } }), 'Dina uppgifter är sparade.')
const saveConsent = () => send(() => $fetch('/api/konto/update', { method: 'PATCH', body: { marketingOptIn: marketing.value } }), 'Sparat.')
const deleteAccount = async () => {
  busy.value = true; error.value = ''
  try {
    await $fetch('/api/konto/delete', { method: 'POST', body: { confirm: confirmText.value } })
    await navigateTo('/')
  } catch (err: any) {
    error.value = err?.data?.statusMessage || 'Kunde inte avsluta kontot.'
    busy.value = false
  }
}

const consentDate = computed(() => props.profile.consentAt ? new Date(props.profile.consentAt).toLocaleDateString('sv-SE', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Europe/Stockholm' }) : null)
const field = 'h-[46px] w-full min-w-0 rounded-xl border-2 border-lyktan-line bg-white px-3.5 text-base outline-none transition focus:border-navy'
const rowBtn = 'flex h-14 w-full items-center justify-between px-5 text-left text-[0.95rem] font-bold transition hover:bg-lyktan-well'
</script>

<template>
  <nav aria-label="Kontoinställningar" class="overflow-hidden rounded-3xl border-2 border-lyktan-line">
    <div class="border-b border-lyktan-line">
      <button type="button" :class="rowBtn" :aria-expanded="panel === 'uppgifter'" @click="toggle('uppgifter')">Mina uppgifter<span aria-hidden="true" class="text-lyktan-mute transition" :class="panel === 'uppgifter' ? 'rotate-90' : ''">›</span></button>
      <form v-if="panel === 'uppgifter'" class="flex flex-col gap-3 px-5 pb-5" novalidate @submit.prevent="saveDetails">
        <div class="grid grid-cols-2 gap-2.5">
          <label class="flex flex-col gap-1 text-[0.8rem] font-bold">Förnamn<input v-model="form.firstName" autocomplete="given-name" :class="field" class="font-normal"></label>
          <label class="flex flex-col gap-1 text-[0.8rem] font-bold">Efternamn<input v-model="form.lastName" autocomplete="family-name" :class="field" class="font-normal"></label>
        </div>
        <label class="flex flex-col gap-1 text-[0.8rem] font-bold">Mobilnummer<input v-model="form.phone" type="tel" autocomplete="tel" :class="field" class="font-normal"></label>
        <label class="flex flex-col gap-1 text-[0.8rem] font-bold">Födelseår<input v-model="form.birthYear" inputmode="numeric" maxlength="4" :class="field" class="font-normal"></label>
        <p class="text-xs text-lyktan-mute">E-postadressen ({{ profile.email }}) är din inloggning och kan inte ändras här. Kontakta butiken om du behöver byta.</p>
        <p v-if="error" class="text-sm font-semibold text-[#8E1F14]" role="alert">{{ error }}</p>
        <p v-if="message" class="text-sm font-semibold text-lyktan-go" role="status">{{ message }}</p>
        <button type="submit" class="h-11 rounded-full bg-navy text-sm font-extrabold text-white disabled:opacity-50" :disabled="busy">{{ busy ? 'Sparar…' : 'Spara' }}</button>
      </form>
    </div>

    <div class="border-b border-lyktan-line">
      <button type="button" :class="rowBtn" :aria-expanded="panel === 'samtycke'" @click="toggle('samtycke')">Samtycke &amp; integritet<span aria-hidden="true" class="text-lyktan-mute transition" :class="panel === 'samtycke' ? 'rotate-90' : ''">›</span></button>
      <div v-if="panel === 'samtycke'" class="flex flex-col gap-3 px-5 pb-5 text-sm leading-normal text-lyktan-mute-2">
        <p>Du godkände villkoren{{ consentDate ? ` ${consentDate}` : '' }}. Vi sparar dina uppgifter, din XP och dina besök, och säljer aldrig uppgifterna vidare. <NuxtLink to="/villkor" class="font-bold text-lyktan-accent underline">Läs villkor och integritet</NuxtLink>.</p>
        <label class="flex cursor-pointer items-start gap-3"><input v-model="marketing" type="checkbox" class="mt-px h-[22px] w-[22px] shrink-0 accent-navy"><span>Skicka mig nyheter om event och släpp.</span></label>
        <p>Vill du veta vilka uppgifter vi har om dig? Mejla <a href="mailto:hej@butiklyktan.se" class="font-bold text-lyktan-accent underline">hej@butiklyktan.se</a>.</p>
        <p v-if="error" class="font-semibold text-[#8E1F14]" role="alert">{{ error }}</p>
        <p v-if="message" class="font-semibold text-lyktan-go" role="status">{{ message }}</p>
        <button type="button" class="h-11 rounded-full bg-navy text-sm font-extrabold text-white disabled:opacity-50" :disabled="busy || marketing === profile.marketingOptIn" @click="saveConsent">Spara</button>
      </div>
    </div>

    <div :class="'border-b border-lyktan-line lg:border-b-0'">
      <button type="button" :class="rowBtn" :aria-expanded="panel === 'radera'" @click="toggle('radera')">Avsluta konto<span aria-hidden="true" class="text-lyktan-mute transition" :class="panel === 'radera' ? 'rotate-90' : ''">›</span></button>
      <div v-if="panel === 'radera'" class="flex flex-col gap-3 px-5 pb-5 text-sm leading-normal text-lyktan-mute-2">
        <p>Då raderas dina uppgifter och hela din XP-historik, och inloggningen tas bort. Det går inte att ångra. Har du ett aktivt medlemskap behöver du kontakta butiken först.</p>
        <label class="flex flex-col gap-1 text-[0.8rem] font-bold">Skriv RADERA för att bekräfta<input v-model="confirmText" autocomplete="off" :class="field" class="font-normal"></label>
        <p v-if="error" class="font-semibold text-[#8E1F14]" role="alert">{{ error }}</p>
        <button type="button" class="h-11 rounded-full bg-[#8E1F14] text-sm font-extrabold text-white disabled:opacity-40" :disabled="busy || confirmText.trim().toUpperCase() !== 'RADERA'" @click="deleteAccount">{{ busy ? 'Avslutar…' : 'Avsluta mitt konto' }}</button>
      </div>
    </div>

    <button type="button" class="flex h-14 w-full items-center gap-2 border-t border-lyktan-line px-5 text-left text-[0.95rem] font-bold text-lyktan-accent transition hover:bg-lyktan-well lg:hidden" @click="logout">
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 4h4v16h-4" /><path d="M10 8l-4 4 4 4" /><path d="M6 12h10" /></svg>
      Logga ut
    </button>
  </nav>
</template>
