"""Render the simulator's soundscape along the aerial camera path, in stereo."""

import json
import sys
import wave
from pathlib import Path

import numpy as np
from flight import value

WORK = Path(__file__).resolve().parents[2] / "progress" / "flight"
RATE = 48000
RAIN = "--rain" in sys.argv
DURATION = 12 if RAIN else 20
t = np.arange(RATE * DURATION) / RATE
rng = np.random.default_rng(989)
mix = np.zeros((t.size, 2))


def curve(rate, low=0.0, high=1.0):
    """A slow, irregular envelope without short loops."""
    x = np.arange(int(DURATION * rate) + 2) / rate
    return np.interp(t, x, rng.uniform(low, high, len(x)))


def wash(hz, width, n=RATE * DURATION):
    """Band-limited noise, with width measured in octaves."""
    f = np.fft.rfftfreq(n, 1 / RATE)
    f[0] = 1
    gain = np.exp(-0.5 * (np.log2(f / hz) / width) ** 2)
    band = np.fft.irfft(np.fft.rfft(rng.standard_normal(n)) * gain, n)
    return band / np.std(band)


def add(signal, pan, offset=0):
    mix[offset : offset + len(signal), 0] += signal * np.sqrt(0.5 - 0.5 * pan)
    mix[offset : offset + len(signal), 1] += signal * np.sqrt(0.5 + 0.5 * pan)


def tone(freq):
    return np.sin(2 * np.pi / RATE * np.cumsum(freq))


# Evaluate the same listener and half-second cruise samples used by Blender.
frames = np.arange(DURATION * 24 + 1) / 24
if RAIN:
    from rain_path import COUNT, position

    # Short audio crossfades at the two visual cuts avoid a discontinuous
    # Doppler shift or abrupt change of position in the stereo field.
    def listener(t):
        p = np.zeros(4)
        for i in range(3):
            u = np.clip((24 * t - i * COUNT) / (COUNT - 1), 0, 1)
            x, y, h, a, *_ = position(i, u)
            w = np.clip((t - i * 4 + 0.35) / 0.7, 0, 1) if i else 1
            if i < 2:
                w *= np.clip(((i + 1) * 4 + 0.35 - t) / 0.7, 0, 1)
            p += w * np.array([x, h, -y, a])
        return p

    path = np.array([listener(s) for s in frames])
else:
    path = np.array([value(s)[:4] for s in frames])
x, height, z, yaw = [np.interp(t, frames, c) for c in path.T]
yaw = np.deg2rad(yaw)
tracks = json.loads((WORK / "source/scene.json").read_text())["tracks"]


def boat(axis):
    return np.interp(t, np.arange(len(tracks)) / 2, [p["boat"][axis] for p in tracks])


def source(dx, dy, dz):
    distance = np.sqrt(dx * dx + dy * dy + dz * dz)
    side = (dx * np.cos(yaw) + dz * np.sin(yaw)) / distance
    return distance, side


distance, pan = source(boat("x") - x, 1 - height, boat("z") - z)
bridge = np.exp(-((z / 12) ** 2))
banks = 10 / (10 + height)
canal = 6 / (5 + height)
engine = (16 / distance) ** 1.53 * (1 - 0.52 * bridge)
if RAIN:
    engine = np.minimum(engine, 1.44) * np.interp(
        t, [0, 3.65, 4.4, 7.85, 8.4, 12], [0.92, 0.94, 0.34, 0.26, 0.09, 0.027]
    )
    bridge = np.interp(t, [0, 3.7, 4.14, 7.82, 8.29, 12], [0.11, 0.25, 1.17, 1.14, 0.53, 0.26])

# Deep traffic bed, the river washing against the walkways and eddies in
# the boat's wake. Keep the two banks spatially independent.
for side in [-1, 1]:
    add(wash(104, 0.82) * curve(0.53, 0.38, 0.69), side * 0.47)
    add(wash(452, 1.13) * curve(0.33, 0.09, 0.25), side * 0.86)
    chop = curve(2.5, 0.3, 1.3) * curve(10, 0.74, 1.13)
    add((wash(835, 0.76) + 0.32 * wash(2750, 0.69)) * chop * canal, side * 0.79)
    add(wash(1730, 0.86) * curve(4, 0.04, 0.46) * engine, 0.55 * pan + side * 0.32)

# Small, asynchronous splashes and bubbles near the waterline.
for start in rng.uniform(0, DURATION - 0.5, 285):
    pos = int(RATE * start)
    u = t[: int(RATE * rng.uniform(0.08, 0.44))]
    f = rng.uniform(400, 1970)
    fall = (1 - np.exp(-260 * u)) * np.exp(-6 * u / u[-1])
    drop = np.sin(2 * np.pi * f * (u + 0.8 * u * u)) * np.exp(-73 * u)
    lap = wash(f, 0.58, len(u)) + 0.73 * drop
    add(lap * fall * rng.uniform(0.12, 1.08) * canal[pos], rng.uniform(-0.94, 0.94), pos)

# Diesel heard as the drone passes the cruise. Use changes in source range
# for a small Doppler shift. The bridge shelters part of the travelling hull.
speed = np.clip(np.gradient(distance) * RATE, -8, 8)
rpm = (1 - speed / 343) * (1 + 0.009 * np.sin(1.6 * t) + curve(5, -0.004, 0.004))
hull = 0.29 * tone(63 * rpm) + 0.43 * tone(104 * rpm) + 0.13 * tone(208 * rpm)
hull += 0.36 * wash(135, 0.49) + 0.2 * wash(347, 0.74)
add(engine * hull * curve(3, 0.85, 1.13), pan * 0.76)

# Overlapping, unintelligible crowd murmur. The level rises as the camera
# moves over the crossing, then recedes as the camera climbs.
for _ in range(27):
    formant = rng.uniform(240, 820)
    background = wash(formant, 0.18) + 0.32 * wash(formant * 2.1, 0.24)
    strength = curve(rng.uniform(2, 5)) ** 2 * curve(0.83, 0.12, 0.91)
    add(background * strength * (0.49 * banks + 0.31 * bridge), rng.uniform(-0.97, 0.97))

# Shuffling and heel strikes local to the deck.
for _ in range(12):
    side = rng.uniform(-0.78, 0.78)
    first, last = (rng.uniform(3.77, 6.26), 8.28) if RAIN else (rng.uniform(7.1, 10.5), 13.0)
    for start in np.arange(first, last, rng.uniform(0.42, 0.65)):
        pos = int((start + rng.normal(0, 0.022)) * RATE)
        u = t[:9600]
        step = wash(204, 0.48, len(u)) + 0.47 * wash(1720, 0.72, len(u))
        add(
            step * (1 - np.exp(-620 * u)) * np.exp(-33 * u) * rng.uniform(0.1, 0.62) * bridge[pos],
            side,
            pos,
        )

# One distant shop-door chime, with the same notes as src/audio.js.
_, door_pan = source(15 - x, 3.2 - height, 30.5 - z)
for delay, hz in [(0, 987.77), (0.145, 1318.51), (0.36, 1174.66), (0.555, 783.99)]:
    pos = int(((8.53 if RAIN else 5.27) + delay) * RATE)
    u = t[:RATE]
    note = np.sin(2 * np.pi * hz * u) + 0.21 * np.sin(2 * np.pi * hz * 2.018 * u)
    add(0.134 * note * np.exp(-6.1 * u) * (1 - np.exp(-130 * u)), door_pan[pos] * 0.72, pos)

if RAIN:
    # Intermittent roof drips, a hull wash near the microphone, and the
    # mechanical drone that grows as the last shot approaches Ebisu Tower.
    for start in rng.uniform(0, DURATION - 0.36, 127):
        pos = int(start * RATE)
        u = t[: int(0.31 * RATE)]
        freq = rng.uniform(759, 3466)
        envelope = (1 - np.exp(-840 * u)) * np.exp(-rng.uniform(25, 63) * u)
        plip = np.sin(2 * np.pi * freq * (u + 0.62 * u * u)) * np.exp(-69 * u)
        splash = wash(freq, 0.641, len(u))
        drop = (splash + 0.76 * plip) * envelope * rng.uniform(0.11, 0.91) * (0.32 + 0.86 * canal[pos])
        add(drop, rng.uniform(-0.94, 0.94), pos)
    add(wash(1820, 0.87) * curve(6, 0.1, 0.49) * engine, pan * 0.61)
    wheel = np.clip((t - 7.8) / 2.5, 0, 1)
    add((wash(308, 0.36) * 0.166 + tone(80 + 0.71 * np.sin(1.14 * t)) * 0.114) * wheel, -0.55)

# A quiet reflected tail from each bank. Keep the mix well below clipping.
for seconds, gain in [(0.058, 0.116), (0.093, 0.079), (0.137, 0.052), (0.277, 0.033)]:
    k = int(seconds * RATE)
    mix[k:] += mix[:-k, ::-1] * gain
ramp = np.minimum(t / 0.52, (DURATION - t) / 1.2)
mix *= np.sin(np.clip(ramp, 0, 1) * np.pi / 2)[:, None] ** 2
mix *= min(0.71 / np.max(np.abs(mix)), 0.062 / np.sqrt(np.mean(mix**2)))
print("Stereo RMS dBFS", 10 * np.log10(np.mean(mix**2, axis=0)), "peak", np.max(np.abs(mix)))
output = (WORK.with_name("rain") if RAIN else WORK) / "canal.wav"
with wave.open(str(output), "wb") as out:
    out.setparams((2, 2, RATE, len(t), "NONE", "PCM"))
    out.writeframes(np.round(mix * 32767).astype("<i2").tobytes())
