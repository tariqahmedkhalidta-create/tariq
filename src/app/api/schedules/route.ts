import { NextResponse } from 'next/server'
import prisma from '@/lib/prisma'

export async function GET() {
  try {
    const schedules = await prisma.driverSchedule.findMany({
      include: {
        vehicle: { select: { id: true, plateNumber: true, make: true, model: true } },
        driver:  { select: { id: true, name: true, employeeId: true } },
      },
      orderBy: { createdAt: 'desc' },
    })
    return NextResponse.json(schedules)
  } catch (e) {
    console.error(e)
    return NextResponse.json({ error: 'Failed to fetch schedules' }, { status: 500 })
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json()
    const { vehicleId, driverId, daysOfWeek, startTime, endTime, effectiveFrom, effectiveTo, notes } = body
    const schedule = await prisma.driverSchedule.create({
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
    return NextResponse.json(schedule, { status: 201 })
  } catch (e) {
    console.error(e)
    return NextResponse.json({ error: 'Failed to create schedule' }, { status: 500 })
  }
}
