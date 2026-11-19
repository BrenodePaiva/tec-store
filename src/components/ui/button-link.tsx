import type { ComponentProps } from 'react';

import Link from 'next/link';

import type { VariantProps } from 'class-variance-authority';
import { cn } from 'cn';

import { buttonVariants } from './button';

type ButtonLinkProps = VariantProps<typeof buttonVariants> &
  Omit<ComponentProps<typeof Link>, 'className'> & {
    className?: string;
  };

function ButtonLink({
  className,
  variant = 'default',
  size = 'default',
  ...props
}: ButtonLinkProps) {
  return (
    <Link
      data-slot="button"
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  );
}

export { ButtonLink };
