#!/usr/bin/env python3
"""v238: reads the film of the start of the app (screens.sh) and says what was on the screen, and for how long: only the logo, nothing, or a page.
Fails when the logo makes place for an empty screen, or when no page follows. The height says whether the logo stays in its place."""
import subprocess, sys
W, H, FPS = 90, 195, 30
raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', sys.argv[1], '-vf', f'fps={FPS},scale={W}:{H}', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'], capture_output=True, check=True).stdout
def look(f):
    middle, elsewhere = [], 0
    for y in range(12, H - 6):                      # not the clock and not the home bar
        for x in range(W):
            r, g, b = f[(y * W + x) * 3:(y * W + x) * 3 + 3]
            if max(r, g, b) - min(r, g, b) > 60 or max(r, g, b) < 110:
                if .33 * H < y < .7 * H and .15 * W < x < .85 * W: middle.append(y)
                else: elsewhere += 1
    if elsewhere > 40: return 'page', 0
    return ('logo', sum(middle) / len(middle) / H) if len(middle) > 60 else ('empty', 0)
runs, n = [], len(raw) // (W * H * 3)
for i in range(n):
    kind, y = look(raw[i * W * H * 3:(i + 1) * W * H * 3])
    if runs and runs[-1][0] == kind: runs[-1][2] += 1; runs[-1][3].append(y)
    else: runs.append([kind, i / FPS, 1, [y]])
first = next((i for i, r in enumerate(runs) if r[0] == 'logo'), None)
if first is None: sys.exit('::error::the opening screen was not on the film: ' + ' '.join(r[0] for r in runs))
seen = runs[first:]
print('::notice title=opening::' + ' | '.join(f'{k} {c / FPS:.2f}s' + (f' (height {ys[0]:.3f} to {ys[-1]:.3f}, lowest {max(ys):.3f})' if k == 'logo' else '') for k, _, c, ys in seen))
empty = [r for r in seen if r[0] == 'empty' and r[2] > 2]
if empty: sys.exit(f'::error::{empty[0][2] / FPS:.2f}s of an empty screen after the logo')
if not any(r[0] == 'page' for r in seen): sys.exit('::error::no page after the opening screen')
