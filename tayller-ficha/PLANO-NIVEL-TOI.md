# Mundo do Tayller: plano para chegar no nível TOI

Este plano compara o que o piloto já tem com o que o TOI faz. Dados do TOI (vidIQ, dez/2026): 312 mil inscritos, 106 milhões de views e 33 vídeos longos de 13 a 26 minutos. Os vídeos que mais performam são premissas "E se você…" com progressão por idade ou tempo. Os de tema romântico performam bem pior.

## 1. O que já está no nível

| Elemento | Situação no piloto |
|---|---|
| Profundidade 3D com personagens 2D | Feito. Cenário 3D toon com contorno, personagens desenhados em cartão. |
| Câmera que muda de posição | Feito: grua, órbita, travelling, contra-plongée, snap zoom, dolly zoom (vertigo), tremida. |
| Desfoque de fundo (DOF) e luz por cena | Feito: dia e pôr do sol, com sombras. |
| Narração em 2ª pessoa | Feito ("E se toda mentira que você contasse…"). |
| Personagem com marca fixa | Feito: boné vermelho com estrela. Roupa robusta: jaqueta acolchoada, calça cargo, tênis grossos. |
| Formato 16:9 | Feito, em 1920x1080 e 30 fps. |

## 2. O que falta, por ordem de impacto

1. **Duração e estrutura.** O TOI tem 13 a 26 min, e o piloto tem 35 s. A estrutura que funciona no TOI:
   - Gancho (0–30 s): a premissa e uma prévia do clímax.
   - Regras do poder ou problema, mostradas na prática, com consequências pequenas e engraçadas.
   - Escalada por tempo ou idade ("no dia seguinte…", "aos 15 anos…").
   - Virada no meio do vídeo: o poder vira problema.
   - Clímax heroico em público.
   - Desfecho com uma reviravolta cômica.
   - Pedido de inscrição dentro da história, por volta de 1/3 do vídeo.
2. **Animação dos personagens.** Hoje o Tayller só tem vista de frente, com pose parada ou passo no lugar. Falta:
   - Vista de perfil e de costas (o kit já tem `bodySide`; falta ligar o boné com estrela).
   - Poses-chave: correr, cair, apontar, sentar, braços cruzados.
   - Sincronia de boca com a voz (abrir e fechar pela amplitude do áudio).
3. **Elenco fixo.** O TOI repete personagens. Sugestão: mãe, melhor amigo, rival da escola, professora e o bicho da mentira como mascote recorrente. Cada um com cor e silhueta próprias.
4. **Cenários reutilizáveis.** Já existe a rua com a casa amarela e a escola. Faltam o interior da casa (quarto e cozinha), a sala de aula, o pátio e a praça. São montados uma vez e reutilizados em todos os episódios.
5. **Multidão.** Para cenas como "todo mundo olha pra você", gerar 10 a 30 figurantes com variação automática de cor, cabelo e roupa. O kit já tem `townsfolk()` para isso.
6. **Som.** Trocar a trilha sintetizada por música licenciada (YouTube Audio Library ou Epidemic) e uma biblioteca de efeitos de verdade. Manter os efeitos nos cortes, nos "puf" e nos impactos.
7. **Legendas e textos na tela.** O TOI usa pouco texto. Usar só em momentos-chave, como um "DIA 2" ou um contador de mentiras.
8. **Thumbnail.** Rosto do Tayller grande e em choque, o bicho gigante atrás e no máximo três palavras ("MENTIRA = MONSTRO"). Testar duas versões no A/B do YouTube.

## 3. Ritmo de produção sugerido

- **Por episódio de ~15 min:** roteiro de cerca de 2.000 palavras; narração gerada no ElevenLabs (voz "Yuri", pt-BR); de 150 a 200 planos de 3 a 6 s cada.
- **Tempo de render:** aqui leva ~2 s por frame. Um episódio de 15 min (27 mil frames) dá cerca de 15 h numa máquina comum, ou 2 a 3 h com renders em paralelo ou GPU.
- **Shorts:** cada episódio longo rende de 3 a 5 Shorts verticais, porque o motor também renderiza em 9:16. Os Shorts servem de funil para o vídeo longo.

## 4. Pautas no estilo TOI para o Tayller

1. E se toda mentira que você contasse virasse um bicho? (piloto)
2. E se você pudesse pausar o tempo, mas só por 10 segundos?
3. E se sua sombra tivesse vontade própria? (já performou bem nos Shorts)
4. E se você acordasse 1 cm menor a cada dia?
5. E se você ouvisse o pensamento dos animais?
6. E se tudo que você desenhasse ganhasse vida?

## 5. Próximos passos técnicos

1. Vista lateral e de costas do Tayller, com o boné e a estrela.
2. Sincronia de boca automática a partir da narração.
3. Elenco fixo (mãe, amigo, rival) no mesmo estilo robusto.
4. Interior da casa e sala de aula.
5. Primeiro episódio completo de 13 a 15 min.
