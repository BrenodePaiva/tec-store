import type { Metadata } from 'next';
import Link from 'next/link';

import { XCircleIcon } from 'lucide-react';

import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from '@/components/ui/breadcrumb';
import { ButtonLink } from '@/components/ui/button-link';

export async function generateMetadata(): Promise<Metadata> {
  return {
    title: 'Pagamento cancelado | FSW Store',
  };
}

const CheckoutCancelPage = () => {
  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-8 px-4 py-12 sm:px-6 md:py-16">
      <Breadcrumb aria-label="Trilha de navegação">
        <BreadcrumbList>
          <BreadcrumbItem>
            <BreadcrumbLink render={<Link href="/" />}>Início</BreadcrumbLink>
          </BreadcrumbItem>
          <BreadcrumbSeparator />
          <BreadcrumbItem>
            <BreadcrumbPage className="font-medium">Pagamento cancelado</BreadcrumbPage>
          </BreadcrumbItem>
        </BreadcrumbList>
      </Breadcrumb>

      <section className="flex flex-col items-center gap-4 rounded-xl border px-6 py-12 text-center">
        <XCircleIcon className="text-muted-foreground size-12" aria-hidden="true" />
        <h1 className="text-3xl font-bold md:text-3xl">Pagamento cancelado</h1>
        <p className="text-muted-foreground max-w-md">
          Nenhuma cobrança foi realizada. Seus itens continuam no carrinho e você pode tentar
          novamente quando quiser.
        </p>
        <div className="mt-2 flex flex-wrap justify-center gap-2">
          <ButtonLink href="/">Voltar ao início</ButtonLink>
          <ButtonLink href="/offers" variant="outline">
            Ver ofertas
          </ButtonLink>
        </div>
      </section>
    </div>
  );
};

export default CheckoutCancelPage;
