# KuroDog

A desktop dog that sits on top of your windows and types along with your keyboard.

KuroDog is a transparent, always-on-top desktop pet for Windows (and, from source, macOS and Linux). A small dog sits at its own keyboard in the corner of your screen and hits the same keys you press, follows your mouse, covers its eyes while you type a password, and naps when you stop. It renders in 3D (default) or flat 2D, and both are drawn procedurally in code: there are no sprite sheets for the dogs.

![KuroDog screenshot](docs/screenshots/kurodog.png)

_Screenshot placeholder: `docs/screenshots/kurodog.png` is not committed yet._

## The two dogs

| Dog | Look |
| --- | --- |
| 🐕 **Golden Retriever** (default) | Warm golden coat, cream chest and muzzle, long drop ears, happy open-mouth pant, feathered tail that wags while you type. |
| 🐶 **Indie** | The Indian street dog: fawn short coat, white chest, white paws and tail tip, semi-erect ears with folded tips, darker muzzle, curled tail, tongue blep. |

Switch dogs from the right-click menu (Pet & Looks) or the tray icon (Pet Skin).

You can also design your own pet through the built-in MCP server (`upsert_cat` / `patch_cat`). Set `"species": "dog"` to get the dog face (muzzle, dog nose and mouth, no whiskers, no purring); `muzzleColor`, `muzzleScale`, `tailCurl` and `earShape: "tipped"` are available for dogs. Leave `species` out and you get the original cat face.

## Download

Prebuilt installers will be published on [kaidhar/KuroDog releases](https://github.com/kaidhar/KuroDog/releases). **No release has been published yet**, so for now build it from source. The in-app update check only looks at that page and stays quiet until a release exists.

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
- `npm run dev`, then open `http://localhost:1420/preview.html?pet=golden-retriever&mode=3d` (or `pet=indie`, `mode=2d`) to see a dog in the browser without Tauri.

KuroDog keeps its settings in its own folder (`%APPDATA%\kuro-dog-pet` on Windows) and uses the app id `com.kurodog.pet`, so it can sit next to a KuroCat install. Its local MCP server defaults to port 27440 and the OBS source to port 27441.

## Credits

KuroDog is a fork of KuroCat by qianyiai (https://github.com/qianyiai/KuroCat), MIT licensed.

The rendering engines, keyboard, OBS source, MCP server and almost everything else come from KuroCat. KuroDog adds the dog species (muzzle, dog face, ears and tails), the two dogs and the rebrand. The unused BigFish sprite frames in `src/assets/dafeiyu/` keep their original MIT credit in `src/assets/dafeiyu/LICENSE-MIT.txt`.

## License

MIT. See [LICENSE](LICENSE).
