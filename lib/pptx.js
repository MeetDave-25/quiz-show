// Reads a .pptx file (a zip of XML) and returns slide text in presentation order.
import JSZip from 'jszip';
import path from 'path';

export const decode = (s) =>
  s
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n))
    .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
    .replace(/&amp;/g, '&');

// Paragraphs with a "bold" flag (true when every run that has text is bold).
function richParagraphs(xml) {
  const out = [];
  for (const m of xml.matchAll(/<a:p[\s>][\s\S]*?<\/a:p>/g)) {
    let text = '';
    let allBold = true;
    for (const r of m[0].matchAll(/<a:(r|fld)[\s>][\s\S]*?<\/a:\1>/g)) {
      const t = [...r[0].matchAll(/<a:t(?:\s[^>]*)?>([\s\S]*?)<\/a:t>/g)].map((x) => decode(x[1])).join('');
      if (t.trim() && !/<a:rPr\b[^>]*\bb="1"/.test(r[0])) allBold = false;
      text += t;
    }
    text = text.replace(/\s+/g, ' ').trim();
    if (text) out.push({ text, bold: allBold });
  }
  return out;
}
const paragraphs = (xml) => richParagraphs(xml).map((p) => p.text);

function resolveTarget(baseDir, target) {
  if (target.startsWith('/')) return target.slice(1);
  return path.posix.normalize(path.posix.join(baseDir, target));
}

function relsMap(xml) {
  const map = {};
  if (!xml) return map;
  for (const m of xml.matchAll(/<Relationship\b[^>]*>/g)) {
    const id = /\bId="([^"]+)"/.exec(m[0])?.[1];
    const target = /\bTarget="([^"]+)"/.exec(m[0])?.[1];
    const type = /\bType="([^"]+)"/.exec(m[0])?.[1] || '';
    if (id && target) map[id] = { target, type };
  }
  return map;
}

export async function extractSlides(buffer) {
  let zip;
  try {
    zip = await JSZip.loadAsync(buffer);
  } catch {
    throw new Error('err.badPptx');
  }
  const read = async (p) => (zip.file(p) ? zip.file(p).async('string') : null);

  // Slide order comes from presentation.xml, not from file names.
  let slidePaths = [];
  const pres = await read('ppt/presentation.xml');
  const presRels = relsMap(await read('ppt/_rels/presentation.xml.rels'));
  if (pres) {
    for (const m of pres.matchAll(/<p:sldId\b[^>]*>/g)) {
      const rid = /\br:id="([^"]+)"/.exec(m[0])?.[1];
      if (rid && presRels[rid]) slidePaths.push(resolveTarget('ppt', presRels[rid].target));
    }
  }
  if (!slidePaths.length) {
    const num = (f) => +/(\d+)\.xml$/.exec(f)[1];
    slidePaths = Object.keys(zip.files)
      .filter((f) => /^ppt\/slides\/slide\d+\.xml$/.test(f))
      .sort((a, b) => num(a) - num(b));
  }
  if (!slidePaths.length) throw new Error('err.noSlides');

  const slides = [];
  let n = 0;
  for (const sp of slidePaths) {
    n++;
    const xml = await read(sp);
    if (!xml) continue;
    if (/<p:sld\b[^>]*\bshow="0"/.test(xml)) continue; // hidden slide

    let title = '';
    let titleBold = false;
    const bullets = [];
    const body = []; // {text, bold} in reading order
    for (const m of xml.matchAll(/<p:sp[\s>][\s\S]*?<\/p:sp>/g)) {
      const shape = m[0];
      if (/<p:ph\b[^>]*type="(sldNum|dt|ftr)"/.test(shape)) continue;
      const rich = richParagraphs(shape);
      if (/<p:ph\b[^>]*type="(title|ctrTitle)"/.test(shape) && !title) {
        title = rich.map((p) => p.text).join(' ');
        titleBold = rich.length > 0 && rich.every((p) => p.bold);
      } else {
        bullets.push(...rich.map((p) => p.text));
        body.push(...rich);
      }
    }
    const tables = [];
    for (const m of xml.matchAll(/<p:graphicFrame[\s>][\s\S]*?<\/p:graphicFrame>/g)) {
      const rows = [...m[0].matchAll(/<a:tr[\s>][\s\S]*?<\/a:tr>/g)].map((r) =>
        [...r[0].matchAll(/<a:tc[\s>][\s\S]*?<\/a:tc>/g)].map((c) => paragraphs(c[0]).join(' ')),
      );
      if (rows.length) tables.push(rows);
      else bullets.push(...paragraphs(m[0]));
    }

    // Speaker notes
    const notes = [];
    const dir = path.posix.dirname(sp);
    const rels = relsMap(await read(`${dir}/_rels/${path.posix.basename(sp)}.rels`));
    const notesRel = Object.values(rels).find((r) => r.type.endsWith('/notesSlide'));
    if (notesRel) {
      const nx = await read(resolveTarget(dir, notesRel.target));
      if (nx) {
        for (const m of nx.matchAll(/<p:sp[\s>][\s\S]*?<\/p:sp>/g)) {
          if (/<p:ph\b[^>]*type="body"/.test(m[0])) notes.push(...paragraphs(m[0]));
        }
      }
    }

    const lines = [...(title ? [{ text: title, bold: titleBold, title: true }] : []), ...body];
    if (!title && bullets.length) title = bullets.shift();
    if (title || bullets.length || notes.length || tables.length) slides.push({ n, title, bullets, notes, lines, tables });
  }
  if (!slides.length) throw new Error('err.imageOnly');
  return slides;
}
