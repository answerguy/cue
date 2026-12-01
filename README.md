<div align="center">

# cue

**An open-source AI copilot that floats over your screen — sees what you see, hears your meetings, and stays hidden from screen shares.**

A free, self-hosted alternative to Cluely. Bring your own AI key (OpenAI · Anthropic · Google Gemini · Groq · Cerebras · DeepSeek · MiniMax · Azure AI Foundry · Ollama · OpenAI-compatible endpoints).

<img src="docs/tutorial.png" width="620" alt="cue first-run tutorial" />

</div>

---

> [!IMPORTANT]
> **Please read this first.** cue tries to stay out of screen recordings/shares, but this is **best-effort, not guaranteed** — on macOS 15.4+ Apple can let modern capture tools see it anyway, on Windows 10 builds older than 2004 it degrades to a black box instead of true exclusion, and a phone camera always can. Using a hidden assistant during a **proctored exam, job interview, or recorded meeting** may break that platform's rules and, in some places, consent laws. cue is built for legitimate uses — your own notes, studying, accessibility, and practice. **You are responsible for how you use it.**

> [!NOTE]
> **Windows-first fork:** This fork is developed and tested **only on Windows** as of now. Windows-native features such as **stealth-input** (`src/native/input.exe` — low-level keyboard hook, `Alt` shortcut swallowing, stealth typing `Alt+C`, autotyper `Alt+A`, and Win32 launch-origin detection) are Windows-only and are **not available on macOS or Linux**. macOS and Linux support from upstream is currently untested here.

---

## What it does

cue floats a small glass panel on top of everything. It takes **three separate inputs** — your **screen**, your **microphone**, and your **meeting audio** (what the other person says) — and uses an AI model to help you in real time.

| Feature | How to trigger | What it uses / does |
|---|---|---|
| **What should I say?** | `⌘` `↵` (macOS) / `Ctrl` `Enter` (Windows) | meeting audio + your mic → spoken first-person reply |
| **Smart assist** | `⌘` `⇧` `↵` (macOS) / `Ctrl` `Shift` `Enter` (Windows) | your screen + recent conversation |
| **Solve a coding problem (LeetCode)** | `⌘` `H` (macOS) / `Ctrl` `H` (Windows) | your screen only (approach, code, complexity; ignores personal context) |
| **Live Help (Gemini Live Copilot)** | `⌥` `D` (macOS) / `Alt` `D` (Windows) | real-time Gemini Live sidebar speaking as the candidate; auto-starts transcription |
| **Prev 4** | `⌥` `B` (macOS) / `Alt` `B` (Windows) | explains terms from the last up to 4 transcript turns (newest first) |
| **Resume Mode** | `⌥` `F` (macOS) / `Alt` `F` (Windows) or `/resume` / `/r` | answers grounded in your resume, projects & architecture |
| **HR Mode** | `⌥` `G` (macOS) / `Alt` `G` (Windows) or `/hr` | answers behavioral/HR questions using your prepared stories & Q&A |
| **Quiet Mode** | `⌥` `Q` (macOS) / `Alt` `Q` (Windows) | minimalist 5%-opacity floating input/output box (pure code or 1–3 sentences) |
| **Recap** | **Recap** button | summarizes topics, questions, key points & open threads |
| **Ask anything** | type + `↵` | your screen + conversation |
| **Smart** toggle | `⌥` `S` / `Alt` `S` or pill | switches between Fast and Smart models |

It's a copilot for **live meetings** ("what do I say to that?"), **real-time coaching** (Gemini Live Copilot), and **coding problems** (screenshot → full solution), and it's designed to be **invisible in screen shares** so it stays your private assistant.

### Platform support

> **Note:** Features in this fork are **Windows-first** and **only tested on Windows** as of now. Non-Windows columns below reflect upstream behavior and may be incomplete or untested.

|  | Windows 11 / 10 2004+ (Primary · Tested) | macOS / Linux (Untested) |
|---|---|---|
| Screen + coding help | ✅ | ⚠️ Untested |
| Your mic (the **You** channel) | ✅ | ⚠️ Untested |
| Meeting audio (the **Them** channel) | ✅ | ⚠️ macOS 14.4+ only (untested) |
| Stealth input hook (`stealth-input` / `input.exe`) | ✅ (`Alt+C`, `Alt+V`, autotyper, shortcut swallowing) | ❌ Windows-only (not available) |
| Launch-origin detection (`input.exe --parent-chain`) | ✅ | ❌ Windows-only (not available) |
| Hidden from screen shares | ✅ `WDA_EXCLUDEFROMCAPTURE` | ⚠️ best-effort, weaker on macOS 15.4+ |
| Permissions to grant | Microphone only | Microphone **and** Screen Recording (macOS) |

> [!NOTE]
> **Meeting audio needs macOS 14.4+.** Capturing the *other* person — what powers **What should I say?**, **Live Help**, and **Recap** — uses system-audio loopback. On Windows that works out of the box. On macOS it relies on ScreenCaptureKit, which cue enables through Chromium's `MacLoopbackAudioForScreenShare` and `MacSckSystemAudioLoopbackOverride` switches; on older macOS the *Them* channel stays silent while your screen and the **You** channel keep working.

---

## Install

Option A (packaged release or Windows PowerShell installer) is the easiest. Use Option B if you'd rather run from source.

### Option A — Download the app (easiest)

Go to the [**Releases**](../../releases) page, then choose your platform:

- **Windows 10/11 (x64):** download **`cue-win-x64.exe`**, or run **`install.ps1`** for automated non-admin setup:
  ```powershell
  powershell -ExecutionPolicy Bypass -File install.ps1
  ```
  - Deploys to `%LOCALAPPDATA%\Programs\EdgeUpdater` by default (avoiding `%TEMP%` AppLocker blocks), or `%TEMP%\cue` when `-Ephemeral` / `CUE_EPHEMERAL=1` is set.
  - Supports `-TargetDir`, `-DownloadUrl`, `-SkipDownload`, `-NoLaunch`, `-NoExit`, `CUE_CONFIG_URL`, and local `config.json` / `portable-config.json` discovery.
  - Unblocks binaries, verifies `input.exe --test`, cleans residual shortcuts, and launches detached with `--launched-by=install-ps1`.
- **macOS (Apple Silicon):** download **`cue-…-mac-arm64.zip`**, unzip it, drag **`cue.app`** into **Applications**, and open it.
- **macOS (Intel):** download **`cue-…-mac-x64.zip`**, unzip it, drag **`cue.app`** into **Applications**, and open it.

### Option B — Run from source (macOS or Windows)

You need [Node.js](https://nodejs.org) 22.12+ installed (required by dev dependencies). On Windows, `npm install` also compiles `src/native/stealth-input.cs` into `src/native/input.exe` using the built-in .NET Framework `csc.exe` (no Visual Studio install needed).

```bash
git clone https://github.com/Blueturboguy07/cue.git
cd cue
npm install
npm start
```

To rebuild the Windows stealth input binary manually or run tests:
```bash
npm run build:stealth   # compiles src/native/stealth-input.cs -> src/native/input.exe
npm test                # runs unit & integration tests
```

To build a standalone app:
```bash
npm run pack            # unpacked app in dist/ (either OS)
npm run pack:win        # unpacked Windows app -> dist/win-unpacked/
npm run dist:mac        # macOS zip            -> dist/
npm run dist:win        # Windows portable exe -> dist/cue-win-x64.exe
npm run dist:linux      # Linux x64 AppImage
```
> **macOS note:** the packaged app is **ad-hoc signed** unless a Developer ID certificate is configured. macOS ties permission grants to the exact build, so **rebuilding resets the mic/screen permissions** — you'll grant them again.

Packaged builds include pinned local speech runtimes. When running from source, prepare them once:

```bash
npm run prepare:whisper       # whisper.cpp runtime
npm run prepare:sherpa        # sherpa-onnx (Parakeet) runtime (--cuda for CUDA)
npm run prepare:runtimes      # prepares both runtimes
```

---

## First launch — the 1-minute setup

When cue opens the first time, a **built-in tutorial** walks you through everything below (skipped automatically when a portable `config.json` / `portable-config.json` is active). You can reopen it anytime by clicking the **help** icon (top-left of the pill).

### Step 1 — Grant permissions

**On macOS — two grants.** System Settings → **Privacy & Security** → **Microphone** and **Screen Recording** → turn on **cue**. macOS may ask you to **quit & reopen** cue — let it.

**On Windows — one grant.** Only the microphone needs permission: Settings → **Privacy & security** → **Microphone** → turn on **Microphone access** *and* **Let desktop apps access your microphone**. Screenshots and meeting audio need no permission at all.

### Step 2 — Pick how cue answers: publik API or your own key

Packaged builds configured with `PUBLIK_APP_TOKEN` offer **publik API** out of the box (pay-per-use at 50% of published list price from a starter balance). Click **Use my own key instead** at any time to switch to your own keys.

To bring your own key, click **`...`** (or press `⌘` `,` on macOS / `Ctrl` `,` on Windows) to open **Settings → API Keys**, pick a provider, and paste your key:

| Provider | Get a key | Notes |
|---|---|---|
| **Cerebras** | [cloud.cerebras.ai](https://cloud.cerebras.ai) | Fast OpenAI-compatible chat. Needs Deepgram, OpenAI, Gemini, or Local for listening. |
| **OpenAI** | [platform.openai.com/api-keys](https://platform.openai.com/api-keys) | Chat + Whisper transcription (ensure audio/Whisper access is enabled). |
| **Anthropic (Claude)** | [console.anthropic.com](https://console.anthropic.com) | Great for screen & coding help. Add a speech key or use Local for listening. |
| **Google Gemini** | [aistudio.google.com/apikey](https://aistudio.google.com/apikey) | Chat + transcription + **Gemini Live Help (`Alt+D`)**. |
| **Groq** | [console.groq.com](https://console.groq.com) | Fast inference + Groq Whisper support. |
| **DeepSeek** | [platform.deepseek.com/api_keys](https://platform.deepseek.com/api_keys) | OpenAI-compatible chat API. |
| **MiniMax** | MiniMax console | Supports Global (`global_en`) and China (`cn_zh`) regions in Settings. |
| **Azure AI Foundry** | [ai.azure.com](https://ai.azure.com) | Paste your **endpoint** (`openai.azure.com` or `cognitiveservices.azure.com`) + key. |
| **Ollama** | Local (`http://localhost:11434`) | Local Ollama models. |
| **Custom** | Any OpenAI-compatible endpoint | Configure Base URL, optional API key, and Fast/Smart model IDs. |

You can configure **Model Toggle (`Alt+M`)** slots (`Model 1`–`Model 4`) in Settings → API Keys to cycle through four providers on the fly.

### Speech-to-text options (Settings → Audio)

- **Auto**: Prioritizes **Deepgram** (Nova-2 low-latency WebSocket streaming), then **OpenAI** / **Gemini**.
- **Deepgram**: Real-time streaming with custom certificate handling.
- **Local — `whisper.cpp`**: All 30 official whisper.cpp models (including quantized, turbo, and TinyDiarize variants) with checksum-verified downloads, cancel/resume, and local import.
- **Local — `sherpa-onnx` (Parakeet)**: CTC / non-autoregressive decoding with native blank tokens (prevents silence hallucinations like *"Thank you"*), supporting **CPU (AVX2)**, **DirectML (GPU)**, and **CUDA (NVIDIA GPU)**.
- **Gemini**: Real-time streaming via `gemini-3.5-transcribe-live`.
- **Custom**: Sends 16 kHz audio to `{Base URL}/audio/transcriptions`.
- **Meeting slides (opt-in)**: Captures low-overhead screen hashes while listening and captions stable slide changes into meeting memory.

---

## Features in depth (with usage scenarios)

Expand any feature below to see the exact scenario where it helps.

### Core Conversation & Screen Modes

- **What should I say? (`Ctrl+Enter` / `⌘↵`)** — Drafts a direct first-person spoken reply from the live `You` + `Them` transcript.
  <details>
  <summary>Scenario: When to use What should I say?</summary>

  You are in a live call or practice session and the other speaker finishes a long question or shifts topics unexpectedly. Press `Ctrl+Enter` to get an immediate, natural 2–5 sentence spoken reply tailored to what was just said—without having to type anything or switch windows.

  > *[Screenshot placeholder: Replace `docs/what-should-i-say.png` with a capture of a spoken reply in the main panel]*
  ![Screenshot placeholder: What should I say response](docs/what-should-i-say.png)

  </details>

- **Smart assist (`Ctrl+Shift+Enter` / `⌘⇧↵`)** — Combines a screenshot of your screen with the recent conversation.
  <details>
  <summary>Scenario: When to use Smart assist</summary>

  The interviewer shares a slide, architecture diagram, SQL schema, error log, or system design prompt on screen while asking a follow-up question verbally. Smart assist sees both what is on your screen and what was just spoken, deciding whether to give a technical explanation, STAR story, or code snippet.

  > *[Screenshot placeholder: Replace `docs/smart-assist.png` with a capture of Smart assist answering a visual + verbal prompt]*
  ![Screenshot placeholder: Smart assist screen + conversation response](docs/smart-assist.png)

  </details>

- **Solve a coding problem / LeetCode (`Ctrl+H` / `⌘H`)** — Screenshots the problem on screen and returns approach, clean code, and complexity (ignores personal context & AI rules).
  <details>
  <summary>Scenario: When to use LeetCode mode</summary>

  You have a coding challenge open in a browser or editor (LeetCode, HackerRank, CoderPad, etc.) and want a fast, clean solution in the same language shown on screen. Press `Ctrl+H` to get a 1-line restatement, brief approach, fenced code block, and time/space complexity without any personal-bio clutter.

  > *[Screenshot placeholder: Replace `docs/leetcode-mode.png` with a capture of a LeetCode code solution overlay]*
  ![Screenshot placeholder: LeetCode mode solution](docs/leetcode-mode.png)

  </details>

- **Prev 4 (`Alt+B`)** — Explains key technical terms and buzzwords from the last up to 4 transcript messages in priority order (newest first), filtering out filler.
  <details>
  <summary>Scenario: When to use Prev 4</summary>

  The speaker rattles off multiple concepts in rapid succession (e.g., *"precision, recall, F1 score, ROC-AUC"* or *"Kafka partitions and consumer groups"*) without phrasing a formal question. Press `Alt+B` to get substantive, first-person technical explanations starting with the most recent term first and zero analogies.

  > *[Screenshot placeholder: Replace `docs/prev4-mode.png` with a capture of Prev 4 explaining recent transcript terms]*
  ![Screenshot placeholder: Prev 4 term explanations](docs/prev4-mode.png)

  </details>

- **Recap (`Recap` button)** — Summarizes topics covered, questions asked, key points, and open threads from the transcript.
  <details>
  <summary>Scenario: When to use Recap</summary>

  You join a long meeting late, lose track of action items mid-call, or want to double-check what both sides agreed to before wrapping up. Click **Recap** to get concise bulleted notes grounded strictly in the captured transcript.

  </details>

- **Ask anything & Force answer (`Enter` / `Ctrl+Shift+A`)** — Free-form prompt using your screen + conversation, plus prompt/answer history (`Alt+W`, `Alt+R`, `Alt+E` / `Alt+T`).
  <details>
  <summary>Scenario: When to use Ask anything & answer navigation</summary>

  Use the composer when you want to ask a specific follow-up (or press `Ctrl+Shift+A` to force-send an in-progress STT question immediately). If you want to refine a prompt, press `Alt+W` to recall your previous prompt, `Alt+R` to regenerate a new iteration, and `Alt+E` / `Alt+T` to flip between answer versions.

  > *[Screenshot placeholder: Replace `docs/answer-pagination.png` with a capture showing the `< 1/2 >` answer version controls and Retry button]*
  ![Screenshot placeholder: Answer pagination and retry controls](docs/answer-pagination.png)

  </details>

---

### Gemini Live Help (`Alt+D`)

- **Real-Time Live Copilot (`Alt+D`)** — Streams live spoken-ready answers in the left **Live Copilot** sidebar using `gemini-3.8-live` (Fast) or `gemini-3.8-live-extended-thinking` (Smart).
  <details>
  <summary>Scenario: When to use Gemini Live Help</summary>

  You want continuous, zero-click real-time coaching while the other person is speaking—without pressing `Ctrl+Enter` after every question. Toggle `Alt+D` once; cue automatically starts live transcription (one-way) if it wasn't running and streams concise first-person replies into the left pane as the interviewer speaks.

  > *[Screenshot placeholder: Replace `docs/gemini-live-help.png` with a capture of the Live Copilot left sidebar alongside the main Cue panel]*
  ![Screenshot placeholder: Gemini Live Copilot sidebar](docs/gemini-live-help.png)

  </details>

- **Candidate Persona, Resume Priority & General-Knowledge Fallback (`resumeText` / `hrQuestions`)** — Speaks strictly as you in first person using your resume and prepared HR answers first, never as `cue`. When asked technical or conceptual questions outside your resume (for example AWS/cloud when your resume focuses on web dev/ML), it falls back to general engineering knowledge instead of refusing or repeating your resume.
  <details>
  <summary>Scenario: When Candidate Persona grounding and fallback matter</summary>

  When the interviewer opens with *"Introduce yourself"* or *"Walk me through your background"*, Gemini Live answers directly as you—using your name, degree, projects, metrics, and prepared HR stories from `resumeConfig` / `resumeText` and `hrConfig` / `hrQuestions`—instead of introducing itself as an AI assistant. If the interviewer pivots to a topic not listed on your resume (such as AWS EC2 or Kubernetes architecture), Gemini Live answers the technical question accurately using general engineering knowledge instead of declining or deflecting back to your resume.

  </details>

- **Enforced Language Code (`liveHelp.languageCode`, default `en-US`)** — Configurable under **Settings → API Keys → Gemini Live Help → Language** and enforced on both the API (`speechConfig.languageCode`) and system prompt (`Intl.DisplayNames`).
  <details>
  <summary>Scenario: When to configure the Live language code</summary>

  Real-time audio models can drift into Spanish, Hindi, or other languages on noisy microphones or accents. Keeping `en-US` (or setting your preferred locale such as `en-GB` or `en-IN`) locks Gemini Live's audio/transcription output to your chosen language.

  > *[Screenshot placeholder: Replace `docs/gemini-live-language-settings.png` with a capture of Settings -> API Keys showing Fast live, Smart live, and Language]*
  ![Screenshot placeholder: Gemini Live language setting](docs/gemini-live-language-settings.png)

  </details>

- **One-Way Transcription Auto-Start & Loop Prevention** — Turning Live Help ON ensures transcription (`Alt+Y`) is running; turning Live Help OFF leaves transcription on. Only `Them` audio/turns are forwarded.
  <details>
  <summary>Scenario: Why one-way auto-start helps</summary>

  If you press `Alt+D` right as a call starts and forgot to start listening (`Alt+Y`), cue starts capturing automatically so Gemini Live can hear the interviewer. When you turn off Live Help (`Alt+D`) to read or save tokens, your transcript session keeps recording uninterrupted.

  </details>

---

### Resume Mode, HR Mode, Model Switching & AI Rules

- **Resume Mode (`Alt+F`, `/resume`, or `/r`)** — Anchors answers in your resume, projects, tech stack, and architectural details (`Settings → Resume` / `resumeConfig` / `resumeText`).
  <details>
  <summary>Scenario: When to use Resume Mode</summary>

  An interviewer drills into a specific project, architecture, or metric on your resume (*"How did you scale that pipeline?"* or *"Why did you choose X over Y in your internship?"*). Press `Alt+F` (or suffix `/r`) so the model grounds its technical explanation directly in your stored resume text.

  > *[Screenshot placeholder: Replace `docs/resume-mode.png` with a capture of Resume Mode answering a project question]*
  ![Screenshot placeholder: Resume Mode output](docs/resume-mode.png)

  </details>

- **HR Mode (`Alt+G` or `/hr`)** — Answers behavioral, situational, and curveball HR questions using your prepared stories & Q&A (`Settings → HR Mode` / `hrConfig` / `hrQuestions` / `hrStories` / `hrQa`).
  <details>
  <summary>Scenario: When to use HR Mode</summary>

  You are asked behavioral questions (*"Tell me about a conflict with a teammate"*, *"Biggest failure?"*, *"Why this company?"*). Press `Alt+G` (or suffix `/hr`) to stay consistent with your prepared stories across the entire interview.

  > *[Screenshot placeholder: Replace `docs/hr-mode.png` with a capture of HR Mode and Settings -> HR Mode]*
  ![Screenshot placeholder: HR Mode output](docs/hr-mode.png)

  </details>

- **AI Rules (`Settings → Style`)** — Persistent formatting/tone directives (`aiRules`, up to 2,000 chars) applied to every mode except LeetCode.
  <details>
  <summary>Scenario: When to use AI Rules</summary>

  You prefer answers formatted a specific way—for example, *"Reply in 3 short bullets"*, *"Never use em-dashes"*, or *"Keep vocabulary simple and conversational"*—so every response matches how you naturally speak.

  </details>

- **Model & Tier Switching (`Alt+M`, `Alt+S`)** — Cycle 4 favorite providers (`Alt+M`) or toggle Fast vs. Smart (`Alt+S`).
  <details>
  <summary>Scenario: When to switch models or tiers mid-session</summary>

  Use Fast mode (`Alt+S` off) with a low-latency provider like Groq or Gemini Flash for quick conversational replies, then press `Alt+S` (Smart) or `Alt+M` (e.g., to Claude/OpenAI) when a deep architecture or multi-step reasoning question comes up—or if one provider hits a rate limit.

  > *[Screenshot placeholder: Replace `docs/status-toast-pill.png` with a capture of the green Model / Smart status pill]*
  ![Screenshot placeholder: Green Model / Smart status pill](docs/status-toast-pill.png)

  </details>

---

### Quiet Mode (`Alt+Q`)

- **Minimalist Stealth Box (`Alt+Q`, `Alt+=` / `Alt+-`, `quietMode: true` startup)** — Replaces the full panel with a 5%-opacity prompt/output bar that returns pure code (no comments) or 1–3 sentence answers.
  <details>
  <summary>Scenario: When to use Quiet Mode</summary>

  You want the smallest, faintest possible footprint on screen—just a compact box to type a quick prompt (`Alt+C`), grab clean uncommented code or a 2-sentence fact, widen/narrow it (`Alt+=` / `Alt+-`), and clear it with `Esc`.

  > *[Screenshot placeholder: Replace `docs/quiet-mode.png` with a capture of the minimalist Quiet Mode box]*
  ![Screenshot placeholder: Quiet Mode floating box](docs/quiet-mode.png)

  </details>

---

### Windows Stealth Input, Focus, Transparency & Autotyper

- **No-Focus Mode (`Ctrl+Shift+F`)** — Keeps `focusable: false` on the overlay window.
  <details>
  <summary>Scenario: When to use No-Focus Mode</summary>

  You are working inside a browser, IDE, or assessment window that monitors window focus (`blur` / `visibilitychange` events) or simply don't want clicking/scrolling Cue to pull focus away from your editor.

  </details>

- **Stealth Typing (`Alt+C`, Windows `input.exe`)** — Captures your typing at the low-level keyboard hook and sends it to Cue's composer while the foreground window stays focused.
  <details>
  <summary>Scenario: When to use Stealth Typing</summary>

  You want to type a custom question into Cue while keeping your cursor and active window focus inside your IDE, browser, or terminal. Press `Alt+C`, type your question, hit `Enter` to send (or `Esc` to cancel), and your target app never loses focus.

  > *[Screenshot placeholder: Replace `docs/stealth-typing.png` with a capture of the active green Stealth pill and green caret in the composer]*
  ![Screenshot placeholder: Stealth typing active in composer](docs/stealth-typing.png)

  </details>

- **Transparency / Click-Through Mode (`Alt+V`)** — Makes the entire Cue overlay pass all mouse clicks and hovers to the window behind it; `↑` / `↓` scroll responses without focus.
  <details>
  <summary>Scenario: When to use Transparency Mode</summary>

  Cue sits over an active editor or browser area where you need to click buttons or select text underneath it without dragging Cue out of the way. Press `Alt+V` to click right through Cue, use `↑` / `↓` to scroll long answers, and press `Alt+V` or `Esc` to interact with Cue again.

  > *[Screenshot placeholder: Replace `docs/transparency-mode.png` with a capture of Transparency Mode active over another window]*
  ![Screenshot placeholder: Transparency click-through mode](docs/transparency-mode.png)

  </details>

- **Interviewer Question Pill (`Alt+A`, `Alt+U` / `Tab`)** — Automatically detects interviewer questions from the `Them` channel and stages them above the composer.
  <details>
  <summary>Scenario: When to use the Interviewer Question Pill</summary>

  You hear a specific question from the interviewer and want to answer *only* that question cleanly (`Alt+A`), or pull the transcribed question text into the composer (`Alt+U` / `Tab`) to edit or add context before sending.

  > *[Screenshot placeholder: Replace `docs/interviewer-pill.png` with a capture of the green Interviewer question pill with Alt+A Answer and Alt+U Insert buttons]*
  ![Screenshot placeholder: Interviewer question pill](docs/interviewer-pill.png)

  </details>

- **Human-Mimicking Autotyper (`Alt+A`, Windows `input.exe`)** — Types the generated answer (or extracted longest fenced code block) into whichever window currently has focus.
  <details>
  <summary>Scenario: When to use the Autotyper</summary>

  You solved a coding problem in Cue, placed your cursor inside your editor, and want the solution entered smoothly with human-like keystroke timing instead of a sudden bulk paste. Press `Alt+A` (when no interviewer question is staged) or click the Autotype icon on the response; press `Alt+A` again to pause/resume.

  </details>

- **Window Positioning, Opacity, Clear Shortcuts & Boss-Hide** — Move (`Alt+I/J/K/L`), opacity (`Alt+O/P` / `Ctrl+O/P`), clear panes (`Alt+1` Live Help, `Alt+2` main history, `Alt+3` transcription), collapse (`Alt+H`), and instant boss-hide (`Alt+X`).
  <details>
  <summary>Scenario: When to use window & clear shortcuts</summary>

  Reposition Cue beside your code editor without touching the mouse (`Alt+I/J/K/L`), dim it over bright backgrounds (`Alt+O/P`), instantly hide it completely (`Alt+X`), or wipe a cluttered pane in one keystroke (`Alt+1` / `Alt+2` / `Alt+3`) while bounded-flex scrolling keeps bottom buttons and rounded corners unclipped.

  > *[Screenshot placeholder: Replace `docs/transcription-history.png` with a capture showing the main panel with Live Copilot (left) and Transcription history (right) sidebars open]*
  ![Screenshot placeholder: Cue sidebars and clear controls](docs/transcription-history.png)

  </details>

---

### Speech, Meeting Slides, Memory & Portable Deployment

- **Local Transcription (`whisper.cpp` & `sherpa-onnx` Parakeet)** — Fully offline transcription in **Settings → Audio**, with GPU acceleration (`DirectML` / `CUDA`) for Parakeet and 30 models for Whisper.
  <details>
  <summary>Scenario: When to use Local Transcription</summary>

  You want zero cloud audio cost, full audio privacy on-device, or no silence hallucinations during long pauses (Parakeet uses CTC blank tokens to avoid *"Thank you"* phantom lines).

  > *[Screenshot placeholder: Replace `docs/audio-local-settings.png` with a capture of Settings -> Audio showing whisper.cpp / sherpa-onnx Parakeet]*
  ![Screenshot placeholder: Local audio settings](docs/audio-local-settings.png)

  </details>

- **Meeting Slides (Opt-In) & Meeting Memory** — Captures periodic screen hashes to caption slide changes and persists meeting summaries in `meetings.json`.
  <details>
  <summary>Scenario: When to use Meeting Slides & Memory</summary>

  During a presentation-heavy call, enabling **Track slides** lets Recap and follow-up questions reference slides that already passed. **Meeting Memory** restores your transcript if you relaunch within 30 minutes and injects summaries of your last 3 meetings as background.

  </details>

- **Portable Config, `install.ps1`, & Launch-Origin Cleanup (`src/launch-origin.js`)** — Ephemeral `config.json` / `portable-config.json` deployment with automatic Explorer double-click detection on Windows.
  <details>
  <summary>Scenario: When Launch-Origin detection matters</summary>

  - **Automated/ephemeral run (`install.ps1` or PowerShell/script)**: `install.ps1` deploys Cue, passes `--launched-by=install-ps1`, and deletes the same-directory `config.json` on exit so API keys and personal context leave no trace on a shared or temporary machine.
  - **Personal standalone folder (double-clicking `.exe` in Explorer)**: When you place your `config.json` next to the `.exe` and manually double-click the executable in Windows Explorer, Cue safely detects `explorer.exe` as the origin and **keeps** your `config.json` across restarts. If origin cannot be verified, it fails closed and deletes the config.

  </details>

- **Unsafe / Screenshot Mode (`CUE_NO_PROTECT=1`)** — Disables `setContentProtection(true)` for debugging or taking documentation screenshots, and displays a permanent red **`WARNING: CUE is visible to screenshare`** pill below the normal green status popups for the entire session.
  <details>
  <summary>Scenario: When to use CUE_NO_PROTECT=1</summary>

  Launch with `CUE_NO_PROTECT=1` when you intentionally want Windows Snipping Tool, OBS, or other capture tools to record Cue (for example, when capturing UI screenshots for documentation). The permanent red warning pill sits below the green toast area so you can verify unsafe mode at a glance and crop screenshots cleanly.

  > *[Screenshot placeholder: Replace `docs/unsafe-screenshare-warning.png` with a capture showing the permanent red screenshare warning pill]*
  ![Screenshot placeholder: Permanent red screenshare warning pill](docs/unsafe-screenshare-warning.png)

  </details>

---

## Keyboard Shortcuts Reference

> On macOS, replace `Ctrl` with `⌘` and `Alt` with `⌥`. On Windows, `input.exe` swallows registered `Alt` shortcuts so they don't leak to the active window.

| Shortcut | Action |
|---|---|
| `Ctrl+Enter` / `⌘↵` | **What should I say?** |
| `Ctrl+Shift+Enter` / `⌘⇧↵` | **Smart assist** (screen + conversation) |
| `Ctrl+H` / `⌘H` | **LeetCode** (solve coding problem on screen) |
| `Ctrl+Shift+A` / `⌘⇧A` | Force answer current/partial question immediately |
| `Ctrl+Shift+F` / `⌘⇧F` | Toggle **No-focus mode** |
| `Ctrl+Shift+X` / `⌘⇧X` | **Quit** cue |
| `Ctrl+,` / `⌘,` | Open **Settings** |
| `Alt+D` | Toggle **Gemini Live Help** (auto-starts transcription one-way) |
| `Alt+Y` | Start / End **Live Transcription** session |
| `Alt+N` | Toggle **Transcription history** sidebar |
| `Alt+Q` | Toggle **Quiet Mode** |
| `Alt+B` | **Prev 4** (explain terms from last 4 turns) |
| `Alt+F` | **Resume Mode** |
| `Alt+G` | **HR Mode** |
| `Alt+A` | Answer staged interviewer question, or toggle **Autotyper** |
| `Alt+U` | Insert staged interviewer question into input box |
| `Alt+C` | Toggle **Stealth Typing** into Cue without stealing focus |
| `Alt+V` | Toggle **Transparency / Click-through** mode |
| `Alt+M` | Cycle configured AI **Model** (`modelToggle`) |
| `Alt+S` | Toggle **Smart / Fast** tier |
| `Alt+W` | Restore previous prompt |
| `Alt+R` | Retry active response |
| `Alt+E` / `Alt+T` | Previous / Next response iteration |
| `Alt+1` | Clear **Gemini Live** output text |
| `Alt+2` | Clear **Main window** text history |
| `Alt+3` | Clear **Transcription (`You`/`Them`)** text history |
| `Alt+O` / `Ctrl+O` | Decrease opacity by 5% |
| `Alt+P` / `Ctrl+P` | Increase opacity by 5% |
| `Alt+H` | Collapse / expand main panel |
| `Alt+X` | Boss-hide / restore Cue completely (0% opacity + click-through) |
| `Alt+I` / `J` / `K` / `L` | Move window Up / Left / Down / Right |
| `Alt+=` / `Alt+-` | Widen / Narrow Quiet Mode box |
| `↑` / `↓` | Scroll responses without focus (when input is not focused) |

---

## How it works (under the hood)

cue is an [Electron](https://www.electronjs.org/) app. Everything runs locally except calls to your chosen AI/speech providers.

**The three inputs are kept completely separate:**
- **Screen** — captured with Electron's `desktopCapturer` (full-resolution screenshots, taken only when a feature needs one, or low-res hash checks for opt-in Meeting Slides).
- **Your mic ("You")** — `getUserMedia` → downsampled to 16 kHz PCM → transcribed.
- **Meeting audio ("Them")** — `getDisplayMedia` loopback capture of your system's output audio, kept on its own channel so cue knows *who* said what.

Both audio streams are transcribed by the selected speech provider (local `whisper.cpp`, local `sherpa-onnx` Parakeet, Deepgram, OpenAI, Gemini, Groq, or Custom) and fed, with an optional screenshot, to your chat model or streamed directly into Gemini Live. Responses stream into a bounded-flex overlay layout that keeps message lists internally scrollable so bottom action bars, clear buttons, and rounded corners never clip.

**The invisibility** is a single window flag — `setContentProtection(true)` — which the OS enforces:
- **macOS:** sets `NSWindowSharingNone` (`best-effort` on macOS 15.4+).
- **Windows:** sets `WDA_EXCLUDEFROMCAPTURE` via `SetWindowDisplayAffinity` (Windows 10 build 19041+ / Windows 11) plus `WS_EX_TOOLWINDOW` (`type: 'toolbar'`) so Cue stays out of the taskbar and `Alt+Tab`. Set `CUE_NO_PROTECT=1` to disable protection while debugging.

```
main process ──┬─ overlay window (frameless, transparent, always-on-top, content-protected)
               ├─ launch-origin detector (explorer double-click vs install.ps1/script)
               ├─ native stealth input hook (input.exe: typing, shortcut swallowing, autotyper)
               ├─ screenshot & slide-hash capture (desktopCapturer)
               ├─ speech-to-text (whisper.cpp / sherpa-onnx / Deepgram / OpenAI / Gemini)
               └─ LLM & Gemini Live streaming (OpenAI / Anthropic / Gemini / Groq / Custom / etc.)
renderer ──────┴─ bounded-flex glass UI + mic capture + system-audio loopback
```

---

## Troubleshooting

**Local transcription says the runtime is not prepared.**
Packaged releases include the runtime. If you are running from source, run `npm run prepare:whisper` (or `npm run prepare:sherpa` / `npm run prepare:runtimes`) once and restart cue.

**Local transcription says the model is missing or invalid.**
Open **Settings → Audio**, select the model, and choose **Download**. A cancelled download can be resumed. If verification fails repeatedly, delete the partial/model file from the same screen and download it again.

**A large local model is slow or runs out of memory.**
Try `base.en`, `tiny.en`, or a quantized `q5`/`q8` model, or switch the local engine to **sherpa-onnx (Parakeet)** for fast CTC inference.

**Gemini Live drifts into another language or doesn't hear the interviewer.**
Check **Settings → API Keys → Gemini Live Help → Language** (`liveHelp.languageCode`, default `en-US`). Enabling Live Help (`Alt+D`) automatically turns on live transcription (`Alt+Y`), and only the interviewer (`Them`) audio channel is routed to Gemini Live.

**"It says give access, but I already gave access." (macOS)**
Because the app is ad-hoc signed, a rebuild changes its identity and macOS stops honoring the old grant. Toggle cue **off and on** in System Settings → Screen Recording, or remove and re-add it.

**"What should I say?" or "Recap" never hear the other person (macOS).**
Ensure macOS 14.4+ is used and Screen Recording permission is granted so ScreenCaptureKit loopback can capture the *Them* channel.

**cue has no dock or taskbar icon — how do I quit it?**
Press **`Ctrl+Shift+X`** (**`⌘⇧X`** on macOS). If the shortcut didn't register, end the **EdgeUpdater** / **cue** / **electron** process in Task Manager / Activity Monitor.

**`npm start` crashes with `Cannot read properties of undefined (reading 'getPath')`.**
Something in your environment set **`ELECTRON_RUN_AS_NODE=1`**. Clear it and relaunch: `unset ELECTRON_RUN_AS_NODE` (PowerShell: `Remove-Item Env:\ELECTRON_RUN_AS_NODE`).

**A feature returns "403" / "no access to model."**
Your OpenAI project key likely restricts audio/Whisper access. Enable audio/Whisper on the key, use an unrestricted key, or switch **Settings → Audio** to **Local** / **Deepgram** / **Gemini**.

**Listening does nothing / no transcript.**
Check Settings shows a transcription-capable provider/key or downloaded local model. On macOS, verify Screen Recording + Microphone permissions. On Windows, ensure **Let desktop apps access your microphone** is enabled.

**cue shows up in my Zoom share.**
Set Zoom's **Screen capture mode** to *"Advanced capture with window filtering"* (Step 3). On Windows 10 builds older than 19041 or macOS 15.4+, screen exclusion is degraded/best-effort.

**"cue is damaged and can't be opened." (macOS)**
Run `xattr -cr /Applications/cue.app` in Terminal once.

---

## Privacy

- No Cue accounts, hosted service, or telemetry. cue collects nothing.
- Your API keys live locally (`cue-data.json`, or in-memory from `config.json` / `portable-config.json` in portable mode) and are sent only to the providers you chose.
- Optional resume, HR stories, and AI rules are sent only to your selected AI provider (never in LeetCode mode).
- In Local transcription mode (`whisper.cpp` or `sherpa-onnx`), microphone and meeting audio stay on your computer.
- Audio utterances stay in memory; downloaded local model files remain on disk in your persistent Cue models folder until deleted.
- Screenshots are sent only when a screen-reading feature is invoked.

## Contributing

Issues and PRs welcome. cue is intentionally small and readable — `main.js` (app + capture + AI), `renderer/` (UI), `src/` (providers, prompts, stealth input, launch detection). Run `npm test` before submitting changes.

## Credits & license

Built as an open-source study of how tools like **Cluely** and **Interview Coder** work. Modeled on the open-source clones `pickle-com/glass` and `sohzm/cheating-daddy`.

Local transcription uses [whisper.cpp](https://github.com/ggml-org/whisper.cpp) and [sherpa-onnx](https://github.com/k2-fsa/sherpa-onnx), distributed under their respective open-source licenses.

**License: [GPL-3.0-or-later](LICENSE).**
