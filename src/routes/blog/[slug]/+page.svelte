<script>
	import Seo from '$lib/components/Seo.svelte';

	export let data;
</script>

<Seo title={data.post.title} description={data.post.description} type="article" />

<header>
	<h1>{data.post.title}</h1>
	<p><time datetime={data.post.date}>{data.post.date}</time></p>
</header>

{@html data.html}

<p><a href="/blog">Back to blog</a></p>
