import type { CheckKey } from './models';

export type StepKey = 'personal' | 'address' | 'identity' | 'education' | 'employment' | 'reference' | 'review';

export interface StepMeta {
  key: StepKey;
  /** Label in the step list and page heading. */
  label: string;
  /** Second line in the step list. */
  hint: string;
  /** Sentence under the page heading. */
  subtitle: string;
  icon: string;
  /** Tinted icon tile, the console's colour for this check. */
  tileClass: string;
  iconClass: string;
  minutes: number;
  /** The check that adds this step; personal and review are always there. */
  check?: CheckKey;
}

/** Every step in the order a candidate meets them. */
export const ALL_STEPS: readonly StepMeta[] = [
  {
    key: 'personal',
    label: 'Personal details',
    hint: 'About you',
    subtitle: 'Enter your details exactly as they appear on your government ID.',
    icon: 'lucideUser',
    tileClass: 'bg-accent',
    iconClass: 'text-primary',
    minutes: 2,
  },
  {
    key: 'address',
    label: 'Address',
    hint: 'Where you live',
    subtitle: 'Your current address. A verifier may visit or call to confirm it.',
    icon: 'lucideMapPin',
    tileClass: 'bg-[#e6fcff]',
    iconClass: 'text-[#00849a]',
    minutes: 2,
    check: 'address',
  },
  {
    key: 'identity',
    label: 'Identity',
    hint: 'Government ID',
    subtitle: 'Pick one government ID and add clear photos of it.',
    icon: 'lucideIdCard',
    tileClass: 'bg-accent',
    iconClass: 'text-primary',
    minutes: 2,
    check: 'identity',
  },
  {
    key: 'education',
    label: 'Education',
    hint: 'Degrees and certificates',
    subtitle: 'Add your highest qualification first. Add more if your company asked for them.',
    icon: 'lucideGraduationCap',
    tileClass: 'bg-[#f0edff]',
    iconClass: 'text-[#5243aa]',
    minutes: 4,
    check: 'education',
  },
  {
    key: 'employment',
    label: 'Employment',
    hint: 'Past employers',
    subtitle: 'List the places you have worked, most recent first.',
    icon: 'lucideBriefcase',
    tileClass: 'bg-[#e3fcef]',
    iconClass: 'text-[#00875a]',
    minutes: 5,
    check: 'employment',
  },
  {
    key: 'reference',
    label: 'References',
    hint: 'People who know you',
    subtitle: 'Two people who have worked with you. We only contact them to confirm your work.',
    icon: 'lucideUsers',
    tileClass: 'bg-[#fffae6]',
    iconClass: 'text-[#b65c02]',
    minutes: 2,
    check: 'reference',
  },
  {
    key: 'review',
    label: 'Review and submit',
    hint: 'Check and consent',
    subtitle: 'Check your answers. You can’t change them after you submit.',
    icon: 'lucideClipboardCheck',
    tileClass: 'bg-accent',
    iconClass: 'text-primary',
    minutes: 1,
  },
];

/** The steps for one invite: personal, the checks it asked for, then review. */
export function stepsFor(checks: readonly CheckKey[]): StepMeta[] {
  return ALL_STEPS.filter(s => !s.check || checks.includes(s.check));
}
