[![Resonance](docs/banner.svg)](https://resonance.ansht.in)

**[Live app](https://resonance.ansht.in)** · [Documentation](docs/README.md) · [Setup](#setup) · [Architecture](docs/README.md#architecture)

# Resonance

Hear how a script sounds before you record it. Paste up to 5,000 characters, or start with **Narrate a Story** on the dashboard and edit the sample text.

| What you want to hear | Where to go |
| --- | --- |
| Your own words | Choose [Text to speech](https://resonance.ansht.in/text-to-speech) and press **Play in browser**. Your browser reads the text using its default voice. |
| Different accents and delivery styles | Open [Explore voices](https://resonance.ansht.in/voices) and search 20 recorded samples by name or description. Try `Abigail` or `calm`. |

The recordings are for listening only. Playing one leaves your browser's reading voice unchanged. The live app runs in preview mode with cloning, cloud generation, saved history and billing turned off.

## Setup

Use Node.js 24 and npm. In the [Clerk dashboard](https://dashboard.clerk.com/), create a development application with email sign-in and Organizations enabled.

From the repository root, run `npm ci`. Add the following settings to `.env.local` using your development keys.

```dotenv
NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=
CLERK_SECRET_KEY=
NEXT_PUBLIC_CLERK_SIGN_IN_URL=/sign-in
NEXT_PUBLIC_CLERK_SIGN_UP_URL=/sign-up
```

Leave `CHATTERBOX_API_KEY` unset. Run `npm run dev`, open [localhost:3000](http://localhost:3000), sign in and create or select an organization. Preview mode needs no database or AI credentials.

## Checks

```sh
npx tsx scripts/check-preview.ts
npm run build
```

The [preview check](scripts/check-preview.ts) verifies the recordings, search results and disabled upload and tRPC handlers. See the [deployment guide](docs/README.md#deployment) for production settings and [playback checks](docs/README.md#playback-checks) for testing audio in a browser.
