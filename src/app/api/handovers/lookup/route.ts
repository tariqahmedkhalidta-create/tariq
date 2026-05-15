import { NextResponse } from 'next/server'
import prisma from '@/lib/prisma'

// GET /api/handovers/lookup?vehicleId=xxx&datetime=2026-05-11T14:30:00
// Returns the driver who had the vehicle at the given datetime based on handover records
export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url)
    const vehicleId = searchParams.get('vehicleId')
    const datetimeStr = searchParams.get('datetime')

    if (!vehicleId || !datetimeStr) {
      return NextResponse.json({ error: 'Missing params' }, { status: 400 })
    }

    const queryDt = new Date(datetimeStr)

    // Find handover where:
    // - vehicle matches
    // - receivedAt <= queryDt
    // - returnedAt is null OR returnedAt >= queryDt
    const handovers = await prisma.vehicleHandover.findMany({
      where: {
        vehicleId,
        receivedAt: { lte: queryDt },
      },
      include: {
        driver: { select: { id: true, name: true, employeeId: true, phone: true } },
        vehicle: { select: { plateNumber: true } },
      },
      orderBy: { receivedAt: 'desc' },
    })

    const match = handovers.find(h =>
      !h.returnedAt || new Date(h.returnedAt) >= queryDt
    )

    if (!match) {
      return NextResponse.json({ driver: null, source: null })
    }

    return NextResponse.json({
      driver: match.driver,
      source: 'handover',
      handover: {
        id: match.id,
        receivedAt: match.receivedAt,
        returnedAt: match.returnedAt,
        receivedOdometer: match.receivedOdometer,
        condition: match.condition,
        notes: match.notes,
      },
    })
  } catch (e) {
    console.error(e)
    return NextResponse.json({ error: 'Lookup failed' }, { status: 500 })
  }
}
