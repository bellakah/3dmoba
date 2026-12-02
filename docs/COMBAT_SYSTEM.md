# Combate básico · Etapa 03

## Simulação e dados

O catálogo em `src/content/entities.json` define os perfis `fighter` e `training`. O mapa `src/content/aurora.json` referencia o perfil do jogador e a instância posicionada do boneco. A definição informa nome, nível, raio e atributos. O carregador da Etapa 02 resolve a referência e inclui o raio escalado nas colisões.

`src/game/combat.ts` mantém atributos base, atributos finais e vida atual em estruturas separadas. Os valores finais começam como uma cópia da base. A vida inicial é a máxima. Para ataque positivo, o dano físico é `max(1, ataque físico final - defesa física final)`, limitado à vida restante. Ataque zero causa dano zero. O primeiro impacto ocorre a 42% do intervalo. Os impactos seguintes seguem o intervalo, que deve ser de pelo menos 0,25 s.

O ciclo passa por `idle`, `approaching`, `attacking`, `blocked` e `defeated`. A seleção é independente do estado do ciclo. O primeiro movimento manual interrompe a atividade e devolve o controle. O evento de impacto informa a perda real de vida e se o alvo foi derrotado. Reiniciar devolve ao alvo a vida máxima.

A primeira entrega cobre os dados e a simulação testável. A integração com a vila e a apresentação seguem na mesma Etapa 03.
