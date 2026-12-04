import Image from 'next/image';

import { PackageIcon } from 'lucide-react';

import { TableRow, TableCell } from '@/components/ui/table';
import type { AdminCategory } from '@/modules/catalog/domain';

import CategoryRowActions from './category-row-actions';

const CategoryRow = ({ category }: { category: AdminCategory }) => {
  return (
    <TableRow>
      <TableCell>
        <div className="flex items-center gap-3">
          <div className="bg-muted relative flex size-10 shrink-0 items-center justify-center overflow-hidden rounded-md">
            {category.imageUrl ? (
              <Image src={category.imageUrl} alt="" fill sizes="40px" className="object-cover" />
            ) : (
              <PackageIcon className="text-muted-foreground size-5" />
            )}
          </div>

          <div className="flex min-w-0 flex-col">
            <span className="max-w-56 truncate font-medium">{category.name}</span>
            <span className="text-muted-foreground max-w-56 truncate text-xs">{category.slug}</span>
          </div>
        </div>
      </TableCell>

      <TableCell>
        {category.description ? (
          <div className="max-w-48 truncate">{category.description}</div>
        ) : (
          <span className="text-muted-foreground text-xs">—</span>
        )}
      </TableCell>

      <TableCell className="tabular-nums">{category.productCount}</TableCell>

      <TableCell className="w-10">
        <CategoryRowActions category={category} productCount={category.productCount} />
      </TableCell>
    </TableRow>
  );
};

export default CategoryRow;
