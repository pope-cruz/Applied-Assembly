import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const rpcMock = vi.hoisted(() => vi.fn())
const reportError = vi.hoisted(() => vi.fn())
vi.mock('@supabase/supabase-js', () => ({ createClient: () => ({ rpc: rpcMock }) }))
vi.mock('../../src/app/lib/telemetry', async (original) => ({ ...await original<object>(), reportError }))

beforeEach(() => {
  vi.stubEnv('VITE_SUPABASE_URL', 'http://127.0.0.1:54321')
  vi.stubEnv('VITE_SUPABASE_ANON_KEY', 'anon')
  vi.useFakeTimers()
  rpcMock.mockReset()
  reportError.mockReset()
})
afterEach(() => { vi.useRealTimers(); vi.unstubAllEnvs() })

const skew = { data: null, error: { message: 'JWT issued at future', code: 'PGRST303' } }

describe('rpc', () => {
  it('retries a token the server read as issued in the future', async () => {
    const { rpc, CLOCK_SKEW_RETRY_MS } = await import('../../src/app/data/client')
    rpcMock.mockResolvedValueOnce(skew).mockResolvedValueOnce({ data: { ok: true }, error: null })
    const result = rpc('get_workspace', { p_workspace_id: 'w' })
    await vi.advanceTimersByTimeAsync(CLOCK_SKEW_RETRY_MS)
    await expect(result).resolves.toEqual({ ok: true })
    expect(rpcMock).toHaveBeenCalledTimes(2)
  })

  it('gives up after two retries', async () => {
    const { rpc, CLOCK_SKEW_RETRY_MS } = await import('../../src/app/data/client')
    rpcMock.mockResolvedValue(skew)
    const result = rpc('get_workspace')
    const settled = expect(result).rejects.toThrow('JWT issued at future')
    await vi.advanceTimersByTimeAsync(CLOCK_SKEW_RETRY_MS * 2)
    await settled
    expect(rpcMock).toHaveBeenCalledTimes(3)
  })

  it('does not retry other errors', async () => {
    const { rpc } = await import('../../src/app/data/client')
    rpcMock.mockResolvedValue({ data: null, error: { message: 'CONFLICT', details: 'This task changed.' } })
    await expect(rpc('save_task')).rejects.toBeTruthy()
    expect(rpcMock).toHaveBeenCalledTimes(1)
  })

  it('reports unexpected database errors with only their code and message', async () => {
    const { rpc } = await import('../../src/app/data/client')
    rpcMock.mockResolvedValue({ data: null, error: { message: 'function public.save_task does not exist', code: '42883', details: 'sam@example.test' } })
    await expect(rpc('save_task')).rejects.toBeTruthy()
    expect(reportError).toHaveBeenCalledTimes(1)
    const [error, tags] = reportError.mock.calls[0]
    expect([error.name, error.message, tags]).toEqual(['RPC save_task', 'function public.save_task does not exist', { rpc: 'save_task', code: '42883' }])
    expect(JSON.stringify(reportError.mock.calls)).not.toContain('sam@example.test')
  })

  it('does not report refusals the app explains or a dropped connection', async () => {
    const { rpc } = await import('../../src/app/data/client')
    rpcMock.mockResolvedValueOnce({ data: null, error: { message: 'FORBIDDEN', details: 'Ask an organizer.' } })
      .mockResolvedValueOnce({ data: null, error: { message: 'TypeError: Failed to fetch', code: '' } })
    await expect(rpc('save_task')).rejects.toBeTruthy()
    await expect(rpc('save_task')).rejects.toBeTruthy()
    expect(reportError).not.toHaveBeenCalled()
  })
})
