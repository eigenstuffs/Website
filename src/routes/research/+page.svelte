<script>
	import Seo from '$lib/components/Seo.svelte';
	import WorkList from '$lib/components/WorkList.svelte';
	import { selectedWork } from '$lib/content';
</script>

<Seo
	title="Research"
	description="Published pieces by Branden Bohrnsen on AI agents, political advertising, and Roblox."
/>

<h1 class="visually-hidden">Research</h1>

<WorkList items={selectedWork} />
