# Combate físico — Etapas 04.5 e 04.6

Clique ou toque no boneco, no espectro ou em seu marcador para selecionar. Caminhe até o alcance e pressione **Espaço** ou toque em **Atacar**. Cada comando inicia um golpe. O teclado ignora eventos repetidos e o intervalo bloqueia novos golpes durante a recuperação. **Esc** ou **Cancelar seleção** descarta o impacto pendente e mantém o tempo de recuperação. **Reiniciar boneco** devolve a vida máxima após a derrota.

`src/game/combat.ts` recebe a posição do jogador e o tempo da simulação. O jogo controla o movimento separadamente. A distância X/Z é validada ao iniciar e no quadro de contato, a 42% da animação `Sword_Attack`. A verificação usa a posição atual do alvo. Se ele sair do alcance antes do contato, o golpe erra. Um impacto que zera a vida encerra a ordem de movimento do monstro no mesmo quadro. A animação termina ao fim do intervalo. Durante o golpe, Kael mantém visualmente a direção do ataque e pode se mover. A aba oculta pausa a simulação.

Os perfis em `src/content/entities.json` guardam os atributos base. Os atributos finais começam com os valores da base, e a vida atual é estado da sessão. O dano físico para ataque positivo é `max(1, ataque final - defesa final)`, limitado à vida restante. Ataque zero causa zero de dano. A configuração inicial produz 12 de dano por golpe contra 60 de vida. Um alvo derrotado recusa novos golpes. Os espectros mantêm vidas independentes e podem reaparecer quando o spawn estiver livre. O botão de reiniciar pertence ao boneco. O golpe registra o ID da instância e trocar de alvo cancela o impacto pendente.

`src/game/game.ts` entrega a fase do golpe e o evento de impacto à apresentação. `src/main.ts` atualiza vida, seleção e texto de ataque. `src/input/bindings.ts` centraliza as teclas provisórias. O [mapa e o catálogo](DATA_SCHEMAS.md) mantêm o boneco e sua colisão no formato existente.

Na simulação, `src/game/encounter.ts` encaminha o impacto de `Combat` ao comportamento da instância atingida. Dano efetivo em um monstro neutro pode iniciar perseguição. O impacto fatal aciona `defeat()` antes de qualquer reação.

## Impactos contra Kael

`src/game/combat.ts` usa a mesma aplicação de dano nos dois sentidos. `CombatImpact` preserva `targetId`, `damage` e `defeated` e acrescenta `attackerId`, `damageType: physical` e `result: hit | miss`. Um golpe hostil que perde alcance ou visão no contato reporta `miss` com dano zero. No combate manual, o contrato anterior de nenhum evento quando o golpe erra permanece.

`src/game/encounter.ts` resolve primeiro o impacto de Kael e depois os impactos hostis na ordem das instâncias no mapa. Se Kael derrotar um atacante naquele quadro, o impacto hostil é descartado. Um impacto fatal limita o dano à vida restante e cancela os contatos seguintes, o ataque pendente e o movimento de Kael. As criaturas que o tinham como alvo retornam ao spawn. A HUD exibe números recebidos e um aviso de derrota com **Reiniciar sessão**, que recarrega o protótipo.

O impacto fatal remove a seleção do monstro e seu colisor no mesmo passo. `stepCombatFrame` em `src/game/encounter.ts` oferece o callback opcional `onMonsterDefeat`. O evento `MonsterDefeat` inclui `definitionId`, `instanceId`, `lifeCycleId`, `attackerId` e uma cópia de `position`. O identificador do ciclo começa em 1 e avança a cada respawn na sessão. Cada ciclo emite no máximo uma derrota, somente com impacto fatal. A ordem de impactos da Etapa 04.5 continua valendo. O boneco mantém o reinício manual.
