import { expect, it } from 'vitest';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { OrganizerOrbit } from '../../src/ui/OrganizerOrbit';

it('orbital preview aggregates overflow folders without dropping source counts or review status', () => {
  const folders = Array.from({ length: 10 }, (_, n) => ({ id: String(n), name: `Category ${n}`, count: n + 1, needsReview: n === 9 }));
  const html = renderToStaticMarkup(createElement(OrganizerOrbit, { folders, count: 55, stage: 'ready' }));
  expect(html).toContain('55 sources in this view');
  expect(html).toContain('3 more folders: 27, needs review');
  expect(html.match(/class="orbit-destination/g)).toHaveLength(8);
  expect(html).toContain('review required before push');
  const reading = renderToStaticMarkup(createElement(OrganizerOrbit, { folders: [], count: null, stage: 'reading' }));
  expect(reading).toContain('Source count is not yet known.');
  expect(reading).toContain('IN PROGRESS');
  expect(reading).not.toContain('0 sources');
});
