import { build, type InlineConfig } from "vite"

function createBuildScope() {
  let finish!: () => void
  const settled = new Promise<void>(resolve => { finish = resolve })
  return { nodeEnv: process.env.NODE_ENV, pending: 0, settled, finish }
}

let buildScope: ReturnType<typeof createBuildScope> | undefined

export async function withViteNodeEnv<T>(run: () => Promise<T>): Promise<T> {
  const scope = buildScope ??= createBuildScope()
  scope.pending++
  try {
    return await run()
  } finally {
    // Vite resolveConfig sets NODE_ENV when it is absent. Let concurrent builds
    // finish before restoring it or handing a result or error back to the test.
    if (--scope.pending === 0) {
      if (scope.nodeEnv === undefined) delete process.env.NODE_ENV
      else process.env.NODE_ENV = scope.nodeEnv
      buildScope = undefined
      scope.finish()
    }
    await scope.settled
  }
}

export function buildForTest(config: InlineConfig) {
  return withViteNodeEnv(() => build(config))
}
