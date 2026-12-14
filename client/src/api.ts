export async function graphQL<T>(query: string, variables?: Record<string, unknown>, adminKey?: string): Promise<T> {
  const headers: Record<string, string> = { 'content-type': 'application/json' }
  if (adminKey) headers.authorization = `Bearer ${adminKey}`
  const configuredEndpoint = import.meta.env.VITE_GRAPHQL_URL
  const endpoint = import.meta.env.PROD
    ? configuredEndpoint && configuredEndpoint !== '/graphql'
      ? configuredEndpoint
      : 'https://priority-plus.onrender.com/graphql'
    : configuredEndpoint || '/graphql'
  const response = await fetch(endpoint, { method: 'POST', headers, body: JSON.stringify({ query, variables }) })
  const payload = await response.json()
  if (!response.ok || payload.errors?.length) throw new Error(payload.errors?.[0]?.message || 'The request could not be completed.')
  return payload.data as T
}
