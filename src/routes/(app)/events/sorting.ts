import { eventNames } from './events.shared';
import type { GuildEventListItem } from '#lib/api/api.type';

export type SortColumn = 'user' | 'event' | 'message' | 'triggered' | 'probability';
export type SortDirection = 'asc' | 'desc';

export type EventSortState = {
	column: SortColumn | null;
	direction: SortDirection;
};

export type EventComparator = (a: GuildEventListItem, b: GuildEventListItem) => number;

const comparators: Record<SortColumn, EventComparator> = {
	user: (a, b) => (a.author?.username ?? '').localeCompare(b.author?.username ?? '', 'ru'),
	event: (a, b) => eventNames[a.event].localeCompare(eventNames[b.event], 'ru'),
	message: (a, b) => a.message.localeCompare(b.message, 'ru'),
	triggered: (a, b) => a.triggered_count - b.triggered_count,
	probability: (a, b) => a.probability - b.probability
};

/** Сортирует копию списка; без выбранной колонки возвращает его же (порядок API). */
export function sortEvents(
	list: GuildEventListItem[],
	state: EventSortState
): GuildEventListItem[] {
	if (state.column === null) {
		return list;
	}

	const sorted = [...list].sort(comparators[state.column]);
	return state.direction === 'asc' ? sorted : sorted.reverse();
}

/** Клик по заголовку: новая колонка — asc, та же — desc, затем сброс к порядку API. */
export function nextSort(state: EventSortState, column: SortColumn): EventSortState {
	if (state.column !== column) {
		return { column, direction: 'asc' };
	}
	if (state.direction === 'asc') {
		return { column, direction: 'desc' };
	}
	return { column: null, direction: 'asc' };
}

export function sortAriaValue(
	state: EventSortState,
	column: SortColumn
): 'ascending' | 'descending' | undefined {
	if (state.column !== column) {
		return undefined;
	}
	return state.direction === 'asc' ? 'ascending' : 'descending';
}
