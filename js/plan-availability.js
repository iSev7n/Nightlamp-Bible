// Temporarily unavailable plans; remove IDs when their lessons are ready.
const comingSoon = new Set(['p39', 'p40']);
export const isComingSoon = plan => comingSoon.has(typeof plan === 'string' ? plan : plan?.id);
export function planTabMatches(plan, state, tab) {
    if (isComingSoon(plan)) return tab === 'discover';
    if (tab === 'discover') return !state;
    if (tab === 'active') return !!state && state.done.length < plan.days.length;
    return state?.done.length === plan.days.length;
}
export const comingSoonButton = () => '<button type="button" class="nl-button nl-coming-soon" disabled><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/></svg>Coming Soon</button>';
