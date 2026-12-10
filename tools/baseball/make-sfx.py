#!/usr/bin/env python3
"""棒球音效合成：擊球、接球、觸殺、投球與揮棒風聲（全部原創合成，沒有使用別人的錄音）。

執行：python3 tools/baseball/make-sfx.py
輸出：assets/baseball/audio/<名稱>.ogg 與 .m4a（需要 ffmpeg）
"""
import os, subprocess, tempfile
import numpy as np
from scipy.io import wavfile
from scipy.signal import butter, sosfilt

SR = 44100
OUT = os.path.join(os.path.dirname(__file__), '..', '..', 'assets', 'baseball', 'audio')
rng = np.random.default_rng(7)


def t_axis(sec):
    return np.arange(int(SR * sec)) / SR


def bp(x, lo, hi, order=2):
    return sosfilt(butter(order, [lo, hi], btype='band', fs=SR, output='sos'), x)


def lp(x, f, order=2):
    return sosfilt(butter(order, f, btype='low', fs=SR, output='sos'), x)


def hp(x, f, order=2):
    return sosfilt(butter(order, f, btype='high', fs=SR, output='sos'), x)


def modes(t, freqs, decays, amps):
    y = np.zeros_like(t)
    for f, d, a in zip(freqs, decays, amps):
        y += a * np.sin(2 * np.pi * f * t + rng.uniform(0, 6.28)) * np.exp(-t / d)
    return y


def norm(x, peak=0.89):
    # 頭尾各留一點淡入淡出，避免爆音
    n = len(x)
    fade = np.ones(n)
    k = min(n // 4, int(SR * 0.004))
    fade[-k:] = np.linspace(1, 0, k)
    x = x * fade
    return x / (np.max(np.abs(x)) + 1e-9) * peak


def bat_crack(t_len=0.55, bright=1.0):
    """木棒擊球：2 毫秒的尖銳衝擊＋木頭共振（600–4 kHz）＋一點低頻悶響。"""
    t = t_axis(t_len)
    click = rng.normal(size=len(t)) * np.exp(-t / 0.0016)
    click = hp(click, 1200)
    wood = modes(t, [640, 1180, 1720, 2480, 3350, 4300],
                 [0.060, 0.045, 0.030, 0.022, 0.015, 0.010],
                 [1.0, 0.8, 0.6, 0.5, 0.35 * bright, 0.25 * bright])
    thump = np.sin(2 * np.pi * 150 * t) * np.exp(-t / 0.030) * 0.6
    tail = bp(rng.normal(size=len(t)), 300, 3000) * np.exp(-t / 0.09) * 0.10
    return norm(click * 1.6 + wood * 0.9 + thump + tail)


def mitt_pop(t_len=0.40):
    """捕手手套接球：皮革拍擊（寬頻雜訊，偏中低頻）＋手套內的低頻悶響。"""
    t = t_axis(t_len)
    slap = bp(rng.normal(size=len(t)), 250, 2600) * np.exp(-t / 0.018)
    snap = hp(rng.normal(size=len(t)), 2500) * np.exp(-t / 0.003) * 0.5
    body = np.sin(2 * np.pi * 110 * t) * np.exp(-t / 0.045) * 0.9 + np.sin(2 * np.pi * 230 * t) * np.exp(-t / 0.025) * 0.4
    return norm(slap * 1.2 + snap + body)


def glove_catch(t_len=0.30):
    """野手接球：比捕手手套輕的皮革聲。"""
    t = t_axis(t_len)
    slap = bp(rng.normal(size=len(t)), 400, 3200) * np.exp(-t / 0.012)
    body = np.sin(2 * np.pi * 170 * t) * np.exp(-t / 0.028) * 0.6
    return norm(slap + body, 0.7)


def tag_out(t_len=0.35):
    """觸殺：手套碰到跑者＋短促摩擦聲。"""
    t = t_axis(t_len)
    hit = bp(rng.normal(size=len(t)), 200, 1800) * np.exp(-t / 0.020)
    body = np.sin(2 * np.pi * 95 * t) * np.exp(-t / 0.05) * 0.8
    rub = bp(rng.normal(size=len(t)), 1500, 6000) * np.exp(-((t - 0.05) / 0.04) ** 2) * 0.25
    return norm(hit + body + rub, 0.8)


def whoosh(t_len=0.32, f0=500, f1=1800, peak_at=0.55):
    """風聲：雜訊通過中心頻率由低到高掃動的帶通濾波器，音量在中段最大。"""
    t = t_axis(t_len)
    noise = rng.normal(size=len(t))
    y = np.zeros_like(t)
    seg = 256
    for i in range(0, len(t), seg):
        u = i / len(t)
        fc = f0 * (f1 / f0) ** u
        y[i:i + seg] = bp(noise[max(0, i - 2048):i + seg], fc * 0.6, fc * 1.6)[-len(y[i:i + seg]):]
    env = np.exp(-((t / t_len - peak_at) / 0.22) ** 2)
    return norm(y * env, 0.75)


def cheer_band(bpm=136, bars=8):
    """應援團循環（原創）：大鼓、小鼓、小號旋律。8 小節剛好接回開頭，可以無縫循環。"""
    beat = 60 / bpm
    n_total = int(round(SR * beat * 4 * bars))
    y = np.zeros(n_total)
    def put(sig, t0):
        i = int(round(t0 * SR)); j = min(n_total, i + len(sig))
        if i < n_total: y[i:j] += sig[:j - i]
    t = t_axis(0.5)
    kick = np.sin(2 * np.pi * (45 * t + 70 * (1 - np.exp(-t / 0.04)) * 0.04 * 25)) * np.exp(-t / 0.18)
    taiko = (np.sin(2 * np.pi * 95 * t) * 0.8 + bp(rng.normal(size=len(t)), 80, 400) * 0.6) * np.exp(-t / 0.22)
    snare = (bp(rng.normal(size=len(t)), 1500, 7000) * 0.7 + np.sin(2 * np.pi * 190 * t) * 0.5) * np.exp(-t / 0.07)
    # 鼓：每拍大鼓、第 2、4 拍小鼓、每小節最後半拍兩下太鼓
    for b in range(bars * 4):
        tb = b * beat
        put(kick * 0.9, tb)
        if b % 2 == 1: put(snare * 0.55, tb)
        if b % 4 == 3: put(taiko * 0.7, tb + beat * 0.5); put(taiko * 0.6, tb + beat * 0.75)
    # 小號：原創旋律（C 大調五聲音階），每格一個八分音符，0 = 休止
    N = {'C4': 261.6, 'D4': 293.7, 'E4': 329.6, 'G4': 392.0, 'A4': 440.0, 'C5': 523.3, 'D5': 587.3, 'E5': 659.3, 'G5': 784.0}
    mel = ['G4', 'G4', 'A4', 'C5', 0, 'C5', 'D5', 0,   'E5', 'D5', 'C5', 'A4', 'C5', 0, 0, 0,
           'G4', 'G4', 'A4', 'C5', 0, 'C5', 'E5', 0,   'D5', 'C5', 'D5', 'E5', 'D5', 0, 0, 0,
           'E5', 'E5', 'G5', 'E5', 'D5', 'C5', 'D5', 0, 'E5', 'D5', 'C5', 'A4', 'G4', 0, 0, 0,
           'A4', 'C5', 'D5', 'E5', 'G5', 0, 'E5', 'D5', 'C5', 0, 'C5', 0, 'C5', 0, 0, 0]
    step = beat / 2
    for k, note in enumerate(mel):
        if not note: continue
        # 連續同音或下一格休止時拉長一點
        dur = step * (1.9 if (k + 1 < len(mel) and mel[k + 1] == 0) else 0.92)
        tt = t_axis(dur)
        f = N[note] * (1 + 0.004 * np.sin(2 * np.pi * 5.5 * tt) * np.clip(tt / 0.15, 0, 1))
        ph = 2 * np.pi * np.cumsum(f) / SR
        tone = sum(np.sin(ph * h) / h ** 1.1 for h in range(1, 9))
        env = np.clip(tt / 0.02, 0, 1) * np.clip((dur - tt) / 0.04, 0, 1) * (0.85 + 0.15 * np.exp(-tt / 0.08))
        put(lp(tone * env, 3800) * 0.32, k * step)
    return norm(y, 0.8)


def save(name, x):
    os.makedirs(OUT, exist_ok=True)
    with tempfile.NamedTemporaryFile(suffix='.wav', delete=False) as f:
        wavfile.write(f.name, SR, (x * 32767).astype(np.int16))
        wav = f.name
    for ext, args in (('ogg', ['-c:a', 'libvorbis', '-q:a', '4']), ('m4a', ['-c:a', 'aac', '-b:a', '96k'])):
        subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', wav, *args, os.path.join(OUT, f'{name}.{ext}')], check=True)
    os.unlink(wav)
    print(name, f'{len(x) / SR:.2f}s')


if __name__ == '__main__':
    save('bat_hit', bat_crack())
    save('bat_hr', bat_crack(0.8, 1.3))
    save('mitt_pop', mitt_pop())
    save('glove_catch', glove_catch())
    save('tag_out', tag_out())
    save('pitch_whoosh', whoosh(0.30, 600, 2200, 0.45))
    save('swing_whoosh', whoosh(0.34, 350, 1500, 0.55))
    save('bgm_cheer', cheer_band())
