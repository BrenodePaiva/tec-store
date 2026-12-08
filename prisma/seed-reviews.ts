import 'dotenv/config';
import { PrismaPg } from '@prisma/adapter-pg';
import { randomUUID } from 'node:crypto';

import { PrismaClient } from '../src/generated/prisma/client';

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL! }),
});

const DEMO_USER_EMAILS = [
  'ana.demo@fswstore.example.com',
  'carlos.demo@fswstore.example.com',
  'mariana.demo@fswstore.example.com',
  'joao.demo@fswstore.example.com',
  'beatriz.demo@fswstore.example.com',
  'rafael.demo@fswstore.example.com',
];

const DEMO_USERS: Array<{ email: string; name: string }> = [
  { email: 'ana.demo@fswstore.example.com', name: 'Ana Silva' },
  { email: 'carlos.demo@fswstore.example.com', name: 'Carlos Souza' },
  { email: 'mariana.demo@fswstore.example.com', name: 'Mariana Oliveira' },
  { email: 'joao.demo@fswstore.example.com', name: 'João Santos' },
  { email: 'beatriz.demo@fswstore.example.com', name: 'Beatriz Lima' },
  { email: 'rafael.demo@fswstore.example.com', name: 'Rafael Gomes' },
];

type ReviewScenario = {
  userEmail: string;
  productSlug: string;
  rating: 1 | 2 | 3 | 4 | 5;
  title: string | null;
  comment: string;
  status: 'PUBLISHED' | 'HIDDEN';
};

const scenarios: ReviewScenario[] = [
  // logitech-mx-master-3s (3 avaliações)
  {
    userEmail: 'ana.demo@fswstore.example.com',
    productSlug: 'logitech-mx-master-3s',
    rating: 5,
    title: 'Excelente custo-benefício',
    comment: 'O mouse é muito preciso e confortável para longas sessões de trabalho.',
    status: 'PUBLISHED',
  },
  {
    userEmail: 'carlos.demo@fswstore.example.com',
    productSlug: 'logitech-mx-master-3s',
    rating: 4,
    title: 'Muito bom para produtividade',
    comment: 'Ergonomia nota 10, roda bem em várias superfícies.',
    status: 'PUBLISHED',
  },
  {
    userEmail: 'mariana.demo@fswstore.example.com',
    productSlug: 'logitech-mx-master-3s',
    rating: 5,
    title: null,
    comment: 'Preciso e silencioso, recomendo.',
    status: 'PUBLISHED',
  },

  // logitech-pro-x-superlight (3 avaliações)
  {
    userEmail: 'ana.demo@fswstore.example.com',
    productSlug: 'logitech-pro-x-superlight',
    rating: 5,
    title: 'Leve e responsivo',
    comment: 'Ideal para jogos competitivos. Sensor excelente.',
    status: 'PUBLISHED',
  },
  {
    userEmail: 'carlos.demo@fswstore.example.com',
    productSlug: 'logitech-pro-x-superlight',
    rating: 5,
    title: null,
    comment: 'Pesou pouco na mochila, cliques macios.',
    status: 'PUBLISHED',
  },
  {
    userEmail: 'joao.demo@fswstore.example.com',
    productSlug: 'logitech-pro-x-superlight',
    rating: 4,
    title: 'Bom mouse gamer',
    comment: 'Cumpre o que promete, bateria dura bastante.',
    status: 'PUBLISHED',
  },

  // logitech-g305-lightspeed (3 avaliações)
  {
    userEmail: 'carlos.demo@fswstore.example.com',
    productSlug: 'logitech-g305-lightspeed',
    rating: 2,
    title: 'Não recomendo',
    comment: 'O clique esquerdo começou a dar dupla pressão após duas semanas.',
    status: 'PUBLISHED',
  },
  {
    userEmail: 'mariana.demo@fswstore.example.com',
    productSlug: 'logitech-g305-lightspeed',
    rating: 3,
    title: 'Custo-benefício ok',
    comment: 'Funciona, mas o plástico parece frágil.',
    status: 'PUBLISHED',
  },
  {
    userEmail: 'beatriz.demo@fswstore.example.com',
    productSlug: 'logitech-g305-lightspeed',
    rating: 4,
    title: 'Bom para o preço',
    comment: 'Leve e sem fio, atende bem ao dia a dia.',
    status: 'PUBLISHED',
  },

  // hyperx-pulsefire-dart (3 avaliações)
  {
    userEmail: 'joao.demo@fswstore.example.com',
    productSlug: 'hyperx-pulsefire-dart',
    rating: 4,
    title: 'Muito bom para produtividade',
    comment: 'Confortável e precisa, conecta fácil pelo Bluetooth.',
    status: 'PUBLISHED',
  },
  {
    userEmail: 'beatriz.demo@fswstore.example.com',
    productSlug: 'hyperx-pulsefire-dart',
    rating: 4,
    title: null,
    comment: 'Design bonito e cliques silenciosos.',
    status: 'PUBLISHED',
  },
  {
    userEmail: 'rafael.demo@fswstore.example.com',
    productSlug: 'hyperx-pulsefire-dart',
    rating: 5,
    title: 'Excelente mouse',
    comment: 'Bateria dura muito, uso no trabalho e em casa.',
    status: 'PUBLISHED',
  },

  // razer-deathadder-v2-pro (3 avaliações)
  {
    userEmail: 'mariana.demo@fswstore.example.com',
    productSlug: 'razer-deathadder-v2-pro',
    rating: 3,
    title: 'Ergonomia estranha',
    comment: 'Não se adaptou bem à minha mão, porém é preciso.',
    status: 'PUBLISHED',
  },
  {
    userEmail: 'joao.demo@fswstore.example.com',
    productSlug: 'razer-deathadder-v2-pro',
    rating: 4,
    title: 'Bom mouse gamer',
    comment: 'Sensor responde rápido, fio é um incômodo.',
    status: 'PUBLISHED',
  },
  {
    userEmail: 'beatriz.demo@fswstore.example.com',
    productSlug: 'razer-deathadder-v2-pro',
    rating: 4,
    title: null,
    comment: 'Confortável para mãos grandes.',
    status: 'PUBLISHED',
  },

  // logitech-mx-keys-mini (3 avaliações)
  {
    userEmail: 'ana.demo@fswstore.example.com',
    productSlug: 'logitech-mx-keys-mini',
    rating: 4,
    title: 'Teclado compacto ótimo',
    comment: 'Gostei do tamanho, mas falta luz de fundo mais forte.',
    status: 'PUBLISHED',
  },
  {
    userEmail: 'carlos.demo@fswstore.example.com',
    productSlug: 'logitech-mx-keys-mini',
    rating: 5,
    title: null,
    comment: 'Teclas macias e construção sólida.',
    status: 'PUBLISHED',
  },
  {
    userEmail: 'mariana.demo@fswstore.example.com',
    productSlug: 'logitech-mx-keys-mini',
    rating: 4,
    title: 'Bom teclado',
    comment: 'Compacto e funciona bem com múltiplos dispositivos.',
    status: 'PUBLISHED',
  },

  // logitech-mx-keys-s (3 avaliações)
  {
    userEmail: 'ana.demo@fswstore.example.com',
    productSlug: 'logitech-mx-keys-s',
    rating: 5,
    title: 'Teclado premium',
    comment: 'Iluminação inteligente e digitação confortável.',
    status: 'PUBLISHED',
  },
  {
    userEmail: 'joao.demo@fswstore.example.com',
    productSlug: 'logitech-mx-keys-s',
    rating: 5,
    title: null,
    comment: 'Melhor teclado que já usei para trabalho.',
    status: 'PUBLISHED',
  },
  {
    userEmail: 'beatriz.demo@fswstore.example.com',
    productSlug: 'logitech-mx-keys-s',
    rating: 5,
    title: 'Perfeito',
    comment: 'Iluminação se adapta ao ambiente, teclas ótimas.',
    status: 'PUBLISHED',
  },

  // logitech-pop-keys (3 avaliações)
  {
    userEmail: 'mariana.demo@fswstore.example.com',
    productSlug: 'logitech-pop-keys',
    rating: 3,
    title: 'Bonito, mas barulhento',
    comment: 'Teclas mecânicas fazem muito barulho para escritório.',
    status: 'PUBLISHED',
  },
  {
    userEmail: 'joao.demo@fswstore.example.com',
    productSlug: 'logitech-pop-keys',
    rating: 3,
    title: null,
    comment: 'Visual divertido, mas a digitação é alta.',
    status: 'PUBLISHED',
  },
  {
    userEmail: 'beatriz.demo@fswstore.example.com',
    productSlug: 'logitech-pop-keys',
    rating: 4,
    title: 'Teclado divertido',
    comment: 'Emojis dedicados são úteis para conversas.',
    status: 'PUBLISHED',
  },

  // logitech-mx-mechanical (3 avaliações)
  {
    userEmail: 'rafael.demo@fswstore.example.com',
    productSlug: 'logitech-mx-mechanical',
    rating: 5,
    title: 'Excelente teclado mecânico',
    comment: 'Teclas Tactile Quiet, ótimo para escrever bastante.',
    status: 'PUBLISHED',
  },
  {
    userEmail: 'ana.demo@fswstore.example.com',
    productSlug: 'logitech-mx-mechanical',
    rating: 4,
    title: null,
    comment: 'Construção robusta, digitação agradável.',
    status: 'PUBLISHED',
  },
  {
    userEmail: 'carlos.demo@fswstore.example.com',
    productSlug: 'logitech-mx-mechanical',
    rating: 5,
    title: 'Mecânico silencioso',
    comment: 'Não incomoda colegas de escritório.',
    status: 'PUBLISHED',
  },

  // epomaker-th80 (3 avaliações)
  {
    userEmail: 'joao.demo@fswstore.example.com',
    productSlug: 'epomaker-th80',
    rating: 4,
    title: 'Bom teclado custom',
    comment: 'Hot-swap e layout compacto, vale a pena.',
    status: 'PUBLISHED',
  },
  {
    userEmail: 'mariana.demo@fswstore.example.com',
    productSlug: 'epomaker-th80',
    rating: 3,
    title: null,
    comment: 'Software de configuração é confuso.',
    status: 'PUBLISHED',
  },
  {
    userEmail: 'beatriz.demo@fswstore.example.com',
    productSlug: 'epomaker-th80',
    rating: 4,
    title: 'Teclado legal',
    comment: 'Iluminação RGB bonita, teclas agradáveis.',
    status: 'PUBLISHED',
  },

  // redragon-gamer-ashe (3 avaliações)
  {
    userEmail: 'rafael.demo@fswstore.example.com',
    productSlug: 'redragon-gamer-ashe',
    rating: 2,
    title: 'Não duradouro',
    comment: 'Começou a apresentar falhas nas teclas após um mês.',
    status: 'PUBLISHED',
  },
  {
    userEmail: 'carlos.demo@fswstore.example.com',
    productSlug: 'redragon-gamer-ashe',
    rating: 3,
    title: null,
    comment: 'Iluminação bonita, mas teclas são duras.',
    status: 'PUBLISHED',
  },
  {
    userEmail: 'joao.demo@fswstore.example.com',
    productSlug: 'redragon-gamer-ashe',
    rating: 3,
    title: 'Teclado básico',
    comment: 'Cumpre o básico para jogos casuais.',
    status: 'PUBLISHED',
  },

  // logitech-zone-vibe-100 (3 avaliações)
  {
    userEmail: 'mariana.demo@fswstore.example.com',
    productSlug: 'logitech-zone-vibe-100',
    rating: 3,
    title: 'Bom, mas caro',
    comment: 'Som razoável para o preço, microfone deixa a desejar.',
    status: 'HIDDEN',
  },
  {
    userEmail: 'ana.demo@fswstore.example.com',
    productSlug: 'logitech-zone-vibe-100',
    rating: 3,
    title: null,
    comment: 'Confortável para reuniões curtas.',
    status: 'PUBLISHED',
  },
  {
    userEmail: 'carlos.demo@fswstore.example.com',
    productSlug: 'logitech-zone-vibe-100',
    rating: 2,
    title: 'Microfone fraco',
    comment: 'Ouvintes reclamam que escutam pouco minha voz.',
    status: 'PUBLISHED',
  },

  // logitech-pro-x-2-lightspeed (3 avaliações)
  {
    userEmail: 'carlos.demo@fswstore.example.com',
    productSlug: 'logitech-pro-x-2-lightspeed',
    rating: 5,
    title: 'Leve e responsivo',
    comment: 'Ideal para jogos competitivos. Sensor excelente.',
    status: 'PUBLISHED',
  },
  {
    userEmail: 'rafael.demo@fswstore.example.com',
    productSlug: 'logitech-pro-x-2-lightspeed',
    rating: 5,
    title: null,
    comment: 'Microfone desmontável é um diferencial.',
    status: 'PUBLISHED',
  },
  {
    userEmail: 'beatriz.demo@fswstore.example.com',
    productSlug: 'logitech-pro-x-2-lightspeed',
    rating: 4,
    title: 'Bom headset',
    comment: 'Confortável para longas sessões de jogo.',
    status: 'PUBLISHED',
  },

  // logitech-astro-a30 (3 avaliações)
  {
    userEmail: 'joao.demo@fswstore.example.com',
    productSlug: 'logitech-astro-a30',
    rating: 4,
    title: 'Som imersivo',
    comment: 'Bom para jogos e filmes, base de carregamento prática.',
    status: 'PUBLISHED',
  },
  {
    userEmail: 'mariana.demo@fswstore.example.com',
    productSlug: 'logitech-astro-a30',
    rating: 4,
    title: null,
    comment: 'Áudio nítido, conecta em múltiplas plataformas.',
    status: 'PUBLISHED',
  },
  {
    userEmail: 'ana.demo@fswstore.example.com',
    productSlug: 'logitech-astro-a30',
    rating: 5,
    title: 'Excelente áudio',
    comment: 'Isolamento acústico muito bom.',
    status: 'PUBLISHED',
  },

  // logitech-zone-wired-earbuds (3 avaliações)
  {
    userEmail: 'beatriz.demo@fswstore.example.com',
    productSlug: 'logitech-zone-wired-earbuds',
    rating: 2,
    title: 'Fio limita',
    comment: 'Som aceitável, mas o fio é um incômodo.',
    status: 'PUBLISHED',
  },
  {
    userEmail: 'rafael.demo@fswstore.example.com',
    productSlug: 'logitech-zone-wired-earbuds',
    rating: 2,
    title: null,
    comment: 'Conforto abaixo do esperado.',
    status: 'PUBLISHED',
  },
  {
    userEmail: 'carlos.demo@fswstore.example.com',
    productSlug: 'logitech-zone-wired-earbuds',
    rating: 3,
    title: 'Ouvido bom para trabalho',
    comment: 'Microfone integrado ajuda em calls.',
    status: 'PUBLISHED',
  },

  // hyperx-cloud-stinger-2 (3 avaliações)
  {
    userEmail: 'joao.demo@fswstore.example.com',
    productSlug: 'hyperx-cloud-stinger-2',
    rating: 3,
    title: 'Bom headset inicial',
    comment: 'Confortável, mas o som é apenas mediano.',
    status: 'PUBLISHED',
  },
  {
    userEmail: 'mariana.demo@fswstore.example.com',
    productSlug: 'hyperx-cloud-stinger-2',
    rating: 4,
    title: null,
    comment: 'Leve e cumpre bem o papel nos jogos.',
    status: 'PUBLISHED',
  },
  {
    userEmail: 'ana.demo@fswstore.example.com',
    productSlug: 'hyperx-cloud-stinger-2',
    rating: 4,
    title: 'Custo-benefício bom',
    comment: 'Preço justo para a qualidade entregue.',
    status: 'PUBLISHED',
  },

  // razer-kraken-x (3 avaliações)
  {
    userEmail: 'rafael.demo@fswstore.example.com',
    productSlug: 'razer-kraken-x',
    rating: 3,
    title: 'Som médio',
    comment: 'Áudio estéreo razoável, microfone ok.',
    status: 'PUBLISHED',
  },
  {
    userEmail: 'carlos.demo@fswstore.example.com',
    productSlug: 'razer-kraken-x',
    rating: 3,
    title: null,
    comment: 'Confortável, mas aperto um pouco após horas.',
    status: 'PUBLISHED',
  },
  {
    userEmail: 'beatriz.demo@fswstore.example.com',
    productSlug: 'razer-kraken-x',
    rating: 3,
    title: 'Headset básico',
    comment: 'Cumpre o básico para quem começa.',
    status: 'PUBLISHED',
  },

  // logitech-dock (3 avaliações)
  {
    userEmail: 'ana.demo@fswstore.example.com',
    productSlug: 'logitech-dock',
    rating: 5,
    title: 'Perfeito para home office',
    comment: 'Conecta tudo com um único cabo. Muito prático.',
    status: 'PUBLISHED',
  },
  {
    userEmail: 'joao.demo@fswstore.example.com',
    productSlug: 'logitech-dock',
    rating: 5,
    title: null,
    comment: 'Monitores, rede e periféricos em um só lugar.',
    status: 'PUBLISHED',
  },
  {
    userEmail: 'mariana.demo@fswstore.example.com',
    productSlug: 'logitech-dock',
    rating: 5,
    title: 'Estação de trabalho completa',
    comment: 'Elimina a bagunça de cabos na mesa.',
    status: 'PUBLISHED',
  },

  // sony-xb43-extra-bass (3 avaliações)
  {
    userEmail: 'rafael.demo@fswstore.example.com',
    productSlug: 'sony-xb43-extra-bass',
    rating: 4,
    title: 'Bom som com graves',
    comment: 'Extra Bass entrega o que promete para festas.',
    status: 'PUBLISHED',
  },
  {
    userEmail: 'ana.demo@fswstore.example.com',
    productSlug: 'sony-xb43-extra-bass',
    rating: 4,
    title: null,
    comment: 'Bateria dura bastante, volume alto.',
    status: 'PUBLISHED',
  },
  {
    userEmail: 'carlos.demo@fswstore.example.com',
    productSlug: 'sony-xb43-extra-bass',
    rating: 4,
    title: 'Caixa potente',
    comment: 'Boa para uso externo, graves marcantes.',
    status: 'PUBLISHED',
  },
];

async function findProductIdBySlug(slug: string): Promise<string | null> {
  const product = await prisma.product.findUnique({
    where: { slug },
    select: { id: true },
  });
  return product?.id ?? null;
}

async function ensureUser(email: string, name: string): Promise<string> {
  const existing = await prisma.user.findUnique({ where: { email }, select: { id: true } });
  if (existing) return existing.id;

  const created = await prisma.user.create({
    data: { id: randomUUID(), email, name, emailVerified: true },
    select: { id: true },
  });
  return created.id;
}

async function createPaidOrderForProduct(
  userId: string,
  productId: string,
  createdAt: Date,
): Promise<{ orderId: string; unitPrice: number }> {
  const product = await prisma.product.findUnique({
    where: { id: productId },
    select: {
      id: true,
      name: true,
      slug: true,
      basePrice: true,
      discountPercentage: true,
      images: { select: { imageUrl: true, isPrimary: true } },
    },
  });
  if (!product) throw new Error(`Produto não encontrado: ${productId}`);

  const unitPrice = Math.round(Number(product.basePrice) * 100);
  const discountPercentage = product.discountPercentage;
  const primaryImage = product.images.find((image) => image.isPrimary) ?? product.images[0];

  // O Order exige um StripeCustomer vinculado.
  await prisma.stripeCustomer.upsert({
    where: { userId },
    update: {},
    create: {
      id: randomUUID(),
      userId,
      stripeCustomerId: `seed_customer_${userId}`,
    },
  });

  const order = await prisma.order.create({
    data: {
      userId,
      stripeCustomerId: `seed_customer_${userId}`,
      amount: unitPrice,
      currency: 'BRL',
      status: 'PAID',
      createdAt,
      orderItems: {
        create: [
          {
            productId,
            productName: product.name,
            productSlug: product.slug,
            productImageUrl: primaryImage?.imageUrl ?? null,
            quantity: 1,
            unitPrice,
            discountPercentage,
            subtotal: unitPrice,
          },
        ],
      },
    },
    select: { id: true },
  });

  return { orderId: order.id, unitPrice };
}

async function recalculateProductRating(productId: string): Promise<void> {
  const aggregate = await prisma.review.aggregate({
    where: { productId, status: 'PUBLISHED' },
    _avg: { rating: true },
    _count: { _all: true },
  });

  await prisma.product.update({
    where: { id: productId },
    data: {
      ratingAverage: Math.round((aggregate._avg.rating ?? 0) * 100) / 100,
      ratingCount: aggregate._count._all,
    },
  });
}

async function main() {
  // Idempotente: remove dados de demo de execuções anteriores (ordem respeita FKs/SetNull).
  await prisma.reviewHelpfulVote.deleteMany({
    where: { user: { email: { in: DEMO_USER_EMAILS } } },
  });
  await prisma.reviewReply.deleteMany({
    where: { review: { user: { email: { in: DEMO_USER_EMAILS } } } },
  });
  await prisma.review.deleteMany({
    where: { user: { email: { in: DEMO_USER_EMAILS } } },
  });
  await prisma.order.deleteMany({
    where: { user: { email: { in: DEMO_USER_EMAILS } } },
  });
  await prisma.user.deleteMany({
    where: { email: { in: DEMO_USER_EMAILS } },
  });

  const productIds = new Map<string, string>(); // slug -> id
  for (const scenario of scenarios) {
    if (productIds.has(scenario.productSlug)) continue;

    const productId = await findProductIdBySlug(scenario.productSlug);
    if (!productId) {
      console.warn(`Produto não encontrado, pulando cenário: ${scenario.productSlug}`);
      continue;
    }
    productIds.set(scenario.productSlug, productId);
  }

  const evaluatedProductIds = new Set<string>();
  let scenarioIndex = 0;

  for (const scenario of scenarios) {
    const productId = productIds.get(scenario.productSlug);
    if (!productId) continue;

    const userId = await ensureUser(
      scenario.userEmail,
      DEMO_USERS.find((u) => u.email === scenario.userEmail)!.name,
    );

    // Espalha os pedidos das avaliações ao longo dos últimos ~90 dias para
    // não concentrar todo o volume em um único dia no dashboard.
    const createdAt = new Date();
    createdAt.setDate(createdAt.getDate() - (3 + ((scenarioIndex * 13) % 85)));
    createdAt.setHours(10 + (scenarioIndex % 8), (scenarioIndex * 17) % 60, 0, 0);
    scenarioIndex += 1;

    const { orderId } = await createPaidOrderForProduct(userId, productId, createdAt);

    // O unique [productId, userId] garante uma avaliação por usuário/produto.
    await prisma.review.create({
      data: {
        productId,
        userId,
        orderId,
        rating: scenario.rating,
        title: scenario.title,
        comment: scenario.comment,
        status: scenario.status,
      },
    });

    evaluatedProductIds.add(productId);
    console.log(
      `Avaliação criada: ${scenario.userEmail} → ${scenario.productSlug} (${scenario.rating}★, ${scenario.status})`,
    );
  }

  // Recalcula média e contagem denormalizadas nos produtos avaliados.
  for (const productId of evaluatedProductIds) {
    await recalculateProductRating(productId);
    console.log(`Rating recalculado para o produto ${productId}`);
  }

  // Resposta da loja na avaliação ocultada da Mariana (destaque no painel admin).
  const storeUserId = await ensureUser('loja@fswstore.example.com', 'FSW Store');
  const hiddenReview = await prisma.review.findFirst({
    where: {
      user: { email: 'mariana.demo@fswstore.example.com' },
      status: 'HIDDEN',
    },
    select: { id: true },
  });
  if (hiddenReview) {
    await prisma.reviewReply.upsert({
      where: { reviewId: hiddenReview.id },
      update: {
        content: 'Olá Mariana, entraremos em contato para verificar o microfone do fone de ouvido.',
        authorId: storeUserId,
      },
      create: {
        reviewId: hiddenReview.id,
        authorId: storeUserId,
        content: 'Olá Mariana, entraremos em contato para verificar o microfone do fone de ouvido.',
      },
    });
    console.log('Resposta da loja criada na avaliação oculta.');
  }

  // Votos úteis entre os usuários de demo (em algumas avaliações publicadas).
  const voteCandidates = await prisma.review.findMany({
    where: {
      status: 'PUBLISHED',
      user: { email: { in: DEMO_USER_EMAILS } },
    },
    select: { id: true, userId: true },
    take: 10,
  });
  for (const review of voteCandidates) {
    const author = await prisma.user.findUnique({
      where: { id: review.userId },
      select: { email: true },
    });
    const voter = DEMO_USERS.find((u) => u.email !== author?.email)!;
    try {
      await prisma.reviewHelpfulVote.create({
        data: { reviewId: review.id, userId: await ensureUser(voter.email, voter.name) },
      });
    } catch {
      // Ignora votos duplicados (unique [reviewId, userId]).
    }
  }
  console.log('Votos úteis de demo criados.');

  console.log('Seed de avaliações concluído com sucesso');
}

main()
  .catch((e) => {
    console.error('Erro ao executar seed de avaliações:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
