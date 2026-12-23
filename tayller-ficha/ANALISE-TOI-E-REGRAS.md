# Análise: vídeo do TOI + tutorial "animação em código"

## 1. Medições do vídeo do TOI ("Et si tu pouvais comprendre toutes les langues ?", 10 min)

| Medida | TOI | Nosso piloto |
|---|---|---|
| Cortes em 10 min | **343** (~34 por minuto) | — |
| Duração média do plano | **1,7 s** (mediana 1,56 s) | 3,2 s |
| Planos com mais de 5 s | 5 de 343 (1,5%) | maioria |
| Volume | -14 LUFS, só 20 silêncios > 0,4 s em 10 min | -14 LUFS |

Ritmo constante do início ao fim: de 26 a 43 cortes por minuto.

### O que aparece na tela
1. **Close extremo:** o rosto ocupa metade da tela ou mais. É o plano mais usado, sempre que alguém reage ou fala.
2. **Por cima do ombro:** mostra quem está falando, com a cabeça de quem ouve desfocada na frente.
3. **Inserts de objeto:** garrafa com rótulo, taxímetro, placa da padaria, cardápio. Ficam de 1 a 2 s e explicam a piada sem palavras.
4. **Câmera "dentro" do lugar:** banco de trás do táxi, corredor do avião, armário da escola, sempre com primeiro plano desfocado.
5. **Muitos figurantes:** avião cheio, sala de aula, torcida e cinema. Os figurantes são simples (cabeça redonda com roupa) e de cores variadas.
6. **Muitos cenários:** cerca de 15 lugares em 10 min (avião, táxi, rua, escola, refeitório, quarto, estádio, cinema, museu...).
7. **Elementos gráficos:**
   - balões de tradução estilo chat, com bandeira e idioma;
   - cartelas de tempo ("Le lendemain", "Mercredi");
   - um trecho imitando a tela de um videogame;
   - um diagrama 2D plano para explicar uma ideia.
8. **Estilo do traço:**
   - contorno **azul-marinho/índigo** (medido ≈ #20006b), não preto;
   - mãos de **luva branca**;
   - olhos de pálpebra baixa e bochecha com círculo rosa;
   - luz suave, sem sombras duras.

## 2. Regras do tutorial (vídeo QMrpIFGF_60)
1. **A história nasce de um fato verdadeiro**, encaixado em 8 batidas:
   1. alguém faz algo que parece maluco;
   2. o que está em jogo;
   3. alguém duvida com uma piada;
   4. aparece um rival que parece mais esperto;
   5. a coisa piora;
   6. o desastre;
   7. a virada, que explica o fato com um objeto do dia a dia;
   8. a última frase volta ao começo.
2. **Personagem simples, diferenciado pela roupa e pelas cores.** Teste do olho apertado: se ainda dá para saber quem é quem, o personagem está pronto.
3. **A voz vem antes da imagem.** Pegue o tempo de cada palavra; a partir daí a imagem obedece a voz (a ação acontece na palavra).
4. **Faça primeiro o plano mais difícil**, como rascunho.
5. **Revise com uma folha de 1 quadro por segundo.** Pergunte: "onde a imagem para de acompanhar a história?"
6. **Peça correções com números**, nunca "melhora". Por exemplo: "a cabeça está 20% larga", "o pé escorrega 2 px".
7. **Som e legenda saem do mesmo tempo da voz.**
8. **Ordem de trabalho:** rascunho primeiro, versão final por último.
9. **Reaproveite** cenário e elenco nos próximos episódios.
10. **Crie seus próprios personagens.** Não copie o boneco de outro canal.

### O que já fazemos e o que falta
| Regra | Situação |
|---|---|
| Personagem é uma receita no código (sempre igual) | ✅ |
| Voz primeiro, cortes no tempo da voz | ✅ (por frase) — falta **tempo por palavra** |
| Folha de revisão 1 quadro/s | ✅ |
| Correção por número | ✅ |
| Som gerado e sincronizado | ✅ |
| Legenda pelo tempo da voz | ❌ falta |
| História em 8 batidas com fato verdadeiro | ❌ o piloto foi um teste visual |

## 3. Já aplicado ao motor (ver estilo-antes-depois.jpg)
- Contorno em azul-marinho (#21106b), como no TOI.
- Mãos de luva branca no lugar de bolinhas escuras.
- Iluminação com 4 tons suaves no lugar de 2 tons duros, e sombra de contorno azulada.

## 4. Próximos passos, em ordem
1. **Ritmo:**
   - meta de um corte a cada 1,5–2 s;
   - planos de mais de 4 s só para a revelação;
   - close extremo em toda reação.
2. **Biblioteca de planos prontos:** close extremo, por cima do ombro, insert de objeto, POV e plano geral. Cada fala vira de 2 a 3 planos.
3. **Tempo por palavra:** transcrever a narração com tempos e marcar as ações na palavra exata. Com isso, a legenda sai automática.
4. **Elementos gráficos:** balão estilo chat, cartela de tempo e placa de regra absurda.
5. **Figurantes:** gerar de 20 a 40 crianças com roupas e cores aleatórias usando o mesmo corpo.
6. **Cenários internos:** quarto, sala de aula, refeitório.
7. **Primeiro episódio real:** fato verdadeiro em 8 batidas, de 3 a 5 min como teste e depois de 13 a 15 min.
