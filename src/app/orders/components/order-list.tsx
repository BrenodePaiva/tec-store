'use client';

import Image from 'next/image';

import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion';
import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import type { UserOrder } from '@/lib/orders';
import { formatPrice } from '@/lib/product';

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

export function OrderList({ orders }: { orders: UserOrder[] }) {
  if (orders.length === 0) {
    return <p className="text-muted-foreground">Você ainda não fez nenhum pedido.</p>;
  }

  return (
    <Accordion multiple className="flex flex-col gap-3">
      {orders.map((order) => (
        <Card key={order.id} className="overflow-hidden">
          <AccordionItem value={order.id} className="border-0">
            <AccordionTrigger className="px-4 py-3 hover:no-underline">
              <div className="flex w-full items-center justify-between gap-4">
                <div className="flex flex-col text-left">
                  <span className="font-medium">Pedido #{order.id.slice(-8)}</span>
                  <span className="text-muted-foreground text-xs">
                    {new Date(order.createdAt).toLocaleDateString('pt-BR', {
                      dateStyle: 'long',
                    })}
                  </span>
                </div>
                <div className="flex items-center gap-3">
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
                  <li key={index} className="flex items-center gap-3">
                    {item.imageUrl && (
                      <Image
                        src={item.imageUrl}
                        alt={item.name}
                        width={48}
                        height={48}
                        className="size-12 rounded-md object-cover"
                      />
                    )}
                    <div className="flex-1">
                      <p className="text-sm font-medium">{item.name}</p>
                      <p className="text-muted-foreground text-xs">
                        Qtd: {item.quantity}
                        {item.discountPercentage > 0 &&
                          ` · ${item.discountPercentage}% de desconto`}
                      </p>
                    </div>
                    <span className="text-sm font-medium">{formatPrice(item.subtotal)}</span>
                  </li>
                ))}
              </ul>
            </AccordionContent>
          </AccordionItem>
        </Card>
      ))}
    </Accordion>
  );
}
