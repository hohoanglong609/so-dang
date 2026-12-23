// Nối đồng hồ của bài (src/core/lesson-player.ts) với nhịp vẽ của trình duyệt. Phần vẽ nằm ở LessonPlayer.
import { useCallback, useEffect, useLayoutEffect, useMemo, useReducer, useRef, useSyncExternalStore } from 'react'
import { createLessonPlayer, type LessonPlayer } from '../core/lesson-player'
import type { Lesson } from '../ve'

const motion = typeof matchMedia === 'function' ? matchMedia('(prefers-reduced-motion: reduce)') : null
const useReducedMotion = () =>
  useSyncExternalStore(
    (told) => {
      motion?.addEventListener('change', told)
      return () => motion?.removeEventListener('change', told)
    },
    () => motion?.matches ?? false,
  )

export interface LessonStart {
  step: number
  autoPlay: boolean
}
interface Hooks {
  /** Vẽ hình của bước và giây hiện tại */
  draw: (player: LessonPlayer) => void
  /** Hình đứng yên: làm trước một việc nhỏ cho bước sau, trả về true khi còn việc */
  idle: (player: LessonPlayer) => boolean
  /** Mỗi khung hình, để kéo dài vạch tiến độ mà không vẽ lại cả màn */
  progress: (player: LessonPlayer) => void
}
export type FreezeReason = 'tay' | 'che' | 'khuat' | 'an'

/** Bài mới thì chạy lại từ đầu, hoặc từ start nếu có */
export function useLesson(lesson: Lesson, start: LessonStart | null, hooks: Hooks) {
  const reduced = useReducedMotion(),
    latest = useRef(hooks),
    reasons = useRef(new Set<FreezeReason>()),
    [, refresh] = useReducer((n: number) => n + 1, 0),
    // start chỉ có nghĩa lúc nhận bài mới
    player = useMemo(() => {
      const p = createLessonPlayer(lesson.steps, { ...start, reduced })
      for (const r of reasons.current) p.freeze(r, true)
      return p
    }, [lesson, reduced]),
    loop = useRef({ frame: 0, last: 0 })
  latest.current = hooks

  const wake = useCallback(() => {
    const l = loop.current
    const run = (now: number) => {
      l.frame = 0
      // Giờ thật, như trang mẫu: máy khựng thì hình nhảy qua đoạn đó, mỗi bước vẫn dài đúng holdMs
      const ms = l.last ? now - l.last : 0,
        was = [player.step, player.button].join()
      l.last = now
      const redraw = player.tick(ms)
      if (redraw) latest.current.draw(player)
      // Vừa vẽ xong khung cuối thì chờ một nhịp rồi mới làm việc cho bước sau, kể cả khi bài đang tạm dừng
      const more = player.settled && !reasons.current.size && (redraw || latest.current.idle(player))
      latest.current.progress(player)
      if ([player.step, player.button].join() !== was) refresh()
      if (player.running || more) l.frame = requestAnimationFrame(run)
      else l.last = 0
    }
    if (!l.frame) l.frame = requestAnimationFrame(run)
  }, [player])
  useLayoutEffect(() => {
    latest.current.draw(player)
    latest.current.progress(player)
    wake()
    const l = loop.current
    return () => {
      cancelAnimationFrame(l.frame)
      l.frame = l.last = 0
    }
  }, [player, wake])

  const freeze = useCallback(
      (reason: FreezeReason, on: boolean) => {
        if (on) reasons.current.add(reason)
        else reasons.current.delete(reason)
        player.freeze(reason, on)
        if (on) return
        // Trình duyệt ngừng gọi khung hình khi app bị ẩn: quãng nghỉ đó không tính vào bài
        if (!reasons.current.size) loop.current.last = 0
        wake()
      },
      [player, wake],
    ),
    act = (f: () => void) => {
      f()
      latest.current.draw(player)
      latest.current.progress(player)
      loop.current.last = 0
      refresh()
      wake()
    }
  useEffect(() => {
    const see = () => freeze('an', document.hidden)
    see()
    document.addEventListener('visibilitychange', see)
    return () => document.removeEventListener('visibilitychange', see)
  }, [freeze])
  return {
    player,
    freeze,
    go: (step: number) => act(() => player.go(step)),
    toggle: () => act(() => player.toggle()),
    settle: () => act(() => player.settle()),
  }
}
