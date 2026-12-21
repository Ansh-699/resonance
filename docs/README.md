# Resonance documentation

[Overview](../README.md) · [Setup](../README.md#setup) · [Studio guide](https://resonance.ansht.in/guide) · [Privacy](#storage-and-privacy) · [Playback checks](#playback-checks) · [Troubleshooting](#troubleshooting) · [Deployment](#deployment)

## Rehearse and keep a take

Open the [guest studio](https://resonance.ansht.in/demo). **Studio tour** walks you through the controls. For a dim room, switch on **Dark studio**.

1. **Choose a script.** Try the sample, paste your own text or open **Library → Start from a template** for a podcast, YouTube video, presentation or interview. The editor recovers your latest draft on this device. **Save** adds it to the library.
2. **Listen to one line.** Select a sentence and choose **Play selection**. Clear the selection to hear the whole script. In **Voice → Pronunciation dictionary**, enter `SQL` under **Written as** and `sequel` under **Read as**. Choose **Add pronunciation** and play a sentence containing SQL. The written text stays intact.
3. **Set a target.** In **Timing**, enter 30 seconds. The default estimate assumes 150 words per minute at 1×, giving you about 75 words.
4. **Check your microphone.** Choose the input in **Voice takes** and select **Check mic**. Allow microphone access. Speak at your usual volume, watch the meter and adjust your distance if the signal is too low or clips. Choose **End check**.
5. **Record.** Open **Teleprompter → Fit target**. Choose **Record a take** to start recording and scrolling together after three seconds. Tap **Mark** to flag a moment without interrupting the read. Choose **Stop recording**, then **Exit** to review the take.
6. **Compare.** Choose **Record another take**. Select **Compare** on two takes, play them in turn and star your favorite. Each shows the difference from its original target. For a complete read, choose **Use my pace** when available. Resonance estimates words per minute from script length and clip duration. **Timing → Use playback speed** resets this preference.
7. **Edit and keep.** Open **Trim**. Drag the handles, enter times from the original WAV or choose **Trim silence** to remove quiet edges. Try **Normalize**, **Fade in** or **Fade out**. Preview with **Loop selection**, then **Apply trim**. Choose **Keep on device** to reopen the editable take here or **Download WAV** to keep a separate file. Reopen **Trim → Restore original** to undo edits.

Use **Ctrl + Enter** to play, pause or resume speech and **Ctrl + S** to save. On Mac, use **⌘** in place of Ctrl. **Space** toggles scrolling when the teleprompter script has focus. **Esc** stops speech and closes the open panel. Finish microphone takes with **Stop recording**.

### Set the teleprompter pace

**Estimated pace** uses your reading estimate. **Fit target** uses the duration you set in **Timing**. For a 90-word script, the default pace takes 36 seconds. Fitting it into 30 seconds calls for 180 words per minute.

Adjust **Speed** from 0.5× to 2× without losing your place. The readout shows the pace and duration for the full script. Choosing either timing option resets speed to 1×. Touch the script or use the wheel to pause scrolling. The microphone keeps recording.

Use **Full screen** for a larger view. **Mirror script** flips only the words for camera glass. While scrolling, the studio asks supported browsers to keep the screen awake. Battery settings can override this request.

### Review a marked line

Open **Notes** on the take. Select a timestamp to jump to that moment, then press play. Use the pencil to rename **Mark 1** and choose **Save note**. To flag another line, pause where you want the note, type a reminder and choose **Add note**. Each take holds up to 100 notes of 160 characters each.

Timestamps follow the current edit. A note marked **Outside trim** stays with its original audio. Choose **Trim → Restore original** to jump to it again.

To continue in Audacity, choose **Download WAV** and **Notes → Download labels** for the same edit. Open the WAV in Audacity and choose **File → Import → Labels**. The UTF-8 text file contains point labels for notes inside the clip, timed from its start. Restore the original before exporting both files to include all notes.

### Bring your own script

- **Import a file.** In **Library**, choose **Import TXT or SRT**. Use UTF-8 text up to 512 KB. The [importer](../src/features/studio/import-script.ts) extracts caption text and discards SRT timestamps. Check the title and choose **Add to library** or confirm the numbered sections. Each section fits the 5,000-character editor.
- **Pick up a guest draft.** After signing in and choosing an organization in the same browser, open **Library → Copy guest draft to library**. Confirm the copy. The guest draft and its recordings remain in guest mode.
- **Find older takes.** Use **Filter takes** to select a script or **Favorites**. A star makes a take easier to find. Choose **Keep on device** separately to save it.

## Architecture

The [build configuration](../next.config.ts) sets `RESONANCE_PREVIEW` to `"true"` when `CHATTERBOX_API_KEY` is absent. In preview mode, [Clerk middleware](../src/proxy.ts) sends signed-out visitors from `/` to `/demo`. Anyone can open `/demo`, `/samples` or `/guide` directly.

```mermaid
flowchart TD
    Guest["/demo"] --> Studio["Rehearsal studio"]
    Samples["/samples"] --> Library["Sample library"]
    Guide["/guide"] --> Help["Tasks and shortcuts"]
    Account["Clerk sign-in"] --> Org{"Active organization?"}
    Org -->|No| Select["/org-selection"]
    Select --> Org
    Org -->|Yes| Dashboard["/ or /text-to-speech"]
    Org -->|Yes| Voices["/voices"]
    Dashboard --> Studio
    Voices --> Library
```

The signed-in dashboard includes [practice scripts](../src/features/dashboard/data/quick-actions.ts). Choose **Narrate a Story** to open the clockmaker story in the editor. The dashboard and `/text-to-speech` use the same script library for the active account and organization.

### How playback works

```mermaid
sequenceDiagram
    actor Listener
    participant UI as Resonance
    participant Browser as Browser APIs
    participant Site as Static files
    alt Hear the script or a selection
        Listener->>UI: Play
        loop Each speech cue
            UI->>UI: Highlight text and apply pronunciations for speech
            UI->>Browser: Speak using the selected voice, speed and pitch
            Browser-->>UI: Cue finished
        end
    else Record a take
        Listener->>UI: Record a take
        UI->>Browser: Stop speech and request microphone access
        Browser-->>UI: Audio stream after permission
        opt Teleprompter open
            UI->>UI: Count down and start scrolling with capture
        end
        Listener->>UI: Stop recording
        UI->>UI: Release microphone and prepare local WAV
        UI-->>Listener: Compare, trim or download
        opt Keep on device
            Listener->>UI: Keep this take
            UI->>Browser: Store original, current edit and notes in IndexedDB
        end
    else Compare samples
        Listener->>UI: Play Abigail
        UI->>Browser: Set the shared audio source
        Browser->>Site: GET /system-voices/Abigail.wav
        Site-->>Browser: WAV audio
        Browser-->>Listener: Play the recording
    end
```

The [speech controls](../src/features/studio/use-speech.ts) read [sentence cues](../src/features/studio/script.ts) in order, splitting long sentences for mobile engines. On devices without reliable pause support, resuming may restart the current cue. The [recorder](../src/features/voices/hooks/use-audio-recorder.ts) captures microphone input. Browser speech stops during recording.

The [sample library](https://resonance.ansht.in/samples) matches every search term against names, descriptions, language tags, categories, languages and regions. It uses [precomputed waveforms](../src/features/voices/data/sample-waveforms.json) and loads a [WAV](../public/system-voices/) on play. Two pins stay visible as filters change and return on reload. The [shared player](../src/hooks/use-audio-playback.ts) plays one recording at a time. Pinning a sample leaves the studio voice unchanged.

## Storage and privacy

| In preview mode | Where the data goes |
| --- | --- |
| Draft, scripts and voice preferences | [Local storage](../src/features/studio/use-studio.ts) separates guest data from each account and organization. **Library → Clear scripts** removes the current draft and saved scripts in that workspace. Recordings stay separate. |
| Spoken text | The browser's Web Speech API receives the chosen passage. Some browser or operating system voices send text to an online speech service. |
| Microphone takes and notes | Takes stay in memory until you leave. **Keep on device** saves the original WAV, edits, notes and favorite status to [IndexedDB](../src/features/studio/take-store.ts). Future edits to kept takes save automatically. **Clear kept takes** removes all kept recordings and their notes in the current workspace. |
| Sample searches | Search terms and filters appear in the URL. Shared links and browser history can include them. Pins stay in browser storage for the guest or signed-in workspace. |
| Feature counts | The [browser](../src/components/usage.tsx) sends a fixed feature name to [`/api/usage`](../src/app/api/usage/route.ts) on the first click per feature per page load. The request omits credentials, referrer and body. The handler logs the feature name. |

Anyone using the same browser profile can open guest scripts, kept guest recordings and their notes. Clearing site data or running out of storage can cost you local work. **Download .txt** saves the script. **Download WAV** saves the current audio edit. **Download labels** saves that clip’s notes separately.

Enable **Do Not Track** or **Global Privacy Control** to opt out of feature counts. These counts cover clicks on speech, voice, timing, teleprompter, recording and WAV download controls. They exclude script text and audio.

## Playback checks

| Check | Expected result |
| --- | --- |
| Open `/` signed out, then visit `/guide` and search for `trim` | The guest studio opens first. The guide shows matching tasks without requiring sign-in. |
| Clear the script, then paste two sentences and select the second | Play and Save are disabled for blank text. **Play selection** reads and highlights only the second sentence. |
| Edit a guest script, reload, then save and open **Library** | The draft returns before saving. **Save a copy** creates a separate entry. |
| Import a UTF-8 TXT longer than 5,000 characters, then import an SRT file | The TXT appears as numbered sections and captions have no timestamps. |
| Set a 30-second target for 90 words at the default pace. In **Teleprompter**, choose **Fit target**, then set **Speed** to 1.5× | The duration changes from 0:36 to 0:30 to 0:20. **Mirror script** flips only the script. |
| Check the mic, open the teleprompter and record | Scrolling and capture start after the countdown. Stopping capture pauses scrolling. |
| Mark a moment, trim it out, keep the take and reload | The note shows **Outside trim**. Restoring the original makes the timestamp usable again. |
| Compare two takes, trim one, keep it and download it. Reload and restore the original | Only the kept take returns. The download plays the trimmed interval. The restored take has its full duration. |
| In `/samples`, filter by **Customer Service**, **English** and **India** | Anaya and Meera appear. Pin both, clear filters, reload and play each in turn. The list returns to 20 and only one clip plays at once. |
| Open `/text-to-speech` signed out | Clerk requests sign-in. After choosing an organization, the workspace library excludes the guest script. |

## Troubleshooting

- **Samples play but speech is silent.** Try **Voice → Browser default**. After voices load, check `window.speechSynthesis?.getVoices().length` in the browser console. If the list stays empty, install a system voice or try another browser. On Linux, check Speech Dispatcher.
- **The microphone won't start.** Use HTTPS or `localhost`, allow microphone access in the browser and operating system, then check your input device. If you cancel the permission request, choose **Record a take** again.
- **A script is missing.** Check the browser profile, site address and workspace. Return to `/demo` for guest scripts. If saving fails or a second tab changed the library, download the current text before reloading.
- **A take will not save.** Download the WAV before reloading. Check available browser storage. If another tab changed the take, reopen the studio to see the latest saved version.
- **The sample list is empty.** Choose **Clear filters** to remove the search and all three filters. If playback fails, open [Abigail's WAV](https://resonance.ansht.in/system-voices/Abigail.wav) directly to check the static file.

## Deployment

1. Import the repository into Vercel as a Next.js project. Use the repository root, Node.js 24 and the default build command `npm run build`.
2. Create a Clerk production instance with Organizations enabled. Verify the domain, HTTPS and email records in Clerk. For Google sign-in, configure the Google connection in Clerk and register Clerk's exact redirect URI on the Google OAuth web client.
3. Use the four [setup variables](../README.md#setup) with production keys. Set `APP_URL` to your HTTPS origin. Keep `CLERK_SECRET_KEY` server-side and leave `CHATTERBOX_API_KEY` unset.
4. Deploy, then run the [playback checks](#playback-checks). Rebuild after changing a public variable or switching modes.

## Cloud services

Cloud generation and cloning are optional. In preview mode, the upload, cloud audio and tRPC handlers return HTTP 503 for authenticated requests with an active organization. The app hides billing controls and generation history. Cloud mode disables `/demo` and `/samples`, changes the tasks shown in `/guide` and uses the signed-in generation workflow.

Before switching modes, configure all services in the [environment schema](../src/lib/env.ts) and [variable template](../.env.example).

| Service | Role in cloud mode |
| --- | --- |
| PostgreSQL and Prisma | Store voices and generation history. Apply migrations with `npx prisma migrate deploy`. |
| Cloudflare R2 | Store audio. After configuring R2 and PostgreSQL, run `npx prisma db seed` to [upload the bundled samples](../scripts/seed-system-voices.ts). |
| Modal and Chatterbox | Set the bucket and account in [the inference service](../chatterbox_tts.py), configure its named secrets and deploy it. Set the app's endpoint and matching key. |
| Polar | Configure the product and usage meters for voice creation and generated characters. Test billing in the sandbox first. |

The Prisma and seed commands read shell variables or `.env` via dotenv. Keep credentials out of Git. Adding a Chatterbox key changes the next build to cloud mode and can trigger paid service usage.
