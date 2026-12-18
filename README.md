# Keyplane

Test keys, chart Fn combinations and edit the saved layers of a compatible USB keyboard. Keyplane runs offline in a single HTML file. The editor includes the **Melody96 RGB** layout for USB IDs `45D4:6060` and `4D54:6060`.

## Get started on Windows

1. [Download Keyplane for Windows](https://github.com/ShaneAdigun/keyplane/raw/refs/heads/main/dist/Keyplane-Windows.zip) and extract the ZIP. You can also open [Keyplane.html](Keyplane.html) on GitHub and choose **Download raw file**.
2. Open the downloaded HTML file in desktop **Chrome** or **Edge**. Leave the keyboard plugged in over USB.
3. Choose **Connect keyboard**, select your keyboard and check that the model matches. Choose **Read layers**.
4. Check the positions against your physical keyboard, then **Save backup** before making changes.

The tester works without connecting to USB. A sample keyboard appears in the editor until a real keymap loads. Changes to the sample stay in the page.

## Change an Fn shortcut

To make **Fn + F1** mute the audio, select the layer labeled **Fn** and click **F1** on the diagram. Under **Assign to**, pick **Mute audio**. Choose **Review change**, check the layer and position, then **Write key**. Keep the cable connected until verification finishes.

![Example of selecting F1 on a simulated Melody96 RGB Fn layer and assigning Mute audio](docs/melody96.png)

Keyplane recognizes standard momentary layer switches. For example, **Fn 2** means that holding that key activates layer 2. A triangle means the binding comes from the next active layer below. A dash means the position is disabled.

**Undo** reverses edits made during the current session. **Open backup** lets you compare a saved keymap and restore supported assignments one position at a time. A backup contains keycodes. Macro text and lighting settings are outside its scope.

## Compatibility and privacy

- Onboard editing requires a compatible VIA dynamic keymap over a 32-byte WebHID interface. Keyplane checks protocol versions 9 through 13, reads the map, and compares it with individual key reads. It checks each position before and after writing.
- If your keyboard is missing, use **Identify device** to check its USB ID. Avoid importing a layout for a different board. See the [Windows guide](README.txt) for troubleshooting.
- Fn alone often stays inside the keyboard. Windows and the browser may intercept shortcuts before they reach the tester.
- The app makes no network requests. Charts and backups are local downloads. Keep your personal keymaps out of commits.
- Automated tests simulate the hardware. Compatibility with a physical keyboard still requires testing.

## Build and test

Use Python 3.10 or newer to rebuild the standalone HTML file and the Windows archive. The layout data is included in the repository.

```sh
python make.py
```

The outputs are `Keyplane.html` and `build/Keyplane-Windows.zip`. To run the browser tests, install Node.js 20 or newer and run the following commands from the repository root.

```sh
npm ci
npx playwright install chromium
npm test
```

If Chromium is already installed, set `CHROMIUM_PATH` to its executable instead of downloading another copy. The tests use an in-memory USB device and never connect to a physical keyboard.

## Project files

| Path | Contents |
| --- | --- |
| [src/](src/) | Interface, keyboard diagrams and USB protocol code |
| [tests/](tests/) | Browser tests and simulated hardware |
| [make.py](make.py) | Offline builder and Windows packaging |
| [SOURCE.txt](SOURCE.txt) | Layout sources, revisions and credits |

Keyplane is distributed under the [GNU GPL v3](LICENSE). The catalog uses definitions from [the-via/keyboards](https://github.com/the-via/keyboards) and Melody96 RGB layout information from YMDK. This project is independent of those projects and vendors.
