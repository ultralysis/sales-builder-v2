import { axeViolations } from './axe';

describe('axeViolations', () => {
  it('reports a button without an accessible name', async () => {
    const host = document.createElement('div');
    host.innerHTML = '<button type="button"></button>';
    document.body.appendChild(host);

    const violations = await axeViolations(host);

    expect(violations.map((v) => v.id)).toContain('button-name');
    host.remove();
  });

  it('reports nothing for a labelled button', async () => {
    const host = document.createElement('div');
    host.innerHTML = '<button type="button">Continue</button>';
    document.body.appendChild(host);

    expect(await axeViolations(host)).toEqual([]);
    host.remove();
  });
});
