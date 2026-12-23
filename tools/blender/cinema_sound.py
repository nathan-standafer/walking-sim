"""Stereo score and location layers for the six cameras. No sampled music."""

import wave

import numpy as np
import street_sound as band
from cinema_edit import FPS, OUT, ROOT, offsets
from street_sound import RATE, envelope, noise, note, rms

EDL = {name: (first / FPS, count / FPS) for name, first, count in offsets()}
DURATION = sum(span for _, span in EDL.values())
N = round(DURATION * RATE)
T = np.arange(N) / RATE
R = np.random.default_rng(77)


def at(name):
    return EDL[name][0]


def layer(out, t, signal, pan, gain):
    f = round(t * RATE)
    start = max(0, f)
    stop = min(f + len(signal), N)
    if stop <= start:
        return
    sample = signal[start - f : stop - f]
    if sample.ndim == 1:
        sample = sample[:, None] * np.sqrt([0.5 - 0.5 * pan, 0.5 + 0.5 * pan])
    out[start:stop] += sample * gain


def pulse(out):
    # The same electric piano motif approaches across the canal. Lead the
    # first street beat by exactly 21 quarter notes and let it recede again.
    t = T[: RATE * 3]

    def bell(midi, t, soft):
        x = 2 * np.pi * note(midi) * t
        return (
            np.sin(x + (0.28 if soft else 0.86) * np.exp(-7 * t) * np.sin(x * 3.013))
            + 0.134 * np.sin(x * 2.0061)
            + 0.044 * np.sin(x * 4.017)
        ) * envelope(t, 0.006, 0.67 if soft else 0.326)

    def trigger(q, signal, pan, gain):
        layer(out, at("Stage") + 0.117 + q / 2, signal, pan, gain)

    for q, chord, gain in [
        (-21, [42, 49, 52, 57, 61], 0.064),
        (-17, [38, 45, 52, 54, 61], 0.071),
        (-13, [37, 44, 47, 52, 56], 0.062),
        (-9, [35, 42, 49, 50, 57], 0.062),
        (-5, [33, 40, 47, 49, 52], 0.071),
        (-1, [40, 47, 51, 56], 0.042),
        (12, [38, 45, 52, 54, 61], 0.078),
        (15.5, [33, 40, 47, 49, 52], 0.076),
        (19, [37, 44, 47, 52, 56], 0.068),
        (21, [38, 45, 49, 54, 64], 0.072),
    ]:
        for i, k in enumerate(chord):
            trigger(
                q + 0.026 * i, bell(k, t, True), (-1) ** i * 0.12 * i, gain * (1.62 if not i else 0.86)
            )
    for q, k in [
        (-19, 73),
        (-17.5, 76),
        (-17, 78),
        (-14.5, 73),
        (-12.5, 71),
        (-10, 68),
        (-9, 71),
        (-7, 73),
        (-5, 76),
        (-4, 73),
        (-2.5, 68),
        (12.5, 73),
        (13.5, 76),
        (14, 78),
        (15, 73),
        (16.5, 71),
        (19, 68),
        (19.75, 71),
        (20.5, 73),
        (21, 66),
        (22, 64),
    ]:
        tone = bell(k, t, False)
        trigger(q, tone, -0.21, 0.072)
        trigger(q + 0.75, tone, 0.59, 0.017)
    for j in list(range(-9, 0)) + list(range(12, 19)):
        amount = min(1, 1 + j / 12) if j < 0 else (20 - j) / 8
        if j % 2 == 0:
            s = np.sin(2 * np.pi * (58 * t + 1.56 * (1 - np.exp(-59 * t)))) * envelope(t, 0.002, 0.081)
            trigger(j, s, 0, 0.389 * amount)
        else:
            s = noise(1650, 0.68, len(t)) * envelope(t, 0.001, 0.035)
            trigger(j, s, 0.153, 0.183 * amount)
        trigger(j + 0.5, noise(6473, 0.42, len(t)) * envelope(t, 0.001, 0.04), -0.11, 0.077 * amount)
    band.rhythm()
    band.street()
    # Keep the full six-second dance track in sync with the performance.
    ramp = np.minimum(1, np.minimum(band.T, 6 - band.T) * 12)
    layer(out, at("Stage"), band.track * ramp[:, None], 0, 0.128 / rms(band.track))


def location(out):
    # The original moving boat, reflections and gondola machinery have the
    # same four-second clocks as the new 30 fps takes.
    with wave.open(str(ROOT / "rain/canal.wav"), "rb") as src:
        assert src.getframerate() == RATE and src.getnchannels() == 2
        rain = np.frombuffer(src.readframes(src.getnframes()), "<i2").astype("f").reshape(-1, 2) / 32768
    for i, (name, gain) in enumerate([("Wake", 0.114), ("Bridge", 0.079), ("Tower", 0.095)]):
        s = rain[4 * i * RATE : 4 * (i + 1) * RATE]
        t = T[: len(s)]
        fade = np.sin(np.pi * 0.5 * np.clip(np.minimum(t, 4 - t) / 0.32, 0, 1)) ** 2
        layer(out, at(name), s * fade[:, None], 0, gain / rms(s))
    # Continuous distant traffic and a different acoustic perspective in
    # each close shot. Use staggered, overlapping edges across camera cuts.
    for sign in (-1, 1):
        a = noise(151, 0.81, N)
        b = noise(1488, 1.38, N)
        swell = np.interp(
            T, np.arange(0, DURATION + 0.25, 0.25), R.uniform(0.42, 0.96, int(DURATION * 4) + 1)
        )
        layer(out, 0, (a * 0.021 + b * 0.014) * swell, 0.83 * sign, 1)
    for t, gain in [(2.644, 0.044), (6.788, 0.026), (at("Stage"), 0.07), (15.653, 0.041)]:
        fade = np.sin(np.pi * 0.5 * np.clip(np.minimum(band.T, 6 - band.T) / 0.683, 0, 1)) ** 2
        air = band.air if t == at("Stage") else band.air[:, ::-1]
        layer(out, t, air * fade[:, None], 0, gain / rms(air))
    t = T[: int(0.37 * RATE)]
    for i in range(89):
        when = R.uniform(0, DURATION)
        if i < 21:
            when = at("Rail") + R.uniform(-0.15, 2.4)
        hz = R.uniform(880, 3690)
        s = (np.sin(2 * np.pi * hz * t * (1 + 0.64 * t)) + 0.49 * noise(hz, 0.63, len(t))) * envelope(
            t, 0.0007, R.uniform(0.011, 0.047)
        )
        amount = 0.154 if i < 21 else 0.038
        layer(out, when, s, R.uniform(-0.94, 0.94), R.uniform(0.42, 1.0) * amount)
    for f, pan, level in [
        (2, -0.42, 0.48),
        (14, -0.25, 0.78),
        (32, 0.19, 1),
        (45, 0.23, 0.89),
        (63, -0.153, 0.69),
        (72, 0.218, 0.47),
    ]:
        impact = noise(156, 0.58, len(t)) * envelope(t, 0.0018, 0.037)
        scuff = noise(1661, 0.91, len(t)) * envelope(t, 0.002, 0.061)
        wet = noise(3671, 0.66, len(t)) * envelope(np.maximum(0, t - 0.026), 0.007, 0.038)
        layer(out, at("Feet") + (f - 1) / FPS, impact + 0.43 * scuff + 0.39 * wet, pan, level * 0.338)


def main():
    out = np.zeros((N, 2), "f")
    pulse(out)
    location(out)
    for delay, gain in [(0.036, 0.157), (0.067, 0.136), (0.14, 0.09), (0.276, 0.052), (0.42, 0.041)]:
        frames = round(delay * RATE)
        out[frames:] += gain * out[:-frames, ::-1]
    fade = np.clip(np.minimum(T / 0.195, (DURATION - T) / 0.941), 0, 1)
    out *= np.square(np.sin(0.5 * np.pi * fade[:, None]))
    out = 0.92 * np.tanh(0.146 * out / rms(out))
    for name, (start, length) in EDL.items():
        a = out[round(start * RATE) : round((start + length) * RATE)]
        print(
            name, "dBFS", round(float(20 * np.log10(rms(a))), 2), "peak", round(float(abs(a).max()), 3)
        )
    with wave.open(str(OUT / "canal.wav"), "wb") as dst:
        dst.setparams((2, 2, RATE, N, "NONE", "PCM"))
        dst.writeframes(np.rint(out * 32767).astype("<i2").tobytes())


if __name__ == "__main__":
    main()
