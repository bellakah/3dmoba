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

A suíte tem 12 testes. Além das regressões de movimento, mineração, persistência e integridade dos GLBs, verifica o carregamento, a validade das referências e a alteração de posicionamento e recompensa somente por meio dos dados.

**Estado de entrega** AGUARDANDO APROVAÇÃO. Antes de iniciar a Etapa 03, Charles deve aceitar a Etapa 02 e autorizar o [primeiro combate com boneco de treino](COMBAT_SYSTEM.md).
