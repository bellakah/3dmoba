# Publicação

O [repositório 3dmoba](https://github.com/bellakah/3dmoba) usa **Settings → Pages → Source → GitHub Actions**. Pushes para `main` e acionamentos manuais em `main` executam a publicação. Pull requests para `main` e pushes para branches `validacao-*` verificam o build.

O job de build instala dependências com `npm ci`, executa os testes e chama `npm run build`, incluindo a verificação de tipos. O job de deploy publica `dist/` no ambiente `github-pages`.

A opção `base: './'` do Vite e `import.meta.env.BASE_URL` no carregador mantêm JS, CSS e GLBs relativos à página. O cliente está em [bellakah.github.io/3dmoba](https://bellakah.github.io/3dmoba/).

Após o deploy, confirme a execução em [Actions](https://github.com/bellakah/3dmoba/actions). Entre na vila e valide movimento, seleção, alcance, golpe único, derrota e reinício em desktop e emulação móvel. A interface ativa deve mostrar vida e combate manual. Preserve a chave do save Idle. Se o workflow de produção não aparecer, acione **Run workflow** na `main` e confirme o commit.
