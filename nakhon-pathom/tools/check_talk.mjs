// node tools/check_talk.mjs — what the chat lets through, and that every question has four different answers
import assert from 'node:assert/strict';
globalThis.document = { getElementById: () => null, createElement: () => ({}) };
const { linked, tame } = await import('../web/js/talk.js'), { ASK, order } = await import('../web/js/quiz.js');
for (const t of ['www.abc.com', 'ไป abc.com นะ', 'https://x', 'โทร ' + tame('๐๘๑-๒๓๔-๕๖๗๘')]) assert(linked(t), t);
for (const t of ['สวัสดี', 'ปี 2026-2027', 'เจอกัน 12.30 น.', 'ได้ 1000000 เหรียญ', 'หีบสมบัติ', 'สัดส่วน']) { assert(!linked(t), t); assert.equal(tame(t), t); }
assert.equal(tame('f u c k ไป'), '*** ไป'); assert.equal(tame('ก'.repeat(50)), 'กกก');
for (const a of ASK) assert(a.length === 6 && new Set(a.slice(1, 5)).size === 4, a[0]);
for (let i = 0; i < 50; i++) assert.deepEqual([...order(1.8e12 + i * 999)].sort(), [1, 2, 3, 4]); console.log('ok');
