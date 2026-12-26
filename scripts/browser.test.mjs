import test from 'node:test';
import assert from 'node:assert/strict';
import { getBrowser } from '../src/lib/utils/browser.ts';

const ios = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko)';
const android = 'Mozilla/5.0 (Linux; Android 14; SM-S921B; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/129.0.0.0 Mobile Safari/537.36';
const windows = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/129.0.0.0 Safari/537.36';

for (const [name, ua] of [
  ['LINE', `${ios} Mobile/15E148 Safari Line/14.15.0`],
  ['LINE', `${android} Line/14.15.0/IAB`],
  ['Facebook', `${ios} Mobile/15E148 [FBAN/FBIOS;FBAV/480.0;FBDV/iPhone15,2]`],
  ['Facebook', `${android} [FB_IAB/FB4A;FBAV/480.0;]`],
  ['Messenger', `${ios} Mobile/15E148 [FBAN/MessengerForiOS;FBAV/480.0]`],
  ['Messenger', `${android} [FB_IAB/Orca-Android;FBAV/480.0;]`],
  ['Instagram', `${ios} Mobile/15E148 Instagram 350.0.0 (iPhone15,2; iOS 18_0)`],
  ['iOS App', `${ios} Mobile/15E148`],
  ['Safari', `${ios} Version/18.0 Mobile/15E148 Safari/604.1`],
  ['Chrome', windows],
  ['Edge', `${windows} Edg/129.0.0.0`],
  ['Firefox', 'Mozilla/5.0 (Windows NT 10.0; rv:130.0) Gecko/20100101 Firefox/130.0'],
  ['Unknown', 'something else'],
]) {
  test(`${name}: ${ua.slice(-40)}`, () => assert.equal(getBrowser(ua), name));
}
