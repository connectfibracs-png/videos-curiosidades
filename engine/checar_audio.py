"""Checagem de pronúncia: transcreve a narração (Whisper) e compara com o roteiro.

Uso: python3 engine/checar_audio.py out/<cena>/narracao.mp3 out/<cena>/words.json
Sai com código 1 se a diferença passar do limite (padrão 4% das palavras).
"""
import difflib
import json
import re
import subprocess
import sys
import unicodedata

import numpy as np
from faster_whisper import WhisperModel

NUM = {"0": "zero", "1": "um", "2": "dois", "3": "três", "4": "quatro", "5": "cinco", "6": "seis",
       "7": "sete", "8": "oito", "9": "nove", "10": "dez", "13": "treze", "20": "vinte", "40": "quarenta"}
# Grafias equivalentes que o Whisper costuma alternar
EQUIV = {"chinchim": "tim tim", "chin chin": "tim tim", "tintin": "tim tim", "tin tin": "tim tim", "tintim": "tim tim", "km": "quilômetros", "esse rs": "srs", "s r s": "srs", "pra": "para", "pro": "para o", "tá": "está", "ta": "está", "frostfree": "frost free", "cfc": "c f c"}


def norm(txt: str) -> list[str]:
    txt = txt.lower()
    for k, v in EQUIV.items():
        txt = re.sub(rf"\b{k}\b", v, txt)
    txt = re.sub(r"\d+", lambda m: NUM.get(m.group(), m.group()), txt)
    txt = unicodedata.normalize("NFD", txt)
    txt = "".join(c for c in txt if unicodedata.category(c) != "Mn")
    return re.findall(r"[a-z]+", txt)


def main():
    audio, words_file = sys.argv[1], sys.argv[2]
    limite = float(sys.argv[3]) if len(sys.argv) > 3 else 0.04
    roteiro = " ".join(w["word"] for w in json.load(open(words_file)))
    raw = subprocess.run(["ffmpeg", "-loglevel", "error", "-i", audio, "-f", "f32le", "-ac", "1", "-ar", "16000", "-"],
                         capture_output=True, check=True).stdout
    model = WhisperModel("small", device="cpu", compute_type="int8")
    segs, _ = model.transcribe(np.frombuffer(raw, np.float32), language="pt", beam_size=5,
                               initial_prompt="Geladeira, compressor, serpentina, tubo capilar, evaporador, termostato, isobutano.")
    ouvido = " ".join(s.text for s in segs)
    a, b = norm(roteiro), norm(ouvido)
    sm = difflib.SequenceMatcher(a=a, b=b, autojunk=False)
    erros = []
    for op, i1, i2, j1, j2 in sm.get_opcodes():
        if op != "equal":
            ctx = " ".join(a[max(0, i1 - 3):i1])
            erros.append({"tipo": op, "roteiro": " ".join(a[i1:i2]), "ouvido": " ".join(b[j1:j2]), "contexto": ctx})
    diff = sum(max(len(e["roteiro"].split()), len(e["ouvido"].split())) for e in erros)
    taxa = diff / max(1, len(a))
    print(json.dumps({"palavras": len(a), "diferencas": diff, "taxa": round(taxa, 4), "ok": taxa <= limite,
                      "erros": erros}, ensure_ascii=False, indent=1))
    sys.exit(0 if taxa <= limite else 1)


if __name__ == "__main__":
    main()
