# Contratos de dados

`src/content/schema.ts` é a implementação do formato 1. [Catálogo](../src/content/entities.json) e [mapa](../src/content/aurora.json) são exemplos reais. O carregador recebe entradas desconhecidas, valida uma vez na inicialização e retorna tipos usados pela simulação e pela cena.

| Documento | Campos |
| --- | --- |
| Catálogo | `version: 1` e `definitions` |
| Definição | `id`, `kind`, `radius`. `prop` usa `visual`; `mining` usa `rules` |
| Regras de mineração | `selectRange`, `workRange`, `seconds`, `copper`, `xp`, `xpPerLevel` |
| Mapa | `version: 1`, `id`, `halfWidth`, `halfLength`, `spawn`, `instances`, `miningTargetId` |
| Instância | `id`, `definitionId`, `x`, `z`, `yaw` em radianos, `scale`, `roof` opcional para casa |
| Mundo resolvido | `MapContent` reúne limites, spawn, entidades com definição resolvida, colisões e o alvo de mineração |

O raio base é multiplicado pela escala da instância. Raio zero indica objeto decorativo. As posições X/Z se referem ao solo. A meia largura e o meio comprimento delimitam uma região centrada na origem. O catálogo atual aceita as aparências `house`, `well`, `rock`, `tree` e `fern`. O alvo deve referenciar a única instância de mineração ativa no formato atual.

Versões desconhecidas, IDs inválidos, duplicatas dentro do respectivo documento, referências ausentes, escala não positiva e posições fora dos limites geram diagnósticos antes da abertura. O carregador também verifica o formato dos números, alcance, duração e recompensas. O formato do save é independente, permanece na versão 1 e guarda apenas cobre e XP.

**PLANEJADO**. Cada domínio novo estenderá os contratos quando houver um consumidor no jogo. Mudanças incompatíveis exigem nova versão e migração ou mensagem explícita de incompatibilidade. Os editores deverão carregar e exportar esses mesmos contratos e executar a validação compartilhada.
