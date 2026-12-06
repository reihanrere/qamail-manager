/** A verification code found in an email. */
export interface OTPResult {
  /** The code with spaces and dashes removed, upper-cased */
  code: string
  length: number
}

// The API has no OTP field, so a code is only accepted when it sits next to a
// keyword that signals it. Bare numbers (years, prices, phone fragments) are ignored.
const KEYWORD =
  '(?:otp|one[\\s-]?time|pass\\s?code|verification|verify|verifikasi|confirmation|konfirmasi|security|authentication|auth|login|log\\s?in|sign[\\s-]?in|pin|kode|code|token)'

// 4-8 alphanumerics containing at least one digit, or a split "123 456" / "123-456"
const CODE = '((?=[a-z0-9]*\\d)[a-z0-9]{4,8}|\\d{3}[\\s-]\\d{3})'

// Gap between keyword and code: same sentence (may span table cells), no digits, at most 60 chars
const GAP = '[^\\d.]{0,60}?'

const KEYWORD_THEN_CODE = new RegExp(`\\b${KEYWORD}\\b${GAP}\\b${CODE}\\b`, 'i')
const CODE_THEN_KEYWORD = new RegExp(`\\b${CODE}\\b${GAP}\\b${KEYWORD}\\b`, 'i')

function toResult(raw: string): OTPResult {
  const code = raw.replace(/[\s-]/g, '').toUpperCase()
  return { code, length: code.length }
}

/** Finds a verification code in plain text, or null when no code sits next to an OTP keyword. */
export function extractOTP(text: string): OTPResult | null {
  if (!text) return null
  const match = text.match(KEYWORD_THEN_CODE) ?? text.match(CODE_THEN_KEYWORD)
  return match ? toResult(match[1]) : null
}

const HTML_ENTITY = /&#(x[0-9a-f]+|\d+);|&(nbsp|lt|gt|quot|apos|amp);/gi

/**
 * Decodes numeric and common named HTML entities in plain text.
 *
 * Numeric entities may be decimal (`&#58;`) or hexadecimal (`&#x3A;`). The
 * named entities covered here are `&nbsp;`, `&lt;`, `&gt;`, `&quot;`,
 * `&apos;`, and `&amp;`. Every entity is decoded in a single pass, so an
 * escaped ampersand such as `&amp;lt;` becomes the literal text `&lt;`
 * instead of being decoded a second time into `<`. Numeric entities whose
 * value is not a valid Unicode code point are kept unchanged rather than
 * causing `String.fromCodePoint` to throw.
 *
 * @param text - The text that may contain HTML entities.
 * @returns The text with every supported entity replaced by its character.
 */
function decodeHtmlEntities(text: string): string {
  return text.replace(HTML_ENTITY, (entity, numeric: string | undefined, named: string | undefined) => {
    if (numeric !== undefined) {
      const code =
        numeric[0].toLowerCase() === 'x'
          ? Number.parseInt(numeric.slice(1), 16)
          : Number.parseInt(numeric, 10)
      return Number.isInteger(code) && code >= 0 && code <= 0x10ffff ? String.fromCodePoint(code) : entity
    }
    switch (named?.toLowerCase()) {
      case 'nbsp':
        return ' '
      case 'lt':
        return '<'
      case 'gt':
        return '>'
      case 'quot':
        return '"'
      case 'apos':
        return "'"
      case 'amp':
        return '&'
      default:
        return entity
    }
  })
}

/** Crude HTML-to-text conversion for OTP scanning: drops style/script/head, keeps block breaks. */
export function htmlToText(html: string): string {
  return decodeHtmlEntities(
    html
      .replace(/<(style|script|head)[^>]*>[\s\S]*?<\/\1>/gi, ' ')
      .replace(/<br\s*\/?>|<\/(p|div|tr|li|h\d)>/gi, '\n')
      .replace(/<[^>]*>/g, ' '),
  ).replace(/[ \t]+/g, ' ')
}

/** Looks for a verification code in the subject, then the text body, then each HTML part. */
export function extractOTPFromMessage(detail: {
  subject?: string
  text?: string
  html?: string[]
}): OTPResult | null {
  const sources = [detail.subject ?? '', detail.text ?? '', ...(detail.html ?? []).map(htmlToText)]
  for (const source of sources) {
    const result = extractOTP(source)
    if (result) return result
  }
  return null
}
