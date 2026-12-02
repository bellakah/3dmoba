# Publicação

O [repositório 3dmoba](https://github.com/bellakah/3dmoba) usa **Settings → Pages → Source → GitHub Actions**. Pushes para `main` e acionamentos manuais em `main` executam a publicação. Pull requests para `main` e pushes para branches `validacao-*` verificam o build.

O job de build instala dependências com `npm ci`, executa os testes e chama `npm run build`, incluindo a verificação de tipos. O job de deploy publica `dist/` no ambiente `github-pages`.

A opção `base: './'` do Vite e `import.meta.env.BASE_URL` no carregador mantêm JS, CSS e GLBs relativos à página. O cliente está em [bellakah.github.io/3dmoba](https://bellakah.github.io/3dmoba/).

Após o deploy, confirme o resultado em [Actions](https://github.com/bellakah/3dmoba/actions). Abra o URL do ambiente, aguarde os dez GLBs e clique em **Entrar na vila**. Teste controles, mineração até a primeira recompensa, interrupção e recarga da página. Selecione o boneco, inicie o ataque, confira dano, interrupção, derrota e reinício. Confira o console em desktop e emulação móvel.

Os JSONs da Etapa 02 integram o build do cliente. Confira o mapa resolvido, a posição do veio e a leitura de saves da fundação. Se a execução automática da `main` não aparecer, selecione **Run workflow** para `main` e confirme a execução para o commit correto.
