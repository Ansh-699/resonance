<p align="center">
  <a href="https://resonance.ansht.in"><img src="docs/banner.svg" alt="Resonance with a waveform and playback cursor" width="800"></a>
</p>

<h1 align="center">Resonance</h1>

<p align="center">
  Rehearse a script with your browser’s voice or listen to 20 recorded voice samples.
</p>

<p align="center">
  <a href="https://resonance.ansht.in"><b>Open the app</b></a> &nbsp;·&nbsp;
  <a href="docs/README.md"><b>Docs</b></a> &nbsp;·&nbsp;
  <a href="#architecture">Architecture</a> &nbsp;·&nbsp;
  <a href="#setup">Setup</a> &nbsp;·&nbsp;
  <a href="#checks">Checks</a>
</p>

<p align="center">
  <a href="https://resonance.ansht.in"><img alt="Live at resonance.ansht.in" src="https://img.shields.io/badge/live-resonance.ansht.in-1067DB?style=flat-square"></a>
  <img alt="Next.js 16" src="https://img.shields.io/badge/Next.js-16-18181B?style=flat-square">
  <img alt="Clerk Organizations" src="https://img.shields.io/badge/Clerk-Organizations-635BFF?style=flat-square">
  <img alt="Web Speech API" src="https://img.shields.io/badge/Web_Speech-API-087E8B?style=flat-square">
</p>

## Try it

Sign in and choose or create an organization. From the dashboard, select **Narrate a Story → Try now**. Read the opening line about the clockmaker, change the punctuation, then press **Play in browser** to hear how the pacing changes.

| Try this | What happens |
| --- | --- |
| [Read your own script](https://resonance.ansht.in/text-to-speech) | Paste up to 5,000 characters. The browser reads the text in its default voice. Press **Stop** to interrupt it. |
| [Explore voices](https://resonance.ansht.in/voices) | Search for `Abigail` by name or `calm` by description. Play a sample, pause it, then clear the search to see all 20 recordings. |
| [Hear Abigail directly](public/system-voices/Abigail.wav) | Open the same WAV file the library plays. Listening to a sample leaves the browser’s reading voice unchanged. |

![Resonance voice library with the search field, side navigation and playback controls](docs/voices.png)

## Architecture

Clerk checks the session and active organization before opening the dashboard. From there the two playback paths use different browser APIs.

```mermaid
flowchart TD
    A["Sign in with Clerk"] --> B["Choose an organization"]
    B --> C["Next.js dashboard"]
    C --> D["Text to speech"]
    C --> E["Explore voices"]
    D --> F["Web Speech API"]
    F --> G["Read the draft in the default voice"]
    E --> H["Filter names and descriptions"]
    H --> I["Fetch a WAV file from Vercel"]
    I --> J["Play or pause the recording"]
    classDef app fill:#102552,stroke:#498BDE,color:#F5F9FF
    classDef sound fill:#DFF7FC,stroke:#087E8B,color:#093B49
    class C,D,E app
    class F,I sound
```

The [playback sequence](docs/README.md#how-playback-works) follows both paths. Speech support depends on the browser and operating system. The device may use an online speech service. Resonance does not save a recording of your draft.

### Repository map

| Component | Responsibility |
| --- | --- |
| [Route protection](src/proxy.ts) | Handles sign-in and organization selection. |
| [Dashboard](src/features/dashboard/) | Supplies starter scripts, the character limit and speech controls. |
| [Voice catalog](src/features/voices/data/voice-scoping.ts) | Filters names and descriptions against the [bundled WAV files](public/system-voices/). |
| [Audio player](src/hooks/use-audio-playback.ts) | Starts and pauses recordings and releases audio when the card closes. |
| [Build settings](next.config.ts) | Selects preview mode when no cloud speech key is configured. |

## Setup

Use Node.js 24 and npm. Create a [Clerk development application](https://dashboard.clerk.com/) with email sign-in and Organizations enabled.

```sh
git clone https://github.com/Ansh-699/resonance.git
cd resonance
npm ci
```

Create `.env.local` with the development keys from Clerk.

```dotenv
NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=
CLERK_SECRET_KEY=
NEXT_PUBLIC_CLERK_SIGN_IN_URL=/sign-in
NEXT_PUBLIC_CLERK_SIGN_UP_URL=/sign-up
```

Run `npm run dev` and open [localhost:3000](http://localhost:3000). Leave `CHATTERBOX_API_KEY` unset to use the same preview mode as the live site. No AI key, database or storage bucket is needed for this mode.

## Checks

```sh
npx tsx scripts/check-preview.ts
npm run build
```

The [preview check](scripts/check-preview.ts) compares the catalog against the 20 WAV files, exercises search and verifies that cloud upload and tRPC requests return HTTP 503. For a browser check, follow the [playback checklist](docs/README.md#playback-checks), including the empty draft and pause controls.

## Deployment

Vercel builds `main` with Next.js and Node.js 24. The [deployment guide](docs/README.md#deployment) covers the production Clerk domain and environment variables. Voice cloning, uploads, cloud generation, saved history and billing are disabled on the live site. Review [cloud service requirements](docs/README.md#cloud-services) before changing modes.
