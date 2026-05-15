import { NextRequest, NextResponse } from 'next/server'
import prisma from '@/lib/prisma'

export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    const body = await req.json()
    const vehicle = await prisma.vehicle.update({
      where: { id },
      data: {
        plateNumber: body.plateNumber,
        make: body.make,
        model: body.model,
        year: Number(body.year),
        color: body.color,
        type: body.type,
        status: body.status,
        registrationExpiry: new Date(body.registrationExpiry),
        insuranceExpiry: new Date(body.insuranceExpiry),
        salikBalance: Number(body.salikBalance),
        darbBalance: Number(body.darbBalance),
        odometer: Number(body.odometer),
      },
    })
    return NextResponse.json(vehicle)
  } catch (error) {
    return NextResponse.json({ error: 'Failed to update vehicle' }, { status: 500 })
  }
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    await prisma.vehicle.delete({ where: { id } })
    return NextResponse.json({ success: true })
  } catch (error) {
    return NextResponse.json({ error: 'Failed to delete vehicle' }, { status: 500 })
  }
}
