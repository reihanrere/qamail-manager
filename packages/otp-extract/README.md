# otp-extract

Find one-time codes (OTP) and verification, login and password-reset links in emails.
Zero dependencies, works in Node 18+ and browsers.

Built for end-to-end tests and QA tools that sign up with a test inbox and must read the code
or click the link from the email. Extracted from
[QAMail Manager](https://github.com/reihanrere/qamail-manager), where it powers the OTP card.

```bash
npm install otp-extract
```

## Usage

```ts
import { extractOTPFromMessage, extractVerificationLinks } from 'otp-extract'

const email = {
  subject: 'Verify your email',
  text: 'Your verification code is 482 913. It expires in 10 minutes.',
  html: ['<a href="https://app.example.com/verify?token=8f2c...">Confirm email</a>'],
}

extractOTPFromMessage(email)
// { code: '482913', length: 6 }

extractVerificationLinks(email)
// [{ url: 'https://app.example.com/verify?token=8f2c...', label: 'Confirm email' }]
```

### With Playwright and Mailpit (or any inbox API)

```ts
const message = await (await fetch(`${MAILPIT}/api/v1/message/latest`)).json()
const otp = extractOTPFromMessage({ subject: message.Subject, text: message.Text, html: [message.HTML] })
await page.getByLabel('Code').fill(otp!.code)
```

## API

| Function | Returns |
| --- | --- |
| `extractOTPFromMessage({ subject?, text?, html? })` | `{ code, length }` or `null`. Checks the subject, then the text, then each HTML part. |
| `extractOTP(text)` | Same, for one plain-text string. |
| `extractVerificationLinks({ text?, html? }, limit = 2)` | `{ url, label }[]`, best match first. |
| `htmlToText(html)` | Plain text for scanning: drops `<style>`, `<script>`, `<head>`, keeps block breaks. |

## How it decides

- **Codes:** 4-8 letters or digits with at least one digit, or a split `123 456` / `123-456`.
  A code is accepted only when a keyword sits in the same sentence, at most 60 characters away
  (`code`, `OTP`, `verification`, `passcode`, `PIN`, `token`, `login`, Indonesian `kode`,
  `verifikasi`, ...). Years, prices and order numbers are ignored. Separators are removed and the
  code is upper-cased.
- **Links:** anchor text and URL are scored for action words (`verify`, `confirm`, `sign in`,
  `reset`, `magic`, `invite`, ...), plus a long opaque token in the query string. Unsubscribe,
  privacy, help and `mailto:` links are never returned.

Missed a code or got a false positive? Open an issue with the (redacted) email text:
https://github.com/reihanrere/qamail-manager/issues

## License

MIT
