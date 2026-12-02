# Estado do desenvolvimento

A [branch de segurança](https://github.com/bellakah/3dmoba/tree/backup-moba-v0.0.1) preserva o MOBA funcional em `b2e5ae6`. O checkout local tem os arquivos da versão publicada e começou a tarefa sem commits nem remoto configurado. O GitHub continua sendo a referência do histórico.

## Auditoria da transformação

- Reutilizar Vite, Three.js, TypeScript, o workflow de Pages, a inicialização com recuperação de WebGL, a câmera inclinada, o movimento com colisão, teclado e joystick.
- Substituir bases, cristais, acampamentos e vida demonstrativa por uma vila, um veio de cobre e indicadores reais de atividade, mineração e inventário.
- Reutilizar o patrulheiro, locomoção, árvore, samambaia e rocha. O catálogo registra as origens dos oito pacotes locais. O kit Medieval Village oferece peças de construção, o Fantasy Props inclui picareta de bronze e a UAL2 inclui um golpe de ferramenta reaproveitável.
- Os 65 nomes e pais dos ossos coincidem entre o patrulheiro, os braços modulares e o corpo masculino Universal Base. Os braços têm as mesmas transformações de repouso do patrulheiro. No corpo Universal Base, 56 ossos divergem em pelo menos uma transformação exportada. O encaixe rígido em `hand_r` já é viável. A combinação de malhas deformáveis ainda exige validação de bind pose, proporções e sobreposição.
- A fundação usa o patrulheiro já vestido. Trocas de armadura e personalização entram na v0.0.2.

## Fundação do RPG idle

- Vila 3D, tecla e joystick, veio interativo, aproximação direta, mineração, picareta, inventário, XP e salvamento local implementados.
- Nove testes Node cobrem movimento, obstáculos, GLBs, alvos de animação, encaixe de ferramenta, ciclos de coleta, cancelamento, alcance e recuperação do inventário.
- O ciclo roda na aba aberta e visível. O protótipo usa armazenamento do navegador. A integração com contas e a progressão offline estão previstas na v0.0.5.
