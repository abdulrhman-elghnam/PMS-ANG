import type { Named } from '@core/http/api.model';
import type { Card, Category } from '@shared/models/card.model';

export interface ColumnInfo extends Named {
  projectId: string;
  category: Category;
  position: number;
  wipLimit: number | null;
}

export interface Column extends ColumnInfo {
  tasks: Card[];
}

export interface Board {
  columns: Column[];
}
