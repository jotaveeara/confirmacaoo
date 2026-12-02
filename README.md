# Lista de Convidados – tema Vice City

Site mobile para confirmar quem vai, quem não vai e quem leva acompanhante.
HTML, CSS e JavaScript puros, sem build e sem dependências.

## Arquivos

- `index.html` – estrutura da página
- `style.css` – visual (pôr do sol, sol listrado, palmeiras, neon)
- `script.js` – lista, confirmações, acompanhantes, busca, compartilhamento

## Publicar no GitHub Pages

1. Crie um repositório no GitHub e envie estes arquivos para a raiz.
2. Vá em **Settings → Pages**.
3. Em **Build and deployment**, escolha **Deploy from a branch**, branch `main`, pasta `/ (root)`.
4. Salve. Em um ou dois minutos o link aparece na mesma tela.

## Como funciona

- As respostas ficam salvas no navegador de quem usa (localStorage).
  Cada celular guarda a própria lista; não sincroniza entre aparelhos.
- Em **Opções** dá pra definir o nome e a data do evento, enviar o resumo
  pelo WhatsApp, copiar o resumo e salvar/abrir um backup `.json`.
- Para mudar a lista inicial, edite o array `SEED` no começo do `script.js`.
  Se já abriu o site antes, apague os dados do site no navegador para recarregar.
