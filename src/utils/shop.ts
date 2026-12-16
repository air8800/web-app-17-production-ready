/**
 * Shop Utilities
 * 
 * Helper functions for working with shop data, operating hours,
 * and shop availability.
 */

export type DayName = 'sunday' | 'monday' | 'tuesday' | 'wednesday' | 'thursday' | 'friday' | 'saturday'

export type OperatingHours = {
  [K in DayName]?: string
}

/**
 * Get today's day name in lowercase
 * @returns Day name (e.g., 'monday', 'tuesday', etc.)
 */
export const getTodayDayName = (): DayName => {
  const days: DayName[] = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday']
  return days[new Date().getDay()]
}

/**
 * Normalize a single day's hours entry to a simple string.
 * Handles both formats:
 *   - Simple string: "9:00-18:00" or "Closed"
 *   - Desktop App object: { open: "09:00", close: "18:00", closed: false }
 */
const normalizeDayHours = (hours: any): string | null => {
  if (!hours) return null
  if (typeof hours === 'string') return hours
  if (typeof hours === 'object') {
    if (hours.closed === true) return 'Closed'
    if (hours.open && hours.close) return `${hours.open}-${hours.close}`
  }
  return null
}

/**
 * Get today's operating hours for a shop
 * @param operatingHours - Shop's operating hours object
 * @returns Formatted string with today's hours (e.g., "Today: 9:00-18:00")
 */
export const getTodayHours = (operatingHours?: OperatingHours | null): string => {
  if (!operatingHours) return 'Hours not available'
  const today = getTodayDayName()
  const raw = (operatingHours as any)[today]
  const hours = normalizeDayHours(raw)
  return `Today: ${hours || 'Closed'}`
}

export type ShopAvailability = {
  desktop_live?: boolean | null
  operating_hours?: OperatingHours | null
}

/**
 * Whether a shop accepts orders right now.
 * Desktop app session overrides scheduled hours when desktop_live is set.
 */
export const isShopAvailable = (shop: ShopAvailability | null | undefined): boolean => {
  if (!shop) return false
  if (shop.desktop_live === false) return false
  if (shop.desktop_live === true) return true
  return isShopOpen(shop.operating_hours)
}

function parseMinutesOfDay(timeStr: string): number | null {
  const match = String(timeStr || '').trim().match(/^(\d{1,2}):(\d{2})(?:\s*(am|pm))?$/i)
  if (!match) return null
  let hours = parseInt(match[1], 10)
  const minutes = parseInt(match[2], 10)
  const period = match[3]?.toLowerCase()
  if (period === 'pm' && hours < 12) hours += 12
  if (period === 'am' && hours === 12) hours = 0
  if (hours < 0 || hours > 23 || minutes < 0 || minutes > 59) return null
  return hours * 60 + minutes
}

function getISTMinutesOfDay(now = new Date()): number {
  const utcMs = now.getTime() + now.getTimezoneOffset() * 60_000
  const ist = new Date(utcMs + 330 * 60_000)
  return ist.getHours() * 60 + ist.getMinutes()
}

/**
 * Check if a shop is currently open based on operating hours
 * @param operatingHours - Shop's operating hours object
 * @returns True if shop is open now, false otherwise
 */
export const isShopOpen = (operatingHours?: OperatingHours | null): boolean => {
  if (!operatingHours) return false

  const today = getTodayDayName()
  const raw = (operatingHours as any)[today]
  const hours = normalizeDayHours(raw)

  if (!hours || hours.toLowerCase() === 'closed') return false

  // Parse hours (format: "9:00-18:00", "09:00-01:00", or "9:00 AM - 9:00 PM")
  const match = hours.match(/(\d{1,2}:\d{2}(?:\s*[ap]m)?)\s*-\s*(\d{1,2}:\d{2}(?:\s*[ap]m)?)/i)
  if (!match) return false

  const openMinutes = parseMinutesOfDay(match[1])
  const closeMinutes = parseMinutesOfDay(match[2])
  if (openMinutes === null || closeMinutes === null) return false

  const currentMinutes = getISTMinutesOfDay()
  if (closeMinutes <= openMinutes) {
    return currentMinutes >= openMinutes || currentMinutes < closeMinutes
  }
  return currentMinutes >= openMinutes && currentMinutes < closeMinutes
}

export const normalizePhoneForTel = (rawPhone?: string | null): string | null => {
  const trimmed = String(rawPhone || '').trim()
  if (!trimmed) return null
  const digits = trimmed.replace(/\D/g, '')
  if (digits.length < 7) return null
  if (trimmed.startsWith('+')) return `+${digits}`
  if (digits.length === 10) return `+91${digits}`
  if (digits.length === 11 && digits.startsWith('0')) return `+91${digits.slice(1)}`
  if (digits.length === 12 && digits.startsWith('91')) return `+${digits}`
  return digits
}

export const normalizeWhatsAppPhone = (rawPhone?: string | null): string | null => {
  const digits = String(rawPhone || '').replace(/\D/g, '')
  if (!digits || digits.length < 10) return null
  if (digits.length === 10) return `91${digits}`
  if (digits.length === 11 && digits.startsWith('0')) return `91${digits.slice(1)}`
  return digits
}

export type ShopContactSource = {
  name?: string | null
  phone?: string | null
  whatsapp?: string | null
  whatsapp_number?: string | null
}

export const buildShopWhatsAppUrl = (
  shop: ShopContactSource | null | undefined,
  message?: string | null
): string | null => {
  const phone = normalizeWhatsAppPhone(
    shop?.whatsapp || shop?.whatsapp_number || shop?.phone
  )
  if (!phone) return null
  const baseUrl = `https://wa.me/${phone}`
  const text = String(message || '').trim()
  return text ? `${baseUrl}?text=${encodeURIComponent(text)}` : baseUrl
}
