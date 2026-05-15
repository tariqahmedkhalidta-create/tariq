import { NextRequest, NextResponse } from 'next/server'

export async function POST(req: NextRequest) {
  const { username, password } = await req.json()

  const validUser = process.env.ADMIN_USERNAME
  const validPass = process.env.ADMIN_PASSWORD
  const secret   = process.env.AUTH_SECRET ?? 'fallback-secret'

  if (username !== validUser || password !== validPass) {
    return NextResponse.json({ error: 'Invalid credentials' }, { status: 401 })
  }

  // Simple signed token: base64(payload).base64(secret hash)
  const payload = Buffer.from(JSON.stringify({ username, ts: Date.now() })).toString('base64')
  const sig     = Buffer.from(secret + payload).toString('base64').slice(0, 32)
  const token   = `${payload}.${sig}`

  const res = NextResponse.json({ ok: true })
  res.cookies.set('session', token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: 60 * 60 * 24 * 7, // 7 days
  })
  return res
}
