import { NextResponse } from 'next/server'
import prisma from '@/lib/prisma'

export async function PUT(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    const body = await req.json()
    const { returnedAt, returnedOdometer, condition, notes, vehicleId, driverId, receivedAt, receivedOdometer } = body

    const handover = await prisma.vehicleHandover.update({
      where: { id },
      data: {
        ...(vehicleId && { vehicleId }),
        ...(driverId && { driverId }),
        ...(receivedAt && { receivedAt: new Date(receivedAt) }),
        ...(receivedOdometer !== undefined && { receivedOdometer: receivedOdometer ? Number(receivedOdometer) : null }),
        ...(returnedAt !== undefined && { returnedAt: returnedAt ? new Date(returnedAt) : null }),
        ...(returnedOdometer !== undefined && { returnedOdometer: returnedOdometer ? Number(returnedOdometer) : null }),
        ...(condition !== undefined && { condition: condition || null }),
        ...(notes !== undefined && { notes: notes || null }),
      },
    })
    return NextResponse.json(handover)
  } catch (e) {
    console.error(e)
    return NextResponse.json({ error: 'Failed to update handover' }, { status: 500 })
  }
}

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    await prisma.vehicleHandover.delete({ where: { id } })
    return NextResponse.json({ ok: true })
  } catch (e) {
    console.error(e)
    return NextResponse.json({ error: 'Failed to delete handover' }, { status: 500 })
  }
}
