import { injectCsrf } from './inject-csrf.ts';

describe('injectCsrf', () => {
  it('puts the token in a meta tag at the end of the head', () => {
    expect(injectCsrf({ html: '<html><head><title>x</title></head></html>', token: 'abc' })).toBe(
      '<html><head><title>x</title><meta name="sandwright-csrf" content="abc"></head></html>',
    );
  });

  it('leaves the page alone without a token', () => {
    expect(injectCsrf({ html: '<head></head>', token: null })).toBe('<head></head>');
  });
});
