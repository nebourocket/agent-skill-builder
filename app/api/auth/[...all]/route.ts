import { auth } from '@/lib/auth'

const handler = (request: Request) => auth?.handler(request) ?? new Response('Not found', { status: 404 })
export { handler as GET, handler as POST }
