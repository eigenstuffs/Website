<script>
	import Seo from '$lib/components/Seo.svelte';
	import { posts } from '$lib/content';
</script>

<Seo title="Blog" description="Writing by Branden Bohrnsen." />

<h1 class="visually-hidden">Blog</h1>

<ul>
	{#each posts as post}
		<li>
			<time datetime={post.date}>{post.date}</time>
			<a href="/blog/{post.slug}">{post.title}</a>
		</li>
	{/each}
</ul>

<style>
	/* Dates in one column, titles in the next. */
	ul {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		grid-template-columns: max-content 1fr;
		column-gap: 2ch;
	}

	li {
		display: contents;
	}
</style>
