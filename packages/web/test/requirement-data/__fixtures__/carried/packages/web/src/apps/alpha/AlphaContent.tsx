import type { Props } from './types.tsx';
import { Shared } from '../../shared/Shared.tsx';
import { Helper } from './reexport.ts';

const n = '003';

export function AlphaContent(_props: Props) {
  return (
    <div data-req="EXAMPLE-001">
      <Shared />
      <Helper />
      <span data-req={`EXAMPLE-${n}`} />
    </div>
  );
}
