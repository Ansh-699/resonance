<p align="center">
  <a href="https://resonance.ansht.in"><img src="docs/banner.svg" alt="Resonance with a waveform and playback cursor" width="800"></a>
</p>

<h1 align="center">Resonance</h1>

<p align="center">
  Hear your script, rehearse with a teleprompter and record a take in your browser.
</p>

<p align="center">
  <a href="https://resonance.ansht.in/demo"><b>Open studio</b></a> &nbsp;·&nbsp;
  <a href="https://resonance.ansht.in/samples">Voice samples</a> &nbsp;·&nbsp;
  <a href="https://resonance.ansht.in/guide">Studio guide</a> &nbsp;·&nbsp;
  <a href="docs/README.md">Docs</a> &nbsp;·&nbsp;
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

[![Resonance rehearsal studio with the script editor, playback controls and voice takes](docs/studio.png)](https://resonance.ansht.in/demo)

## Try it

Open the [guest studio](https://resonance.ansht.in/demo) without signing in. Select the last question in the harbour story and choose **Play selection**. Change the speed under **Voice**, then replay the question to hear the difference.

| Try this | How |
| --- | --- |
| A script of your own | Paste up to 5,000 characters. Choose a browser voice, adjust pitch or add a pronunciation. Choose **Save** to keep the script in **Library** or **Download .txt** for a backup. |
| A 30-second read | Set **Timing** to 30 seconds. At 1×, aim for 75 words. Open **Teleprompter** and choose **Start scroll**. |
| Two takes | Choose **Record a take**, allow microphone access and read aloud. Stop recording and try again. Compare takes, trim silence and **Download WAV** before leaving the page. |
| [20 voice samples](https://resonance.ansht.in/samples) | Filter by region **India** and pin Anaya and Meera. Play each recording for reference. The studio uses voices available through your browser. |

The [studio guide](https://resonance.ansht.in/guide) has searchable instructions and keyboard shortcuts. Sign in and choose an organization for more practice scripts and a separate local library.

## Architecture

In preview mode, the guest studio and signed-in dashboard share an editor. Clerk protects the dashboard and checks for an active organization.

```mermaid
flowchart TD
    Guest["Guest studio"] --> Studio["Rehearsal editor"]
    Account["Clerk workspace"] --> Studio
    Studio -->|Play| Speech["Web Speech API"]
    Studio -->|Save| Local["Browser storage"]
    Studio -->|Record| Mic["Microphone"]
    Mic --> Take["Trim and download WAV"]
    Library["Sample library"] --> Files["20 bundled WAV files"]
    Files --> Player["Shared audio player"]
    classDef app fill:#102552,stroke:#498BDE,color:#F5F9FF
    classDef sound fill:#DFF7FC,stroke:#087E8B,color:#093B49
    class Studio,Library app
    class Speech,Mic,Player sound
```

Saved scripts and preferences stay in this browser. Microphone takes stay in memory until you leave the page. Some browser voices use an online speech service. The app counts clicks by feature name, excluding scripts and audio. See [storage and privacy](docs/README.md#storage-and-privacy) for opt-outs and the [playback sequence](docs/README.md#how-playback-works) for audio handling.

### Repository map

| Component | Responsibility |
| --- | --- |
| [Route protection](src/proxy.ts) | Separates public pages from signed-in workspaces. |
| [Studio](src/features/studio/) | Handles scripts, speech, timing, teleprompter scrolling and WAV editing. |
| [Dashboard](src/features/dashboard/) | Connects the studio to the active workspace and supplies practice scripts. |
| [Voice catalog](src/features/voices/data/voice-scoping.ts) | Filters [bundled recordings](public/system-voices/) by text, category, language and region. |
| [Audio player](src/hooks/use-audio-playback.ts) | Shares playback between search results and pinned recordings. |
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

Leave `CHATTERBOX_API_KEY` unset for preview mode. Run `npm run dev` and open [localhost:3000/demo](http://localhost:3000/demo). Preview mode needs no AI key, database or storage bucket. For microphone access, use `localhost` or HTTPS.

## Display preferences

Open the [guide](https://resonance.ansht.in/guide) to enable a high contrast theme. The setting stays in this browser.

## Checks

```sh
npm run lint
npx tsc --noEmit
node scripts/check-usage.mjs
npx tsx scripts/check-preview.ts
npx tsx scripts/check-studio.ts
npx tsx scripts/check-recording.ts
npm run build
```

These match [GitHub Actions](.github/workflows/checks.yml). The scripts check feature counts and opt-outs, sample metadata and filters, disabled cloud handlers, speech cues, timing and WAV trimming. Follow the [playback checklist](docs/README.md#playback-checks) to verify browser speech and microphone access.

## Deployment

The [deployment guide](docs/README.md#deployment) covers Vercel, Node.js 24 and production Clerk settings. Preview mode disables voice cloning, uploads, cloud generation, generation history and billing. Review [cloud service requirements](docs/README.md#cloud-services) before switching modes.
