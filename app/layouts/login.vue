<!-- Smal layout för inloggning och kontoskapande (KontoSkapaMobil): ingen sajtmeny, bara en kolumn. -->
<template>
  <div class="min-h-screen bg-lyktan-paper">
    <div class="mx-auto flex min-h-screen w-full max-w-[460px] flex-col sm:border-x sm:border-lyktan-line">
      <slot />
      <footer class="mt-auto flex justify-center gap-5 px-4 pb-7 pt-5 text-[0.8rem] text-lyktan-mute">
        <NuxtLink to="/villkor" class="hover:text-lyktan-accent">Villkor och integritet</NuxtLink>
        <NuxtLink to="/kontakt" class="hover:text-lyktan-accent">Kontakt</NuxtLink>
      </footer>
    </div>
  </div>
</template>
