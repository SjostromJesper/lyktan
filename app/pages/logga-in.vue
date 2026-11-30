<script setup lang="ts">
// Inloggning och kontoskapande utan lösenord: e-post → kod → (första gången) "Lite om dig" → klart.
// Följer KontoSkapaMobil.dc.html.
definePageMeta({ layout: 'login' })
useSeoMeta({ title: 'Logga in | Butik Lyktan', robots: 'noindex' })

type Step = 'email' | 'code' | 'profile' | 'done'

const route = useRoute()
const { account, refresh } = useAccount()

const step = ref<Step>('email')
// Länken från "Starta konto" i butiken fyller i e-posten (?epost=...).
const prefilledEmail = String(route.query.epost ?? '').trim().toLowerCase()
const email = ref(/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(prefilledEmail) && prefilledEmail.length <= 254 ? prefilledEmail : '')
const code = ref<string[]>(['', '', '', '', '', ''])
const codeInputs = ref<HTMLInputElement[]>([])
const busy = ref(false)
const error = ref('')
const cooldown = ref(0)
let cooldownTimer: ReturnType<typeof setInterval> | null = null

// Texten i profilsteget ska inte ändras medan man skriver sitt namn.
const prefilled = ref(false)
// Dit vi går efter inloggningen (t.ex. en QR-kod-sida). Bara interna sökvägar tillåts.
const target = computed(() => {
  const t = String(route.query.till ?? '')
  return /^\/(?!\/)[A-Za-z0-9\-_/?=&%.]*$/.test(t) ? t : '/konto'
})
const profile = reactive({ firstName: '', lastName: '', phone: '', birthYear: '', consent: false, marketing: false })

const progressIndex = computed(() => ({ email: 0, code: 1, profile: 2, done: 2 })[step.value])
const canGoBack = computed(() => step.value === 'code')
const ageHint = `Under ${XP_CONFIG.ageLimit} år? Då behöver en vuxen godkänna kontot.`

const errorText = (err: any, fallback: string) => err?.data?.statusMessage || fallback

const fillProfileFromAccount = () => {
  const a = account.value
  if (!a) return
  Object.assign(profile, {
    firstName: a.firstName,
    lastName: a.lastName,
    phone: a.phone ?? '',
    birthYear: a.birthYear ? String(a.birthYear) : ''
  })
  prefilled.value = Boolean(a.firstName)
}

// Redan inloggad: vidare till kontot, eller till det steg som saknas.
onMounted(async () => {
  await refresh()
  if (!account.value) return
  if (account.value.needsProfile) {
    fillProfileFromAccount()
    step.value = 'profile'
  } else if (route.query.steg !== 'klar') {
    await navigateTo(target.value)
  }
})

onBeforeUnmount(() => { if (cooldownTimer) clearInterval(cooldownTimer) })

const startCooldown = () => {
  cooldown.value = 60
  if (cooldownTimer) clearInterval(cooldownTimer)
  cooldownTimer = setInterval(() => {
    cooldown.value -= 1
    if (cooldown.value <= 0 && cooldownTimer) clearInterval(cooldownTimer)
  }, 1000)
}

const sendCode = async (fromCodeStep = false) => {
  error.value = ''
  if (!email.value.trim()) { error.value = 'Skriv din e-postadress.'; return }
  busy.value = true
  try {
    await $fetch('/api/auth/send-code', { method: 'POST', body: { email: email.value } })
    code.value = ['', '', '', '', '', '']
    step.value = 'code'
    startCooldown()
    await nextTick()
    codeInputs.value[0]?.focus()
  } catch (err: any) {
    error.value = errorText(err, 'Något gick fel. Försök igen.')
    if (fromCodeStep && err?.statusCode === 429) startCooldown()
  } finally {
    busy.value = false
  }
}

const verify = async () => {
  const joined = code.value.join('')
  if (joined.length !== 6) { error.value = 'Skriv koden med 6 siffror.'; return }
  error.value = ''
  busy.value = true
  try {
    const res = await $fetch<{ needsProfile: boolean }>('/api/auth/verify', { method: 'POST', body: { email: email.value, code: joined } })
    await refresh()
    if (res.needsProfile) {
      fillProfileFromAccount()
      step.value = 'profile'
    } else {
      await navigateTo(target.value)
    }
  } catch (err: any) {
    error.value = errorText(err, 'Koden stämmer inte. Försök igen.')
    code.value = ['', '', '', '', '', '']
    await nextTick()
    codeInputs.value[0]?.focus()
  } finally {
    busy.value = false
  }
}

// Sex rutor: siffror hoppar framåt, backsteg hoppar bakåt och en inklistrad kod fyller alla rutor.
const onCodeInput = (i: number, ev: Event) => {
  const digits = (ev.target as HTMLInputElement).value.replace(/\D/g, '')
  if (digits.length > 1) {
    digits.slice(0, 6).split('').forEach((d, k) => { code.value[k] = d })
    codeInputs.value[Math.min(digits.length, 6) - 1]?.focus()
  } else {
    code.value[i] = digits
    if (digits && i < 5) codeInputs.value[i + 1]?.focus()
  }
  if (code.value.join('').length === 6 && !busy.value) verify()
}
const onCodeKey = (i: number, ev: KeyboardEvent) => {
  if (ev.key === 'Backspace' && !code.value[i] && i > 0) codeInputs.value[i - 1]?.focus()
}

const submitProfile = async () => {
  error.value = ''
  busy.value = true
  try {
    await $fetch('/api/auth/profile', { method: 'POST', body: { firstName: profile.firstName, lastName: profile.lastName, phone: profile.phone, birthYear: profile.birthYear, consent: profile.consent, marketingOptIn: profile.marketing } })
    await refresh()
    step.value = 'done'
  } catch (err: any) {
    error.value = errorText(err, 'Kunde inte spara. Försök igen.')
  } finally {
    busy.value = false
  }
}

const goBack = () => { error.value = ''; step.value = 'email' }
const inputClass = 'h-[50px] w-full min-w-0 rounded-[14px] border-2 border-lyktan-line bg-white px-3.5 text-base text-lyktan-ink outline-none transition focus:border-navy'
const primaryBtn = 'h-[54px] w-full rounded-full bg-navy text-base font-extrabold text-white transition disabled:cursor-not-allowed disabled:bg-lyktan-line disabled:text-lyktan-mute'
</script>

<template>
  <main class="flex flex-col">
    <header class="grid h-[68px] grid-cols-[96px_minmax(0,1fr)_96px] items-center border-b border-lyktan-line px-2">
      <div>
        <button
          type="button"
          aria-label="Tillbaka"
          class="grid h-11 w-11 place-items-center rounded-full text-lyktan-ink"
          :class="canGoBack ? 'cursor-pointer hover:bg-lyktan-well' : 'pointer-events-none opacity-0'"
          :tabindex="canGoBack ? 0 : -1"
          @click="goBack"
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 6l-6 6 6 6" /></svg>
        </button>
      </div>
      <NuxtLink to="/" class="flex items-center justify-center gap-2" aria-label="Butik Lyktan, till startsidan">
        <img src="/images/logo/ink-wide.svg" alt="Butik Lyktan" class="h-8 w-auto">
      </NuxtLink>
      <div />
    </header>

    <div class="grid grid-cols-3 gap-1.5 px-4 pt-5" role="img" :aria-label="`Steg ${progressIndex + 1} av 3`">
      <span v-for="n in 3" :key="n" class="block h-1.5 rounded-[3px]" :class="n - 1 <= progressIndex ? 'bg-navy' : 'bg-lyktan-line'" />
    </div>

    <!-- Steg 1: e-post -->
    <section v-if="step === 'email'" class="flex flex-col gap-[18px] px-4 pt-7">
      <div class="flex flex-col gap-2 rounded-[20px] bg-lyktan-soft px-5 py-[22px]">
        <span class="text-xs font-extrabold uppercase tracking-[0.12em] text-lyktan-accent">Logga in eller skapa konto</span>
        <h1 class="text-[1.75rem] font-extrabold leading-[1.15]">Levla upp i dina spel</h1>
        <p class="text-sm leading-[1.55] text-lyktan-mute-2">Skriv din e-post så skickar vi en kod. Kontot är gratis.</p>
      </div>
      <form class="flex flex-col gap-[18px]" novalidate @submit.prevent="sendCode()">
        <label class="flex flex-col gap-1.5 text-[0.8rem] font-bold">
          E-post
          <input v-model="email" type="email" autocomplete="email" inputmode="email" placeholder="namn@exempel.se" :class="inputClass" class="!h-[52px] !px-4 font-normal">
        </label>
        <p v-if="error" class="text-sm font-semibold text-[#8E1F14]" role="alert">{{ error }}</p>
        <button type="submit" :class="primaryBtn" :disabled="busy || !email.trim()">{{ busy ? 'Skickar…' : 'Skicka kod' }}</button>
      </form>
      <p class="text-center text-[0.8rem] leading-normal text-lyktan-mute">Inget lösenord. Vi mejlar en kod varje gång du loggar in.</p>
      <div class="mt-1.5 flex flex-col gap-2.5 rounded-2xl bg-lyktan-well p-4">
        <span class="text-[0.8rem] font-extrabold">Med ett konto får du</span>
        <div class="flex gap-2.5 text-[0.8rem] leading-[1.45] text-lyktan-mute-2"><span class="w-5 font-extrabold text-lyktan-accent">QR</span><span>En egen QR-kod i mobilen att visa för personalen</span></div>
        <div class="flex gap-2.5 text-[0.8rem] leading-[1.45] text-lyktan-mute-2"><span class="w-5 font-extrabold text-lyktan-accent">XP</span><span>Skills för varje spel, som du levlar upp med XP från våra event</span></div>
      </div>
    </section>

    <!-- Steg 2: kod -->
    <section v-else-if="step === 'code'" class="flex flex-col gap-[18px] px-4 pt-7">
      <div class="flex flex-col gap-2">
        <h1 class="text-[1.75rem] font-extrabold">Kolla din e-post</h1>
        <p class="text-[0.95rem] leading-[1.55] text-lyktan-mute-2">Vi har skickat en kod med 6 siffror till <b>{{ email }}</b>.</p>
      </div>
      <div class="grid grid-cols-6 gap-2" role="group" aria-label="Kod med 6 siffror">
        <input
          v-for="(_, i) in code"
          :key="i"
          :ref="(el) => { if (el) codeInputs[i] = el as HTMLInputElement }"
          :value="code[i]"
          type="text"
          inputmode="numeric"
          :autocomplete="i === 0 ? 'one-time-code' : 'off'"
          :maxlength="i === 0 ? 6 : 1"
          :aria-label="`Siffra ${i + 1}`"
          class="h-[60px] min-w-0 rounded-[14px] border-2 bg-white text-center font-mono text-2xl font-medium text-lyktan-ink outline-none transition focus:border-navy"
          :class="code[i] ? 'border-navy' : 'border-lyktan-line'"
          @input="onCodeInput(i, $event)"
          @keydown="onCodeKey(i, $event)"
        >
      </div>
      <p v-if="error" class="text-sm font-semibold text-[#8E1F14]" role="alert">{{ error }}</p>
      <button type="button" :class="primaryBtn" :disabled="busy || code.join('').length !== 6" @click="verify">{{ busy ? 'Kontrollerar…' : 'Fortsätt' }}</button>
      <div class="flex justify-between text-sm">
        <button type="button" class="h-11 font-bold text-lyktan-accent" @click="goBack">Ändra e-post</button>
        <button type="button" class="h-11 font-bold text-lyktan-accent disabled:text-lyktan-mute" :disabled="cooldown > 0 || busy" @click="sendCode(true)">{{ cooldown > 0 ? `Skicka ny kod (${cooldown})` : 'Skicka ny kod' }}</button>
      </div>
      <p class="text-[0.8rem] text-lyktan-mute">Koden gäller i 10 minuter. Hittar du den inte? Kolla skräpposten.</p>
    </section>

    <!-- Steg 3: uppgifter + samtycke -->
    <section v-else-if="step === 'profile'" class="flex flex-col gap-4 px-4 pt-7">
      <div class="flex flex-col gap-2">
        <h1 class="text-[1.75rem] font-extrabold">{{ prefilled ? 'Stämmer det här?' : 'Lite om dig' }}</h1>
        <p class="text-[0.95rem] leading-[1.55] text-lyktan-mute-2">{{ prefilled ? 'Rätta om något är fel och godkänn villkoren.' : 'Namn och telefon gör det lätt för oss att hitta dig.' }}</p>
      </div>
      <form class="flex flex-col gap-4" novalidate @submit.prevent="submitProfile">
        <div class="grid grid-cols-2 gap-2.5">
          <label class="flex flex-col gap-1.5 text-[0.8rem] font-bold">Förnamn<input v-model="profile.firstName" type="text" autocomplete="given-name" :class="inputClass" class="font-normal"></label>
          <label class="flex flex-col gap-1.5 text-[0.8rem] font-bold">Efternamn<input v-model="profile.lastName" type="text" autocomplete="family-name" :class="inputClass" class="font-normal"></label>
        </div>
        <label class="flex flex-col gap-1.5 text-[0.8rem] font-bold">Mobilnummer<input v-model="profile.phone" type="tel" autocomplete="tel" placeholder="07X-XXX XX XX" :class="inputClass" class="font-normal"><span class="text-xs font-normal text-lyktan-mute">Så når vi dig och hittar ditt konto.</span></label>
        <label class="flex flex-col gap-1.5 text-[0.8rem] font-bold">Födelseår<input v-model="profile.birthYear" type="text" inputmode="numeric" maxlength="4" placeholder="ÅÅÅÅ" :class="inputClass" class="font-normal"><span class="text-xs font-normal text-lyktan-mute">{{ ageHint }}</span></label>
        <div class="flex flex-col gap-3.5 rounded-2xl bg-lyktan-well p-4">
          <label class="flex cursor-pointer items-start gap-3 text-sm leading-normal">
            <input v-model="profile.consent" type="checkbox" class="mt-px h-[22px] w-[22px] shrink-0 accent-navy">
            <span>Jag godkänner <NuxtLink to="/villkor" target="_blank" class="font-extrabold text-lyktan-accent underline">villkoren</NuxtLink> och att Butik Lyktan sparar mina uppgifter, min XP och mina besök. <span class="font-extrabold text-[#8E1F14]">*</span></span>
          </label>
          <label class="flex cursor-pointer items-start gap-3 text-sm leading-normal">
            <input v-model="profile.marketing" type="checkbox" class="mt-px h-[22px] w-[22px] shrink-0 accent-navy">
            <span>Skicka mig nyheter om event och släpp (valfritt).</span>
          </label>
        </div>
        <p v-if="error" class="text-sm font-semibold text-[#8E1F14]" role="alert">{{ error }}</p>
        <button type="submit" class="h-[54px] w-full rounded-full bg-lyktan-brand text-base font-extrabold text-navy transition disabled:cursor-not-allowed disabled:bg-lyktan-line disabled:text-lyktan-mute" :disabled="busy || !profile.consent || !profile.firstName.trim() || !profile.lastName.trim()">{{ busy ? 'Sparar…' : 'Skapa konto' }}</button>
      </form>
    </section>

    <!-- Klart -->
    <section v-else class="flex flex-col items-center gap-[18px] px-4 pt-10 text-center">
      <div class="grid h-24 w-24 place-items-center rounded-full bg-lyktan-brand text-2xl font-extrabold text-navy">XP</div>
      <h1 class="text-[1.9rem] font-extrabold">Välkommen, {{ account?.firstName }}!</h1>
      <p class="max-w-[320px] text-[0.95rem] leading-[1.55] text-lyktan-mute-2">Ditt konto är klart. Skanna QR-koden på nästa event så får du din första XP.</p>
      <NuxtLink :to="target" class="flex h-[54px] items-center justify-center self-stretch rounded-full bg-navy text-base font-extrabold text-white">{{ target === '/konto' ? 'Till mitt konto' : 'Fortsätt' }}</NuxtLink>
    </section>
  </main>
</template>
