import { createServer } from 'node:http'
import { copyFile, mkdir, readFile, writeFile } from 'node:fs/promises'
import { timingSafeEqual, randomUUID } from 'node:crypto'
import { dirname, extname, resolve, sep } from 'node:path'
import { fileURLToPath } from 'node:url'
import { createSchema, createYoga } from 'graphql-yoga'

type Job = { id: string; title: string; company: string; location: string; category: string; type: string; description: string; featured: boolean; sample: boolean }
type Enquiry = { id: string; name: string; email: string; interest: string; message: string; createdAt: string; status: 'NEW' | 'CONTACTED' | 'CLOSED'; phone: string; resumeFile?: string }
type SiteSettings = { companyName: string; location: string; destination: string; ghanaPhone: string; uaePhone: string; recruitmentFocus: string; seoTitle: string; seoDescription: string; seoKeywords: string; publicUrl: string; logoImageUrl: string; homeHeroImageUrl: string; interiorHeroImageUrl: string }
type SiteImages = Pick<SiteSettings, 'logoImageUrl' | 'homeHeroImageUrl' | 'interiorHeroImageUrl'>
type EditableSiteSettings = Omit<SiteSettings, keyof SiteImages>

const here = dirname(fileURLToPath(import.meta.url))
const seedDataDir = resolve(here, '../data')
const dataDir = resolve(process.env.DATA_DIR || seedDataDir)
const dataPath = resolve(dataDir, 'enquiries.json')
const supabaseUrl = process.env.SUPABASE_URL?.replace(/\/$/, '')
const supabaseSecretKey = process.env.SUPABASE_SECRET_KEY
const supabaseServiceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY
const supabaseKey = supabaseSecretKey || supabaseServiceRoleKey
const supabaseEnquiriesUrl = supabaseUrl && supabaseKey ? `${supabaseUrl}/rest/v1/enquiries` : undefined
const jobsPath = resolve(dataDir, 'jobs.json')
const settingsPath = resolve(dataDir, 'site.json')
const cvsDir = resolve(dataDir, 'cvs')
let writeQueue: Promise<void> = Promise.resolve()

async function initializeData() {
  await mkdir(cvsDir, { recursive: true })
  for (const filename of ['jobs.json', 'site.json']) {
    const target = resolve(dataDir, filename)
    try {
      await readFile(target)
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error
      await copyFile(resolve(seedDataDir, filename), target)
    }
  }
  try {
    await readFile(dataPath)
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error
    await writeFile(dataPath, '[]\n', 'utf8')
  }
  if (supabaseEnquiriesUrl) {
    const legacyEnquiries = JSON.parse(await readFile(dataPath, 'utf8')) as Enquiry[]
    if (legacyEnquiries.length) {
      const response = await fetch(supabaseEnquiriesUrl, { method: 'POST', headers: supabaseHeaders({ Prefer: 'resolution=merge-duplicates,return=minimal' }), body: JSON.stringify(legacyEnquiries) })
      if (!response.ok) throw new Error(`Unable to migrate saved enquiries to Supabase (${response.status}).`)
    }
  }
}

function serializeWrite<T>(operation: () => Promise<T>): Promise<T> {
  const task = writeQueue.then(operation)
  writeQueue = task.then(() => undefined, () => undefined)
  return task
}

function requireAdmin(request: Request) {
  const expected = process.env.ADMIN_API_KEY ?? ''
  const supplied = request.headers.get('authorization')?.replace(/^Bearer\s+/i, '') ?? ''
  if (!expected || !supplied) throw new Error('Admin access is not configured or your session has expired.')
  const expectedBuffer = Buffer.from(expected)
  const suppliedBuffer = Buffer.from(supplied)
  if (expectedBuffer.length !== suppliedBuffer.length || !timingSafeEqual(expectedBuffer, suppliedBuffer)) throw new Error('Admin authentication failed.')
}

async function readEnquiries(): Promise<Enquiry[]> {
  if (supabaseEnquiriesUrl) {
    const response = await fetch(`${supabaseEnquiriesUrl}?select=id,name,email,phone,interest,message,createdAt,status,resumeFile&order=createdAt.desc`, { headers: supabaseHeaders() })
    if (!response.ok) {
      const details = (await response.text()).replace(/[\r\n\t]+/g, ' ').slice(0, 1000)
      console.error('[supabase] Enquiries read failed.', { status: response.status, details })
      throw new Error(`Unable to read enquiries from Supabase (${response.status}).`)
    }
    return await response.json() as Enquiry[]
  }
  try { return JSON.parse(await readFile(dataPath, 'utf8')) as Enquiry[] }
  catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') return []
    throw error
  }
}

function supabaseHeaders(extra: Record<string, string> = {}): HeadersInit {
  const headers: Record<string, string> = { apikey: supabaseKey!, 'Content-Type': 'application/json', ...extra }
  if (supabaseServiceRoleKey && !supabaseSecretKey) headers.Authorization = `Bearer ${supabaseServiceRoleKey}`
  return headers
}

async function readJobs(): Promise<Job[]> {
  return JSON.parse(await readFile(jobsPath, 'utf8')) as Job[]
}

async function readSettings(): Promise<EditableSiteSettings> {
  return JSON.parse(await readFile(settingsPath, 'utf8')) as EditableSiteSettings
}

const defaultSiteImages: SiteImages = {
  logoImageUrl: '',
  homeHeroImageUrl: 'https://hr.bbhworld.com/images/photos/workshop-session-1600.webp',
  interiorHeroImageUrl: 'https://hr.bbhworld.com/images/photos/workshop-session-1600.webp',
}

function readSiteImages(): SiteImages {
  try {
    const configured = JSON.parse(process.env.SITE_IMAGES_JSON ?? '{}') as Partial<SiteImages>
    return {
      logoImageUrl: typeof configured.logoImageUrl === 'string' ? configured.logoImageUrl : defaultSiteImages.logoImageUrl,
      homeHeroImageUrl: typeof configured.homeHeroImageUrl === 'string' && configured.homeHeroImageUrl ? configured.homeHeroImageUrl : defaultSiteImages.homeHeroImageUrl,
      interiorHeroImageUrl: typeof configured.interiorHeroImageUrl === 'string' && configured.interiorHeroImageUrl ? configured.interiorHeroImageUrl : defaultSiteImages.interiorHeroImageUrl,
    }
  } catch {
    return defaultSiteImages
  }
}

async function saveEnquiry(enquiry: Enquiry) {
  return serializeWrite(async () => {
    if (supabaseEnquiriesUrl) {
      const response = await fetch(supabaseEnquiriesUrl, { method: 'POST', headers: supabaseHeaders({ Prefer: 'resolution=merge-duplicates,return=minimal' }), body: JSON.stringify(enquiry) })
      if (!response.ok) throw new Error(`Unable to save enquiry to Supabase (${response.status}).`)
      return
    }
    const all = await readEnquiries()
    all.push(enquiry)
    await mkdir(dirname(dataPath), { recursive: true })
    await writeFile(dataPath, `${JSON.stringify(all, null, 2)}\n`, 'utf8')
  })
}

const typeDefs = /* GraphQL */ `
  type Job { id: ID!, title: String!, company: String!, location: String!, category: String!, type: String!, description: String!, featured: Boolean!, sample: Boolean! }
  type Enquiry { id: ID!, name: String!, email: String!, phone: String!, interest: String!, message: String!, createdAt: String!, status: String!, resumeFile: String }
  type SiteSettings { companyName: String!, location: String!, destination: String!, ghanaPhone: String!, uaePhone: String!, recruitmentFocus: String!, seoTitle: String!, seoDescription: String!, seoKeywords: String!, publicUrl: String!, logoImageUrl: String!, homeHeroImageUrl: String!, interiorHeroImageUrl: String! }
  input EnquiryInput { name: String!, email: String!, phone: String, interest: String!, message: String! }
  input CandidateInput { name: String!, email: String!, phone: String!, preferredRole: String!, message: String, resumeName: String!, resumeBase64: String! }
  type ResumeDownload { filename: String!, base64: String! }
  input JobInput { title: String!, company: String!, location: String!, category: String!, type: String!, description: String!, featured: Boolean! }
  input SiteSettingsInput { companyName: String!, location: String!, destination: String!, ghanaPhone: String!, uaePhone: String!, recruitmentFocus: String!, seoTitle: String!, seoDescription: String!, seoKeywords: String!, publicUrl: String!, logoImageUrl: String!, homeHeroImageUrl: String!, interiorHeroImageUrl: String! }
  type Query { jobs(search: String, location: String, category: String): [Job!]!, jobCategories: [String!]!, siteSettings: SiteSettings!, adminEnquiries: [Enquiry!]!, adminResume(id: ID!): ResumeDownload! }
  input SiteImagesInput { logoImageUrl: String!, homeHeroImageUrl: String!, interiorHeroImageUrl: String! }
  input SiteImageUploadInput { filename: String!, contentType: String!, base64: String! }
  type Mutation { submitEnquiry(input: EnquiryInput!): Enquiry!, submitCandidate(input: CandidateInput!): Enquiry!, adminLogin(key: String!): Boolean!, adminRotateApiKey(newKey: String!): Boolean!, adminUploadSiteImage(input: SiteImageUploadInput!): String!, adminUpdateSiteImages(input: SiteImagesInput!): Boolean!, adminSaveJob(id: ID, input: JobInput!): Job!, adminDeleteJob(id: ID!): Boolean!, adminUpdateEnquiry(id: ID!, status: String!): Enquiry!, adminUpdateSettings(input: SiteSettingsInput!): SiteSettings! }
`

async function updateRenderEnvironmentVariable(name: 'ADMIN_API_KEY' | 'SITE_IMAGES_JSON', value: string) {
  const renderApiKey = process.env.RENDER_API_KEY
  const serviceId = process.env.RENDER_SERVICE_ID
  if (!renderApiKey) throw new Error('Render updates are not configured. Add RENDER_API_KEY to the Render service environment.')
  if (!serviceId) throw new Error('Render did not provide a service ID for this update.')

  const headers = { authorization: `Bearer ${renderApiKey}`, 'content-type': 'application/json' }
  const envResponse = await fetch(`https://api.render.com/v1/services/${encodeURIComponent(serviceId)}/env-vars/${name}`, {
    method: 'PUT', headers, body: JSON.stringify({ value }), signal: AbortSignal.timeout(15_000),
  })
  if (!envResponse.ok) throw new Error(`Render could not save this change (HTTP ${envResponse.status}). Check the API key's service environment-variable permissions.`)

  const deployResponse = await fetch(`https://api.render.com/v1/services/${encodeURIComponent(serviceId)}/deploys`, {
    method: 'POST', headers, body: JSON.stringify({ deployMode: 'deploy_only' }), signal: AbortSignal.timeout(15_000),
  })
  if (!deployResponse.ok) throw new Error(`Render saved this change, but could not start its deployment (HTTP ${deployResponse.status}). Start a deploy in Render to activate it.`)
}

const schema = createSchema({
  typeDefs,
  resolvers: {
    Query: {
      jobs: async (_: unknown, args: { search?: string; location?: string; category?: string }) => {
        const search = args.search?.trim().toLowerCase()
        const location = args.location?.trim().toLowerCase()
        const category = args.category?.trim().toLowerCase()
        return (await readJobs()).filter(job =>
          (!search || `${job.title} ${job.company} ${job.description} ${job.category}`.toLowerCase().includes(search)) &&
          (!location || job.location.toLowerCase().includes(location)) &&
          (!category || job.category.toLowerCase() === category),
        )
      },
      jobCategories: async () => [...new Set((await readJobs()).map(job => job.category))].sort(),
      siteSettings: async () => ({ ...(await readSettings()), ...readSiteImages() }),
      adminEnquiries: async (_: unknown, __: unknown, context: { request: Request }) => { requireAdmin(context.request); return (await readEnquiries()).sort((a, b) => b.createdAt.localeCompare(a.createdAt)) },
      adminResume: async (_: unknown, { id }: { id: string }, context: { request: Request }) => {
        requireAdmin(context.request)
        const enquiry = (await readEnquiries()).find(item => item.id === id)
        if (!enquiry?.resumeFile) throw new Error('No resume is attached to this enquiry.')
        const resumePath = resolve(cvsDir, enquiry.resumeFile)
        return { filename: enquiry.resumeFile, base64: (await readFile(resumePath)).toString('base64') }
      },
    },
    Mutation: {
      adminUploadSiteImage: async (_: unknown, { input }: { input: { filename: string; contentType: string; base64: string } }, context: { request: Request }) => {
        requireAdmin(context.request)
        if (!supabaseUrl || !supabaseKey) throw new Error('Configure Supabase in the server environment to upload images.')
        const types: Record<string, { extension: string; signature: (bytes: Buffer) => boolean }> = {
          'image/jpeg': { extension: 'jpg', signature: bytes => bytes.length > 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[bytes.length - 2] === 0xff && bytes[bytes.length - 1] === 0xd9 },
          'image/png': { extension: 'png', signature: bytes => bytes.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])) },
          'image/webp': { extension: 'webp', signature: bytes => bytes.subarray(0, 4).toString() === 'RIFF' && bytes.subarray(8, 12).toString() === 'WEBP' },
        }
        const format = types[input.contentType]
        if (!format) throw new Error('Choose a JPG, PNG or WebP image.')
        const image = Buffer.from(input.base64, 'base64')
        if (!image.length || image.length > 5 * 1024 * 1024) throw new Error('Images must be under 5 MB.')
        if (!format.signature(image)) throw new Error('The image contents do not match the selected file type.')
        const storageHeaders: Record<string, string> = { apikey: supabaseKey, 'Content-Type': 'application/json' }
        if (supabaseServiceRoleKey && !supabaseSecretKey) storageHeaders.Authorization = `Bearer ${supabaseServiceRoleKey}`
        const bucketUrl = `${supabaseUrl}/storage/v1/bucket/site-images`
        const bucket = await fetch(bucketUrl, { method: 'POST', headers: storageHeaders, body: JSON.stringify({ id: 'site-images', name: 'site-images', public: true }), signal: AbortSignal.timeout(15_000) })
        if (!bucket.ok && bucket.status !== 409) throw new Error(`Supabase could not prepare image storage (HTTP ${bucket.status}).`)
        const objectPath = `${randomUUID()}.${format.extension}`
        const upload = await fetch(`${supabaseUrl}/storage/v1/object/site-images/${objectPath}`, { method: 'POST', headers: { ...storageHeaders, 'Content-Type': input.contentType, 'x-upsert': 'false' }, body: image, signal: AbortSignal.timeout(30_000) })
        if (!upload.ok) throw new Error(`Supabase could not save this image (HTTP ${upload.status}).`)
        return `${supabaseUrl}/storage/v1/object/public/site-images/${objectPath}`
      },
      submitEnquiry: async (_: unknown, { input }: { input: EnquiryInput }) => {
        const name = input.name.trim()
        const email = input.email.trim().toLowerCase()
        const interest = input.interest.trim()
        const message = input.message.trim()
        if (name.length < 2 || name.length > 100) throw new Error('Please enter a name between 2 and 100 characters.')
        if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error('Please enter a valid email address.')
        if (!['Hiring talent', 'Finding a job', 'Travel and other services'].includes(interest)) throw new Error('Choose one of the enquiry options.')
        if (message.length > 3000) throw new Error('Your message must be 3,000 characters or fewer.')
        const enquiry: Enquiry = { id: randomUUID(), name, email, phone: input.phone?.trim() ?? '', interest, message, createdAt: new Date().toISOString(), status: 'NEW' }
        await saveEnquiry(enquiry)
        return enquiry
      },
      submitCandidate: async (_: unknown, { input }: { input: CandidateInput }) => {
        const name = input.name.trim()
        const email = input.email.trim().toLowerCase()
        const phone = input.phone.trim()
        const role = input.preferredRole.trim()
        const extension = extname(input.resumeName).toLowerCase()
        if (name.length < 2 || name.length > 100) throw new Error('Please enter your full name.')
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error('Please enter a valid email address.')
        if (phone.length < 7 || phone.length > 30) throw new Error('Please enter a valid phone number with country code.')
        if (!role || role.length > 120) throw new Error('Please enter your preferred role or field.')
        if (!['.pdf', '.doc', '.docx'].includes(extension)) throw new Error('Upload your CV as a PDF, DOC or DOCX file.')
        const resume = Buffer.from(input.resumeBase64, 'base64')
        if (!resume.length || resume.length > 5 * 1024 * 1024) throw new Error('Your CV must be under 5 MB.')
        const signatures = extension === '.pdf' ? resume.subarray(0, 4).toString() === '%PDF' : extension === '.doc' ? resume.subarray(0, 4).equals(Buffer.from([0xd0, 0xcf, 0x11, 0xe0])) : resume.subarray(0, 2).toString() === 'PK'
        if (!signatures) throw new Error('The file contents do not match the selected CV format.')
        const id = randomUUID()
        const resumeFile = `${id}${extension}`
        const cvPath = resolve(cvsDir, resumeFile)
        await mkdir(cvsDir, { recursive: true })
        await writeFile(cvPath, resume)
        const enquiry: Enquiry = { id, name, email, phone, interest: 'Finding a job', message: `Preferred role: ${role}\n${input.message?.trim() ?? ''}`, createdAt: new Date().toISOString(), status: 'NEW', resumeFile }
        await saveEnquiry(enquiry)
        return enquiry
      },
      adminLogin: (_: unknown, { key }: { key: string }) => {
        const expected = process.env.ADMIN_API_KEY ?? ''
        const supplied = Buffer.from(key)
        const stored = Buffer.from(expected)
        return Boolean(expected && supplied.length === stored.length && timingSafeEqual(supplied, stored))
      },
      adminRotateApiKey: async (_: unknown, { newKey }: { newKey: string }, context: { request: Request }) => {
        requireAdmin(context.request)
        if (!/^[\x21-\x7E]{32,200}$/.test(newKey)) throw new Error('Use a unique admin key containing 32–200 printable characters, with no spaces.')
        const current = Buffer.from(process.env.ADMIN_API_KEY ?? '')
        const requested = Buffer.from(newKey)
        if (current.length === requested.length && timingSafeEqual(current, requested)) throw new Error('Choose a different admin key.')
        await updateRenderEnvironmentVariable('ADMIN_API_KEY', newKey)
        return true
      },
      adminSaveJob: async (_: unknown, { id, input }: { id?: string; input: Omit<Job, 'id' | 'sample'> }, context: { request: Request }) => {
        requireAdmin(context.request)
        return serializeWrite(async () => {
          const all = await readJobs()
          const job: Job = { ...input, id: id ?? randomUUID(), sample: false }
          const next = id ? all.map(existing => existing.id === id ? job : existing) : [...all, job]
          if (id && !all.some(existing => existing.id === id)) throw new Error('That vacancy no longer exists.')
          await writeFile(jobsPath, `${JSON.stringify(next, null, 2)}\n`, 'utf8')
          return job
        })
      },
      adminDeleteJob: async (_: unknown, { id }: { id: string }, context: { request: Request }) => {
        requireAdmin(context.request)
        return serializeWrite(async () => {
          const all = await readJobs()
          const next = all.filter(job => job.id !== id)
          if (next.length === all.length) return false
          await writeFile(jobsPath, `${JSON.stringify(next, null, 2)}\n`, 'utf8')
          return true
        })
      },
      adminUpdateEnquiry: async (_: unknown, { id, status }: { id: string; status: string }, context: { request: Request }) => {
        requireAdmin(context.request)
        if (!['NEW', 'CONTACTED', 'CLOSED'].includes(status)) throw new Error('Choose a valid enquiry status.')
        return serializeWrite(async () => {
          if (supabaseEnquiriesUrl) {
            const response = await fetch(`${supabaseEnquiriesUrl}?id=eq.${encodeURIComponent(id)}&select=id,name,email,phone,interest,message,createdAt,status,resumeFile`, { method: 'PATCH', headers: supabaseHeaders({ Prefer: 'return=representation' }), body: JSON.stringify({ status }) })
            if (!response.ok) throw new Error(`Unable to update enquiry in Supabase (${response.status}).`)
            const updated = await response.json() as Enquiry[]
            if (!updated[0]) throw new Error('That enquiry no longer exists.')
            return updated[0]
          }
          const all = await readEnquiries()
          const index = all.findIndex(enquiry => enquiry.id === id)
          if (index < 0) throw new Error('That enquiry no longer exists.')
          all[index] = { ...all[index], status: status as Enquiry['status'] }
          await writeFile(dataPath, `${JSON.stringify(all, null, 2)}\n`, 'utf8')
          return all[index]
        })
      },
      adminUpdateSettings: async (_: unknown, { input }: { input: SiteSettings }, context: { request: Request }) => {
        requireAdmin(context.request)
        if (input.seoTitle.length > 70 || input.seoDescription.length > 320) throw new Error('SEO title or description is too long.')
        return serializeWrite(async () => {
          const { logoImageUrl: _logoImageUrl, homeHeroImageUrl: _homeHeroImageUrl, interiorHeroImageUrl: _interiorHeroImageUrl, ...publicSettings } = input
          await writeFile(settingsPath, `${JSON.stringify(publicSettings, null, 2)}\n`, 'utf8')
          return { ...publicSettings, ...readSiteImages() }
        })
      },
      adminUpdateSiteImages: async (_: unknown, { input }: { input: SiteImages }, context: { request: Request }) => {
        requireAdmin(context.request)
        const validateImageUrl = (value: string, label: string) => {
          const trimmed = value.trim()
          if (!trimmed && label === 'logo') return ''
          if (!trimmed) throw new Error(`The ${label} image URL is required.`)
          if (trimmed.length > 1000) throw new Error(`The ${label} image URL must be 1,000 characters or fewer.`)
          let url: URL
          try { url = new URL(trimmed) } catch { throw new Error(`Enter a complete HTTPS URL for the ${label} image.`) }
          if (url.protocol !== 'https:' || url.username || url.password) throw new Error(`The ${label} image must use a public HTTPS URL.`)
          return url.toString()
        }
        const images: SiteImages = {
          logoImageUrl: validateImageUrl(input.logoImageUrl, 'logo'),
          homeHeroImageUrl: validateImageUrl(input.homeHeroImageUrl, 'homepage hero'),
          interiorHeroImageUrl: validateImageUrl(input.interiorHeroImageUrl, 'page banner'),
        }
        await updateRenderEnvironmentVariable('SITE_IMAGES_JSON', JSON.stringify(images))
        return true
      },
    },
  },
})

type EnquiryInput = { name: string; email: string; phone?: string; interest: string; message: string }
type CandidateInput = { name: string; email: string; phone: string; preferredRole: string; message?: string; resumeName: string; resumeBase64: string }
const yoga = createYoga({ schema, graphqlEndpoint: '/graphql', graphiql: process.env.NODE_ENV !== 'production', context: ({ request }) => ({ request }) })
const port = Number(process.env.PORT ?? 4000)
const clientDist = resolve(dirname(fileURLToPath(import.meta.url)), '../../client/dist')
const contentTypes: Record<string, string> = { '.css': 'text/css; charset=utf-8', '.html': 'text/html; charset=utf-8', '.ico': 'image/x-icon', '.jpeg': 'image/jpeg', '.jpg': 'image/jpeg', '.js': 'text/javascript; charset=utf-8', '.json': 'application/json; charset=utf-8', '.png': 'image/png', '.svg': 'image/svg+xml', '.webp': 'image/webp' }

const server = createServer(async (request, response) => {
  if (request.url === '/health' && (request.method === 'GET' || request.method === 'HEAD')) {
    response.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' })
    response.end(request.method === 'HEAD' ? undefined : JSON.stringify({ status: 'ok' }))
    return
  }
  if (request.url?.startsWith('/graphql')) return yoga(request, response)
  let pathname: string
  try {
    pathname = decodeURIComponent(new URL(request.url ?? '/', 'http://localhost').pathname)
  } catch {
    response.writeHead(400)
    response.end('Invalid URL')
    return
  }
  const requestedFile = resolve(clientDist, `.${pathname}`)
  const isInsideClient = requestedFile === clientDist || requestedFile.startsWith(`${clientDist}${sep}`)
  const filePath = isInsideClient ? requestedFile : resolve(clientDist, 'index.html')
  try {
    const contents = await readFile(filePath)
    response.writeHead(200, { 'Content-Type': contentTypes[extname(filePath)] ?? 'application/octet-stream' })
    response.end(contents)
  } catch {
    const contents = await readFile(resolve(clientDist, 'index.html'))
    response.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' })
    response.end(contents)
  }
})

await initializeData()
server.listen(port, () => console.log(`Priority Plus is ready at http://localhost:${port} (GraphQL: /graphql)`))
