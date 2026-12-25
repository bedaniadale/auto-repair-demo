import type { InspectionItem, Priority, Stage } from '@/types'

export interface StageMeta {
  id: Stage
  label: string
  /** When true, entering this stage texts or emails the customer. */
  milestone: boolean
  customerHeadline: string
  customerBody: string
}

export const STAGES: StageMeta[] = [
  {
    id: 'intake',
    label: 'Checked in',
    milestone: true,
    customerHeadline: 'We have your vehicle',
    customerBody: 'Your vehicle is checked in. We will look it over and send you an estimate before we do any work.',
  },
  {
    id: 'diagnosis',
    label: 'Estimate',
    milestone: false,
    customerHeadline: 'We are writing your estimate',
    customerBody: 'A technician is inspecting your vehicle. Your estimate comes next.',
  },
  {
    id: 'waiting_parts',
    label: 'Waiting for parts',
    milestone: true,
    customerHeadline: 'Your parts are on order',
    customerBody: 'Thanks for approving the work. We are waiting for parts and will start as soon as they arrive.',
  },
  {
    id: 'in_progress',
    label: 'In repair',
    milestone: true,
    customerHeadline: 'We are working on it',
    customerBody: 'The repair has started. We will message you once it passes our final check.',
  },
  {
    id: 'quality_check',
    label: 'Final check',
    milestone: false,
    customerHeadline: 'We are road testing it',
    customerBody: 'The work is finished and we are checking it before you get it back.',
  },
  {
    id: 'ready_pickup',
    label: 'Ready for pickup',
    milestone: true,
    customerHeadline: 'Ready for pickup',
    customerBody: 'Your vehicle is ready. You can pay from your phone or at the front desk.',
  },
  {
    id: 'closed',
    label: 'Picked up',
    milestone: true,
    customerHeadline: 'Thanks for coming in',
    customerBody: 'You are all set. Your invoice stays on this page if you ever need it.',
  },
]

export const BOARD_STAGES = STAGES.filter((s) => s.id !== 'closed')

const STAGE_MAP = new Map(STAGES.map((s) => [s.id, s]))

export function stageMeta(stage: Stage): StageMeta {
  return STAGE_MAP.get(stage) ?? STAGES[0]!
}

export function stageIndex(stage: Stage): number {
  return STAGES.findIndex((s) => s.id === stage)
}

export const PRIORITIES: { id: Priority; label: string }[] = [
  { id: 'low', label: 'No rush' },
  { id: 'normal', label: 'Normal' },
  { id: 'high', label: 'High' },
  { id: 'urgent', label: 'Urgent' },
]

export const PRIORITY_RANK: Record<Priority, number> = { urgent: 0, high: 1, normal: 2, low: 3 }

export const DEFAULT_CHECKLIST: { key: string; label: string }[] = [
  { key: 'brakes', label: 'Brakes' },
  { key: 'tires', label: 'Tires and wheels' },
  { key: 'suspension', label: 'Steering and suspension' },
  { key: 'fluids', label: 'Fluids and leaks' },
  { key: 'battery', label: 'Battery and charging' },
  { key: 'belts', label: 'Belts and hoses' },
  { key: 'filters', label: 'Filters' },
  { key: 'lights', label: 'Lights' },
  { key: 'glass', label: 'Glass and wipers' },
  { key: 'codes', label: 'Fault codes' },
]

export const FINDING_LABEL: Record<InspectionItem['status'], string> = {
  ok: 'Good',
  attention: 'Soon',
  fail: 'Now',
  na: 'Not checked',
}
