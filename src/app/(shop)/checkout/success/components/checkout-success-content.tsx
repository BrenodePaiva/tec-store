import Link from 'next/link';

import { CheckCircle2Icon, ClockIcon, XCircleIcon } from 'lucide-react';

import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from '@/components/ui/breadcrumb';
import { ButtonLink } from '@/components/ui/button-link';
import { getSession } from '@/lib/auth-guard';
import { getCheckoutConfirmation } from '@/modules/orders';
import { formatMoney } from '@/shared/domain/money';

import ClearCartOnSuccess from './clear-cart-on-success';

type CheckoutSuccessContentProps = {
  searchParams: Promise<{ session_id?: string | string[] }>;
};

const CheckoutSuccessContent = async ({ searchParams }: CheckoutSuccessContentProps) => {
  const params = await searchParams;
  const rawSessionId = params.session_id;
  const sessionId = Array.isArray(rawSessionId) ? rawSessionId[0] : rawSessionId;
  const session = await getSession();

  const confirmation =
    session?.user && sessionId ? await getCheckoutConfirmation(session.user.id, sessionId) : null;

  const isPaid = confirmation?.status === 'PAID';
  const isPending = confirmation?.status === 'PENDING';

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-8 px-4 py-12 sm:px-6 md:py-16">
      <Breadcrumb aria-label="Trilha de navegação">
        <BreadcrumbList>
          <BreadcrumbItem>
            <BreadcrumbLink render={<Link href="/" />}>Início</BreadcrumbLink>
          </BreadcrumbItem>
          <BreadcrumbSeparator />
          <BreadcrumbItem>
            <BreadcrumbPage className="font-medium">Confirmação do pedido</BreadcrumbPage>
          </BreadcrumbItem>
        </BreadcrumbList>
      </Breadcrumb>

      <section className="flex flex-col items-center gap-4 rounded-xl border px-6 py-12 text-center">
        {isPaid ? (
          <>
            <ClearCartOnSuccess />
            <CheckCircle2Icon className="size-12 text-green-600" aria-hidden="true" />
            <h1 className="text-3xl font-bold md:text-4xl">Pagamento aprovado!</h1>
            <p className="text-muted-foreground max-w-md">
              Recebemos a confirmação do seu pedido. Obrigado pela sua compra.
            </p>
            {confirmation && (
              <p className="text-sm font-medium">
                Pedido #{confirmation.id.slice(-8)} · {formatMoney(confirmation.amount)}
              </p>
            )}
            <div className="mt-2 flex flex-wrap justify-center gap-2">
              <ButtonLink href="/orders">Ver meus pedidos</ButtonLink>
              <ButtonLink href="/" variant="outline">
                Continuar comprando
              </ButtonLink>
            </div>
          </>
        ) : isPending ? (
          <>
            <ClockIcon className="text-muted-foreground size-12" aria-hidden="true" />
            <h1 className="text-3xl font-bold md:text-4xl">Pagamento em processamento</h1>
            <p className="text-muted-foreground max-w-md">
              Ainda estamos confirmando o pagamento junto ao Stripe. Assim que for aprovado, o
              pedido aparecerá como pago em Meus pedidos.
            </p>
            <div className="mt-2 flex flex-wrap justify-center gap-2">
              <ButtonLink href="/orders">Ver meus pedidos</ButtonLink>
              <ButtonLink href="/" variant="outline">
                Voltar ao início
              </ButtonLink>
            </div>
          </>
        ) : confirmation ? (
          <>
            <XCircleIcon className="text-destructive size-12" aria-hidden="true" />
            <h1 className="text-3xl font-bold md:text-4xl">Pagamento não concluído</h1>
            <p className="text-muted-foreground max-w-md">
              O pagamento deste pedido não foi aprovado. Você pode tentar novamente pelo carrinho.
            </p>
            <div className="mt-2 flex flex-wrap justify-center gap-2">
              <ButtonLink href="/">Voltar ao início</ButtonLink>
              <ButtonLink href="/orders" variant="outline">
                Ver meus pedidos
              </ButtonLink>
            </div>
          </>
        ) : (
          <>
            <XCircleIcon className="text-muted-foreground size-12" aria-hidden="true" />
            <h1 className="text-3xl font-bold md:text-4xl">
              Não foi possível confirmar o pagamento
            </h1>
            <p className="text-muted-foreground max-w-md">
              Não encontramos uma sessão de pagamento válida para sua conta. Se você concluiu a
              compra, consulte o status em Meus pedidos.
            </p>
            <div className="mt-2 flex flex-wrap justify-center gap-2">
              <ButtonLink href="/orders">Ver meus pedidos</ButtonLink>
              <ButtonLink href="/" variant="outline">
                Voltar ao início
              </ButtonLink>
            </div>
          </>
        )}
      </section>
    </div>
  );
};

export default CheckoutSuccessContent;
