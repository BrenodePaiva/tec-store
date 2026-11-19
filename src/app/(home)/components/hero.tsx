import Image from 'next/image';

import { ArrowDownIcon } from 'lucide-react';

import { ButtonLink } from '@/components/ui/button-link';

const HERO_IMAGE = 'https://utfs.io/f/baccd841-5118-4a43-b7d9-557effb39e03-otetkp.png';

const Hero = () => {
  return (
    <section className="mx-auto w-full max-w-6xl px-4 pt-10 sm:px-6 md:pt-16 lg:pt-24">
      <div className="flex flex-col items-center gap-6 text-center">
        <p className="text-muted-foreground text-xs font-medium tracking-[0.2em] uppercase md:text-sm">
          Periféricos e eletrônicos
        </p>

        <h1 className="font-heading text-4xl leading-tight font-light tracking-tight sm:text-5xl md:text-6xl lg:text-7xl">
          Equipamentos para o <span className="text-primary">seu setup</span>
        </h1>

        <p className="text-muted-foreground max-w-xl text-sm leading-relaxed sm:text-base">
          Mouses, teclados, fones e monitores das melhores marcas. Frete rápido para todo o Brasil e
          parcelamento em até 12x.
        </p>

        <ButtonLink href="#ofertas" size="lg" className="h-11 px-6 text-base">
          Ver ofertas
          <ArrowDownIcon />
        </ButtonLink>
      </div>

      <div className="relative mt-10 aspect-[4/3] w-full overflow-hidden rounded-xl sm:mt-14 md:aspect-[16/8]">
        <Image
          src={HERO_IMAGE}
          alt="Mouse gamer em destaque"
          fill
          priority
          sizes="(max-width: 768px) 100vw, (max-width: 1200px) 90vw, 1152px"
          className="object-cover"
        />
      </div>
    </section>
  );
};

export default Hero;
