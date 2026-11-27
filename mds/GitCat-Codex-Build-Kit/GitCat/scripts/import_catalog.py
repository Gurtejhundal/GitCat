#!/usr/bin/env python3
"""Normalize permitted local LeetCode metadata; no network, no submissions, no guessed approaches."""
import argparse, ast, csv, hashlib, json, re
from pathlib import Path

def slug(s): return re.sub(r'[^a-z0-9]+','-',str(s).lower()).strip('-')
def tags(value):
    if isinstance(value,str):
        try: value=ast.literal_eval(value)
        except (ValueError,SyntaxError): value=value.split(',')
    if not isinstance(value,list): raise ValueError('topicTags must be a list')
    return sorted(set(slug(x.get('slug') or x.get('name') or '') if isinstance(x,dict) else slug(x) for x in value) - {''})
def read_rows(path):
    if path.suffix.lower()=='.csv':
        with path.open(encoding='utf-8-sig',newline='') as f: return list(csv.DictReader(f)),None
    data=json.loads(path.read_text(encoding='utf-8'))
    if isinstance(data,list): return data,None
    obj=data.get('data',data).get('problemsetQuestionList',data)
    return obj.get('questions',obj.get('problems',[])),obj.get('total')
def main():
    ap=argparse.ArgumentParser(description=__doc__); ap.add_argument('input',type=Path); ap.add_argument('output',type=Path); ap.add_argument('--source',required=True); ap.add_argument('--snapshot-date',required=True); ap.add_argument('--expected-count',type=int); args=ap.parse_args()
    reg=Path(__file__).resolve().parents[1]/'registry'
    taxonomy=json.loads((reg/'taxonomy.json').read_text()); seed=json.loads((reg/'leetcode-approaches.json').read_text()); known={x['problemKey']:x for x in seed['problems']}
    alias={}; unknown=set(); records=[]; seen=set()
    for topic in taxonomy['topics']:
        for tag in topic['tagAliases']: alias.setdefault(tag,set()).add(topic['id'])
    rows,total=read_rows(args.input)
    if not rows: raise ValueError('empty catalogue')
    for row in rows:
        i=str(row.get('frontendQuestionId') or row.get('frontend_id') or row.get('frontendId') or '').strip(); title=row.get('title'); s=row.get('titleSlug') or row.get('slug'); d=row.get('difficulty')
        if not i or not title or not s or not re.fullmatch(r'[a-z0-9]+(?:-[a-z0-9]+)*',s): raise ValueError(f'Invalid identity: {i!r} {s!r}')
        if i.isdecimal(): i=str(int(i))
        key='leetcode:'+i
        if key in seen: raise ValueError('duplicate key '+key)
        seen.add(key); t=tags(row.get('topicTags',[])); candidates=set()
        for tag in t:
            if tag not in alias: unknown.add(tag)
            candidates.update(alias.get(tag,[]))
        curated=known.get(key); matched=bool(curated and curated['slug']==s)
        records.append(dict(problemKey=key,frontendId=i,slug=s,title=title,difficulty=d,sourceTags=t,candidateTopicIds=sorted(candidates) or ['uncategorized'],curatedApproaches=curated['approaches'] if matched else [],classificationStatus='metadata-candidates-only',needsSubmissionReview=True))
    expected=args.expected_count if args.expected_count is not None else total
    if expected is not None and len(records)!=int(expected): raise ValueError(f'count mismatch: expected {expected}, got {len(records)}')
    records.sort(key=lambda x:(0,int(x['frontendId'])) if x['frontendId'].isdecimal() else (1,x['frontendId']))
    out=dict(schemaVersion=1,source=args.source,snapshotDate=args.snapshot_date,sourceSha256=hashlib.sha256(args.input.read_bytes()).hexdigest(),recordCount=len(records),expectedCount=expected,unknownTags=sorted(unknown),problems=records)
    args.output.parent.mkdir(parents=True,exist_ok=True); args.output.write_text(json.dumps(out,indent=2,ensure_ascii=False)+'\n',encoding='utf-8'); print(f'{len(records)} rows, {len(unknown)} unknown tags; no solution classifications asserted')
if __name__=='__main__': main()
