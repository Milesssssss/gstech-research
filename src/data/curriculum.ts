import { CURRICULUM_PART_1 } from './curriculumPart1';
import { CURRICULUM_PART_2 } from './curriculumPart2';
import type { CurriculumModule } from '../types/curriculum';

export const CURRICULUM_MODULES: CurriculumModule[] = [
  ...CURRICULUM_PART_1,
  ...CURRICULUM_PART_2,
];

export const TOTAL_LESSONS = CURRICULUM_MODULES.reduce(
  (acc, mod) => acc + mod.lessons.length,
  0
);

export const TOTAL_STEPS = CURRICULUM_MODULES.reduce(
  (acc, mod) => acc + mod.lessons.reduce((sum, l) => sum + l.steps.length, 0),
  0
);
