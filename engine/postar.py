#!/usr/bin/env python3
"""Publica Reels no Instagram pela Graph API (login unificado, token EAA).

O token NAO fica no codigo nem em variavel: o proxy do ambiente injeta o
header Authorization nas chamadas a graph.facebook.com.

Uso:
  python3 engine/postar.py teste 005      # cria o Reel e espera processar, NAO publica
  python3 engine/postar.py publicar 005   # publica agora o post 005
  python3 engine/postar.py agora          # publica o que estiver na hora (usado pela tarefa agendada)
  python3 engine/postar.py status         # mostra a fila

A fila fica em postagens/fila.json; a legenda em postagens/legendas/<slug>.txt;
video e capa no ramo `midia` do GitHub (<slug>.mp4 e <slug>-capa.jpg).
"""
import json, subprocess, sys, time, urllib.parse
from datetime import datetime, timedelta
from pathlib import Path
from zoneinfo import ZoneInfo

RAIZ = Path(__file__).resolve().parent.parent
FILA = RAIZ / "postagens" / "fila.json"
API = "https://graph.facebook.com/v23.0"
TZ = ZoneInfo("America/Sao_Paulo")
# janela da tarefa agendada: posta se o horario marcado esta entre 3h atras e 20min a frente
ANTES, DEPOIS = timedelta(hours=3), timedelta(minutes=20)


def api(metodo, caminho, dados=None):
    cmd = ["curl", "-s", "-m", "120", "-X", metodo]
    url = f"{API}/{caminho}"
    if dados:
        if metodo == "GET":
            url += "?" + urllib.parse.urlencode(dados)
        else:
            for k, v in dados.items():
                cmd += ["--data-urlencode", f"{k}={v}"]
    r = json.loads(subprocess.run(cmd + [url], capture_output=True, text=True).stdout or "{}")
    if "error" in r:
        raise RuntimeError(f"{caminho}: {r['error'].get('message')} ({r['error'].get('code')})")
    return r


def carregar():
    return json.loads(FILA.read_text())


def salvar(f):
    FILA.write_text(json.dumps(f, ensure_ascii=False, indent=2) + "\n")


def legenda(p):
    return (RAIZ / "postagens" / "legendas" / f"{p['slug']}.txt").read_text().strip()


def ja_no_ar(f, p):
    """Evita post duplicado: compara o inicio da legenda com os ultimos posts."""
    inicio = legenda(p)[:50]
    for m in api("GET", f"{f['ig_user_id']}/media", {"fields": "caption,permalink", "limit": 15})["data"]:
        if (m.get("caption") or "")[:50] == inicio:
            return m.get("permalink")
    return None


def criar_reel(f, p):
    base = f["midia_base"]
    c = api("POST", f"{f['ig_user_id']}/media", {
        "media_type": "REELS",
        "video_url": f"{base}{p['slug']}.mp4",
        "cover_url": f"{base}{p['slug']}-capa.jpg",
        "caption": legenda(p),
        "share_to_feed": "true",
    })["id"]
    print(f"[{p['id']}] container {c}, processando…", flush=True)
    for _ in range(60):  # ate 10 min
        time.sleep(10)
        s = api("GET", c, {"fields": "status_code,status"})
        if s.get("status_code") == "FINISHED":
            return c
        if s.get("status_code") in ("ERROR", "EXPIRED"):
            raise RuntimeError(f"processamento falhou: {s.get('status')}")
    raise RuntimeError("processamento demorou demais")


def publicar(f, p):
    link = ja_no_ar(f, p)
    if link:
        print(f"[{p['id']}] ja estava no ar: {link}")
    else:
        c = criar_reel(f, p)
        mid = api("POST", f"{f['ig_user_id']}/media_publish", {"creation_id": c})["id"]
        link = api("GET", mid, {"fields": "permalink"}).get("permalink")
        print(f"[{p['id']}] PUBLICADO: {link}")
    p.update(status="postado", link=link, postado_em=datetime.now(TZ).strftime("%Y-%m-%d %H:%M"))
    salvar(f)


def achar(f, pid):
    for p in f["posts"]:
        if p["id"] == pid:
            return p
    sys.exit(f"post {pid} nao esta na fila")


def main():
    acao = sys.argv[1] if len(sys.argv) > 1 else "status"
    f = carregar()
    if acao == "status":
        for p in f["posts"]:
            print(p["id"], p["quando"], p["status"], p.get("link", ""))
    elif acao == "teste":
        p = achar(f, sys.argv[2])
        c = criar_reel(f, p)
        print(f"[{p['id']}] OK: o Instagram aceitou video, capa e legenda (container {c}). Nada foi publicado.")
    elif acao == "publicar":
        publicar(f, achar(f, sys.argv[2]))
    elif acao == "agora":
        agora = datetime.now(TZ)
        feitos = 0
        for p in f["posts"]:
            q = datetime.strptime(p["quando"], "%Y-%m-%d %H:%M").replace(tzinfo=TZ)
            if p["status"] == "pendente" and q - DEPOIS <= agora <= q + ANTES:
                publicar(f, p)
                feitos += 1
        if not feitos:
            print(f"nada pra postar agora ({agora:%d/%m %H:%M})")
    else:
        sys.exit(__doc__)


if __name__ == "__main__":
    main()
