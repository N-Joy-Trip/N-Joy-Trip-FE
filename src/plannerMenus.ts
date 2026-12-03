export const plannerMenus = ['Place', 'Plan'] as const

export type PlannerMenu = (typeof plannerMenus)[number]
