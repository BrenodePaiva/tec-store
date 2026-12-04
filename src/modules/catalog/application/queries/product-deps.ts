import type { ProductRepository } from '../ports/product-repository';

export type ProductQueryDeps = {
  productRepository: ProductRepository;
};
