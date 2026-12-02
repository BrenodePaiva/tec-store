'use client';

import { useState } from 'react';

import Image from 'next/image';

import type { ProductWithImages } from '@/lib/product';
import { cn } from '@/lib/utils';

const ProductImageGallery = ({ product }: { product: ProductWithImages }) => {
  const [activeIndex, setActiveIndex] = useState(0);

  const images = product.images;
  const activeImage = images[activeIndex];

  return (
    <div className="flex flex-col gap-4">
      <div className="bg-muted relative aspect-square w-full overflow-hidden rounded-xl">
        {activeImage && (
          <Image
            src={activeImage.imageUrl}
            alt={activeImage.alt ?? product.name}
            fill
            sizes="(max-width: 768px) 100vw, 50vw"
            className="object-contain"
          />
        )}
      </div>

      <div className="flex flex-wrap gap-2">
        {images.map((image, index) => (
          <button
            key={image.id}
            onClick={() => setActiveIndex(index)}
            className={cn(
              'aspect-square h-16 w-16 shrink-0 overflow-hidden rounded-md border transition-all',
              activeIndex === index
                ? 'border-primary ring-1 ring-offset-1'
                : 'border-border hover:border-primary/50',
            )}
          >
            <Image
              src={image.imageUrl}
              alt={activeImage?.alt ?? product.name}

              height={0}
              width={0}
              className="h-auto w-full"
              sizes="100vw"
            />
          </button>
        ))}
      </div>
    </div>
  );
};

export default ProductImageGallery;
