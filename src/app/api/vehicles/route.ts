import { NextRequest, NextResponse } from 'next/server'
import prisma from '@/lib/prisma'

export async function GET() {
  try {
    const vehicles = await prisma.vehicle.findMany({
      orderBy: { createdAt: 'desc' },
      include: {
        assignments: {
          where: { endDate: null },
          include: { driver: { select: { name: true } } },
          take: 1,
        },
      },
    })
    return NextResponse.json(vehicles)
  } catch (error) {
    return NextResponse.json({ error: 'Failed to fetch vehicles' }, { status: 500 })
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const vehicle = await prisma.vehicle.create({
      data: {
        plateNumber: body.plateNumber,
        make: body.make,
        model: body.model,
        year: Number(body.year),
        color: body.color,
        type: body.type || 'sedan',
        status: body.status || 'active',
        registrationExpiry: new Date(body.registrationExpiry),
        insuranceExpiry: new Date(body.insuranceExpiry),
        salikBalance: Number(body.salikBalance) || 0,
        darbBalance: Number(body.darbBalance) || 0,
        odometer: Number(body.odometer) || 0,
      },
    })
    return NextResponse.json(vehicle, { status: 201 })
  } catch (error: any) {
    if (error.code === 'P2002') {
      return NextResponse.json({ error: 'Plate number already exists' }, { status: 409 })
    }
    return NextResponse.json({ error: 'Failed to create vehicle' }, { status: 500 })
  }
}
