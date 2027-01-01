# 日本語 Hub

A study app for the road from N4 to N2. It covers grammar lessons, spaced-repetition reviews and speaking practice, and it tracks your WaniKani and Anki work alongside them. It's an installable web app that works offline once loaded.

**Open it:** https://kouskeyagamoto-dot.github.io/nihongo-hub/ (the test version with the reader is at [/beta/](https://kouskeyagamoto-dot.github.io/nihongo-hub/beta/)). On a phone, use the browser's *Add to Home Screen* to install it.

## What's in it

- **Today**: one checklist for Anki, WaniKani, grammar reviews, new grammar and speaking, plus a streak and a daily XP goal.
- **Learn**: a path through 274 grammar points (N5 review, N4, N3, keigo, N2). Each lesson has an explanation, the form and examples you can play, then a short check. There's a daily limit on new points (3 by default).
- **Review**: FSRS scheduling with Hard / Good / Easy, and the next interval shown on each button.
  - A missed card comes back a few cards later in the same session, then again 10 minutes later.
  - One-letter slips count as right.
  - If you type a valid form from a different grammar point, you get a nudge to try again instead of a miss.
  - You can answer by typing (romaji works too) or by speaking the whole sentence.
- **Speak**:
  - Nine scripted role-play scenes that work offline, scored with stars.
  - Shadowing: play a sentence, repeat it, and see how close you were.
  - With an Anthropic API key, any scene can also run as a free conversation that corrects you.
- **Progress**: activity heatmap, accuracy, predicted recall, your WaniKani level, speaking history and mined words.
- **Mining**: save a new word from any sentence. Words already in your list or in your Anki collection are skipped. Send them through AnkiConnect, or download a file to import.

Lessons for N5, N4, N3 and keigo are built in, so they work offline. N2 points can have a lesson written by Claude if you add a key, and that lesson is cached.

## Voices

The app uses your device's Japanese voice. **On iPhone, download a better one:** Settings → Accessibility → Spoken Content → Voices → Japanese → Kyoko or Otoya (Enhanced or Premium), then pick it in the app's Settings.

For a neural voice, turn on "Neural voice" and paste a Google Cloud Text-to-Speech API key. Each clip is cached after the first time it plays.

## Privacy

Everything stays on your device: no accounts, ads or analytics. Keys never leave the device except to the service they belong to, and backups never include them. See [SECURITY.md](SECURITY.md) for the details and how to report a problem.

## Keys and tokens

All of these are optional and stay on the device. They are never synced.

- **WaniKani** personal access token (read-only is enough): shows your level and queue.
- **Anthropic** API key: free conversation, speaking feedback and N2 lessons.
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
4. In the app's Settings → Sync, paste the project URL and anon key, then sign in with the emailed link. Do this on each device.

## Moving over from the Claude study hub

In the old hub, use **Export backup**. Then in this app, go to Settings → Backup → Import backup. This brings over learned points, grammar and phrase cards, speaking sessions, mined words and the day log.

## Develop

```sh
npm install
npm run dev      # local dev server
npm run build    # type-check and build into dist/
```

Pushing to `main` deploys to GitHub Pages through `.github/workflows/deploy.yml`. In the repository, set Settings → Pages → Source to "GitHub Actions".
