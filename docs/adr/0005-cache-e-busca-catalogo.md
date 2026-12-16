# ADR 0005 — Cache, busca e limites do catálogo

## Contexto

Listagens e busca podiam crescer sem limite, gerar cardinalidade ilimitada de
chaves de cache e fazer `ILIKE '%termo%'` sem índice. Páginas de vitrine e
`generateStaticParams` precisavam de custo previsível.

## Decisão

- Leituras públicas de catálogo passam por `src/app/_queries/catalog.ts` com
  `'use cache'`, `cacheLife('hours')` e tags `products` / `categories`.
- A busca normaliza a consulta antes de qualquer cache (`trim`, minúsculas,
  espaços colapsados, máximo de 120 caracteres) e usa no máximo 5 termos. Cada
  termo precisa aparecer em `name` ou `description` (AND entre termos).
- A migration `20261215125000_add_catalog_search_trigram_indexes` habilita
  `pg_trgm` e cria índices GIN parciais em `Product.name` e `Product.description`
  para linhas ativas, acelerando o `ILIKE '%termo%'`.
- O wrapper público normaliza a chave antes de chamar a função cacheada interna,
  com `cacheLife('minutes')` e tag `products`, limitando a cardinalidade e o tempo
  de vida das entradas.
- Limites de vitrine: home 12, ofertas/categoria/listagem padrão 24, busca padrão
  24 (máximo 48). A UI informa quando a lista foi limitada. `generateStaticParams`
  de produtos pré-renderiza no máximo os 50 mais recentes; os demais slugs são
  renderizados dinamicamente.
- Mutações chamam os helpers de `src/actions/_shared/cache.ts`, que executam
  `updateTag('products' | 'categories' | 'reviews')` e `revalidatePath(...)` nos
  caminhos afetados.

## Consequências

- Páginas e build têm custo limitado mesmo com catálogo grande, e a busca usa
  índices em vez de varredura completa na tabela ativa.
- Conteúdo além dos limites não aparece nas vitrines (admin continua paginado);
  qualquer mutação que altere catálogo precisa invalidar as tags corretas para não
  servir dados antigos.
- A extensão `pg_trgm` precisa estar disponível no PostgreSQL gerenciado; a
  migration falha explicitamente se não for possível criá-la.
