<script>
	/** @type {import('$lib/content').WorkItem[]} */
	export let items = [];
</script>

{#each items as item}
	<div>
		<h3>
			{#if item.href}
				<a href={item.href} target="_blank" rel="noopener noreferrer">{item.title}</a>
			{:else}
				{item.title}
			{/if}
		</h3>
		{#if item.meta}
			<p>{item.meta}</p>
		{/if}
		<p>{item.description}</p>
	</div>
{/each}
