# Building tracing brief (Nanchang University Qianhu campus)

Project dir: C:\Users\ZDCHEN\.gemini\antigravity\scratch\ncu-qianhu  (always `cd` there; Windows PowerShell 5.1, no `&&`).

You trace buildings and sports fields from satellite image cells into JSON, for a 3D campus walk-around game.

## Input
- Cell images: `ref/cells/<cellId>.jpg` (about 1000x1000 px). Each covers a 300 m x 300 m **core square (red dashed border)** plus a 25 m margin.
- Coordinate grid printed on the image: local metres. **x increases to the right (east)**, **z increases downward (south)**. Magenta lines every 50 m with yellow `x=` labels along the top and cyan `z=` labels along the left; faint white lines every 10 m. 1 px is about 0.35 m.
- Yellow solid line = campus boundary (things outside it still count if they are inside the red core square and within ~60 m of the boundary; skip far-off off-campus stuff).

## Output: one file per cell `data/traced/<cellId>.json`
```json
{
  "cell": "<cellId>",
  "buildings": [
    {"cx": 12.5, "cz": -340, "w": 60, "d": 16, "rot": -28, "floors": 5, "roof": "#9a9a92", "wall": "#d8d2c4", "kind": "teaching", "note": "optional"}
  ],
  "fields": [
    {"kind": "soccer", "cx": 0, "cz": 0, "w": 105, "d": 68, "rot": 0}
  ],
  "landmarks": [ {"x": 0, "z": 0, "note": "large circular plaza with central statue"} ]
}
```
- Rectangle = centre (cx, cz), size w (along its own axis) x d, `rot` in degrees = angle of the w-axis measured from +x (east) turning toward +z (south), i.e. **clockwise on the image**, range -90..90. Corners are `cx + u*cos(rot) - v*sin(rot)`, `cz + u*sin(rot) + v*cos(rot)` for u = ±w/2, v = ±d/2.
- Non-rectangular shapes: split L / U / courtyard (回字形) buildings into several rectangles (e.g. a courtyard = 4 rectangles). For truly round/curved buildings you may instead give `"poly": [[x,z], ...]` (8-24 points, no repeat of first point) plus `floors` etc.; still give `cx, cz` (centroid).
- `floors`: estimate from shadow length and building type. Typical here: dormitories 6-7, teaching/lab buildings 4-6, canteens 2-3, gyms 1-2 (use floors=3 with note "tall hall" for big halls), high-rise 10-20. Gate/pavilion 1.
- `kind`: one of `teaching, lab, dorm, canteen, gym, library, admin, hall, residential, service, gate, pavilion, other`. Guess from shape/context (long parallel slabs in rows = dorm; big rectangles near sports fields = gym; etc.).
- `roof` / `wall`: hex colour guesses (roof from the image; wall: guess, most campus walls are light beige/grey/white, some red brick).
- `fields`: `soccer`, `track` (whole oval incl. running track; give w x d of the outer oval), `basketball`, `tennis`, `volleyball`, `plaza` (large paved square), `parking`.
- `landmarks`: anything unusual (statues, round plazas, monumental gates, eye-shaped buildings, bridges, towers) with a short note.
- **Only include objects whose centre lies inside the red dashed core square** (neighbouring cells handle the rest). Skip sheds smaller than ~6 m. Target accuracy ±2-3 m on edges and ±3° on rotation. Empty cells (forest / water only) -> write empty arrays.

## Workflow per cell
1. `read_file` the cell image. Trace all buildings carefully (zoom your attention region by region; rows of dorms are often 10-30 buildings).
2. Write the JSON file.
3. Run `node tools/check-cell.mjs <cellId>` -> it writes `ref/check/<cellId>.jpg` with your rectangles drawn in orange (labels `index:floorsF`) and fields in blue. `read_file` it, fix misplaced/missing/rotated rectangles, rewrite JSON, and re-check **at most twice** per cell.
4. Move to the next cell.

Do not modify any other files. When done, reply with one line per cell: `<cellId>: <n buildings>, <n fields>, landmarks: <short>` and nothing else.
