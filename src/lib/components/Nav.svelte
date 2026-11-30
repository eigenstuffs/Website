<script>
	import { page } from '$app/stores';
	import Menu from './Menu.svelte';
	import { pageLinks, elsewhereLinks } from '$lib/content';

	$: pathname = $page.url.pathname;
	$: isHome = pathname === '/';
	$: current = pageLinks.findIndex((item) => pathname.startsWith(item.href));
</script>

<header>
	{#if isHome}
		<h1>Branden Bohrnsen</h1>
	{:else}
		<p><a class="name" href="/">Branden Bohrnsen</a></p>
	{/if}

	<!-- Pages on this site to the left; the CV and profiles, which open in new tabs, to the right. -->
	<div class="menus">
		<Menu items={pageLinks} label="Pages" {current} />
		<Menu items={elsewhereLinks} label="Elsewhere" />
	</div>
</header>

<style>
	.name {
		text-decoration: none;
	}

	.menus {
		display: flex;
		flex-wrap: wrap;
		justify-content: space-between;
		gap: 0 1.5ch;
	}
</style>
