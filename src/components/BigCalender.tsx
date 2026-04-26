"use client";

import {
  Calendar,
  momentLocalizer,
  View,
  Views,
  SlotInfo,
} from "react-big-calendar";
import moment from "moment-timezone";
import "react-big-calendar/lib/css/react-big-calendar.css";
import { useState } from "react";
import { useSession } from "next-auth/react";
import { Button } from "./ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogClose,
} from "./ui/dialog";
import { Input } from "./ui/input";
import { Label } from "./ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "./ui/select";
import { X } from "lucide-react";

moment.tz.setDefault("Asia/Kolkata");
const localizer = momentLocalizer(moment);

const BigCalendar = ({
  data,
  isAdmin,
  classes,
  subjects,
  teachers,
  currentClassId,
}: {
  data: { title: string; start: Date; end: Date }[];
  isAdmin: boolean;
  classes: { id: number; name: string }[];
  subjects: { id: number; name: string }[];
  teachers: { id: string; name: string }[];
  currentClassId?: number;
}) => {
  const [view, setView] = useState<View>(Views.WORK_WEEK);
  const [selectedSlot, setSelectedSlot] = useState<SlotInfo | null>(null);
  const [selectedEvent, setSelectedEvent] = useState<any>(null);
  const [newEvent, setNewEvent] = useState({
    title: "",
    subjectId: "",
    teacherId: "",
    classId: currentClassId?.toString() || "",
    start: new Date(),
    end: new Date(),
  });
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleOnChangeView = (selectedView: View) => {
    setView(selectedView);
  };

  const handleSelectSlot = (slotInfo: SlotInfo) => {
    if (!isAdmin) return;

    setSelectedSlot(slotInfo);
    setSelectedEvent(null);
    setNewEvent({
      title: "",
      subjectId: "",
      teacherId: "",
      classId: currentClassId?.toString() || classes[0]?.id.toString() || "",
      start: slotInfo.start,
      end: slotInfo.end,
    });
  };

  const handleSelectEvent = (event: any) => {
    if (!isAdmin) return;

    setSelectedEvent(event);
    setSelectedSlot(null);
    setNewEvent({
      title: event.title,
      subjectId: event.subjectId?.toString() || "",
      teacherId: event.teacherId || "",
      classId: event.classId?.toString() || "",
      start: event.start,
      end: event.end,
    });
  };

  const closeDialog = () => {
    setSelectedSlot(null);
    setSelectedEvent(null);
  };

  const handleAddOrUpdateEvent = async () => {
    if (
      !newEvent.title.trim() ||
      !newEvent.subjectId ||
      !newEvent.teacherId ||
      !newEvent.classId
    ) {
      alert("Please fill all required fields");
      return;
    }
  
    setIsSubmitting(true);
    try {
      const method = selectedEvent ? "PUT" : "POST";
      const url = selectedEvent
        ? `/api/lessons?id=${selectedEvent.id}` // Changed to query parameter
        : "/api/lessons";
  
      const response = await fetch(url, {
        method,
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          title: newEvent.title,
          subjectId: parseInt(newEvent.subjectId),
          teacherId: newEvent.teacherId,
          classId: parseInt(newEvent.classId),
          start: newEvent.start,
          end: newEvent.end,
        }),
      });
  
      if (response.ok) {
        closeDialog();
        window.location.reload();
      } else {
        const error = await response.json();
        console.error("Failed to save event:", error.message);
        alert(`Failed to save: ${error.message || "Unknown error"}`);
      }
    } catch (error) {
      console.error("Error saving event:", error);
      alert("Error saving event. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };
  
  const handleDeleteEvent = async () => {
    if (!selectedEvent) return;
  
    if (!confirm("Are you sure you want to delete this lesson?")) return;
  
    try {
      const response = await fetch(`/api/lessons?id=${selectedEvent.id}`, { // Changed to query parameter
        method: "DELETE",
      });
  
      if (response.ok) {
        closeDialog();
        window.location.reload();
      } else {
        const error = await response.json();
        console.error("Failed to delete event:", error.message);
        alert(`Failed to delete: ${error.message || "Unknown error"}`);
      }
    } catch (error) {
      console.error("Error deleting event:", error);
      alert("Error deleting event. Please try again.");
    }
  };

 

  return (
    <>
      <Calendar
        className="bg-white h-fit dark:bg-[#18181b] text-black dark:text-gray-500 flex items-center p-4 rounded-md"
        localizer={localizer}
        events={data}
        startAccessor="start"
        endAccessor="end"
        views={["work_week", "day"]}
        view={view}
        style={{ height: "98%" }}
        onView={handleOnChangeView}
        min={new Date(2025, 1, 0, 8, 0, 0)}
        max={new Date(2025, 1, 0, 17, 0, 0)}
        selectable={isAdmin ? "ignoreEvents" : false}
        onSelectSlot={handleSelectSlot}
        onSelectEvent={handleSelectEvent}
        eventPropGetter={() => ({
          style: {
            backgroundColor: "#3b82f6",
            borderColor: "#2563eb",
          },
        })}
      />

      {/* Dialog for Add/Edit */}
      <Dialog open={!!selectedSlot || !!selectedEvent} onOpenChange={(open) => !open && closeDialog()}>
        <DialogContent className="sm:max-w-4xl">
          <DialogHeader>
            <DialogTitle className="flex justify-between items-center">
              {selectedEvent ? "Edit Lesson" : "Add New Lesson"}
              <DialogClose className="rounded-sm opacity-70 hover:opacity-100">
                <X className="h-4 w-4" />
                <span className="sr-only">Close</span>
              </DialogClose>
            </DialogTitle>
          </DialogHeader>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <Label>Class</Label>
              <Select
                value={newEvent.classId}
                onValueChange={(value) => setNewEvent({ ...newEvent, classId: value })}
                disabled={!!currentClassId}
              >
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="Select class" />
                </SelectTrigger>
                <SelectContent>
                  {classes.map((cls) => (
                    <SelectItem key={cls.id} value={cls.id.toString()}>
                      {cls.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label>Subject *</Label>
              <Select
                value={newEvent.subjectId}
                onValueChange={(value) => setNewEvent({ ...newEvent, subjectId: value })}
              >
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="Select subject" />
                </SelectTrigger>
                <SelectContent>
                  {subjects.map((subj) => (
                    <SelectItem key={subj.id} value={subj.id.toString()}>
                      {subj.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label>Teacher *</Label>
              <Select
                value={newEvent.teacherId}
                onValueChange={(value) => setNewEvent({ ...newEvent, teacherId: value })}
              >
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="Select teacher" />
                </SelectTrigger>
                <SelectContent>
                  {teachers.map((teacher) => (
                    <SelectItem key={teacher.id} value={teacher.id}>
                      {teacher.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label>Title *</Label>
              <Input
                placeholder="Lesson title"
                value={newEvent.title}
                onChange={(e) => setNewEvent({ ...newEvent, title: e.target.value })}
              />
            </div>

            <div>
              <Label>Start Time *</Label>
              <Input
                type="datetime-local"
                value={moment(newEvent.start).format("YYYY-MM-DDTHH:mm")}
                onChange={(e) =>
                  setNewEvent({ ...newEvent, start: new Date(e.target.value) })
                }
              />
            </div>

            <div>
              <Label>End Time *</Label>
              <Input
                type="datetime-local"
                value={moment(newEvent.end).format("YYYY-MM-DDTHH:mm")}
                onChange={(e) =>
                  setNewEvent({ ...newEvent, end: new Date(e.target.value) })
                }
              />
            </div>
          </div>

          <div className="flex gap-2 pt-4">
            <Button onClick={handleAddOrUpdateEvent} disabled={isSubmitting}>
              {isSubmitting
                ? "Processing..."
                : selectedEvent
                ? "Update"
                : "Add"}{" "}
              Lesson
            </Button>
            {selectedEvent && (
              <Button
                variant="destructive"
                onClick={handleDeleteEvent}
                disabled={isSubmitting}
              >
                Delete Lesson
              </Button>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
};

export default BigCalendar;
