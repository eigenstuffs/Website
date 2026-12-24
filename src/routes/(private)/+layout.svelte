<script lang="ts">
	import { invalidateAll } from '$app/navigation';
	import { page } from '$app/state';

	let { data, children } = $props();

	const links = [
		{ href: '/notes', label: 'Notes' },
		{ href: '/todo', label: 'To-do' }
	];

	let password = $state('');
	let message = $state('');
	let busy = $state(false);

	async function login(event: SubmitEvent) {
		event.preventDefault();
		busy = true;
		message = '';
		try {
			const res = await fetch('/api/notes/auth', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ password })
			});
			if (res.ok) {
				password = '';
				await invalidateAll();
			} else {
				message = res.status === 401 ? 'That password is not right.' : 'Could not sign in.';
			}
		} catch {
			message = 'Could not reach the site. Try again.';
		}
		busy = false;
	}
</script>

<svelte:head>
	<title>{links.find(({ href }) => page.url.pathname.startsWith(href))?.label ?? 'Private'}</title>
	<meta name="robots" content="noindex, nofollow" />
</svelte:head>

<div class="private">
	{#if data.authenticated}
		<nav aria-label="Private pages">
			{#each links as { href, label }}
				<a {href} aria-current={page.url.pathname.startsWith(href) ? 'page' : undefined}>{label}</a>
			{/each}
		</nav>
		{@render children()}
	{:else}
		<form onsubmit={login}>
			<label for="password">Password</label>
			<div>
				<input
					id="password"
					type="password"
					autocomplete="current-password"
					required
					bind:value={password}
				/>
				<button disabled={busy}>Open</button>
			</div>
			<p role="alert">{message}</p>
		</form>
	{/if}
</div>

<style>
	.private {
		--ui: system-ui, -apple-system, 'Segoe UI', sans-serif;
		--quiet: color-mix(in srgb, var(--text) 68%, var(--night));
		--danger: light-dark(#a3271b, #ff9184);

		position: relative;
		z-index: 1;
		min-block-size: 100dvh;
		padding: 1.25rem clamp(1rem, 4vw, 2.5rem) 4rem;
		background: var(--night);
		font: 1rem/1.5 var(--ui);
	}

	/* One look for the plain controls, kept weak so either page can restyle them. */
	:global(:where(.private) :is(button, input, select)) {
		color: inherit;
		font: inherit;
	}

	:global(:where(.private) button) {
		padding: 0;
		border: 0;
		background: none;
		cursor: pointer;
	}

	:global(:where(.private) button:disabled) {
		opacity: 0.5;
		cursor: default;
	}

	nav {
		display: flex;
		gap: 1.25rem;
		max-inline-size: 46rem;
		margin: 0 auto 2rem;
	}

	nav a {
		color: var(--quiet);
		text-decoration: none;
	}

	nav a[aria-current] {
		color: var(--text);
		font-weight: 600;
	}

	nav a:hover {
		background: none;
		color: var(--mark);
	}

	form {
		max-inline-size: 20rem;
		margin: 28vh auto 0;
	}

	form div {
		display: flex;
		gap: 0.5rem;
		margin-block: 0.4rem 0.5rem;
	}

	form input {
		flex: 1;
		min-inline-size: 0;
		padding: 0.45rem 0.7rem;
		border: 1px solid var(--quiet);
		border-radius: 6px;
		background: transparent;
	}

	form button {
		padding: 0.45rem 0.9rem;
		border-radius: 6px;
		background: var(--mark);
		color: var(--ink-on-mark);
	}

	form p {
		min-block-size: 1.5em;
		color: var(--danger);
	}
</style>
