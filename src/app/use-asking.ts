import { useSyncExternalStore } from 'react'
import { askingNow, onAsking } from './asking'

/** Những cảnh AI đang xem, đổi là màn vẽ lại */
export const useAsking = () => useSyncExternalStore(onAsking, askingNow)
