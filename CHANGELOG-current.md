## [2.11.1](https://github.com/landoftherair/lotr2/compare/v2.11.0...v2.11.1) (2026-12-23)


### Bug Fixes

* **char:** travellers no longer get 100 MP for free ([c050732](https://github.com/landoftherair/lotr2/commit/c050732bdde0bbd926c95d03e2b522f58ee11f89))
* **combat:** martial agility now works ([e57aa57](https://github.com/landoftherair/lotr2/commit/e57aa57a72a9e362bd7abc50a92cb9156cdd1510))
* **core:** loudly scream when the server can't find content ([ab39a01](https://github.com/landoftherair/lotr2/commit/ab39a01efeeee3c4d49a20b6c0a02294201b157a))
* **core:** traits are (string|null)[] ([2ac3f75](https://github.com/landoftherair/lotr2/commit/2ac3f75c9999fd6f041654e9b9433bbaac95fa0b))
* **death:** players that die should still be able to lose skill (eats) ([60f45e3](https://github.com/landoftherair/lotr2/commit/60f45e3cbf0b4442151febd7629fdc373b41f6d0))
* **equip:** equip spells will cast from ring/robes ([c9a9bdc](https://github.com/landoftherair/lotr2/commit/c9a9bdcacf469ecbfc9dcd49c9e27a52a8fb4e84))
* **festival:** recalcualte after they start rather than waiting after broadcasting messages ([118aa16](https://github.com/landoftherair/lotr2/commit/118aa16e31bb7adf2f9191e3350bd5bdcb1f694d))
* **gm:** eval will now use external packages again ([19f0a23](https://github.com/landoftherair/lotr2/commit/19f0a2392005b3231ec44ca443719c669191cff4))
* **gm:** fix allegiance command accepting bad values ([a9c19a2](https://github.com/landoftherair/lotr2/commit/a9c19a235bf80b7badab621f547087cb43fa8e55))
* **gm:** respawn command works better ([38a8d42](https://github.com/landoftherair/lotr2/commit/38a8d42d9385429055e5bd009fd34da4ccfd8161))
* **gm:** respawning by name works better now, too ([a0f78d6](https://github.com/landoftherair/lotr2/commit/a0f78d6da156ec1834897723196c7f91fe4dbb7b))
* **ground:** deposit from ground now takes whole stacks ([4163f39](https://github.com/landoftherair/lotr2/commit/4163f396ec35095137eccc07d952299901ab9816))
* **inventory:** invalid material storage items should be called out ([9d34d43](https://github.com/landoftherair/lotr2/commit/9d34d4327990def03d0de8f921ae4bf15048106f))
* **inventory:** move items from o/w, bail when there is no item ([a5741fc](https://github.com/landoftherair/lotr2/commit/a5741fc518aaf179756c542afd42f380afe9271c))
* **items:** better messaging for full pouches and material storage ([2cd8845](https://github.com/landoftherair/lotr2/commit/2cd88456ff6181b08373f1cb663db5242560a56c))
* **merchant:** it is no longer possible to daily buy something and not get it ([a530d71](https://github.com/landoftherair/lotr2/commit/a530d71ee517101f505a83b6e0201d7cff29a7fb))
* **perf:** improve map send performance substantially ([1cb53f4](https://github.com/landoftherair/lotr2/commit/1cb53f441998e82a43427cc9515a37aaa0c5ea9c))
* **perf:** improve spawner perf slightly ([cb8c5f9](https://github.com/landoftherair/lotr2/commit/cb8c5f9b4a4d082c758052cdd770a9a435f40b88))
* **quest:** ensure quest completion messages get sent ([f56475d](https://github.com/landoftherair/lotr2/commit/f56475dabdb10feec1e1d5bba3be837e0657419e))
* **spell:** cleave can now apply bleeding correctly ([ef33bb6](https://github.com/landoftherair/lotr2/commit/ef33bb69ccd6273c0a233cef0cca6bfce7470c6f))
* **spell:** don't double-charge mp for single target aoe spell casts ([79a5bd0](https://github.com/landoftherair/lotr2/commit/79a5bd087507d5a6c349aee1f491b32320873f76))
* **spell:** fix darkness, light, etc spells ([2a50a15](https://github.com/landoftherair/lotr2/commit/2a50a153da75ef7e63230bd0ee6f33838983841c))
* **spell:** spellcasting gives the correct skill when casting it, whoops! ([f1a8035](https://github.com/landoftherair/lotr2/commit/f1a80354b17c59695f19ce5b93a2c172feb6af85))
* **tester:** gearup command should be a bit smarter about comparisons ([19ceace](https://github.com/landoftherair/lotr2/commit/19ceace4a745d149a6a7afc7cdd6fda3d65d174b))
* **trait:** blind should use the correct trait for extending blind ([52edce2](https://github.com/landoftherair/lotr2/commit/52edce29381d68a3d79c506f67b464299d2af002))
* **trait:** combat fortitude now works, and stunning can now happen ([8d62137](https://github.com/landoftherair/lotr2/commit/8d621379d59e37ed72028f35725e34931b65caa7))
* **trait:** strong mind shoudl really use int ([9e273a6](https://github.com/landoftherair/lotr2/commit/9e273a6a573b6fcb726b57c70e707ef19453d76e))
* **trait:** unlearning/relearning traits is now more stable ([2e40d8b](https://github.com/landoftherair/lotr2/commit/2e40d8b29fe8facfa9ce34a51cbe69fb42ed16a8))
* **ui:** improve perf of animated tiles in ui ([bbbb135](https://github.com/landoftherair/lotr2/commit/bbbb1350dbea7b370cd9851ed2e64663813239d5))
* **ui:** improve perf of offscreen tiles ([8e6e31e](https://github.com/landoftherair/lotr2/commit/8e6e31eb519b3831036371269899db1df80adff2))
* **ui:** trait description is no longer wroooooooong ([c8a7dfc](https://github.com/landoftherair/lotr2/commit/c8a7dfc84cf60869623ac9af8871f6cefab9a37d))



