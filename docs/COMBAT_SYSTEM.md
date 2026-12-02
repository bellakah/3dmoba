# Combate básico · PLANEJADO

A Etapa 03 deve entregar um boneco de treino selecionável e um teste de combate independente da cena. Depende do aceite da Etapa 02 e de autorização explícita. O alvo será uma instância do mapa com uma definição de conteúdo e estado de vida próprio.

O primeiro ciclo exige vida máxima e atual, dano físico, defesa, seleção, alcance, intervalo entre ataques, ataque automático, animação, recebimento de dano, morte e interrupção. A simulação deverá resolver tempo, alcance e resultado. A apresentação deverá consumir os eventos do combate para atualizar a cena e o HUD. A implementação deverá definir como mineração, seleção e combate disputam o controle do personagem.

A etapa passa em testes quando o alvo dentro do alcance sofre dano no intervalo definido, a vida chega a zero uma vez, o ciclo para ao perder o alvo ou ser interrompido e movimento e mineração seguem funcionando. Habilidades avançadas, classes, PvP e equipamentos modulares ficam em etapas futuras.
