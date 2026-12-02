# Estado do desenvolvimento

A v0.0.1 é a fundação jogável de [Destruição Arcana no GitHub Pages](https://bellakah.github.io/3dmoba/). A [branch de segurança](https://github.com/bellakah/3dmoba/tree/backup-moba-v0.0.1) preserva o MOBA em `b2e5ae6`. A pasta local foi auditada sem commits nem remoto configurado. O histórico publicado está no GitHub.

## Etapa 01 · Auditoria da fundação

| Área | Estado real |
| --- | --- |
| Entrada e câmera | WASD, setas, Shift e joystick virtual em `src/input/controls.ts`. Câmera inclinada com acompanhamento em `src/rendering/camera.ts` |
| Movimento e colisão | `src/game/movement.ts` integra caminhada, corrida, giro, limites retangulares e círculos de colisão por eixo |
| Cena e mapa | A vila original era montada por `src/rendering/village.ts` com posições em `src/config.ts`. O carregador da Etapa 02 resolve as posições e colisões a partir de dados versionados |
| Entidades e estado | O jogador tem estado mutável em `PlayerMotion`. A atividade usa `Mining`. O loop em `src/game/game.ts` coordena simulação, cena e HUD |
| Mineração | Aproximação direta, ciclos de 3 s, inventário de cobre, XP, interrupção e pausa em aba oculta |
| Persistência parcial | `src/game/save.ts` guarda minério e XP em `localStorage`. Progresso parcial, posição, contas e sincronização entre dispositivos estão fora da persistência atual |
| Assets e animação | Sete GLBs CC0 no cliente. O patrulheiro anima locomoção e mineração e exibe a picareta em `hand_r`. Veja o [catálogo](ASSET_CATALOG.md) |
| Dependências | Three.js 0.180, TypeScript 5.9, Vite 7.3 e Node 22.18+. O workflow existente faz build e publica a saída estática no GitHub Pages |
| Sistemas futuros | Combate, monstros, NPCs, quests, editores, modularização, servidor e economia estão planejados no [roadmap](../ROADMAP.md) |

A validação da fundação publicada cobriu carregamento de modelos, câmera, movimento por teclado e joystick, mineração, cancelamento e recuperação do inventário no navegador. O joystick foi avaliado com ponteiro em uma janela de 390 × 844. Toque físico e desempenho sustentado em aparelhos reais seguem pendentes.

## Etapa 02 · Entidades e conteúdo

A vila, os objetos posicionados e a definição de coleta usam dois JSONs com versão de formato, IDs e referências verificadas antes da criação da cena. O runtime fornece a mesma instância do veio para a simulação e a apresentação e deriva as colisões das posições resolvidas. O terreno decorativo, os modelos disponíveis e a iluminação usam a renderização existente.

A validação da etapa cobriu 12 testes sobre movimento, mineração, persistência, assets e contratos. O commit `289e403` foi publicado e Charles aprovou a entrega.

## Etapa 03 · Combate básico

O boneco da vila usa a definição do catálogo e o posicionamento do mapa. O jogador pode selecioná-lo, iniciar a aproximação, atacar, interromper, derrotar e reiniciar o treino. A vida do alvo pertence à sessão. Mineração e combate usam o controle do personagem de forma exclusiva.

A suíte tem 17 testes, incluindo atributos, referências, colisões, cancelamento manual, intervalo, dano limitado à vida restante e reinício. O [sistema de combate](COMBAT_SYSTEM.md) registra fórmulas, estados e eventos.

**Estado de entrega** AGUARDANDO APROVAÇÃO. A Etapa 04 depende de aceite e autorização explícita.
