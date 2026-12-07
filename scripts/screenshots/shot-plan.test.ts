import { DRAWER_RUN, VIEWPORTS } from './constants.ts';
import { shotPlan } from './shot-plan.ts';

const plan = shotPlan();

describe('shotPlan', () => {
  it('takes each shot in light and dark', () => {
    expect(plan.map(({ file }) => file)).toEqual([
      'dashboard-desktop-light.png',
      'dashboard-desktop-dark.png',
      'dashboard-drawer-light.png',
      'dashboard-drawer-dark.png',
      'dashboard-rail-light.png',
      'dashboard-rail-dark.png',
      'dashboard-phone-light.png',
      'dashboard-phone-dark.png',
    ]);
  });

  it('opens the drawer on its run through the view URL', () => {
    const drawer = plan.find(({ file }) => file === 'dashboard-drawer-dark.png');
    expect(drawer).toMatchObject({ path: `/?run=${DRAWER_RUN}`, theme: 'dark' });
  });

  it('crops the rail shot to the projects rail', () => {
    const rail = plan.find(({ file }) => file === 'dashboard-rail-light.png');
    expect(rail?.selector).toBe('nav[aria-label="Projects"]');
  });

  it('takes the phone shot at a phone viewport, the rest at desktop', () => {
    expect(
      plan.filter(({ viewport }) => viewport === VIEWPORTS.phone).map(({ file }) => file),
    ).toEqual(['dashboard-phone-light.png', 'dashboard-phone-dark.png']);
  });
});
