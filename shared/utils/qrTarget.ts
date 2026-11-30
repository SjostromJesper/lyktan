// Vilken sida en skannad QR-kod leder till. Bara våra egna XP-koder (/xp/<kod>) följs; allt annat ger
// null, så att en främmande QR-kod aldrig öppnas.
export const qrTarget = (data: string): string | null => {
  const match = /^(?:https?:\/\/[^/]+)?\/xp\/([A-Za-z0-9]{8,32})\/?$/.exec(String(data ?? '').trim())
  return match ? `/xp/${match[1]}` : null
}
