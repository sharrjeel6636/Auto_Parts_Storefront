import { NextRequest, NextResponse } from 'next/server'

export function middleware(req: NextRequest) {
  const stagingAuth = process.env.STAGING_BASIC_AUTH

  // If STAGING_BASIC_AUTH is not set, skip basic auth
  if (!stagingAuth) {
    return NextResponse.next()
  }

  // Allow health check endpoint without basic auth
  if (req.nextUrl.pathname.startsWith('/api/health')) {
    return NextResponse.next()
  }

  const authHeader = req.headers.get('authorization')

  if (authHeader) {
    const authValue = authHeader.split(' ')[1]
    if (authValue) {
      try {
        const decoded = Buffer.from(authValue, 'base64').toString('utf-8')
        if (decoded === stagingAuth) {
          return NextResponse.next()
        }
      } catch {
        // decoding failed
      }
    }
  }

  return new NextResponse('Authentication Required', {
    status: 401,
    headers: {
      'WWW-Authenticate': 'Basic realm="Secure Staging Area"',
    },
  })
}

export const config = {
  matcher: ['/:path*'],
}
