'use strict';
/* Run a browser test as if it were another day: preload this, and every page the
   test opens sees FAKE_DATE as now (the clock still runs). The test scripts are not
   changed. The regression suite failed from 12/26 to 1/15, when the すごろく board
   wears its New Year look, and nobody could have known until that week — so CI runs
   it on the days the app behaves differently, too.

   Usage: FAKE_DATE=2027-01-02T10:00:00 node -r ./tools/with-date.cjs tools/run-tests.cjs */
const target = new Date(process.env.FAKE_DATE || '');
if (!Number.isFinite(target.getTime())) throw new Error('with-date: set FAKE_DATE to a date, e.g. 2027-01-02T10:00:00');
const offset = target.getTime() - Date.now();
const pw = require('playwright');
const shift = o => {
  const D = Date;
  function N(...a){ return new.target ? (a.length ? new D(...a) : new D(D.now() + o)) : new D(D.now() + o).toString(); }
  N.prototype = D.prototype; N.now = () => D.now() + o; N.parse = D.parse; N.UTC = D.UTC;
  window.Date = N;
};
const launch = pw.chromium.launch.bind(pw.chromium);
pw.chromium.launch = async (...args) => {
  const browser = await launch(...args);
  const newContext = browser.newContext.bind(browser);
  browser.newContext = async (...a) => { const c = await newContext(...a); await c.addInitScript(shift, offset); return c; };
  browser.newPage = async o => (await browser.newContext(o)).newPage();
  return browser;
};
console.log('with-date: pages see ' + target.toString());
