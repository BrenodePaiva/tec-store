# ADR 0008 — Uploads S3 e limpeza de órfãos

## Contexto

Uploads de imagens usavam URLs PUT pré-assinadas sem limite de tamanho ou tipo
imposto pela política e podiam deixar objetos órfãos no bucket quando o formulário
era cancelado ou a imagem substituída.

## Decisão

- Uploads usam presigned **POST** (`@aws-sdk/s3-presigned-post`) com condições de
  política `content-length-range` (até `IMAGE_MAX_SIZE`, 5 MB) e
  `eq` no `Content-Type` (`jpeg`, `png`, `webp`), com expiração de 5 minutos.
- O cliente envia `FormData` com os `fields` retornados pela action para a
  `uploadUrl`; a chave inclui `AWS_S3_UPLOAD_PREFIX` e UUID.
- `s3CategoryImageStorage` aceita apenas URLs sob a origem pública configurada
  (`AWS_S3_PUBLIC_BASE_URL` ou endpoint do bucket) e sob o prefixo gerenciado,
  rejeitando path traversal; deleções fora desse escopo retornam `false`.
- Imagens de rascunho são removidas ao fechar o formulário e ao substituir; um cron
  protegido (`GET|POST /api/cron/cleanup-images`, `Bearer $CRON_SECRET`) lista
  objetos gerenciados, preserva os referenciados por `ProductImage`/`Category` e
  os mais novos que 24h, e remove os órfãos (com dry-run disponível no use case).
- Novos hosts remotos de imagem precisam entrar no allow-list de `next.config.ts`.

## Consequências

- O bucket não aceita uploads acima do limite ou com tipo diferente do solicitado
  e órfãos são coletados com período de carência de 24h.
- As credenciais S3 precisam de `s3:PutObject` via POST, `s3:ListBucket` sob o
  prefixo e `s3:DeleteObject`; falhas de permissão são logadas sem apagar dados.
- O bucket deve permitir leitura pública (ou CDN configurada em
  `AWS_S3_PUBLIC_BASE_URL`) e CORS para POST do domínio da loja.
