# Resonance documentation

[Overview](../README.md) · [Setup](../README.md#setup) · [Studio guide](https://resonance.ansht.in/guide) · [Privacy](#storage-and-privacy) · [Playback checks](#playback-checks) · [Troubleshooting](#troubleshooting) · [Deployment](#deployment)

## Rehearse and keep a take

Open the [guest studio](https://resonance.ansht.in/demo). Use **Save** to keep the script in this browser. For each microphone take you want to keep, choose **Download WAV** before leaving the page.

1. **Listen to one line.** Select “Can you hear the town waking up?” and choose **Play selection**. Clear the selection to hear the whole script. Under **Voice**, try a different language, voice, speed or pitch.
2. **Adjust pronunciation.** Add “We use SQL.” to the script. In **Voice → Pronunciation dictionary**, enter `SQL` under **Written as** and `sequel` under **Read as**. Choose **Add pronunciation** and replay the sentence. Matches ignore case and apply to whole words and phrases. The written text stays intact.
3. **Set a target.** In **Timing**, enter 30 seconds. At 1×, the estimate assumes 150 words per minute, so you have room for about 75 words. Adjust speed or shorten the script. The teleprompter scrolls for the estimated reading time. Your actual pauses will affect the take.
4. **Read aloud.** Open **Teleprompter**, choose **Record a take** under **Voice takes** and allow microphone access. Wait for the timer, then choose **Start scroll**. Touch the script or use the mouse wheel to pause scrolling. Choose **Stop recording** when you finish.
5. **Compare and trim.** Record another take and play each in turn. Choose **Trim**, enter start and end times in seconds measured from the original recording, then **Apply trim**. To undo the edit, reopen **Trim** and select **Restore original**. Download the version you want before reloading or leaving.

Use **Ctrl + Enter** to play, pause or resume speech and **Ctrl + S** to save. On Mac, use **⌘** in place of Ctrl. **Esc** stops speech and closes the open panel. Use **Stop recording** to finish a microphone take.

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
        Listener->>UI: Stop recording
        UI->>UI: Release microphone and prepare local WAV
        UI-->>Listener: Play, trim or download
    else Compare samples
        Listener->>UI: Play Abigail
        UI->>Browser: Set the shared audio source
        Browser->>Site: GET /system-voices/Abigail.wav
        Site-->>Browser: WAV audio
        Browser-->>Listener: Play the recording
    end
```

The [speech controls](../src/features/studio/use-speech.ts) read [sentence cues](../src/features/studio/script.ts) in order, splitting long sentences for mobile engines. On devices without reliable pause support, resuming may restart the current cue. The [recorder](../src/features/voices/hooks/use-audio-recorder.ts) captures microphone input. Browser speech stops during recording.

The [sample library](https://resonance.ansht.in/samples) matches every search term against names, descriptions, language tags, categories, languages and regions. It uses [precomputed waveforms](../src/features/voices/data/sample-waveforms.json) and loads a [WAV](../public/system-voices/) on play. Two pins stay visible as filters change. The [shared player](../src/hooks/use-audio-playback.ts) plays one recording at a time. Pinning a sample leaves the studio voice unchanged.

## Storage and privacy

| In preview mode | Where the data goes |
| --- | --- |
| Saved scripts and preferences | [Browser local storage](../src/features/studio/use-studio.ts) separates guest data from each account and organization. Anyone using the same browser profile can reopen guest scripts. Clearing site data removes saved scripts and settings. Use **Download .txt** for a backup. |
| Spoken text | The browser's Web Speech API receives the chosen passage. Some browser or operating system voices send text to an online speech service. |
| Microphone takes | The open page holds the original WAV and any [trimmed clip](../src/features/studio/recording-wav.ts) in memory. Resonance does not upload them. Reloading the page discards both. |
| Sample searches | Search terms and filters appear in the URL. Shared links and browser history can include them. Pins last only while the library is open. |
| Feature counts | The [browser](../src/components/usage.tsx) sends a fixed feature name to [`/api/usage`](../src/app/api/usage/route.ts) on the first click per feature per page load. The request omits credentials, referrer and body. The handler logs the feature name. |

Enable **Do Not Track** or **Global Privacy Control** to opt out of feature counts. These counts cover clicks on speech, voice, timing, teleprompter, recording and WAV download controls. They exclude script text and audio.

## Playback checks

| Check | Expected result |
| --- | --- |
| Open `/` signed out, then visit `/guide` and search for `trim` | The guest studio opens first. The guide shows matching tasks without requiring sign-in. |
| Clear the script, then paste two sentences and select the second | Play and Save are disabled for blank text. **Play selection** reads and highlights only the second sentence. |
| Save a guest script, reload, then open **Library** | The script is available. **Save a copy** creates a separate entry. |
| Set a 30-second target at 1×, then start the teleprompter | Timing shows a 75-word budget. Scrolling pauses on touch or wheel input. |
| Record two takes, trim one, download it and restore the original | The downloaded WAV plays the trimmed interval. The restored take has its full duration. |
| In `/samples`, filter by **Customer Service**, **English** and **India** | Anaya and Meera appear. Pin both, clear filters and play each in turn. The list returns to 20 and only one clip plays at once. |
| Open `/text-to-speech` signed out | Clerk requests sign-in. After choosing an organization, the workspace library excludes the guest script. |

## Troubleshooting

- **Samples play but speech is silent.** Try **Voice → Browser default**. After voices load, check `window.speechSynthesis?.getVoices().length` in the browser console. If the list stays empty, install a system voice or try another browser. On Linux, check Speech Dispatcher.
- **The microphone won't start.** Use HTTPS or `localhost`, allow microphone access in the browser and operating system, then check your input device. If you cancel the permission request, choose **Record a take** again.
- **A script is missing.** Check the browser profile, site address and workspace. Return to `/demo` for guest scripts. If saving fails or a second tab changed the library, download the current text before reloading.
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
