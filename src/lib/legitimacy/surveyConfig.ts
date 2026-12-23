export type Exp1Domain = 'constituent_reply' | 'policy_bill';

export type Exp1Drafter =
	| 'politician'
	| 'staffer'
	| 'lobbyist'
	| 'civil_servant'
	| 'ai_human_review'
	| 'ai_autonomous';

export type Exp2Source =
	| 'control'
	| 'self_disclosure'
	| 'pangram_independent'
	| 'pangram_partisan_attack'
	| 'pangram_denied';

export type PartyCode = 'Democratic' | 'Republican';
export type Exp2PartyMatch = 'copartisan' | 'outpartisan' | 'independent_baseline';

export interface RandomAssignment {
	response_id: string;
	exp1_domain: Exp1Domain;
	exp1_drafter: Exp1Drafter;
	exp2_party_target: 'copartisan' | 'outpartisan';
	exp2_fallback_party: PartyCode;
	exp2_source: Exp2Source;
	exp3_order: string[];
	exp1_order_arm: 'exp1_first';
}

export interface OptionItem {
	value: string;
	label: string;
	hint?: string;
}

export interface QuizExcerpt {
	id: string;
	context: string;
	text: string;
	ground_truth: 'human' | 'ai';
	note: string;
}

export const EXP1_DOMAINS: Record<
	Exp1Domain,
	{
		noun: string;
		nounCap: string;
		accountabilityTarget: string;
		headline: string;
		setup: string;
		excerptHeader: string;
		excerptBody: string[];
	}
> = {
	constituent_reply: {
		noun: 'reply',
		nounCap: 'Reply',
		accountabilityTarget: 'commitment',
		headline: 'A member of Congress replies to a constituent',
		setup:
			'Last month, a resident in Representative Daniel Miller’s district wrote to his congressional office about rising electric bills and summer power outages. Representative Miller’s office sent back the following official letter:',
		excerptHeader: 'Office of Representative Daniel Miller',
		excerptBody: [
			'Thank you for writing to share how higher electric bills and recent outages have affected your household. Reliable, affordable power is a basic expectation for families across our district, and I hear this concern at nearly every town hall I hold.',
			'This session, I am working with colleagues on the Energy Committee to require clearer utility rate notices and fund local grid upgrades that prevent summer blackouts. My office will keep tracking this issue closely and share updates as the committee moves forward.'
		]
	},
	policy_bill: {
		noun: 'bill',
		nounCap: 'Bill',
		accountabilityTarget: 'law',
		headline: 'A member of Congress introduces a federal bill',
		setup:
			'Last month, Representative Daniel Miller introduced the Local Grid Reliability and Ratepayer Protection Act, a 14-page federal bill aimed at reducing summer power outages and limiting sudden electric rate hikes. Below is an excerpt from the bill text:',
		excerptHeader: 'H.R. 4812, Local Grid Reliability and Ratepayer Protection Act',
		excerptBody: [
			'Section 102. Regional electric utilities serving more than 100,000 residential customers shall publish quarterly reliability benchmarks, including average outage duration by county, and submit an annual grid hardening plan to the Federal Energy Regulatory Commission.',
			'Section 103. A utility may not pass emergency wholesale power surcharges greater than 5 percent onto residential ratepayers without 30 days of public notice and a documented review of preventive maintenance spending.'
		]
	}
};

export const EXP1_DRAFTER_TEXT: Record<
	Exp1Drafter,
	Record<Exp1Domain, { disclosure: string; shortLabel: string }>
> = {
	politician: {
		constituent_reply: {
			disclosure: 'Representative Miller wrote this letter himself from start to finish.',
			shortLabel: 'Representative Miller himself'
		},
		policy_bill: {
			disclosure: 'Representative Miller wrote the legislative text of this bill himself.',
			shortLabel: 'Representative Miller himself'
		}
	},
	staffer: {
		constituent_reply: {
			disclosure:
				'A 25-year-old staffer in Representative Miller’s office drafted this letter, and Representative Miller reviewed and approved it before it was sent.',
			shortLabel: 'A junior staffer in the office (with Representative Miller’s approval)'
		},
		policy_bill: {
			disclosure:
				'A 25-year-old legislative staffer in Representative Miller’s office drafted the bill text, and Representative Miller reviewed and approved it before introducing it.',
			shortLabel: 'A junior staffer in the office (with Representative Miller’s approval)'
		}
	},
	lobbyist: {
		constituent_reply: {
			disclosure:
				'An outside industry lobbying group that works on energy policy drafted this letter, and Representative Miller reviewed and approved it before it was sent.',
			shortLabel: 'An outside industry lobbying group (with Representative Miller’s approval)'
		},
		policy_bill: {
			disclosure:
				'An outside industry lobbying group that works on energy policy drafted the bill text, and Representative Miller reviewed and approved it before introducing it.',
			shortLabel: 'An outside industry lobbying group (with Representative Miller’s approval)'
		}
	},
	civil_servant: {
		constituent_reply: {
			disclosure:
				'A nonpartisan policy analyst from Congress’s nonpartisan research office drafted this letter, and Representative Miller reviewed and approved it before it was sent.',
			shortLabel: 'A nonpartisan congressional policy analyst (with Representative Miller’s approval)'
		},
		policy_bill: {
			disclosure:
				'A nonpartisan policy analyst from Congress’s nonpartisan legislative drafting office wrote the bill text, and Representative Miller reviewed and approved it before introducing it.',
			shortLabel: 'A nonpartisan congressional policy analyst (with Representative Miller’s approval)'
		}
	},
	ai_human_review: {
		constituent_reply: {
			disclosure:
				'Representative Miller’s office used an artificial intelligence (AI) writing tool to draft this letter, and Representative Miller reviewed and approved it before it was sent.',
			shortLabel: 'An AI writing tool (with Representative Miller’s review and approval)'
		},
		policy_bill: {
			disclosure:
				'Representative Miller’s office used an artificial intelligence (AI) writing tool to draft the bill text, and Representative Miller reviewed and approved it before introducing it.',
			shortLabel: 'An AI writing tool (with Representative Miller’s review and approval)'
		}
	},
	ai_autonomous: {
		constituent_reply: {
			disclosure:
				'Representative Miller’s office used an artificial intelligence (AI) tool to draft and send this letter automatically, without Representative Miller reviewing it first.',
			shortLabel: 'An AI writing tool automatically (without Representative Miller’s review)'
		},
		policy_bill: {
			disclosure:
				'Representative Miller’s office used an artificial intelligence (AI) tool to draft and finalize the bill text automatically, without Representative Miller reviewing it line by line.',
			shortLabel: 'An AI writing tool automatically (without Representative Miller’s review)'
		}
	}
};

export const EXP1_MANIP_OPTIONS: OptionItem[] = [
	{ value: 'politician', label: 'Representative Miller wrote it himself' },
	{ value: 'staffer', label: 'A staffer in his office drafted it and he approved it' },
	{ value: 'lobbyist', label: 'An outside industry lobbying group drafted it and he approved it' },
	{ value: 'civil_servant', label: 'A nonpartisan congressional analyst drafted it and he approved it' },
	{ value: 'ai_human_review', label: 'An AI tool drafted it and he reviewed and approved it' },
	{ value: 'ai_autonomous', label: 'An AI tool drafted and finalized it automatically without his review' }
];

export const EXP1_LIKERT_ITEMS = [
	{
		id: 'exp1_legitimacy',
		text: (noun: string) => `How legitimate is the way this ${noun} was produced?`,
		low: 'Not at all legitimate',
		high: 'Completely legitimate'
	},
	{
		id: 'exp1_representation',
		text: () => 'How well does this process reflect what voters elect representatives to do?',
		low: 'Not at all',
		high: 'Very well'
	},
	{
		id: 'exp1_accountability',
		text: (_noun: string, target: string) =>
			`If something goes wrong with this ${target}, how clearly can Representative Miller be held responsible?`,
		low: 'Not at all clearly',
		high: 'Very clearly'
	},
	{
		id: 'exp1_trust',
		text: () =>
			'How does learning how this was produced affect your trust in Representative Miller’s office?',
		low: 'Much less trust',
		high: 'Much more trust'
	},
	{
		id: 'exp1_effort',
		text: (noun: string) => `How much genuine thought and care went into this ${noun}?`,
		low: 'Very little',
		high: 'A great deal'
	}
];

export const EXP1_TAX_WTP_OPTIONS: OptionItem[] = [
	{ value: '0', label: '$0 per year (I would not pay extra taxes for human drafting)' },
	{ value: '5', label: 'Up to $5 per year' },
	{ value: '15', label: 'Up to $15 per year' },
	{ value: '30', label: 'Up to $30 per year' },
	{ value: '60', label: 'Up to $60 per year' },
	{ value: '100', label: '$100 or more per year' }
];

export const EXP2_STATEMENT = {
	senatorName: 'Senator Patricia Alvarez',
	topic: 'the Rural Hospital and Prescription Drug Cost Stabilization Act',
	excerpt: [
		'Today I voted in favor of the Rural Hospital and Prescription Drug Cost Stabilization Act because families in our state should not have to drive two hours for emergency care or skip prescriptions they need to stay healthy.',
		'This measure strengthens reimbursements for community clinics while capping out-of-pocket costs for widely used generic medications. By pairing targeted hospital grants with clearer drug pricing rules, the bill delivers practical relief without adding red tape for local doctors.'
	]
};

export const QUIZ_EXCERPTS: QuizExcerpt[] = [
	{
		id: 'q_human_1',
		context: 'House floor tribute',
		text: 'Mr. Speaker, I rise today to congratulate Coach Ray Morales of Valley View High School on his 400th career baseball win last Tuesday night. Anyone who has sat on those metal bleachers in April knows Ray spends just as much time fixing the infield chalk lines as he does calling pitches, and our town is lucky to have him.',
		ground_truth: 'human',
		note: 'Specific local details, conversational cadence, and concrete imagery typical of human staff drafts.'
	},
	{
		id: 'q_ai_1',
		context: 'Senate press release',
		text: 'Today marks a pivotal milestone in our shared commitment to fostering resilient communities and empowering working families. By bridging critical infrastructure gaps and championing forward-looking investments, this comprehensive initiative not only addresses immediate economic challenges but also lays a lasting foundation for sustainable growth across every corner of our state.',
		ground_truth: 'ai',
		note: 'Classic LLM phrasing: high-level abstractions, "not only X but also Y" framing, and "pivotal milestone / fostering / championing" vocabulary.'
	},
	{
		id: 'q_human_2',
		context: 'Committee hearing opening statement',
		text: 'We held this same hearing two years ago and got three binders of promises from the agency. Since then, small bridge projects in my district are still waiting fourteen months for a single environmental sign-off. Before we talk about new grant programs, I want a plain answer on why the backlog got worse, not better.',
		ground_truth: 'human',
		note: 'Sharp, direct, concrete institutional complaint with plain verbs and specific numbers.'
	},
	{
		id: 'q_ai_2',
		context: 'Constituent newsletter update',
		text: 'Navigating the complexities of modern healthcare requires thoughtful collaboration and unwavering dedication to the people we serve. Together, we can harness innovative solutions to elevate care standards, safeguard vulnerable populations, and build a healthier, more equitable future for generations to come.',
		ground_truth: 'ai',
		note: 'Smooth, generic cadence with signature LLM lexical choices ("navigating the complexities", "unwavering dedication", "harness innovative solutions").'
	}
];

export const AGE_OPTIONS: OptionItem[] = [
	{ value: '18-29', label: '18 to 29' },
	{ value: '30-44', label: '30 to 44' },
	{ value: '45-59', label: '45 to 59' },
	{ value: '60+', label: '60 or older' }
];

export const GENDER_OPTIONS: OptionItem[] = [
	{ value: 'woman', label: 'Woman' },
	{ value: 'man', label: 'Man' },
	{ value: 'nonbinary_other', label: 'Non-binary or another gender' },
	{ value: 'prefer_not', label: 'Prefer not to say' }
];

export const EDUCATION_OPTIONS: OptionItem[] = [
	{ value: 'hs_or_less', label: 'High school diploma or less' },
	{ value: 'some_college', label: 'Some college or associate degree' },
	{ value: 'bachelors', label: 'Bachelor’s degree' },
	{ value: 'graduate', label: 'Graduate or professional degree' }
];

export const PID_BASE_OPTIONS: OptionItem[] = [
	{ value: 'Democrat', label: 'Democrat' },
	{ value: 'Republican', label: 'Republican' },
	{ value: 'Independent', label: 'Independent' },
	{ value: 'Other', label: 'Something else' }
];

export const INTEREST_OPTIONS: OptionItem[] = [
	{ value: '4', label: 'Most of the time' },
	{ value: '3', label: 'Some of the time' },
	{ value: '2', label: 'Only now and then' },
	{ value: '1', label: 'Hardly at all' }
];

export const AI_USE_OPTIONS: OptionItem[] = [
	{ value: 'never', label: 'Never' },
	{ value: 'few_year', label: 'A few times a year' },
	{ value: 'monthly', label: 'About once a month' },
	{ value: 'weekly', label: 'A few times a week' },
	{ value: 'daily', label: 'Every day' }
];

function randomInt(max: number): number {
	if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
		const arr = new Uint32Array(1);
		crypto.getRandomValues(arr);
		return arr[0] % max;
	}
	return Math.floor(Math.random() * max);
}

function pickOne<T>(items: readonly T[]): T {
	return items[randomInt(items.length)];
}

function shuffle<T>(items: readonly T[]): T[] {
	const copy = [...items];
	for (let i = copy.length - 1; i > 0; i--) {
		const j = randomInt(i + 1);
		[copy[i], copy[j]] = [copy[j], copy[i]];
	}
	return copy;
}

export function createUuid(): string {
	if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
		return crypto.randomUUID();
	}
	return `resp-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

/**
 * Generates independent (orthogonal) random assignments for Experiment 1,
 * Experiment 2, and the Experiment 3 quiz item order.
 */
export function generateAssignment(): RandomAssignment {
	const domains: Exp1Domain[] = ['constituent_reply', 'policy_bill'];
	const drafters: Exp1Drafter[] = [
		'politician',
		'staffer',
		'lobbyist',
		'civil_servant',
		'ai_human_review',
		'ai_autonomous'
	];
	const sources: Exp2Source[] = [
		'control',
		'self_disclosure',
		'pangram_independent',
		'pangram_partisan_attack',
		'pangram_denied'
	];
	const partyTargets: Array<'copartisan' | 'outpartisan'> = ['copartisan', 'outpartisan'];
	const fallbackParties: PartyCode[] = ['Democratic', 'Republican'];

	return {
		response_id: createUuid(),
		exp1_domain: pickOne(domains),
		exp1_drafter: pickOne(drafters),
		exp2_party_target: pickOne(partyTargets),
		exp2_fallback_party: pickOne(fallbackParties),
		exp2_source: pickOne(sources),
		exp3_order: shuffle(QUIZ_EXCERPTS.map((q) => q.id)),
		exp1_order_arm: 'exp1_first'
	};
}

export function resolveRespondentPartyLean(
	pidBase: string,
	pidLean: string
): PartyCode | null {
	if (pidBase === 'Democrat') return 'Democratic';
	if (pidBase === 'Republican') return 'Republican';
	if (pidLean === 'Democratic') return 'Democratic';
	if (pidLean === 'Republican') return 'Republican';
	return null;
}

export function computePid7(
	pidBase: string,
	pidStrength: string,
	pidLean: string
): number | null {
	if (pidBase === 'Democrat') {
		return pidStrength === 'strong' ? 1 : 2;
	}
	if (pidBase === 'Republican') {
		return pidStrength === 'strong' ? 7 : 6;
	}
	if (pidLean === 'Democratic') return 3;
	if (pidLean === 'Republican') return 5;
	if (pidLean === 'Neither') return 4;
	return null;
}

export function resolveExp2Party(
	assignment: RandomAssignment,
	pidBase: string,
	pidLean: string
): {
	senatorParty: PartyCode;
	opposingParty: PartyCode;
	matchStatus: Exp2PartyMatch;
} {
	const respParty = resolveRespondentPartyLean(pidBase, pidLean);
	if (!respParty) {
		const senatorParty = assignment.exp2_fallback_party;
		return {
			senatorParty,
			opposingParty: senatorParty === 'Democratic' ? 'Republican' : 'Democratic',
			matchStatus: 'independent_baseline'
		};
	}

	const senatorParty: PartyCode =
		assignment.exp2_party_target === 'copartisan'
			? respParty
			: respParty === 'Democratic'
				? 'Republican'
				: 'Democratic';

	return {
		senatorParty,
		opposingParty: senatorParty === 'Democratic' ? 'Republican' : 'Democratic',
		matchStatus: assignment.exp2_party_target
	};
}

export function flattenPayloadToCsvRow(payload: Record<string, unknown>): string {
	const flat: Record<string, string | number | boolean | null> = {};
	for (const [key, val] of Object.entries(payload)) {
		if (val !== null && typeof val === 'object' && !Array.isArray(val)) {
			for (const [subKey, subVal] of Object.entries(val as Record<string, unknown>)) {
				flat[`${key}_${subKey}`] =
					subVal === null || subVal === undefined
						? ''
						: typeof subVal === 'object'
							? JSON.stringify(subVal)
							: (subVal as string | number | boolean);
			}
		} else if (Array.isArray(val)) {
			flat[key] = val.join('|');
		} else {
			flat[key] = (val as string | number | boolean | null) ?? '';
		}
	}

	const headers = Object.keys(flat);
	const escapeCell = (v: unknown) => {
		const str = v === null || v === undefined ? '' : String(v);
		if (/[",\n\r]/.test(str)) {
			return `"${str.replace(/"/g, '""')}"`;
		}
		return str;
	};
	return `${headers.map(escapeCell).join(',')}\n${headers.map((h) => escapeCell(flat[h])).join(',')}\n`;
}
