# Combate manual · Etapa 03.1

Clique ou toque no boneco, no espectro ou em seu marcador para selecionar. Caminhe até o alcance e pressione **Espaço** ou toque em **Atacar**. Cada comando inicia um golpe. O teclado ignora eventos repetidos e o intervalo bloqueia novos golpes durante a recuperação. **Esc** ou **Cancelar seleção** descarta o impacto pendente e mantém o tempo de recuperação. **Reiniciar boneco** devolve a vida máxima após a derrota.

`src/game/combat.ts` recebe a posição do jogador e o tempo da simulação. O jogo controla o movimento separadamente. A distância X/Z é validada ao iniciar e no quadro de contato, a 42% da animação `Sword_Attack`. Se o alvo sair do alcance, o golpe erra. A animação termina ao fim do intervalo. Durante o golpe, Kael mantém visualmente a direção do ataque e pode se mover. A aba oculta pausa a simulação.

Os perfis em `src/content/entities.json` guardam os atributos base. Os atributos finais começam com os valores da base, e a vida atual é estado da sessão. O dano físico para ataque positivo é `max(1, ataque final - defesa final)`, limitado à vida restante. Ataque zero causa zero de dano. A configuração inicial produz 12 de dano por golpe contra 60 de vida. Um alvo derrotado recusa novos golpes. Os espectros mantêm vidas independentes e ficam derrotados até recarregar a sessão. O botão de reiniciar pertence ao boneco. O golpe registra o ID da instância e trocar de alvo cancela o impacto pendente.

`src/game/game.ts` entrega a fase do golpe e o evento de impacto à apresentação. `src/main.ts` atualiza vida, seleção e texto de ataque. `src/input/bindings.ts` centraliza as teclas provisórias. O [mapa e o catálogo](DATA_SCHEMAS.md) mantêm o boneco e sua colisão no formato existente.
