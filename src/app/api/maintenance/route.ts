import { NextRequest, NextResponse } from 'next/server'
import prisma from '@/lib/prisma'

export async function GET() {
  try {
    const records = await prisma.maintenanceRecord.findMany({
      orderBy: { date: 'desc' },
      include: {
        vehicle: { select: { plateNumber: true, make: true, model: true } },
      },
    })
    return NextResponse.json(records)
  } catch (error) {
    return NextResponse.json({ error: 'Failed to fetch maintenance records' }, { status: 500 })
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const record = await prisma.maintenanceRecord.create({
      data: {
        vehicleId: body.vehicleId,
        type: body.type,
        date: new Date(body.date),
        nextDueDate: body.nextDueDate ? new Date(body.nextDueDate) : null,
        nextDueMileage: body.nextDueMileage ? Number(body.nextDueMileage) : null,
        cost: Number(body.cost),
        description: body.description || null,
        vendor: body.vendor || null,
        odometer: body.odometer ? Number(body.odometer) : null,
      },
      include: { vehicle: { select: { plateNumber: true, make: true, model: true } } },
    })
    return NextResponse.json(record, { status: 201 })
  } catch (error) {
    return NextResponse.json({ error: 'Failed to create maintenance record' }, { status: 500 })
  }
}
