import type { Named } from '@core/http/api.model';
import type { Card } from '@shared/models/card.model';

export interface AssignedTask extends Card {
  project: Named;
  workspace: Named;
}
