/** Text similarity: bag-of-words baseline + optional Gemini embeddings. */

export function bagOfWordsCosine(text1: string, text2: string): number {
  const clean = (text: string) =>
    text
      .toLowerCase()
      .replace(/[.,\/#!$%\^&\*;:{}=\-_`~()]/g, "")
      .split(/\s+/)
      .filter((w) => w.length > 2);

  const words1 = clean(text1);
  const words2 = clean(text2);
  if (words1.length === 0 || words2.length === 0) return 0;

  const freq1: Record<string, number> = {};
  const freq2: Record<string, number> = {};
  const allWords = new Set<string>();

  words1.forEach((w) => {
    freq1[w] = (freq1[w] || 0) + 1;
    allWords.add(w);
  });
  words2.forEach((w) => {
    freq2[w] = (freq2[w] || 0) + 1;
    allWords.add(w);
  });

  let dot = 0;
  let n1 = 0;
  let n2 = 0;
  allWords.forEach((w) => {
    const v1 = freq1[w] || 0;
    const v2 = freq2[w] || 0;
    dot += v1 * v2;
    n1 += v1 * v1;
    n2 += v2 * v2;
  });
  if (n1 === 0 || n2 === 0) return 0;
  return dot / (Math.sqrt(n1) * Math.sqrt(n2));
}

export function vectorCosine(a: number[], b: number[]): number {
  if (a.length === 0 || b.length === 0 || a.length !== b.length) return 0;
  let dot = 0;
  let n1 = 0;
  let n2 = 0;
  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i];
    n1 += a[i] * a[i];
    n2 += b[i] * b[i];
  }
  if (n1 === 0 || n2 === 0) return 0;
  return dot / (Math.sqrt(n1) * Math.sqrt(n2));
}

const embeddingCache = new Map<string, number[]>();

export async function getTextEmbedding(text: string, apiKey: string): Promise<number[] | null> {
  const key = text.slice(0, 2000);
  if (embeddingCache.has(key)) return embeddingCache.get(key)!;

  const url = `https://generativelanguage.googleapis.com/v1beta/models/text-embedding-004:embedContent?key=${apiKey}`;
  try {
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        model: "models/text-embedding-004",
        content: { parts: [{ text: key }] },
      }),
    });
    if (!res.ok) return null;
    const data = await res.json();
    const values: number[] = data?.embedding?.values;
    if (!values?.length) return null;
    embeddingCache.set(key, values);
    return values;
  } catch {
    return null;
  }
}

export async function computeTextSimilarity(
  text1: string,
  text2: string,
  apiKey?: string | null
): Promise<{ similarity: number; method: "embedding" | "bag-of-words" }> {
  if (apiKey) {
    const [e1, e2] = await Promise.all([
      getTextEmbedding(text1, apiKey),
      getTextEmbedding(text2, apiKey),
    ]);
    if (e1 && e2) {
      return { similarity: vectorCosine(e1, e2), method: "embedding" };
    }
  }
  return { similarity: bagOfWordsCosine(text1, text2), method: "bag-of-words" };
}

export type DuplicateCheckResult = {
  maxSimilarity: number;
  matchingHackId?: string;
  matchingTitle?: string;
  method: "embedding" | "bag-of-words";
  action: "reject" | "fork" | "allow";
};

export async function checkDuplicateAgainstCatalog(
  newTitle: string,
  newDescription: string,
  existing: Array<{ id: string; title: string; description: string }>,
  apiKey?: string | null
): Promise<DuplicateCheckResult> {
  const newText = `${newTitle} ${newDescription}`;
  let maxSimilarity = 0;
  let matchingHackId: string | undefined;
  let matchingTitle: string | undefined;
  let method: "embedding" | "bag-of-words" = "bag-of-words";

  for (const lh of existing) {
    const existingText = `${lh.title} ${lh.description}`;
    const result = await computeTextSimilarity(newText, existingText, apiKey);
    if (result.similarity > maxSimilarity) {
      maxSimilarity = result.similarity;
      matchingHackId = lh.id;
      matchingTitle = lh.title;
      method = result.method;
    }
  }

  let action: DuplicateCheckResult["action"] = "allow";
  if (maxSimilarity >= 0.85) action = "reject";
  else if (maxSimilarity >= 0.7) action = "fork";

  return { maxSimilarity, matchingHackId, matchingTitle, method, action };
}
