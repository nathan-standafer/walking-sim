"""Original stereo music, wet footfalls and street ambience for One More."""

import wave
from pathlib import Path

import numpy as np

OUT = Path(__file__).resolve().parents[2] / "progress" / "street"
RATE = 48000
N = 6 * RATE
T = np.arange(N) / RATE
R = np.random.default_rng(1742)
track = np.zeros((N, 2))
air = np.zeros_like(track)


def noise(center, width, size):
    hz = np.maximum(1.0, np.fft.rfftfreq(size, 1 / RATE))
    gain = np.exp(-0.5 * (np.log2(hz / center) / width) ** 2)
    a = np.fft.irfft(np.fft.rfft(R.standard_normal(size)) * gain, n=size)
    return a / a.std()


def curve(rate):
    x = np.arange(int(6 * rate) + 2) / rate
    return np.interp(T, x, R.random(len(x)))


def put(dest, time, waveform, pan, gain):
    first = round(time * RATE)
    lo = max(first, 0)
    hi = min(N, first + len(waveform))
    if hi <= lo:
        return
    dest[lo:hi] += (
        waveform[lo - first : hi - first, None] * gain * np.sqrt(np.array([1 - pan, 1 + pan]) * 0.5)
    )


def envelope(t, attack, decay):
    return -np.expm1(-t / attack) * np.exp(-t / decay)


def note(n):
    return 440 * 2 ** ((n - 69) / 12)


def rhythm():
    # Two dancers with different cadences. A 120 bpm pulse under the plaid
    # dancer, a displaced accent every three eighths under the other.
    beat = 0.5

    def place(q, sound, pan, gain):
        put(track, 0.117 + beat * q, sound, pan, gain)

    t = T[:RATE]
    for j in range(-2, 12):
        if j % 4 in (0, 2):
            low = np.sin(2 * np.pi * (58 * t + 1.56 * (1 - np.exp(-59 * t))))
            thud = low * envelope(t, 0.0012, 0.081) + 0.21 * noise(2100, 1.3, len(t)) * envelope(
                t, 0.0005, 0.004
            )
            place(j, thud, 0.01, 0.87)
            if j % 4 == 2:
                place(j + 0.751, thud, -0.02, 0.37)
        else:
            clap = 0
            for a in [0, 0.008, 0.017]:
                u = np.maximum(0, t - a)
                clap += noise(1820, 0.79, len(t)) * envelope(u, 0.0003, 0.012 if a < 0.01 else 0.07)
            clap += 0.81 * np.sin(2 * np.pi * 194 * t) * envelope(t, 0.0004, 0.054)
            place(j + 0.011, clap, 0.12, 0.275)
        for q in (0, 0.5, 0.764):
            hat = noise(7370, 0.46, len(t)) * envelope(t, 0.0004, 0.047 if q == 0.5 else 0.015)
            place(j + q, hat, R.uniform(-0.52, 0.37), 0.09 if q == 0.5 else 0.042)
    for j in np.arange(-0.75, 12, 1.5):
        rim = np.sin(2 * np.pi * 747 * t) * envelope(t, 0.0008, 0.028)
        place(j, rim, -0.28, 0.095)
    # Electric piano with a short, inharmonic tine attack. Voicings
    # unfold across the three measures instead of looping a single chord.
    chords = [(54, 57, 61, 64), (52, 56, 59, 63), (49, 52, 56, 59), (47, 51, 54, 58)]
    for q, index, level in [
        (-0.49, 0, 0.6),
        (0, 0, 0.67),
        (1.51, 0, 0.45),
        (2.77, 0, 0.41),
        (3.5, 1, 0.65),
        (5.24, 1, 0.4),
        (6.49, 1, 0.68),
        (7.51, 2, 0.7),
        (9.01, 2, 0.62),
        (10.51, 3, 0.81),
    ]:
        for k, midi in enumerate(chords[index]):
            x = 2 * np.pi * note(midi) * t
            ep = np.sin(x + 1.07 * np.exp(-10 * t) * np.sin(3.013 * x)) + 0.18 * np.sin(2.007 * x)
            place(q + 0.009 * k, ep * envelope(t, 0.004, 0.289), -0.31 + 0.16 * k, 0.171 * level)
    for q, midi, d in [
        (-0.5, 38, 0.14),
        (0, 38, 0.3),
        (1.51, 45, 0.105),
        (2, 38, 0.21),
        (2.76, 40, 0.13),
        (3.51, 33, 0.24),
        (4.5, 40, 0.155),
        (5.51, 33, 0.17),
        (6.5, 35, 0.26),
        (7.52, 30, 0.27),
        (8.5, 42, 0.123),
        (9, 37, 0.27),
        (10.5, 35, 0.26),
        (11.52, 35, 0.15),
    ]:
        x = 2 * np.pi * note(midi) * t
        bass = np.tanh(1.14 * (np.sin(x) + 0.45 * np.sin(2 * x) + 0.19 * np.sin(3 * x)))
        place(q, bass * envelope(t, 0.004, d), -0.015, 0.51)
    for q, midi in [
        (0.51, 73),
        (1.25, 76),
        (1.5, 78),
        (2.51, 73),
        (3.76, 71),
        (5.01, 68),
        (5.51, 71),
        (6.5, 73),
        (8.25, 76),
        (8.51, 73),
        (9.5, 68),
        (10.52, 66),
    ]:
        x = 2 * np.pi * note(midi) * t
        chime = np.sin(x + 0.29 * np.sin(1.997 * x)) + 0.084 * np.sin(4.02 * x)
        hit = chime * envelope(t, 0.008, 0.147)
        place(q, hit, -0.11, 0.148)
        place(q + 0.75, hit, 0.29, 0.046)
    # Locate the beat by the performers. Dampen bass and treble away from
    # the little speaker and let the direct sound rise on the approach.
    freq = np.fft.rfftfreq(N, 1 / RATE)
    eq = np.minimum(1, freq / 85) / (1 + (freq / 8700) ** 3)
    track[:] = np.fft.irfft(np.fft.rfft(track, axis=0) * eq[:, None], axis=0, n=N)
    track[:] *= (0.72 + 0.36 * T / 6)[:, None]


def street():
    for sign in (-1, 1):
        put(air, 0, noise(114, 0.91, N) * (0.35 + curve(0.74) * 0.4), sign * 0.51, 0.57)
        put(air, 0, noise(1132, 1.26, N) * (0.22 + 0.64 * curve(2.1)), sign * 0.84, 0.245)
    # Independent overlapping, nonverbal crowd textures along the railing.
    for _ in range(26):
        f = R.uniform(284, 788)
        breath = noise(f, 0.18, N) + 0.4 * noise(2.4 * f, 0.24, N)
        put(air, 0, breath * curve(R.uniform(2, 6)) ** 2 * curve(0.92), R.uniform(-0.98, 0.98), 0.41)
    t = T[:13607]

    # Soft sole slap and the little spray as the shoe leaves the wet surface.
    def step(time, pan, amount):
        a = noise(178, 0.56, len(t)) * envelope(t, 0.0018, 0.036)
        grit = noise(2298, 0.84, len(t)) * envelope(t, 0.003, 0.038)
        spray = noise(4327, 0.65, len(t)) * envelope(np.maximum(0, t - 0.075), 0.014, 0.032)
        put(air, time, a + 0.49 * grit + 0.31 * spray, pan, amount)

    # Heel contacts identified on the Alembic timelines.
    for f in [4, 15, 26, 48, 55, 72, 87, 98, 118, 129, 140, 150, 161, 170]:
        step((f - 1) / 30, 0.29, 0.52 + f / 178)
    for f in [18, 30, 42, 66, 82, 96, 105, 117, 127, 154, 168]:
        step((f - 1) / 30, -0.29, 0.61 + f / 186)
    for i in range(10):
        step(0.16 + i / 1.62, (-1) ** i * 0.154, 1.32)
    for i in range(5):
        step(0.037 + i * 0.452, 0.55 + 0.082 * i, 1.68 * np.exp(-0.58 * i))
    for _ in range(59):
        u = R.uniform(0, 6)
        f = R.uniform(1100, 4380)
        splash = noise(f, 0.64, len(t)) + 0.67 * np.sin(2 * np.pi * f * (t + 0.65 * t * t))
        put(
            air,
            u,
            splash * envelope(t, 0.0007, R.uniform(0.012, 0.043)),
            R.uniform(-1, 1),
            R.uniform(0.1, 0.52),
        )


def rms(x):
    return np.sqrt(np.mean(x**2))


def main():
    rhythm()
    street()
    mix = track / rms(track) + 0.536 * air / rms(air)
    # First reflections from the facades, arriving across the stereo field.
    for delay, gain in ((0.042, 0.19), (0.069, 0.128), (0.138, 0.079), (0.233, 0.046)):
        d = int(delay * RATE)
        mix[d:] += gain * mix[:-d, ::-1]
    fade = np.clip(np.minimum(T / 0.086, (6 - T) / 0.31), 0, 1)
    mix *= np.sin(0.5 * np.pi * fade[:, None]) ** 2
    mix = 0.9 * np.tanh(0.138 * mix / rms(mix))
    print("RMS dBFS", 20 * np.log10(rms(mix)), "peak", abs(mix).max())
    with wave.open(str(OUT / "canal.wav"), "wb") as out:
        out.setparams((2, 2, RATE, N, "NONE", "PCM"))
        out.writeframes(np.rint(mix * 32767).astype("<i2").tobytes())


if __name__ == "__main__":
    main()
