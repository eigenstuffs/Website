<script>
	import { page } from '$app/stores';
	import Menu from './Menu.svelte';
	import { pageLinks, elsewhereLinks } from '$lib/content';

	const links = [...pageLinks, ...elsewhereLinks];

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

	<Menu items={links} label="Links" {current} />
</header>

<style>
	.name {
		text-decoration: none;
	}
</style>
