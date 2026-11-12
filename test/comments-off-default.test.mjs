/**
 * Comments off by default, Portal side (11 Nov 2026). Brandon: "They shouldn't
 * even have comments on at all ... make sure our inhouse software has this
 * flagged for turning it off automatically and then make sure posts are
 * defaulted to off unless they turn them on."
 *
 *   1. Settings > ARION > Publishing has a Comments card with the Allow comments
 *      switch, saved as it is clicked (PUT /arion/sites/:id/comments), saying
 *      what the website now holds, who changed it and what the platform did;
 *   2. a WordPress post's Page settings shows "Allow comments on this post"
 *      ONLY when the website allows comments, and saves allowComments;
 *   3. the arion client sends allowComments on a page settings save;
 *   4. the tutorials: a How To topic, its Tour and Self Guided stops on the
 *      Comments card, the help words.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';

import { PageSettingsSheet } from '../src/arion/components/PageSettingsSheet.tsx';
import { HELP_TOPICS } from '../src/help/topics.ts';

const read = (p) => fs.readFileSync(path.resolve(p), 'utf8');

const settingsOf = (over = {}) => ({
  pageId: 7, title: 'Spring lawn tips', slug: 'spring-lawn-tips', slugOnPublish: 'spring-lawn-tips', status: 'publish', type: 'post',
  permalink: 'http://localhost:8089/spring-lawn-tips/', template: '', templates: [{ file: '', label: 'Normal page' }], parentId: 0, parents: [],
  isHomePage: false, homePageId: 0, blogPageId: 0,
  postFields: { excerpt: '', categories: [], tags: [], featuredImage: { id: 0, url: '' }, allCategories: [] },
  comments: { allowed: false, siteAllows: true },
  ...over,
});
const sheet = (settings) => renderToStaticMarkup(React.createElement(PageSettingsSheet, {
  settings, seo: null, loading: false, busy: null, error: null,
  onSaveSettings: async () => {}, onSaveSeo: async () => {}, onTrash: () => {}, onClose: () => {},
}));

/* ── 2. the post's own switch ─────────────────────────────────────────────── */

test('post switch: shown, off, when the website allows comments', () => {
  const html = sheet(settingsOf());
  assert.match(html, /Allow comments on this post/);
  assert.match(html, /data-testid="post-allow-comments"/);
  assert.doesNotMatch(html, /data-testid="post-allow-comments"[^>]*checked/, 'off unless turned on');
});

test('post switch: on when the post takes comments', () => {
  const html = sheet(settingsOf({ comments: { allowed: true, siteAllows: true } }));
  assert.match(html, /data-testid="post-allow-comments"[^>]*checked=""|checked=""[^>]*data-testid="post-allow-comments"/);
});

test('post switch: not there while the website has comments off, on a page, or from an older plugin', () => {
  assert.doesNotMatch(sheet(settingsOf({ comments: { allowed: false, siteAllows: false } })), /Allow comments on this post/);
  assert.doesNotMatch(sheet(settingsOf({ type: 'page', postFields: null, comments: null })), /Allow comments on this post/);
  assert.doesNotMatch(sheet(settingsOf({ comments: undefined })), /Allow comments on this post/);
});

test('post switch: a click saves allowComments with the box\'s new value', () => {
  const src = read('src/arion/components/PageSettingsSheet.tsx');
  assert.match(src, /onChange=\{\(e\) => void onSaveSettings\(\{ allowComments: e\.target\.checked \}\)\}/);
  assert.match(src, /\{settings\.comments\?\.siteAllows && \(/, 'gated on the website');
  // Clicked 11 Nov 2026: the save landed but the box stayed unticked, because the
  // sheet kept the settings it opened with. It now shows the website's answer.
  // Website Studio for a WordPress site is the one Design Studio (WebsitePageStudio) since 2976f4ef.
  const builder = read('src/arion/sites/WebsitePageStudio.tsx');
  assert.match(builder, /const saved: any = await api\.saveSettings\(pageId, params\); if \(saved\?\.data\) setSettings\(saved\.data\);/);
});

/* ── 3. the client ────────────────────────────────────────────────────────── */

test('client: a page settings save carries allowComments; the comments calls exist', () => {
  const api = read('src/lib/arionApi.ts');
  assert.match(api, /allowComments: p\.allowComments,/);
  assert.match(api, /comments\?: \{ allowed: boolean; siteAllows: boolean \} \| null;/);
  const ops = read('src/arion/sites/siteOpsApi.ts');
  assert.match(ops, /comments: async \(siteId: string\) => \(await request<\{ data: CommentsState \}>\(`\$\{site\(siteId\)\}\/comments`/);
  assert.match(ops, /setComments: async \(siteId: string, allowComments: boolean\) => \(await request<\{ data: CommentsState \}>\(`\$\{site\(siteId\)\}\/comments`, \{ method: 'PUT', body: \{ allowComments \}/);
});

/* ── 1. the Comments card ─────────────────────────────────────────────────── */

test('card: on Settings > ARION > Publishing, after Tracking & scripts', () => {
  const src = read('src/arion/pages/settings/PublishingSettings.tsx');
  const tracking = src.indexOf('<Card title="Tracking & scripts"');
  const card = src.indexOf('<CommentsCard siteId={activeSiteId} />');
  const takeAway = src.indexOf('<Card title="Take your website with you"');
  assert.ok(tracking > 0 && card > tracking && takeAway > card, 'between Tracking & scripts and Take your website with you');
});

test('card: the switch saves as it is clicked, and says what happened', () => {
  const src = read('src/arion/pages/settings/PublishingSettings.tsx');
  assert.match(src, /<Card title="Comments" subtitle="Whether visitors can leave comments under your posts">/);
  assert.match(src, /data-testid="comments-allow" checked=\{state\.allowComments\} disabled=\{saving\}/);
  assert.match(src, /onChange=\{\(e\) => void flip\(e\.target\.checked\)\}/);
  assert.match(src, /const s = await ops\.setComments\(siteId, on\);/);
  assert.match(src, /setNote\(\{ tone: s\.applied \? 'good' : 'warn'/, 'a website that did not take it is amber, not green');
  assert.match(src, /'Allow comments'/);
  assert.match(src, /Your website right now: comments/);
  assert.match(src, /What the platform did/);
  assert.match(src, /data-tour="publishing-comments"/);
});

test('card: plain words (no em dash, no vendor, no "tenant", American spelling)', () => {
  const src = read('src/arion/pages/settings/PublishingSettings.tsx');
  const card = src.slice(src.indexOf('export function CommentsCard'), src.indexOf('export function PublishingSettings'));
  assert.ok(card.length > 1000, 'read the card');
  assert.doesNotMatch(card, /—/);
  assert.doesNotMatch(card, /tenant|WordPress plugin|Hostinger|colour|behaviour/i);
  const sheetSrc = read('src/arion/components/PageSettingsSheet.tsx');
  const block = sheetSrc.slice(sheetSrc.indexOf('Comments (11 Nov 2026)'), sheetSrc.indexOf('── search engines'));
  assert.ok(block.length > 200);
  assert.doesNotMatch(block, /—/);
});

/* ── 4. the tutorials ─────────────────────────────────────────────────────── */

test('tutorials: a How To topic with a Tour and a Self Guided stop on the card', () => {
  const t = HELP_TOPICS.find((x) => x.id === 'website-comments');
  assert.ok(t, 'the topic is registered');
  assert.equal(t.group, 'arion');
  assert.deepEqual(t.path, ['Settings (the gear)', 'ARION', 'Publishing']);
  assert.deepEqual(t.tour, ['settings.arion_publishing']);
  assert.deepEqual(t.selfGuided, ['settings.arion_publishing']);
  const words = JSON.stringify(t.sections);
  assert.match(words, /Allow comments on this post/);
  assert.match(words, /Allow comments/);
  const pages = read('src/journeys/content/arionPages.ts');
  const at = pages.indexOf('  arion_publishing: {');
  const block = pages.slice(at, pages.indexOf('\n  },', at));
  assert.match(block, /targetSelector: '\[data-tour="publishing-comments"\]'/);
  assert.match(block, /doIt: \[/);
  const terms = read('src/help/helpTerms.ts');
  assert.match(terms, /"turn off comments"/);
});
