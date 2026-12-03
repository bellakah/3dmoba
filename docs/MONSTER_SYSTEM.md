# Monstros — Etapas 04.1 a 04.6

Três **Espectros da Trilha** ocupam a trilha a leste da praça da Vila da Aurora. Cada um pode ser selecionado pelo modelo ou pelo marcador. O HUD mostra nome, nível e vida. Aproxime Kael usando os controles existentes e ataque manualmente. O corpo permanece por 3 s e a criatura pode reaparecer a partir de 15 s após o golpe fatal. O boneco de treino continua disponível e pode ser reiniciado.

- `src/content/entities.json` guarda a definição compartilhada, com atributos, escala, velocidade e referências visuais.
- `src/content/monster-assets.json` associa o ID visual a um GLB, biblioteca de animação, nomes de clipes reconhecidos e cor.
- `src/content/aurora.json` guarda IDs, posições e escalas das instâncias.
- `src/content/schema.ts` valida e resolve os dados. Cada estado em `src/game/combat.ts` guarda posição da instância, definição, atributos finais e vida própria.
- `src/rendering/target.ts` cria uma cópia do esqueleto, materiais por instância, animação de repouso, círculo de seleção e feedback do golpe.

A apresentação reutiliza o patrulheiro CC0 com coloração esverdeada. É um visual humanoide provisório. Os modelos de orc e elfo da biblioteca local têm restrições de redistribuição como assets e ficaram de fora do cliente. Os clipes de repouso, caminhada e corrida respondem ao estado real da instância. Em produção, os comportamentos dependem da configuração de cada instância.

A velocidade já é usada na locomoção. A Etapa 04.1 usa a vida e a defesa no combate recebido. XP e loot seguem a divisão do [roadmap](../ROADMAP.md). O [editor](EDITOR_ROADMAP.md) usará o mesmo contrato.

## Movimentação de desenvolvimento

Em `npm run dev`, entre na vila e abra **Depuração de monstros**. Escolha a instância pelo ID, informe X e Z e use **Caminhar**, **Correr** ou **Parar**. O painel mostra estado, coordenadas e ângulo em radianos. O build de produção exclui o painel.

`src/game/monster-motion.ts` registra spawn, posição, direção, ângulo, destino e estado por criatura. A caminhada usa `speed`, e a corrida usa `speed × 1,6`. As ordens seguem em linha reta até o destino, limitado pelo raio e pelo tamanho do mapa. O teste varre cada segmento contra círculos sólidos e para ao encontrar um bloqueio. A seleção e os números de dano acompanham a posição da instância. Derrotas interrompem o movimento. A animação usa o esqueleto próprio de cada instância, sem deslocamento de raiz. Áreas e rotas são configuradas nos dados.

## Comportamento autônomo

`src/game/monster-behavior.ts` controla cada instância e usa `MonsterMotion` para andar. Os estados de comportamento são independentes do passo e da animação.

| Estado | Transição |
| --- | --- |
| `idle` | O perfil estático fica parado no spawn |
| `waiting` | Perfis móveis começam aqui e retornam após chegar ou bloquear |
| `wandering` | Caminha até um ponto sorteado no disco ao redor do spawn |
| `patrolling` | Caminha até o próximo ponto da rota, em ciclo |
| `defeated` | O impacto fatal encerra a ordem e impede novas decisões |

O tempo de espera é o maior valor entre o intervalo entre decisões e o tempo sorteado entre as esperas mínima e máxima. O loop usa o tempo da simulação e pausa com a aba oculta. O resolvedor existente retorna o resultado de chegada ou bloqueio. A movimentação livre pode sortear outro ponto ou repetir o destino. A patrulha pode saltar um ponto bloqueado ou tentar o mesmo ponto depois da espera. Os trajetos são segmentos retos. Um bloqueio persistente pode manter a criatura parada até uma decisão encontrar um segmento livre.

Na trilha, `trail-wraith-west` é estático, `trail-wraith-center` anda num raio de 2,2 unidades e `trail-wraith-east` percorre quatro pontos de `src/content/aurora.json`. No painel de desenvolvimento, ordens manuais suspendem a IA da instância escolhida. **Retomar IA** devolve o controle à rotina, a partir da posição deixada pela depuração.

## Agressividade e retorno

A mesma máquina de `src/game/monster-behavior.ts` acrescenta `chasing`, `in-range` e `returning`. Um perfil passivo mantém sua rotina. O neutro adquire o autor de um golpe efetivo dentro do limite de perseguição. O agressivo escolhe o candidato visível mais próximo dentro do raio no plano X/Z. O contrato recebe uma lista de candidatos válidos com ID, posição e raio. Hoje a lista pode conter apenas Kael.

Durante a perseguição, `MonsterMotion` usa corrida quando disponível e caminhada como alternativa. O destino é atualizado em intervalos, com distância de parada que preserva a separação física. A criatura gira quando dentro do alcance, para e volta a perseguir se o alvo se afasta. O alcance vem dos atributos de combate. A atualização de destino preserva a animação em curso.

A criatura desiste quando perde o alvo, quando ele ou ela sai do limite centrado no spawn, quando expira a perseguição, ou quando persiste um bloqueio. O alvo é descartado e o monstro retorna no passo configurado. As tentativas são espaçadas. Ao chegar, a rotina anterior retoma a partir do ponto de rota que estava pendente. A vida é preservada durante o retorno. Um impacto fatal encerra todas as ações no mesmo quadro.

A visão reutiliza interseções de segmentos com círculos sólidos estáticos do mapa, como casas, árvores e pedras. Ela é verificada na aquisição agressiva e usa o plano X/Z. Durante a perseguição, os colisores impedem a travessia de obstáculos, inclusive outros monstros e Kael. O caminho de volta é um segmento reto, de modo que um obstáculo persistente pode manter o retorno em espera.

| Espectro | Rotina | Agressividade |
| --- | --- | --- |
| Oeste | Estático | Passivo |
| Centro | Movimentação livre | Neutro |
| Leste | Patrulha | Agressivo. Detecção em 4,5 unidades |

Ambos os perfis reativos usam limite de 7 unidades a partir do spawn, atualização a cada 0,2 s, até 9 s de perseguição e tolerância de 1,4 s após bloqueio. O retorno é a pé. Kael começa fora da detecção.

## Ataque corpo a corpo

A máquina em `src/game/monster-behavior.ts` inicia `windup` ao encontrar um alvo válido dentro do alcance e com visão livre. Cada espectro fica parado e tem seu próprio ciclo. No contato, revisa alcance e visão e emite um único resultado. Após o contato, `recovery` mantém a pose até terminar o intervalo. O espectro volta a perseguir se o alvo se afastou. Perda do alvo, retorno ou derrota cancelam o golpe.

O tempo de perseguição reinicia quando um monstro com ataque configurado tem um alvo válido, dentro do alcance e com linha de visão. Aproximação e tempo sem linha de visão contam para o limite. O limite espacial, a perda de alvo e a tolerância a bloqueio continuam valendo. Definições antigas sem ataque mantêm o temporizador anterior.

## Ciclo de vida

| Estado | Comportamento |
| --- | --- |
| Vivo | Os estados de IA existentes controlam locomoção e ataque |
| `dying` | Começa no golpe fatal. Cancela o ataque e retira IA, colisão e seleção |
| `defeated` | Mantém a pose final até o fim da janela visível |
| `waiting-respawn` | Modelo oculto. Verifica o spawn no prazo e em tentativas espaçadas |
| `respawning` | Reutiliza posição, colisor, mixer e modelo. Restaura vida máxima, posição e rotação originais. Reinicia a rotina no próximo passo |

`src/game/monster-behavior.ts` usa o relógio da simulação, que pausa com a aba oculta. A animação dura 1,2 s. O corpo some 3 s após a derrota, incluindo a animação. A primeira verificação de respawn ocorre 15 s após o golpe fatal. Kael, objetos sólidos e outros monstros vivos podem bloquear o spawn. Se ocupado, uma nova tentativa ocorre após 0,5 s. A criatura espera o tempo necessário, sem mover a entidade que ocupa o ponto.

`src/rendering/target.ts` mantém os mesmos objetos gráficos, esqueleto e mixer entre ciclos. Se uma definição com ciclo de vida omitir o clipe de morte, o corpo usa uma queda provisória por inclinação. Definições sem `lifecycle` conservam o corpo visível e permanecem derrotadas durante a sessão.
