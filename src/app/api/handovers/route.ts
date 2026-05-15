import { NextResponse } from 'next/server'
import prisma from '@/lib/prisma'

export async function GET() {
  try {
    const handovers = await prisma.vehicleHandover.findMany({
      include: {
        vehicle: { select: { id: true, plateNumber: true, make: true, model: true, odometer: true } },
        driver:  { select: { id: true, name: true, employeeId: true, phone: true } },
      },
      orderBy: { receivedAt: 'desc' },
    })
    return NextResponse.json(handovers)
  } catch (e) {
    console.error(e)
    return NextResponse.json({ error: 'Failed to fetch handovers' }, { status: 500 })
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json()
    const { vehicleId, driverId, receivedAt, receivedOdometer, condition, notes } = body
    const handover = await prisma.vehicleHandover.create({
      data: {
        vehicleId,
        driverId,
        receivedAt: new Date(receivedAt),
        receivedOdometer: receivedOdometer ? Number(receivedOdometer) : null,
        condition: condition || null,
        notes: notes || null,
      },
      include: {
        vehicle: { select: { plateNumber: true, make: true, model: true } },
        driver:  { select: { name: true, employeeId: true } },
      },
    })
    return NextResponse.json(handover, { status: 201 })
  } catch (e) {
    console.error(e)
    return NextResponse.json({ error: 'Failed to create handover' }, { status: 500 })
  }
}
