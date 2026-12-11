'use client';

import { useEffect, useState } from 'react';

import Image from 'next/image';

import { Loader2Icon } from 'lucide-react';

import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';
import type { Product } from '@/modules/catalog/domain';

const MAIN_IMAGE_SIZES = '(max-width: 1024px) 100vw, 50vw';

/** Keeps the remaining gallery images from competing with the LCP image. */
const DEFERRED_IMAGES_DELAY_MS = 1200;

const ProductImageGallery = ({ product }: { product: Product }) => {
  const images = product.images;
  const initialIndex = Math.max(
    0,
    images.findIndex((image) => image.isPrimary),
  );

  const [activeIndex, setActiveIndex] = useState(initialIndex);
  const [loadedImageIds, setLoadedImageIds] = useState<Set<string>>(() => new Set());
  const [shouldLoadRemainingImages, setShouldLoadRemainingImages] = useState(false);

  const activeImage = images[activeIndex];
  const isActiveImageLoaded = activeImage ? loadedImageIds.has(activeImage.id) : true;

  useEffect(() => {
    const timeout = setTimeout(() => setShouldLoadRemainingImages(true), DEFERRED_IMAGES_DELAY_MS);

    return () => clearTimeout(timeout);
  }, []);

  const handleImageLoad = (imageId: string) => {
    setLoadedImageIds((previous) => {
      if (previous.has(imageId)) {
        return previous;
      }

      const next = new Set(previous);
      next.add(imageId);

      return next;
    });

    // The first image is already on screen, so the rest can start fetching.
    setShouldLoadRemainingImages(true);
  };

  if (images.length === 0) {
    return <div className="bg-muted relative aspect-square w-full overflow-hidden rounded-xl" />;
  }

  return (
    <div className="flex flex-col gap-4">
      <div
        className="bg-muted relative aspect-square w-full overflow-hidden rounded-xl"
        aria-busy={!isActiveImageLoaded}
      >
        {images.map((image, index) => {
          const isActive = index === activeIndex;
          const isInitialImage = index === initialIndex;
          const shouldRender = shouldLoadRemainingImages || isInitialImage || isActive;

          if (!shouldRender) {
            return null;
          }

          return (
            <Image
              key={image.id}
              src={image.imageUrl}
              alt={image.alt ?? product.name}
              fill
              sizes={MAIN_IMAGE_SIZES}
              preload={isInitialImage}
              loading={!isInitialImage && isActive ? 'eager' : undefined}
              onLoad={() => handleImageLoad(image.id)}
              aria-hidden={!isActive}
              className={cn(
                'object-contain p-4 transition-opacity duration-200 motion-reduce:transition-none sm:p-6',
                isActive ? 'opacity-100' : 'pointer-events-none opacity-0',
              )}
            />
          );
        })}

        {!isActiveImageLoaded && (
          <Skeleton className="pointer-events-none absolute inset-0 rounded-xl" />
        )}
      </div>

      <div className="flex flex-wrap gap-2">
        {images.map((image, index) => {
          const isActive = index === activeIndex;
          const isLoadingActiveImage = isActive && !loadedImageIds.has(image.id);

          return (
            <button
              key={image.id}
              type="button"
              onClick={() => setActiveIndex(index)}
              aria-label={`Ver imagem ${index + 1} de ${images.length}`}
              aria-pressed={isActive}
              className={cn(
                'focus-visible:ring-ring/50 bg-muted relative aspect-square h-16 w-16 shrink-0 overflow-hidden rounded-md border transition-all focus-visible:ring-3 focus-visible:outline-none',
                isActive
                  ? 'border-primary ring-1 ring-offset-1'
                  : 'border-border hover:border-primary/50',
              )}
            >
              <Image
                src={image.imageUrl}
                alt={image.alt ?? product.name}
                fill
                sizes="64px"
                className="object-contain"
              />

              {isLoadingActiveImage && (
                <span className="bg-background/60 absolute inset-0 grid place-items-center">
                  <Loader2Icon className="text-foreground size-4 animate-spin" aria-hidden />
                  <span className="sr-only">Carregando imagem</span>
                </span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
};

export default ProductImageGallery;
