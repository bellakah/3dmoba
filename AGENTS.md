# Desenvolvimento do 3dmoba

Destruição Arcana é um MMORPG 3D tradicional de fantasia medieval para navegador, atualmente em protótipo. O projeto usa Three.js, TypeScript, Vite, HTML, CSS, Node.js, Git e GitHub Pages.

## Comece por aqui

1. Leia este arquivo e [docs/DEVELOPMENT_STATUS.md](docs/DEVELOPMENT_STATUS.md).
2. Confira [ROADMAP.md](ROADMAP.md) e a documentação do sistema que será alterado.
3. Execute `git status --short --branch` e revise alterações já presentes antes de editar.
4. Confira a versão e a tarefa atual antes de expandir o escopo.

## Navegação

| Local | Conteúdo |
| --- | --- |
| `src/main.ts`, `index.html`, `src/style.css` | Inicialização, menus e HUD |
| `src/config.ts` | Parâmetros do herói, câmera e gráficos |
| `src/content/` | Catálogo e mapa em JSON, contratos e validação |
| `src/game/movement.ts` | Movimento, rotação e colisões |
| `src/game/game.ts` | Loop, iluminação, redimensionamento e ciclo de vida |
| `src/input/controls.ts` | Teclado e joystick |
| `src/game/combat.ts`, `src/input/bindings.ts` | Combate manual e teclas |
| `src/game/mining.ts`, `src/game/save.ts` | Código e save do experimento suspenso |
| `src/rendering/` | Modelos, animação, vila e câmera |
| `public/assets/` | Modelos selecionados do cliente |
| `3dassets/` | ZIPs de origem locais, ignorados pelo Git |
| `tests/` | Testes Node |
| `.github/workflows/pages.yml` | Build e publicação automáticos |

## Regras

Siga a ordem do roadmap oficial. Combate automático, mineração automática, progressão offline, profissões e RMT exigem autorização específica para retornar.

Trabalhe em uma etapa principal por vez. Execute apenas o escopo autorizado e preserve a jogabilidade e a identidade visual. Entregue testes e documentação e aguarde o aceite antes de marcar a etapa como concluída. O início da etapa seguinte depende de autorização explícita.

Separe definições das instâncias. Use IDs estáveis e formatos versionados e validados. Os editores deverão usar o contrato consumido pelo jogo. Acrescente estruturas quando houver necessidade técnica e um consumidor na etapa.

Mantenha a simulação independente da renderização. Centralize parâmetros de jogo e mantenha assets e atributos do herói independentes. Valide o rig antes de reutilizar animações. Preserve os arquivos originais e publique somente recursos necessários com redistribuição autorizada. Credenciais e arquivos privados ficam fora do Git.

Use Node 22.18+, `npm ci`, `npm run dev`, `npm test`, `npm run check` e `npm run build`. Valide no navegador desktop e em celular ou emulação, registrando as limitações.

Use a branch `main` para integração estável. Antes de cada commit, verifique testes e build, revise o diff e atualize documentação e changelog quando aplicável. Use commits descritivos, faça push e confira a execução de Pages. Marque versões estáveis com tag. Consulte [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) para publicação. Avance para outra versão após autorização.
