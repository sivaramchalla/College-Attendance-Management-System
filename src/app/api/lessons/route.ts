import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/auth";
import { $Enums } from "@prisma/client";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const classId = searchParams.get("classId");
  
  try {
    const lessons = await prisma.lesson.findMany({
      where: classId ? { classId: parseInt(classId) } : {},
      include: { subject: true, teacher: true, class: true },
    });
    
    return NextResponse.json(lessons);
  } catch (error) {
    console.error("GET /api/lessons error:", error);
    return NextResponse.json(
      { error: "Failed to fetch lessons", details: error instanceof Error ? error.message : String(error) },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  const session = await getServerSession(authOptions);
  
  if (session?.user.role !== "ADMIN") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await req.json();
    if (!body) {
      return NextResponse.json({ error: "Request body is empty" }, { status: 400 });
    }

    const { title, subjectId, teacherId, classId, start, end } = body;

    // Validate required fields
    if (!title || !subjectId || !teacherId || !classId || !start || !end) {
      return NextResponse.json(
        { error: "Missing required fields" },
        { status: 400 }
      );
    }

    // Convert IST to UTC for database storage
    const startUTC = new Date(start);
    const endUTC = new Date(end);

    // Validate dates
    if (isNaN(startUTC.getTime()) || isNaN(endUTC.getTime())) {
      return NextResponse.json({ error: "Invalid date format" }, { status: 400 });
    }

    // Adjust for IST to UTC conversion (UTC is 5:30 hours behind IST)
    startUTC.setHours(startUTC.getHours() - 5, startUTC.getMinutes() - 30);
    endUTC.setHours(endUTC.getHours() - 5, endUTC.getMinutes() - 30);

    // Calculate day of week
    const days = ['SUNDAY', 'MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY'];
    const dayOfWeek = days[startUTC.getDay()] as keyof typeof $Enums.Day;

    const newLesson = await prisma.lesson.create({
      data: {
        name: title,
        subjectId: parseInt(subjectId),
        teacherId,
        classId: parseInt(classId),
        startTime: startUTC,
        endTime: endUTC,
        day: dayOfWeek,
      },
      include: { subject: true, teacher: true, class: true },
    });

    return NextResponse.json(newLesson);
  } catch (error) {
    console.error("POST /api/lessons error:", error);
    return NextResponse.json(
      { 
        error: "Failed to create lesson",
        details: error instanceof Error ? error.message : String(error)
      },
      { status: 500 }
    );
  }
}

export async function PUT(req: Request) {
  const session = await getServerSession(authOptions);
  
  if (session?.user.role !== "ADMIN") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id");
    
    if (!id) {
      return NextResponse.json(
        { error: "Lesson ID is required" },
        { status: 400 }
      );
    }

    const body = await req.json();
    if (!body) {
      return NextResponse.json({ error: "Request body is empty" }, { status: 400 });
    }

    const { title, subjectId, teacherId, classId, start, end } = body;

    const data: any = {
      name: title,
      subjectId: parseInt(subjectId),
      teacherId,
      classId: parseInt(classId),
    };

    // Convert IST to UTC if dates are provided
    if (start) {
      const startUTC = new Date(start);
      if (isNaN(startUTC.getTime())) {
        return NextResponse.json({ error: "Invalid start date format" }, { status: 400 });
      }
      startUTC.setHours(startUTC.getHours() - 5, startUTC.getMinutes() - 30);
      data.startTime = startUTC;
      
      // Update day if start time changed
      const days = ['SUNDAY', 'MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY'];
      data.day = days[startUTC.getDay()] as keyof typeof $Enums.Day;
    }
    
    if (end) {
      const endUTC = new Date(end);
      if (isNaN(endUTC.getTime())) {
        return NextResponse.json({ error: "Invalid end date format" }, { status: 400 });
      }
      endUTC.setHours(endUTC.getHours() - 5, endUTC.getMinutes() - 30);
      data.endTime = endUTC;
    }

    const updatedLesson = await prisma.lesson.update({
      where: { id: parseInt(id) },
      data,
      include: { subject: true, teacher: true, class: true },
    });

    return NextResponse.json(updatedLesson);
  } catch (error) {
    console.error("PUT /api/lessons error:", error);
    return NextResponse.json(
      { 
        error: "Failed to update lesson",
        details: error instanceof Error ? error.message : String(error)
      },
      { status: 500 }
    );
  }
}

export async function DELETE(req: Request) {
  const session = await getServerSession(authOptions);
  
  if (session?.user.role !== "ADMIN") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id");

  if (!id) {
    return NextResponse.json(
      { error: "Lesson ID is required" },
      { status: 400 }
    );
  }

  try {
    await prisma.lesson.delete({
      where: { id: parseInt(id) },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("DELETE /api/lessons error:", error);
    return NextResponse.json(
      { 
        error: "Failed to delete lesson",
        details: error instanceof Error ? error.message : String(error)
      },
      { status: 500 }
    );
  }
}