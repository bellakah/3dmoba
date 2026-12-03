# Estado do desenvolvimento

## Etapa 04.6 — Aguardando aprovação

Os três espectros têm animação de morte, remoção imediata da colisão e reaparecimento no spawn livre. `tests/monster-lifecycle.test.ts` cobre cinco ciclos consecutivos, bloqueio do spawn, reutilização da instância e compatibilidade. A Etapa 04.7 exige nova autorização.

## Etapa 04.5 — Concluída

Os espectros reativos podem acertar Kael por 4 de dano. O ataque manual continua causando 12 de dano ao espectro. A derrota de Kael bloqueia movimento e ataque e libera o reinício da sessão. `tests/monster-attacks.test.ts` cobre impactos, tempos, linha de visão, retorno, derrota e compatibilidade.

## Etapa 04.4 — Concluída

Os três perfis de agressividade funcionam junto à locomoção anterior. Os testes em `tests/monster-pursuit.test.ts` cobrem detecção, reação ao dano real, perseguição, alcance, bloqueio, desistência, retorno, derrota e compatibilidade.

## Etapa 04.3 — Concluída

A trilha agora tem um espectro estático, um errante e um patrulheiro. As decisões pausam com a aba oculta e terminam no impacto fatal. Os 34 testes cobrem as regressões anteriores e os novos casos de ordem cíclica, limites, bloqueios, espera, depuração, derrota e compatibilidade. TypeScript e build de produção passaram.

## Etapa 04.2 — Concluída

O painel de desenvolvimento mantém as ordens de caminhada, corrida e parada. A versão pública da 04.2 foi verificada antes da 04.3: um golpe exibiu −12 e reduziu a vida do espectro de 36/36 para 24/36.

## Etapa 04.1 · Concluída

A trilha a leste da praça contém três Espectros da Trilha, com repouso, seleção e vida independente. O boneco continua na vila. A etapa foi validada com 23 testes e cobre mudanças de posição e atributos por dados, rejeição de dados inválidos, combate por instância e regressões. Toque em aparelho físico segue pendente. 

## Histórico recente

A Etapa 03.1 adapta a base v0.0.1 para MMORPG tradicional. As Etapas 01 e 02 foram concluídas. A fundação de combate da Etapa 03 foi adaptada para golpes manuais. A Etapa 03.1 recebeu aprovação.

A Vila da Aurora mantém cenário, colisões, deslocamento, corrida, caminhada e câmera. O boneco usa os dados existentes. A interface mostra vida do jogador e do alvo. A seleção, o alcance, o intervalo e o dano são testáveis fora do 3D. A ação de ataque depende de novo comando.

A Etapa 03.1 foi validada com 19 testes, incluindo colisões, movimento, rig, comandos repetidos, alcance, impacto, recuperação, dados e saves da versão anterior. A instalação limpa, a verificação de tipos e o build são executados pelo workflow do GitHub. A verificação móvel pode ser feita por emulação de viewport com ponteiro. Toque em aparelho físico segue pendente.

O [backup Idle](https://github.com/bellakah/3dmoba/tree/backup-idle-pre-manual) aponta para `2f4a688`. O [backup MOBA](https://github.com/bellakah/3dmoba/tree/backup-moba-v0.0.1) aponta para `b2e5ae6`. A pasta local começou sem commits nem remoto configurado. O histórico está no GitHub. 
