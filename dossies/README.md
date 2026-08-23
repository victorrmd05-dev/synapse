# dossies/

Dossiês de autópsia salvos pelo botão **"Salvar"** na aba Dossiê de `/autopsia/<id>`.

Cada clique grava dois arquivos, com nome datado (`<anunciante>_<id6>_<AAAA-MM-DD>`):

- `.md` — o dossiê como texto, pronto para arrastar para um chat ou editar.
- `.html` — a página renderizada e autocontida, para abrir no navegador ou mandar
  para alguém. É gerada pela **mesma** função que antes fazia o deploy no Cloudflare.

Salvar de novo no mesmo dia atualiza os arquivos do dia; o de ontem nunca é sobrescrito.

> ⚠️ Os arquivos são ignorados pelo git (`dossies/*`), exceto este README — dossiê tem
> análise de concorrente e transcrição de anúncio, e **este repositório é público**.
> A gravação em arquivo funciona em dev/local; em serverless o disco não persiste.

A autópsia **não publica mais nada no Cloudflare** — a rota `/api/autopsia/publicar` foi
removida em 03/08/2026. Para só olhar, use "Abrir no navegador", que abre um blob local.
