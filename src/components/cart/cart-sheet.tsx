'use client';

import Image from 'next/image';

import { MinusIcon, PlusIcon, ShoppingCartIcon, Trash2Icon } from 'lucide-react';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Sheet,
  SheetContent,
  SheetFooter,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet';
import { toast } from '@/components/ui/toast';
import { useCart } from '@/lib/cart';
import { formatPrice } from '@/lib/product';
import { cn } from '@/lib/utils';

type CartSheetProps = {
  className?: string;
};

const CartSheet = ({ className }: CartSheetProps) => {
  const { items, itemCount, subtotal, removeItem, updateQuantity } = useCart();

  const handleRemove = (productId: string, name: string) => {
    removeItem(productId);
    toast.add({
      title: 'Removido do carrinho',
      description: name,
      type: 'info',
      timeout: 2000,
    });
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
        <div className="flex-1 overflow-y-auto px-4">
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
                    <span className="text-sm font-bold">{formatPrice(item.unitPrice)}</span>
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
        </div>
        <SheetFooter>
          <div className="flex items-center justify-between text-sm font-medium">
            <span>Subtotal</span>
            <span>{formatPrice(subtotal)}</span>
          </div>
          <Button className="w-full" disabled={items.length === 0}>
            Finalizar compra
          </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
};

export default CartSheet;
