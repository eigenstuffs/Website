<script lang="ts">
	import type { SaveStatus } from './saver';

	let { status }: { status: SaveStatus } = $props();

	const labels = {
		saved: 'Saved',
		unsaved: 'Saving soon',
		saving: 'Saving',
		error: 'Not saved, trying again'
	};
</script>

<span role="status" class:error={status === 'error'}>{labels[status]}</span>

<style>
	span {
		color: var(--quiet);
		font-size: 0.875rem;
		white-space: nowrap;
	}

	.error {
		color: var(--danger);
	}
</style>
