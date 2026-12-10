Voice actor clips go here.

Each character's welcome line plays from a file named after that line's voice ID:

    <voiceId>.ogg   (also .mp3 or .wav are supported)

For example, Ayaka's welcome line has voice ID 1000, so its clip would be:

    public/audio/voice/1000.ogg

How to find the voice ID for any character:
  - Open the site, click the character, and check the data:
    src/data/character-detail/<id>.json  ->  "welcomeVoice"
  - Or look at their page in the browser dev tools.

If a clip is missing, the site falls back to the built-in text-to-speech,
so nothing breaks when audio isn't present yet.

Extracting the real clips:
  - The game's English VA audio is in the client under
    GenshinImpact_Data\StreamingAssets\AudioAssets\English(US\*.pck
  - Extract the .wem files (e.g. with Wwise tools / vgmstream), convert to
    .ogg, and name each clip by its voice ID above.
