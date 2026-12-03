# Histórico

## Etapa 04.6 — Morte e respawn dos monstros

- Os espectros caem com `Death01`, perdem a colisão imediatamente e desaparecem após 3 s.
- As instâncias reaparecem a partir de 15 s, quando o spawn está livre. O reaparecimento restaura vida, orientação e comportamento.
- Cada ciclo tem um evento de derrota com atacante, posição e identificadores.

## Etapa 04.5 — Combate PvE bidirecional

- Espectros neutros e agressivos atacam Kael com espada e contato validado por alcance e linha de visão.
- Impactos compartilham a fórmula física e identificam atacante, alvo e resultado. A HUD mostra vida, dano recebido e derrota provisória com reinício da sessão.

## Etapa 04.4 — Agressividade e perseguição

- Os três Espectros da Trilha demonstram os perfis passivo, neutro e agressivo.
- Perseguição com linha de visão na detecção, atualização de alvo, parada em alcance e retorno ao spawn por movimento.
- A perseguição e o retorno preservam a vida atual. Kael continua usando o combate manual e mantém sua vida durante as aproximações dos espectros.

## Etapa 04.3 — Comportamento e patrulhamento

- Três espectros com comportamentos independentes: estático, deslocamento livre e patrulha cíclica.
- A IA usa o relógio da simulação e a locomoção existente. Bloqueios encerram a ordem e iniciam uma espera.
- Verificação pendente da 04.2 concluída no GitHub Pages: um golpe exibiu −12 e reduziu a vida do espectro de 36/36 para 24/36.

## Etapa 04.2 · Movimentação e animações de monstros

- Ordens individuais de caminhada, corrida e parada em desenvolvimento.
- Posição compartilhada por colisões, combate e renderização, com parada por obstáculo ou derrota.
- Transições entre repouso, caminhada e corrida. Naquela etapa, os monstros ainda ficavam em repouso em produção.

## Etapa 04.1 · Fundação de monstros

- Três Espectros da Trilha definidos em dados, com posições e vidas independentes.
- Seleção e golpes manuais reaproveitam o sistema do boneco de treino.
- Aparência provisória e animação de repouso usam os GLBs CC0 existentes.

## Etapa 03.1 · MMORPG tradicional

- Combate básico por comando, com alcance e intervalo entre golpes.
- HUD de vida e alvo, Espaço, Esc e botão de ataque móvel.
- Atividades automáticas suspensas. Dados, save anterior e versões históricas preservados.
- Roadmap oficial atualizado para desenvolvimento por etapas.

## Etapa 03 · Combate básico

- Boneco de treino configurável no catálogo e posicionado pelo mapa da Vila da Aurora.
- Seleção por modelo ou marcador, aproximação com colisões, ataque automático e interrupção pelo painel ou pelo movimento.
- Vida, defesa, dano, animação de espada, impacto, derrota e reinício. A simulação é independente do Three.js.
- A versão exibida continua v0.0.1. A Etapa 02 recebeu aceite.

## Etapa 02 · Entidades e conteúdo

- Catálogo e mapa JSON versionados com IDs estáveis, validação e resolução de referências.
- Posição inicial, objetos, colisões e parâmetros da mineração derivados do conteúdo da Vila da Aurora.
- Revisão do roadmap, auditoria da fundação e requisitos para combate e editores futuros.
- A versão exibida permanece v0.0.1.

## v0.0.1 · Fundação do RPG idle

- Vila da Aurora com casas, praça, poço, trilha e veio de cobre.
- Movimento manual reaproveitado, incluindo teclado, joystick e câmera inclinada.
- Aproximação automática ao veio, extração repetida, inventário, progresso por ciclo e experiência de mineração.
- Picareta visível em `hand_r` com animação adaptada da Universal Animation Library 2.
- Salvamento local experimental de minério e experiência.
- A [branch de segurança](https://github.com/bellakah/3dmoba/tree/backup-moba-v0.0.1) preserva a fundação anterior do MOBA.
