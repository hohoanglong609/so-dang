// Bài đang mở nằm ở đâu, tới bước mấy: dùng chung cho mọi màn có bài Tạo dáng, Cách chụp.
import { useCallback, useRef, useState } from 'react'
import { useLocation } from 'react-router-dom'
import type { LessonStart } from '../ui/use-lesson'
import type { Lesson } from '../ve'
import { rememberPlace, stepAtOpen, withStep } from './resume'

export function useLessonPlace() {
  const { pathname, search } = useLocation(),
    here = pathname + search,
    // Mở lại app: bài đầu tiên vào thẳng bước đang xem lúc trước
    [opened] = useState(() => stepAtOpen(here)),
    first = useRef<Lesson | null>(null)
  return {
    onStep: useCallback((step: number) => rememberPlace(withStep(here, step)), [here]),
    /** Đứng yên ở bước đó: tự chạy thì vài giây đã trôi sang bước khác */
    resume: (lesson: Lesson | null): LessonStart | null => (opened > 0 && lesson && (first.current ??= lesson) === lesson ? { step: opened, autoPlay: false } : null),
  }
}
