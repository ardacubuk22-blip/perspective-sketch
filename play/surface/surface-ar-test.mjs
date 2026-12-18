// node surface-ar-test.mjs  — checks the USDZ writer (zip layout Apple requires, USD text) and AR fitting
import assert from 'node:assert/strict';
import { writeFileSync } from 'node:fs';
import { usdzFromGroups, usdaFromGroups, fitForAR, crc32 } from './surface-ar.mjs';

assert.equal(crc32(new TextEncoder().encode('123456789')), 0xcbf43926, 'standard CRC-32');
const quad = { color: [0.1, 0.2, 0.8], opacity: 1, positions: [0, 0, 0, 2, 0, 0, 2, 3, 0, 0, 3, 0], indices: [0, 1, 2, 0, 2, 3] };
const ink = { color: [0.02, 0.02, 0.02], opacity: 0.9, positions: [0, 0, 1, 1, 0, 1, 1, 0.1, 1], indices: [0, 1, 2] };
const fit = fitForAR([quad, ink], 0.6);
assert.ok(Math.abs(fit.height - 0.6) < 1e-6, 'tallest side becomes 0.6 m: ' + fit.height);
assert.equal(Math.min(...[...fit.groups[0].positions].filter((_, k) => k % 3 === 1)), 0, 'stands on the floor (y = 0)');
const usda = usdaFromGroups(fit.groups);
assert.ok(usda.startsWith('#usda 1.0') && usda.includes('upAxis = "Y"') && usda.includes('metersPerUnit = 1'));
assert.equal((usda.match(/def Mesh/g) || []).length, 2); assert.equal((usda.match(/UsdPreviewSurface/g) || []).length, 2);
assert.ok(usda.includes('faceVertexIndices = [0, 1, 2, 0, 2, 3]') && usda.includes('uniform bool doubleSided = 1'));
const z = usdzFromGroups(fit.groups), dv = new DataView(z.buffer);
assert.equal(dv.getUint32(0, true), 0x04034b50, 'zip local header');
assert.equal(dv.getUint16(8, true), 0, 'stored, not compressed');
const nameLen = dv.getUint16(26, true), extraLen = dv.getUint16(28, true), dataAt = 30 + nameLen + extraLen;
assert.equal(dataAt % 64, 0, 'file data starts on a 64-byte boundary (USDZ rule)');
assert.equal(new TextDecoder().decode(z.slice(dataAt, dataAt + 9)), '#usda 1.0');
writeFileSync('/tmp/surface-test.usdz', z);
console.log('Surface AR checks passed · usdz', z.length, 'bytes · data at', dataAt);
