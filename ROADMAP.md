# Roadmap

| Etapa | Estado | Depende de | Critérios de conclusão |
| --- | --- | --- | --- |
| 01 · Fundação existente | CONCLUÍDO na v0.0.1 publicada | — | Validar vila, câmera, caminhada, corrida, joystick, mineração, XP e salvamento |
| 02 · Entidades e conteúdo | AGUARDANDO APROVAÇÃO | 01 | Vila e mineração consomem o catálogo e o mapa versionados. IDs e referências são validados. Testes e publicação verificados antes da aprovação |
| 03 · Combate básico | PLANEJADO | 02 | Boneco de treino selecionável, vida, ataque físico, defesa, alcance, intervalo, animação, dano, morte e interrupção. Simulação testável fora do 3D |
| 04 · Monstros | PLANEJADO | 03 | Definições, spawn, respawn, comportamento passivo e agressivo, perseguição, ataque, retorno, morte, XP e loot |
| 05 · NPCs | PLANEJADO | 02, 04 | Definições, posicionamento, diálogo, interação, interface e funções configuráveis |
| 06 · Quests | PLANEJADO | 04, 05 | Aceitar, acompanhar, progredir e concluir missões de NPC, coleta e combate com recompensas |
| 07 · Editor de mapas | PLANEJADO | 02, 04, 05, 06 | Criar, editar, salvar, carregar e pré-visualizar mapas nos formatos validados pelo jogo |
| 08 · Editores de conteúdo | PLANEJADO | 07 e contratos de cada domínio | Editores de monstros, NPCs, quests e itens entregues e validados em subetapas |
| 09 · Profissões e progressão | PLANEJADO | 08 | Expandir mineração, coleta, pesca, fabricação e habilidades com XP e itens integrados |
| 10 · Personagens modulares | PLANEJADO | 09 | Equipamentos visíveis com os assets compatíveis da Quaternius e rig validado |
| 11 · Infraestrutura online | PLANEJADO | 10 | Servidor autoritativo, autenticação, banco, persistência e progressão offline segura |
| 12 · Economia e marketplace | PLANEJADO | 11 | Comércio entre jogadores, ordens, taxas e transações seguras em moeda virtual |

A Etapa 01 registra a fundação já publicada e aceita como base para esta reorganização. A Etapa 02 preserva a versão jogável v0.0.1 e tem aprovação própria.

## Controle de etapas

| Estado | Significado |
| --- | --- |
| PLANEJADO | Escopo definido, aguardando autorização |
| AUTORIZADO | Charles aprovou o início |
| EM DESENVOLVIMENTO | Implementação em andamento, em uma etapa principal por vez |
| EM TESTES | Verificação da integração e dos critérios de aceitação |
| AGUARDANDO APROVAÇÃO | Entrega testada, aguardando aceite |
| CONCLUÍDO | Testes verificados e aceite registrado |
| BLOQUEADO | Impedimento concreto registrado no estado do desenvolvimento |

A Etapa 03 começa depois do aceite da Etapa 02 e de autorização explícita para o combate. O [estado do desenvolvimento](docs/DEVELOPMENT_STATUS.md) registra as verificações. O RMT em dinheiro real está fora do escopo atual.
