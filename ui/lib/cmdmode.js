// @ts-check
// Is what was typed in the command box a question for Ask AI, or work for the bots?

// A question reads like one: it ends in "?" or opens with a question word.
const QUESTION = /^(?:(?:in|for|on|about)\s+[\w.-]+[,:]?\s+)?(?:how|what|whats|what's|why|where|when|who|which|is|are|was|were|does|do|did|can|could|should|would|will|explain|describe|show me|tell me|list|summari[sz]e)\b/i;
// ...unless it is a polite request for a change: "Can you add a dark mode?", "Could you please fix the login?", "Please rename X".
const CHANGE = '(?:add|fix|make|change|update|remove|delete|rename|create|implement|refactor|write|build|move|improve|set\\s+up|convert|replace|clean\\s+up|upgrade|translate|split|merge|optimi[sz]e|speed\\s+up|support|enable|disable|hide|show)';
const REQUEST = new RegExp(`^(?:(?:in|for|on)\\s+[\\w.-]+[,:]?\\s+)?(?:(?:can|could|would|will)\\s+you\\s+(?:please\\s+)?|please\\s+)${CHANGE}\\b`, 'i');

/** @param {string} text @returns {'ask' | 'work'} */
export function detectMode(text) {
  const t = String(text || '').trim();
  if (!t || REQUEST.test(t)) return 'work';
  return t.endsWith('?') || QUESTION.test(t) ? 'ask' : 'work';
}
