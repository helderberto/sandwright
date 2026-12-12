import { NOTIFIER_BUNDLE_ID, NOTIFIER_EXECUTABLE, NOTIFIER_NAME } from './constants.ts';

const entries = [
  ['CFBundleIdentifier', NOTIFIER_BUNDLE_ID],
  ['CFBundleName', NOTIFIER_NAME],
  ['CFBundleDisplayName', NOTIFIER_NAME],
  ['CFBundleExecutable', NOTIFIER_EXECUTABLE],
  ['CFBundleIconFile', 'AppIcon'],
  ['CFBundlePackageType', 'APPL'],
  ['CFBundleShortVersionString', '1.0'],
  ['CFBundleVersion', '1'],
  ['LSMinimumSystemVersion', '11.0'],
] as const;

// The notifier's Info.plist. LSUIElement keeps it out of the Dock.
export const infoPlist = () =>
  [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">',
    '<plist version="1.0">',
    '<dict>',
    ...entries.map(([key, value]) => `  <key>${key}</key>\n  <string>${value}</string>`),
    '  <key>LSUIElement</key>\n  <true/>',
    '</dict>',
    '</plist>',
    '',
  ].join('\n');
