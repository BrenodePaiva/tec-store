'use client';

import { useCallback, useState } from 'react';

import Image, { type ImageProps } from 'next/image';

import { ImageOffIcon } from 'lucide-react';

import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';

type ImageStatus = 'loading' | 'loaded' | 'error';

type ProductImageProps = Omit<ImageProps, 'onLoad' | 'onError'>;

const ProductImage = ({ className, alt, ...props }: ProductImageProps) => {
  const [status, setStatus] = useState<ImageStatus>('loading');

  const handleImageRef = useCallback((node: HTMLImageElement | null) => {
    // Images restored from cache can finish before hydration attaches onLoad/onError.
    if (!node?.complete) {
      return;
    }

    const nextStatus = node.naturalWidth > 0 ? 'loaded' : 'error';

    setStatus((current) => (current === 'loading' ? nextStatus : current));
  }, []);

  return (
    <>
      {status === 'loading' && (
        <Skeleton aria-hidden className="pointer-events-none absolute inset-0 rounded-xl" />
      )}

      {status === 'error' && (
        <div
          aria-hidden
          className="bg-muted text-muted-foreground absolute inset-0 grid place-items-center rounded-xl"
        >
          <ImageOffIcon className="size-6" />
        </div>
      )}

      <Image
        {...props}
        ref={handleImageRef}
        alt={alt}
        onLoad={() => setStatus('loaded')}
        onError={() => setStatus('error')}
        className={cn(
          'transition-opacity duration-300 motion-reduce:transition-none',
          status === 'loaded' ? 'opacity-100' : 'opacity-0',
          className,
        )}
      />
    </>
  );
};

export default ProductImage;
