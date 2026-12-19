export async function graphQL<T>(query: string, variables?: Record<string, unknown>, adminKey?: string): Promise<T> {
  const headers: Record<string, string> = { 'content-type': 'application/json' }
  if (adminKey) headers.authorization = `Bearer ${adminKey}`
  const configuredEndpoint = import.meta.env.VITE_GRAPHQL_URL
  const productionEndpoint = 'https://priority-plus.onrender.com/graphql'
  const configuredOrigin = configuredEndpoint ? new URL(configuredEndpoint, window.location.origin).origin : ''
  const endpoint = import.meta.env.PROD
    ? configuredEndpoint && configuredOrigin !== window.location.origin
      ? configuredEndpoint
      : productionEndpoint
    : configuredEndpoint || '/graphql'
  window.dispatchEvent(new Event('priority-request-start'))
  try {
    const response = await fetch(endpoint, { method: 'POST', headers, body: JSON.stringify({ query, variables }) })
    const payload = await response.json()
    if (!response.ok || payload.errors?.length) {
      const error = payload.errors?.[0]
      const field = Array.isArray(error?.path) ? ` (field: ${error.path.join('.')})` : ''
      throw new Error(`${error?.message || 'The request could not be completed.'}${field}`)
    }
    return payload.data as T
  } finally {
    window.dispatchEvent(new Event('priority-request-end'))
  }
}
