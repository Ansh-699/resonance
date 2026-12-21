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

Open the [guest studio](https://resonance.ansht.in/demo) without signing in. Select the last question in the harbour story and choose **Play selection**. Try a different speed under **Voice**, then replay the question.

| Try this | How |
| --- | --- |
| Bring a script | In **Library**, choose a template or import a UTF-8 TXT or SRT file up to 512 KB. Long scripts split into numbered sections of up to 5,000 characters each. |
| Rehearse a 30-second read | Set **Timing** to 30 seconds. Open **Teleprompter → Fit target** to scroll through the script in 30 seconds. For camera glass, turn on **Mirror script**. Choose **Record a take** to start scrolling and recording after a three-second countdown. |
| Flag a line to redo | Tap **Mark** as you record. After stopping, open **Notes** on the take and select a timestamp to jump back. Add a reminder such as “Pause before the question.” Choose **Download labels** to take the notes into Audacity. |
| Find your pace | Record a second take. Choose **Compare** on both, listen in turn and star your favorite. After reading the full script, choose **Use my pace** to adjust future time estimates and scrolling. |
| Edit and keep a take | Under **Trim**, drag the waveform handles, try a fade and choose **Loop selection**. Apply the edit, then **Keep on device** to reopen it later or **Download WAV** for a backup. |
| [Explore 20 voice samples](https://resonance.ansht.in/samples) | Filter by region **India** and pin Anaya and Meera. The samples are recordings for reference. The studio reads your script using voices available through your browser. |

The [studio guide](https://resonance.ansht.in/guide) has searchable instructions and keyboard shortcuts. Sign in and choose an organization for more practice scripts and a separate local library. To bring your guest draft along, choose **Library → Copy guest draft to library** in the same browser.

<details>
<summary>Watch a rehearsal from timing through waveform editing</summary>

![Studio demo showing timing, teleprompter, dark studio and a recorded take](docs/rehearsal.gif)

[Inspect the waveform editor](docs/edit-take.png) · [Compare sample voices](docs/voices.png)
</details>

## Architecture

In preview mode, the guest studio and signed-in dashboard share an editor. Clerk protects the dashboard and checks for an active organization.

```mermaid
flowchart TD
    Guest["Guest studio"] --> Studio["Rehearsal editor"]
    Account["Clerk workspace"] --> Studio
    Studio -->|Play| Speech["Web Speech API"]
    Studio -->|Draft and library| Local["Local storage"]
    Studio -->|Record| Mic["Microphone"]
    Mic --> Take["Compare and edit takes"]
    Take -->|Keep on device| DB["IndexedDB"]
    Take -->|Download| WAV["WAV file"]
    Library["Sample library"] --> Files["20 bundled WAV files"]
    Files --> Player["Shared audio player"]
    classDef app fill:#102552,stroke:#498BDE,color:#F5F9FF
    classDef sound fill:#DFF7FC,stroke:#087E8B,color:#093B49
    class Studio,Library app
    class Speech,Mic,Player sound
```

The editor recovers your latest draft automatically. **Save** adds it to the local library. Choose **Keep on device** to save a take and its notes before leaving. WAV downloads contain audio only. Anyone using your browser profile can reopen guest drafts, kept guest recordings and their notes.

Some browser voices use an online speech service. The app counts clicks by feature name, excluding scripts and audio. See [storage and privacy](docs/README.md#storage-and-privacy) for opt-outs and the [playback sequence](docs/README.md#how-playback-works) for audio handling.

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

Use **Studio tour** for a walkthrough or **Dark studio** for a dimmer workspace. Open the [guide](https://resonance.ansht.in/guide) to enable high contrast.

## Checks

```sh
npm run lint
npx tsc --noEmit
node scripts/check-usage.mjs
npx tsx scripts/check-preview.ts
npx tsx scripts/check-studio.ts
npx tsx scripts/check-recording.ts
npx tsx scripts/check-takes.ts
npm run build
```

These match [GitHub Actions](.github/workflows/checks.yml). The scripts check feature counts and opt-outs, sample metadata and filters, disabled cloud handlers, script imports, speech cues, timing, WAV edits and take recovery. Follow the [playback checklist](docs/README.md#playback-checks) to verify browser speech and microphone access.

### Browser checks

After building, run `npm start -- -p 3411` in one terminal and `node scripts/check-browser.cjs` in another. These checks use Chrome. Set `CHROME_BIN` to select another Chromium executable.

To include signed-in flows on localhost, use a **development Clerk instance** and run `BROWSER_AUTH=1 node --env-file=.env.local scripts/check-browser.cjs`. The script creates temporary test accounts and removes them afterward. GitHub Actions runs only the guest checks.

## Deployment

The [deployment guide](docs/README.md#deployment) covers Vercel, Node.js 24 and production Clerk settings. Preview mode disables voice cloning, uploads, cloud generation, generation history and billing. Review [cloud service requirements](docs/README.md#cloud-services) before switching modes.
