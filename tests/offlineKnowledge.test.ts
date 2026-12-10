import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { searchOfflineKnowledge, getOfflineAgronomyResponse } from '../src/lib/offlineKnowledge';

describe('offline agricultural knowledge base', () => {
  it('answers maize fertiliser questions', () => {
    const results = searchOfflineKnowledge('maize fertilizer compound d');
    assert.ok(results.length > 0);
    assert.equal(results[0].category, 'crops');
    assert.match(results[0].title, /Maize/);
  });

  it('answers yellow-leaf diagnosis questions', () => {
    const results = searchOfflineKnowledge('yellow leaves chlorosis nitrogen');
    assert.ok(results.length > 0);
    assert.equal(results[0].category, 'disease');
  });

  it('answers cattle health questions', () => {
    const results = searchOfflineKnowledge('cattle boran tick january disease');
    assert.ok(results.length > 0);
    assert.equal(results[0].category, 'livestock');
  });

  it('answers pest management questions', () => {
    const results = searchOfflineKnowledge('fall armyworm pest spray insecticide');
    assert.ok(results.length > 0);
    assert.equal(results[0].category, 'pests');
  });

  it('answers soil health questions', () => {
    const results = searchOfflineKnowledge('soil ph lime compost fertilizer');
    assert.ok(results.length > 0);
    assert.equal(results[0].category, 'soil');
  });

  it('answers irrigation questions', () => {
    const results = searchOfflineKnowledge('irrigation drip borehole solar water');
    assert.ok(results.length > 0);
    assert.equal(results[0].category, 'irrigation');
  });

  it('answers poultry questions', () => {
    const results = searchOfflineKnowledge('chicken broiler layer poultry feed');
    assert.ok(results.length > 0);
    assert.equal(results[0].category, 'livestock');
  });

  it('answers Pfumvudza conservation questions', () => {
    const results = searchOfflineKnowledge('pfumvudza intwasa conservation basin');
    assert.ok(results.length > 0);
    assert.equal(results[0].category, 'crops');
  });

  it('answers agribusiness questions', () => {
    const results = searchOfflineKnowledge('budget price margin cost profit market');
    assert.ok(results.length > 0);
    assert.equal(results[0].category, 'agribusiness');
  });

  it('returns no results for unrelated topics', () => {
    assert.equal(searchOfflineKnowledge('quantum computing blockchain').length, 0);
  });

  it('labels offline answers as limited knowledge-based assistance', () => {
    const response = getOfflineAgronomyResponse('maize fertilizer');
    assert.ok(response);
    assert.match(response, /OFFLINE MODE/);
    assert.match(response, /Mundi Offline Assistant/);
    assert.match(response, /NOT a Gemini AI response/);
    assert.match(response, /NOT based on live data/);
    assert.match(response, /limited offline agricultural guidance/);
    assert.match(response, /When you reconnect/);
  });

  it('returns null when no offline knowledge matches', () => {
    assert.equal(getOfflineAgronomyResponse('quantum computing blockchain'), null);
  });
});
