# Audio codec compatibility fix

The site uses Howler for BGM, sound effects, character voice, and video audio. Some iOS / embedded WebView versions cannot play Ogg Vorbis, which produces Howler's `No codec support for selected audio sources.` error before the audio file is decoded.

## What changed

- Detect `audio/ogg; codecs="vorbis"` support with the browser's `canPlayType()` API during module initialization.
- Select `.mp3` automatically when Ogg Vorbis is not reported as supported; otherwise retain `.ogg`.
- Rewrite explicitly supplied `.ogg` filenames as `.mp3` in the shared URL builder. This matters for BGM table entries such as `Mute.ogg` and `Theme_02.ogg`; previously the MP3 setting only affected filenames without an extension.
- Apply the same extension handling to BGM, sound, voice, Live2D voice, and video soundtrack paths.
- Keep `useMp3=true` as an explicit MP3 override; `useMp3=false` now means automatic format selection.

## Deployment requirement

The resource CDN must publish an MP3 counterpart at the same relative path for every Ogg file that may be requested by browsers without Ogg support. For example:

- `Audio/BGM/Mute.ogg` -> `Audio/BGM/Mute.mp3`
- `Audio/BGM/Theme_02.ogg` -> `Audio/BGM/Theme_02.mp3`

The source tree does not contain these remote CDN assets, so their availability must be verified on the deployed resource server.
