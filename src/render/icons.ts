import raw from '../data/icons.json'
import { OWN_ICONS } from '../data/balls'
export const icons: Record<string, [string, string]> = { ...raw as unknown as Record<string, [string, string]>, ...OWN_ICONS }
