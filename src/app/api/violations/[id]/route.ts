import { NextRequest, NextResponse } from 'next/server'
import prisma from '@/lib/prisma'

export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    const body = await req.json()
    const violation = await prisma.trafficViolation.update({
      where: { id },
      data: {
        status: body.status,
        paidAt: body.status === 'paid' ? new Date() : null,
        type: body.type,
        amount: body.amount ? Number(body.amount) : undefined,
        authority: body.authority,
        referenceNumber: body.referenceNumber,
      },
      include: {
        vehicle: { select: { plateNumber: true, make: true, model: true } },
        driver: { select: { name: true } },
      },
    })
    return NextResponse.json(violation)
  } catch (error) {
    return NextResponse.json({ error: 'Failed to update violation' }, { status: 500 })
  }
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    await prisma.trafficViolation.delete({ where: { id } })
    return NextResponse.json({ success: true })
  } catch (error) {
    return NextResponse.json({ error: 'Failed to delete violation' }, { status: 500 })
  }
}
