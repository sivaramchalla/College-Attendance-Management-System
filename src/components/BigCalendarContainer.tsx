import prisma from "@/lib/prisma";
import BigCalendar from "./BigCalender";
import { adjustScheduleToCurrentWeek } from "@/lib/utils";
import { getServerSession } from "next-auth";
import { authOptions } from "@/auth";

const BigCalendarContainer = async ({
  type,
  id,
  classId,
}: {
  type: "teacherId" | "classId" | "studentId";
  id: string | number;
  classId?: number;
}) => {
  const session = await getServerSession(authOptions);
  const isAdmin = session?.user.role === "ADMIN";

  // Fetch all necessary data
  const [classes, subjects, teachers] = await Promise.all([
    prisma.class.findMany({
      select: { id: true, name: true },
    }),
    prisma.subject.findMany({
      select: { id: true, name: true },
    }),
    prisma.teacher.findMany({
      select: { id: true, name: true },
    }),
  ]);

  // Determine which lessons to fetch based on the type
  let whereClause = {};
  if (type === "teacherId") {
    whereClause = { teacherId: id as string };
  } else if (type === "classId") {
    whereClause = { classId: id as number };
  } else if (type === "studentId") {
    const student = await prisma.student.findUnique({
      where: { id: id as string },
      select: { classId: true },
    });
    whereClause = { classId: student?.classId };
  }

  const dataRes = await prisma.lesson.findMany({
    where: whereClause,
    include: { subject: true, teacher: true, class: true },
  });

  // Convert UTC times from DB to IST
  const data = dataRes.map((lesson) => {
    const start = new Date(lesson.startTime);
    const end = new Date(lesson.endTime);

    // Convert UTC to IST
    start.setHours(start.getHours() - 5, start.getMinutes() - 30);
    end.setHours(end.getHours() - 5, end.getMinutes() - 30);

    return {
      id: lesson.id,
      title: lesson.subject.name,
      start,
      end,
      subjectId: lesson.subjectId,
      teacherId: lesson.teacherId,
      classId: lesson.classId,
      className: lesson.class.name,
      teacherName: lesson.teacher.name,
    };
  });

  const schedule = adjustScheduleToCurrentWeek(data);

  return (
    <BigCalendar
      data={schedule}
      isAdmin={isAdmin}
      classes={classes}
      subjects={subjects}
      teachers={teachers}
      currentClassId={classId}
    />
  );
};

export default BigCalendarContainer;