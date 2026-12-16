import 'dotenv/config';
import { PrismaPg } from '@prisma/adapter-pg';

import { PrismaClient } from '../src/generated/prisma/client';

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL! }),
});

const description =
  'Produto de fixture para testes E2E. Dados determinísticos, sem dependência de rede ou Stripe.';

type SeedProduct = {
  name: string;
  slug: string;
  basePrice: number; // em centavos
  discountPercentage: number;
  stock: number;
  imageUrls: string[];
};

type SeedCategory = {
  name: string;
  slug: string;
  imageUrl: string;
  products: SeedProduct[];
};

const categories: SeedCategory[] = [
  {
    name: 'Periféricos E2E',
    slug: 'e2e-perifericos',
    imageUrl: 'https://utfs.io/f/857ace02-31c2-43ae-a6f3-7d97b0cb279a-e7tkok.png',
    products: [
      {
        name: 'Mouse Gamer E2E',
        slug: 'mouse-gamer-e2e',
        basePrice: 29900,
        discountPercentage: 10,
        stock: 50,
        imageUrls: ['https://utfs.io/f/baccd841-5118-4a43-b7d9-557effb39e03-otetkp.png'],
      },
      {
        name: 'Mousepad XL E2E',
        slug: 'mousepad-xl-e2e',
        basePrice: 8900,
        discountPercentage: 0,
        stock: 100,
        imageUrls: ['https://utfs.io/f/3b387596-f854-438d-85e1-faab21e83d36-n9raei.png'],
      },
    ],
  },
  {
    name: 'Áudio E2E',
    slug: 'e2e-audio',
    imageUrl: 'https://utfs.io/f/42bb73b3-4a24-4542-aee4-12fa68014dc3-e7tkon.png',
    products: [
      {
        name: 'Teclado Mecânico E2E',
        slug: 'teclado-mecanico-e2e',
        basePrice: 45900,
        discountPercentage: 15,
        stock: 25,
        imageUrls: ['https://utfs.io/f/1c84b35c-a523-4ec5-afab-07717bfb3bc0-tbfuuf.png'],
      },
      {
        name: 'Headset USB E2E',
        slug: 'headset-usb-e2e',
        basePrice: 19900,
        discountPercentage: 5,
        stock: 40,
        imageUrls: ['https://utfs.io/f/e0f86a80-3156-4327-bb51-2a421e3eeabc-cuwa00.png'],
      },
      {
        name: 'Microfone Condensador E2E',
        slug: 'microfone-condensador-e2e',
        basePrice: 34900,
        discountPercentage: 0,
        stock: 15,
        imageUrls: ['https://utfs.io/f/a4d4d15c-da43-4f54-a3b9-9487c11ed4b5-o2pxdo.png'],
      },
    ],
  },
];

async function main() {
  for (const category of categories) {
    const { products, ...categoryData } = category;

    const createdCategory = await prisma.category.upsert({
      where: { slug: category.slug },
      update: {},
      create: categoryData,
    });

    for (const product of products) {
      await prisma.product.upsert({
        where: { slug: product.slug },
        update: {},
        create: {
          name: product.name,
          slug: product.slug,
          description,
          basePrice: product.basePrice,
          discountPercentage: product.discountPercentage,
          stock: product.stock,
          isActive: true,
          categoryId: createdCategory.id,
          images: {
            create: product.imageUrls.map((imageUrl, index) => ({
              imageUrl,
              alt: product.name,
              isPrimary: index === 0,
            })),
          },
        },
      });
    }
  }

  console.log('Seed E2E completed successfully');
}

main()
  .catch((e) => {
    console.error('Error seeding E2E database:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
