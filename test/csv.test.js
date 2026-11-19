'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { toCsv } = require('../src/utils/csv');

test('toCsv writes a header and rows, blank for null', () => {
  const csv = toCsv(['a', 'b'], [[1, null], ['x', 2.5]]);
  assert.equal(csv, 'a,b\n1,\nx,2.5');
});

test('toCsv quotes cells that contain commas or quotes', () => {
  assert.equal(toCsv(['a'], [['hi, "there"']]), 'a\n"hi, ""there"""');
});
