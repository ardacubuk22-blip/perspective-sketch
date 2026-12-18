// v28 · AR files. iPhone and iPad open AR through Apple's Quick Look, which takes a USDZ file:
// a zip with no compression whose files start on 64-byte boundaries, holding a text USD scene.
// We write it directly (no library). Each group is one merged mesh with one flat material.

const CRC = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
export function crc32(u8) { let c = 0xffffffff; for (let i = 0; i < u8.length; i++) c = CRC[(c ^ u8[i]) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; }

// stored (uncompressed) zip; each file's data starts on a multiple of 64 bytes, as USDZ requires
export function zipStored(files) {
  const enc = new TextEncoder(), parts = [], central = []; let off = 0;
  for (const f of files) {
    const name = enc.encode(f.name), data = f.data, crc = crc32(data);
    const pad = (64 - ((off + 30 + name.length + 4) % 64)) % 64, extraLen = 4 + pad;
    const h = new DataView(new ArrayBuffer(30)); h.setUint32(0, 0x04034b50, true); h.setUint16(4, 20, true); h.setUint16(8, 0, true);
    h.setUint32(14, crc, true); h.setUint32(18, data.length, true); h.setUint32(22, data.length, true); h.setUint16(26, name.length, true); h.setUint16(28, extraLen, true);
    const extra = new DataView(new ArrayBuffer(extraLen)); extra.setUint16(0, 0x1986, true); extra.setUint16(2, pad, true);
    parts.push(new Uint8Array(h.buffer), name, new Uint8Array(extra.buffer), data);
    const c = new DataView(new ArrayBuffer(46)); c.setUint32(0, 0x02014b50, true); c.setUint16(4, 20, true); c.setUint16(6, 20, true);
    c.setUint32(16, crc, true); c.setUint32(20, data.length, true); c.setUint32(24, data.length, true); c.setUint16(28, name.length, true); c.setUint32(42, off, true);
    central.push(new Uint8Array(c.buffer), name);
    off += 30 + name.length + extraLen + data.length;
  }
  const cdSize = central.reduce((s, a) => s + a.length, 0), end = new DataView(new ArrayBuffer(22));
  end.setUint32(0, 0x06054b50, true); end.setUint16(8, files.length, true); end.setUint16(10, files.length, true); end.setUint32(12, cdSize, true); end.setUint32(16, off, true);
  const all = [...parts, ...central, new Uint8Array(end.buffer)], out = new Uint8Array(all.reduce((s, a) => s + a.length, 0)); let p = 0;
  for (const a of all) { out.set(a, p); p += a.length; }
  return out;
}

const f4 = (x) => (Math.round(x * 1e4) / 1e4).toString();
// groups: [{ color: [r,g,b] linear 0..1, opacity, positions: Float32Array|Array (x,y,z…), indices: Array }]
export function usdaFromGroups(groups) {
  const L = ['#usda 1.0', '(', '    defaultPrim = "Root"', '    metersPerUnit = 1', '    upAxis = "Y"', '    customLayerData = { string creator = "Perspective Sketch · Surface Studio" }', ')', '',
    'def Xform "Root" (', '    kind = "component"', ')', '{', '    def Scope "Materials"', '    {'];
  groups.forEach((g, i) => {
    const [r, gg, b] = g.color, e = 0.45;
    L.push(`        def Material "M${i}"`, '        {', `            token outputs:surface.connect = </Root/Materials/M${i}/Surface.outputs:surface>`,
      '            def Shader "Surface"', '            {', '                uniform token info:id = "UsdPreviewSurface"',
      `                color3f inputs:diffuseColor = (${f4(r)}, ${f4(gg)}, ${f4(b)})`, `                color3f inputs:emissiveColor = (${f4(r * e)}, ${f4(gg * e)}, ${f4(b * e)})`,
      '                float inputs:roughness = 1', '                float inputs:metallic = 0', `                float inputs:opacity = ${f4(g.opacity ?? 1)}`,
      '                token outputs:surface', '            }', '        }');
  });
  L.push('    }');
  groups.forEach((g, i) => {
    const P = g.positions, I = g.indices, pts = [];
    for (let k = 0; k < P.length; k += 3) pts.push(`(${f4(P[k])}, ${f4(P[k + 1])}, ${f4(P[k + 2])})`);
    L.push('', `    def Mesh "Ink${i}" (`, '        prepend apiSchemas = ["MaterialBindingAPI"]', '    )', '    {', '        uniform bool doubleSided = 1',
      `        int[] faceVertexCounts = [${new Array(I.length / 3).fill(3).join(', ')}]`, `        int[] faceVertexIndices = [${Array.from(I).join(', ')}]`,
      `        point3f[] points = [${pts.join(', ')}]`, `        rel material:binding = </Root/Materials/M${i}>`, '        uniform token subdivisionScheme = "none"', '    }');
  });
  L.push('}', '');
  return L.join('\n');
}

export function usdzFromGroups(groups) {
  return zipStored([{ name: 'sketch.usda', data: new TextEncoder().encode(usdaFromGroups(groups)) }]);
}

// fit a drawing for AR: centre it on the floor point and scale its largest side to `size` metres
export function fitForAR(groups, size) {
  let x0 = 1e9, y0 = 1e9, z0 = 1e9, x1 = -1e9, y1 = -1e9, z1 = -1e9;
  for (const g of groups) for (let k = 0; k < g.positions.length; k += 3) { const x = g.positions[k], y = g.positions[k + 1], z = g.positions[k + 2]; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); z0 = Math.min(z0, z); z1 = Math.max(z1, z); }
  const span = Math.max(x1 - x0, y1 - y0, z1 - z0, 1e-6), s = size / span, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
  return { s, cx, cy: y0, cz, span, height: (y1 - y0) * s,
    groups: groups.map((g) => ({ ...g, positions: Float32Array.from(g.positions, (v, k) => (k % 3 === 0 ? (v - cx) * s : k % 3 === 1 ? (v - y0) * s : (v - cz) * s)) })) };
}
