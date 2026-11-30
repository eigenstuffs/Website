<script>
	import Nav from '$lib/components/Nav.svelte';
	import { page } from '$app/stores';
	import '../app.css';

	/** The private notes app fills the viewport and brings its own chrome. */
	$: isApp = $page.url.pathname.startsWith('/notes');
</script>

<a class="skip-link" href="#main">Skip to content</a>

{#if isApp}
	<main id="main">
		<slot />
	</main>
{:else}
	<div class="column stack">
		<Nav />

		<main id="main" class="stack">
			<slot />
		</main>
	</div>
{/if}

<style>
	.skip-link {
		position: absolute;
		inset-inline-start: -9999px;
		inset-block-start: 0;
		z-index: 10;
		padding: 0 0.25em;
		background: var(--mark);
		color: var(--ink-on-mark);
		text-decoration: none;
	}

	.skip-link:focus {
		inset-inline-start: 1rem;
		inset-block-start: 1rem;
	}

	/* One narrow column in the middle of the picture. */
	.column {
		inline-size: min(var(--column), 100% - 3rem);
		margin-inline: auto;
		padding-block: var(--top) var(--top);
	}
</style>
