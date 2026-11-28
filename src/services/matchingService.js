// STRATEGY pattern: the matching algorithm is a replaceable object.
// MatchingService works with any strategy that has score(lostItem, foundItem) -> 0..100.

const STOP_WORDS = new Set(['a', 'an', 'the', 'and', 'or', 'with', 'of', 'in', 'on', 'my', 'it', 'is', 'to', 'at', 'for']);

export function keywords(item) {
  const text = [item.title, item.description, item.color, item.brand].filter(Boolean).join(' ').toLowerCase();
  return new Set(text.split(/[^a-z0-9çğıöşü]+/i).filter((w) => w.length > 1 && !STOP_WORDS.has(w)));
}

export function daysBetween(a, b) {
  return Math.abs(new Date(a) - new Date(b)) / 86_400_000;
}

// Weighted score: category 40 + location 20 + date 20 + keyword similarity 20 = 100
export class WeightedScoreStrategy {
  constructor(weights = { category: 40, location: 20, date: 20, keywords: 20 }) {
    this.weights = weights;
  }

  score(lost, found) {
    const w = this.weights;
    let s = 0;
    if (lost.category === found.category) s += w.category;
    if (lost.location === found.location) s += w.location;
    // Found date should be on/after the lost date; full points same day, 0 points after 14 days.
    const days = daysBetween(lost.event_date, found.event_date);
    s += Math.max(0, w.date * (1 - days / 14));
    // Jaccard similarity of keywords
    const a = keywords(lost);
    const b = keywords(found);
    const inter = [...a].filter((x) => b.has(x)).length;
    const union = new Set([...a, ...b]).size || 1;
    s += w.keywords * (inter / union);
    return Math.round(s);
  }
}

// Simple alternative strategy (kept to show the pattern): only category + location.
export class CategoryLocationStrategy {
  score(lost, found) {
    return (lost.category === found.category ? 60 : 0) + (lost.location === found.location ? 40 : 0);
  }
}

export class MatchingService {
  constructor(strategy = new WeightedScoreStrategy(), threshold = 50) {
    this.strategy = strategy;
    this.threshold = threshold;
  }

  setStrategy(strategy) {
    this.strategy = strategy;
  }

  // Returns candidates scoring at or above the threshold, best first.
  findMatches(newItem, candidates) {
    return candidates
      .map((c) => {
        const [lost, found] = newItem.type === 'lost' ? [newItem, c] : [c, newItem];
        return { lost, found, score: this.strategy.score(lost, found) };
      })
      .filter((m) => m.score >= this.threshold)
      .sort((x, y) => y.score - x.score);
  }
}
