import { getExercise } from '../data/exercises';
import type { Exercise, Pattern } from '../types';

/** Movements that work the same big muscle groups: only the first one of each family needs ramp-up sets. */
const FAMILY: Partial<Record<Pattern, 'gambe' | 'spinta' | 'tirata'>> = {
  squat: 'gambe',
  hinge: 'gambe',
  affondo: 'gambe',
  glutei: 'gambe',
  spinta_orizzontale: 'spinta',
  spinta_inclinata: 'spinta',
  spinta_verticale: 'spinta',
  tirata_orizzontale: 'tirata',
  tirata_verticale: 'tirata',
};

export const RAMP_REST_SEC = 45;
const BARBELL_KG = 20;

function familyOf(ex: Exercise) {
  // on assisted machines "less kg" means harder, so percentages make no sense there
  if (ex.kind !== 'carico' || ex.accessory || (ex.increment ?? 0) < 0) return undefined;
  return FAMILY[ex.pattern];
}

/** True for the first big loaded movement of its family in the session. */
export function needsRampUp(exerciseIds: string[], index: number): boolean {
  const fam = familyOf(getExercise(exerciseIds[index]));
  if (!fam) return false;
  return !exerciseIds.slice(0, index).some((id) => familyOf(getExercise(id)) === fam);
}

/** Light sets before the working weight; empty when the load is too low to need them. */
export function rampUpSets(ex: Exercise, workKg: number): { weight: number; reps: number }[] {
  const uses = (ids: string[]) => ex.equipment.some((e) => e.split('|').some((x) => ids.includes(x)));
  const perHand = uses(['manubri', 'kettlebell']);
  if (workKg < (perHand ? 8 : 15)) return [];
  const step = Math.abs(ex.increment ?? 0) || 2.5;
  const min = uses(['bilanciere']) ? BARBELL_KG : step;
  const plan = workKg >= (perHand ? 16 : 40) ? [{ pct: 0.5, reps: 10 }, { pct: 0.75, reps: 5 }] : [{ pct: 0.5, reps: 10 }];
  const out: { weight: number; reps: number }[] = [];
  for (const { pct, reps } of plan) {
    const weight = Math.max(min, Math.round((workKg * pct) / step) * step);
    if (weight > workKg * 0.85) continue;
    if (out.some((s) => s.weight >= weight)) continue;
    out.push({ weight, reps });
  }
  return out;
}
