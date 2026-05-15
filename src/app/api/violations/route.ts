import { NextRequest, NextResponse } from 'next/server'
import prisma from '@/lib/prisma'

export async function GET() {
  try {
    const violations = await prisma.trafficViolation.findMany({
      orderBy: { date: 'desc' },
      include: {
        vehicle: { select: { plateNumber: true, make: true, model: true } },
        driver: { select: { name: true } },
      },
    })
    return NextResponse.json(violations)
  } catch (error) {
    return NextResponse.json({ error: 'Failed to fetch violations' }, { status: 500 })
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const violation = await prisma.trafficViolation.create({
      data: {
        vehicleId: body.vehicleId,
        driverId: body.driverId || null,
        date: new Date(body.date),
        type: body.type,
        amount: Number(body.amount),
        status: body.status || 'unpaid',
        authority: body.authority,
        referenceNumber: body.referenceNumber || null,
      },
      include: {
        vehicle: { select: { plateNumber: true, make: true, model: true } },
        driver: { select: { name: true } },
      },
    })
    return NextResponse.json(violation, { status: 201 })
  } catch (error) {
    return NextResponse.json({ error: 'Failed to create violation' }, { status: 500 })
  }
}
