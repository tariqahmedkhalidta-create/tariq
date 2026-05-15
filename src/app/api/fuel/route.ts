import { NextRequest, NextResponse } from 'next/server'
import prisma from '@/lib/prisma'

export async function GET() {
  try {
    const records = await prisma.fuelRecord.findMany({
      orderBy: { date: 'desc' },
      include: {
        vehicle: { select: { plateNumber: true, make: true, model: true } },
        driver: { select: { name: true } },
      },
    })
    return NextResponse.json(records)
  } catch (error) {
    return NextResponse.json({ error: 'Failed to fetch fuel records' }, { status: 500 })
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const record = await prisma.fuelRecord.create({
      data: {
        vehicleId: body.vehicleId,
        driverId: body.driverId || null,
        date: new Date(body.date),
        liters: Number(body.liters),
        costPerLiter: Number(body.costPerLiter),
        totalCost: Number(body.liters) * Number(body.costPerLiter),
        odometer: body.odometer ? Number(body.odometer) : null,
        station: body.station || null,
      },
      include: {
        vehicle: { select: { plateNumber: true, make: true, model: true } },
        driver: { select: { name: true } },
      },
    })
    return NextResponse.json(record, { status: 201 })
  } catch (error) {
    return NextResponse.json({ error: 'Failed to create fuel record' }, { status: 500 })
  }
}
