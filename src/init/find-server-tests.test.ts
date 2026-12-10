import { findServerTests } from './find-server-tests.ts';

describe('findServerTests', () => {
  it('names Gradle and Maven, whose test workers talk over loopback', () => {
    expect(findServerTests({ files: ['build.gradle.kts', 'app/pom.xml'], contents: {} })).toEqual([
      'Gradle',
      'Maven',
    ]);
    expect(findServerTests({ files: ['settings.gradle'], contents: {} })).toEqual(['Gradle']);
  });

  it('names supertest when package.json depends on it', () => {
    const contents = { 'package.json': '{"devDependencies":{"supertest":"^7.0.0"}}' };
    expect(findServerTests({ files: ['package.json'], contents })).toEqual(['supertest']);
  });

  it('finds nothing in a repo with no such tool', () => {
    const contents = { 'package.json': '{"devDependencies":{"vitest":"^1"}}' };
    expect(findServerTests({ files: ['package.json', 'src/a.ts'], contents })).toEqual([]);
  });
});
