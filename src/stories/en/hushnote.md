---
lead: It listens to a meeting and leaves the notes in a Markdown file. Recording and transcribing happen on your computer, and so does the summary unless you pick another service.
facts: Since November 17, 2026. My own project, written in Rust, for Linux. It’s at version 0.2.4.
---

## I made it for myself

I wanted to record my classes and my calls and keep the notes. That’s what I use it for, at school and day to day.

Most transcribers send the audio to a server and send a summary back. But transcribing isn’t such heavy work: a light model can do it on your computer. By default, Hushnote does all three things there: recording, transcribing and summarizing. It asks for no account. Each meeting ends up as a `.md` file in `~/Documents/Hushnote`, which any editor can open.

## How it works

The audio is recorded with `pw-record`, from PipeWire, in two separate tracks: the microphone (“You”) and the system audio (“Them”). That’s how the transcript says who spoke.

Each track is cut into phrases while the meeting goes on:

```rust
const PAUSE: usize = (RATE as usize) * 700 / 1000;
const MAX_CHUNK: usize = (RATE as usize) * 20;
```

A phrase closes after 700 milliseconds of pause, or at 20 seconds. Before it’s transcribed, a voice detector (Silero) checks that there is speech. Without it, the speech model tends to invent text for silence: “Thank you.”, “Gracias.”. With 30 seconds of fan noise, transcription took 0.3 seconds instead of 1.9, because the model never ran.

Transcription uses Parakeet v3 for Spanish and Parakeet Unified English for English, with the same engine and the same models as Hex. Each model is about 740 MB. The summary is written by a local model in Ollama, `qwen3:4b-instruct-2507-q4_K_M`, 2.5 GB. It comes out in four sections: key points, decisions, action items and open questions.

## What does go to the internet

- The model download, once, from Hugging Face, with each file’s sha256 checked.
- A check for a new version on GitHub, once a day. It can be turned off; if it fails, it says nothing and the app carries on.
- The summary with Claude, Codex or OpenCode, only if the user picks one. It’s for people who don’t want to use the local model: Claude and Codex use the subscription they already have, and OpenCode has free models. Those three receive the transcript, as the interface says, and also the notes the user wrote.

With the local model, which is the default, the audio, the transcript, the notes and the summary don’t leave.

## It guessed the language wrong

Parakeet v3 chooses the language by itself and can’t be told which one. On short, isolated phrases it sometimes wrote “Sì, claro” or heard “lo vemos Mayara”.

Now each phrase gets up to 5 seconds of what the same person said before it, and only the words that come after are kept. If letters that neither Spanish nor English use still come out, it retries with 15 seconds. It costs about 0.25 seconds more per phrase and fixed every slip I had seen without context.

I tried other models that do accept a language: with Spanish and English tech words they did worse, or were too slow on the processor.

## Not losing the notes

While recording, it saves every 15 seconds. A crash loses at most that, plus the phrase being spoken and whatever is queued.

On December 8 I fixed several data losses. Because a note is a normal file, another program can edit it while the app is open. Now, on save, the app compares the file with what it last read and merges field by field. If both changed the same field, it keeps the other version in a `(conflict).md` file. It writes to a temporary file and renames it:

```rust
let tmp = self.file.with_extension("md.tmp");
std::fs::write(&tmp, &md)?;
std::fs::rename(&tmp, &self.file)?;
```

A new summary replaces the stored one only when it’s complete, and closing the window waits for the transcript to finish.

Two more bugs. On November 17: when recording stopped, a child process could keep the pipe open and the transcript never finished; now the whole process group is killed. On the 26th: in a class with no keyboard or mouse the screen locked, and Hyprland ignores logind’s inhibitors; now it holds Wayland’s `idle-inhibit` protocol while recording.

## From meetings to classes

On November 22 I added class mode: notes organized by topic, review flashcards, export to Anki, notebooks per subject and a chat to ask your notes. Seven versions came out between November 17 and 26, from 0.1.0 to 0.2.4.

## What it doesn’t do

- It doesn’t tell people apart by name: only “You” and “Them”.
- It doesn’t import audio files from the interface. From the command line it does: `hushnote transcribe file.wav`, WAV only.
- Only Spanish and English, only Linux x86-64 with AVX2 and PipeWire.
- No tray icon and no global shortcut to start recording.
- It has 139 tests; 8 are marked to run by hand only.
