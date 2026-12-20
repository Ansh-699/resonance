# Resonance documentation

[Overview](../README.md) · [Setup](../README.md#setup) · [Architecture](#architecture) · [Playback checks](#playback-checks) · [Deployment](#deployment) · [Cloud services](#cloud-services)

## Architecture

The [build configuration](../next.config.ts) sets `RESONANCE_PREVIEW` when `CHATTERBOX_API_KEY` is absent. This is the configuration used at [resonance.ansht.in](https://resonance.ansht.in).

```mermaid
flowchart TD
    Request["Open the app"] --> Gate{"Clerk session?"}
    Gate -->|No| Login["Sign in or sign up"]
    Login --> Gate
    Gate -->|Yes| Org{"Active organization?"}
    Org -->|No| Select["Choose or create an organization"]
    Select --> Org
    Org -->|Yes| App["Next.js dashboard"]
    App --> Text["Text to speech"]
    App --> Library["Explore voices"]
    Text --> Speech["Web Speech API"]
    Speech --> Default["Browser default voice"]
    Library --> Search["Filter bundled metadata"]
    Search --> WAV["Play a recorded WAV file"]
```

[Clerk middleware](../src/proxy.ts) protects the dashboard, voice library and text editor. A signed-in visitor without an active organization goes to `/org-selection`. Sign-in and sign-up remain public.

### How playback works

```mermaid
sequenceDiagram
    actor Listener
    participant UI as Resonance
    participant Browser as Browser audio
    participant Site as Next.js
    alt Read a draft
        Listener->>UI: Enter text and press Play in browser
        UI->>Browser: Speak the trimmed text
        Browser-->>UI: Playback ends or reports an error
        UI-->>Listener: Restore the play control
    else Hear a sample
        Listener->>UI: Search for Abigail
        UI-->>Listener: Show matching recordings
        Listener->>UI: Press Play
        UI->>Browser: Open the selected audio source
        Browser->>Site: GET /system-voices/Abigail.wav
        Site-->>Browser: WAV audio
        Browser-->>Listener: Play the recording
    end
```

The [text panel](../src/features/dashboard/components/text-input-panel.tsx) sends text to the browser's speech engine. The browser and operating system determine which voice is available and whether speech processing uses a network service. Resonance saves no audio file for this action.

The [voice catalog](../src/features/voices/data/voice-scoping.ts) contains the names, descriptions and locales. Search ignores case and leading or trailing spaces. The [audio player](../src/hooks/use-audio-playback.ts) loads a [bundled recording](../public/system-voices) when you press Play.

## Playback checks

| Check | Expected result |
| --- | --- |
| Open the dashboard signed out | Clerk displays the sign-in form. |
| Choose **Narrate a Story** and press **Try now** | The text editor opens with a draft you can change. |
| Clear the draft, then enter a sentence | The play button stays disabled until you enter nonblank text. |
| Press **Play in browser**, then **Stop** | Speech starts and stops. If you hear silence, check browser speech support and install a system voice. |
| Search for `aBiGaIL` in **Explore voices** | One recording appears. Play and pause it, then clear the query to restore all 20 samples. |

If recordings play but browser speech is silent, check `window.speechSynthesis?.getVoices().length` in the browser console after voices load. A result of zero means the browser has no voices available. On Linux, check that the browser can use Speech Dispatcher.

## Deployment

1. Import the repository into Vercel as a Next.js project. Use the repository root, Node.js 24 and the default build command `npm run build`.
2. Create a Clerk production instance with Organizations enabled. Verify the domain, HTTPS and email records in Clerk. For Google sign-in, configure the Google connection in Clerk and register Clerk's exact redirect URI on the Google OAuth web client.
3. Use the four [setup variables](../README.md#setup) with production keys. Set `APP_URL` to your HTTPS origin. Keep `CLERK_SECRET_KEY` server-side and leave `CHATTERBOX_API_KEY` unset.
4. Deploy, then run the [playback checks](#playback-checks). Rebuild after changing a public variable or switching modes.

## Cloud services

Cloud generation and cloning are optional. In preview mode, the upload, audio and tRPC handlers return HTTP 503 for authenticated requests with an active organization. The app hides billing controls and generation history.

Before switching modes, configure all services in the [environment schema](../src/lib/env.ts) and [variable template](../.env.example).

| Service | Role in cloud mode |
| --- | --- |
| PostgreSQL and Prisma | Store voices and generation history. Apply migrations with `npx prisma migrate deploy`. |
| Cloudflare R2 | Store audio. After configuring R2 and PostgreSQL, run `npx prisma db seed` to [upload the bundled samples](../scripts/seed-system-voices.ts). |
| Modal and Chatterbox | Set the bucket and account in [the inference service](../chatterbox_tts.py), configure its named secrets and deploy it. Set the app's endpoint and matching key. |
| Polar | Configure the product and usage meters for voice creation and generated characters. Test billing in the sandbox first. |

The Prisma and seed commands read shell variables or `.env` via dotenv. Keep credentials out of Git. Adding a Chatterbox key changes the next build to cloud mode and can trigger paid service usage.
