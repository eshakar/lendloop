"use client";

import { parseISO, startOfToday } from "date-fns";
import { useState } from "react";
import type { DateRange } from "react-day-picker";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { api } from "@/convex/_generated/api";
import { formatDateRange, toDateString } from "@/lib/format-date";
import { useToastMutation } from "@/lib/use-toast-mutation";
import type { Tool } from "./tool-card";

export function RequestDialog({ tool }: { tool: Tool }) {
  const [isOpen, setIsOpen] = useState(false);
  const [range, setRange] = useState<DateRange>();
  const request = useToastMutation(api.loans.request, `Request sent for ${tool.name}`);

  const startDate = range?.from && toDateString(range.from);
  const endDate = range?.to && toDateString(range.to);

  // A convenience only. Convex checks the dates again.
  const unavailableDays = [
    { before: startOfToday() },
    ...tool.bookedDates.map((booked) => ({
      from: parseISO(booked.startDate),
      to: parseISO(booked.endDate),
    })),
  ];

  function changeOpen(open: boolean) {
    setIsOpen(open);
    if (!open) setRange(undefined);
  }

  async function submit() {
    if (!startDate || !endDate) return;
    const isSaved = await request.run({ toolId: tool._id, startDate, endDate });
    if (isSaved) changeOpen(false);
  }

  return (
    <Dialog open={isOpen} onOpenChange={changeOpen}>
      <DialogTrigger render={<Button aria-label={`Request ${tool.name}`} />}>
        Request to borrow
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Borrow {tool.name}</DialogTitle>
          <DialogDescription>
            Pick the first day, then the last. For a single day, pick just one.
            {!tool.isAvailable && " It is on loan now, but you can ask for later dates."}
          </DialogDescription>
        </DialogHeader>
        <Calendar
          mode="range"
          selected={range}
          onSelect={setRange}
          disabled={unavailableDays}
          excludeDisabled
          className="mx-auto bg-transparent [--cell-size:--spacing(9)]"
        />
        <p aria-live="polite" className="text-center font-medium">
          {startDate && endDate ? formatDateRange(startDate, endDate) : "No dates chosen yet"}
        </p>
        <DialogFooter>
          <Button size="lg" disabled={!startDate || !endDate || request.isPending} onClick={submit}>
            {request.isPending ? "Sending..." : "Send request"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
