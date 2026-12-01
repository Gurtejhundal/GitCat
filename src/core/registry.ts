import taxonomyData from '../../registry/taxonomy.json';
import seed from '../../registry/leetcode-approaches.json';
import { problems as catalogProblems, snapshotDate, sourceSha256, recordCount, schemaVersion } from '../../registry/leetcode-catalog.json';
import { invariant, type Candidate } from './domain';
export const topics = taxonomyData.topics;
export const problems = catalogProblems;
export const registryVersion = `${snapshotDate}:${sourceSha256.slice(0, 12)}:${seed.registryVersion}`;
export function metadataTopics(tags: string[]): string[] {
  const normalized = tags.map(tag => tag.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''));
  return topics.filter(topic => topic.tagAliases.some(alias => normalized.includes(alias))).map(topic => topic.id);
}
export function candidatesFor(key: string, slug: string): Candidate[] {
  return seed.problems.find(problem => problem.problemKey === key && problem.slug === slug)?.approaches ?? [];
}
export function validateRegistry(): void {
  invariant(taxonomyData.schemaVersion === 1 && seed.schemaVersion === 1 && schemaVersion === 1, 'Unsupported registry schema');
  const ids = new Set(topics.map(topic => topic.id));
  invariant(ids.size === topics.length, 'Duplicate taxonomy IDs');
  const keys = new Set<string>();
  for (const problem of seed.problems) {
    invariant(!keys.has(problem.problemKey), 'Duplicate seed ID'); keys.add(problem.problemKey);
    for (const approach of problem.approaches) invariant(ids.has(approach.topicId), 'Unknown topic in seed');
  }
  invariant(new Set(problems.map(p => p.problemKey)).size === recordCount, 'Invalid catalogue count/identity');
  for (const p of problems) for (const id of p.candidateTopicIds) invariant(ids.has(id), 'Unknown catalogue topic');
}
