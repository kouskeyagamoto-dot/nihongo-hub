# 日本語 Hub

A study app for the road from N4 to N1. It covers grammar lessons, spaced-repetition reviews and speaking practice, and it tracks your WaniKani and Anki work alongside them. It's an installable web app that works offline once loaded.

**Open it:** https://kouskeyagamoto-dot.github.io/nihongo-hub/. On a phone, use the browser's *Add to Home Screen* to install it, then open it once while online so it's saved for offline use. New features are tried out first on the `beta-reader` branch, published at [/beta/](https://kouskeyagamoto-dot.github.io/nihongo-hub/beta/).

## What's in it

- **Today**: one checklist for Anki, WaniKani, grammar reviews, new grammar and speaking, plus a streak and a daily XP goal.
- **Learn**: a path through 434 points: N5 review, N4, N3, keigo, N2 and N1 grammar, plus "Kind words" (sounding warm, not just polite) and "Poetic" (season words, euphemisms and sayings), every one with a built-in lesson. Each lesson has an explanation, the form and examples you can play, then a short check. There's a daily limit on new points (3 by default).
- **Review**: FSRS scheduling with Hard / Good / Easy, and the next interval shown on each button.
  - A missed card comes back a few cards later in the same session, then again 10 minutes later.
  - One-letter slips count as right.
  - If you type a valid form from a different grammar point, you get a nudge to try again instead of a miss.
  - You can answer by typing (romaji works too) or by speaking the whole sentence.
- **Speak**:
  - Nine scripted role-play scenes that work offline, scored with stars.
  - Shadowing: play a sentence, repeat it, and see how close you were.
  - With an Anthropic API key, any scene can also run as a free conversation that corrects you.
- **Read**: a reader for YouTube videos, your own video and audio files, and Japanese text.
  - Import a YouTube link with its transcript (pasted from YouTube's "Show transcript", or an .srt, .vtt or .ass file). Lines follow the video; tap a line to jump there, loop a line, slow it down.
  - Video and audio files are saved on the device, so they play offline.
  - Tap any word for its reading and meaning from the offline dictionary, including conjugated forms (食べられなかった → 食べる). Readings follow the sentence (人の前 is ひと, 三人 is にん), but they are chosen automatically and some are wrong; see [Dictionary](#dictionary). Mark it 1–4 while you're learning it, ✓ known, or ignore it. Words are coloured blue (new) and yellow (learning).
  - Finishing a lesson offers to mark the words you didn't look up as known, so your known-word count stays honest.
  - Overview per lesson: share of new words, most frequent new words, and grammar points from the course that appear in it. With a Claude key: a translation of every line, a summary, a level, and an AI tutor that chats about the lesson.
  - "Save for Anki" adds the word with its sentence to your mining list. Vocabulary review stays in Anki.
  - Known words can be imported from WaniKani (Guru and up), an Anki deck, or a pasted list.
  - Seven short built-in stories (N4–N2) to start with.
  - **Paste** in Import reads the clipboard and works out what it is: a YouTube link, subtitles, or Japanese text. On Android you can also share a link or text straight into the installed app.
  - **⋯ on a line** breaks it down word by word (reading, meaning, conjugation), lists the grammar in it, and lets you shadow it with a score. One-line translation with a Claude key, or a rough one from the offline translator.
  - **Next blue word ›** in the word card steps through the words you haven't marked yet.
  - **Your words** (tap the known or LingQ counts) lets you search every tracked word, change its status, or send it back to new. Marking words known in bulk can be undone.
  - Translations you ask for while offline are queued and run by themselves when you're back online. New WaniKani Guru words are added once a day after the first import.
  - **Translate Japanese** and every lesson can use the **offline translator**: an optional 40 MB download (60 MB on the device) that turns Japanese into English on the phone itself, on iPhone and Android, with no key and no internet. It's a small model, so treat it as a rough guide: plain sentences are usually right; idioms, passives and who did what to whom often aren't. It needs about 500 MB of free memory while it works.
- **Net Japanese** (from Today or Read): slang and internet culture, new every Monday.
  - Six words a week from a built-in, checked list of 60, each with who it's safe to say it to, two examples, a link to read more and a short quiz. Works offline.
  - The week's headlines about slang, language and net culture from Japanese news and language sites. Links open the original site, and one tap puts the headlines in the reader. A scheduled GitHub Action ([`net.yml`](.github/workflows/net.yml)) collects them from public feeds; only titles, links and dates are saved.
  - Good places to read, by level.
- **Progress**: activity heatmap, accuracy, predicted recall, your WaniKani level, speaking history and mined words.
- **Mining**: save a new word from any sentence. Words already in your list or in your Anki collection are skipped. Send them through AnkiConnect, or download a file to import.

### Using it on its own, offline

Add it to your Home Screen (iPhone: Safari → Share → Add to Home Screen). It then opens full screen, works without internet, and the system is far less likely to clear its data. Settings → **Offline & storage** shows what's ready on this device: install state, offline files, data protection, dictionary, Japanese voice, saved media, and when you last backed up.

Everything is stored on the device. **Back up now** saves one file with your progress, words and lessons (not video/audio files or keys) through the share sheet, so you can keep it in Files or iCloud Drive; importing it on another device brings it all back. Today reminds you every two weeks if you don't use sync.

For translation without internet, download the offline translator once in Settings → Offline translation.

What needs internet: YouTube playback, Claude features, the WaniKani/Anki imports and sync. Everything else (reading, the dictionary, word tracking, reviews, lessons, role-plays, read-aloud with the device voice, saved video/audio) works offline.

Lessons for every level, N5 to N1 and keigo, are built in, so they all work offline without a Claude key.

## Dictionary

The reader uses [JMdict](https://www.edrdg.org/wiki/index.php/JMdict-EDICT_Dictionary_Project), the property of the [Electronic Dictionary Research and Development Group](https://www.edrdg.org/), used in conformance with the Group's [licence](https://www.edrdg.org/edrdg/licence.html) (CC BY-SA 4.0). The files in `public/dict/` are a compact export of JMdict (via jmdict-simplified 3.6.2): the common-words set is built in, and the full set is an optional download in Settings. They are under the same licence. The common set also holds about 3,400 everyday words taken from the full set, including the ones the course uses.

Many words have several readings. `src/data/readings.ts` lists the usual one by position, counted from the [Kyoto University Web Document Leads Corpus](https://github.com/ku-nlp/KWDLC) and the [Wikipedia Annotated Corpus](https://github.com/ku-nlp/WikipediaAnnotatedCorpus). On 7,896 sentences from those corpora that weren't used for counting, 92% of words with kanji get the right reading with the built-in dictionary and 96% with the full one. Names are the weakest part. Lessons, role-plays and stories carry their own checked readings.

## Offline translator

The engine is [Bergamot](https://github.com/browsermt/bergamot-translator) and the model is Japanese → English from [Firefox Translations](https://github.com/mozilla/translations), both under the [MPL 2.0](https://www.mozilla.org/MPL/2.0/). `scripts/mt.mjs` fetches them when the site is built and checks each file against the sums in `src/data/mt-files.json`; the app checks them again before saving.

## Voices

The app uses your device's Japanese voice. **On iPhone, download a better one:** Settings → Accessibility → Read & Speak (Spoken Content before iOS 26) → Voices → Japanese → Kyoko or Otoya (Enhanced or Premium), then pick it in the app's Settings.

For a neural voice, turn on "Neural voice" and paste a Google Cloud Text-to-Speech API key. The sentences you play are then sent to Google. Each clip is cached after the first time it plays.

## Privacy

Everything stays on your device: no accounts, ads or analytics. Keys never leave the device except to the service they belong to, and backups never include them. See [SECURITY.md](SECURITY.md) for the details and how to report a problem.

The web app can also run inside a companion Android app (kept separately) that adds the phone's own Japanese voice, speech recognition and offline video. In a browser those parts simply don't appear.

## Keys and tokens

All of these are optional and stay on the device. They are never synced.

- **WaniKani** personal access token (read-only is enough): shows your level and queue.
- **Anthropic** API key: translations, free conversation and speaking feedback.
- **Google Cloud TTS** key: the neural voice.

## Anki

Phones can't run AnkiConnect, so on a phone use **Progress → Download for import**, then File → Import in Anki.

To send mined words straight from a computer:

1. Install [AnkiConnect](https://ankiweb.net/shared/info/2055492159).
2. In Anki, open Tools → Add-ons → AnkiConnect → Config and add this app's address to `webCorsOriginList`, e.g. `"https://<you>.github.io"`.
3. Restart Anki.

## Sync (free, optional)

1. Create a project at [supabase.com](https://supabase.com).
2. In the SQL editor, run:
   ```sql
   create table hub_state (
     user_id uuid primary key references auth.users on delete cascade,
     data jsonb not null,
     updated_at timestamptz default now()
   );
   alter table hub_state enable row level security;
   create policy "own row" on hub_state for all
     using (auth.uid() = user_id) with check (auth.uid() = user_id);
   ```
3. Under Authentication → URL Configuration, add the app's address as a redirect URL.
4. In the app's Settings → Sync, paste the project URL and anon key, then ask for the sign-in email. In the installed app, copy the link from the email (or the code, if it has one) and paste it in Settings; don't open it, because it would sign in the browser instead. Do this on each device.

## Moving over from the Claude study hub

In the old hub, use **Export backup**. Then in this app, go to Settings → Backup → Import backup. This brings over learned points, grammar and phrase cards, speaking sessions, mined words and the day log.

## Develop

```sh
npm install
npm run dev      # local dev server
npm run build    # type-check and build into dist/
```

Pushing to `main` deploys to GitHub Pages through `.github/workflows/deploy.yml`. In the repository, set Settings → Pages → Source to "GitHub Actions".
