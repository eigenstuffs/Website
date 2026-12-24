<script lang="ts">
	import { invalidateAll } from '$app/navigation';
	import { page } from '$app/state';
	import { startAuthentication, startRegistration } from '@simplewebauthn/browser';
	import { send } from '$lib/private/saver';

	let { data, children } = $props();

	const links = [
		{ href: '/notes', label: 'Notes' },
		{ href: '/todo', label: 'To-do' }
	];

	let password = $state('');
	let message = $state('');
	let busy = $state(false);

	/** Runs one sign-in step, showing what went wrong if it fails. */
	async function attempt(step: () => Promise<void>) {
		busy = true;
		message = '';
		try {
			await step();
			await invalidateAll();
		} catch (err) {
			const { name, message: reason } = err as Error;
			if (name === 'NotAllowedError') message = 'That was cancelled or timed out. Try again.';
			else if (name === 'InvalidStateError') message = 'This device already has a passkey.';
			else message = reason;
		}
		busy = false;
	}

	async function options(url: string) {
		const res = await fetch(url);
		const reply = await res.json().catch(() => null);
		if (!res.ok) throw new Error(reply?.message ?? 'Could not reach the site. Try again.');
		return reply;
	}

	const passwordLogin = () =>
		attempt(async () => {
			await send('/api/notes/auth', 'POST', { password });
			password = '';
		});

	const passkeyLogin = () =>
		attempt(async () => {
			const optionsJSON = await options('/api/passkey/login');
			await send('/api/passkey/login', 'POST', await startAuthentication({ optionsJSON }));
		});

	const addPasskey = () =>
		attempt(async () => {
			const optionsJSON = await options('/api/passkey/add');
			await send('/api/passkey/add', 'POST', await startRegistration({ optionsJSON }));
			message = 'Passkey added.';
		});

	const signOut = () => attempt(() => send('/api/notes/auth', 'DELETE', {}));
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
			<span>
				{#if data.hasPasskey}
					<button disabled={busy} onclick={addPasskey}>Add device</button>
				{/if}
				<button disabled={busy} onclick={signOut}>Sign out</button>
			</span>
		</nav>
		{#if !data.hasPasskey}
			<section>
				<p>
					Set up a passkey to sign in with your fingerprint, face or device PIN. The password stops
					working once you do.
				</p>
				<button class="primary" disabled={busy} onclick={addPasskey}>Set up passkey</button>
			</section>
		{/if}
		{#if message}<p class="message" role="status">{message}</p>{/if}
		{@render children()}
	{:else if data.hasPasskey}
		<div class="gate">
			<button class="primary" disabled={busy} onclick={passkeyLogin}>Sign in with passkey</button>
			<p role="alert">{message}</p>
		</div>
	{:else}
		<form
			class="gate"
			onsubmit={(event) => {
				event.preventDefault();
				passwordLogin();
			}}
		>
			<label for="password">Password</label>
			<div>
				<input
					id="password"
					type="password"
					autocomplete="current-password"
					required
					bind:value={password}
				/>
				<button class="primary" disabled={busy}>Open</button>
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

	nav span {
		display: flex;
		gap: 1.25rem;
		margin-inline-start: auto;
		color: var(--quiet);
	}

	nav button:hover {
		color: var(--mark);
	}

	section,
	.message {
		max-inline-size: 46rem;
		margin: 0 auto 2rem;
	}

	section {
		padding: 1rem 1.25rem;
		border: 1px solid var(--rule);
		border-radius: 8px;
	}

	section .primary {
		margin-block-start: 0.75rem;
	}

	.primary {
		padding: 0.45rem 0.9rem;
		border-radius: 6px;
		background: var(--mark);
		color: var(--ink-on-mark);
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

	.gate {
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

	.gate p {
		margin-block-start: 0.5rem;
		min-block-size: 1.5em;
		color: var(--danger);
	}
</style>
