<script lang="ts">
	import { onMount } from 'svelte';
	import { Editor } from '@tiptap/core';
	import StarterKit from '@tiptap/starter-kit';
	import { Markdown } from '@tiptap/markdown';
	import { TaskItem, TaskList } from '@tiptap/extension-list';
	import { TableKit } from '@tiptap/extension-table';
	import Image from '@tiptap/extension-image';
	import { Placeholder } from '@tiptap/extensions';

	/** `content` is only read once; remount the editor to show another note. */
	let { content, onchange }: { content: string; onchange: (markdown: string) => void } = $props();

	let element: HTMLElement;

	/** Text that is worth reading as Markdown when pasted, rather than as plain lines. */
	const looksLikeMarkdown = /^(#{1,6} |[-*+] |\d+\. |> |```|\|.+\|)|\*\*[^*]+\*\*|\[[^\]]+\]\([^)]+\)/m;

	onMount(() => {
		const editor: Editor = new Editor({
			element,
			extensions: [
				// Markdown has no underline, so it could not be saved.
				StarterKit.configure({ underline: false, link: { openOnClick: false } }),
				TaskList,
				TaskItem.configure({ nested: true }),
				TableKit,
				Image.configure({ inline: true }),
				Placeholder.configure({ placeholder: 'Start writing' }),
				Markdown
			],
			content,
			contentType: 'markdown',
			// A long note opens at the top; a blank one is ready to type in.
			autofocus: !content.trim(),
			editorProps: {
				attributes: { 'aria-label': 'Note', role: 'textbox', 'aria-multiline': 'true' },
				handleClick(_view, _pos, event) {
					const link = (event.target as HTMLElement).closest('a');
					if (!link || !(event.metaKey || event.ctrlKey)) return false;
					window.open(link.href, '_blank', 'noopener,noreferrer');
					return true;
				},
				handleKeyDown(_view, event) {
					if (event.key.toLowerCase() !== 'k' || !(event.metaKey || event.ctrlKey)) return false;
					event.preventDefault();
					editLink();
					return true;
				},
				handlePaste(_view, event) {
					const text = event.clipboardData?.getData('text/plain') ?? '';
					const html = event.clipboardData?.getData('text/html');
					if (html || editor.isActive('codeBlock') || !looksLikeMarkdown.test(text)) return false;
					return editor.commands.insertContent(text, { contentType: 'markdown' });
				}
			},
			onUpdate: () => onchange(editor.getMarkdown())
		});

		function editLink() {
			const current = editor.getAttributes('link').href ?? '';
			if (editor.state.selection.empty && !current) return;
			const href = window.prompt('Link address', current)?.trim();
			if (href === undefined) return;
			const chain = editor.chain().focus().extendMarkRange('link');
			if (!href) chain.unsetLink().run();
			else chain.setLink({ href: /^([a-z]+:|\/|#)/i.test(href) ? href : `https://${href}` }).run();
		}

		return () => editor.destroy();
	});
</script>

<div class="note" bind:this={element}></div>

<style>
	.note {
		font: 1.0625rem/1.7 var(--font);
	}

	/* The ids outrank the site theme's own quote style. */
	:global(#main#main .tiptap blockquote) {
		margin: 0;
		padding: 0.6em 1em;
		border: 0;
		border-radius: 6px;
		background: color-mix(in srgb, var(--text) 6%, transparent);
	}

	:global(#main#main .tiptap > * + blockquote) {
		margin-block-start: 0.8em;
	}

	.note :global {
		.tiptap {
			min-block-size: 65vh;
			outline: none;
			overflow-wrap: break-word;
		}

		.tiptap > * + * {
			margin-block-start: 0.8em;
		}

		h1,
		h2,
		h3,
		h4,
		h5,
		h6 {
			font-weight: 600;
			line-height: 1.3;
		}

		h1 {
			font-size: 1.65em;
		}

		h2 {
			font-size: 1.35em;
		}

		h3 {
			font-size: 1.15em;
		}

		.tiptap > * + :is(h1, h2, h3, h4) {
			margin-block-start: 1.4em;
		}

		strong {
			font-weight: 700;
		}

		ul,
		ol {
			margin-block-end: 0;
			padding-inline-start: 1.5em;
		}

		li > :is(ul, ol) {
			margin-block-start: 0;
		}

		ul[data-type='taskList'] {
			list-style: none;
			padding-inline-start: 0;
		}

		ul[data-type='taskList'] li {
			display: flex;
			gap: 0.6em;
		}

		ul[data-type='taskList'] li > div {
			flex: 1;
			min-inline-size: 0;
		}

		input[type='checkbox'] {
			accent-color: var(--mark);
		}

		code {
			padding: 0.1em 0.3em;
			border-radius: 4px;
			background: color-mix(in srgb, var(--text) 8%, transparent);
			font: 0.88em ui-monospace, 'SF Mono', Menlo, monospace;
		}

		pre {
			margin-block-end: 0;
			padding: 0.8em 1em;
			overflow-x: auto;
			border-radius: 6px;
			background: color-mix(in srgb, var(--text) 8%, transparent);
			line-height: 1.5;
		}

		pre code {
			padding: 0;
			background: none;
		}

		hr {
			border: 0;
			border-block-start: 1px solid var(--rule);
		}

		img {
			max-inline-size: 100%;
		}

		table {
			inline-size: 100%;
			border-collapse: collapse;
		}

		th,
		td {
			padding: 0.35em 0.7em;
			border: 1px solid var(--rule);
			text-align: start;
			vertical-align: top;
		}

		p.is-editor-empty:first-child::before {
			content: attr(data-placeholder);
			float: inline-start;
			block-size: 0;
			color: var(--quiet);
			pointer-events: none;
		}
	}
</style>
