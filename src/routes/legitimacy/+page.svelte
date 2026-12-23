<script lang="ts">
	import { onMount, tick } from 'svelte';
	import {
		AGE_OPTIONS,
		AI_USE_OPTIONS,
		EDUCATION_OPTIONS,
		EXP1_DOMAINS,
		EXP1_DRAFTER_TEXT,
		EXP1_LIKERT_ITEMS,
		EXP1_MANIP_OPTIONS,
		EXP1_TAX_WTP_OPTIONS,
		EXP2_MANIP_PARTY_OPTIONS,
		EXP2_MANIP_SOURCE_OPTIONS,
		EXP2_MEDIA_COPY,
		EXP2_STATEMENT,
		GENDER_OPTIONS,
		INTEREST_OPTIONS,
		PID_BASE_OPTIONS,
		QUIZ_EXCERPTS,
		computePid7,
		flattenPayloadToCsvRow,
		generateAssignment,
		resolveExp2Party,
		type Exp1Domain,
		type Exp1Drafter,
		type Exp2Source,
		type RandomAssignment
	} from '$lib/legitimacy/surveyConfig';

	const TOTAL_STEPS = 10;
	const STEP_TITLES = [
		'Welcome',
		'Background',
		'Congressional Scenario',
		'Evaluation',
		'Civic Habits',
		'Senate Statement',
		'Verification Choice',
		'Policy Tradeoffs',
		'Text Assessment',
		'Study Complete'
	];

	let step = $state(0);
	let headingEl = $state<HTMLHeadingElement | null>(null);
	let errorSummaryEl = $state<HTMLDivElement | null>(null);
	let errorMessage = $state('');
	let invalidFields = $state<string[]>([]);

	let assignment = $state<RandomAssignment>(generateAssignment());

	// URL metadata
	let prolificPid = $state('');
	let studyId = $state('');
	let sessionId = $state('');
	let sourceParam = $state('');
	let previewMode = $state(false);
	let completionCode = $state('');

	// Timing tracking
	let startedAt = $state('');
	let stepEnteredMs = $state(0);
	let pageTimingsMs = $state<Record<string, number>>({});

	// Step 0: Consent
	let consented = $state(false);

	// Step 1: Pre-treatment demographics, party ID, and baseline Congress trust
	let age = $state('');
	let gender = $state('');
	let education = $state('');
	let pidBase = $state('');
	let pidStrength = $state('');
	let pidLean = $state('');
	let politicalInterest = $state('');
	let congressTrustBase = $state('');

	// Step 3: Experiment 1 outcomes
	let exp1PolicySupport = $state('');
	let exp1Scores = $state<Record<string, string>>({
		exp1_legitimacy: '',
		exp1_representation: '',
		exp1_accountability: '',
		exp1_trust: '',
		exp1_effort: ''
	});
	let exp1ManipCheck = $state('');

	// Step 4: Neutral AI-free buffer & attention check
	let localNewsFreq = $state('');
	let attentionCheck = $state('');

	// Step 5: Experiment 2 (Pangram / Umpire Test)
	let exp2PolicySupport = $state('');
	let exp2AiProb = $state(50);
	let exp2AiProbTouched = $state(false);
	let exp2DetectorAccuracy = $state('');
	let exp2DetectorNeutrality = $state('');
	let exp2Legitimacy = $state('');
	let exp2ViewChange = $state('');
	let exp2DisclosureLaw = $state('');

	// Step 6: Experiment 2 off-screen manipulation checks + behavioral WTP choice
	let exp2ManipParty = $state('');
	let exp2ManipSource = $state('');
	let exp2AuditTarget = $state('');
	let exp2AuditWtpCents = $state(50);
	let exp2AuditWtpTouched = $state(false);

	// Step 7: Policy tradeoffs (placed after Exp 2 so AI framing never primes Exp 2)
	let exp1TaxWtp = $state('');
	let exp1SpeedAccuracyChoice = $state('');

	// Step 8: Detection quiz + personal AI use
	let quizGuesses = $state<Record<string, string>>({});
	let quizConfidence = $state<Record<string, string>>({});
	let personalAiUse = $state('');
	let openComment = $state('');

	// Submission state
	let submitting = $state(false);
	let submitStatus = $state<'idle' | 'saved' | 'error'>('idle');
	let storageUsed = $state('');
	let finalPayload = $state<Record<string, unknown> | null>(null);

	const exp1DomainInfo = $derived(EXP1_DOMAINS[assignment.exp1_domain]);
	const exp1DrafterInfo = $derived(EXP1_DRAFTER_TEXT[assignment.exp1_drafter][assignment.exp1_domain]);
	const exp2PartyInfo = $derived(resolveExp2Party(assignment, pidBase, pidLean));
	const exp2Media = $derived(EXP2_MEDIA_COPY[assignment.exp2_source]);
	const exp2PartyAbbrev = $derived(exp2PartyInfo.senatorParty === 'Democratic' ? 'D' : 'R');
	const orderedExp1ManipOptions = $derived(
		assignment.exp1_manip_order
			.map((val) => EXP1_MANIP_OPTIONS.find((o) => o.value === val))
			.filter((o): o is (typeof EXP1_MANIP_OPTIONS)[number] => Boolean(o))
	);
	const orderedAuditTargets = $derived(
		assignment.exp2_audit_dem_first
			? [
					{ value: 'democratic_senator', label: 'A Democratic U.S. senator' },
					{ value: 'republican_senator', label: 'A Republican U.S. senator' }
				]
			: [
					{ value: 'republican_senator', label: 'A Republican U.S. senator' },
					{ value: 'democratic_senator', label: 'A Democratic U.S. senator' }
				]
	);
	const orderedQuizItems = $derived(
		assignment.exp3_order
			.map((id) => QUIZ_EXCERPTS.find((q) => q.id === id))
			.filter((q): q is (typeof QUIZ_EXCERPTS)[number] => Boolean(q))
	);
	const isPangramArm = $derived(
		assignment.exp2_source === 'pangram_independent' ||
			assignment.exp2_source === 'pangram_partisan_attack' ||
			assignment.exp2_source === 'pangram_denied'
	);
	const quizScore = $derived(
		orderedQuizItems.reduce((acc, q) => acc + (quizGuesses[q.id] === q.ground_truth ? 1 : 0), 0)
	);
	const progressValue = $derived(Math.round((step / (TOTAL_STEPS - 1)) * 100));

	onMount(() => {
		startedAt = new Date().toISOString();
		stepEnteredMs = Date.now();
		const params = new URLSearchParams(window.location.search);
		prolificPid = params.get('PROLIFIC_PID') || params.get('pid') || '';
		studyId = params.get('STUDY_ID') || '';
		sessionId = params.get('SESSION_ID') || '';
		sourceParam = params.get('source') || '';
		previewMode = params.get('preview') === '1' || params.get('debug') === '1';
		completionCode = params.get('cc') || 'CLGM2026';

		// Allow URL overrides in preview mode for instant testing of any cell
		if (previewMode) {
			const d = params.get('exp1_domain') as Exp1Domain | null;
			const dr = params.get('exp1_drafter') as Exp1Drafter | null;
			const src = params.get('exp2_source') as Exp2Source | null;
			const pt = params.get('exp2_party') as 'copartisan' | 'outpartisan' | null;
			if (d && d in EXP1_DOMAINS) assignment.exp1_domain = d;
			if (dr && dr in EXP1_DRAFTER_TEXT) assignment.exp1_drafter = dr;
			if (
				src &&
				['control', 'self_disclosure', 'pangram_independent', 'pangram_partisan_attack', 'pangram_denied'].includes(
					src
				)
			) {
				assignment.exp2_source = src;
			}
			if (pt === 'copartisan' || pt === 'outpartisan') {
				assignment.exp2_party_target = pt;
			}
		}
	});

	function recordStepTiming(currentStep: number) {
		const now = Date.now();
		const elapsed = stepEnteredMs ? now - stepEnteredMs : 0;
		const key = `step_${currentStep}`;
		pageTimingsMs[key] = (pageTimingsMs[key] || 0) + elapsed;
		stepEnteredMs = now;
	}

	async function goToStep(nextStep: number) {
		recordStepTiming(step);
		errorMessage = '';
		invalidFields = [];
		step = nextStep;
		await tick();
		window.scrollTo({ top: 0, behavior: 'instant' });
		headingEl?.focus();
	}

	function validateCurrentStep(): { ok: boolean; missing: string[]; msg: string } {
		const missing: string[] = [];

		if (step === 0) {
			if (!consented) {
				return {
					ok: false,
					missing: ['consent'],
					msg: 'Please confirm that you agree to participate before starting.'
				};
			}
			return { ok: true, missing: [], msg: '' };
		}

		if (step === 1) {
			if (!age) missing.push('age');
			if (!gender) missing.push('gender');
			if (!education) missing.push('education');
			if (!pidBase) missing.push('pidBase');
			if ((pidBase === 'Democrat' || pidBase === 'Republican') && !pidStrength) {
				missing.push('pidStrength');
			}
			if ((pidBase === 'Independent' || pidBase === 'Other') && !pidLean) {
				missing.push('pidLean');
			}
			if (!politicalInterest) missing.push('politicalInterest');
			if (!congressTrustBase) missing.push('congressTrustBase');
		} else if (step === 3) {
			if (!exp1PolicySupport) missing.push('exp1PolicySupport');
			for (const item of EXP1_LIKERT_ITEMS) {
				if (!exp1Scores[item.id]) missing.push(item.id);
			}
			if (!exp1ManipCheck) missing.push('exp1ManipCheck');
		} else if (step === 4) {
			if (!localNewsFreq) missing.push('localNewsFreq');
			if (!attentionCheck) missing.push('attentionCheck');
		} else if (step === 5) {
			if (!exp2PolicySupport) missing.push('exp2PolicySupport');
			if (!exp2AiProbTouched) missing.push('exp2AiProb');
			if (isPangramArm && !exp2DetectorAccuracy) missing.push('exp2DetectorAccuracy');
			if (isPangramArm && !exp2DetectorNeutrality) missing.push('exp2DetectorNeutrality');
			if (!exp2Legitimacy) missing.push('exp2Legitimacy');
			if (!exp2ViewChange) missing.push('exp2ViewChange');
			if (!exp2DisclosureLaw) missing.push('exp2DisclosureLaw');
		} else if (step === 6) {
			if (!exp2ManipParty) missing.push('exp2ManipParty');
			if (!exp2ManipSource) missing.push('exp2ManipSource');
			if (!exp2AuditTarget) missing.push('exp2AuditTarget');
			if (
				(exp2AuditTarget === 'democratic_senator' || exp2AuditTarget === 'republican_senator') &&
				!exp2AuditWtpTouched
			) {
				missing.push('exp2AuditWtp');
			}
		} else if (step === 7) {
			if (!exp1TaxWtp) missing.push('exp1TaxWtp');
			if (!exp1SpeedAccuracyChoice) missing.push('exp1SpeedAccuracyChoice');
		} else if (step === 8) {
			for (const q of orderedQuizItems) {
				if (!quizGuesses[q.id]) missing.push(`guess_${q.id}`);
				if (!quizConfidence[q.id]) missing.push(`conf_${q.id}`);
			}
			if (!personalAiUse) missing.push('personalAiUse');
		}

		if (missing.length > 0) {
			return {
				ok: false,
				missing,
				msg: `Please answer all required questions on this page (${missing.length} remaining).`
			};
		}
		return { ok: true, missing: [], msg: '' };
	}

	function buildPayload(): Record<string, unknown> {
		const pid7 = computePid7(pidBase, pidStrength, pidLean);
		const exp1IndexValues = [
			Number(exp1Scores.exp1_legitimacy),
			Number(exp1Scores.exp1_representation),
			Number(exp1Scores.exp1_accountability),
			Number(exp1Scores.exp1_trust)
		].filter((n) => !Number.isNaN(n) && n > 0);
		const exp1LegitimacyIndex =
			exp1IndexValues.length > 0
				? Number((exp1IndexValues.reduce((a, b) => a + b, 0) / exp1IndexValues.length).toFixed(3))
				: null;

		const auditWtpDollars =
			exp2AuditTarget === 'neither' ? 0 : Number((exp2AuditWtpCents / 100).toFixed(2));

		const quizDetails: Record<string, unknown> = {};
		for (const q of orderedQuizItems) {
			quizDetails[q.id] = {
				guess: quizGuesses[q.id] || '',
				confidence: quizConfidence[q.id] || '',
				correct: quizGuesses[q.id] === q.ground_truth
			};
		}

		return {
			response_id: assignment.response_id,
			started_at: startedAt,
			submitted_at: new Date().toISOString(),
			preview_mode: previewMode,
			prolific_pid: prolificPid,
			study_id: studyId,
			session_id: sessionId,
			source_param: sourceParam,
			assignment: {
				exp1_domain: assignment.exp1_domain,
				exp1_drafter: assignment.exp1_drafter,
				exp1_manip_order: assignment.exp1_manip_order.join('|'),
				exp2_party_target: assignment.exp2_party_target,
				exp2_party_match: exp2PartyInfo.matchStatus,
				exp2_senator_party: exp2PartyInfo.senatorParty,
				exp2_source: assignment.exp2_source,
				exp2_audit_dem_first: assignment.exp2_audit_dem_first,
				exp3_order: assignment.exp3_order.join('|')
			},
			demographics: {
				age,
				gender,
				education,
				pid_base: pidBase,
				pid_strength: pidStrength,
				pid_lean: pidLean,
				pid7,
				political_interest: politicalInterest ? Number(politicalInterest) : null,
				congress_trust_base: congressTrustBase ? Number(congressTrustBase) : null
			},
			exp1: {
				policy_support: exp1PolicySupport ? Number(exp1PolicySupport) : null,
				legitimacy: Number(exp1Scores.exp1_legitimacy) || null,
				representation: Number(exp1Scores.exp1_representation) || null,
				accountability: Number(exp1Scores.exp1_accountability) || null,
				trust: Number(exp1Scores.exp1_trust) || null,
				effort: Number(exp1Scores.exp1_effort) || null,
				legitimacy_index: exp1LegitimacyIndex,
				manip_check: exp1ManipCheck,
				manip_check_pass: exp1ManipCheck === assignment.exp1_drafter,
				tax_wtp_dollars: exp1TaxWtp !== '' ? Number(exp1TaxWtp) : null,
				speed_accuracy_choice: exp1SpeedAccuracyChoice
			},
			buffer: {
				local_news_freq: localNewsFreq,
				attention_check_raw: attentionCheck,
				attention_check_pass: attentionCheck === 'somewhat_disagree'
			},
			exp2: {
				manip_party: exp2ManipParty,
				manip_party_pass: exp2ManipParty === exp2PartyInfo.senatorParty,
				manip_source: exp2ManipSource,
				manip_source_pass: exp2ManipSource === assignment.exp2_source,
				policy_support: exp2PolicySupport ? Number(exp2PolicySupport) : null,
				ai_prob_estimate: exp2AiProb,
				ai_prob_touched: exp2AiProbTouched,
				detector_accuracy: exp2DetectorAccuracy ? Number(exp2DetectorAccuracy) : null,
				detector_neutrality: exp2DetectorNeutrality ? Number(exp2DetectorNeutrality) : null,
				legitimacy: exp2Legitimacy ? Number(exp2Legitimacy) : null,
				view_change: exp2ViewChange ? Number(exp2ViewChange) : null,
				disclosure_law_support: exp2DisclosureLaw ? Number(exp2DisclosureLaw) : null,
				audit_target: exp2AuditTarget,
				audit_wtp_dollars: auditWtpDollars,
				audit_wtp_touched: exp2AuditWtpTouched
			},
			exp3: {
				quiz_score: quizScore,
				quiz_total: orderedQuizItems.length,
				personal_ai_use: personalAiUse,
				open_comment: openComment.trim(),
				items: quizDetails
			},
			timings_ms: pageTimingsMs
		};
	}

	async function submitSurvey() {
		recordStepTiming(step);
		submitting = true;
		submitStatus = 'idle';
		const payload = buildPayload();
		finalPayload = payload;

		try {
			const res = await fetch('/api/legitimacy', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify(payload)
			});
			const data = await res.json();
			if (res.ok && data.ok) {
				submitStatus = 'saved';
				storageUsed = data.storage || 'saved';
			} else {
				submitStatus = 'error';
			}
		} catch {
			submitStatus = 'error';
		} finally {
			submitting = false;
			step = TOTAL_STEPS - 1;
			await tick();
			window.scrollTo({ top: 0, behavior: 'instant' });
			headingEl?.focus();
		}
	}

	async function handleSubmit(event: SubmitEvent) {
		event.preventDefault();
		const check = validateCurrentStep();
		if (!check.ok) {
			invalidFields = check.missing;
			errorMessage = check.msg;
			await tick();
			errorSummaryEl?.focus();
			return;
		}

		if (step === TOTAL_STEPS - 2) {
			await submitSurvey();
		} else {
			await goToStep(step + 1);
		}
	}

	function downloadFile(content: string, filename: string, mime: string) {
		const blob = new Blob([content], { type: mime });
		const url = URL.createObjectURL(blob);
		const a = document.createElement('a');
		a.href = url;
		a.download = filename;
		a.click();
		URL.revokeObjectURL(url);
	}

	function downloadJson() {
		const payload = finalPayload || buildPayload();
		downloadFile(
			JSON.stringify(payload, null, 2),
			`legitimacy-${assignment.response_id.slice(0, 8)}.json`,
			'application/json'
		);
	}

	function downloadCsv() {
		const payload = finalPayload || buildPayload();
		downloadFile(
			flattenPayloadToCsvRow(payload),
			`legitimacy-${assignment.response_id.slice(0, 8)}.csv`,
			'text/csv'
		);
	}

	function isInvalid(field: string): boolean {
		return invalidFields.includes(field);
	}

	function clearFieldError(field: string) {
		if (invalidFields.includes(field)) {
			invalidFields = invalidFields.filter((f) => f !== field);
			if (invalidFields.length === 0) errorMessage = '';
		}
	}
</script>

<svelte:head>
	<title>{STEP_TITLES[step]} | Public Opinion Study on Congress and Policy News</title>
	<meta
		name="description"
		content="Academic public opinion study examining how Americans evaluate Congress, policy proposals, and news coverage."
	/>
</svelte:head>

<div class="survey-shell">
	{#if previewMode}
		<aside class="preview-bar" aria-label="Researcher preview controls">
			<div class="preview-inner">
				<span class="preview-badge">Researcher preview</span>
				<label class="preview-control">
					<span>Step</span>
					<select
						aria-label="Jump to survey step"
						value={String(step)}
						onchange={(e) => goToStep(Number((e.currentTarget as HTMLSelectElement).value))}
					>
						{#each STEP_TITLES as title, idx}
							<option value={String(idx)}>{idx + 1}. {title}</option>
						{/each}
					</select>
				</label>
				<label class="preview-control">
					<span>Exp 1 domain</span>
					<select
						aria-label="Override Experiment 1 domain"
						bind:value={assignment.exp1_domain}
					>
						<option value="constituent_reply">Constituent reply</option>
						<option value="policy_bill">Federal bill</option>
					</select>
				</label>
				<label class="preview-control">
					<span>Exp 1 drafter</span>
					<select
						aria-label="Override Experiment 1 drafter"
						bind:value={assignment.exp1_drafter}
					>
						<option value="politician">Politician</option>
						<option value="staffer">Staffer</option>
						<option value="lobbyist">Lobbyist</option>
						<option value="civil_servant">Civil servant</option>
						<option value="ai_human_review">AI + human review</option>
						<option value="ai_autonomous">AI autonomous</option>
					</select>
				</label>
				<label class="preview-control">
					<span>Exp 2 source</span>
					<select
						aria-label="Override Experiment 2 source"
						bind:value={assignment.exp2_source}
					>
						<option value="control">Control</option>
						<option value="self_disclosure">Self-disclosure</option>
						<option value="pangram_independent">Pangram independent</option>
						<option value="pangram_partisan_attack">Pangram partisan attack</option>
						<option value="pangram_denied">Pangram denied</option>
					</select>
				</label>
				<label class="preview-control">
					<span>Exp 2 party</span>
					<select
						aria-label="Override Experiment 2 party match"
						bind:value={assignment.exp2_party_target}
					>
						<option value="copartisan">Co-partisan</option>
						<option value="outpartisan">Out-partisan</option>
					</select>
				</label>
			</div>
		</aside>
	{/if}

	<div class="survey-container">
		<header class="survey-header">
			<div class="header-row">
				<span class="study-name">Public Opinion Study on Congress and Policy News</span>
				<span class="step-label">Page {step + 1} of {TOTAL_STEPS}</span>
			</div>
			<progress
				class="survey-progress"
				value={progressValue}
				max="100"
				aria-label="Survey completion progress"
			></progress>
		</header>

		<div class="survey-card">
			{#if errorMessage}
				<div
					class="error-banner"
					role="alert"
					tabindex="-1"
					bind:this={errorSummaryEl}
				>
					{errorMessage}
				</div>
			{/if}

			{#if step === 0}
				<form onsubmit={handleSubmit} novalidate>
					<h1 tabindex="-1" bind:this={headingEl}>Welcome to the study</h1>
					<p class="lead">
						This study asks for your views on how Congress handles policy issues and communicates
						with the public. It takes about 8 to 10 minutes to complete.
					</p>
					<div class="info-box">
						<p>
							<strong>What you will do:</strong> You will answer a few brief background questions,
							read two short examples involving members of Congress, and share your opinions.
						</p>
						<p>
							<strong>Privacy and voluntary participation:</strong> Your answers are completely
							anonymous and used only for academic research. You may stop at any time.
						</p>
						<p>
							<strong>Bonus opportunity:</strong> Near the end of the study, 1 in 20 participants
							will be selected at random for a $2.00 bonus decision.
						</p>
					</div>

					<div class="consent-row" class:field-error={isInvalid('consent')}>
						<input
							type="checkbox"
							id="consent-checkbox"
							name="consent"
							bind:checked={consented}
							onchange={() => clearFieldError('consent')}
							required
						/>
						<label for="consent-checkbox">
							I am at least 18 years old, live in the United States, and agree to take part in this
							study.
						</label>
					</div>

					<div class="actions">
						<button type="submit" class="btn-primary" enterkeyhint="next">Start survey</button>
					</div>
				</form>
			{:else if step === 1}
				<form onsubmit={handleSubmit} novalidate>
					<h1 tabindex="-1" bind:this={headingEl}>A few background questions</h1>
					<p class="intro">
						Please tell us a little about yourself before we begin.
					</p>

					<div class="question-box" class:error-box={isInvalid('age')}>
						<fieldset class="question-fieldset">
							<legend>What is your age?</legend>
							<div class="radio-stack">
								{#each AGE_OPTIONS as opt}
									<label class="radio-row" for="age-{opt.value}">
										<input
											type="radio"
											id="age-{opt.value}"
											name="age"
											value={opt.value}
											bind:group={age}
											onchange={() => clearFieldError('age')}
											required
										/>
										<span>{opt.label}</span>
									</label>
								{/each}
							</div>
						</fieldset>
					</div>

					<div class="question-box" class:error-box={isInvalid('gender')}>
						<fieldset class="question-fieldset">
							<legend>How do you describe your gender?</legend>
							<div class="radio-stack">
								{#each GENDER_OPTIONS as opt}
									<label class="radio-row" for="gender-{opt.value}">
										<input
											type="radio"
											id="gender-{opt.value}"
											name="gender"
											value={opt.value}
											bind:group={gender}
											onchange={() => clearFieldError('gender')}
											required
										/>
										<span>{opt.label}</span>
									</label>
								{/each}
							</div>
						</fieldset>
					</div>

					<div class="question-box" class:error-box={isInvalid('education')}>
						<fieldset class="question-fieldset">
							<legend>What is the highest level of education you have completed?</legend>
							<div class="radio-stack">
								{#each EDUCATION_OPTIONS as opt}
									<label class="radio-row" for="edu-{opt.value}">
										<input
											type="radio"
											id="edu-{opt.value}"
											name="education"
											value={opt.value}
											bind:group={education}
											onchange={() => clearFieldError('education')}
											required
										/>
										<span>{opt.label}</span>
									</label>
								{/each}
							</div>
						</fieldset>
					</div>

					<div class="question-box" class:error-box={isInvalid('pidBase')}>
						<fieldset class="question-fieldset">
							<legend>Generally speaking, do you usually think of yourself as a Republican, a Democrat, an Independent, or what?</legend>
							<div class="radio-stack">
								{#each PID_BASE_OPTIONS as opt}
									<label class="radio-row" for="pid-{opt.value}">
										<input
											type="radio"
											id="pid-{opt.value}"
											name="pidBase"
											value={opt.value}
											bind:group={pidBase}
											onchange={() => {
												pidStrength = '';
												pidLean = '';
												clearFieldError('pidBase');
											}}
											required
										/>
										<span>{opt.label}</span>
									</label>
								{/each}
							</div>
						</fieldset>
					</div>

					{#if pidBase === 'Democrat' || pidBase === 'Republican'}
						<div class="question-box sub-box" class:error-box={isInvalid('pidStrength')}>
							<fieldset class="question-fieldset">
								<legend>Would you call yourself a strong {pidBase} or a not very strong {pidBase}?</legend>
								<div class="radio-stack">
									<label class="radio-row" for="pid-strong">
										<input
											type="radio"
											id="pid-strong"
											name="pidStrength"
											value="strong"
											bind:group={pidStrength}
											onchange={() => clearFieldError('pidStrength')}
											required
										/>
										<span>Strong {pidBase}</span>
									</label>
									<label class="radio-row" for="pid-weak">
										<input
											type="radio"
											id="pid-weak"
											name="pidStrength"
											value="not_very_strong"
											bind:group={pidStrength}
											onchange={() => clearFieldError('pidStrength')}
											required
										/>
										<span>Not very strong {pidBase}</span>
									</label>
								</div>
							</fieldset>
						</div>
					{:else if pidBase === 'Independent' || pidBase === 'Other'}
						<div class="question-box sub-box" class:error-box={isInvalid('pidLean')}>
							<fieldset class="question-fieldset">
								<legend>Do you think of yourself as closer to the Democratic Party or the Republican Party?</legend>
								<div class="radio-stack">
									<label class="radio-row" for="lean-dem">
										<input
											type="radio"
											id="lean-dem"
											name="pidLean"
											value="Democratic"
											bind:group={pidLean}
											onchange={() => clearFieldError('pidLean')}
											required
										/>
										<span>Closer to the Democratic Party</span>
									</label>
									<label class="radio-row" for="lean-rep">
										<input
											type="radio"
											id="lean-rep"
											name="pidLean"
											value="Republican"
											bind:group={pidLean}
											onchange={() => clearFieldError('pidLean')}
											required
										/>
										<span>Closer to the Republican Party</span>
									</label>
									<label class="radio-row" for="lean-neither">
										<input
											type="radio"
											id="lean-neither"
											name="pidLean"
											value="Neither"
											bind:group={pidLean}
											onchange={() => clearFieldError('pidLean')}
											required
										/>
										<span>Neither</span>
									</label>
								</div>
							</fieldset>
						</div>
					{/if}

					<div class="question-box" class:error-box={isInvalid('politicalInterest')}>
						<fieldset class="question-fieldset">
							<legend>Some people seem to follow what is going on in government and public affairs most of the time, whether there is an election going on or not. Others are not that interested. Would you say you follow what is going on in government and public affairs...</legend>
							<div class="radio-stack">
								{#each INTEREST_OPTIONS as opt}
									<label class="radio-row" for="int-{opt.value}">
										<input
											type="radio"
											id="int-{opt.value}"
											name="politicalInterest"
											value={opt.value}
											bind:group={politicalInterest}
											onchange={() => clearFieldError('politicalInterest')}
											required
										/>
										<span>{opt.label}</span>
									</label>
								{/each}
							</div>
						</fieldset>
					</div>

					<div class="question-box" class:error-box={isInvalid('congressTrustBase')}>
						<fieldset class="question-fieldset">
							<legend>In general, how much trust and confidence do you have in the U.S. Congress?</legend>
							<div class="scale-endpoints" aria-hidden="true">
								<span>1 = No trust at all</span>
								<span class="endpoint-high">7 = A great deal of trust</span>
							</div>
							<div class="likert-grid">
								{#each ['1', '2', '3', '4', '5', '6', '7'] as num}
									<label class="likert-cell" for="ctrust-{num}">
										<input
											type="radio"
											id="ctrust-{num}"
											name="congressTrustBase"
											value={num}
											bind:group={congressTrustBase}
											onchange={() => clearFieldError('congressTrustBase')}
											required
										/>
										<span>
											{num}
											{#if num === '1'}
												<span class="visually-hidden">(No trust at all)</span>
											{:else if num === '7'}
												<span class="visually-hidden">(A great deal of trust)</span>
											{/if}
										</span>
									</label>
								{/each}
							</div>
						</fieldset>
					</div>

					<div class="actions">
						<button type="submit" class="btn-primary" enterkeyhint="next">Continue</button>
					</div>
				</form>
			{:else if step === 2}
				<form onsubmit={handleSubmit} novalidate>
					<p class="stimulus-prompt">
						Please read the short news report and official document below. We will ask for your
						views on the next page.
					</p>

					<article class="news-article" aria-label="News report from The Heartland Dispatch">
						<header class="news-masthead">
							<span class="masthead-name">The Heartland Dispatch</span>
							<span class="masthead-date">October 14, 2026</span>
						</header>

						<h1 class="article-title" tabindex="-1" bind:this={headingEl}>
							{exp1DomainInfo.articleHeadline}
						</h1>
						<p class="article-byline">By Hannah Kowalski, Washington Bureau</p>

						<figure class="editorial-figure">
							<img
								src="/legitimacy/rep-miller-editorial.png"
								alt="Representative Daniel Miller speaking at a community energy forum"
								class="editorial-img"
							/>
							<figcaption class="editorial-caption">
								Rep. Daniel Miller speaks to residents at a district energy forum last month. Photo
								courtesy of The Heartland Dispatch.
							</figcaption>
						</figure>

						<p class="article-body">{exp1DomainInfo.articleLead}</p>
						<p class="article-body">
							<strong>How the {exp1DomainInfo.noun} was written:</strong>
							{exp1DrafterInfo.disclosure}
						</p>
					</article>

					{#if assignment.exp1_domain === 'constituent_reply'}
						<article class="letterhead-card" aria-label="Official congressional constituent letter">
							<div class="letterhead-top">
								<img
									src="/legitimacy/capitol-seal.png"
									alt="Engraved U.S. Capitol dome emblem"
									class="capitol-seal"
								/>
								<p class="letterhead-org">Congress of the United States</p>
								<p class="letterhead-chamber">House of Representatives</p>
								<p class="letterhead-office">Office of Representative Daniel Miller</p>
							</div>
							<div class="letterhead-body">
								<p class="letter-date">October 9, 2026</p>
								<p>Dear Neighbor,</p>
								{#each exp1DomainInfo.excerptBody as para}
									<p>{para}</p>
								{/each}
								<div class="letter-signoff">
									<p>Sincerely,</p>
									<svg
										class="signature-svg"
										viewBox="0 0 220 48"
										role="img"
										aria-label="Signature of Daniel Miller"
									>
										<path
											d="M12 34 C18 10, 32 8, 28 32 C27 38, 36 33, 42 26 C46 21, 52 29, 58 26 C64 23, 68 29, 75 24 C81 20, 86 28, 92 25 C98 22, 102 10, 106 32 C108 38, 118 28, 126 24 C132 21, 134 30, 140 27 C146 24, 151 12, 154 32 C156 36, 163 14, 166 31 C168 35, 174 26, 180 26 C185 26, 188 30, 194 25 C199 21, 205 23, 212 21"
											fill="none"
											stroke="#1e3552"
											stroke-width="2"
											stroke-linecap="round"
											stroke-linejoin="round"
										/>
									</svg>
									<p class="letter-signer">Daniel Miller</p>
									<p class="letter-signer-title">Member of Congress</p>
								</div>
							</div>
						</article>
					{:else}
						<article class="gpo-bill-card" aria-label="Excerpt from federal bill H.R. 4812">
							<div class="gpo-header">
								<p class="gpo-congress">119th Congress, 2d Session</p>
								<p class="gpo-number">H. R. 4812</p>
								<p class="gpo-desc">
									To improve regional electric grid reliability and require advance notice before
									emergency residential rate surcharges.
								</p>
								<hr class="gpo-double-rule" />
								<p class="gpo-short-title">Local Grid Reliability Act</p>
							</div>
							<ol class="gpo-lines">
								<li>
									<span class="gpo-line-num" aria-hidden="true">1</span>
									<span><strong>SEC. 102. RELIABILITY BENCHMARKS.</strong></span>
								</li>
								<li>
									<span class="gpo-line-num" aria-hidden="true">2</span>
									<span>Large electric utilities shall publish county-level outage</span>
								</li>
								<li>
									<span class="gpo-line-num" aria-hidden="true">3</span>
									<span>reports four times a year and file an annual plan to</span>
								</li>
								<li>
									<span class="gpo-line-num" aria-hidden="true">4</span>
									<span>upgrade their local power grid.</span>
								</li>
								<li class="gpo-spacer">
									<span class="gpo-line-num" aria-hidden="true">5</span>
									<span><strong>SEC. 103. EMERGENCY RATE SURCHARGES.</strong></span>
								</li>
								<li>
									<span class="gpo-line-num" aria-hidden="true">6</span>
									<span>A utility may not add an emergency rate hike above</span>
								</li>
								<li>
									<span class="gpo-line-num" aria-hidden="true">7</span>
									<span>5 percent to home bills without 30 days of public notice</span>
								</li>
								<li>
									<span class="gpo-line-num" aria-hidden="true">8</span>
									<span>and a review of past upkeep spending.</span>
								</li>
							</ol>
						</article>
					{/if}

					<div class="actions">
						<button type="submit" class="btn-primary" enterkeyhint="next">
							Continue to questions
						</button>
					</div>
				</form>
			{:else if step === 3}
				<form onsubmit={handleSubmit} novalidate>
					<h1 tabindex="-1" bind:this={headingEl}>Your view of this {exp1DomainInfo.noun}</h1>
					<p class="intro">
						Thinking about the news report and {exp1DomainInfo.noun} you just read, please answer
						the questions below.
					</p>

					<div class="question-box" class:error-box={isInvalid('exp1PolicySupport')}>
						<fieldset class="question-fieldset">
							<legend>
								First, how much do you support or oppose Representative Miller’s push to address
								summer power outages and cap emergency utility rate hikes?
							</legend>
							<div class="scale-endpoints" aria-hidden="true">
								<span>1 = Strongly oppose</span>
								<span class="endpoint-high">7 = Strongly support</span>
							</div>
							<div class="likert-grid">
								{#each ['1', '2', '3', '4', '5', '6', '7'] as num}
									<label class="likert-cell" for="exp1pol-{num}">
										<input
											type="radio"
											id="exp1pol-{num}"
											name="exp1PolicySupport"
											value={num}
											bind:group={exp1PolicySupport}
											onchange={() => clearFieldError('exp1PolicySupport')}
											required
										/>
										<span>
											{num}
											{#if num === '1'}
												<span class="visually-hidden">(Strongly oppose)</span>
											{:else if num === '7'}
												<span class="visually-hidden">(Strongly support)</span>
											{/if}
										</span>
									</label>
								{/each}
							</div>
						</fieldset>
					</div>

					{#each EXP1_LIKERT_ITEMS as item}
						<div class="question-box" class:error-box={isInvalid(item.id)}>
							<fieldset class="question-fieldset">
								<legend>{item.text(exp1DomainInfo.noun, exp1DomainInfo.accountabilityTarget)}</legend>
								<div class="scale-endpoints" aria-hidden="true">
									<span>1 = {item.low}</span>
									<span class="endpoint-high">7 = {item.high}</span>
								</div>
								<div class="likert-grid">
									{#each ['1', '2', '3', '4', '5', '6', '7'] as num}
										<label class="likert-cell" for="{item.id}-{num}">
											<input
												type="radio"
												id="{item.id}-{num}"
												name={item.id}
												value={num}
												bind:group={exp1Scores[item.id]}
												onchange={() => clearFieldError(item.id)}
												required
											/>
											<span>
												{num}
												{#if num === '1'}
													<span class="visually-hidden">({item.low})</span>
												{:else if num === '7'}
													<span class="visually-hidden">({item.high})</span>
												{/if}
											</span>
										</label>
									{/each}
								</div>
							</fieldset>
						</div>
					{/each}

					<hr class="section-divider" />

					<div class="question-box" class:error-box={isInvalid('exp1ManipCheck')}>
						<fieldset class="question-fieldset">
							<legend>Just to make sure we explained the scenario clearly, who drafted the text of this {exp1DomainInfo.noun}?</legend>
							<div class="radio-stack">
								{#each orderedExp1ManipOptions as opt}
									<label class="radio-row" for="manip-{opt.value}">
										<input
											type="radio"
											id="manip-{opt.value}"
											name="exp1ManipCheck"
											value={opt.value}
											bind:group={exp1ManipCheck}
											onchange={() => clearFieldError('exp1ManipCheck')}
											required
										/>
										<span>{opt.label}</span>
									</label>
								{/each}
							</div>
						</fieldset>
					</div>

					<div class="actions">
						<button type="submit" class="btn-primary" enterkeyhint="next">Continue</button>
					</div>
				</form>
			{:else if step === 4}
				<form onsubmit={handleSubmit} novalidate>
					<h1 tabindex="-1" bind:this={headingEl}>Quick check-in on news habits</h1>
					<p class="intro">
						Before moving to the next example, please answer two brief questions.
					</p>

					<div class="question-box" class:error-box={isInvalid('localNewsFreq')}>
						<fieldset class="question-fieldset">
							<legend>How often do you read or watch local news about your city or state?</legend>
							<div class="radio-stack">
								{#each [
									{ value: 'daily', label: 'Every day' },
									{ value: 'weekly', label: 'A few times a week' },
									{ value: 'monthly', label: 'A few times a month' },
									{ value: 'rarely', label: 'Rarely or never' }
								] as opt}
									<label class="radio-row" for="news-{opt.value}">
										<input
											type="radio"
											id="news-{opt.value}"
											name="localNewsFreq"
											value={opt.value}
											bind:group={localNewsFreq}
											onchange={() => clearFieldError('localNewsFreq')}
											required
										/>
										<span>{opt.label}</span>
									</label>
								{/each}
							</div>
						</fieldset>
					</div>

					<div class="question-box" class:error-box={isInvalid('attentionCheck')}>
						<fieldset class="question-fieldset">
							<legend>To help us check that people are reading carefully, please select "Somewhat disagree" for this question.</legend>
							<div class="radio-stack">
								{#each [
									{ value: 'strongly_agree', label: 'Strongly agree' },
									{ value: 'somewhat_agree', label: 'Somewhat agree' },
									{ value: 'neither', label: 'Neither agree nor disagree' },
									{ value: 'somewhat_disagree', label: 'Somewhat disagree' },
									{ value: 'strongly_disagree', label: 'Strongly disagree' }
								] as opt}
									<label class="radio-row" for="attn-{opt.value}">
										<input
											type="radio"
											id="attn-{opt.value}"
											name="attentionCheck"
											value={opt.value}
											bind:group={attentionCheck}
											onchange={() => clearFieldError('attentionCheck')}
											required
										/>
										<span>{opt.label}</span>
									</label>
								{/each}
							</div>
						</fieldset>
					</div>

					<div class="actions">
						<button type="submit" class="btn-primary" enterkeyhint="next">Continue</button>
					</div>
				</form>
			{:else if step === 5}
				<form onsubmit={handleSubmit} novalidate>
					<p class="stimulus-prompt">
						Please review the Senate item below. We will ask for your views right after.
					</p>

					{#if assignment.exp2_source === 'control' || assignment.exp2_source === 'self_disclosure'}
						<article class="press-release-card" aria-label="Official U.S. Senate press release">
							<div class="pr-header">
								<img
									src="/legitimacy/capitol-seal.png"
									alt="Engraved U.S. Capitol dome emblem"
									class="capitol-seal-sm"
								/>
								<div class="pr-header-text">
									<p class="pr-chamber">United States Senate</p>
									<p class="pr-office">
										Office of {EXP2_STATEMENT.senatorName} ({exp2PartyAbbrev})
									</p>
								</div>
								<span
									class="party-pill"
									class:party-dem={exp2PartyInfo.senatorParty === 'Democratic'}
									class:party-rep={exp2PartyInfo.senatorParty === 'Republican'}
								>
									{exp2PartyInfo.senatorParty}
								</span>
							</div>

							<p class="pr-meta">For immediate release, November 3, 2026</p>
							<h1 class="pr-title" tabindex="-1" bind:this={headingEl}>
								{exp2Media.headline(exp2PartyInfo.senatorParty, exp2PartyInfo.opposingParty)}
							</h1>

							<figure class="editorial-figure">
								<img
									src="/legitimacy/sen-alvarez-editorial.png"
									alt="Senator Patricia Alvarez speaking to reporters in a Capitol corridor"
									class="editorial-img"
								/>
								<figcaption class="editorial-caption">
									Sen. Patricia Alvarez ({exp2PartyAbbrev}) speaks to reporters on Capitol Hill.
								</figcaption>
							</figure>

							<div class="pr-body">
								{#each EXP2_STATEMENT.excerpt as para}
									<p>{para}</p>
								{/each}
							</div>

							{#if assignment.exp2_source === 'self_disclosure'}
								<div class="doc-disclosure-box">
									<p>
										<strong>Office disclosure:</strong> An AI writing tool was used to draft almost
										all of this statement.
									</p>
								</div>
							{/if}
						</article>
					{:else if assignment.exp2_source === 'pangram_independent' || assignment.exp2_source === 'pangram_denied'}
						<article class="news-article" aria-label="Capitol Wire news report">
							<header class="news-masthead">
								<span class="masthead-name">Capitol Wire</span>
								<span class="masthead-date">November 3, 2026</span>
							</header>

							<h1 class="article-title" tabindex="-1" bind:this={headingEl}>
								{exp2Media.headline(exp2PartyInfo.senatorParty, exp2PartyInfo.opposingParty)}
							</h1>
							<p class="article-byline">By David Chen, Capitol Reporter</p>

							<figure class="editorial-figure">
								<img
									src="/legitimacy/sen-alvarez-editorial.png"
									alt="Senator Patricia Alvarez speaking to reporters in a Capitol corridor"
									class="editorial-img"
								/>
								<figcaption class="editorial-caption">
									Sen. Patricia Alvarez ({exp2PartyAbbrev}) addresses reporters outside the Senate
									chamber.
								</figcaption>
							</figure>

							<p class="article-body">
								{exp2Media.lead(exp2PartyInfo.senatorParty, exp2PartyInfo.opposingParty)}
							</p>

							<figure class="pangram-figure">
								<img
									src="/legitimacy/pangram-report.png"
									alt="Pangram AI text detection dashboard showing 96% AI-Generated and 4% Human on Senator Alvarez’s statement"
									class="pangram-img"
								/>
								<figcaption class="editorial-caption">
									Pangram analysis of Sen. Patricia Alvarez’s official vote statement.
								</figcaption>
							</figure>

							{#if assignment.exp2_source === 'pangram_denied'}
								<blockquote class="pull-quote">
									<p>“{exp2Media.denialQuote}”</p>
									<footer>Spokesperson for Sen. Patricia Alvarez ({exp2PartyAbbrev})</footer>
								</blockquote>
							{/if}

							<div class="statement-reference">
								<p class="statement-ref-label">
									Excerpt from Sen. Alvarez’s ({exp2PartyAbbrev}) official statement
								</p>
								{#each EXP2_STATEMENT.excerpt as para}
									<p>{para}</p>
								{/each}
							</div>
						</article>
					{:else if assignment.exp2_source === 'pangram_partisan_attack'}
						<h1 class="visually-hidden" tabindex="-1" bind:this={headingEl}>
							Campaign response regarding {exp2PartyInfo.senatorParty} Senator Patricia Alvarez
						</h1>

						<article class="social-card" aria-label="Social media post from opposing party account">
							<header class="social-header">
								<div
									class="social-avatar"
									class:avatar-rep={exp2PartyInfo.opposingParty === 'Republican'}
									class:avatar-dem={exp2PartyInfo.opposingParty === 'Democratic'}
									aria-hidden="true"
								>
									{exp2Media.socialMonogram?.(exp2PartyInfo.opposingParty)}
								</div>
								<div class="social-author">
									<p class="social-name">
										{exp2Media.socialName?.(exp2PartyInfo.opposingParty)}
									</p>
									<p class="social-handle">
										{exp2Media.socialHandle?.(exp2PartyInfo.opposingParty)}
										<span class="social-time">2h</span>
									</p>
								</div>
							</header>

							<p class="social-body">
								{exp2Media.socialPost?.(exp2PartyInfo.senatorParty)}
							</p>

							<figure class="social-media-wrap">
								<img
									src="/legitimacy/pangram-report.png"
									alt="Pangram AI text detection dashboard showing 96% AI-Generated and 4% Human on Senator Alvarez’s statement"
									class="pangram-img"
								/>
							</figure>

							<div class="social-metrics" aria-hidden="true">
								<span>418 Replies</span>
								<span>1.9K Reposts</span>
								<span>6.4K Likes</span>
							</div>
						</article>

						<div class="social-ref-card">
							<img
								src="/legitimacy/sen-alvarez-editorial.png"
								alt="Senator Patricia Alvarez speaking to reporters in a Capitol corridor"
								class="social-ref-thumb"
							/>
							<div class="social-ref-body">
								<p class="statement-ref-label">
									Original statement: Office of Sen. Patricia Alvarez ({exp2PartyAbbrev})
								</p>
								{#each EXP2_STATEMENT.excerpt as para}
									<p>{para}</p>
								{/each}
							</div>
						</div>
					{/if}

					<div class="question-box" class:error-box={isInvalid('exp2PolicySupport')}>
						<fieldset class="question-fieldset">
							<legend>
								First, how much do you support or oppose the Rural Hospital and Prescription Drug
								Cost Stabilization Act itself?
							</legend>
							<div class="scale-endpoints" aria-hidden="true">
								<span>1 = Strongly oppose</span>
								<span class="endpoint-high">7 = Strongly support</span>
							</div>
							<div class="likert-grid">
								{#each ['1', '2', '3', '4', '5', '6', '7'] as num}
									<label class="likert-cell" for="exp2pol-{num}">
										<input
											type="radio"
											id="exp2pol-{num}"
											name="exp2PolicySupport"
											value={num}
											bind:group={exp2PolicySupport}
											onchange={() => clearFieldError('exp2PolicySupport')}
											required
										/>
										<span>
											{num}
											{#if num === '1'}
												<span class="visually-hidden">(Strongly oppose)</span>
											{:else if num === '7'}
												<span class="visually-hidden">(Strongly support)</span>
											{/if}
										</span>
									</label>
								{/each}
							</div>
						</fieldset>
					</div>

					<div class="question-box slider-group" class:error-box={isInvalid('exp2AiProb')}>
						<label class="slider-label" for="exp2-ai-prob">
							How likely do you think it is that an AI tool was actually used to write Senator
							Alvarez’s statement?
						</label>
						<div
							class="slider-readout"
							class:slider-prompt={!exp2AiProbTouched}
							id="exp2-ai-prob-status"
							aria-live="polite"
						>
							{#if exp2AiProbTouched}
								<span>{exp2AiProb}% likely AI was used</span>
							{:else}
								<span>Move or click the slider to select your estimate</span>
							{/if}
						</div>
						<input
							type="range"
							id="exp2-ai-prob"
							name="exp2AiProb"
							class:slider-untouched={!exp2AiProbTouched}
							min="0"
							max="100"
							step="1"
							value={exp2AiProb}
							aria-describedby="exp2-ai-prob-status"
							aria-invalid={isInvalid('exp2AiProb') ? 'true' : undefined}
							aria-valuetext={exp2AiProbTouched
								? `${exp2AiProb} percent likely`
								: 'No estimate selected yet'}
							style="--attr-min: 0; --attr-max: 100; --control-value: {exp2AiProb};"
							onpointerdown={() => {
								exp2AiProbTouched = true;
								clearFieldError('exp2AiProb');
							}}
							oninput={(e) => {
								exp2AiProb = Number((e.currentTarget as HTMLInputElement).value);
								exp2AiProbTouched = true;
								clearFieldError('exp2AiProb');
							}}
							onchange={(e) => {
								exp2AiProb = Number((e.currentTarget as HTMLInputElement).value);
								exp2AiProbTouched = true;
								clearFieldError('exp2AiProb');
							}}
						/>
						<div class="scale-endpoints scale-endpoints-3" aria-hidden="true">
							<span>0% (Definitely human)</span>
							<span class="endpoint-mid">50% (Unsure)</span>
							<span class="endpoint-high">100% (Definitely AI)</span>
						</div>
					</div>

					{#if isPangramArm}
						<div class="question-box" class:error-box={isInvalid('exp2DetectorAccuracy')}>
							<fieldset class="question-fieldset">
								<legend>How accurate do you think the Pangram AI detector is?</legend>
								<div class="scale-endpoints" aria-hidden="true">
									<span>1 = Not at all accurate</span>
									<span class="endpoint-high">7 = Completely accurate</span>
								</div>
								<div class="likert-grid">
									{#each ['1', '2', '3', '4', '5', '6', '7'] as num}
										<label class="likert-cell" for="dacc-{num}">
											<input
												type="radio"
												id="dacc-{num}"
												name="exp2DetectorAccuracy"
												value={num}
												bind:group={exp2DetectorAccuracy}
												onchange={() => clearFieldError('exp2DetectorAccuracy')}
												required
											/>
											<span>{num}</span>
										</label>
									{/each}
								</div>
							</fieldset>
						</div>

						<div class="question-box" class:error-box={isInvalid('exp2DetectorNeutrality')}>
							<fieldset class="question-fieldset">
								<legend>How politically unbiased do you think the Pangram AI detector is?</legend>
								<div class="scale-endpoints" aria-hidden="true">
									<span>1 = Very biased</span>
									<span class="endpoint-high">7 = Completely unbiased</span>
								</div>
								<div class="likert-grid">
									{#each ['1', '2', '3', '4', '5', '6', '7'] as num}
										<label class="likert-cell" for="dneut-{num}">
											<input
												type="radio"
												id="dneut-{num}"
												name="exp2DetectorNeutrality"
												value={num}
												bind:group={exp2DetectorNeutrality}
												onchange={() => clearFieldError('exp2DetectorNeutrality')}
												required
											/>
											<span>{num}</span>
										</label>
									{/each}
								</div>
							</fieldset>
						</div>
					{/if}

					<div class="question-box" class:error-box={isInvalid('exp2Legitimacy')}>
						<fieldset class="question-fieldset">
							<legend>How legitimate is Senator Alvarez’s statement as an official explanation of her vote?</legend>
							<div class="scale-endpoints" aria-hidden="true">
								<span>1 = Not at all legitimate</span>
								<span class="endpoint-high">7 = Completely legitimate</span>
							</div>
							<div class="likert-grid">
								{#each ['1', '2', '3', '4', '5', '6', '7'] as num}
									<label class="likert-cell" for="exp2leg-{num}">
										<input
											type="radio"
											id="exp2leg-{num}"
											name="exp2Legitimacy"
											value={num}
											bind:group={exp2Legitimacy}
											onchange={() => clearFieldError('exp2Legitimacy')}
											required
										/>
										<span>{num}</span>
									</label>
								{/each}
							</div>
						</fieldset>
					</div>

					<div class="question-box" class:error-box={isInvalid('exp2ViewChange')}>
						<fieldset class="question-fieldset">
							<legend>How does what you just read change your overall view of Senator Alvarez?</legend>
							<div class="scale-endpoints scale-endpoints-3" aria-hidden="true">
								<span>1 = Much more negative</span>
								<span class="endpoint-mid">4 = No change</span>
								<span class="endpoint-high">7 = Much more positive</span>
							</div>
							<div class="likert-grid">
								{#each ['1', '2', '3', '4', '5', '6', '7'] as num}
									<label class="likert-cell" for="exp2view-{num}">
										<input
											type="radio"
											id="exp2view-{num}"
											name="exp2ViewChange"
											value={num}
											bind:group={exp2ViewChange}
											onchange={() => clearFieldError('exp2ViewChange')}
											required
										/>
										<span>
											{num}
											{#if num === '1'}
												<span class="visually-hidden">(Much more negative)</span>
											{:else if num === '4'}
												<span class="visually-hidden">(No change)</span>
											{:else if num === '7'}
												<span class="visually-hidden">(Much more positive)</span>
											{/if}
										</span>
									</label>
								{/each}
							</div>
						</fieldset>
					</div>

					<div class="question-box" class:error-box={isInvalid('exp2DisclosureLaw')}>
						<fieldset class="question-fieldset">
							<legend>Should members of Congress be required by law to disclose when AI helps write official public statements?</legend>
							<div class="scale-endpoints" aria-hidden="true">
								<span>1 = Strongly oppose</span>
								<span class="endpoint-high">7 = Strongly support</span>
							</div>
							<div class="likert-grid">
								{#each ['1', '2', '3', '4', '5', '6', '7'] as num}
									<label class="likert-cell" for="exp2law-{num}">
										<input
											type="radio"
											id="exp2law-{num}"
											name="exp2DisclosureLaw"
											value={num}
											bind:group={exp2DisclosureLaw}
											onchange={() => clearFieldError('exp2DisclosureLaw')}
											required
										/>
										<span>{num}</span>
									</label>
								{/each}
							</div>
						</fieldset>
					</div>

					<div class="actions">
						<button type="submit" class="btn-primary" enterkeyhint="next">Continue</button>
					</div>
				</form>
			{:else if step === 6}
				<form onsubmit={handleSubmit} novalidate>
					<h1 tabindex="-1" bind:this={headingEl}>Follow-up questions and bonus choice</h1>
					<p class="intro manip-intro">
						First, two quick recall questions about the Senate report on the previous page.
					</p>

					<div class="question-box" class:error-box={isInvalid('exp2ManipParty')}>
						<fieldset class="question-fieldset">
							<legend>What political party does Senator Patricia Alvarez belong to?</legend>
							<div class="radio-stack">
								{#each EXP2_MANIP_PARTY_OPTIONS as opt}
									<label class="radio-row" for="exp2mparty-{opt.value}">
										<input
											type="radio"
											id="exp2mparty-{opt.value}"
											name="exp2ManipParty"
											value={opt.value}
											bind:group={exp2ManipParty}
											onchange={() => clearFieldError('exp2ManipParty')}
											required
										/>
										<span>{opt.label}</span>
									</label>
								{/each}
							</div>
						</fieldset>
					</div>

					<div class="question-box" class:error-box={isInvalid('exp2ManipSource')}>
						<fieldset class="question-fieldset">
							<legend>In the report you just read about Senator Alvarez’s statement, what was reported about AI?</legend>
							<div class="radio-stack">
								{#each EXP2_MANIP_SOURCE_OPTIONS as opt}
									<label class="radio-row" for="exp2msrc-{opt.value}">
										<input
											type="radio"
											id="exp2msrc-{opt.value}"
											name="exp2ManipSource"
											value={opt.value}
											bind:group={exp2ManipSource}
											onchange={() => clearFieldError('exp2ManipSource')}
											required
										/>
										<span>{opt.label}</span>
									</label>
								{/each}
							</div>
						</fieldset>
					</div>

					<hr class="section-divider" />

					<h2 class="section-heading">Bonus choice: auditing a real U.S. senator</h2>
					<p class="intro">
						As part of this study, 1 in 20 participants will be randomly selected to receive a
						<strong>$2.00 bonus</strong>.
					</p>
					<p class="intro">
						If you are selected, you can spend part of your $2.00 bonus to receive a live
						<strong>Pangram AI audit report</strong> scanning recent press releases from a randomly
						chosen real U.S. senator of your preferred party (sent anonymously via your survey
						platform ID), or keep the full $2.00.
					</p>

					<div class="question-box" class:error-box={isInvalid('exp2AuditTarget')}>
						<fieldset class="question-fieldset">
							<legend>If you could receive an AI audit report on one real U.S. senator, which would you pick?</legend>
							<div class="radio-stack">
								{#each orderedAuditTargets as opt}
									<label class="radio-row" for="audit-{opt.value}">
										<input
											type="radio"
											id="audit-{opt.value}"
											name="exp2AuditTarget"
											value={opt.value}
											bind:group={exp2AuditTarget}
											onchange={() => clearFieldError('exp2AuditTarget')}
											required
										/>
										<span>{opt.label}</span>
									</label>
								{/each}
								<label class="radio-row" for="audit-neither">
									<input
										type="radio"
										id="audit-neither"
										name="exp2AuditTarget"
										value="neither"
										bind:group={exp2AuditTarget}
										onchange={() => {
											clearFieldError('exp2AuditTarget');
											clearFieldError('exp2AuditWtp');
										}}
										required
									/>
									<span>Neither, I would not want a report even if it were free</span>
								</label>
							</div>
						</fieldset>
					</div>

					{#if exp2AuditTarget === 'democratic_senator' || exp2AuditTarget === 'republican_senator'}
						<div class="question-box slider-group" class:error-box={isInvalid('exp2AuditWtp')}>
							<label class="slider-label" for="exp2-audit-wtp">
								What is the most you would give up from your $2.00 bonus to receive this Pangram AI
								audit report? You keep whatever you do not spend.
							</label>
							<p class="field-hint" id="wtp-mechanism-hint">
								If selected, a random price between $0.00 and $2.00 will be drawn. If your maximum
								amount is at least that price, you pay the random price and receive the report;
								otherwise you keep the full $2.00. That means it is best to state the true maximum
								you would pay.
							</p>
							<div
								class="slider-readout"
								class:slider-prompt={!exp2AuditWtpTouched}
								id="exp2-audit-wtp-status"
								aria-live="polite"
							>
								{#if exp2AuditWtpTouched}
									<span>
										Pay up to ${(exp2AuditWtpCents / 100).toFixed(2)} (keep at least
										${((200 - exp2AuditWtpCents) / 100).toFixed(2)})
									</span>
								{:else}
									<span>Move or click the slider to select your amount</span>
								{/if}
							</div>
							<input
								type="range"
								id="exp2-audit-wtp"
								name="exp2AuditWtpCents"
								class:slider-untouched={!exp2AuditWtpTouched}
								min="0"
								max="200"
								step="10"
								value={exp2AuditWtpCents}
								aria-describedby="wtp-mechanism-hint exp2-audit-wtp-status"
								aria-invalid={isInvalid('exp2AuditWtp') ? 'true' : undefined}
								aria-valuetext={exp2AuditWtpTouched
									? `$${(exp2AuditWtpCents / 100).toFixed(2)} out of 2 dollars`
									: 'No amount selected yet'}
								style="--attr-min: 0; --attr-max: 200; --control-value: {exp2AuditWtpCents};"
								onpointerdown={() => {
									exp2AuditWtpTouched = true;
									clearFieldError('exp2AuditWtp');
								}}
								oninput={(e) => {
									exp2AuditWtpCents = Number((e.currentTarget as HTMLInputElement).value);
									exp2AuditWtpTouched = true;
									clearFieldError('exp2AuditWtp');
								}}
								onchange={(e) => {
									exp2AuditWtpCents = Number((e.currentTarget as HTMLInputElement).value);
									exp2AuditWtpTouched = true;
									clearFieldError('exp2AuditWtp');
								}}
							/>
							<div class="scale-endpoints scale-endpoints-3" aria-hidden="true">
								<span>$0.00 (Keep all $2.00)</span>
								<span class="endpoint-mid">$1.00</span>
								<span class="endpoint-high">$2.00 (Spend full bonus)</span>
							</div>
						</div>
					{/if}

					<div class="actions">
						<button type="submit" class="btn-primary" enterkeyhint="next">Continue</button>
					</div>
				</form>
			{:else if step === 7}
				<form onsubmit={handleSubmit} novalidate>
					<h1 tabindex="-1" bind:this={headingEl}>Tradeoffs in how Congress writes policy</h1>
					<p class="intro">
						Using AI writing tools in government could lower costs and speed up legislative work,
						while keeping drafting human-written requires more staff time and taxpayer funding.
					</p>

					<div class="question-box" class:error-box={isInvalid('exp1TaxWtp')}>
						<fieldset class="question-fieldset">
							<legend>
								Suppose Congress is deciding whether to require human staff to draft federal bills
								without AI, or allow AI writing tools (reviewed by staff) to lower staffing costs.
								What is the most you would be willing to pay in additional federal taxes per year to
								keep federal bill drafting completely human-written?
							</legend>
							<div class="radio-stack">
								{#each EXP1_TAX_WTP_OPTIONS as opt}
									<label class="radio-row" for="tax-{opt.value}">
										<input
											type="radio"
											id="tax-{opt.value}"
											name="exp1TaxWtp"
											value={opt.value}
											bind:group={exp1TaxWtp}
											onchange={() => clearFieldError('exp1TaxWtp')}
											required
										/>
										<span>{opt.label}</span>
									</label>
								{/each}
							</div>
						</fieldset>
					</div>

					<div class="question-box" class:error-box={isInvalid('exp1SpeedAccuracyChoice')}>
						<fieldset class="question-fieldset">
							<legend>
								Suppose a bipartisan disaster relief bill needs to be drafted quickly. Assuming both
								versions are approved by members of Congress, which option would you prefer?
							</legend>
							<div class="radio-stack">
								<label class="radio-row" for="tradeoff-ai">
									<input
										type="radio"
										id="tradeoff-ai"
										name="exp1SpeedAccuracyChoice"
										value="ai_faster_higher_accuracy"
										bind:group={exp1SpeedAccuracyChoice}
										onchange={() => clearFieldError('exp1SpeedAccuracyChoice')}
										required
									/>
									<span>
										<strong>AI-drafted bill:</strong> Drafted by an AI tool and reviewed by
										congressional staff. Finished in 1 week with 95% technical accuracy.
									</span>
								</label>
								<label class="radio-row" for="tradeoff-human">
									<input
										type="radio"
										id="tradeoff-human"
										name="exp1SpeedAccuracyChoice"
										value="human_slower_lower_accuracy"
										bind:group={exp1SpeedAccuracyChoice}
										onchange={() => clearFieldError('exp1SpeedAccuracyChoice')}
										required
									/>
									<span>
										<strong>Human-drafted bill:</strong> Written entirely by legislators and
										congressional staff without AI. Finished in 6 weeks with 90% technical accuracy.
									</span>
								</label>
							</div>
						</fieldset>
					</div>

					<div class="actions">
						<button type="submit" class="btn-primary" enterkeyhint="next">Continue</button>
					</div>
				</form>
			{:else if step === 8}
				<form onsubmit={handleSubmit} novalidate>
					<h1 tabindex="-1" bind:this={headingEl}>Final section: can you tell which texts used AI?</h1>
					<p class="intro">
						Below are four short political texts. Some were written by humans and some were written
						by an AI tool. For each one, give your best guess. We will show your score on the next
						page.
					</p>

					{#each orderedQuizItems as item, idx}
						<section class="quiz-card" aria-label="Excerpt {idx + 1}">
							<p class="quiz-context">Excerpt {idx + 1}: {item.context}</p>
							<blockquote class="quiz-quote">{item.text}</blockquote>

							<div class="question-box compact" class:error-box={isInvalid(`guess_${item.id}`)}>
								<fieldset class="question-fieldset">
									<legend>Was this excerpt written by a human or by AI?</legend>
									<div class="radio-inline">
										<label class="radio-pill" for="guess-{item.id}-human">
											<input
												type="radio"
												id="guess-{item.id}-human"
												name="guess-{item.id}"
												value="human"
												bind:group={quizGuesses[item.id]}
												onchange={() => clearFieldError(`guess_${item.id}`)}
												required
											/>
											<span>Written by a human</span>
										</label>
										<label class="radio-pill" for="guess-{item.id}-ai">
											<input
												type="radio"
												id="guess-{item.id}-ai"
												name="guess-{item.id}"
												value="ai"
												bind:group={quizGuesses[item.id]}
												onchange={() => clearFieldError(`guess_${item.id}`)}
												required
											/>
											<span>Written by AI</span>
										</label>
									</div>
								</fieldset>
							</div>

							<div class="question-box compact" class:error-box={isInvalid(`conf_${item.id}`)}>
								<fieldset class="question-fieldset">
									<legend>How confident are you in that guess?</legend>
									<div class="radio-inline">
										{#each [
											{ value: 'guessing', label: 'Mostly guessing' },
											{ value: 'somewhat', label: 'Somewhat sure' },
											{ value: 'very', label: 'Very sure' }
										] as c}
											<label class="radio-pill" for="conf-{item.id}-{c.value}">
												<input
													type="radio"
													id="conf-{item.id}-{c.value}"
													name="conf-{item.id}"
													value={c.value}
													bind:group={quizConfidence[item.id]}
													onchange={() => clearFieldError(`conf_${item.id}`)}
													required
												/>
												<span>{c.label}</span>
											</label>
										{/each}
									</div>
								</fieldset>
							</div>
						</section>
					{/each}

					<div class="question-box" class:error-box={isInvalid('personalAiUse')}>
						<fieldset class="question-fieldset">
							<legend>Outside of this survey, how often do you personally use AI tools like ChatGPT, Claude, or Gemini?</legend>
							<div class="radio-stack">
								{#each AI_USE_OPTIONS as opt}
									<label class="radio-row" for="aiuse-{opt.value}">
										<input
											type="radio"
											id="aiuse-{opt.value}"
											name="personalAiUse"
											value={opt.value}
											bind:group={personalAiUse}
											onchange={() => clearFieldError('personalAiUse')}
											required
										/>
										<span>{opt.label}</span>
									</label>
								{/each}
							</div>
						</fieldset>
					</div>

					<div class="question-box">
						<label class="textarea-label" for="open-comment">
							Optional: Is there anything else you would like to share about elected officials using
							AI in government work?
						</label>
						<textarea
							id="open-comment"
							name="openComment"
							rows="3"
							maxlength="1000"
							bind:value={openComment}
						></textarea>
					</div>

					<div class="actions">
						<button type="submit" class="btn-primary" disabled={submitting} enterkeyhint="done">
							{submitting ? 'Submitting...' : 'Submit survey'}
						</button>
					</div>
				</form>
			{:else}
				<div class="complete-screen">
					<h1 tabindex="-1" bind:this={headingEl}>Thank you for completing the study</h1>

					<div class="status-box" role="status" aria-live="polite">
						{#if submitStatus === 'saved'}
							<p>Your responses have been recorded.</p>
						{:else if submitStatus === 'error'}
							<p>
								We had trouble reaching the server to save your response. You can download a copy
								below or retry.
							</p>
						{/if}
					</div>

					<section class="score-box" aria-label="Text assessment results">
						<h2>Your score on the AI text quiz: {quizScore} out of {orderedQuizItems.length}</h2>
						{#each orderedQuizItems as item, idx}
							<div class="score-item">
								<p class="score-title">
									Excerpt {idx + 1} ({item.context}):
									<strong>{item.ground_truth === 'ai' ? 'Written by AI' : 'Written by a human'}</strong>
								</p>
								<p class="score-detail">
									Your guess: {quizGuesses[item.id] === 'ai' ? 'Written by AI' : 'Written by a human'}
									({quizGuesses[item.id] === item.ground_truth ? 'Correct' : 'Incorrect'}).
									{item.note}
								</p>
							</div>
						{/each}
					</section>

					<section class="debrief-box" aria-label="Study debrief">
						<h2>About this study</h2>
						<p>
							Representative Daniel Miller and Senator Patricia Alvarez are fictional officials
							created for this research. Their statements and bills were designed to test how voters
							think about delegation, human oversight, and third-party AI detection tools in
							democratic government.
						</p>
						{#if prolificPid}
							<p class="completion-code">
								<strong>Completion code:</strong> {completionCode}
							</p>
						{/if}
					</section>

					{#if previewMode || submitStatus === 'error'}
						<div class="export-row">
							<button type="button" class="btn-secondary" onclick={downloadJson}>
								Download response JSON
							</button>
							<button type="button" class="btn-secondary" onclick={downloadCsv}>
								Download response CSV
							</button>
							{#if previewMode && storageUsed}
								<span class="storage-tag">Storage: {storageUsed}</span>
							{/if}
						</div>
					{/if}
				</div>
			{/if}
		</div>
	</div>
</div>

<style>
	.survey-shell {
		--bg: #f6f5f1;
		--surface: #ffffff;
		--surface-soft: #f3f2ed;
		--surface-tint: #edf3f7;
		--ink: #1c1b18;
		--muted: #59564f;
		--border: #d5d2c9;
		--border-strong: #9f9b90;
		--accent: #1d4e6f;
		--accent-hover: #153c56;
		--accent-ink: #ffffff;
		--danger: #9f1f1f;
		--danger-bg: #fdf2f2;
		--danger-border: #dfa3a3;
		--radius: 8px;

		position: relative;
		z-index: 2;
		min-block-size: 100dvh;
		background: var(--bg);
		color: var(--ink);
		font-family:
			-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
		font-size: 1rem;
		line-height: 1.6;
		accent-color: var(--accent);
		padding-block-end: 4rem;
	}

	.preview-bar {
		background: #1f2429;
		color: #f3f4f6;
		padding: 0.65rem 1rem;
		border-block-end: 1px solid #353b42;
	}

	.preview-inner {
		max-inline-size: 62rem;
		margin-inline: auto;
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.75rem 1rem;
		font-size: 0.875rem;
	}

	.preview-badge {
		font-weight: 600;
		color: #ffffff;
	}

	.preview-control {
		display: inline-flex;
		align-items: center;
		gap: 0.4rem;
	}

	.preview-control select {
		font: inherit;
		font-size: 0.875rem;
		background: #2c333b;
		color: #ffffff;
		border: 1px solid #4d5560;
		border-radius: 4px;
		padding: 0.25rem 0.45rem;
	}

	.survey-container {
		max-inline-size: 44rem;
		margin-inline: auto;
		padding: 1.75rem 1.25rem 0;
	}

	.survey-header {
		margin-block-end: 1.25rem;
	}

	.header-row {
		display: flex;
		flex-wrap: wrap;
		justify-content: space-between;
		align-items: baseline;
		gap: 0.5rem 1rem;
		margin-block-end: 0.6rem;
	}

	.study-name {
		font-size: 0.9375rem;
		font-weight: 600;
		color: var(--ink);
	}

	.step-label {
		font-size: 0.875rem;
		color: var(--muted);
	}

	/* Styled native <progress> following Modern Web Guidance */
	.survey-progress {
		appearance: none;
		display: block;
		inline-size: 100%;
		block-size: 0.5rem;
		border: 0 solid;
		border-radius: 999px;
		overflow: clip;
		background: #e1ded6;
	}

	.survey-progress::-webkit-progress-bar {
		background: transparent;
	}

	.survey-progress::-webkit-progress-value {
		background: var(--accent);
		border-radius: 999px;
		transition: inline-size 0.25s ease;
	}

	.survey-progress::-moz-progress-bar {
		background: var(--accent);
		border-radius: 999px;
		transition: inline-size 0.25s ease;
	}

	.survey-card {
		background: var(--surface);
		border: 1px solid var(--border);
		border-radius: var(--radius);
		padding: clamp(1.5rem, 4vw, 2.5rem);
	}

	h1 {
		font-size: clamp(1.375rem, 2.5vw, 1.65rem);
		font-weight: 650;
		line-height: 1.3;
		letter-spacing: -0.015em;
		color: var(--ink);
		margin: 0 0 0.85rem;
	}

	h1:focus {
		outline: none;
	}

	h2 {
		font-size: 1.125rem;
		font-weight: 600;
		line-height: 1.35;
		color: var(--ink);
		margin: 0 0 0.75rem;
	}

	p {
		margin: 0 0 1rem;
	}

	p:last-child {
		margin-block-end: 0;
	}

	.lead,
	.intro {
		color: var(--muted);
		margin-block-end: 1.35rem;
	}

	.error-banner {
		background: var(--danger-bg);
		border: 1px solid var(--danger-border);
		color: var(--danger);
		border-radius: 6px;
		padding: 0.85rem 1rem;
		margin-block-end: 1.35rem;
		font-weight: 500;
	}

	.error-banner:focus {
		outline: 2px solid var(--danger);
		outline-offset: 2px;
	}

	.stimulus-prompt {
		color: var(--muted);
		font-size: 0.95rem;
		margin-block-end: 1.1rem;
	}

	/* Editorial news article card (Heartland Dispatch / Capitol Wire) */
	.news-article {
		background: #ffffff;
		border: 1px solid #c9c6bd;
		border-radius: 6px;
		padding: clamp(1.25rem, 3.5vw, 2rem);
		margin-block-end: 1.4rem;
	}

	.news-masthead {
		display: flex;
		flex-wrap: wrap;
		justify-content: space-between;
		align-items: baseline;
		gap: 0.5rem 1rem;
		padding-block-end: 0.65rem;
		margin-block-end: 1rem;
		border-block-end: 2px solid #1c1b18;
	}

	.masthead-name {
		font-family: Georgia, 'Times New Roman', serif;
		font-size: 1.25rem;
		font-weight: 700;
		letter-spacing: -0.01em;
		color: #1c1b18;
	}

	.masthead-date {
		font-size: 0.875rem;
		color: var(--muted);
	}

	.article-title {
		font-family: Georgia, 'Times New Roman', serif;
		font-size: clamp(1.375rem, 3vw, 1.75rem);
		font-weight: 700;
		line-height: 1.22;
		letter-spacing: -0.015em;
		color: #141311;
		margin: 0 0 0.5rem;
	}

	.article-byline {
		font-size: 0.9rem;
		font-weight: 600;
		color: #3d3b36;
		margin: 0 0 1.1rem;
	}

	.editorial-figure,
	.pangram-figure {
		margin: 0 0 1.2rem;
	}

	.editorial-img {
		display: block;
		inline-size: 100%;
		block-size: auto;
		border-radius: 4px;
		border: 1px solid #d5d2c9;
	}

	.pangram-img {
		display: block;
		inline-size: 100%;
		block-size: auto;
		border-radius: 6px;
		border: 1px solid #cfd5dd;
	}

	.editorial-caption {
		font-size: 0.85rem;
		line-height: 1.45;
		color: var(--muted);
		margin-block-start: 0.45rem;
	}

	.article-body {
		font-family: Georgia, 'Times New Roman', serif;
		font-size: 1.03rem;
		line-height: 1.65;
		color: #1f1e1b;
		margin: 0 0 1rem;
	}

	.article-body:last-child {
		margin-block-end: 0;
	}

	/* Official congressional letterhead */
	.letterhead-card {
		background: #fcfbf8;
		border: 1px solid #bab6aa;
		border-radius: 4px;
		padding: clamp(1.5rem, 4vw, 2.25rem);
		margin-block-end: 1.4rem;
		font-family: Georgia, 'Palatino Linotype', 'Times New Roman', serif;
		color: #1d1c1a;
	}

	.letterhead-top {
		text-align: center;
		padding-block-end: 1rem;
		margin-block-end: 1.25rem;
		border-block-end: 1px solid #b5beca;
	}

	.capitol-seal {
		display: block;
		inline-size: 4.5rem;
		block-size: 4.5rem;
		margin: 0 auto 0.55rem;
		object-fit: contain;
	}

	.capitol-seal-sm {
		inline-size: 3.25rem;
		block-size: 3.25rem;
		object-fit: contain;
		flex-shrink: 0;
	}

	.letterhead-org {
		font-size: 1rem;
		font-weight: 700;
		color: #1a2f4b;
		margin: 0 0 0.1rem;
	}

	.letterhead-chamber {
		font-size: 0.9375rem;
		color: #1a2f4b;
		margin: 0 0 0.15rem;
	}

	.letterhead-office {
		font-size: 0.875rem;
		color: var(--muted);
		margin: 0;
	}

	.letterhead-body {
		font-size: 1rem;
		line-height: 1.68;
	}

	.letter-date {
		font-size: 0.925rem;
		color: var(--muted);
		margin-block-end: 1rem;
	}

	.letter-signoff {
		margin-block-start: 1.35rem;
	}

	.letter-signoff p {
		margin-block-end: 0.25rem;
	}

	.signature-svg {
		display: block;
		inline-size: 11rem;
		block-size: 2.4rem;
		margin: 0.2rem 0 0.15rem;
	}

	.letter-signer {
		font-weight: 700;
		color: #1c1b18;
	}

	.letter-signer-title {
		font-size: 0.9rem;
		color: var(--muted);
	}

	/* Congress.gov / GPO bill style excerpt */
	.gpo-bill-card {
		background: #fdfcfa;
		border: 1px solid #b5b2a8;
		border-radius: 4px;
		padding: clamp(1.35rem, 3.5vw, 2.15rem);
		margin-block-end: 1.4rem;
		font-family: Georgia, 'Times New Roman', serif;
		color: #171614;
	}

	.gpo-header {
		text-align: center;
		margin-block-end: 1.15rem;
	}

	.gpo-congress {
		font-size: 0.9rem;
		color: var(--muted);
		margin: 0 0 0.35rem;
	}

	.gpo-number {
		font-size: 1.35rem;
		font-weight: 700;
		letter-spacing: 0.04em;
		margin: 0 0 0.55rem;
	}

	.gpo-desc {
		font-size: 0.95rem;
		max-inline-size: 30rem;
		margin: 0 auto 0.8rem;
		line-height: 1.5;
	}

	.gpo-double-rule {
		border: 0;
		border-block-start: 3px double #44423d;
		margin: 0 0 0.75rem;
	}

	.gpo-short-title {
		font-size: 1.05rem;
		font-weight: 700;
		margin: 0;
	}

	.gpo-lines {
		list-style: none;
		margin: 0;
		padding: 0;
		font-size: 0.98rem;
		line-height: 1.75;
	}

	.gpo-lines li {
		display: grid;
		grid-template-columns: 2rem minmax(0, 1fr);
		gap: 0.75rem;
		align-items: baseline;
	}

	.gpo-lines li.gpo-spacer {
		margin-block-start: 0.7rem;
	}

	.gpo-line-num {
		font-size: 0.85rem;
		color: #6b6860;
		text-align: end;
		user-select: none;
	}

	/* Official U.S. Senate press release card */
	.press-release-card {
		background: #fcfbf8;
		border: 1px solid #bab6aa;
		border-radius: 6px;
		padding: clamp(1.35rem, 3.5vw, 2.1rem);
		margin-block-end: 1.5rem;
	}

	.pr-header {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.85rem;
		padding-block-end: 0.9rem;
		margin-block-end: 1rem;
		border-block-end: 1px solid #c5cbd4;
	}

	.pr-header-text {
		flex: 1 1 12rem;
	}

	.pr-chamber {
		font-family: Georgia, 'Times New Roman', serif;
		font-size: 1.05rem;
		font-weight: 700;
		color: #1a2f4b;
		margin: 0;
	}

	.pr-office {
		font-size: 0.9rem;
		color: var(--muted);
		margin: 0.1rem 0 0;
	}

	.pr-meta {
		font-size: 0.875rem;
		color: var(--muted);
		margin: 0 0 0.5rem;
	}

	.pr-title {
		font-family: Georgia, 'Times New Roman', serif;
		font-size: clamp(1.25rem, 2.6vw, 1.55rem);
		font-weight: 700;
		line-height: 1.28;
		color: #161513;
		margin: 0 0 1.05rem;
	}

	.pr-body {
		font-family: Georgia, 'Times New Roman', serif;
		font-size: 1.02rem;
		line-height: 1.66;
		color: #1f1e1b;
	}

	/* Pull-quote denial block (uniform hairline border, no left lip) */
	.pull-quote {
		margin: 1.25rem 0;
		padding: 1.1rem 1.25rem;
		background: #f5f4f0;
		border: 1px solid #c9c6bd;
		border-radius: 6px;
		font-family: Georgia, 'Times New Roman', serif;
		font-size: 1.02rem;
		line-height: 1.58;
		color: #1c1b18;
	}

	.pull-quote p {
		margin: 0 0 0.5rem;
	}

	.pull-quote footer {
		font-family:
			-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
		font-size: 0.875rem;
		font-weight: 600;
		color: var(--muted);
	}

	.statement-reference {
		margin-block-start: 1.25rem;
		padding: 1rem 1.15rem;
		background: #f8f7f4;
		border: 1px solid var(--border);
		border-radius: 6px;
		font-size: 0.94rem;
		color: #2f2d29;
	}

	.statement-ref-label {
		font-size: 0.875rem;
		font-weight: 600;
		color: var(--muted);
		margin: 0 0 0.55rem;
	}

	/* Opposing-party social media card */
	.social-card {
		background: #ffffff;
		border: 1px solid #cfd5dd;
		border-radius: 12px;
		padding: 1.15rem 1.25rem;
		margin-block-end: 1.1rem;
	}

	.social-header {
		display: flex;
		align-items: center;
		gap: 0.75rem;
		margin-block-end: 0.75rem;
	}

	.social-avatar {
		inline-size: 2.75rem;
		block-size: 2.75rem;
		border-radius: 999px;
		display: flex;
		align-items: center;
		justify-content: center;
		font-weight: 700;
		font-size: 1.1rem;
		color: #ffffff;
		flex-shrink: 0;
	}

	.avatar-rep {
		background: #8c2d2d;
	}

	.avatar-dem {
		background: #1d4e6f;
	}

	.social-author {
		min-inline-size: 0;
	}

	.social-name {
		font-weight: 700;
		font-size: 0.98rem;
		color: #111827;
		line-height: 1.25;
		margin: 0;
	}

	.social-handle {
		font-size: 0.875rem;
		color: #536471;
		margin: 0.1rem 0 0;
		display: flex;
		flex-wrap: wrap;
		gap: 0.5rem;
	}

	.social-time {
		color: #6b7280;
	}

	.social-body {
		font-size: 1.03rem;
		line-height: 1.5;
		color: #0f1419;
		margin: 0 0 0.85rem;
	}

	.social-media-wrap {
		margin: 0 0 0.8rem;
	}

	.social-metrics {
		display: flex;
		flex-wrap: wrap;
		gap: 0.5rem 1.35rem;
		padding-block-start: 0.65rem;
		border-block-start: 1px solid #e5e7eb;
		font-size: 0.85rem;
		color: #536471;
	}

	.social-ref-card {
		display: flex;
		gap: 1rem;
		align-items: flex-start;
		background: #f8f7f4;
		border: 1px solid var(--border);
		border-radius: 6px;
		padding: 1rem 1.1rem;
		margin-block-end: 1.5rem;
	}

	.social-ref-thumb {
		inline-size: 6rem;
		block-size: 4.5rem;
		object-fit: cover;
		border-radius: 4px;
		border: 1px solid var(--border);
		flex-shrink: 0;
	}

	.social-ref-body {
		font-size: 0.92rem;
		line-height: 1.55;
		color: #2f2d29;
		min-inline-size: 0;
	}

	.social-ref-body p:last-child {
		margin-block-end: 0;
	}

	.info-box,
	.debrief-box,
	.score-box {
		background: var(--surface-soft);
		border: 1px solid var(--border);
		border-radius: 6px;
		padding: 1.1rem 1.25rem;
		margin-block-end: 1.35rem;
	}

	.doc-disclosure-box {
		margin-block-start: 1.15rem;
		padding: 0.9rem 1.05rem;
		background: #eef2f6;
		border: 1px solid #b8c5d4;
		border-radius: 6px;
		color: var(--ink);
		font-size: 0.9375rem;
	}

	.doc-disclosure-box p {
		margin: 0;
	}

	.party-pill {
		display: inline-flex;
		align-items: center;
		padding: 0.25rem 0.7rem;
		border-radius: 999px;
		font-weight: 600;
		font-size: 0.875rem;
		line-height: 1.25;
		color: #ffffff;
	}

	.party-dem {
		background: #1d4e6f;
	}

	.party-rep {
		background: #8c2d2d;
	}

	.section-divider {
		border: 0;
		border-block-start: 1px solid var(--border);
		margin-block: 1.75rem;
	}

	.section-heading {
		font-size: 1.25rem;
		font-weight: 650;
		line-height: 1.3;
		color: var(--ink);
		margin: 0 0 0.75rem;
	}

	.manip-intro {
		margin-block-end: 1.15rem;
	}

	.consent-row {
		display: flex;
		align-items: flex-start;
		gap: 0.75rem;
		padding: 1rem;
		border: 1px solid var(--border);
		border-radius: 6px;
		margin-block-end: 1.5rem;
		cursor: pointer;
	}

	.consent-row input[type='checkbox'] {
		inline-size: 1.25rem;
		block-size: 1.25rem;
		margin-block-start: 0.2rem;
		flex-shrink: 0;
	}

	.consent-row label {
		cursor: pointer;
	}

	.question-box {
		border: 0;
		padding: 0;
		margin: 0 0 1.65rem;
	}

	.question-box.compact {
		margin-block-end: 1rem;
	}

	.question-box.sub-box {
		background: var(--surface-soft);
		border: 1px solid var(--border);
		border-radius: 6px;
		padding: 1rem 1.15rem;
	}

	.question-box.error-box,
	.consent-row.field-error {
		background: var(--danger-bg);
		border: 1px solid var(--danger-border);
		border-radius: 6px;
		padding: 0.9rem 1rem;
	}

	.question-fieldset {
		border: 0;
		margin: 0;
		padding: 0;
		min-inline-size: 0;
	}

	.visually-hidden {
		position: absolute;
		clip-path: inset(50%);
		overflow: hidden;
		inline-size: 1px;
		block-size: 1px;
		margin: -1px;
		padding: 0;
		border: 0;
		white-space: nowrap;
	}

	legend,
	.slider-label,
	.textarea-label {
		display: block;
		font-weight: 600;
		color: var(--ink);
		margin-block-end: 0.75rem;
		line-height: 1.45;
		padding: 0;
	}

	.radio-stack {
		display: flex;
		flex-direction: column;
		gap: 0.5rem;
	}

	.radio-row {
		display: flex;
		align-items: flex-start;
		gap: 0.75rem;
		min-block-size: 48px;
		padding: 0.7rem 0.95rem;
		border: 1px solid var(--border);
		border-radius: 6px;
		background: var(--surface);
		cursor: pointer;
		transition:
			border-color 0.15s ease,
			background-color 0.15s ease;
	}

	.radio-row:hover {
		border-color: var(--border-strong);
		background: #faf9f6;
	}

	.radio-row:has(input:checked) {
		border-color: var(--accent);
		background: var(--surface-tint);
	}

	.radio-row input[type='radio'] {
		inline-size: 1.15rem;
		block-size: 1.15rem;
		margin-block-start: 0.22rem;
		flex-shrink: 0;
	}

	.radio-inline {
		display: flex;
		flex-wrap: wrap;
		gap: 0.6rem;
	}

	.radio-pill {
		display: inline-flex;
		align-items: center;
		gap: 0.55rem;
		min-block-size: 48px;
		padding: 0.6rem 1rem;
		border: 1px solid var(--border);
		border-radius: 6px;
		background: var(--surface);
		cursor: pointer;
		flex: 1 1 10rem;
	}

	.radio-pill:has(input:checked) {
		border-color: var(--accent);
		background: var(--surface-tint);
	}

	.scale-endpoints {
		display: flex;
		justify-content: space-between;
		gap: 0.75rem;
		font-size: 0.875rem;
		color: var(--muted);
		margin-block-end: 0.5rem;
	}

	.scale-endpoints-3 {
		display: grid;
		grid-template-columns: repeat(3, minmax(0, 1fr));
		align-items: end;
	}

	.endpoint-mid {
		text-align: center;
	}

	.endpoint-high {
		text-align: end;
	}

	.likert-grid {
		display: grid;
		grid-template-columns: repeat(7, minmax(0, 1fr));
		gap: 0.4rem;
	}

	.likert-cell {
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		gap: 0.35rem;
		min-block-size: 56px;
		padding: 0.5rem 0.25rem;
		border: 1px solid var(--border);
		border-radius: 6px;
		background: var(--surface);
		cursor: pointer;
		font-weight: 500;
	}

	.likert-cell:hover {
		border-color: var(--border-strong);
		background: #faf9f6;
	}

	.likert-cell:has(input:checked) {
		border-color: var(--accent);
		background: var(--surface-tint);
		color: var(--accent);
		font-weight: 650;
	}

	.likert-cell input[type='radio'] {
		inline-size: 1.1rem;
		block-size: 1.1rem;
		margin: 0;
	}

	.slider-group {
		margin-block: 1.5rem 1.75rem;
	}

	.field-hint {
		font-size: 0.9rem;
		color: var(--muted);
		margin-block: -0.35rem 0.85rem;
	}

	.slider-readout {
		font-weight: 650;
		color: var(--accent);
		margin-block-end: 0.4rem;
	}

	.slider-prompt {
		font-weight: 500;
		color: var(--muted);
	}

	/* Styled native range slider following Modern Web Guidance */
	input[type='range'] {
		--slider-track-size: 0.5rem;
		--slider-thumb-size: 1.4rem;
		--slider-track-radius: 999px;
		--slider-thumb-radius: 50%;
		--slider-track-color: #87837a;
		--slider-fill-color: var(--accent);
		--slider-thumb-color: var(--accent);
		--slider-direction: to right;
		--slider-progress: calc(
			progress(var(--control-value), var(--attr-min), var(--attr-max)) * 100%
		);

		appearance: none;
		inline-size: 100%;
		block-size: 3rem;
		margin: 0;
		padding: 0;
		border: 0;
		background: transparent;
		cursor: pointer;
	}

	input[type='range']:dir(rtl) {
		--slider-direction: to left;
	}

	input[type='range'].slider-untouched {
		--slider-fill-color: #87837a;
		--slider-thumb-color: #66635b;
	}

	@supports not (opacity: progress(1, 0, 100)) {
		input[type='range'] {
			--slider-progress: calc(
				(var(--control-value) - var(--attr-min)) / (var(--attr-max) - var(--attr-min)) * 100%
			);
		}
	}

	input[type='range']::-webkit-slider-runnable-track {
		block-size: var(--slider-track-size);
		border: 0;
		border-radius: var(--slider-track-radius);
		background: linear-gradient(
			var(--slider-direction),
			var(--slider-fill-color) var(--slider-progress),
			var(--slider-track-color) var(--slider-progress)
		);
	}

	input[type='range']::-webkit-slider-thumb {
		-webkit-appearance: none;
		appearance: none;
		inline-size: var(--slider-thumb-size);
		block-size: var(--slider-thumb-size);
		margin-block-start: calc((var(--slider-track-size) - var(--slider-thumb-size)) / 2);
		border: 2px solid #ffffff;
		border-radius: var(--slider-thumb-radius);
		background: var(--slider-thumb-color);
		box-shadow: 0 1px 3px rgb(0 0 0 / 0.25);
	}

	input[type='range']::-moz-range-track {
		block-size: var(--slider-track-size);
		border: 0;
		border-radius: var(--slider-track-radius);
		background: var(--slider-track-color);
	}

	input[type='range']::-moz-range-progress {
		block-size: var(--slider-track-size);
		border-radius: var(--slider-track-radius);
		background: var(--slider-fill-color);
	}

	input[type='range']::-moz-range-thumb {
		inline-size: var(--slider-thumb-size);
		block-size: var(--slider-thumb-size);
		border: 2px solid #ffffff;
		border-radius: var(--slider-thumb-radius);
		background: var(--slider-thumb-color);
		box-shadow: 0 1px 3px rgb(0 0 0 / 0.25);
	}

	input[type='range']:focus-visible {
		outline: 2px solid var(--accent);
		outline-offset: 4px;
	}

	.quiz-card {
		border: 1px solid var(--border);
		border-radius: 6px;
		padding: 1.25rem;
		margin-block-end: 1.35rem;
		background: #fcfbf9;
	}

	.quiz-context {
		font-size: 0.9rem;
		font-weight: 600;
		color: var(--muted);
		margin-block-end: 0.55rem;
	}

	.quiz-quote {
		margin: 0 0 1rem;
		padding: 0.95rem 1.1rem;
		background: var(--surface);
		border: 1px solid var(--border);
		border-radius: 6px;
		color: var(--ink);
	}

	textarea {
		inline-size: 100%;
		font: inherit;
		font-size: max(1rem, 1em);
		padding: 0.75rem 0.9rem;
		border: 1px solid var(--border-strong);
		border-radius: 6px;
		background: var(--surface);
		color: var(--ink);
		resize: vertical;
	}

	textarea:focus-visible,
	button:focus-visible,
	input:focus-visible,
	select:focus-visible {
		outline: 2px solid var(--accent);
		outline-offset: 2px;
	}

	.actions {
		display: flex;
		justify-content: flex-end;
		gap: 0.75rem;
		margin-block-start: 1.75rem;
		padding-block-start: 1.25rem;
		border-block-start: 1px solid var(--border);
	}

	.btn-primary,
	.btn-secondary {
		font: inherit;
		font-weight: 600;
		min-block-size: 48px;
		padding: 0.7rem 1.5rem;
		border-radius: 6px;
		cursor: pointer;
		transition: background-color 0.15s ease;
	}

	.btn-primary {
		background: var(--accent);
		color: var(--accent-ink);
		border: 1px solid var(--accent);
	}

	.btn-primary:hover:not(:disabled) {
		background: var(--accent-hover);
	}

	.btn-primary:disabled {
		opacity: 0.65;
		cursor: wait;
	}

	.btn-secondary {
		background: var(--surface);
		color: var(--ink);
		border: 1px solid var(--border-strong);
	}

	.btn-secondary:hover {
		background: var(--surface-soft);
	}

	.status-box {
		margin-block-end: 1.25rem;
		color: var(--muted);
	}

	.score-item {
		padding-block: 0.75rem;
		border-block-start: 1px solid var(--border);
	}

	.score-item:first-of-type {
		border-block-start: 0;
		padding-block-start: 0.25rem;
	}

	.score-title {
		margin-block-end: 0.25rem;
	}

	.score-detail {
		font-size: 0.925rem;
		color: var(--muted);
		margin: 0;
	}

	.completion-code {
		margin-block-start: 0.85rem;
		padding: 0.65rem 0.9rem;
		background: var(--surface);
		border: 1px solid var(--border);
		border-radius: 6px;
	}

	.export-row {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.75rem;
		margin-block-start: 1.25rem;
	}

	.storage-tag {
		font-size: 0.875rem;
		color: var(--muted);
	}

	@media (max-width: 560px) {
		.survey-container {
			padding: 1rem 0.75rem 0;
		}

		.social-ref-card {
			flex-direction: column;
		}

		.social-ref-thumb {
			inline-size: 100%;
			block-size: auto;
		}

		.likert-grid {
			gap: 0.25rem;
		}

		.likert-cell {
			min-block-size: 52px;
			font-size: 0.9rem;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.survey-progress::-webkit-progress-value,
		.survey-progress::-moz-progress-bar,
		.radio-row,
		.btn-primary {
			transition: none;
		}
	}
</style>
