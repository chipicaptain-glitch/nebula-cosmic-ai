// What to film. Times are seconds inside the shot. Actions: ['tap', at, where]  ['touch', from, to, where, dragTo]  ['key', from, to, 'KeyW']  ['do', at, async page => ...]
// where = a CSS selector or [x, y] in page pixels. setup(page, step) prepares the scene; step(n) lets n frames of the game go by.
module.exports = {
  dir: 'game', page: 'index.html', ready: 'window.game', dpr: 2,
  shots: {
    twice: { seconds: 5, settle: 20, acts: [['tap', .35, [760, 380]], ['tap', 1.25, [760, 380]], ['tap', 1.85, [760, 380]], ['tap', 3.43, [760, 380]]] },
    gold: { seconds: 4, setup: async (page, step) => { await page.evaluate('game.score = 26'); await step(112); }, acts: [['tap', .27, [760, 380]], ['tap', 1.18, [760, 380]], ['tap', 1.78, [760, 380]], ['tap', 3.36, [760, 380]]] },
    night: { seconds: 9, setup: async (page, step) => { await page.evaluate('game.score = 48'); await step(60); }, acts: [['tap', .7, '#theme'], ...[2, 2.91, 3.51, 5.09, 6, 6.6].map(t => ['tap', t, [760, 380]])] },
  },
};
