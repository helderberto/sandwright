import type { Stack } from '#/shared';

const entry = (stack: Partial<Stack> & Pick<Stack, 'name' | 'markers'>): Stack => ({
  setup: [],
  checks: [],
  cache: {},
  env: {},
  toolchainPaths: [],
  toolchainEnv: {},
  requires: [],
  installHint: '',
  ...stack,
});

// Version managers installed as a git clone hold a .git, which no mount may expose. Each lists the
// subfolders its shims need to run: the installs, the shims and the manager's own scripts.
const PYENV = ['versions', 'shims', 'bin', 'libexec', 'plugins', 'pyenv.d', 'version'].map(
  (folder) => `~/.pyenv/${folder}`,
);
const RBENV = ['versions', 'shims', 'bin', 'libexec', 'plugins', 'rbenv.d', 'version'].map(
  (folder) => `~/.rbenv/${folder}`,
);

const GRADLE_CHECK = 'if [ -x ./gradlew ]; then ./gradlew test; else gradle test; fi';

// The one table of stacks sandwright knows. A language or toolchain is named here and nowhere
// else, so supporting a new one is a new entry. A user's config adds entries of the same shape.
// Cache folders lie under the run's box home; toolchain paths are read-only on the host.
export const BUILT_IN_STACKS: readonly Stack[] = [
  entry({
    name: 'node',
    markers: ['package.json'],
    requires: ['node'],
    installHint: 'install Node from https://nodejs.org, or with nvm, mise or asdf',
    toolchainPaths: ['~/.nvm/versions'],
    rerun: {
      failedFile: String.raw`^\s*FAIL\s+(?:\|[^|]*\|\s+)?(\S+\.(?:test|spec)\.[cm]?[jt]sx?)`,
      command: 'npm exec -- vitest run --no-file-parallelism {files}',
      dependency: 'vitest',
    },
  }),
  entry({
    name: 'bun',
    markers: ['bun.lock', 'bun.lockb'],
    cache: { BUN_INSTALL_CACHE_DIR: '.bun/install/cache' },
    requires: ['bun'],
    installHint: 'curl -fsSL https://bun.sh/install | bash',
    toolchainPaths: ['~/.bun/bin'],
  }),
  entry({
    name: 'deno',
    markers: ['deno.json', 'deno.jsonc'],
    checks: ['deno test'],
    cache: { DENO_DIR: '.deno' },
    requires: ['deno'],
    installHint: 'brew install deno, or https://deno.land/install',
    toolchainPaths: ['~/.deno/bin'],
  }),
  entry({
    name: 'go',
    markers: ['go.mod'],
    setup: ['go mod download'],
    checks: ['go vet ./...', 'go test ./...'],
    cache: { GOPATH: 'go' },
    env: { GOFLAGS: '-modcacherw' },
    requires: ['go'],
    installHint: 'brew install go, or https://go.dev/dl',
  }),
  entry({
    name: 'rust',
    markers: ['Cargo.toml'],
    setup: ['cargo fetch'],
    checks: ['cargo test'],
    cache: { CARGO_HOME: '.cargo' },
    requires: ['cargo'],
    installHint: "curl --proto '=https' --tlsv1.2 -sSf https://sh.rustup.rs | sh",
    toolchainPaths: ['~/.rustup', '~/.cargo/bin'],
    toolchainEnv: { RUSTUP_HOME: '~/.rustup' },
  }),
  entry({
    name: 'python-uv',
    markers: ['uv.lock'],
    setup: ['uv sync'],
    checks: ['uv run pytest'],
    cache: { UV_CACHE_DIR: '.cache/uv', PIP_CACHE_DIR: '.cache/pip' },
    requires: ['uv'],
    installHint: 'brew install uv, or curl -LsSf https://astral.sh/uv/install.sh | sh',
    toolchainPaths: ['~/.local/share/uv/python', ...PYENV],
    toolchainEnv: { PYENV_ROOT: '~/.pyenv' },
  }),
  entry({
    name: 'python-poetry',
    markers: ['poetry.lock'],
    setup: ['poetry install'],
    checks: ['poetry run pytest'],
    cache: { POETRY_CACHE_DIR: '.cache/poetry', PIP_CACHE_DIR: '.cache/pip' },
    requires: ['poetry'],
    installHint: 'pipx install poetry, or https://python-poetry.org/docs/#installation',
    toolchainPaths: PYENV,
    toolchainEnv: { PYENV_ROOT: '~/.pyenv' },
  }),
  entry({
    name: 'python-pip',
    markers: ['requirements.txt'],
    setup: ['python3 -m venv .venv', '.venv/bin/pip install -r requirements.txt'],
    checks: ['.venv/bin/python -m pytest'],
    cache: { PIP_CACHE_DIR: '.cache/pip' },
    requires: ['python3'],
    installHint: 'brew install python, or apt install python3 python3-venv',
    toolchainPaths: PYENV,
    toolchainEnv: { PYENV_ROOT: '~/.pyenv' },
  }),
  entry({
    name: 'ruby',
    markers: ['Gemfile'],
    setup: ['bundle install'],
    checks: ['bundle exec rake test'],
    cache: { BUNDLE_PATH: '.bundle/gems', GEM_HOME: '.gem', BUNDLE_USER_HOME: '.bundle' },
    requires: ['bundle'],
    installHint: 'brew install ruby, or apt install ruby-full, then gem install bundler',
    toolchainPaths: [...RBENV, '/Library/Ruby'],
    toolchainEnv: { RBENV_ROOT: '~/.rbenv' },
  }),
  entry({
    name: 'gradle',
    markers: ['build.gradle', 'build.gradle.kts'],
    checks: [GRADLE_CHECK],
    cache: { GRADLE_USER_HOME: '.gradle' },
    // A daemon listens on a loopback port, which Seatbelt refuses. Gradle builds in its own process
    // only when the client JVM runs with the heap flags the build asks for, so both get the same.
    env: {
      GRADLE_OPTS:
        '-Dorg.gradle.daemon=false -Dorg.gradle.jvmargs="-Xmx1g -Xms256m" -Xmx1g -Xms256m',
    },
    requires: ['java'],
    installHint: 'install a JDK (brew install openjdk) and Gradle (brew install gradle)',
    // A distro JDK links its security and config files into /etc/java-<version>.
    toolchainPaths: ['~/.sdkman/candidates', '/etc/java-*'],
  }),
  entry({
    name: 'maven',
    markers: ['pom.xml'],
    checks: ['mvn -B test'],
    cache: { MAVEN_USER_HOME: '.m2' },
    requires: ['java', 'mvn'],
    installHint: 'install a JDK (brew install openjdk) and Maven (brew install maven)',
    toolchainPaths: ['~/.sdkman/candidates', '/etc/java-*'],
  }),
  entry({
    name: 'php',
    markers: ['composer.json'],
    setup: ['composer install'],
    checks: ['composer test'],
    cache: { COMPOSER_HOME: '.composer' },
    requires: ['php', 'composer'],
    installHint: 'brew install php composer',
    // The ini files that load extensions such as phar and mbstring, which composer needs.
    toolchainPaths: ['/etc/php'],
  }),
  entry({
    name: 'dotnet',
    markers: ['*.sln', '*.csproj', '*.fsproj'],
    setup: ['dotnet restore'],
    checks: ['dotnet test'],
    cache: { NUGET_PACKAGES: '.nuget/packages', DOTNET_CLI_HOME: '.dotnet' },
    env: { DOTNET_NOLOGO: '1', DOTNET_CLI_TELEMETRY_OPTOUT: '1' },
    requires: ['dotnet'],
    installHint: 'brew install dotnet-sdk, or https://dot.net/download',
    toolchainPaths: ['~/.dotnet'],
  }),
  entry({
    name: 'elixir',
    markers: ['mix.exs'],
    setup: [
      'mix local.hex --force --if-missing',
      'mix local.rebar --force --if-missing',
      'mix deps.get',
    ],
    checks: ['mix test'],
    cache: { MIX_HOME: '.mix', HEX_HOME: '.hex' },
    requires: ['mix'],
    installHint: 'brew install elixir, or https://elixir-lang.org/install.html',
  }),
  entry({
    name: 'mise',
    markers: ['mise.toml', '.mise.toml'],
    requires: ['mise'],
    installHint: 'brew install mise, or https://mise.jdx.dev/getting-started.html',
    toolchainPaths: ['~/.local/share/mise'],
    toolchainEnv: { MISE_DATA_DIR: '~/.local/share/mise' },
  }),
];
