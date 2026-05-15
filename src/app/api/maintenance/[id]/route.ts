import { NextRequest, NextResponse } from 'next/server'
import prisma from '@/lib/prisma'

export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    const body = await req.json()
    const record = await prisma.maintenanceRecord.update({
      where: { id },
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
    return NextResponse.json(record)
  } catch (error) {
    return NextResponse.json({ error: 'Failed to update record' }, { status: 500 })
  }
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    await prisma.maintenanceRecord.delete({ where: { id } })
    return NextResponse.json({ success: true })
  } catch (error) {
    return NextResponse.json({ error: 'Failed to delete record' }, { status: 500 })
  }
}
