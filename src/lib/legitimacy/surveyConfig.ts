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
	exp1_manip_order: string[];
	exp2_party_target: 'copartisan' | 'outpartisan';
	exp2_fallback_party: PartyCode;
	exp2_source: Exp2Source;
	exp2_audit_dem_first: boolean;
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
		articleHeadline: string;
		articleLead: string;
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
		articleHeadline: 'Miller pledges action on summer outages and rising electric bills',
		articleLead:
			'Following a wave of summer blackouts and higher household utility bills, a constituent wrote to Representative Daniel Miller’s office asking what Congress plans to do. His office sent back a formal reply outlining his work on the Energy Committee.',
		setup:
			'Last month, a resident wrote to Representative Daniel Miller’s office about rising electric bills and summer power outages. His office sent back this official letter:',
		excerptHeader: 'Office of Representative Daniel Miller',
		excerptBody: [
			'Thank you for writing about higher electric bills and summer outages. Families in our district deserve power they can count on at a fair price, and I hear about this at almost every town hall.',
			'This year, I am working on the Energy Committee to make utility bills clearer and fund grid upgrades that stop blackouts. My office will share updates as the bill moves forward.'
		]
	},
	policy_bill: {
		noun: 'bill',
		nounCap: 'Bill',
		accountabilityTarget: 'bill',
		headline: 'A member of Congress introduces a federal bill',
		articleHeadline: 'Miller introduces bill to cap emergency electric rate hikes',
		articleLead:
			'Following a wave of summer blackouts and higher household utility bills, Representative Daniel Miller introduced the Local Grid Reliability Act (H.R. 4812). The bill targets regional power utilities serving large residential areas.',
		setup:
			'Last month, Representative Daniel Miller introduced the Local Grid Reliability Act, a federal bill to cut summer power outages and limit sudden rate hikes. Here is a short excerpt:',
		excerptHeader: 'H.R. 4812, Local Grid Reliability Act',
		excerptBody: [
			'Section 102. Large electric utilities must post county-level outage reports four times a year and file an annual plan to upgrade their local power grid.',
			'Section 103. A utility may not add an emergency rate hike above 5 percent to home bills without 30 days of public notice and a review of past upkeep spending.'
		]
	}
};

export const EXP1_DRAFTER_TEXT: Record<
	Exp1Drafter,
	Record<
		Exp1Domain,
		{
			disclosure: string;
			shortLabel: string;
			headline: string;
			whoValue: string;
			reviewValue: string;
		}
	>
> = {
	politician: {
		constituent_reply: {
			disclosure: 'Representative Daniel Miller wrote this letter himself from start to finish.',
			shortLabel: 'Rep. Miller himself',
			headline: 'Rep. Miller wrote this constituent letter himself',
			whoValue: 'Rep. Daniel Miller himself',
			reviewValue: 'Written directly by Rep. Miller'
		},
		policy_bill: {
			disclosure:
				'Representative Daniel Miller wrote the text of this bill himself from start to finish.',
			shortLabel: 'Rep. Miller himself',
			headline: 'Rep. Miller wrote this federal bill himself',
			whoValue: 'Rep. Daniel Miller himself',
			reviewValue: 'Written directly by Rep. Miller'
		}
	},
	staffer: {
		constituent_reply: {
			disclosure:
				'A staffer on Rep. Miller’s personal office team drafted this letter, and Rep. Miller reviewed and approved it before it was sent.',
			shortLabel: 'A staffer on Rep. Miller’s personal office team (with his review)',
			headline: 'A staffer on Miller’s team drafted this letter',
			whoValue: 'Staffer on Miller’s office team',
			reviewValue: 'Yes, reviewed and approved by Rep. Miller'
		},
		policy_bill: {
			disclosure:
				'A legislative staffer on Rep. Miller’s personal office team drafted this bill, and Rep. Miller reviewed and approved it before it was introduced.',
			shortLabel: 'A staffer on Rep. Miller’s personal office team (with his review)',
			headline: 'A staffer on Miller’s team drafted this bill',
			whoValue: 'Staffer on Miller’s office team',
			reviewValue: 'Yes, reviewed and approved by Rep. Miller'
		}
	},
	lobbyist: {
		constituent_reply: {
			disclosure:
				'An outside energy industry lobbying group drafted this letter, and Rep. Miller reviewed and approved it before it was sent.',
			shortLabel: 'An energy industry lobbying group (with his review)',
			headline: 'An energy industry lobbyist drafted Rep. Miller’s letter',
			whoValue: 'Energy industry lobbying group',
			reviewValue: 'Yes, reviewed and approved by Rep. Miller'
		},
		policy_bill: {
			disclosure:
				'An outside energy industry lobbying group drafted this bill, and Rep. Miller reviewed and approved it before it was introduced.',
			shortLabel: 'An energy industry lobbying group (with his review)',
			headline: 'Rep. Miller’s bill was drafted by an energy lobbyist',
			whoValue: 'Energy industry lobbying group',
			reviewValue: 'Yes, reviewed and approved by Rep. Miller'
		}
	},
	civil_servant: {
		constituent_reply: {
			disclosure:
				'A nonpartisan career government specialist (from Congress’s nonpartisan drafting office, serving both parties) drafted this letter, and Rep. Miller reviewed and approved it before it was sent.',
			shortLabel:
				'A nonpartisan career government specialist serving both parties (with his review)',
			headline: 'A nonpartisan career government specialist drafted this letter',
			whoValue: 'Nonpartisan career congressional specialist',
			reviewValue: 'Yes, reviewed and approved by Rep. Miller'
		},
		policy_bill: {
			disclosure:
				'A nonpartisan career government specialist (from Congress’s nonpartisan drafting office, serving both parties) drafted this bill, and Rep. Miller reviewed and approved it before it was introduced.',
			shortLabel:
				'A nonpartisan career government specialist serving both parties (with his review)',
			headline: 'A nonpartisan career government specialist drafted this bill',
			whoValue: 'Nonpartisan career congressional specialist',
			reviewValue: 'Yes, reviewed and approved by Rep. Miller'
		}
	},
	ai_human_review: {
		constituent_reply: {
			disclosure:
				'An artificial intelligence (AI) writing tool drafted this letter, and Rep. Miller reviewed and approved it before it was sent.',
			shortLabel: 'An AI writing tool (reviewed and approved by Rep. Miller)',
			headline: 'AI drafted Rep. Miller’s letter with his review',
			whoValue: 'AI writing tool (with Miller’s review)',
			reviewValue: 'Yes, reviewed and approved by Rep. Miller'
		},
		policy_bill: {
			disclosure:
				'An artificial intelligence (AI) writing tool drafted this bill, and Rep. Miller reviewed and approved it before it was introduced.',
			shortLabel: 'An AI writing tool (reviewed and approved by Rep. Miller)',
			headline: 'AI drafted Rep. Miller’s bill with his review',
			whoValue: 'AI writing tool (with Miller’s review)',
			reviewValue: 'Yes, reviewed and approved by Rep. Miller'
		}
	},
	ai_autonomous: {
		constituent_reply: {
			disclosure:
				'An artificial intelligence (AI) writing tool drafted and sent this letter automatically. Rep. Miller did not review it first.',
			shortLabel: 'An AI writing tool automatically (with no review by Rep. Miller)',
			headline: 'AI wrote and sent Miller’s letter without review',
			whoValue: 'AI writing tool (no human review)',
			reviewValue: 'No, sent automatically without Rep. Miller’s review'
		},
		policy_bill: {
			disclosure:
				'An artificial intelligence (AI) writing tool drafted and finalized this bill automatically. Rep. Miller did not review it first.',
			shortLabel: 'An AI writing tool automatically (with no review by Rep. Miller)',
			headline: 'AI drafted and introduced Miller’s bill without review',
			whoValue: 'AI writing tool (no human review)',
			reviewValue: 'No, introduced automatically without Rep. Miller’s review'
		}
	}
};

export const EXP1_MANIP_OPTIONS: OptionItem[] = [
	{ value: 'politician', label: 'Rep. Miller wrote it himself' },
	{
		value: 'staffer',
		label: 'A staffer on Rep. Miller’s personal office team drafted it (reviewed by him)'
	},
	{
		value: 'lobbyist',
		label: 'An outside energy industry lobbying group drafted it (reviewed by him)'
	},
	{
		value: 'civil_servant',
		label: 'A nonpartisan career government specialist serving both parties drafted it (reviewed by him)'
	},
	{
		value: 'ai_human_review',
		label: 'An AI writing tool drafted it, and Rep. Miller reviewed and approved it'
	},
	{
		value: 'ai_autonomous',
		label: 'An AI writing tool drafted it automatically, with no review by Rep. Miller'
	}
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
			'How much do you trust Representative Miller’s office to represent the public interest?',
		low: 'Not at all',
		high: 'A great deal'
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

export const EXP2_SOURCE_META: Record<
	Exp2Source,
	{
		headline: (senatorParty: PartyCode, opposingParty: PartyCode) => string;
		subhead: (senatorParty: PartyCode, opposingParty: PartyCode) => string;
		factLabel: string;
	}
> = {
	control: {
		headline: (senatorParty) => `${senatorParty} Senator Alvarez explains her healthcare vote`,
		subhead: () => 'Read the official statement from Senator Patricia Alvarez’s office below.',
		factLabel: 'Official Senate statement only (no AI note or report)'
	},
	self_disclosure: {
		headline: (senatorParty) =>
			`${senatorParty} Senator Alvarez discloses using AI to write her statement`,
		subhead: () =>
			'Her official press release includes a note saying her office used an AI writing tool to draft almost all of the statement.',
		factLabel: 'Senator Alvarez’s office disclosed using AI to write almost all of it'
	},
	pangram_independent: {
		headline: (senatorParty) =>
			`AI detector flags ${senatorParty} Senator Alvarez’s statement as 96% AI`,
		subhead: () =>
			'An independent software tool called Pangram analyzed her official press release and flagged it as likely AI-written.',
		factLabel: 'Independent Pangram detector flagged it as 96% likely AI'
	},
	pangram_partisan_attack: {
		headline: (senatorParty, opposingParty) =>
			`${opposingParty} leaders attack ${senatorParty} Senator Alvarez with 96% AI score`,
		subhead: (_senatorParty, opposingParty) =>
			`${opposingParty} Party leaders circulated a Pangram detector report claiming her office used software instead of writing to voters directly.`,
		factLabel: 'Opposing party circulated a Pangram report (96% likely AI)'
	},
	pangram_denied: {
		headline: (senatorParty) =>
			`${senatorParty} Senator Alvarez denies AI detector’s 96% score`,
		subhead: () =>
			'After Pangram flagged her statement as likely AI-written, her spokesperson said staff wrote it and called the detector unreliable.',
		factLabel: 'Pangram flagged it as 96% likely AI, and her office denied it'
	}
};

export const EXP2_MEDIA_COPY: Record<
	Exp2Source,
	{
		headline: (senatorParty: PartyCode, opposingParty: PartyCode) => string;
		lead: (senatorParty: PartyCode, opposingParty: PartyCode) => string;
		socialHandle?: (opposingParty: PartyCode) => string;
		socialName?: (opposingParty: PartyCode) => string;
		socialMonogram?: (opposingParty: PartyCode) => string;
		socialPost?: (senatorParty: PartyCode) => string;
		denialQuote?: string;
	}
> = {
	control: {
		headline: () => 'Alvarez Backs Rural Hospital and Prescription Drug Cost Stabilization Act',
		lead: () => ''
	},
	self_disclosure: {
		headline: () => 'Alvarez Backs Rural Hospital and Prescription Drug Cost Stabilization Act',
		lead: () => ''
	},
	pangram_independent: {
		headline: () => 'Alvarez backs rural hospital bill as AI detector flags her vote statement',
		lead: (senatorParty) =>
			`${senatorParty} Senator Patricia Alvarez released a statement Tuesday explaining her vote in favor of the Rural Hospital and Prescription Drug Cost Stabilization Act. Separately, a review using Pangram, an AI text detection tool, flagged the official statement as likely AI-generated.`
	},
	pangram_partisan_attack: {
		headline: () => 'Alvarez Backs Rural Hospital and Prescription Drug Cost Stabilization Act',
		lead: () => '',
		socialName: (opposingParty) =>
			opposingParty === 'Republican'
				? 'Senate Republican Rapid Response'
				: 'Senate Democratic Rapid Response',
		socialHandle: (opposingParty) =>
			opposingParty === 'Republican' ? '@SenateGOPWatch' : '@SenateDemWatch',
		socialMonogram: (opposingParty) => (opposingParty === 'Republican' ? 'R' : 'D'),
		socialPost: (senatorParty) =>
			`We ran ${senatorParty} Sen. Patricia Alvarez’s latest statement on rural hospitals through Pangram’s AI detector. Result: 96% AI-generated. Voters deserve to hear from their senator, not a chatbot.`
	},
	pangram_denied: {
		headline: () => 'Alvarez office disputes AI detector score on rural hospital vote statement',
		lead: (senatorParty) =>
			`${senatorParty} Senator Patricia Alvarez released a statement Tuesday explaining her vote for the Rural Hospital and Prescription Drug Cost Stabilization Act. After Pangram, an AI text detection tool, flagged the statement as 96% likely AI-generated, her office pushed back sharply.`,
		denialQuote:
			'Our communications team wrote this statement ourselves. AI detectors routinely mislabel formal government writing as machine-generated, and this score is simply wrong.'
	}
};

export const EXP2_MANIP_PARTY_OPTIONS: OptionItem[] = [
	{ value: 'Democratic', label: 'Democratic' },
	{ value: 'Republican', label: 'Republican' },
	{ value: 'not_sure', label: 'Not sure' }
];

export const EXP2_MANIP_SOURCE_OPTIONS: OptionItem[] = [
	{ value: 'control', label: 'Just the official statement, with no mention of AI' },
	{
		value: 'self_disclosure',
		label:
			'Senator Alvarez’s office disclosed in a note that it used AI to draft almost all of the statement'
	},
	{
		value: 'pangram_independent',
		label:
			'An independent AI detector (Pangram) flagged the statement as 96% likely AI, with no partisan attack or denial'
	},
	{
		value: 'pangram_partisan_attack',
		label:
			'Opposing-party leaders circulated a Pangram report flagging the statement as 96% likely AI'
	},
	{
		value: 'pangram_denied',
		label:
			'A Pangram report flagged the statement as 96% likely AI, and Senator Alvarez’s office denied using AI'
	}
];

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
		exp1_manip_order: shuffle(EXP1_MANIP_OPTIONS.map((o) => o.value)),
		exp2_party_target: pickOne(partyTargets),
		exp2_fallback_party: pickOne(fallbackParties),
		exp2_source: pickOne(sources),
		exp2_audit_dem_first: randomInt(2) === 0,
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
