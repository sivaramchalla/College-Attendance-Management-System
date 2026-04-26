import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';

export async function POST(request: Request) {
  try {
    const { classId, presentStudents, duration, cameraId } = await request.json();

    const classData = await prisma.class.findUnique({
      where: { id: classId },
      include: { students: true },
    });

    if (!classData) {
      return NextResponse.json({ error: 'Class not found' }, { status: 404 });
    }

    const totalStudents = classData.students.length;
    const day = new Date().toLocaleString('en-US', { weekday: 'long' }).toUpperCase();

    const attendance = await prisma.attendance.create({
      data: {
        classId,
        date: new Date(),
        day: day as any, // assuming 'Day' enum accepts capitalized weekday names
        present: presentStudents.length,
        total: totalStudents,
        duration,
        cameraId,
      },
    });

    return NextResponse.json(attendance);
  } catch (error) {
    console.error('Error syncing attendance:', error);
    return NextResponse.json(
      { error: 'Failed to sync attendance' },
      { status: 500 }
    );
  }
}
