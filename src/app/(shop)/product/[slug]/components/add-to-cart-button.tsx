'use client';

import { Button } from '@/components/ui/button';
import { toast } from '@/components/ui/toast';
import { cn } from '@/lib/utils';
import { addItem, type AddToCartInput } from '@/modules/cart';

type AddToCartButtonProps = {
  product: AddToCartInput;
  disabled?: boolean;
  className?: string;
};

const AddToCartButton = ({ product, disabled, className }: AddToCartButtonProps) => {
  const handleClick = () => {
    if (disabled) return;
    addItem(product, 1);
    toast.add({
      title: 'Adicionado ao carrinho',
      description: product.name,
      type: 'success',
      timeout: 3000,
    });
  };

  return (
    <Button disabled={disabled} className={cn('mb-2 w-full', className)} onClick={handleClick}>
      {disabled ? 'Esgotado' : 'Adicionar ao carrinho'}
    </Button>
  );
};

export default AddToCartButton;
