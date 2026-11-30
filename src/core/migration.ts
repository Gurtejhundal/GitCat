import { sha256, type Classification } from './domain';
import { problems } from './registry';
export interface LegacyFile { path: string; code: string }
export interface MigrationFinding { path: string; problemKey: string | null; exactHash: string; status: 'verified-alias' | 'needs-confirmation' | 'unknown' | 'duplicate-content'; related: string[]; reason: string; suggestion?: Pick<Classification, 'topicId' | 'approachId' | 'evidence'> }
export async function scanLegacy(files: LegacyFile[]): Promise<MigrationFinding[]> {
  const findings: MigrationFinding[] = [];
  for (const file of [...files].sort((a, b) => a.path.localeCompare(b.path))) {
    const hash = await sha256(file.code);
    const directory = file.path.split('/').find(part => /^[0-9]+-[a-z0-9-]+$/.test(part));
    const match = directory?.match(/^([0-9]+)-(.+)$/);
    const otherPlatform = /(?:^|\/)(?:Codeforces|CodeChef|HackerRank)(?:\/|$)/i.test(file.path);
    const metadata = match && !otherPlatform ? problems.find(p => p.slug === match[2]) : undefined;
    const related = findings.filter(f => f.exactHash === hash && f.problemKey === metadata?.problemKey).map(f => f.path);
    const numericAgrees = metadata && /^[0-9]+$/.test(metadata.frontendId) && BigInt(metadata.frontendId) === BigInt(match![1]!);
    findings.push({ path: file.path, problemKey: metadata?.problemKey ?? null, exactHash: hash,
      status: related.length && metadata ? 'duplicate-content' : numericAgrees ? 'verified-alias' : metadata ? 'needs-confirmation' : 'unknown', related,
      reason: related.length && metadata ? 'Same exact bytes and verified slug identity; retain originals until an approved migration.' : numericAgrees ? 'Frontend ID and catalogue slug agree, including zero padding. Classification still needs review.' : metadata ? 'Slug matches catalogue but numeric ID differs; possible internal ID alias. User confirmation required.' : 'No verified catalogue identity; preserve file unchanged.',
    });
  }
  return findings;
}

export function migrationLanguage(path: string): string | null {
  return ({ cpp: 'cpp', py: 'python3', java: 'java', js: 'javascript', ts: 'typescript', c: 'c', rs: 'rust', go: 'golang', cs: 'csharp', kt: 'kotlin', swift: 'swift', rb: 'ruby', sql: 'mysql', sh: 'bash' } as Record<string, string>)[path.split('.').at(-1)!] ?? null;
}
