# Runbook operacional

Este documento cobre monitoramento e resposta a incidentes dos fluxos financeiros
(checkout, webhook Stripe, reconciliação de pedidos e outbox de sincronização do
catálogo com o Stripe). Todos os logs são emitidos em JSON pelo `src/lib/logger.ts`
com `timestamp`, `level`, `message`, `service`, `flow` e contexto adicional.

## Fluxos observados

| Flow            | Origem                                            | Logs principais                                                                                    |
| --------------- | ------------------------------------------------- | -------------------------------------------------------------------------------------------------- |
| `checkout`      | `src/actions/checkout.ts`, `src/modules/checkout` | `session created`, `failed to create checkout session`, `action failed to create checkout session` |
| `webhook`       | `POST /api/stripe/webhook`, `src/modules/orders`  | `event handled`, `handler failed`, `signature verification failed`, `stripe webhook processed`     |
| `reconcile`     | Queries de pedidos e confirmação do checkout      | `failed to reconcile pending order`, `reconciliation finished`                                     |
| `stripe-sync`   | `src/modules/catalog` e `/api/cron/stripe-sync`   | `stripe sync outbox operation failed`, `stripe sync outbox drained`, `stripe sync outbox failed`   |
| `image-cleanup` | `/api/cron/cleanup-images`                        | `orphaned images cleanup finished`, `orphaned images cleanup failed`                               |

Erros (`level: "error"`) são enviados ao reporter registrado via
`setErrorReporter` em `src/lib/logger.ts` (por exemplo, Sentry/OTel inicializado no
bootstrap da aplicação). O contexto nunca deve incluir e-mail, cartão ou payload
completo do Stripe; IDs (`orderId`, `eventId`, `sessionId`, `productId`) são permitidos.

## Consultas SQL de monitoramento

### Pedidos pendentes há mais de 15 minutos

```sql
SELECT id, "userId", status, "stripeSessionId", "createdAt"
FROM orders
WHERE status = 'PENDING'
  AND "createdAt" < NOW() - INTERVAL '15 minutes'
ORDER BY "createdAt" ASC
LIMIT 50;
```

### Pedidos com falha de checkout nas últimas 24 horas

```sql
SELECT status, COUNT(*) AS total
FROM orders
WHERE "createdAt" >= NOW() - INTERVAL '24 hours'
GROUP BY status;
```

### Outbox Stripe pendente ou com falha

```sql
SELECT status, COUNT(*) AS total, MIN("nextAttemptAt") AS oldest_next_attempt
FROM stripe_sync_outbox
WHERE status IN ('PENDING', 'FAILED')
GROUP BY status;

SELECT id, "productId", operation, status, attempts, "lastError", "nextAttemptAt"
FROM stripe_sync_outbox
WHERE status = 'FAILED'
ORDER BY "updatedAt" DESC
LIMIT 20;
```

Fila de retry crescendo: `PENDING` com `attempts >= 3` ou `nextAttemptAt` muito no
passado indica cron parado ou credencial Stripe inválida. Verifique o cron
`/api/cron/stripe-sync` (header `Authorization: Bearer $CRON_SECRET`) e reprocesse
pelo painel admin de produtos (`Tentar novamente`) ou manualmente:

```sql
UPDATE stripe_sync_outbox
SET status = 'PENDING', attempts = 0, "lastError" = NULL, "nextAttemptAt" = NOW()
WHERE id = '<outbox-id>';
```

### Webhooks sem processamento duplicado

Eventos Stripe são deduplicados pela tabela `stripe_webhook_events` (`id` = eventId).
Para auditar os últimos eventos recebidos:

```sql
SELECT id, type, "processedAt"
FROM stripe_webhook_events
ORDER BY "processedAt" DESC
LIMIT 20;
```

Correlacione o `id` com os logs `flow=webhook`.

## Resposta a incidentes

### Falhas 5xx no webhook Stripe

1. Localize os logs `flow: "webhook"` com `message: "handler failed"` e verifique o
   `eventId`, `eventType` e o erro (`error.message`).
2. Se a falha foi transitória (banco indisponível), a Stripe reenvia o evento
   automaticamente. Confirme nos logs se o reenvio retornou 200. A página de
   sucesso do checkout também verifica a sessão no servidor antes de limpar o
   carrinho e exibe o estado real do pedido.
3. Pedidos `PENDING` também são reconciliados sob demanda ao abrir "Meus pedidos",
   o painel admin ou a página de sucesso do checkout (consulta à Stripe limitada a
   10 pedidos, 24h, 3s por chamada).
4. Verifique `stripe_sync_outbox` e falhas de decremento de estoque nos logs
   `stripe webhook processed`/`stock could not be decremented`.
5. Nunca edite diretamente o status de um pedido sem confirmar o pagamento no
   dashboard da Stripe; use os scripts de backfill/status existentes com cautela.

### Pedidos `PENDING` acumulando

1. Rode a consulta acima; se os pedidos tiverem `stripeSessionId`, acesse a Stripe
   para confirmar o pagamento.
2. Verifique se o webhook está configurado para os eventos de checkout
   (`checkout.session.completed`, `checkout.session.async_payment_succeeded`,
   `checkout.session.async_payment_failed`, `checkout.session.expired`).
3. Se o cron/endpoint estiver saudável e ainda houver acúmulo, investigue latência
   do banco e reenvie eventos da Stripe pelo dashboard (Webhooks → Resend).

### Outbox Stripe com falhas

1. Verifique `lastError` e a validade de `STRIPE_SECRET_KEY`/conectividade com a API
   Stripe.
2. Aguarde o próximo ciclo do cron (`/api/cron/stripe-sync`) ou use o botão de
   retry no painel de produtos.
3. Após corrigir a causa, resete as linhas `FAILED` (SQL acima) ou reprocesse pelo
   painel; não apague linhas `PENDING`/`FAILED` sem confirmar que o produto está
   consistente no Stripe.

### Falha no cleanup de imagens

1. Consulte os logs `flow: "image-cleanup"` e o resultado do cron.
2. O cleanup só remove objetos sob `AWS_S3_UPLOAD_PREFIX` com mais de 24h e não
   referenciados por `ProductImage`/`Category`. Falhas de permissão S3 não removem
   dados; corrija as credenciais e execute novamente.
