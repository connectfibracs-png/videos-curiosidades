# Vídeos de Curiosidades

Pipeline para gerar reels verticais (1080x1920) de curiosidades do cotidiano:
cena 3D low-poly + narração natural + legenda palavra por palavra, com checagem e postagem no Instagram.

## Estrutura
- `engine/` — motor de renderização (Three.js no Chromium headless → ffmpeg) e legendas ASS
- `scenes/` — uma cena por vídeo (`build()` monta o cenário, `narration` traz o texto e os tempos)
- `assets/fonts/` — fonte da legenda (Montserrat ExtraBold)
- `scripts/setup.sh` — instala dependências

## Uso
```bash
./scripts/setup.sh
node engine/render.mjs teste-geladeira            # vídeo final em out/teste-geladeira/
node engine/render.mjs teste-geladeira --fps 2 --preview   # prévia rápida
```

## Próximas etapas
- [ ] Narração (ElevenLabs) com tempos por palavra
- [ ] Gerador e validador de roteiro + checagem de pronúncia
- [ ] Checagem automática do vídeo
- [ ] Postagem no Instagram (Graph API) + agendamento diário às 19h
