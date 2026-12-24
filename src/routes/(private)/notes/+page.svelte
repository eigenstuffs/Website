<script lang="ts">
	import { onMount, tick } from 'svelte';
	import NoteEditor from '$lib/private/NoteEditor.svelte';
	import SaveState from '$lib/private/SaveState.svelte';
	import { createSaver, send } from '$lib/private/saver';

	interface Note {
		filename: string;
		content: string;
	}

	const LAST_OPEN = 'notes-last-open';

	let notes = $state.raw<Note[]>([]);
	let active = $state('');
	let loaded = $state(false);
	let message = $state('');
	/** Goes up when newer text arrives from another device, to remount the editor. */
	let revision = $state(0);
	/** The name being typed: for a new tab, or for the tab in `target`. */
	let naming = $state<{ target: string | null; value: string } | null>(null);
	let working = $state(false);

	const saver = createSaver<string>((filename, content) =>
		send('/api/notes', 'PUT', { filename, content })
	);
	const { status } = saver;

	const activeNote = $derived(notes.find((note) => note.filename === active));
	const title = (filename: string) => filename.replace(/\.md$/, '');

	async function load() {
		if (saver.busy() || working) return;
		const before = saver.changes();
		try {
			const res = await fetch('/api/notes');
			if (!res.ok) throw new Error();
			const fresh: Note[] = (await res.json()).notes;
			// Anything typed or renamed while this was loading is newer than what came back.
			if (saver.busy() || working || saver.changes() !== before) return;
			const open = fresh.find((note) => note.filename === active);
			if (open && open.content !== activeNote?.content) revision++;
			notes = fresh;
			if (!open) {
				const last = localStorage.getItem(LAST_OPEN);
				active = (fresh.find((note) => note.filename === last) ?? fresh[0])?.filename ?? '';
			}
			loaded = true;
			message = '';
		} catch {
			if (!loaded) message = 'Could not load your notes. Reload to try again.';
		}
	}

	function open(filename: string) {
		active = filename;
		localStorage.setItem(LAST_OPEN, filename);
		saver.flush();
	}

	function edit(filename: string, content: string) {
		notes = notes.map((note) => (note.filename === filename ? { filename, content } : note));
		saver.queue(filename, content);
	}

	/** Runs a change to the tabs once every pending edit is saved. */
	async function changeTabs(change: () => Promise<void>) {
		if (working) return;
		working = true;
		message = '';
		try {
			if (!(await saver.flush())) throw new Error('Your last edit is not saved yet. Try again.');
			await change();
		} catch (err) {
			message = (err as Error).message;
		}
		working = false;
	}

	async function startNaming(target: string | null) {
		naming = { target, value: target ? title(target) : '' };
		await tick();
		const input = document.querySelector<HTMLInputElement>('.tabs input');
		input?.focus();
		input?.select();
	}

	function finishNaming() {
		if (!naming) return;
		const { target, value } = naming;
		naming = null;
		const name = value.trim().replaceAll('/', '-').replace(/^\.+/, '');
		if (!name) return;
		const filename = name.endsWith('.md') ? name : `${name}.md`;
		if (filename === target) return;
		changeTabs(async () => {
			if (target) {
				await send('/api/notes', 'PATCH', { filename: target, newFilename: filename });
				// Read the text now: it may have been edited while the rename was on its way.
				const current = notes.find((note) => note.filename === target)!;
				const edited = saver.busy();
				saver.drop(target);
				notes = notes.map((note) => (note === current ? { ...note, filename } : note));
				if (edited) saver.queue(filename, current.content);
				if (active === target) open(filename);
			} else {
				await send('/api/notes', 'POST', { filename });
				notes = [...notes, { filename, content: '' }];
				open(filename);
			}
		});
	}

	function remove(filename: string) {
		if (!confirm(`Delete "${title(filename)}"?`)) return;
		changeTabs(async () => {
			await send('/api/notes', 'DELETE', { filename });
			saver.drop(filename);
			const index = notes.findIndex((note) => note.filename === filename);
			notes = notes.filter((note) => note.filename !== filename);
			if (active === filename) open((notes[index] ?? notes[index - 1])?.filename ?? '');
		});
	}

	onMount(() => {
		load();
		return () => void saver.flush();
	});
</script>

<svelte:window
	onfocus={load}
	onbeforeunload={(event) => {
		if (saver.busy()) event.preventDefault();
	}}
/>
<svelte:document
	onvisibilitychange={() => {
		if (document.hidden) saver.flush();
	}}
/>

{#snippet nameInput()}
	<input
		aria-label="Tab name"
		placeholder="Tab name"
		bind:value={naming!.value}
		onblur={finishNaming}
		onkeydown={(event) => {
			if (event.key === 'Enter') finishNaming();
			if (event.key === 'Escape') naming = null;
		}}
	/>
{/snippet}

<div class="page">
	{#if loaded}
		<div class="tabs">
			{#each notes as { filename } (filename)}
				<div class="tab" class:active={filename === active}>
					{#if naming?.target === filename}
						{@render nameInput()}
					{:else}
						<button
							class="name"
							aria-current={filename === active ? 'true' : undefined}
							title="Double-click to rename"
							onclick={() => open(filename)}
							ondblclick={() => startNaming(filename)}>{title(filename)}</button
						>
						{#if filename === active}
							<button
								class="close"
								aria-label={`Delete ${title(filename)}`}
								title="Delete"
								disabled={working}
								onclick={() => remove(filename)}>×</button
							>
						{/if}
					{/if}
				</div>
			{/each}
			{#if naming && naming.target === null}
				<div class="tab">{@render nameInput()}</div>
			{:else}
				<button class="add" disabled={working} onclick={() => startNaming(null)}>New tab</button>
			{/if}
		</div>
	{/if}

	<div class="state">
		<span role="alert">{message}</span>
		{#if activeNote}<SaveState status={$status} />{/if}
	</div>

	{#if activeNote}
		{#key `${active}/${revision}`}
			<NoteEditor content={activeNote.content} onchange={(text) => edit(active, text)} />
		{/key}
	{:else if loaded}
		<p>No notes yet. Choose New tab to start one.</p>
	{:else if !message}
		<p>Loading</p>
	{/if}
</div>

<style>
	.page {
		max-inline-size: 46rem;
		margin-inline: auto;
	}

	.tabs {
		display: flex;
		flex-wrap: wrap;
		gap: 0.25rem;
		padding-block-end: 0.6rem;
		border-block-end: 1px solid var(--rule);
	}

	.tab {
		display: flex;
		align-items: center;
		max-inline-size: 100%;
		border-radius: 6px;
	}

	.tab.active {
		background: color-mix(in srgb, var(--mark) 13%, transparent);
	}

	.name {
		overflow: hidden;
		padding: 0.35rem 0.75rem;
		border-radius: 6px;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.active .name {
		padding-inline-end: 0.25rem;
	}

	.close {
		padding: 0.35rem 0.6rem 0.35rem 0.35rem;
		color: var(--quiet);
	}

	.close:hover {
		color: var(--danger);
	}

	.add {
		padding: 0.35rem 0.75rem;
		color: var(--mark);
	}

	input {
		inline-size: 11rem;
		padding: 0.3rem 0.7rem;
		border: 1px solid var(--mark);
		border-radius: 6px;
		outline: none;
		background: transparent;
	}

	.state {
		display: flex;
		justify-content: space-between;
		gap: 1rem;
		min-block-size: 1.5rem;
		margin-block: 0.6rem 1.25rem;
	}

	[role='alert'] {
		color: var(--danger);
		font-size: 0.875rem;
	}
</style>
