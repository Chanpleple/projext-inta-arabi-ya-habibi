# Berlin Sandbox

[Play in your browser](https://chanpleple.github.io/projext-inta-arabi-ya-habibi/)

Explore a fictional Berlin district, switch camera perspectives, operate the teal markers, fast-travel between districts, drive test cars, and try the blaster range at Alexanderplatz. This build is a single-player prototype for desktop browsers with WebGL and a keyboard.

## Run locally

Download the repository or clone it, then open `index.html` in a browser. The game includes its own copy of Three.js. For consistent checkpoint storage, host the folder locally as follows and open `http://localhost:3000`.

```sh
python3 -m http.server 3000
```

| Key | Action |
| --- | --- |
| WASD | Move |
| Mouse or arrow keys | Look |
| Shift / Ctrl | Sprint / crouch |
| Space | Jump |
| Q / E | Lean |
| V | Switch perspective |
| F | Operate the focused marker or enter/exit a nearby stopped car |
| W/S, A/D, Space while driving | Accelerate or reverse, steer, brake |
| B | Open loadout and select a blaster, attachments, and finish |
| 1 | Equip or holster the blaster |
| Left click or R | Fire at practice targets |
| O | Open general and graphics settings |
| M | Open the district map |
| K / L | Save / load a checkpoint in this browser |
| Esc | Pause |

## Practice district

The Pulse Carbine and Spark Compact are fictional arcade blasters for the teal target rings. The loadout saves your optic, side module, and finish in the browser. The HUD counts target hits for the current session.

Three prototype cars are parked in the district. Look for copper car markers on the map. The Mitte Coupe is a short walk diagonally back and right from the Alexanderplatz spawn. The driving HUD shows live speed in km/h or mph.

General settings save field of view, look sensitivity, speed units, and HUD visibility. Graphics settings control the atmospheric sky shader and tone mapping, dynamic shadows, and render scale.

## GitHub Pages

Publish from the root of `main` in **Settings → Pages → Deploy from a branch**. The project is static HTML, CSS, JavaScript, and original procedural geometry.

Three.js r160 is vendored under the [MIT license](vendor/THREE-LICENSE.txt). The fictional district uses hand-authored layouts, meshes, and signs.
