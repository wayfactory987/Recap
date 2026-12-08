/** Deep links for sending a card to a parent. Phone numbers are E.164, e.g. +359881234567. */

/** Opens the chat with that number in Viber (phone, or desktop with Viber installed). */
export const viberChatUrl = (phone: string) => `viber://chat?number=${encodeURIComponent(phone)}`

/** WhatsApp supports a pre-filled message; the number goes in without the plus sign. */
export const whatsappUrl = (text: string, phone?: string | null) =>
  `https://wa.me/${phone ? phone.replace(/^\+/, '') : ''}?text=${encodeURIComponent(text)}`

export const mailtoUrl = (subject: string, text: string) =>
  `mailto:?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(text)}`

export async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text)
    return true
  } catch {
    return false
  }
}
