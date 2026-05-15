import { NextRequest, NextResponse } from 'next/server'
import prisma from '@/lib/prisma'

export async function GET() {
  try {
    const tolls = await prisma.tollTransaction.findMany({
      orderBy: { date: 'desc' },
      include: {
        vehicle: { select: { plateNumber: true, make: true, model: true } },
      },
    })
    const balances = await prisma.vehicle.findMany({
      select: { id: true, plateNumber: true, make: true, model: true, salikBalance: true, darbBalance: true },
      orderBy: { plateNumber: 'asc' },
    })
    return NextResponse.json({ transactions: tolls, balances })
  } catch (error) {
    return NextResponse.json({ error: 'Failed to fetch toll data' }, { status: 500 })
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const toll = await prisma.tollTransaction.create({
      data: {
        vehicleId: body.vehicleId,
        system: body.system,
        date: new Date(body.date),
        amount: Number(body.amount),
        location: body.location || null,
        balance: Number(body.balance) || 0,
      },
      include: { vehicle: { select: { plateNumber: true, make: true, model: true } } },
    })

    const balanceField = body.system === 'SALIK' ? { salikBalance: Number(body.balance) } : { darbBalance: Number(body.balance) }
    await prisma.vehicle.update({ where: { id: body.vehicleId }, data: balanceField })

    return NextResponse.json(toll, { status: 201 })
  } catch (error) {
    return NextResponse.json({ error: 'Failed to create toll transaction' }, { status: 500 })
  }
}
