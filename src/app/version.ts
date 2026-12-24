declare const __APP_VERSION__: string

/** Số bản trong package.json, kèm mã của file chính để biết đúng bản nào đang nằm trong máy: 0.2.1 (Bu658w-N) */
export function appVersion(): string {
  const main = [...document.scripts].map((s) => /\/index-([\w-]+)\.js$/.exec(s.src)?.[1]).find(Boolean)
  return `${__APP_VERSION__} (${main ?? 'bản chạy thử'})`
}
