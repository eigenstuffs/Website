<script>
	import Nav from '$lib/components/Nav.svelte';
	import { page } from '$app/stores';
	import '../app.css';

	// Every theme in src/lib/themes is loaded, each scoped to
	// :root[data-theme='name'], so only the active one applies.
	import.meta.glob('$lib/themes/*.css', { eager: true });

	/** Standalone app routes fill the viewport with their own neutral chrome. */
	$: isApp =
		$page.url.pathname.startsWith('/notes') || $page.url.pathname.startsWith('/legitimacy');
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
	/* Above the grain, so the words stay sharp. */
	.column {
		position: relative;
		z-index: 1;
		inline-size: min(var(--column), 100% - 3rem);
		margin-inline: auto;
		padding-block: var(--top) var(--top);
	}
</style>
