# Lamp

**A free, offline Bible app for Android — by BBotnics Industries.** (Formerly called My Guide.)

Lamp reads the Bible to you every morning, keeps your place, and gives you everything you need to study, pray and take notes — with no internet, no account and no ads.

## Download

Get the latest APK from the **[Releases page](https://github.com/Bennett-ttenneb/my-guide/releases/latest)**. Open it on your Android phone and tap **Install** (allow installs from your browser if Android asks; tap **Install anyway** if Play Protect warns that it isn't from the Play Store).

## Features

**Bible**
- 14 translations built in, fully offline: World English Bible, King James Version, Berean Standard Bible, American Standard Version, Bible in Basic English, Young's Literal, Darby, Revised Version, Webster, World Messianic, Geneva 1599, Douay-Rheims, isiNdebele and Setswana (New Testament)
- Book → chapter → verse navigation, typed references ("Jn 3:16"), word search, bookmarks and history
- Swipe between chapters, adjustable text size, dark mode for night reading
- Import more versions from PDF Bibles, OSIS, USFX or Zefania XML files and MySword, e-Sword or SWORD (.zip) modules. A PDF is read on the phone with pdf.js and split into verses by following its verse numbers, so check a few chapters after importing one.
- Split view on tablets and in landscape: scripture on one side, notes on the other, with a draggable divider
- Phones turned sideways get a compact reader: the buttons fold into one bar so the verses get the room

**Listening**
- Reads the Bible aloud, highlighting each verse as it goes
- Morning reminder: tap it and today's reading starts aloud (opening the app any other way stays quiet)
- Play through the night with a sleep timer (15 minutes to 8 hours)
- Optional natural AI voices (Piper, 8 voices, about 20 MB each, then offline)

**Study and prayer**
- Highlight verses in five colours, write notes on verses
- Notes with titles, checklists, formatting, voice recordings, photos and drawings
- Live transcriber for sermons and Bible studies (offline, runs for hours); scriptures it hears become tappable links
- Transcribe audio files (MP3, M4A, WAV) into point-form notes
- Compare a verse in every translation on the phone, and see its cross-references (OpenBible.info, CC BY)
- Read two translations side by side: a second translation under each verse (book icon in the translation list)
- Section headings from imported Bibles (e.g. NIV) show above the verse, kept out of copies, pictures and read-aloud
- Words of Jesus in red (KJV, WEB, WMB, Ndebele, and imported Bibles that mark them, e.g. NIV, ESV, NKJV); words God speaks in bold, found by rule from "God said", "the LORD says" and the like (`godWords.js`), so it is a best guess
- Back up everything (notes, highlights, bookmarks, plan, streak, settings, imported Bibles, note photos) to one file and restore it on a new phone
- Verse of the day home-screen widget
- Memory verses: learn verses by heart with practice that fades the words out (gaps, then first letters, then from memory), brought back on a schedule
- Prayer journal: keep a list of what you're praying for, mark prayers answered with a note, and pray through the list aloud
- Search your notes and prayers from the Notes tab
- Reading stats (Settings → Reading stats): streaks, days and chapters read this year, a calendar of days read, chapters a month, and how much of the Bible you've covered
- Share a verse as text or as a square picture card (verse, reference and Lamp logo on orange, one of 12 built-in nature photos, or one of your own photos)
- Share notes as text or PDF, with the linked verses written out
- A new devotional every day (reading, reflection and verse), with earlier days to look back on
- 24 topical prayers and devotionals built from scripture (financial breakthrough, spiritual warfare, healing, protection, peace, and more)
- Reading plans: the whole Bible in canonical order, New Testament first, Old and New Testament together or in the order it happened; or just the New Testament, the four Gospels, or Psalms and Proverbs. Any length: day-by-day plan, catch-up for missed days, daily reminder and streak
- A personal greeting by name and time of day
- A notice on the home screen when a newer version is available

## Privacy

Everything you create stays on your phone. Lamp has no accounts, analytics or ads, and BBotnics Industries never receives your data. See the [Privacy Policy](PRIVACY.md) and [Terms of Use](TERMS.md).

## Building it yourself

The app is an [Expo](https://expo.dev) (React Native) project.

```bash
npm install
npx expo start --web                                                      # quick preview in a browser (no AI voice)
npx eas-cli@latest build -p android --profile preview                     # Android APK via EAS Build
```

Checks:

```bash
node plan.test.mjs     # reading plans, streaks and all Bible data files
node memorize.test.mjs # memory verse practice and schedule
node nav.test.mjs      # reference parsing and search
node topics.test.mjs   # every scripture reference in the devotionals
node spoken.test.mjs   # scripture references in speech, transcript tidying
node bibleImport.test.mjs  # OSIS, USFX, Zefania, MySword/e-Sword, SWORD and PDF text parsing
node daily.test.mjs    # daily devotional rotation
node update.test.mjs   # version comparison for the update notice
```

### Project layout

| Path | What it is |
| --- | --- |
| `App.js` | Main screen: reader, read-aloud, tabs, verse actions |
| `Navigator.js` | Book/chapter/verse picker, search, saved, history |
| `Devotions.js`, `topics.js` | Devotionals and prayers screen, and their content |
| `Notes.js`, `RichNote.js`, `Sketch.js` | Notes list, note editor, drawing pad |
| `Settings.js` | Plans, theme, reminder, voices |
| `plan.js`, `nav.js` | Reading plan, streak, reference and search logic |
| `speaker.js`, `aivoice.js` | Phone voice and natural AI voice playback |
| `transcribe.js`, `spoken.js` | Speech to text, and finding spoken scripture references |
| `bibleImport.js`, `bibleStore.js` | Importing Bible files from other apps |
| `PlanView.js`, `daily.js` | Reading plan screen and daily devotional |
| `ReadingStats.js`, `stats.js` | Reading stats screen and the numbers behind it (reading log kept by `plan.js`) |
| `Memory.js`, `memorize.js` | Memory verses tab and its practice schedule |
| `PrayerJournal.js` | Prayer journal in the Devotions tab |
| `notePdf.js`, `models.js` | Note PDF export; model downloads |
| `bible.js`, `data/` | Translation list and the embedded Bibles |
| `scripts/build-bibles.mjs` | Converts eBible.org downloads into `data/*.json` |
| `plugins/force-room.js` | Android build fix (Room version for WorkManager) |

## Credits and licences

- Bible texts from [eBible.org](https://ebible.org). English translations are public domain. isiNdebele and Setswana are © Biblica, Inc., licensed [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/).
- Speech to text: [Kroko ASR](https://huggingface.co/Banafo/Kroko-ASR) community model by Banafo (CC BY-SA 4.0) via [sherpa-onnx](https://github.com/k2-fsa/sherpa-onnx).
- Natural voices: [Piper](https://github.com/rhasspy/piper) voice models (licences vary by voice, see each voice's model card) via [sherpa-onnx](https://github.com/k2-fsa/sherpa-onnx) (Apache 2.0).
- Devotionals, prayers, design and code © 2026 BBotnics Industries. All rights reserved.
