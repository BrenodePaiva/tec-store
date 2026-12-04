'use client';

import * as React from 'react';
import { useIMask } from 'react-imask';

import type { FactoryOpts } from 'imask';

import { Input } from '@/components/ui/input';
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
  InputGroupText,
} from '@/components/ui/input-group';

type MaskedInputProps = Omit<
  React.ComponentProps<typeof Input>,
  'value' | 'defaultValue' | 'onChange'
> & {
  mask: FactoryOpts;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  prefix?: React.ReactNode;
};

function MaskedInput({
  mask,
  defaultValue = '',
  onValueChange,
  prefix,
  ...props
}: MaskedInputProps) {
  const options = React.useMemo(() => mask, [mask]);
  const handleAccept = React.useCallback(
    (value: string) => onValueChange?.(value),
    [onValueChange],
  );

  const { ref } = useIMask<HTMLInputElement>(options, {
    defaultValue,
    onAccept: handleAccept,
  });

  if (!prefix) {
    return <Input ref={ref} defaultValue={defaultValue} {...props} />;
  }

  return (
    <InputGroup>
      <InputGroupAddon align="inline-start">
        <InputGroupText>{prefix}</InputGroupText>
      </InputGroupAddon>

      <InputGroupInput ref={ref} defaultValue={defaultValue} {...props} />
    </InputGroup>
  );
}

export { MaskedInput };
