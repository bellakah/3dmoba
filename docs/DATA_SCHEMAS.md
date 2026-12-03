# Contratos de dados

`src/content/schema.ts` é a implementação do formato 1. [Catálogo](../src/content/entities.json) e [mapa](../src/content/aurora.json) são exemplos reais. O carregador recebe entradas desconhecidas, valida uma vez na inicialização e retorna tipos usados pela simulação e pela cena.

| Documento | Campos |
| --- | --- |
| Catálogo | `version: 1` e `definitions` |
| Definição posicionável | `id`, `kind`, `radius`. `prop` usa `visual`. `mining` usa `rules`. `training` usa `name`, `level`, `attributes` e `initialHealth` opcional |
| Regras de mineração | `selectRange`, `workRange`, `seconds`, `copper`, `xp`, `xpPerLevel` |
| Perfil do jogador | `id`, `kind: fighter`, `attributes` e `initialHealth` opcional. O perfil é referenciado pelo mapa e o jogador nasce em `spawn` |
| Atributos de combate | `maxHealth`, `physicalAttack`, `physicalDefense`, `attackRange` em unidades de mapa e `attackInterval` em segundos |
| Mapa | `version: 1`, `id`, `halfWidth`, `halfLength`, `spawn`, `instances`, `miningTargetId` e `training` opcional com `playerDefinitionId` e `targetId` |
| Instância | `id`, `definitionId`, `x`, `z`, `yaw` em radianos, `scale`, `roof` opcional para casa |
| Mundo resolvido | `MapContent` reúne limites, spawn, entidades com definição resolvida, colisões, alvo de mineração, perfil de combate, treino opcional e lista de monstros |

O raio base é multiplicado pela escala da instância. Raio zero indica objeto decorativo. As posições X/Z se referem ao solo. A meia largura e o meio comprimento delimitam uma região centrada na origem. O catálogo atual aceita as aparências `house`, `well`, `rock`, `tree` e `fern`. O alvo deve referenciar a única instância de mineração ativa no formato atual.

Versões desconhecidas, IDs inválidos, duplicatas dentro do respectivo documento, referências ausentes, escala não positiva e posições fora dos limites geram diagnósticos antes da abertura. O carregador também verifica o formato dos números, alcance, duração e recompensas. O save experimental versão 1 guarda cobre e XP. A Etapa 03.1 não lê nem grava a chave legada. Os dados de mineração permanecem válidos, com a execução suspensa.

O treino atual aceita uma instância `training`. A vida máxima é inteira positiva. Ataque, defesa e vida inicial são inteiros não negativos. A vida inicial é limitada pela máxima e assume a máxima quando omitida. O alcance deve ser positivo e o intervalo deve ser de pelo menos 0,25 s. Ao editar a posição e a escala do boneco, mantenha livre um ponto de aproximação dentro do alcance do jogador.

| Monstros | Formato vigente |
| --- | --- |
| Definição `kind: monster` | `id`, `name`, `model`, `scale`, `level`, `radius`, `speed`, `attributes`, `initialHealth` opcional e `animations` |
| Animações | Papéis opcionais `idle`, `walk`, `run`, `attack`, `death`, com clipe registrado para o modelo |
| Catálogo visual | `src/content/monster-assets.json` registra GLB, biblioteca, clipes e cor por ID de modelo |
| Perfil do jogador | `playerDefinitionId` no mapa ou `training.playerDefinitionId` como referência compatível |

A escala final do monstro multiplica a escala da definição e da instância, incluindo o efeito sobre a colisão. A definição aceita velocidade positiva e reutiliza as regras de atributos de combate do boneco. A vida pertence à instância em execução. `speed` é a velocidade de caminhada em unidades por segundo. A corrida usa 1,6 vezes esse valor. Uma ordem só é aceita se o papel `walk` ou `run` correspondente estiver configurado. `radius` e ambas as escalas definem o raio físico. X/Z e `yaw` no mapa representam o spawn e a orientação inicial.

**PLANEJADO**. Cada domínio novo estenderá os contratos quando houver um consumidor no jogo. Mudanças incompatíveis exigem nova versão e migração ou mensagem explícita de incompatibilidade. Os editores deverão carregar e exportar esses mesmos contratos e executar a validação compartilhada.

## Comportamento e rotas

| Local | Campo | Contrato |
| --- | --- | --- |
| Definição em `entities.json` | `behaviors.wander`, `behaviors.patrol` | Perfis opcionais que exigem animação `walk` |
| Perfil móvel | `waitMin`, `waitMax`, `decisionInterval` | Segundos finitos. `0 <= waitMin <= waitMax` e `decisionInterval > 0` |
| Perfil `wander` | `radius`, `blocked` | Raio positivo em unidades de mapa a partir do spawn. Política `resample` ou `retry` |
| Perfil `patrol` | `blocked` | Política `skip` ou `retry` |
| Instância em `aurora.json` | `behavior` | `static`, `wander` ou `patrol`. Omissão equivale a `static` |
| Instância de patrulha | `patrolPoints` | Vetor ordenado de objetos `{x,z}`, com ao menos dois pontos distintos e margem para o raio físico |

`src/content/schema.ts` rejeita perfis ausentes, valores inválidos, spawn móvel ou pontos de patrulha fora dos limites. O formato continua na versão 1. A IA usa o `speed` existente e o editor terá a mesma validação. Quando um disco de deslocamento livre intercepta a borda do mapa, o destino é limitado pelo mapa com a margem de colisão.

## Agressividade

`entities.json` aceita perfis opcionais em `hostility.neutral` e `hostility.aggressive`. A instância em `aurora.json` escolhe `hostility: "passive" | "neutral" | "aggressive"`, independentemente de `behavior`. A omissão mantém o perfil passivo em mapas antigos.

| Campo | Validação e significado |
| --- | --- |
| `detectionRadius` | Raio positivo em unidades de mapa. Usado na aquisição por distância do perfil agressivo. O neutro adquire por dano efetivo |
| `leashRadius` | Raio em torno do spawn para monstro e alvo, no mínimo igual ao raio de detecção |
| `updateInterval` | Segundos positivos entre buscas, atualizações de destino e tentativas de retorno |
| `chaseTimeout` | Segundos positivos, no mínimo iguais a `updateInterval`. Conta o tempo sem contato viável, conforme as regras de comportamento |
| `blockTimeout` | Segundos positivos de tolerância sem avanço após bloqueio |
| `returnPace` | `walk` ou `run`, com clipe correspondente. Volta ao spawn e retoma a rotina |

`src/content/schema.ts` valida números finitos, referência do perfil, animação de retorno e margem do spawn para o colisor. Velocidade, raio físico e alcance de ataque continuam nos atributos existentes.

`animations.attack` seleciona um clipe em `attackClips` do modelo em `src/content/monster-assets.json`. `attackContactPhase` é uma fração finita estritamente entre 0 e 1 e deve ser definida junto com o clipe. A omissão dos dois campos mantém o comportamento legado. `attackRange`, `attackInterval`, `physicalAttack` e `physicalDefense` são os atributos de combate existentes.

## Ciclo de vida dos monstros

`lifecycle` é opcional em `src/content/entities.json`. Os tempos usam segundos finitos e positivos. A ausência mantém o comportamento legado. Os mapas anteriores usam os mesmos campos de spawn X/Z e `yaw`.

| Campo | Regra |
| --- | --- |
| `lifecycle.deathSeconds` | Duração da apresentação da morte. Positiva |
| `lifecycle.corpseSeconds` | Janela visível desde o golpe fatal. Maior ou igual à duração da morte |
| `lifecycle.respawnSeconds` | Prazo desde o golpe fatal, maior ou igual à janela visível. `null` desabilita o respawn |
| `lifecycle.retrySeconds` | Espera positiva entre verificações de spawn ocupado |
| `animations.death` | Opcional. Referência validada em `deathClips` do modelo. Sem clipe, a apresentação usa queda por inclinação |

O carregador valida a margem do colisor no spawn para monstros com respawn. Casas, pedras e outras entidades que possam ocupar o ponto são verificadas na simulação.
