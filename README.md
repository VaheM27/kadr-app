# Kadr

**Kadr** (Кадр) is a free screen recorder for macOS that lives in the menu bar.

- Record the whole screen, a single window, or an area — up to your display's refresh rate (e.g. 120–180 FPS)
- Pause and resume, system audio and microphone
- Camera bubble, GIF export, lossless trimming
- H.264, HEVC and Apple ProRes
- Liquid Glass interface · English, Русский, Հայերեն

Requires **macOS 26** or later on Apple silicon.

## Download

Get the latest `.dmg` from **[Releases](https://github.com/VaheM27/kadr-app/releases/latest)**, open it, and drag **Kadr** to **Applications**.

### Homebrew

```bash
brew tap vahem27/tap
brew trust vahem27/tap
brew install --cask kadr
```

### First launch

Kadr isn't notarized by Apple yet, so macOS blocks the first launch:

1. Open Kadr from Applications — macOS shows a warning. Click **Done**.
2. Open **System Settings → Privacy & Security**, scroll down and click **Open Anyway** next to Kadr.
3. Allow **Screen & System Audio Recording** when asked, then reopen Kadr.

After that, press **⌥⌘R** to start recording, or click the ⏺ icon in the menu bar.

## Shortcuts

| | |
|---|---|
| ⌥⌘R | Start / stop recording |
| ⌥⌘P | Pause / resume |
| ⌘, | Settings |

---

This repository hosts Kadr's releases and website. Found a bug? [Open an issue](https://github.com/VaheM27/kadr-app/issues).
