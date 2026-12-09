import type { FestivalStat, IDynamicEvent, Stat } from '@lotr/interfaces';
import { DynamicEventSuccessType } from '@lotr/interfaces';

let activeEventNames: Record<string, boolean> = {};
let activeEvents: IDynamicEvent[] = [];
let statTotals: Partial<Record<Stat | FestivalStat, number>> = {};

export function worldEventsGet(): IDynamicEvent[] {
  return activeEvents;
}

export function worldEventsSet(events: IDynamicEvent[]): void {
  activeEvents = events;
}

export function worldEventAdd(event: IDynamicEvent): void {
  activeEvents.push(event);
}

// get a stat value to boost with (not a percent)
export function worldEventStatGet(stat: Stat | FestivalStat): number {
  return statTotals[stat] ?? 0;
}

// used to check if there exists an event with this name
export function worldEventIsActive(eventName: string): boolean {
  return activeEventNames[eventName]!;
}

export function worldEventGetActive(
  eventName: string,
): IDynamicEvent | undefined {
  return activeEvents.find((x) => x.name === eventName);
}

// recalculate all the stat totals for the events
export function worldEventsRecalculateStatTotals(): void {
  activeEventNames = {};
  statTotals = {};

  (activeEvents || []).forEach((event) => {
    activeEventNames[event.name] = true;

    Object.keys(event.statBoost || {}).forEach((stat) => {
      statTotals[stat as Stat] = statTotals[stat as Stat] ?? 0;
      statTotals[stat as Stat]! += event.statBoost?.[stat as Stat] ?? 0;
    });
  });
}

export function worldEventTrackNPCKill(npcId: string): void {
  activeEvents.forEach((event) => {
    const eventBase = event.eventData;
    if (!eventBase) return;

    if (eventBase.successMetrics.type === DynamicEventSuccessType.Kills) {
      if (eventBase.successMetrics.killNPCs.includes(npcId)) {
        event.extraData ??= {};
        event.extraData.totalKills ??= 0;
        event.extraData.totalKills += 1;
      }
    }
  });
}
