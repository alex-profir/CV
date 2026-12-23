// What a spec view shows for one view, from the requirement data (inspector
// data-model.md The spec view): its groups in file-name order, each with
// its requirements in ID order and the count of the spec's active ones it
// doesn't list. Pure, so the site check groups exactly as the page does.
import type { ViewId } from '@cv/os-core';
import type { RequirementData, RequirementRecord, SpecRecord } from '../../scripts/requirements/index.ts';
import { shortCommit } from '../format/repository.ts';

export type SpecGroupModel = { spec: SpecRecord; requirements: RequirementRecord[]; notShown: number };

export type SpecViewModel = {
  view: ViewId;
  title: string;
  groups: SpecGroupModel[];
  total: number;
  version: { commit: string; short: string; dirty: boolean };
};

// By code unit, as the spec list and the check order them.
const compareNames = (a: string, b: string) => (a < b ? -1 : a > b ? 1 : 0);

// The data's view a view lists: About this site lists the shell's own.
export const dataView = (view: ViewId) => (view === 'about' ? 'shell' : view);

export function deriveView(data: RequirementData, view: ViewId, title: string): SpecViewModel {
  const ids = data.views[dataView(view)] ?? [];
  const byArea = new Map<string, RequirementRecord[]>();
  for (const id of ids) {
    const requirement = data.requirements[id];
    if (requirement === undefined) continue;
    const list = byArea.get(requirement.area) ?? [];
    list.push(requirement);
    byArea.set(requirement.area, list);
  }
  const groups = [...data.specs]
    .sort((a, b) => compareNames(a.area, b.area))
    .flatMap((spec): SpecGroupModel[] => {
      const requirements = byArea.get(spec.area);
      if (requirements === undefined) return [];
      requirements.sort((a, b) => compareNames(a.id, b.id));
      return [{ spec, requirements, notShown: Math.max(0, spec.active - requirements.filter((requirement) => !requirement.planned).length) }];
    });
  return {
    view,
    title,
    groups,
    total: groups.reduce((sum, group) => sum + group.requirements.length, 0),
    version: { commit: data.version.commit, short: shortCommit(data.version.commit), dirty: data.version.dirty },
  };
}
