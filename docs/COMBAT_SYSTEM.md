# Combate básico · Etapa 03

Selecione o **Boneco de treino** na Vila da Aurora pelo modelo ou pelo marcador. Após a seleção, o círculo identifica o alvo no cenário e o painel mostra nome, nível, vida e a ação **Atacar automaticamente**. O personagem se aproxima e ataca sucessivamente. **Interromper ataque** conserva o alvo selecionado e a vida restante. **Cancelar seleção** fecha o painel. Quando a vida chega a zero, **Reiniciar boneco** restaura a vida máxima.

## Dados e simulação

O catálogo em `src/content/entities.json` define `fighter` e `training`. O mapa `src/content/aurora.json` referencia o perfil do jogador e a instância posicionada do boneco. A definição do alvo contém nome, nível, raio e atributos. O carregador da Etapa 02 resolve a referência e inclui o raio escalado nas colisões.

`src/game/combat.ts` mantém atributos base, atributos finais e vida atual. Os valores finais começam como uma cópia da base. A vida começa no valor opcional `initialHealth` ou no máximo. Para ataque positivo, o dano físico é `max(1, ataque físico final - defesa física final)`. Ataque zero causa dano zero. O dano aplicado fica limitado à vida restante. Com os valores iniciais, cada golpe tira 12 de 60 pontos de vida.

| Estado | Comportamento |
| --- | --- |
| `idle` | Alvo pode estar selecionado, sem execução da atividade |
| `approaching` | Movimento direto até o alcance, pelo mesmo resolvedor de colisões da caminhada |
| `attacking` | Ataques automáticos dentro do alcance. Distância é medida entre os centros em X/Z |
| `blocked` | A aproximação parou por colisão. O jogador pode reposicionar Kael e tentar de novo |
| `defeated` | Vida chegou a zero. O ciclo termina e o boneco pode ser reiniciado |

Um comando manual encerra a aproximação ou o ataque e move Kael no mesmo quadro. Selecionar o boneco interrompe a mineração. Escolher um veio ao alcance troca para mineração e cancela seleção e combate. A aba oculta pausa a execução.

## Impactos e apresentação

O impacto ocorre a 42% do intervalo configurado. A animação `Sword_Attack` usa a mesma fase normalizada da simulação. O intervalo deve ser de pelo menos 0,25 s. Cada impacto emite dano aplicado e indicação de derrota. `src/game/game.ts` encaminha esse resultado ao HUD e ao `TrainingView`, que atualiza a seleção, o brilho e a inclinação do boneco. O HUD projeta os números de dano junto ao alvo.

O alvo de treino é passivo e seu estado pertence à sessão. A aproximação é direta, com colisão, e o alcance mede a distância em X/Z. Futuros monstros podem compartilhar os atributos e o cálculo de dano, com estado e regras próprios para seleção, comportamento, visibilidade e respawn. Os editores poderão validar os mesmos perfis e referências do [contrato de dados](DATA_SCHEMAS.md). Toque em aparelho físico e desempenho sustentado continuam pendentes.
