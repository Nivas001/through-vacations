"use client";

import { useState } from "react";
import { ArrowDown, ArrowUp, Copy, GripVertical, Plus, Trash2 } from "lucide-react";
import { Reorder, useDragControls } from "motion/react";
import { toast } from "sonner";
import { formatDay } from "@/lib/travel/dates";
import { blankDay, dayDate, dayNumber, MEALS, newId, type TourDay } from "@/lib/documents/tour";
import { AreaField, swap, TextField, Toggle } from "../fields";
import { change, putBack, type StepProps } from "./parts";

export function DaysStep({ tour, set }: StepProps) {
  const [short, setShort] = useState(false);
  const { days } = tour;
  const add = () => set((t) => ({ days: [...t.days, { ...blankDay(), from: t.days.at(-1)?.to ?? "" }] }));

  function remove(day: TourDay, at: number) {
    set((t) => ({ days: t.days.filter((d) => d.id !== day.id) }));
    toast(`Day ${dayNumber(day, at)} deleted.`, { action: { label: "Undo", onClick: () => set((t) => ({ days: putBack(t.days, at, day) })) } });
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm text-[var(--cb-muted)]">Dates follow the order of the days.</p>
        {days.length > 1 && <Toggle on={short} onChange={setShort}>Show titles only</Toggle>}
      </div>
      <Reorder.Group as="ol" axis="y" values={days.map((d) => d.id)} onReorder={(ids: string[]) => set((t) => ({ days: ids.flatMap((id) => t.days.find((d) => d.id === id) ?? []) }))} className="space-y-4">
        {days.map((day, i) => (
          <DayCard
            key={day.id} day={day} index={i} count={days.length} date={dayDate(tour, i)} short={short}
            onChange={(patch) => set((t) => ({ days: change(t.days, day.id, patch) }))}
            onMove={(by) => set((t) => ({ days: swap(t.days, i, i + by) }))}
            onCopy={() => set((t) => ({ days: putBack(t.days, i + 1, { ...day, id: newId(), number: "" }) }))}
            onRemove={() => remove(day, i)}
          />
        ))}
      </Reorder.Group>
      <button type="button" onClick={add} disabled={days.length >= 120} className="cb-btn cb-btn-ink"><Plus className="size-4" /> Add day</button>
    </div>
  );
}

function DayCard({ day, index, count, date, short, onChange, onMove, onCopy, onRemove }: {
  day: TourDay; index: number; count: number; date: string; short: boolean;
  onChange: (patch: Partial<TourDay>) => void; onMove: (by: number) => void; onCopy: () => void; onRemove: () => void;
}) {
  const drag = useDragControls();
  const name = `Day ${dayNumber(day, index)}`;
  return (
    <Reorder.Item as="li" value={day.id} dragListener={false} dragControls={drag} layout="position" className="cb-pane relative p-4 sm:p-5">
      <div className="flex flex-wrap items-center gap-2">
        <span aria-hidden title="Drag to move" onPointerDown={(e) => drag.start(e)} className="cursor-grab touch-none rounded-lg p-1.5 text-[var(--cb-muted)] hover:bg-[var(--cb-well)] active:cursor-grabbing"><GripVertical className="size-4" /></span>
        <h2 className="min-w-0 flex-1 font-display text-lg font-bold break-words">
          {name}{short && day.title && <span className="font-sans text-sm font-medium">, {day.title}</span>}
          {date && <span className="ml-2 font-sans text-[13px] font-normal text-[var(--cb-muted)]">{formatDay(date)}</span>}
        </h2>
        <div className="flex gap-1.5">
          <button type="button" aria-label={`Move ${name} up`} disabled={index === 0} onClick={() => onMove(-1)} className="cb-btn cb-btn-sm disabled:opacity-40"><ArrowUp className="size-3.5" /></button>
          <button type="button" aria-label={`Move ${name} down`} disabled={index === count - 1} onClick={() => onMove(1)} className="cb-btn cb-btn-sm disabled:opacity-40"><ArrowDown className="size-3.5" /></button>
          <button type="button" aria-label={`Copy ${name}`} title="Copy this day" onClick={onCopy} className="cb-btn cb-btn-sm"><Copy className="size-3.5" /></button>
          <button type="button" aria-label={`Delete ${name}`} title="Delete this day" disabled={count === 1} onClick={onRemove} className="cb-btn cb-btn-sm disabled:opacity-40"><Trash2 className="size-3.5" /></button>
        </div>
      </div>
      {!short && (
        <div className="mt-4 grid gap-4 sm:grid-cols-6">
          <TextField label="Day number" className="sm:col-span-1" value={day.number} maxLength={20} placeholder={String(index + 1).padStart(2, "0")} onChange={(number) => onChange({ number })} />
          <TextField label="Title" className="sm:col-span-5" value={day.title} maxLength={200} placeholder="Arrival and sightseeing" onChange={(title) => onChange({ title })} />
          <TextField label="From" optional className="sm:col-span-3" value={day.from} maxLength={120} onChange={(from) => onChange({ from })} />
          <TextField label="To" optional className="sm:col-span-3" value={day.to} maxLength={120} onChange={(to) => onChange({ to })} />
          <AreaField label="Plan for the day, one activity on each line" className="sm:col-span-6" rows={5} maxLength={6000} value={day.activities} placeholder={"Hotel check-in\nVisit Auroville\nEvening at Rock Beach"} onChange={(activities) => onChange({ activities })} />
          <div role="group" aria-label={`Meals on ${name}`} className="sm:col-span-3">
            <p className="mb-1.5 text-sm font-medium">Meals</p>
            <div className="flex flex-wrap gap-1.5">
              {MEALS.map((meal) => <Toggle key={meal} on={day.meals.includes(meal)} onChange={(on) => onChange({ meals: MEALS.filter((m) => (m === meal ? on : day.meals.includes(m))) })}>{meal}</Toggle>)}
            </div>
          </div>
          <div role="group" aria-label={`Night of ${name}`} className="sm:col-span-3">
            <p className="mb-1.5 text-sm font-medium">At night</p>
            <div className="flex flex-wrap gap-1.5">
              <Toggle on={day.overnight === "stay"} onChange={(on) => onChange({ overnight: on ? "stay" : "" })}>Overnight stay</Toggle>
              <Toggle on={day.overnight === "travel"} onChange={(on) => onChange({ overnight: on ? "travel" : "" })}>Travel</Toggle>
            </div>
          </div>
          {day.overnight && (
            <TextField
              label={day.overnight === "stay" ? "Staying at" : "Travel details"} className="sm:col-span-6" value={day.overnightText} maxLength={200}
              placeholder={day.overnight === "stay" ? "Munnar" : "Overnight train to Chennai"} onChange={(overnightText) => onChange({ overnightText })}
            />
          )}
        </div>
      )}
    </Reorder.Item>
  );
}
