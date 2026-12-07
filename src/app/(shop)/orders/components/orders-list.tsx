'use client';

import Image from 'next/image';

import { PenLineIcon } from 'lucide-react';

import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion';
import { Badge } from '@/components/ui/badge';
import { ButtonLink } from '@/components/ui/button-link';
import { Card } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { StarRating } from '@/components/ui/star-rating';
import { formatPrice } from '@/lib/format-price';
import type { UserOrder } from '@/lib/order-status';

const statusLabels: Record<string, string> = {
  PENDING: 'Pendente',
  PAID: 'Pago',
  FAILED: 'Falhou',
  CANCELED: 'Cancelado',
  REFUNDED: 'Reembolsado',
};

const statusVariant: Record<string, 'default' | 'secondary' | 'destructive' | 'outline'> = {
  PENDING: 'secondary',
  PAID: 'default',
  FAILED: 'destructive',
  CANCELED: 'outline',
  REFUNDED: 'outline',
};

const OrdersList = ({ orders }: { orders: UserOrder[] }) => {
  if (orders.length === 0) {
    return <p className="text-muted-foreground">Você ainda não fez nenhum pedido.</p>;
  }

  return (
    <Accordion multiple className="flex flex-col gap-3">
      {orders.map((order) => (
        <Card key={order.id} className="overflow-hidden">
          <AccordionItem value={order.id} className="border-0">
            <AccordionTrigger className="px-1 py-3 hover:no-underline">
              <div className="flex w-full items-center justify-between gap-4 px-2">
                <div className="flex flex-col text-left">
                  <span className="font-medium">Pedido #{order.id.slice(-8)}</span>
                  <span className="text-muted-foreground text-xs">
                    {new Date(order.createdAt).toLocaleDateString('pt-BR', {
                      dateStyle: 'long',
                    })}
                  </span>
                </div>
                <div className="xs:flex-row flex flex-col items-center gap-3">
                  <Badge variant={statusVariant[order.status] ?? 'outline'}>
                    {statusLabels[order.status] ?? order.status}
                  </Badge>
                  <span className="font-semibold">{formatPrice(order.amount)}</span>
                </div>
              </div>
            </AccordionTrigger>
            <AccordionContent className="px-4 pb-4">
              <ul className="flex flex-col gap-3">
                {order.items.map((item, index) => (
                  <div key={index}>
                    <li className="flex items-center gap-3 pb-1">
                      {item.imageUrl && (
                        <Image
                          src={item.imageUrl}
                          alt={item.name}
                          width={0}
                          height={0}
                          sizes="100vw"
                          className="size-16 rounded-md object-contain"
                        />
                      )}
                      <div className="flex-1">
                        <p className="text-sm font-medium">{item.name}</p>
                        <p className="text-muted-foreground text-xs">
                          Qtd: {item.quantity}
                          {item.discountPercentage > 0 &&
                            ` · ${item.discountPercentage}% de desconto`}
                        </p>
                        <span className="xs:hidden block text-sm font-medium">
                          {formatPrice(item.subtotal)}
                        </span>

                        {order.status === 'PAID' && item.productSlug && (
                          <div className="mt-1.5 flex flex-col items-start gap-1.5">
                            {item.reviewed && item.reviewRating ? (
                              <span className="flex items-center gap-1.5">
                                <StarRating value={item.reviewRating} size="sm" />
                                <span className="text-muted-foreground text-xs">Sua avaliação</span>
                              </span>
                            ) : null}

                            <ButtonLink
                              href={`/product/${item.productSlug}#avaliacoes`}
                              variant="outline"
                              size="xs"
                            >
                              <PenLineIcon />
                              {item.reviewed ? 'Editar avaliação' : 'Avaliar produto'}
                            </ButtonLink>
                          </div>
                        )}
                      </div>
                      <span className="xs:block hidden text-sm font-medium">
                        {formatPrice(item.subtotal)}
                      </span>
                    </li>
                    <Separator />
                  </div>
                ))}
              </ul>
            </AccordionContent>
          </AccordionItem>
        </Card>
      ))}
    </Accordion>
  );
};

export default OrdersList;
