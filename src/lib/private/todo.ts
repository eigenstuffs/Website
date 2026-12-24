export const priorities = [
	{ id: 'high', label: 'High priority' },
	{ id: 'medium', label: 'Medium priority' },
	{ id: 'low', label: 'Low priority' }
] as const;

export type Priority = (typeof priorities)[number]['id'];

export interface Task {
	id: string;
	text: string;
	priority: Priority;
	done: boolean;
}

export interface Week {
	tasks: Task[];
	/** Set once last week's unfinished tasks were brought over or dismissed. */
	reviewed?: boolean;
}

/** Weeks by the date of their Monday, as YYYY-MM-DD. */
export type Weeks = Record<string, Week>;

/** The new week opens on Sunday at this hour, local time, ready for planning. */
export const ROLLOVER_HOUR = 18;

const toKey = (d: Date) =>
	[d.getFullYear(), d.getMonth() + 1, d.getDate()].map((n) => String(n).padStart(2, '0')).join('-');

/** Midnight local time on the Monday that a key names. */
export function weekStart(key: string): Date {
	const [year, month, day] = key.split('-').map(Number);
	return new Date(year, month - 1, day);
}

/** The week being worked on at a given moment. */
export function weekKey(now: Date): string {
	const day = new Date(now.getFullYear(), now.getMonth(), now.getDate());
	if (now.getDay() === 0 && now.getHours() >= ROLLOVER_HOUR) day.setDate(day.getDate() + 1);
	day.setDate(day.getDate() - ((day.getDay() + 6) % 7));
	return toKey(day);
}

export function shiftWeek(key: string, by: number): string {
	const day = weekStart(key);
	day.setDate(day.getDate() + by * 7);
	return toKey(day);
}

export function weekLabel(key: string): string {
	const start = weekStart(key);
	const end = new Date(start);
	end.setDate(end.getDate() + 6);
	const format = new Intl.DateTimeFormat('en-US', { month: 'long', day: 'numeric' });
	return `${format.format(start)} to ${format.format(end)}`;
}

/** Unfinished tasks from the latest earlier week that had any tasks. */
export function leftovers(weeks: Weeks, key: string): Task[] {
	if (weeks[key]?.reviewed) return [];
	const previous = Object.keys(weeks)
		.filter((week) => week < key && weeks[week].tasks.length)
		.sort()
		.at(-1);
	return previous ? weeks[previous].tasks.filter((task) => !task.done) : [];
}

/** Checks data from a request before it is stored. */
export function isWeek(value: unknown): value is Week {
	const week = value as Week | null;
	return (
		!!week &&
		Array.isArray(week.tasks) &&
		week.tasks.every(
			(task) =>
				task &&
				typeof task.id === 'string' &&
				typeof task.text === 'string' &&
				typeof task.done === 'boolean' &&
				priorities.some(({ id }) => id === task.priority)
		)
	);
}
