# Security and privacy

## Reporting a problem

Please report security issues privately through **Security → Report a vulnerability** on this repository, not in a public issue.

## How the app handles your data

- Everything (progress, words, lessons, saved video and audio) is stored in the browser on your own device. There are no accounts, ads, analytics or trackers, and the site has no server of its own.
- API keys and tokens (Anthropic, Google Cloud Text-to-Speech, WaniKani) are kept on the device, never synced, never included in backup files, and only sent to the service they belong to.
- Data leaves the device only for features that need it: Claude features send lesson text to Anthropic, optional sync sends your progress to **your own** Supabase project (protected by row-level security so each account can only read its own row), WaniKani and AnkiConnect imports read from those services, the neural voice sends the sentences it reads to Google, and YouTube lessons load YouTube's player.
- The offline translator runs on the device: its files come from the app's own site, each is checked against a fixed SHA-256 sum before it's kept, and the text you translate isn't sent anywhere.
- The built site ships a Content Security Policy that only allows connections to those services, and fonts are bundled rather than loaded from a third party.
- Backup files are treated as untrusted input: size-limited, parsed without prototype keys, and checked before anything is merged.
- Settings → Privacy → **Erase everything on this device** removes all local data.

## If you use a Claude key

Create a separate workspace for this app in the Claude Console, set a monthly spend limit on it, and use a key from that workspace. Long lessons are never translated automatically; the app asks first.
