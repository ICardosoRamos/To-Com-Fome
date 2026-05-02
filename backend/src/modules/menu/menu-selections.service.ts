import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { MenuLineSelectionsDto } from './dto/menu-line-selections.dto';

const MAX_SELECTION_DEPTH = 8;

export type MenuOptionsSnapshotV1 = {
  v: 1;
  menuItemId: string;
  name: string;
  groups: Array<{
    id: string;
    name: string;
    selected: Array<{
      id: string;
      name: string;
      priceDelta: string;
      nested?: MenuOptionsSnapshotV1;
    }>;
  }>;
};

function decimalStr(d: Prisma.Decimal) {
  return d.toFixed(2);
}

function summarizeSnapshot(s: MenuOptionsSnapshotV1): string {
  const parts: string[] = [];
  for (const g of s.groups) {
    const bits = g.selected.map((o) => {
      let x = o.name;
      if (o.nested) {
        const inner = summarizeSnapshot(o.nested);
        if (inner) x = `${x} (${inner})`;
      }
      return x;
    });
    if (bits.length) {
      parts.push(`${g.name}: ${bits.join(', ')}`);
    }
  }
  return parts.join(' · ');
}

function normalizeForKey(raw: MenuLineSelectionsDto | undefined): unknown {
  if (!raw?.groups?.length) return null;
  return raw.groups
    .map((g) => ({
      groupId: g.groupId,
      selected: [...g.selected]
        .sort((a, b) => a.optionId.localeCompare(b.optionId))
        .map((s) => ({
          optionId: s.optionId,
          nested: normalizeForKey(s.nested),
        })),
    }))
    .sort((a, b) => a.groupId.localeCompare(b.groupId));
}

@Injectable()
export class MenuSelectionsService {
  constructor(private readonly prisma: PrismaService) {}

  selectionsKey(raw: MenuLineSelectionsDto | undefined): string {
    return JSON.stringify(normalizeForKey(raw));
  }

  /**
   * Valida escolhas contra o cardápio e devolve preço unitário final + snapshot para persistir.
   */
  async resolveSelectionsForLine(
    storeId: string,
    menuItemId: string,
    raw: MenuLineSelectionsDto | undefined,
    depth = 0,
  ): Promise<{
    unitPrice: Prisma.Decimal;
    optionsSnapshot: MenuOptionsSnapshotV1 | null;
    summaryTail: string;
  }> {
    if (depth > MAX_SELECTION_DEPTH) {
      throw new BadRequestException('Seleções aninhadas demais');
    }

    const seenInputGroups = new Set<string>();
    for (const g of raw?.groups ?? []) {
      if (seenInputGroups.has(g.groupId)) {
        throw new BadRequestException('Grupo repetido na seleção');
      }
      seenInputGroups.add(g.groupId);
    }

    const item = await this.prisma.menuItem.findFirst({
      where: { id: menuItemId, storeId },
      include: {
        modifierGroups: {
          orderBy: [{ sortOrder: 'asc' }, { id: 'asc' }],
          include: {
            options: {
              orderBy: [{ sortOrder: 'asc' }, { id: 'asc' }],
            },
          },
        },
      },
    });
    if (!item) {
      throw new NotFoundException('Menu item not found');
    }
    if (!item.isAvailable) {
      throw new BadRequestException('Item indisponível');
    }

    const dbGroups = item.modifierGroups;
    const dbGroupIds = new Set(dbGroups.map((g) => g.id));
    for (const g of raw?.groups ?? []) {
      if (!dbGroupIds.has(g.groupId)) {
        throw new BadRequestException('Grupo de opções inválido para este item');
      }
    }

    if (dbGroups.length === 0) {
      if (raw?.groups?.some((g) => g.selected?.length)) {
        throw new BadRequestException('Este item não possui opções configuráveis');
      }
      return {
        unitPrice: item.price,
        optionsSnapshot: null,
        summaryTail: '',
      };
    }

    let unitPrice = new Prisma.Decimal(item.price);
    const snapshotGroups: MenuOptionsSnapshotV1['groups'] = [];

    for (const g of dbGroups) {
      const inputGroup = raw?.groups?.find((x) => x.groupId === g.id);
      const selected = inputGroup?.selected ?? [];
      const optionIds = selected.map((s) => s.optionId);
      if (new Set(optionIds).size !== optionIds.length) {
        throw new BadRequestException(`Opção repetida no grupo "${g.name}"`);
      }
      if (selected.length < g.minSelect) {
        throw new BadRequestException(
          `Escolha ao menos ${g.minSelect} opção(ões) em "${g.name}"`,
        );
      }
      if (g.maxSelect != null && selected.length > g.maxSelect) {
        throw new BadRequestException(
          `No máximo ${g.maxSelect} opção(ões) em "${g.name}"`,
        );
      }

      const optionById = new Map(g.options.map((o) => [o.id, o]));
      const snapSelected: MenuOptionsSnapshotV1['groups'][0]['selected'] = [];

      for (const sel of selected) {
        const opt = optionById.get(sel.optionId);
        if (!opt) {
          throw new BadRequestException(`Opção inválida em "${g.name}"`);
        }
        unitPrice = unitPrice.add(opt.priceDelta);

        if (!opt.nestedMenuItemId && sel.nested?.groups?.length) {
          throw new BadRequestException(
            `A opção "${opt.name}" não aceita sub-itens`,
          );
        }

        let nestedSnap: MenuOptionsSnapshotV1 | undefined;
        if (opt.nestedMenuItemId) {
          const nestedRes = await this.resolveSelectionsForLine(
            storeId,
            opt.nestedMenuItemId,
            sel.nested,
            depth + 1,
          );
          unitPrice = unitPrice.add(nestedRes.unitPrice);
          if (nestedRes.optionsSnapshot) {
            nestedSnap = nestedRes.optionsSnapshot;
          }
        }

        snapSelected.push({
          id: opt.id,
          name: opt.name,
          priceDelta: decimalStr(opt.priceDelta),
          ...(nestedSnap ? { nested: nestedSnap } : {}),
        });
      }

      snapshotGroups.push({
        id: g.id,
        name: g.name,
        selected: snapSelected,
      });
    }

    const optionsSnapshot: MenuOptionsSnapshotV1 = {
      v: 1,
      menuItemId: item.id,
      name: item.name,
      groups: snapshotGroups,
    };

    return {
      unitPrice,
      optionsSnapshot,
      summaryTail: summarizeSnapshot(optionsSnapshot),
    };
  }
}
