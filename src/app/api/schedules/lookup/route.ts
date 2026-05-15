import { NextResponse } from 'next/server'
import prisma from '@/lib/prisma'

// GET /api/schedules/lookup?vehicleId=xxx&date=2026-05-11&time=14:30
// Returns the driver scheduled for that vehicle at that date + time
export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url)
    const vehicleId = searchParams.get('vehicleId')
    const dateStr   = searchParams.get('date')   // YYYY-MM-DD
    const timeStr   = searchParams.get('time')   // HH:MM

    if (!vehicleId || !dateStr || !timeStr) {
      return NextResponse.json({ error: 'Missing params' }, { status: 400 })
    }

    const queryDate = new Date(dateStr)
    const dayOfWeek = queryDate.getDay() // 0=Sun … 6=Sat

    // Fetch all active schedules for this vehicle
    const schedules = await prisma.driverSchedule.findMany({
      where: {
        vehicleId,
        effectiveFrom: { lte: queryDate },
      },
      include: {
        driver: { select: { id: true, name: true, employeeId: true, phone: true } },
        vehicle: { select: { plateNumber: true } },
      },
    })

    // Filter in JS: correct day-of-week, time range, effectiveTo
    const match = schedules.find(s => {
      if (s.effectiveTo && new Date(s.effectiveTo) < queryDate) return false
      const days = s.daysOfWeek.split(',').map(Number)
      if (!days.includes(dayOfWeek)) return false
      return timeStr >= s.startTime && timeStr < s.endTime
    })

    if (!match) {
      return NextResponse.json({ driver: null })
    }

    return NextResponse.json({
      driver: match.driver,
      schedule: {
        daysOfWeek: match.daysOfWeek,
        startTime:  match.startTime,
        endTime:    match.endTime,
        notes:      match.notes,
      },
    })
  } catch (e) {
    console.error(e)
    return NextResponse.json({ error: 'Lookup failed' }, { status: 500 })
  }
}
