import { NextRequest, NextResponse } from 'next/server'
import prisma from '@/lib/prisma'

export async function GET() {
  try {
    const drivers = await prisma.driver.findMany({
      orderBy: { createdAt: 'desc' },
      include: {
        assignments: {
          where: { endDate: null },
          include: { vehicle: { select: { plateNumber: true, make: true, model: true } } },
          take: 1,
        },
      },
    })
    return NextResponse.json(drivers)
  } catch (error) {
    return NextResponse.json({ error: 'Failed to fetch drivers' }, { status: 500 })
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const driver = await prisma.driver.create({
      data: {
        name: body.name,
        employeeId: body.employeeId,
        phone: body.phone,
        email: body.email || null,
        licenseNumber: body.licenseNumber,
        licenseExpiry: new Date(body.licenseExpiry),
        licenseCategory: body.licenseCategory || 'light',
        nationality: body.nationality,
        status: body.status || 'active',
      },
    })
    return NextResponse.json(driver, { status: 201 })
  } catch (error: any) {
    if (error.code === 'P2002') {
      return NextResponse.json({ error: 'Employee ID or license already exists' }, { status: 409 })
    }
    return NextResponse.json({ error: 'Failed to create driver' }, { status: 500 })
  }
}
