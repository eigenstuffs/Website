import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { getEnv, gistFetch } from '$lib/server/auth';

export const config = {
	runtime: 'nodejs24.x'
};

const GIST_FILENAME = 'legitimacy-responses.jsonl';

interface SurveyPayload extends Record<string, unknown> {
	response_id: string;
}

function isValidPayload(body: unknown): body is SurveyPayload {
	if (!body || typeof body !== 'object' || Array.isArray(body)) return false;
	const rec = body as Record<string, unknown>;
	return (
		typeof rec.response_id === 'string' &&
		rec.response_id.length > 0 &&
		rec.response_id.length <= 128
	);
}

export const POST: RequestHandler = async ({ request }) => {
	let body: unknown;
	try {
		body = await request.json();
	} catch {
		return json({ ok: false, error: 'Invalid JSON payload' }, { status: 400 });
	}

	if (!isValidPayload(body)) {
		return json({ ok: false, error: 'Missing required response_id' }, { status: 400 });
	}

	const responseId = body.response_id;
	const record = {
		...body,
		server_received_at: new Date().toISOString()
	};
	const line = JSON.stringify(record);

	// 1. Optional external webhook (Google Sheets Apps Script, Supabase, Airtable, etc.)
	const webhookUrl = getEnv('LEGITIMACY_WEBHOOK_URL').trim();
	if (webhookUrl) {
		try {
			const webhookSecret = getEnv('LEGITIMACY_WEBHOOK_SECRET').trim();
			const res = await fetch(webhookUrl, {
				method: 'POST',
				headers: {
					'Content-Type': 'application/json',
					...(webhookSecret ? { 'X-Survey-Secret': webhookSecret } : {})
				},
				body: line
			});
			if (res.ok) {
				return json({ ok: true, storage: 'webhook', response_id: responseId });
			}
		} catch (err) {
			console.error('[legitimacy] Webhook storage error:', err);
		}
	}

	// 2. Optional dedicated private GitHub Gist (append JSONL)
	const gistId = getEnv('LEGITIMACY_GIST_ID').trim();
	const githubToken = getEnv('GITHUB_TOKEN').trim();
	if (gistId && githubToken) {
		try {
			const existingRes = await gistFetch(gistId, 'GET');
			if (existingRes.ok) {
				const gist = await existingRes.json();
				const prev = gist.files?.[GIST_FILENAME]?.content || '';
				const next = prev ? `${prev.replace(/\n$/, '')}\n${line}\n` : `${line}\n`;
				const patchRes = await gistFetch(gistId, 'PATCH', {
					files: {
						[GIST_FILENAME]: { content: next }
					}
				});
				if (patchRes.ok) {
					return json({ ok: true, storage: 'gist', response_id: responseId });
				}
			}
		} catch (err) {
			console.error('[legitimacy] Gist storage error:', err);
		}
	}

	// 3. Structured server log fallback so preview/pilot submissions always succeed
	console.log(`[LEGITIMACY_RESPONSE] ${line}`);
	return json({ ok: true, storage: 'server_log', response_id: responseId });
};

export const GET: RequestHandler = async () => {
	const hasWebhook = Boolean(getEnv('LEGITIMACY_WEBHOOK_URL').trim());
	const hasGist = Boolean(getEnv('LEGITIMACY_GIST_ID').trim() && getEnv('GITHUB_TOKEN').trim());
	return json({
		status: 'ok',
		study: 'government-communication-and-legitimacy',
		storage_configured: hasWebhook ? 'webhook' : hasGist ? 'gist' : 'server_log'
	});
};
