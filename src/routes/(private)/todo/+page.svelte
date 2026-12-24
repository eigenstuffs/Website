<script lang="ts">
	import { onMount } from 'svelte';
	import SaveState from '$lib/private/SaveState.svelte';
	import { createSaver, send } from '$lib/private/saver';
	import {
		leftovers,
		priorities,
		shiftWeek,
		weekKey,
		weekLabel,
		type Priority,
		type Task,
		type Week,
		type Weeks
	} from '$lib/private/todo';

	let weeks = $state.raw<Weeks>({});
	let current = $state(weekKey(new Date()));
	let shown = $state(weekKey(new Date()));
	let loaded = $state(false);
	let failed = $state(false);
	let drafts = $state<Record<Priority, string>>({ high: '', medium: '', low: '' });

	const saver = createSaver<Week>((key, week) => send('/api/todo', 'PUT', { key, week }), 500);
	const { status } = saver;

	const tasks = $derived(weeks[shown]?.tasks ?? []);
	const unfinished = $derived(shown === current ? leftovers(weeks, shown) : []);
	const heading = $derived(
		shown === current
			? 'This week'
			: shown === shiftWeek(current, 1)
				? 'Next week'
				: shown === shiftWeek(current, -1)
					? 'Last week'
					: 'Earlier week'
	);

	async function load() {
		if (saver.busy()) return;
		const before = saver.changes();
		try {
			const res = await fetch('/api/todo');
			if (!res.ok) throw new Error();
			const fresh = (await res.json()).weeks;
			// Anything changed while this was loading is newer than what came back.
			if (saver.busy() || saver.changes() !== before) return;
			weeks = fresh;
			loaded = true;
			failed = false;
		} catch {
			if (!loaded) failed = true;
		}
	}

	/** Moves a page left open onto the new week when Sunday evening comes. */
	function checkWeek() {
		const now = weekKey(new Date());
		if (now === current) return;
		if (shown === current) shown = now;
		current = now;
	}

	function update(next: Task[], changes: Partial<Week> = {}) {
		const week = { ...weeks[shown], ...changes, tasks: next };
		weeks = { ...weeks, [shown]: week };
		saver.queue(shown, week);
	}

	function add(event: SubmitEvent, priority: Priority) {
		event.preventDefault();
		const text = drafts[priority].trim();
		if (!text) return;
		update([...tasks, { id: crypto.randomUUID(), text, priority, done: false }]);
		drafts[priority] = '';
	}

	function change(id: string, changes: Partial<Task>) {
		update(tasks.map((task) => (task.id === id ? { ...task, ...changes } : task)));
	}

	const remove = (id: string) => update(tasks.filter((task) => task.id !== id));

	function rename(task: Task, input: HTMLInputElement) {
		const text = input.value.trim();
		if (!text) input.value = task.text;
		else if (text !== task.text) change(task.id, { text });
	}

	function bringOver() {
		const copies = unfinished.map((task) => ({ ...task, id: crypto.randomUUID() }));
		update([...tasks, ...copies], { reviewed: true });
	}

	onMount(() => {
		load();
		const timer = setInterval(checkWeek, 30_000);
		return () => {
			clearInterval(timer);
			saver.flush();
		};
	});
</script>

<svelte:window
	onfocus={() => {
		checkWeek();
		load();
	}}
	onbeforeunload={(event) => {
		if (saver.busy()) event.preventDefault();
	}}
/>
<svelte:document
	onvisibilitychange={() => {
		if (document.hidden) saver.flush();
	}}
/>

<div class="page">
	{#if loaded}
		<header>
			<div>
				<h1>{heading}</h1>
				<p>{weekLabel(shown)}</p>
			</div>
			<div class="weeks">
				<button onclick={() => (shown = shiftWeek(shown, -1))}>Previous</button>
				{#if shown !== current}
					<button onclick={() => (shown = current)}>This week</button>
				{/if}
				{#if shown <= current}
					<button onclick={() => (shown = shiftWeek(shown, 1))}>Next</button>
				{/if}
			</div>
		</header>

		{#if unfinished.length}
			<section class="leftovers">
				<p>
					{unfinished.length === 1
						? 'One task was left unfinished:'
						: `${unfinished.length} tasks were left unfinished:`}
				</p>
				<ul>
					{#each unfinished as task (task.id)}<li>{task.text}</li>{/each}
				</ul>
				<button class="primary" onclick={bringOver}>Bring into this week</button>
				<button onclick={() => update(tasks, { reviewed: true })}>Start fresh</button>
			</section>
		{/if}

		{#each priorities as { id: priority, label } (priority)}
			{@const group = tasks.filter((task) => task.priority === priority)}
			{@const left = group.filter((task) => !task.done).length}
			<details open>
				<summary>
					<h2>{label}</h2>
					{#if group.length}<span>{left ? `${left} left` : 'All done'}</span>{/if}
				</summary>
				<ul>
					{#each group as task (task.id)}
						<li class="task" class:done={task.done}>
							<input
								type="checkbox"
								aria-label={`Done: ${task.text}`}
								checked={task.done}
								onchange={(event) => change(task.id, { done: event.currentTarget.checked })}
							/>
							<input
								class="text"
								aria-label="Task"
								value={task.text}
								onblur={(event) => rename(task, event.currentTarget)}
								onkeydown={(event) => {
									if (event.key === 'Enter') event.currentTarget.blur();
								}}
							/>
							<select
								aria-label={`Priority of ${task.text}`}
								value={task.priority}
								onchange={(event) =>
									change(task.id, { priority: event.currentTarget.value as Priority })}
							>
								<option value="high">High</option>
								<option value="medium">Medium</option>
								<option value="low">Low</option>
							</select>
							<button aria-label={`Delete ${task.text}`} title="Delete" onclick={() => remove(task.id)}
								>×</button
							>
						</li>
					{/each}
				</ul>
				<form onsubmit={(event) => add(event, priority)}>
					<input
						aria-label={`Add a task to ${label.toLowerCase()}`}
						placeholder="Add a task"
						enterkeyhint="done"
						bind:value={drafts[priority]}
					/>
				</form>
			</details>
		{/each}

		<SaveState status={$status} />
	{:else}
		<p role="status">
			{failed ? 'Could not load your to-do list. Reload to try again.' : 'Loading'}
		</p>
	{/if}
</div>

<style>
	.page {
		max-inline-size: 46rem;
		margin-inline: auto;
	}

	header {
		display: flex;
		flex-wrap: wrap;
		align-items: end;
		justify-content: space-between;
		gap: 0.75rem 1.5rem;
		margin-block-end: 1.75rem;
	}

	h1 {
		font: 600 1.75rem/1.25 var(--font);
	}

	header p {
		color: var(--quiet);
	}

	.weeks {
		display: flex;
		gap: 1.25rem;
	}

	.weeks button {
		color: var(--mark);
	}

	.leftovers {
		margin-block-end: 1.75rem;
		padding: 1rem 1.25rem;
		border: 1px solid var(--rule);
		border-radius: 8px;
	}

	.leftovers ul {
		margin-block: 0.4rem 0.9rem;
		padding-inline-start: 1.25rem;
	}

	.leftovers button {
		margin-inline-end: 1rem;
	}

	.leftovers .primary {
		padding: 0.4rem 0.85rem;
		border-radius: 6px;
		background: var(--mark);
		color: var(--ink-on-mark);
	}

	details {
		margin-block-end: 1.75rem;
	}

	summary {
		display: flex;
		align-items: baseline;
		justify-content: space-between;
		padding-block-end: 0.45rem;
		border-block-end: 1px solid var(--rule);
		cursor: pointer;
		list-style: none;
	}

	summary::-webkit-details-marker {
		display: none;
	}

	h2 {
		font-size: 1.0625rem;
		font-weight: 600;
	}

	summary span {
		color: var(--quiet);
		font-size: 0.875rem;
	}

	details ul {
		margin: 0.35rem 0 0;
		padding: 0;
		list-style: none;
	}

	.task {
		display: flex;
		align-items: center;
		gap: 0.7rem;
	}

	input[type='checkbox'] {
		flex: none;
		inline-size: 1.05rem;
		block-size: 1.05rem;
		margin: 0;
		accent-color: var(--mark);
	}

	.text,
	form input {
		flex: 1;
		min-inline-size: 0;
		padding: 0.4rem 0;
		border: 0;
		outline: none;
		background: transparent;
	}

	.done .text {
		color: var(--quiet);
		text-decoration: line-through;
	}

	form input {
		inline-size: 100%;
		/* Lines up with the task text, past the checkbox. */
		padding-inline-start: 1.75rem;
	}

	form input::placeholder {
		color: var(--quiet);
	}

	:is(.text, form input):focus-visible {
		box-shadow: 0 1px var(--mark);
	}

	select {
		border: 0;
		background: transparent;
		color: var(--quiet);
		font-size: 0.875rem;
	}

	.task button {
		padding: 0.25rem 0.4rem;
		color: var(--quiet);
	}

	.task button:hover {
		color: var(--danger);
	}

	/* With a mouse, a row's extra controls wait until you reach for them. */
	@media (hover: hover) {
		.task:not(:hover, :focus-within) :is(select, button) {
			opacity: 0;
		}
	}
</style>
