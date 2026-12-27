// Paint colours in linear light.
import { hex, linc } from './util.js';
const L = h => linc(hex(h));
export const PAINTS = [0xe9e2cc, 0x1f7f78, 0xe0a02c, 0xb23a28, 0x2f4756, 0xf2f1ec, 0xa9b1b3, 0x23282b, 0x6d7a45, 0x6fa7b8, 0xc8703a, 0x7a2f2a, 0x476a5a, 0xd8c9a0].map(L);
export const paint = L;
export const FIXED = { taxi: [L(0x1f8a80), L(0xf2b632)], warden: [L(0xeef1ec), L(0x1a5a72)], bastion: [L(0x1d4a5c), L(0xeef1ec)], harbor: [L(0xeef1ec), L(0x1a5a72)], bus: [L(0xf2ead2), L(0xd8562f)], heron: [L(0x1f7f78), L(0xf0b63c)] };
