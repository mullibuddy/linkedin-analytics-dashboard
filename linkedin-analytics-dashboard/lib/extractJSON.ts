/**
 * extractJSON — strips Claude's occasional markdown fences before JSON.parse().
 *
 * Claude sometimes wraps JSON responses in ```json fences despite being instructed
 * not to. Without this guard, JSON.parse() throws intermittently.
 */
export function extractJSON(text: string): string {
  // Step 1: Try to strip ```json ... ``` or ``` ... ``` fences
  const fenceMatch = text.match(/```(?:json)?\s*([\s\S]*?)\s*```/);
  if (fenceMatch) return fenceMatch[1].trim();

  // Step 2: Extract first {...} block (handles prose around JSON)
  const jsonMatch = text.match(/\{[\s\S]*\}/);
  if (jsonMatch) return jsonMatch[0];

  // Step 3: Return trimmed text as fallback (caller's JSON.parse will throw if invalid)
  return text.trim();
}
