<script>
	import { isExternal } from '$lib/content';

	/** @type {import('$lib/content').MenuLink[]} */
	export let items = [];
	/** Accessible name for the menu. */
	export let label = 'Menu';
	/** Index of the item for the page being viewed, or -1 if none. */
	export let current = -1;
</script>

<nav aria-label={label}>
	<ul>
		{#each items as item, i}
			{@const newTab = item.newTab || isExternal(item.href)}
			<li>
				<a
					href={item.href}
					aria-current={current === i ? 'page' : undefined}
					target={newTab ? '_blank' : undefined}
					rel={newTab ? 'noopener noreferrer' : undefined}>{item.label}</a
				>
			</li>
		{/each}
	</ul>
</nav>

<style>
	ul {
		list-style: none;
		margin: 0;
		padding: 0;
		display: flex;
		flex-wrap: wrap;
		gap: 0 1.5ch;
	}

	/* The page you are on is highlighted in full. */
	a[aria-current='page'] {
		background: var(--mark);
		color: var(--ink-on-mark);
		text-decoration-color: transparent;
	}
</style>
