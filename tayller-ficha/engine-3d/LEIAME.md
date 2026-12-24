# Motor 3D do Tayller (piloto "O boné perdido")
- `main.js`: personagens 3D articulados (Tayller e o Bicho Roxo) com rosto 2D trocável, floresta com névoa, raios de luz, folhas e partículas. Também faz o pós-processamento (desfoque de profundidade, brilho, cores, quadro de impacto, pálpebra) e desenha a interface de jogo e a legenda.
- `story.js`: os planos, a câmera, as poses e a interface, sincronizados com o tempo de cada palavra da narração (ElevenLabs).
- `mix3.py`: trilha e efeitos sonoros gerados por código, com a música abaixando sob a voz.
- Precisa de `lib/three.module.js` (three r160) e das fontes Anton e Fredoka (Google Fonts) na mesma pasta.
- Para renderizar: `WEB=engine-3d node render.mjs saida 0-809` (formato 1080x1920, 30 fps).
