import { NextRequest, NextResponse } from 'next/server'
import prisma from '@/lib/prisma'

export async function GET(req: NextRequest) {
  const q = req.nextUrl.searchParams.get('q')?.trim()
  if (!q) return NextResponse.json({ error: 'query required' }, { status: 400 })

  // Search by plate number OR driver name
  const [vehicle, driverMatch] = await Promise.all([
    prisma.vehicle.findFirst({
      where: { plateNumber: { contains: q } },
    }),
    prisma.driver.findFirst({
      where: { name: { contains: q } },
    }),
  ])

  // If found by driver name, get their current assigned vehicle
  let targetVehicle = vehicle
  let targetDriver = driverMatch

  if (!targetVehicle && driverMatch) {
    const assignment = await prisma.vehicleAssignment.findFirst({
      where: { driverId: driverMatch.id, endDate: null },
      include: { vehicle: true },
    })
    if (assignment) targetVehicle = assignment.vehicle
  }

  if (!targetVehicle) return NextResponse.json({ error: 'not found' }, { status: 404 })

  // Get current driver from active assignment
  const activeAssignment = await prisma.vehicleAssignment.findFirst({
    where: { vehicleId: targetVehicle.id, endDate: null },
    include: { driver: true },
    orderBy: { startDate: 'desc' },
  })

  if (!targetDriver) targetDriver = activeAssignment?.driver ?? null

  // Fetch all related data in parallel
  const [
    handovers,
    violations,
    maintenance,
    fuelRecords,
    allAssignments,
  ] = await Promise.all([
    prisma.vehicleHandover.findMany({
      where: { vehicleId: targetVehicle.id },
      include: { driver: true },
      orderBy: { receivedAt: 'desc' },
    }),
    prisma.trafficViolation.findMany({
      where: { vehicleId: targetVehicle.id },
      include: { driver: true },
      orderBy: { date: 'desc' },
    }),
    prisma.maintenanceRecord.findMany({
      where: { vehicleId: targetVehicle.id },
      orderBy: { date: 'desc' },
    }),
    prisma.fuelRecord.findMany({
      where: { vehicleId: targetVehicle.id },
      include: { driver: true },
      orderBy: { date: 'desc' },
      take: 20,
    }),
    prisma.vehicleAssignment.findMany({
      where: { vehicleId: targetVehicle.id },
      include: { driver: true },
      orderBy: { startDate: 'desc' },
    }),
  ])

  // Cost totals
  const totalFuel = fuelRecords.reduce((s, r) => s + r.totalCost, 0)
  const totalMaint = maintenance.reduce((s, r) => s + r.cost, 0)
  const totalViol = violations.reduce((s, r) => s + r.amount, 0)
  const unpaidViol = violations.filter(v => v.status === 'unpaid').reduce((s, r) => s + r.amount, 0)

  return NextResponse.json({
    vehicle: targetVehicle,
    currentDriver: activeAssignment?.driver ?? null,
    activeAssignment: activeAssignment ? {
      startDate: activeAssignment.startDate,
    } : null,
    allAssignments,
    handovers,
    violations,
    maintenance,
    fuelRecords,
    costs: { totalFuel, totalMaint, totalViol, unpaidViol, grandTotal: totalFuel + totalMaint + totalViol },
  })
}
