# Estado do desenvolvimento

**Versão publicada** v0.0.1.

- Arena, Kael, locomoção, câmera, obstáculos, teclado, joystick e HUD implementados.
- Seis testes automatizados passaram no Node, cobrindo movimento, colisões e integridade dos GLBs.
- Seis GLBs da Quaternius sob CC0 selecionados. O campo de treino usa 2,78 MB de modelos.
- Última tarefa concluída: publicação do [campo de treino](https://bellakah.github.io/3dmoba/).
- O [GitHub Actions](https://github.com/bellakah/3dmoba/actions/runs/46923636975) executou instalação limpa, testes, verificação de tipos, build e deploy. O build local ocupa cerca de 3,4 MB antes de compressão HTTP.
- No URL público, os modelos carregaram e Kael se moveu pelo teclado e pelo joystick. O teste cobriu câmera, HUD, troca de qualidade, contador de FPS e janela horizontal de 844 × 390, sem erros ou avisos no console durante a sessão.
- A janela de 844 × 390 emula dimensões móveis com ponteiro de desktop. Faltam teste de toque em aparelho físico e medição de FPS sustentado em hardware representativo.
- O commit e a publicação foram feitos pelo GitHub. A configuração Git da pasta local estava protegida contra escrita neste ambiente.

Arquivos principais da versão: `src/game/movement.ts`, `src/rendering/hero.ts`, `src/rendering/arena.ts`, `src/input/controls.ts` e `.github/workflows/pages.yml`.

A próxima versão do roadmap é v0.0.2, multiplayer autoritativo, após autorização.
