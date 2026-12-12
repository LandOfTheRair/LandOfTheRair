import { merge } from 'lodash';

import { eventGet } from '@lotr/content';
import {
  dbPrepareForTransmission,
  dbSave,
  DynamicEvent,
  ObjectId,
} from '@lotr/db';
import type {
  FestivalStat,
  IAccount,
  IDynamicEvent,
  Stat,
} from '@lotr/interfaces';
import { GameAction } from '@lotr/interfaces';
import { messageSystemBroadcast } from '@lotr/messages';
import { wsBroadcast } from '@lotr/transmission';
import {
  worldEventAdd,
  worldEventIsActive,
  worldEventsGet,
  worldEventsRecalculateStatTotals,
} from '@lotr/world';

// update an event to have new props (extending a festival f.ex)
export function dynamicEventUpdate(event: IDynamicEvent): void {
  const updEvent = worldEventsGet().find((x) => x.name === event.name);
  if (!updEvent) return;

  merge(updEvent, event);

  dbSave(updEvent as DynamicEvent);

  wsBroadcast({
    action: GameAction.EventCreate,
    event: dbPrepareForTransmission(updEvent),
  });

  worldEventsRecalculateStatTotals();
}

// start a new event
export function dynamicEventStart(event: IDynamicEvent): void {
  // if we have an event by this name, we update it
  if (worldEventIsActive(event.name)) {
    dynamicEventUpdate(event);
    return;
  }

  const setEvent = new DynamicEvent();
  setEvent._id = new ObjectId();
  merge(setEvent, event);

  worldEventAdd(setEvent);
  worldEventsRecalculateStatTotals();
  dbSave(setEvent);

  wsBroadcast({
    action: GameAction.EventCreate,
    event: dbPrepareForTransmission(setEvent),
  });

  const eventRef = event.eventRef ?? '';
  if (!eventRef) return;

  const ref = eventGet(eventRef);
  const startMessage = event.eventData?.startMessage ?? ref?.startMessage;
  if (ref && startMessage) {
    messageSystemBroadcast(startMessage);
  }
}

export function dynamicEventFestivalStart(
  account: IAccount,
  festival: {
    name: string;
    stats: Partial<Record<Stat | FestivalStat, number>>;
  },
): void {
  const oldEvent = (worldEventsGet() || []).find(
    (x) => x.name === festival.name,
  );
  if (oldEvent) {
    oldEvent.endsAt += 6 * 3600 * 1000;
    dynamicEventUpdate(oldEvent);
    messageSystemBroadcast(
      `${account.username} extended the ${oldEvent.name} by 6 hours!`,
    );
  } else {
    const newEvent = {
      name: festival.name,
      description: 'A Player-started festival!',
      endsAt: Date.now() + 6 * 3600 * 1000,
      statBoost: festival.stats,
    };

    dynamicEventStart(newEvent);
    messageSystemBroadcast(
      `${account.username} started the ${newEvent.name} for 6 hours!`,
    );
  }
}
