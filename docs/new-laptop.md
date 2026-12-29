# Moving to the new laptop

For the user and the session that does it with them (#117). An ASUS ProArt P16 with an RTX 5080 (16 GB) and 64 GB of memory, Windows 11. The project, Claude Code and later the crew (`docs/crew.md`) live in WSL2, which is a Linux inside Windows. The old MacBook stays as it is until step 6 has passed, so there is always one place where everything works.

Each step ends with **Right when**. If that does not hold, stop there and find out why, instead of going on.

**Who does it:** *You* is what only the user can do: installing on Windows, passwords, logins. *Claude* is what the session does, from step 4 on inside WSL2.

| Step | You | Claude |
| --- | --- | --- |
| 1 Pack on the MacBook | plug in a drive | copies and counts |
| 2 Windows | about 30 minutes | |
| 3 WSL2 | about 15 minutes and a restart | |
| 4 Unpack | log in twice | the rest |
| 5 Chrome and the phone | install two programs | the rest |
| 6 The first whole check | connect the phone | runs it |
| 7 The model | start the download early, 32 GB | measures |
| 8 The locks | set and keep the password | builds and tests them |

## 1. Pack on the MacBook

What git does not have:

| What | Size | Why |
| --- | --- | --- |
| All of git in one file: `git bundle create pune.bundle --all` | 0.4 GB | also has the commits and branches that were never pushed |
| `data/models/` | 580 MB | the models that vehicles, people and signs are built from |
| `data/areas/`, `data/raw/heights.bin` | 245 MB | map data as it was downloaded. New downloads could give other houses |
| `data/lyrics/` | 430 MB | the whole takes of the songs |
| `data/teaser/` | 21 GB | shots and films. Can follow later |
| `data/phone-reports.jsonl` | small | measured frame times |
| `.cert/` | small | the certificate for the phone over Wi-Fi |
| `.tools/waiting/` | small | a change that waits for its turn (#76) |
| Claude's memory: the folder `memory` of this project under `~/.claude/projects/` | small | what Claude knows about the user. Private, never into git |

Not needed: `node_modules/`, `dist/`, `release/`, `data/check/`, and the programs in `.tools/`, which are for the Mac. Copied along, the `adb` in there would even be taken first.

A drive formatted as exFAT works on both. It forgets which files are programs, which does not matter for these.

**Packed on 29 December 2026 onto the user's phone,** in `Download/Pune-Underground`, as archives, because thousands of single files take hours over USB into Windows. Copy the folder onto the new laptop, then in WSL2, where `$P` is that folder:

```bash
(cd "$P" && sha256sum -c SHA256SUMS.txt)      # every line must say OK
git clone "$P/pune.bundle" pune-underground   # or clone from GitHub, which has the same main
cd pune-underground
git remote set-url origin https://github.com/Rohan-Hirekerur/Pune-Underground.git
tar xf "$P/pune-data.tar"
```

`pune-data.tar` holds everything of the table but git, the memory and most of `data/teaser/`: of that only sound and timing (`.wav`, `.json`, `.f32`). The videos and shots of the teasers, 21 GB, stay on the MacBook for now (user, 29 Dec 2026), so cutting the second teaser again needs them from there first. `claude-memory.tar` is the folder `memory` for step 8 of part 4.

**Right when** `git bundle verify pune.bundle` says that it is complete, and number and size of the files on the drive are the same as on the MacBook.

## 2. Windows

1. Let Windows and the ASUS and NVIDIA drivers update, until nothing is left to update.
2. Set up **Windows Hello** (face or finger, and a PIN). Rules of the crew are confirmed with it later.
3. In the MyASUS or ProArt app: performance mode when plugged in, and a limit for the battery if it is plugged in most of the time.
4. Keep 100 GB free: about 25 for the project, 32 for the model, the rest for films.

**Right when** `nvidia-smi` in a terminal shows the RTX 5080 with about 16 GB.

## 3. WSL2

1. In a terminal as administrator: `wsl --install`, then restart. It asks for a name and a **password. That one is yours alone.** It opens everything later, so Claude must never see it: do not type it while Claude can read the terminal, and do not write it down in the project.
2. A file `.wslconfig` in your Windows user folder:

   ```ini
   [wsl2]
   networkingMode=mirrored
   memory=28GB
   ```

   `mirrored` lets both sides reach each other's programs at `localhost`. The limit leaves enough memory for the model, which runs on the Windows side.
3. `wsl --shutdown`, and open Ubuntu again. Without it the file is not read, and `wslinfo --networking-mode` says `nat` instead of `mirrored`.
4. `sudo apt update && sudo apt install -y git ffmpeg unzip curl build-essential python3 bubblewrap`

**Right when** `wsl -l -v` shows version 2, and `free -g` in Ubuntu shows about 28 GB.

## 4. Unpack

1. The project belongs into the Linux part, `~/pune-underground`, never under `/mnt/c`: there every file access goes through Windows, and tests and builds become many times slower. The path has no space in it any more, which is one trap less.
2. `git clone pune.bundle ~/pune-underground`, then `git remote set-url origin` to the address on GitHub, and `git fetch`.
3. Copy the folders of step 1 to the same places. Take the drive out only after counting them again.
4. Node 26 through [nvm](https://github.com/nvm-sh/nvm), without `sudo`, then `npm ci`. That also switches on the hook that refuses unchecked commits.
5. `gh` for Linux into `.tools/gh/`, then log in as `tools/board.mjs` says.
6. `uv`, for the few tools in Python.
7. VS Code on Windows with its WSL extension, Claude Code inside WSL2, log in.
8. Claude's memory: start Claude once in the new folder, so that its folder under `~/.claude/projects/` exists. Its name is made from the path, so it is another one than before. Put `memory/` into it. In `~/.claude/settings.json`: `"autoCompactWindow": 200000`.

**Right when** `git status` is clean, `git log -1` shows the last commit of the MacBook, `npm run board` lists the cards, `npm run check -- --no-phone` passes, and Claude knows without being told which name the game has and why.

## 5. Chrome and the phone

Both stay on Windows, because there they reach the graphics card and the USB port. The tools find them through `tools/programs.mjs`.

1. Chrome for the tools, with a folder of its own. Chrome opens this door only for a separate folder:

   ```
   chrome.exe --remote-debugging-port=9334 --user-data-dir=C:\pune-chrome --headless=new --mute-audio --enable-unsafe-webgpu --ignore-gpu-blocklist --force_high_performance_gpu
   ```

   Not port 9333, which the phone tools use. Without `--headless=new` one can watch it. A Chrome that runs already takes no switches from the tools, so all of them stand here. In WSL2: `export CHROME_AT=http://127.0.0.1:9334`
2. Google's platform tools on Windows, then `adb start-server`. The same version of `adb` in WSL2, or the two throw each other out. In WSL2: `export ADB_SERVER_SOCKET=tcp:127.0.0.1:5037`
   On the laptop they are in `C:\platform-tools` and in `.tools/platform-tools/`, both 37.0.3. Both `export` lines stand in `~/.bashrc`.
3. Connect the phone, tap Allow.
4. After each restart of Windows, Chrome (1) and the `adb` server (2) have to be started again.

**Right when** `curl -s 127.0.0.1:9334/json/version` in WSL2 names Chrome, `adb devices` in WSL2 shows the phone, `node tools/drive.mjs` says ok, and a picture of the game in that Chrome looks right.

**Which graphics card Chrome uses:** the laptop has two. Without `--force_high_performance_gpu` Chrome draws on the AMD graphics of the processor, with it on the RTX 5080. On battery the RTX was switched off, Windows no longer listed it, and no switch helped (29 Dec 2026): plug in first, then start the Chrome of the tools. The game runs on both, but films and measurements need the RTX.

**If Chrome cannot be reached,** first look whether `networkingMode=mirrored` is in force (`wslinfo --networking-mode`), then at the Windows firewall.

## 6. The first whole check

1. `npm run check` with the phone connected. It compares speed with the numbers from before.
2. `npm run preview`, and drive a round on the laptop.
3. One shot of the teaser in 4K, as the notes in `tools/teaser/` say, and compare it with the same one in `data/teaser/`. The films stayed on the MacBook, but `public/site/` has stills from them (`STILLS` in `tools/site/pictures.mjs`).
4. Time a few heavy jobs, such as the build, all tests and the light of one area, and write them into `docs/history.md` next to those of the MacBook.

**Right when** the check passes and the shot shows the same picture. From now on work happens here. The MacBook keeps its copy for two more weeks, then ask the user.

## 7. The model

Runs on Windows, so that it can use all the memory. What is known about it stands in `docs/crew.md` under Models.

1. A release of [llama.cpp](https://github.com/ggml-org/llama.cpp/releases) for Windows with CUDA, b12969 or newer.
2. Qwen4-35B-A3B from Unsloth as `UD-IQ4_XS`, 32 GB. Write down the SHA-256 of the file.
3. Start `llama-server` on `127.0.0.1` only.
4. Measure for 30 minutes at full load: speed of reading and writing, temperature, noise, and whether the speed holds. Once with the game running at the same time.

**Right when** it still writes at least 40 tokens a second after 30 minutes. Below that we talk about a smaller model before anything is built on it.

Then the exam: `tools/crew/exam.json`, twelve tasks from our own history, for this model and for Haiku.

## 8. The locks

Only now, because they make everything above harder to set up. What they are for stands in `docs/crew.md` under Accounts and locks.

1. Accounts in Ubuntu: yours with the password from step 3, `session` for Claude, `guard`, `crew`. Only yours may use `sudo`. The project moves to `session`.
2. In `/etc/wsl.conf`, then `wsl --shutdown`:

   ```ini
   [user]
   default=session
   [interop]
   enabled=false
   appendWindowsPath=false
   [automount]
   enabled=false
   ```

3. **Chrome for the tools gets a Windows account of its own,** a standard user without rights. Whoever steers Chrome through its door can also let it save files, wherever that Windows user may write. With your account that includes the folder of programs that start by themselves.
4. The same for `llama-server`, if it can be done without trouble.
5. Claude Code's managed settings in `/etc/claude-code/`, owned by root.

**Right when** all of step 5 still works, VS Code and Claude Code still open the project, and the break-in test of `docs/crew.md` fails at every attempt.

**If VS Code no longer connects** with these switches off: the extension Remote - SSH with an SSH server inside WSL2, on `localhost`. It needs neither of them. If that does not work either, the guard moves to the Windows side.
