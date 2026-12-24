import { writable } from 'svelte/store';

export type SaveStatus = 'saved' | 'unsaved' | 'saving' | 'error';

/** Sends JSON and throws the server's message if it is refused. */
export async function send(url: string, method: string, data: unknown): Promise<void> {
	const body = JSON.stringify(data);
	const res = await fetch(url, {
		method,
		headers: { 'Content-Type': 'application/json' },
		body,
		// Lets a last save finish after the page closes. Browsers cap these at 64 KB.
		keepalive: document.visibilityState === 'hidden' && body.length < 20_000
	});
	if (!res.ok) {
		const reply = await res.json().catch(() => null);
		throw new Error(reply?.message ?? 'Something went wrong. Try again.');
	}
}

/**
 * Saves the newest value for each key a moment after the last change. Requests
 * go out one at a time, so an older save can never land on top of a newer one,
 * and a failed save is kept and retried.
 */
export function createSaver<T>(save: (key: string, value: T) => Promise<void>, delay = 1000) {
	const status = writable<SaveStatus>('saved');
	const pending = new Map<string, T>();
	let timer: ReturnType<typeof setTimeout>;
	let running: Promise<boolean> | null = null;
	let changes = 0;

	function schedule(ms: number) {
		clearTimeout(timer);
		timer = setTimeout(flush, ms);
	}

	async function drain(): Promise<boolean> {
		while (pending.size) {
			const [key, value] = pending.entries().next().value!;
			pending.delete(key);
			status.set('saving');
			try {
				await save(key, value);
			} catch {
				if (!pending.has(key)) pending.set(key, value);
				status.set('error');
				schedule(5000);
				return false;
			}
		}
		status.set('saved');
		return true;
	}

	/** Saves now. Resolves to false if something could not be saved. */
	function flush(): Promise<boolean> {
		clearTimeout(timer);
		running ??= drain().finally(() => (running = null));
		return running;
	}

	return {
		status,
		flush,
		queue(key: string, value: T) {
			changes++;
			pending.set(key, value);
			if (!running) status.set('unsaved');
			schedule(delay);
		},
		/** Drops an unsaved change, for a note that is being deleted. */
		drop(key: string) {
			pending.delete(key);
		},
		busy: () => pending.size > 0 || running !== null,
		/** Goes up with every change, to spot edits made while a refresh was loading. */
		changes: () => changes
	};
}
