# Berlin Sandbox

[Play in your browser](https://chanpleple.github.io/projext-inta-arabi-ya-habibi/)

Explore a fictional Berlin district, switch camera perspectives, operate the teal markers, and fast-travel between Alexanderplatz, Spree Promenade, and Nordbahnhof. This build is a single-player prototype for desktop browsers with WebGL and a keyboard.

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
| F | Operate the focused marker |
| M | Open the district map |
| K / L | Save / load a checkpoint in this browser |
| Esc | Pause |

## GitHub Pages

Publish from the root of `main` in **Settings → Pages → Deploy from a branch**. The project is static HTML, CSS, JavaScript, and original procedural geometry.

Three.js r160 is vendored under the [MIT license](vendor/THREE-LICENSE.txt). The fictional district uses hand-authored layouts, meshes, and signs.
