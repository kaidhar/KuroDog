# KuroDog

A desktop dog that sits on top of your windows and types along with your keyboard.

KuroDog is a transparent, always-on-top desktop pet. Indy, an Indian street dog, sits at his own little keyboard in the corner of your screen and hits the same keys you press. He follows your mouse, shuts his eyes while you type a password, pants when you type fast, and naps when you stop.

![Indy at his keyboard](docs/screenshots/kurodog.png)

## Meet Indy

Indy is an Indie, the street dog you see all over India: golden-fawn coat, white chest and socks, ears that fold at the tips, a tail that curls.

What he does:

- **Types with you.** Every key you press, his paw hits the same key on his keyboard.
- **Uses the mouse.** When you move your mouse, he shuffles over and puts a paw on his.
- **Looks away from passwords.** When you type into a password box, he shuts his eyes and the keyboard hides your keys.
- **Has moods.** He pants when you type fast, tilts his head when you hit Enter, melts when you scratch his chin, wags, yawns, and falls asleep when you stop. Shake the window and he gets dizzy.
- **Dresses up.** Collar colours and a gaming headset.

![Typing, and on a password](docs/screenshots/typing-and-password.png)

## Download

**Windows 10 / 11 (x64):** get `KuroDog_5.2.0_x64-setup.exe` from [Releases](https://github.com/kaidhar/KuroDog/releases/latest) and run it.

The installer isn't code-signed, so Windows SmartScreen shows "Windows protected your PC". Click **More info**, then **Run anyway**. The full source is in this repo.

**macOS and Linux:** no prebuilt packages yet. KuroCat, which KuroDog is built on, runs on both, so you can build KuroDog from source (below), but these builds haven't been tested.

Only download KuroDog from this repo's Releases page.

## Privacy

- To mirror your typing, the app reads your keyboard and mouse on your computer.
- The password guard comes from KuroCat: it detects password fields on Windows and macOS and stops forwarding those keys to the dog's keyboard.
- The only internet address in the app's code is this repo's GitHub releases, for the update check. The local MCP server (port 27440) and the OBS source (port 27441) are off until you switch them on.

## How Indy was made

- **Look:** concept art made with Krea 2 (Krea 2 Community License).
- **3D model:** made from four views of that art with Pixal3D (MIT, Tencent), running locally. The head was generated separately at higher detail and joined to the body.
- **Finishing:** rigged and finished in Blender: a skeleton with two-part ears, eyelids, jaw and a two-joint tongue.
- **Behaviour:** KuroCat's behaviour engine drives the model's bones.

## Build from source

Requirements: Node.js 20+ and npm, Rust (stable) with Cargo, and the [Tauri v2 prerequisites](https://v2.tauri.app/start/prerequisites/) for your OS (on Windows: Microsoft C++ Build Tools and WebView2).

```bash
git clone https://github.com/kaidhar/KuroDog.git
cd KuroDog
npm ci

npm run tauri:dev     # run the app in development mode
npm run tauri:build   # build an installer (Windows: src-tauri/target/release/bundle/nsis/)
```

Other useful scripts:

- `npm run build` type-checks and builds the web front end.
- `npm run dev`, then open `http://localhost:1420/preview.html?pet=indie&mode=3d` to see Indy in the browser without Tauri.

KuroDog keeps its settings in its own folder (`%APPDATA%\kuro-dog-pet` on Windows) and uses the app id `com.kurodog.pet`, so it can sit next to a KuroCat install.

The release workflow in `.github/workflows/release.yml` builds Windows, macOS and Linux packages. It only runs when started by hand from the Actions tab.

## Credits

KuroDog is a fork of [KuroCat](https://github.com/qianyiai/KuroCat) by qianyiai, MIT licensed.

KuroCat provides almost everything:
- the rendering engine, keyboard and behaviours
- the password guard
- the OBS source and the MCP server

KuroDog adds Indy (the 3D model and the code that drives it), the dog species and the rebrand.

The unused BigFish sprite frames in `src/assets/dafeiyu/` keep their original MIT credit in `src/assets/dafeiyu/LICENSE-MIT.txt`.

## License

MIT. See [LICENSE](LICENSE).
