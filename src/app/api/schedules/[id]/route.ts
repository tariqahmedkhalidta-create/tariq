import { NextResponse } from 'next/server'
import prisma from '@/lib/prisma'

export async function PUT(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    const body = await req.json()
    const { vehicleId, driverId, daysOfWeek, startTime, endTime, effectiveFrom, effectiveTo, notes } = body
    const schedule = await prisma.driverSchedule.update({
      where: { id },
      data: {
        vehicleId,
        driverId,
        daysOfWeek,
        startTime,
        endTime,
        effectiveFrom: new Date(effectiveFrom),
        effectiveTo: effectiveTo ? new Date(effectiveTo) : null,
        notes: notes || null,
      },
    })
    return NextResponse.json(schedule)
  } catch (e) {
    console.error(e)
    return NextResponse.json({ error: 'Failed to update schedule' }, { status: 500 })
  }
}

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    await prisma.driverSchedule.delete({ where: { id } })
    return NextResponse.json({ ok: true })
  } catch (e) {
    console.error(e)
    return NextResponse.json({ error: 'Failed to delete schedule' }, { status: 500 })
  }
}
