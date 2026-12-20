# Changelog

## [2.0.0](https://github.com/Lucas-Bur/effect-memfs/compare/effect-memfs-v1.2.1...effect-memfs-v2.0.0) (2026-12-20)


### ⚠ BREAKING CHANGES

* Effect 4.2.1 or later within v4 is required. File handles and stat metadata follow the stable Effect FileSystem API.

### Features

* migrate to stable Effect 4.2.1 ([#9](https://github.com/Lucas-Bur/effect-memfs/issues/9)) ([666d055](https://github.com/Lucas-Bur/effect-memfs/commit/666d05526f0617db998ec5df5730578e07e4fdc7))

## [1.2.1](https://github.com/Lucas-Bur/effect-memfs/compare/effect-memfs-v1.2.0...effect-memfs-v1.2.1) (2026-07-15)


### Bug Fixes

* resolve relative paths from virtual cwd ([d3b53fa](https://github.com/Lucas-Bur/effect-memfs/commit/d3b53fa95b12f193692a2a874a896f5f6d0a73b2))

## [1.2.0](https://github.com/Lucas-Bur/effect-memfs/compare/effect-memfs-v1.1.1...effect-memfs-v1.2.0) (2026-07-15)


### Features

* derive in-memory layer from another FileSystem ([#5](https://github.com/Lucas-Bur/effect-memfs/issues/5)) ([f5acef5](https://github.com/Lucas-Bur/effect-memfs/commit/f5acef57da9bc73e3be6a192b479401db01158cf))

## [1.1.1](https://github.com/Lucas-Bur/effect-memfs/compare/effect-memfs-v1.1.0...effect-memfs-v1.1.1) (2026-06-26)


### Bug Fixes

* add --no-git-checks to publish workflow, show nested JSON in README ([ed77fc6](https://github.com/Lucas-Bur/effect-memfs/commit/ed77fc6eb57fe00d8a8d7d7a36dd025b6520b965))

## [1.1.0](https://github.com/Lucas-Bur/effect-memfs/compare/effect-memfs-v1.0.0...effect-memfs-v1.1.0) (2026-06-26)


### Features

* add cross-validation suite against NodeFileSystem ([32d630f](https://github.com/Lucas-Bur/effect-memfs/commit/32d630f70dca2ffbe00e1d4bd25bc48c514f63ba))

## [1.0.0](https://github.com/Lucas-Bur/effect-memfs/compare/effect-memfs-v0.2.0...effect-memfs-v1.0.0) (2026-06-26)


### ⚠ BREAKING CHANGES

* merge layerWith into layer, layer now takes optional initialFiles

### Features

* merge layerWith into layer, layer now takes optional initialFiles ([0948b22](https://github.com/Lucas-Bur/effect-memfs/commit/0948b22c50b3aaf7a31aa4c875942e474c6f3096))

## [0.2.0](https://github.com/Lucas-Bur/effect-memfs/compare/effect-memfs-v0.1.0...effect-memfs-v0.2.0) (2026-06-26)


### Features

* initial implementation ([d627783](https://github.com/Lucas-Bur/effect-memfs/commit/d627783f249153030ed92752cd626ed8ecfca299))


### Bug Fixes

* add pnpm version to action-setup ([820cf22](https://github.com/Lucas-Bur/effect-memfs/commit/820cf2282bec39778e5f7ce82cefd2ae3a4636c8))
* added tooling ([79a8e26](https://github.com/Lucas-Bur/effect-memfs/commit/79a8e269cbcd7a5062a345065f238e6893255c6c))
