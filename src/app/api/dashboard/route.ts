import { NextResponse } from 'next/server'
import prisma from '@/lib/prisma'
import { addDays, startOfMonth, endOfMonth, subMonths, format } from 'date-fns'

export async function GET() {
  try {
    const now = new Date()
    const in30Days = addDays(now, 30)
    const in60Days = addDays(now, 60)

    const [
      totalVehicles,
      activeVehicles,
      activeDrivers,
      unpaidViolations,
      expiringReg,
      expiringInsurance,
      expiringLicenses,
      lowSalik,
      lowDarb,
      recentViolations,
    ] = await Promise.all([
      prisma.vehicle.count(),
      prisma.vehicle.count({ where: { status: 'active' } }),
      prisma.driver.count({ where: { status: 'active' } }),
      prisma.trafficViolation.aggregate({
        where: { status: 'unpaid' },
        _sum: { amount: true },
        _count: { id: true },
      }),
      prisma.vehicle.findMany({
        where: { registrationExpiry: { gte: now, lte: in60Days } },
        select: { id: true, plateNumber: true, make: true, model: true, registrationExpiry: true },
        orderBy: { registrationExpiry: 'asc' },
      }),
      prisma.vehicle.findMany({
        where: { insuranceExpiry: { gte: now, lte: in60Days } },
        select: { id: true, plateNumber: true, make: true, model: true, insuranceExpiry: true },
        orderBy: { insuranceExpiry: 'asc' },
      }),
      prisma.driver.findMany({
        where: { licenseExpiry: { gte: now, lte: in60Days } },
        select: { id: true, name: true, employeeId: true, licenseExpiry: true },
        orderBy: { licenseExpiry: 'asc' },
      }),
      prisma.vehicle.findMany({
        where: { salikBalance: { lt: 100 } },
        select: { id: true, plateNumber: true, make: true, model: true, salikBalance: true },
        orderBy: { salikBalance: 'asc' },
        take: 5,
      }),
      prisma.vehicle.findMany({
        where: { darbBalance: { lt: 100 } },
        select: { id: true, plateNumber: true, make: true, model: true, darbBalance: true },
        orderBy: { darbBalance: 'asc' },
        take: 5,
      }),
      prisma.trafficViolation.findMany({
        take: 6,
        orderBy: { date: 'desc' },
        include: {
          vehicle: { select: { plateNumber: true, make: true, model: true } },
          driver: { select: { name: true } },
        },
      }),
    ])

    const monthlyCosts = []
    for (let i = 5; i >= 0; i--) {
      const d = subMonths(now, i)
      const start = startOfMonth(d)
      const end = endOfMonth(d)
      const [fuel, maint, viol, toll] = await Promise.all([
        prisma.fuelRecord.aggregate({ where: { date: { gte: start, lte: end } }, _sum: { totalCost: true } }),
        prisma.maintenanceRecord.aggregate({ where: { date: { gte: start, lte: end } }, _sum: { cost: true } }),
        prisma.trafficViolation.aggregate({ where: { date: { gte: start, lte: end } }, _sum: { amount: true } }),
        prisma.tollTransaction.aggregate({ where: { date: { gte: start, lte: end } }, _sum: { amount: true } }),
      ])
      monthlyCosts.push({
        month: format(d, 'MMM yy'),
        fuel: Math.round(fuel._sum.totalCost || 0),
        maintenance: Math.round(maint._sum.cost || 0),
        violations: Math.round(viol._sum.amount || 0),
        tolls: Math.round(toll._sum.amount || 0),
      })
    }

    const alerts = [
      ...expiringReg.map(v => ({
        type: 'registration',
        label: `${v.plateNumber} — ${v.make} ${v.model}`,
        expiry: v.registrationExpiry,
        urgent: new Date(v.registrationExpiry) <= in30Days,
      })),
      ...expiringInsurance.map(v => ({
        type: 'insurance',
        label: `${v.plateNumber} — ${v.make} ${v.model}`,
        expiry: v.insuranceExpiry,
        urgent: new Date(v.insuranceExpiry!) <= in30Days,
      })),
      ...expiringLicenses.map(d => ({
        type: 'license',
        label: `${d.name} (${d.employeeId})`,
        expiry: d.licenseExpiry,
        urgent: new Date(d.licenseExpiry) <= in30Days,
      })),
    ].sort((a, b) => new Date(a.expiry).getTime() - new Date(b.expiry).getTime())

    return NextResponse.json({
      stats: {
        totalVehicles,
        activeVehicles,
        activeDrivers,
        unpaidAmount: unpaidViolations._sum.amount || 0,
        unpaidCount: unpaidViolations._count.id,
        alertCount: alerts.length,
      },
      alerts,
      monthlyCosts,
      recentViolations,
      lowSalik,
      lowDarb,
    })
  } catch (error) {
    console.error(error)
    return NextResponse.json({ error: 'Failed to fetch dashboard data' }, { status: 500 })
  }
}
