import assert from 'node:assert/strict';
import { sweptBodyBallContact } from '../engine/autonomous/contact-attempts.js';

const body = { p: { x: 0, y: 0 }, r: .3, height: 1.8 };
const eps = 1e-9;
const point = (x, y, z) => ({ x, y, z });
const contact = (from, to, player = body, prior = player.p) =>
  sweptBodyBallContact(from, to, player, prior);
const near = (a, b) => assert.ok(Math.abs(a - b) < eps, `${a} != ${b}`);

// Rising ball: valid contact at entry, above the body at closest approach.
const rising = contact(point(-.4, 0, 1.8), point(.4, 0, 2.5));
assert.ok(rising); near(rising.fraction, 0);
// Descending ball: too high at closest approach, valid later in the same step.
const falling = contact(point(-.4, 0, 2.5), point(.4, 0, 1.8));
assert.ok(falling); near(falling.fraction, (2.5 - 1.91) / .7);
// A normal planar sweep returns first contact, not closest approach.
const crossing = contact(point(-1, 0, 1), point(1, 0, 1));
assert.ok(crossing); near(crossing.fraction, (1 - .41) / 2);
// Both the ball and player move. The relative sweep must still work.
const moving = contact(point(-1, 0, 1), point(1, 0, 1),
  { ...body, p: { x: 1, y: 0 } }, { x: -1, y: 0 });
assert.ok(moving); near(moving.fraction, 0);
// A stationary planar overlap becomes vertically eligible mid-step.
const vertical = contact(point(0, 0, 2.5), point(0, 0, 1));
assert.ok(vertical); near(vertical.fraction, (2.5 - 1.91) / 1.5);
assert.equal(contact(point(-1, 0, 2.5), point(1, 0, 2.5)), null);
assert.equal(contact(point(-1, 1, 1), point(1, 1, 1)), null);
assert.equal(contact(point(-1, 0, -.5), point(1, 0, -.5)), null);
// Horizontal and vertical eligibility occur in disjoint intervals.
assert.equal(contact(point(-2, 0, 1), point(0, 0, 3)), null);
// A hit entirely after the end of the tick must not be returned.
assert.equal(contact(point(-2, 0, 1), point(-1, 0, 1)), null);
console.log('10 swept body/ball geometry checks passed');
