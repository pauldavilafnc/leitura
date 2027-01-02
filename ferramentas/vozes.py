"""Corta, limpa e iguala as falas do Momento de foco, gravadas por Paul no ElevenLabs em arquivos corridos.
Uso: python3 ferramentas/vozes.py PASTA, com a1, a2, b1, b2, m1 e m2 em .wav mono de 48 kHz (1 = falas do ritmo, 2 = complementares)."""
import os, subprocess, sys
import numpy as np
from scipy.io import wavfile
from scipy.signal import butter, sosfiltfilt
NOMES = [['relaxe', 'foque', 'inspire', 'expire', 'segure1', 'segure', 'bem'], ['mais', 'assim', 'solte', 'ombros', 'mente', 'vez', 'leitura', 'calma']]
# começo e fim de cada fala, em segundos, com folga; a borda exata é achada pelo volume
CORTES = {
    'f': [[(0, 3.9), (3.9, 7.6), (7.6, 10.1), (10.1, 12.5), (12.5, 15), (15, 16.9), (16.9, 19.1)], [(0, 2), (2, 4.3), (4.3, 7.6), (7.6, 10.6), (10.6, 16.8), (16.8, 19.4), (19.4, 21.4), (21.4, 24.2)]],
    'f2': [[(0, 3.9), (3.9, 7.9), (7.9, 10.5), (10.5, 12.8), (12.8, 15.2), (15.2, 17), (17, 19.2)], [(0, 2), (2, 4), (4, 7.3), (7.3, 10.1), (10.1, 16), (16, 18.4), (18.4, 20.35), (20.35, 23)]],
    'm': [[(0, 3.5), (3.5, 7), (7, 9.6), (9.6, 12.2), (12.2, 14.2), (14.2, 15.8), (15.8, 17.8)], [(0, 1.6), (1.6, 3.3), (3.3, 6.2), (6.2, 8.4), (8.4, 13.3), (13.3, 15.4), (15.4, 17.3), (17.3, 19.5)]],
}
LETRA = {'f': 'a', 'f2': 'b', 'm': 'm'}; W = 240; ALVO = -21.5
de = sys.argv[1]; para = os.path.join(os.path.dirname(__file__), '..', 'public', 'sons', 'voz')
env = lambda x: 20 * np.log10(np.sqrt((x[:len(x) // W * W].reshape(-1, W) ** 2).mean(1)) + 1e-7)
def fala(x):  # volume só de onde há voz
    e = env(x); v = e[e > e.max() - 25]; return 10 * np.log10((10 ** (v / 10)).mean())
for p, dois in CORTES.items():
    clipes = {}
    for k, lista in enumerate(dois):
        sr, x = wavfile.read(f'{de}/{LETRA[p]}{k + 1}.wav'); x = sosfiltfilt(butter(2, 70, 'hp', fs=sr, output='sos'), x.astype(np.float64)); fundo = np.percentile(env(x), 10)
        for nome, (a, b) in zip(NOMES[k], lista):
            c = x[int(a * sr):int(b * sr)]; e = env(c); on = np.flatnonzero(e > e.max() - 26); fim = np.flatnonzero(e > max(fundo + 14, e.max() - 38)); i = max(0, on[0] * W - int(.05 * sr)); f = min(len(c), (min(fim[-1], on[-1] + 50) + 1) * W + int(.09 * sr)); c = c[i:f].copy()
            n = int(.02 * sr); c[:n] *= np.linspace(0, 1, n); n = int(.09 * sr); c[-n:] *= np.cos(np.linspace(0, np.pi / 2, n)) ** 2; clipes[nome] = c
    geral = np.median([fala(c) for c in clipes.values()]); os.makedirs(f'{para}/{p}', exist_ok=True)
    for nome, c in clipes.items():
        g = ALVO - geral + .6 * (geral - fala(c)); c = c * 10 ** (g / 20); c = np.where(abs(c) > .5, np.sign(c) * (.5 + .4 * np.tanh((abs(c) - .5) / .4)), c)  # segura só os picos
        t = f'/tmp/_{p}_{nome}.wav'; wavfile.write(t, 48000, c.astype(np.float32)); subprocess.run(['ffmpeg', '-y', '-v', 'error', '-i', t, '-c:a', 'libopus', '-b:a', '56k', '-application', 'audio', f'{para}/{p}/{nome}.webm'], check=True)
        print(p, nome, f'{len(c) / 48000:.2f}s', f'ganho {g:+.1f}', f'fala {fala(c):.1f}', f'pico {20 * np.log10(abs(c).max()):.1f}')
