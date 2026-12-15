'use client';

import { useState } from 'react';

import Image from 'next/image';

import { MinusIcon, PlusIcon, ShoppingCartIcon, Trash2Icon } from 'lucide-react';

import { createCheckoutSession, type CheckoutErrorCode } from '@/actions/checkout';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import {
  Sheet,
  SheetContent,
  SheetFooter,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet';
import { toast } from '@/components/ui/toast';
import { useSession, signIn } from '@/lib/auth-client';
import { cn } from '@/lib/utils';
import { useCart } from '@/modules/cart';
import { formatMoney } from '@/shared/domain/money';

type CartSheetProps = {
  className?: string;
};

const CHECKOUT_ERROR_TITLES: Record<CheckoutErrorCode, string> = {
  UNAUTHENTICATED: 'Faça login para finalizar a compra',
  INVALID_CART: 'Revise o carrinho',
  EMPTY_CART: 'Seu carrinho está vazio',
  INSUFFICIENT_STOCK: 'Estoque insuficiente',
  PRODUCT_UNAVAILABLE: 'Produto indisponível',
  CHECKOUT_FAILED: 'Não foi possível iniciar o checkout',
};

const CartSheet = ({ className }: CartSheetProps) => {
  const { data: session } = useSession();
  const { items, itemCount, subtotal, discount, delivery, total, removeItem, updateQuantity } =
    useCart();
  const [loading, setLoading] = useState(false);

  const handleRemove = (productId: string, name: string) => {
    removeItem(productId);
    toast.add({
      title: 'Removido do carrinho',
      description: name,
      type: 'info',
      timeout: 2000,
    });
  };

  const handleCheckout = async () => {
    if (items.length === 0) return;

    if (!session?.user) {
      toast.add({
        title: 'Faça login para finalizar a compra',
        description: 'Entre com sua conta Google para continuar.',
        type: 'info',
        timeout: 3000,
      });
      try {
        await signIn.social({ provider: 'google', callbackURL: window.location.href });
      } catch (err) {
        console.error(err);
      }
      return;
    }

    setLoading(true);
    try {
      const checkoutItems = items.map((item) => ({
        productId: item.productId,
        quantity: item.quantity,
      }));

      const result = await createCheckoutSession({
        items: checkoutItems,
        idempotencyKey: crypto.randomUUID(),
      });

      if ('error' in result) {
        toast.add({
          title: CHECKOUT_ERROR_TITLES[result.code],
          description: result.error,
          type: 'error',
          timeout: 5000,
        });
        return;
      }

      window.location.href = result.url;
    } catch (err) {
      toast.add({
        title: 'Erro ao criar checkout',
        description: 'Tente novamente em instantes.',
        type: 'error',
        timeout: 4000,
      });
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Sheet>
      <SheetTrigger
        render={
          <Button
            size="icon"
            variant="outline"
            aria-label="Abrir carrinho"
            className={cn('relative', className)}
          />
        }
      >
        <ShoppingCartIcon />
        {itemCount > 0 && (
          <Badge className="absolute -top-1 -right-1 h-5 min-w-5 px-1 text-[10px]">
            {itemCount}
          </Badge>
        )}
      </SheetTrigger>
      <SheetContent side="right" className="w-full sm:max-w-md">
        <SheetHeader>
          <SheetTitle>Carrinho</SheetTitle>
        </SheetHeader>
        <ScrollArea className="min-h-0 flex-1 px-4">
          {items.length === 0 ? (
            <p className="text-muted-foreground py-8 text-center text-sm">
              Seu carrinho está vazio.
            </p>
          ) : (
            <ul className="flex flex-col gap-4">
              {items.map((item) => (
                <li key={item.productId} className="flex gap-3">
                  <div className="bg-muted relative h-16 w-16 shrink-0 overflow-hidden rounded-md">
                    {item.imageUrl && (
                      <Image
                        src={item.imageUrl}
                        alt={item.name}
                        fill
                        sizes="64px"
                        className="object-contain"
                      />
                    )}
                  </div>
                  <div className="flex flex-1 flex-col gap-1">
                    <span className="line-clamp-2 text-sm font-medium">{item.name}</span>
                    <span className="text-sm font-bold">{formatMoney(item.unitPrice)}</span>
                    <div className="flex items-center gap-2">
                      <Button
                        size="icon-sm"
                        variant="outline"
                        onClick={() => updateQuantity(item.productId, item.quantity - 1)}
                      >
                        <MinusIcon />
                      </Button>
                      <span className="w-6 text-center text-sm">{item.quantity}</span>
                      <Button
                        size="icon-sm"
                        variant="outline"
                        onClick={() => updateQuantity(item.productId, item.quantity + 1)}
                      >
                        <PlusIcon />
                      </Button>
                      <Button
                        size="icon-sm"
                        variant="ghost"
                        onClick={() => handleRemove(item.productId, item.name)}
                      >
                        <Trash2Icon />
                      </Button>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </ScrollArea>
        <SheetFooter>
          {items.length > 0 && (
            <>
              <div className="flex flex-col gap-1 text-sm *:py-2.5">
                <div className="flex items-center justify-between border-t pt-1">
                  <span>Subtotal</span>
                  <span>{formatMoney(subtotal)}</span>
                </div>
                {discount.amount > 0 && (
                  <div className="flex items-center justify-between border-t pt-1">
                    <span>Desconto</span>
                    <span className="text-green-600">-{formatMoney(discount)}</span>
                  </div>
                )}
                <div className="flex items-center justify-between border-t pt-1">
                  <span>Entrega</span>
                  <span>{delivery.amount > 0 ? formatMoney(delivery) : 'Grátis'}</span>
                </div>
                <div className="flex items-center justify-between border-t pt-1 font-medium">
                  <span>Total</span>
                  <span>{formatMoney(total)}</span>
                </div>
              </div>
              <Button
                className="w-full"
                disabled={items.length === 0 || loading}
                onClick={handleCheckout}
              >
                {loading ? 'Redirecionando...' : 'Finalizar compra'}
              </Button>
            </>
          )}
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
};

export default CartSheet;
