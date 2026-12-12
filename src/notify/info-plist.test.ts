import { infoPlist } from './info-plist.ts';

describe('infoPlist', () => {
  it('names the app, its bundle id, executable and icon, with no Dock icon', () => {
    const plist = infoPlist();

    expect(plist).toContain(
      '<key>CFBundleIdentifier</key>\n  <string>dev.sandwright.notifier</string>',
    );
    expect(plist).toContain('<key>CFBundleName</key>\n  <string>sandwright Notifier</string>');
    expect(plist).toContain(
      '<key>CFBundleExecutable</key>\n  <string>sandwright-notifier</string>',
    );
    expect(plist).toContain('<key>CFBundleIconFile</key>\n  <string>AppIcon</string>');
    expect(plist).toContain('<key>LSUIElement</key>\n  <true/>');
  });
});
