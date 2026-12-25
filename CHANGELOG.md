## [2.11.2](https://github.com/landoftherair/lotr2/compare/v2.11.1...v2.11.2) (2026-12-25)


### Bug Fixes

* **agro:** reset agro in many more cases ([b956c54](https://github.com/landoftherair/lotr2/commit/b956c54a65db5c91552c9439f805624c42539a5f))
* **combat:** dead defenders need not have effects applied to them ([bbaabb2](https://github.com/landoftherair/lotr2/commit/bbaabb26a142553c6f272f3e40224e481a890437))
* **combat:** healing should not contribute to npc violence ([3f46af1](https://github.com/landoftherair/lotr2/commit/3f46af105088b5396e8e4eac95a2306b8aa0e3a8))
* **combat:** lower number of item creations per combat substantially ([ff12457](https://github.com/landoftherair/lotr2/commit/ff12457bdaa556a3306dcaf56e7d4a17994c1d6b))
* **combat:** weapons that cast spells should not give skill for it ([655fbac](https://github.com/landoftherair/lotr2/commit/655fbac1322df0747a43ecdc2c284ba36c2f8ae3))
* **core:** fix tick speed of game / delays causing things to slow down ([b96b67a](https://github.com/landoftherair/lotr2/commit/b96b67af4902a5a6420e9d2b05842b5299eba8ac))
* **core:** make it so item stat order doesn't matter for sums ([bf33f13](https://github.com/landoftherair/lotr2/commit/bf33f1368d12abb71746695b32783337367f9efa))
* **core:** make luck bonus matter agian... whoops! ([c65686d](https://github.com/landoftherair/lotr2/commit/c65686d6fa24a7039e6dd5338b3b89e7e8f1e8f2))
* **core:** npcs killing npcs and giving rep should not cause system errors ([eca520b](https://github.com/landoftherair/lotr2/commit/eca520bd11ca2c8be5e747a2f89edbdbdb507ecf))
* **core:** password logins are async rather than sync ([f2938de](https://github.com/landoftherair/lotr2/commit/f2938de77d2b754fda690d21ee595a4a8f060f7f))
* **core:** prevent char list corruption with better busy tracking ([e17f56f](https://github.com/landoftherair/lotr2/commit/e17f56f577142b260010b08b27021839406e6c30))
* **core:** rolls that are 100% now always succeed ([6a695ac](https://github.com/landoftherair/lotr2/commit/6a695aca6739700595190bfe3c66b164055517ba))
* **db:** more database indexes ([4690d6a](https://github.com/landoftherair/lotr2/commit/4690d6a11a72722308d94c5af9d738a01cfb6e02))
* **event:** fix thanksgiving turkey shoot event ([14ea471](https://github.com/landoftherair/lotr2/commit/14ea471b34eb1f551fb3a48c71b9f3b9629fe4f5))
* **events:** always set cooldowns on events ([5b541f6](https://github.com/landoftherair/lotr2/commit/5b541f6db508dcd464bfa42805166e7e3e128cf7))
* **gm:** blocking game should be a permanent thing, only fixed by a restart ([a725c8d](https://github.com/landoftherair/lotr2/commit/a725c8d4bee8ea39a9082a9a54e611306bd31f9c))
* **ground:** only do a deep clone for items that are uniquely landing on the ground ([e4aca78](https://github.com/landoftherair/lotr2/commit/e4aca78d2c01558bca04ca9649e0a8b7815caf32))
* **ground:** save treasure chests and party names for maps that need them ([fa4200a](https://github.com/landoftherair/lotr2/commit/fa4200a8970d1f053659dec577e215919e079440))
* **guild:** guild kick/disband works correctly for accounts with multiple guilds, whoops ([0e7cb0f](https://github.com/landoftherair/lotr2/commit/0e7cb0f038231b5afd2e2b3dab617b22093b398a))
* **guild:** guilds refund cost if they fail to create ([b23080f](https://github.com/landoftherair/lotr2/commit/b23080f53fcb66dc09924800a237d286d8c6dca6))
* **item:** empty boxes should disappear when used ([8322f83](https://github.com/landoftherair/lotr2/commit/8322f8324fee233e5e7497e3876731fee6aaf73c))
* **item:** fix endless vials being filled with other things ([1fe8ea6](https://github.com/landoftherair/lotr2/commit/1fe8ea6d1f0eca53e860cab0375c0959aa96f591))
* **item:** negative ounces actually do not run out ([2051847](https://github.com/landoftherair/lotr2/commit/20518473e17d8a8b2bcf0936a9b23ecc604313da))
* **items:** can't write or apply with items that can't be used ([e67494f](https://github.com/landoftherair/lotr2/commit/e67494f3f27f35c67d83c6ec796743dffd632eca))
* **loot:** drop pool should do replacement correctly ([4a8b760](https://github.com/landoftherair/lotr2/commit/4a8b760ab39b649bb2492033bfcd43df8d859b28))
* **loot:** without replacement should work correctly for loot picking ([7971d64](https://github.com/landoftherair/lotr2/commit/7971d6426bc362da2b3afab8b66c51d50dbfcf15))
* **mug:** cannot be done from a distance ([efad590](https://github.com/landoftherair/lotr2/commit/efad5906cc560d8de9444bb37045c9556b26ddb9))
* **net:** actually have ban work as expected ([7da7845](https://github.com/landoftherair/lotr2/commit/7da78455778c85320adccd30d08fbe836abb1d75))
* **net:** actually use rate limiter ([fdd1116](https://github.com/landoftherair/lotr2/commit/fdd1116d5495e4979f8edf65c97eba505670d64b))
* **net:** allow connections to have better tracking on concurrency ([4187a6b](https://github.com/landoftherair/lotr2/commit/4187a6b4ee579b3c3d042e087b854f3e7eb83361))
* **net:** disallow reserved names as usernames + clean up some web work ([3a4452b](https://github.com/landoftherair/lotr2/commit/3a4452bbfca9d7fb8ade90f4cb27fc6889e2ddbb))
* **net:** max payload size for clients to prevent flooded buffers ([39c9e79](https://github.com/landoftherair/lotr2/commit/39c9e79eaac09decde9a44b88ac6798c3c788ff9))
* **net:** random clients cannot send gm commands over socket ([d866784](https://github.com/landoftherair/lotr2/commit/d866784c482cc5342e4f810de2a19446803637af))
* **net:** store ips correctly on login ([de97b33](https://github.com/landoftherair/lotr2/commit/de97b339fb85c2b1db436c5f8e6249ab2740b87b))
* **npc:** clean up extra cycles spent on target checking ([a251564](https://github.com/landoftherair/lotr2/commit/a251564cc5bb2251c604838639a141709cc47f01))
* **npc:** clear old agro when it's gone for long enough ([808b6f7](https://github.com/landoftherair/lotr2/commit/808b6f7a524eab0f07785b6e13580416c89bd025))
* **npc:** npcs no longer double-lose MP ([ba3f29b](https://github.com/landoftherair/lotr2/commit/ba3f29bbaec94f272f65db3b539dd801288e1ea8))
* **npc:** npcs that die fakely also reset agro ([330f662](https://github.com/landoftherair/lotr2/commit/330f662285f9a92feac51dae20e07609cbf68262))
* **npc:** npcs will no longer drink a potion if they're dead ([6bfb4db](https://github.com/landoftherair/lotr2/commit/6bfb4dbe9bfa4d71d198d3b20943fc86b1670aeb))
* **npc:** npcs will now reject coin if you can't pay them enough to get training ([516dc2a](https://github.com/landoftherair/lotr2/commit/516dc2a89d1fcd706fe6c7523e788502806e994c))
* **npc:** re-path NPCs that go off the path for whatever reason ([bf9e518](https://github.com/landoftherair/lotr2/commit/bf9e518d095e4c26dce5d0bd08578bca28186c80))
* **npc:** reset sedgwick/ranata triggers if they get to 100% hp ([c08202b](https://github.com/landoftherair/lotr2/commit/c08202bed4097dfc404b0fe586f5aa3ce0c470d3))
* **npc:** sedgwick/ranata will not fire multiple ai ticks of things at once if they're phased multiple times at once ([34cb90f](https://github.com/landoftherair/lotr2/commit/34cb90f75c6b6d037df55007bdd58c32ae8180e4))
* **npc:** smith should always charge at least 100 gold ([fa9b517](https://github.com/landoftherair/lotr2/commit/fa9b5170dcf9bb990610105f70922d154fe3e02c))
* **player:** if no skill cast, don't unflag skills/flag other skills ([f6b4330](https://github.com/landoftherair/lotr2/commit/f6b4330822770173425537f7f81a30a5758b72aa))
* **skill:** skills should not give 0 gains, in a lot of cases ([5924eda](https://github.com/landoftherair/lotr2/commit/5924eda03dbee306e32511b3e2e532014fb9cfcd))
* **spawner:** fix elite spawning so they spawn more frequently ([25219f9](https://github.com/landoftherair/lotr2/commit/25219f96bcf43c60baa56609f3fadff703664a32))
* **spawner:** fix npc leashing ([f8ecbb8](https://github.com/landoftherair/lotr2/commit/f8ecbb8b0ce2c9ac4083489fca828a2a617f2b53))
* **spell:** chain heal picks lowest health next, rather than random ([6233759](https://github.com/landoftherair/lotr2/commit/62337594e9d09a1d7cf7b13d1929cb3b2d394cf9))
* **spell:** conjure sword will churn before consuming mp ([04a7e2d](https://github.com/landoftherair/lotr2/commit/04a7e2d600a30f9494e79d9cfbb2b57141550286))
* **spell:** multi-target cooldown spells now hit all targets correctly ([dcaed61](https://github.com/landoftherair/lotr2/commit/dcaed610651f202dee491c8acf1b24c7a3c448f4))
* **spell:** spellcast fixes for multi-target spells ([31acde7](https://github.com/landoftherair/lotr2/commit/31acde7ee3c4c476fc307620330c603b2aba0f76))
* **spell:** spells cooling down will not consume items ([6934367](https://github.com/landoftherair/lotr2/commit/6934367a696c89671001b3574e2aa539967d74cf))
* **spell:** teleport refund will give the correct amount of mp back ([88b0aad](https://github.com/landoftherair/lotr2/commit/88b0aad6a7270a2444fd1f377bb280e8f48ec56f))
* **trait:** big belt no longer gives an extra belt slot ([43beabf](https://github.com/landoftherair/lotr2/commit/43beabf64db4cdbea3b60649b6d2e4a545f7cd01))


### Features

* **core:** improved logging ([75de233](https://github.com/landoftherair/lotr2/commit/75de2332b0a66eb8c25c38919720244e35ff6257))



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



# [2.11.0](https://github.com/landoftherair/lotr2/compare/v2.10.0...v2.11.0) (2026-12-07)


### Bug Fixes

* **account:** fix subscription dates sometimes ending prematurely (with trials) ([6d90bc3](https://github.com/landoftherair/lotr2/commit/6d90bc33b8514ba2dc4ddf8815b1b0528c926194))
* **ai:** fix ticks seen for npcs ([c97d43b](https://github.com/landoftherair/lotr2/commit/c97d43bad3fe4dd6e25a24c7227f7c4a56570d35))
* **auth:** all usernames must actually be strings ([ddfcb0d](https://github.com/landoftherair/lotr2/commit/ddfcb0df1484c6bb2c1a80f964700033497557e8))
* **auth:** fix login allowing non-string things for username/pw ([7ea46cb](https://github.com/landoftherair/lotr2/commit/7ea46cb2e672a058a5605e98071c88f08c6cd218))
* **build:** fix potentially getting an extra build slot by specifying the number directly ([0277e9f](https://github.com/landoftherair/lotr2/commit/0277e9f00211bb902f8805137f4d01a4ba7ba429))
* **builds:** save the real new name when renaming ([eaffa85](https://github.com/landoftherair/lotr2/commit/eaffa855ca13cb5ed1757069bf433c3fdf633193))
* **codes:** redeem could let users claim anything, whoops! ([b060a3b](https://github.com/landoftherair/lotr2/commit/b060a3b9d5230c2376d500969cdd06a0f98100b3))
* **combat:** physical attacks should not pass their direct args along, they should copy ([81b4244](https://github.com/landoftherair/lotr2/commit/81b42440469f2ad0d24b1f8cf1302963d6b29146))
* **combat:** remove mirror image when charges hit 0 ([be42527](https://github.com/landoftherair/lotr2/commit/be42527ee716643d9e81e37206280c6c1cc1ad45))
* **combat:** shield defense should check shield, not the blocker ([fb01ff1](https://github.com/landoftherair/lotr2/commit/fb01ff1c7bf9d601dd851178891ac37841fe15a9))
* **combat:** wil should only reduce damage if it's not healing ([0e071e2](https://github.com/landoftherair/lotr2/commit/0e071e2c31917a4f0024cb87f22f7699aa9c685a))
* **command:** default js object props should not register as commands ([db2bc3c](https://github.com/landoftherair/lotr2/commit/db2bc3cbc38a57f0cef79f9819afc2c80b90ab4e))
* **command:** depositall should not go over material cap by 1 ([f96e21a](https://github.com/landoftherair/lotr2/commit/f96e21a749014cc7064cbb7bcb6b792bd6717739))
* **command:** fill should only fill if there's something to fill ([f10cce4](https://github.com/landoftherair/lotr2/commit/f10cce46fcadc23268ec4355ecd4e46f734721e5))
* **command:** fix [@updatecontent](https://github.com/updatecontent) ([3b1f511](https://github.com/landoftherair/lotr2/commit/3b1f51154faf17b8b1b59953ef2b585dc0911014))
* **command:** locker command parsing shouldn't error ([3f3b73b](https://github.com/landoftherair/lotr2/commit/3f3b73be3231472dc7362045ab67564b8ce31822))
* **command:** partysay fixes ([3629e97](https://github.com/landoftherair/lotr2/commit/3629e97b17720e6e8cc945cea66ea321e1845f65))
* **command:** prev page no longer stops one page early ([57b0fff](https://github.com/landoftherair/lotr2/commit/57b0fff641fc9851759bcd4d2b47209643b844bc))
* **command:** privatesay should not rip out everything by comma ([c4a2e8b](https://github.com/landoftherair/lotr2/commit/c4a2e8b648056851535e12a28e0944da85f697d1))
* **command:** should not be able to quaff while dying ([90e2ed7](https://github.com/landoftherair/lotr2/commit/90e2ed7e3265586cee35bf46a88e5fbffdc54cd0))
* **command:** taking from a locker will not break when hands are full ([c2fb22c](https://github.com/landoftherair/lotr2/commit/c2fb22c9811b8dbeb4e788158d0be07977708bdc))
* **command:** withdrawing materials can only be done at a locker ([0883e27](https://github.com/landoftherair/lotr2/commit/0883e276a678f3e3f054957c74043b996c5f1e69))
* **core:** better error handling ([07f72e7](https://github.com/landoftherair/lotr2/commit/07f72e7acef478fec00f159a5c4fdfb319723df5))
* **core:** do not allow logouts to leave a stray character on the map ([0b76442](https://github.com/landoftherair/lotr2/commit/0b76442aa22f8f73cb0c87aead7db1eb45925a60))
* **core:** fix dupe bug with swap command ([aacd96f](https://github.com/landoftherair/lotr2/commit/aacd96fdcd04a33266a83fa9b6f4f0de4c460422))
* **core:** fix errors with discord/mongo ([2de3b51](https://github.com/landoftherair/lotr2/commit/2de3b51845e5700500877298ffbc6a0131f09232))
* **core:** log failed patches if possible ([61390b8](https://github.com/landoftherair/lotr2/commit/61390b8a3bad46bb5ecc88df0f19373ae668286c))
* **core:** send blank fov on login ([7e06fd1](https://github.com/landoftherair/lotr2/commit/7e06fd1db897d69aba4a66efdfcf2ba5478eaad5))
* **core:** should not be able to double join the game ([84e91ad](https://github.com/landoftherair/lotr2/commit/84e91ad41ec9d97b162ce19980a6f01411dfc4cf))
* **core:** update deploy script to be better. closes [#304](https://github.com/landoftherair/lotr2/issues/304) ([e0ccd02](https://github.com/landoftherair/lotr2/commit/e0ccd02892006b82984e150e55dfe95c8ff459c6))
* **data:** no more potential data loss when saving characters on a tick basis ([da1e710](https://github.com/landoftherair/lotr2/commit/da1e710fa3fb99291cf0829373502b1ed5459e64))
* **db:** logs db should expire sometime, whoops ([98f38aa](https://github.com/landoftherair/lotr2/commit/98f38aae70deb0a86a247e37a1e29a94fb9e4d64))
* **discord:** fix discord message intents ([70fe515](https://github.com/landoftherair/lotr2/commit/70fe515b7fc7308d1673098df8f6e4ea5e3d8610))
* **discord:** fix early returns for channel finding failing ([03e12d6](https://github.com/landoftherair/lotr2/commit/03e12d67fc3f6180d326468fed6a45ec24a326b8))
* **doc:** docs can no longer go over hp/mp by 1 ([ed06c60](https://github.com/landoftherair/lotr2/commit/ed06c6012003583aa37263e10e398956c94786b4))
* **effect:** buildup heat does damage correctly ([93eadc1](https://github.com/landoftherair/lotr2/commit/93eadc187140c90bd9f171e3010dbea1a2a890c8))
* **effect:** dex potions have a default cap of 13 ([f379837](https://github.com/landoftherair/lotr2/commit/f379837285303e03d743d6547ebbef4b0aa00b1d))
* **effect:** lowereddefenses & overcharged have the wrong modifiers (should be -, are +) ([d2d2f83](https://github.com/landoftherair/lotr2/commit/d2d2f83dfe8591dc0c950b98e503326f2bdfcaed))
* **effect:** plague won't spread if caster can't be found ([a7d29b0](https://github.com/landoftherair/lotr2/commit/a7d29b0c2f8576756adb75c114389a17b3239d60))
* **email:** better error handling surrounding emails ([8189a06](https://github.com/landoftherair/lotr2/commit/8189a06e033b0b3d527aeb932b2e0d4259717d6e))
* **email:** email must be a strong now, also catch more email errors ([8715f1f](https://github.com/landoftherair/lotr2/commit/8715f1ff6d56333a582c5deb181c6fe8ab1afb95))
* **gm:** fix ambiguous GM skill command aliases ([061d49a](https://github.com/landoftherair/lotr2/commit/061d49abe9bcf44b7e049c87e35d0af004c2a0dd))
* **gm:** send command targets the target, not the caster ([e92f577](https://github.com/landoftherair/lotr2/commit/e92f577da56e5b04db86a980fc51a94f37d8bc48))
* **ground:** ground updates trigger more intelligently for traps, other places, etc ([fb4fd6b](https://github.com/landoftherair/lotr2/commit/fb4fd6b8edaba72673987610ccef91be79ca8558))
* **ground:** saved ground items are persisted correctly ([e8ba2cf](https://github.com/landoftherair/lotr2/commit/e8ba2cfce44c9f5a1922682fca824b7ec80934c1))
* **guild:** fix guild clerk duplication bug ([9a4c9a8](https://github.com/landoftherair/lotr2/commit/9a4c9a84c601b651585290fee0dbbe6e32582945))
* **guild:** guild admins can't kick owners ([c7ace8d](https://github.com/landoftherair/lotr2/commit/c7ace8d003922a437c38d213950d03e026d633ac))
* **holiday:** turkey ai does not check dense/water correctly ([65ac1fb](https://github.com/landoftherair/lotr2/commit/65ac1fb363afd7f393dc3362906ddd1dbeab8e80))
* **input:** fix regex inputs not sanitizing first ([09e3529](https://github.com/landoftherair/lotr2/commit/09e352935a7a9e954e0065208fd64a93509c9ebb))
* **item:** can no longer stuff items where tehy don't belong while 'removing' them from the ground ([6163e5f](https://github.com/landoftherair/lotr2/commit/6163e5fbe44d1b7d9435af2063dda8be841a86c2))
* **item:** can not take negative items out of storage ([39a4ab4](https://github.com/landoftherair/lotr2/commit/39a4ab4a305b2c30b43a27f34b1d8ed9f8cc43f3))
* **item:** clean up some item interactions wrt movements ([5bd32b8](https://github.com/landoftherair/lotr2/commit/5bd32b83d4eb573159d05380b091170cbdfccd55))
* **item:** fix typo in buying overriding left hand ([0ea0876](https://github.com/landoftherair/lotr2/commit/0ea0876c639a39b45d45728fbdf30329ef5a81b7))
* **item:** only lose currency/materials when the movement actually happens ([7e0998c](https://github.com/landoftherair/lotr2/commit/7e0998c9029df4945f499eb6d079c688f268955f))
* **item:** reroll the correct item when rerolling them ([6aeab91](https://github.com/landoftherair/lotr2/commit/6aeab91e17df1d4644c225d22e5b9ee934d522a4))
* **items:** cannot move from invalid origins ([48e2554](https://github.com/landoftherair/lotr2/commit/48e2554900ab4bce9b59dae673a0881b28cfad69))
* **item:** spell items tick down correctly ([4c7680d](https://github.com/landoftherair/lotr2/commit/4c7680d74eb07141e52c6c3a41b5039629273380))
* **items:** spreading items on the ground should do that even when radius is 0 ([f862964](https://github.com/landoftherair/lotr2/commit/f862964053e6a3abd8469186c12c12b31fdbeeb6))
* **leak:** clean up npcsBySpawner for npcs that left it ([fabfa10](https://github.com/landoftherair/lotr2/commit/fabfa105b37e2e99bc6397f8ad3f59020fe180db))
* **lobby:** do not increase users by 1 when the user is already logged in ([542da30](https://github.com/landoftherair/lotr2/commit/542da30aeddb7072337efa8f7bd0a31f1c1fdcdd))
* **lobby:** don't allow invalid users to be removed ([0ba1d10](https://github.com/landoftherair/lotr2/commit/0ba1d10d380a6f8e2d68d35cb650b027adffc210))
* **lobby:** don't show dupe account names ([bcb063e](https://github.com/landoftherair/lotr2/commit/bcb063ea06dc4bbea05a5dd494731074d62215c4))
* **log:** crashes should log player info ([397e087](https://github.com/landoftherair/lotr2/commit/397e08706b656737d4ff93018df65befad29d77b))
* **logging:** add crash context entries for map join/leave ([cde71ab](https://github.com/landoftherair/lotr2/commit/cde71abd3c5272247880213bed9f5755a4f783f8))
* **logging:** don't log sensitive properties when logging objects ([ddd5889](https://github.com/landoftherair/lotr2/commit/ddd5889bfd4671033785508ba30e75e99faee812))
* **logging:** fix logging printing object Object rather then actual object details ([5287080](https://github.com/landoftherair/lotr2/commit/5287080348677c8d12706f315eeafba74890de39))
* **logging:** log problematic socket with a username/id for tracing ([4e4a658](https://github.com/landoftherair/lotr2/commit/4e4a658610c724f882a3932e7bff1846d21921d3))
* **log:** improve logging around map errors ([b81ffc6](https://github.com/landoftherair/lotr2/commit/b81ffc68db9b096dbb703c934f2595781e99abb6))
* **login:** don't allow temp password to be passed with password ([728dd85](https://github.com/landoftherair/lotr2/commit/728dd859975f794b1d59833c0d93ca7c4c1fbafb))
* **log:** log weird socket close reasons ([f3adde7](https://github.com/landoftherair/lotr2/commit/f3adde769f115ae7ab5eee8dae08312f4f4870de))
* **map:** dedlaen script fixes ([110aa1a](https://github.com/landoftherair/lotr2/commit/110aa1a9784d5e2a550a3193af6f5389c4b391fc))
* **map:** ghost player fixes, knowledge fixes, etc ([6ca42a2](https://github.com/landoftherair/lotr2/commit/6ca42a2c3fe12f8ef8de369e37117baea903cc67))
* **market:** can no longer dupe using the market ([7b2fe38](https://github.com/landoftherair/lotr2/commit/7b2fe386c5c0bb8dfc8457c21f831f8e327d4021))
* **market:** can no longer steal other peoples pickups with the id ([ace496b](https://github.com/landoftherair/lotr2/commit/ace496bc4af91661b8723db2a9247d2e28681620))
* **market:** fix getting listings by id ([4b743db](https://github.com/landoftherair/lotr2/commit/4b743db831dd58115ec34122970bef443a9df1ed))
* **market:** fix market api ([3e6c3c8](https://github.com/landoftherair/lotr2/commit/3e6c3c86d93e079d93a5c30240cf3a1734b065f4))
* **market:** fix selling conditions / sequencing to not take extra money or anything ([6e180ed](https://github.com/landoftherair/lotr2/commit/6e180ed6c11a68afbc336bee84e1cc63c78d0962))
* **net:** cut ground ops by not unnecessarily duplicating corpse data ([30af73b](https://github.com/landoftherair/lotr2/commit/30af73ba3cba4e7a454f4512327ce7f085d4771c))
* **npc:** added missing 'unable to train' reasons ([294d91c](https://github.com/landoftherair/lotr2/commit/294d91cc9101f2e0bd95b9b2b030f29f17c84c48))
* **npc:** artificer will not wipe requirements & checks ownership ([921eb83](https://github.com/landoftherair/lotr2/commit/921eb83ba056bfb48b69a53848b03870c1fbf8d1))
* **npc:** disallow stealing other peoples bottles ([0781e48](https://github.com/landoftherair/lotr2/commit/0781e48419c0a8aa2a5f56f345a995e4a8905012))
* **npc:** elites get actual real bonuses now ([9d1834f](https://github.com/landoftherair/lotr2/commit/9d1834ff70b320a47f453586bbfe5ee72bbdc549))
* **npc:** npc rolalble inventories actually roll, instead of just giving them the things ([19b2f9f](https://github.com/landoftherair/lotr2/commit/19b2f9fac9d395f3d1b1b736cd0e61474cb786e4))
* **party:** fix party hijacking ([8c414b9](https://github.com/landoftherair/lotr2/commit/8c414b9cd869581712e1ed13175ae691ba288391))
* **party:** fix party name cleanup functions ([8cfc7fb](https://github.com/landoftherair/lotr2/commit/8cfc7fb2a5c2d0d9b25991f590e1984a5ba61c8f))
* **perf:** do fewer player diffs on tick ([bafacb6](https://github.com/landoftherair/lotr2/commit/bafacb6f06bfde3bcd0b7af1f5d6a86ce8eebfee))
* **perf:** fix fjp spending time on keys that aren't needed ([48fd324](https://github.com/landoftherair/lotr2/commit/48fd324f473a1c604672ee2537755d6a0f798898))
* **perf:** fix patch perf for players ([fcab4d0](https://github.com/landoftherair/lotr2/commit/fcab4d07c22627e262fcb7fe747cc76fd75b1521))
* **perf:** fix performance with npcs spawning all at once, rather than staggered ([60fc17f](https://github.com/landoftherair/lotr2/commit/60fc17fb7e4fc6f552b13b2e9d5013d26de02da0))
* **perf:** improve crowded player spaces ([93d381f](https://github.com/landoftherair/lotr2/commit/93d381f27cadd8566b2fd6f2fad9c7259e0bbc4f))
* **perf:** improve diffing for fast-json-patch ([de7424e](https://github.com/landoftherair/lotr2/commit/de7424e00bac148724895657b26460ae183a572b))
* **perf:** improve fov calculation for npcs ([e6fa011](https://github.com/landoftherair/lotr2/commit/e6fa0118809feacc88c07dc337478fc1b69f3f41))
* **perf:** improve groups of players performance ([69d03a7](https://github.com/landoftherair/lotr2/commit/69d03a7464ac7e7f9f3f1979bfb2b5691074f9c4))
* **perf:** improve monster pathfinding ([47cf3b2](https://github.com/landoftherair/lotr2/commit/47cf3b2d07a172978ca890b94c061d060b3dd9dc))
* **perf:** improve npc perf by not recalculating stats every time they get a new effect ([1404619](https://github.com/landoftherair/lotr2/commit/1404619b26efa3c50e960829eec2410fc3b3cb6c))
* **perf:** improve npc spawning time ([efd4395](https://github.com/landoftherair/lotr2/commit/efd4395a09a374888d5401c120c047ce92006c54))
* **perf:** improve perf of item stat reading ([14201d0](https://github.com/landoftherair/lotr2/commit/14201d058edd01fda7686c207ee4820454d76b6a))
* **perf:** improve perf of npcs that should be sleeping ([3a5c56b](https://github.com/landoftherair/lotr2/commit/3a5c56b1e76d3e31f1ab503533ce93fa949b2fc0))
* **perf:** improve perf of picking paths for player state changes ([c3d3442](https://github.com/landoftherair/lotr2/commit/c3d34423d038ebb1fe7e877f1559fd27d69dce93))
* **perf:** improve perf of ticks by spreading out longer tick work and reducing gaps between ticks ([4eed9d2](https://github.com/landoftherair/lotr2/commit/4eed9d22157ff1d549c467256315aa4ee1488f79))
* **perf:** improve performance for client/server comms ([2b09a02](https://github.com/landoftherair/lotr2/commit/2b09a029175eb8f1459f9009ed9a0c882063f666))
* **perf:** only send effects._hash, the only thing used by the client ([8180bc9](https://github.com/landoftherair/lotr2/commit/8180bc925157e778d940441a61e3a15d82a599d6))
* **perf:** perf fixes for corpses ([1510ebc](https://github.com/landoftherair/lotr2/commit/1510ebc8ac1c24faa798491191209ce47a8d52a8))
* **perf:** player knowledge adjustments now move cleanly and with better perf ([68f0bfe](https://github.com/landoftherair/lotr2/commit/68f0bfed9af98316d823ca674df65e146445bd86))
* **perf:** remove a lot of properties from diff sending ([d13a661](https://github.com/landoftherair/lotr2/commit/d13a66149e8d59fe982d17863ba50f00d9281f64))
* **perf:** tooltip formatting improvements ([d6fb15a](https://github.com/landoftherair/lotr2/commit/d6fb15abd0874f8dadeb8c61dca079906a87df2e))
* **perf:** visual AoE spell perf improvements ([0a2a5c2](https://github.com/landoftherair/lotr2/commit/0a2a5c2199c79bf5d77a9745effdb3155ea81321))
* **pouch:** refuse things that should not go in the pouch ([4c89e73](https://github.com/landoftherair/lotr2/commit/4c89e73c7e6a5ac9bcf07011299c5a070ffa43e1))
* **pouch:** taking items from pouch works like it does for sack/belt ([3d6db30](https://github.com/landoftherair/lotr2/commit/3d6db30352653bac68db18747dd77daab225b3e4))
* **procgen:** fix ground not loading potentially for rng dungeons ([b609841](https://github.com/landoftherair/lotr2/commit/b609841dc5330d3e8c2c812d80ead696d9153713))
* **procgen:** fix nodes potentially overlapping with each other ([ce8471d](https://github.com/landoftherair/lotr2/commit/ce8471d1f13873486845658a7f62cd37352892cd))
* **procgen:** procgen dungeons now get base stats + stat changes ([ed623d2](https://github.com/landoftherair/lotr2/commit/ed623d2fc9a85a61752e76c8f91290fc61d38478))
* **quest:** escorts will not just jarringly disappear and linger simultaneously ([b043326](https://github.com/landoftherair/lotr2/commit/b043326f8353aa945a228413f6b7b3c66a11e728))
* **quest:** if holding two of the same quest item for a quest, only take one if only one is needed ([bcea001](https://github.com/landoftherair/lotr2/commit/bcea00168094f2af26668171abc5f0169c154d43))
* **redeemable:** prevent extra claims ([16d3400](https://github.com/landoftherair/lotr2/commit/16d340030666c0181e9b3b16b2e36d249cbd8396))
* **roller:** don't allow reroll of in-game chars ([13f1ac9](https://github.com/landoftherair/lotr2/commit/13f1ac9dbd831b1110c1718bef5ae07caccee6b4))
* **runes:** actually restrict player builds by learned runes (whoops) ([4cde1ff](https://github.com/landoftherair/lotr2/commit/4cde1ff77eb6ea68b39370abe499d21ffa79cfca))
* **save:** save all players when server dies, for real ([c89c5d4](https://github.com/landoftherair/lotr2/commit/c89c5d4973de14595b6c82679ac6c3397dcdbd64))
* **security:** fix some security issues surrounding login ([ee495f7](https://github.com/landoftherair/lotr2/commit/ee495f7a31d0414b4592f100e0392ab583f07bde))
* **server:** fix DoS potential in log access ([45ac98e](https://github.com/landoftherair/lotr2/commit/45ac98ee389749fb28b762867880ba77b1d0503f))
* **silver:** bonus build slots are sub only for real ([d15920a](https://github.com/landoftherair/lotr2/commit/d15920af8778bb47a0745513c22e30ea4f2c960b))
* **silver:** fix silver festival for xp and skill ([689d550](https://github.com/landoftherair/lotr2/commit/689d550f401b04f2f1fdb3afe6686b58ac256e74))
* **skill:** disarm should target the correct tile ([58e3bc4](https://github.com/landoftherair/lotr2/commit/58e3bc402a2774e01cae5aa898cdc2683754bdd9))
* **skill:** disguise works again ([64ec8f7](https://github.com/landoftherair/lotr2/commit/64ec8f73f7275621dde62825537cbd012630b8d6))
* **skill:** failed steals give skill too ([d4fa846](https://github.com/landoftherair/lotr2/commit/d4fa8464c1555d03008b3b46a0eda78cb6bcbf5c))
* **skill:** stealing gold should be better without nimble fingers ([32c91d1](https://github.com/landoftherair/lotr2/commit/32c91d1ba00ab2e1420aa9b9063c19a09176fae7))
* **spell:** darkness/light expiration is handled better ([6a2a20f](https://github.com/landoftherair/lotr2/commit/6a2a20fe5dc852269aacf65d0c2cac6fbc32a456))
* **spell:** familiar skills default to 0 ([759e7d2](https://github.com/landoftherair/lotr2/commit/759e7d2c4e3f478feb0faaa570613f89df950eab))
* **spell:** familiars get a copy of the casters rep ([4a11cfc](https://github.com/landoftherair/lotr2/commit/4a11cfcc0e629a540d3fc8e65711db348e850118))
* **spell:** fix default js names throwing when memorizing teleports ([2bacc9b](https://github.com/landoftherair/lotr2/commit/2bacc9b6b7db6a8b6214fe75351ab4e61d96bb00))
* **spell:** fix familiar fortitude not giving the right stat boosts for hp ([07132f9](https://github.com/landoftherair/lotr2/commit/07132f904550fff3db93f7b0cbb9ef808851b7f1))
* **spell:** fix HP readout for augury ([5722fe1](https://github.com/landoftherair/lotr2/commit/5722fe1716d48827b939f32b9dc55bc3c4e45852))
* **spell:** fix typo in augmented strikes ([7df08e2](https://github.com/landoftherair/lotr2/commit/7df08e2291fad6c6453387477ed9e8413f49f84b))
* **spell:** fix wizard stance/reflect infinite bug. closes [#661](https://github.com/landoftherair/lotr2/issues/661) ([7bb5848](https://github.com/landoftherair/lotr2/commit/7bb5848c06342bfd7709f260a609f830596baf18))
* **spell:** plague will not re-hit plagued targets ([18758af](https://github.com/landoftherair/lotr2/commit/18758af920b85ef68d704096cc824344971c7bf1))
* **spell:** serenity can fade when charges hit 0 ([a25602a](https://github.com/landoftherair/lotr2/commit/a25602a31b4d8110e97345a7aafa9724f60a99bb))
* **spell:** songs should be castable by npcs again ([e765853](https://github.com/landoftherair/lotr2/commit/e765853d247a6c96a1b56caa6979011b4b41b36b))
* **spell:** sonic scream now hits the right target(s) ([b7c4400](https://github.com/landoftherair/lotr2/commit/b7c44000982ae4312417f9b04dd5c1e0d1358bbe))
* **steal:** steal/mug should check target gold, not my gold, when stealing ([99d2467](https://github.com/landoftherair/lotr2/commit/99d2467c7972e8d9a6971c60ed06e9219f794968))
* **trait:** debilitating disease now applies ([7c84f92](https://github.com/landoftherair/lotr2/commit/7c84f922f31409ed945eff5ca19fd845cf39b7d6))
* **trait:** heal traits should actually improve healing... ([55c9b98](https://github.com/landoftherair/lotr2/commit/55c9b9827bcbadcb64a04b8d138bb3e37ee81922))
* **treasure:** treasure is claimable once per day for real ([909ec8c](https://github.com/landoftherair/lotr2/commit/909ec8c9e2e8019864c0587b6337fc8bd9511117))
* **ui:** cancelling daily prompt no longer buys it ([a0b8523](https://github.com/landoftherair/lotr2/commit/a0b8523d761131cd2eda20302ee49f39fc8ff70c))
* **ui:** chat will now split on semicolons better ([e13095f](https://github.com/landoftherair/lotr2/commit/e13095fd3e424e3a9eefa9ef99fe5abf19ff9b2e))
* **ui:** disable extra autologins ([77dc618](https://github.com/landoftherair/lotr2/commit/77dc61838fd37adbb396d4f2965cc7207d8ca0fc))
* **ui:** fix commands losing context if the text of the command is used in the command ([c609156](https://github.com/landoftherair/lotr2/commit/c609156929a3e6a8b5e5e54a06dfc27ceaf7537f))
* **ui:** fix number popups in edge. closes [#430](https://github.com/landoftherair/lotr2/issues/430) ([e01bc06](https://github.com/landoftherair/lotr2/commit/e01bc06299ce14d52a17c93c5b66abb67db96507))
* **ui:** fix potential invisible sprite issue ([c51f5b5](https://github.com/landoftherair/lotr2/commit/c51f5b56d2b51f656645bf2da1de0ab6a8821c80))
* **ui:** load the map in the background if it's hidden. closes [#111](https://github.com/landoftherair/lotr2/issues/111) ([012db02](https://github.com/landoftherair/lotr2/commit/012db022fb64292cdf1fa99cfb68f5fa652ef01e))
* **ui:** post-logout will no longer stack up command sends ([ea7b3c2](https://github.com/landoftherair/lotr2/commit/ea7b3c23943c0c499b982790b6c98343c0a69e84))
* **ui:** prevent xss attack in local chat ([4d3cf5f](https://github.com/landoftherair/lotr2/commit/4d3cf5f86aba28a50478c91f434421ddddfa6a20))
* **ui:** rename build no longer loses context after first space ([02e760a](https://github.com/landoftherair/lotr2/commit/02e760a42550ef48c966bd11a396f3875a9d828e))
* **upgrader:** don't take the items until the compatibility checks are all done ([5c59a70](https://github.com/landoftherair/lotr2/commit/5c59a70fd08dccd6e205817357810183d8fa5a4b))
* **world:** when decommissioning a map (such as solokar), corpses will be removed, making it so loot doesn't persist either. closes [#336](https://github.com/landoftherair/lotr2/issues/336) ([1e31a6d](https://github.com/landoftherair/lotr2/commit/1e31a6d61d6698e3198bce2ff1c52c0cd9beeaa0))


### Features

* **core:** add improved deposit descriptions ([fda9d2c](https://github.com/landoftherair/lotr2/commit/fda9d2c149470636334daa02e2014291cb8d4fa0)), closes [#656](https://github.com/landoftherair/lotr2/issues/656)
* **perf:** improve performance surrounding pathing ([303fc31](https://github.com/landoftherair/lotr2/commit/303fc31c60f5c6d53f2d82d17d340c72145884ae))
* **ui:** can now save passwords to the browser. closes [#59](https://github.com/landoftherair/lotr2/issues/59) ([dd87ab6](https://github.com/landoftherair/lotr2/commit/dd87ab6192248198ef73a127761a5f1890da76f1))



# [2.10.0](https://github.com/landoftherair/lotr2/compare/v2.9.0...v2.10.0) (2025-11-07)


### Bug Fixes

* **client:** fix secret walls not rendering right ([3f09754](https://github.com/landoftherair/lotr2/commit/3f09754684033992e429efc0c2c439dfb2f8e7a5)), closes [#602](https://github.com/landoftherair/lotr2/issues/602)
* **client:** hide for text if macro isn't custom ([6153930](https://github.com/landoftherair/lotr2/commit/61539306fe9e1704d2d4355a2c477f8dee0df2bf)), closes [#626](https://github.com/landoftherair/lotr2/issues/626)
* **client:** maybe address timing mismatch ([0a4e0d6](https://github.com/landoftherair/lotr2/commit/0a4e0d65183841fa83f989e319010a1af62b8dbc)), closes [#614](https://github.com/landoftherair/lotr2/issues/614)
* **cmd:** lookat should not horizontally scroll output ([16baa67](https://github.com/landoftherair/lotr2/commit/16baa67cdb19bf028a1e06e5a69fdbf2c55d414c))
* **core:** fix bug with npcs dying ([1642628](https://github.com/landoftherair/lotr2/commit/16426289b19bbe892728b4966cf70e1c2d185424))
* **core:** swallow an error that need not be presented ([4d93923](https://github.com/landoftherair/lotr2/commit/4d93923ccf015d1519006d887be094561d3de2b1))
* **event:** fix rarespawn events ([684f6d2](https://github.com/landoftherair/lotr2/commit/684f6d238c8f66298102042f255aa1259c15c42d)), closes [#609](https://github.com/landoftherair/lotr2/issues/609)
* **gm:** respawn command works as expected again ([d286fda](https://github.com/landoftherair/lotr2/commit/d286fdaa8d3b055d178d230a1ae0f8f9dfccc556))
* **math:** make distance use chebyshev distance rather than manhattan ([5040395](https://github.com/landoftherair/lotr2/commit/5040395759bcbc738459704260f954b42c53effe)), closes [#652](https://github.com/landoftherair/lotr2/issues/652)
* **npc:** npcs that heal will no longer draw agro from it ([91ae235](https://github.com/landoftherair/lotr2/commit/91ae23585d1e6afbed4b231a2f5e4a9f44279e04)), closes [#600](https://github.com/landoftherair/lotr2/issues/600)
* **spawner:** call create callback before adding npc to the world ([02f1ed0](https://github.com/landoftherair/lotr2/commit/02f1ed009c0b73151475c9a98acd875008eea150)), closes [#634](https://github.com/landoftherair/lotr2/issues/634)
* **spell:** fix bloody tears/allow it to have a dynamic potency for aura effects ([97a75f4](https://github.com/landoftherair/lotr2/commit/97a75f46191ee2afcfca80f259c339141387bebd))
* **spell:** incoming effects should filter out 0 damage ([8d37406](https://github.com/landoftherair/lotr2/commit/8d37406b14df3edaeebe68a2aeefd71bbf3f6956))
* **spell:** separate spell VFX from their casting functionality, so they no longer double cast when doing ground targetting ([e3cb24d](https://github.com/landoftherair/lotr2/commit/e3cb24d97c5a6762a38e51383dc8502a5314ea74)), closes [#596](https://github.com/landoftherair/lotr2/issues/596)
* **spell:** wizard stance should always respond with damage, even if damage is 0 ([60c15a8](https://github.com/landoftherair/lotr2/commit/60c15a8a8bee342b658b97983a2ced8c2cdd379b))
* **spell:** wizard stance should not allow reflected damage to bounce infinitely ([11292ba](https://github.com/landoftherair/lotr2/commit/11292ba538bf83cc56312a838496b8212b8c9c84))
* **ui:** fix clicking on stairs/etc ([c7af5a3](https://github.com/landoftherair/lotr2/commit/c7af5a3e73d62de92d75db3996704a3f6155a60f)), closes [#621](https://github.com/landoftherair/lotr2/issues/621)


### Features

* **ability:** add 'adaptive' ([fa96743](https://github.com/landoftherair/lotr2/commit/fa96743d60890e05f2683bdec19e0a256845fc8a))
* **client:** add tiny nag about downloading ([55ea2eb](https://github.com/landoftherair/lotr2/commit/55ea2ebf76770f2356dc344bea7d68e3defdc113)), closes [#601](https://github.com/landoftherair/lotr2/issues/601)
* **client:** add ui for renaming builds ([f17ba58](https://github.com/landoftherair/lotr2/commit/f17ba5833b228cd6a80729c6050e512924149919)), closes [#604](https://github.com/landoftherair/lotr2/issues/604)
* **codex:** show rune descs ([c36351f](https://github.com/landoftherair/lotr2/commit/c36351f393b5d48a5981c96f86362314fdb00a90)), closes [#632](https://github.com/landoftherair/lotr2/issues/632)
* **combatdebug:** add lightning/acid resist to combat debug ([da88696](https://github.com/landoftherair/lotr2/commit/da88696242f6640eb37a5486c70929576f4c368c))
* **combat:** items should be able to specify a strike effect that's just an effect, not a spell ([94435d9](https://github.com/landoftherair/lotr2/commit/94435d93117436e292748d56b6a01da561c797d0)), closes [#629](https://github.com/landoftherair/lotr2/issues/629)
* **core:** add 'show traits' command ([9a59a13](https://github.com/landoftherair/lotr2/commit/9a59a13506b455ce60a04931df1a24307f381b0a))
* **core:** add npc that can do gold festivals ([ef868ba](https://github.com/landoftherair/lotr2/commit/ef868ba34477b1261c977902d8c69c93e3672efc)), closes [#548](https://github.com/landoftherair/lotr2/issues/548)
* **core:** add post-build task for packages to restart the server ([7f48572](https://github.com/landoftherair/lotr2/commit/7f4857233882e5df26761aa63da84a2ff8ad0023))
* **core:** add rockpiercer ([b1bbb2c](https://github.com/landoftherair/lotr2/commit/b1bbb2ccf7b315057a2d49590e82cc59e5a1bd1d))
* **core:** better DX for developing/editing maps ([3768044](https://github.com/landoftherair/lotr2/commit/3768044e6bba5fe20a0bb0888d37b73d5df0cd9c))
* **core:** improve lookat to show equipment descs ([3857090](https://github.com/landoftherair/lotr2/commit/3857090737b32ddd54d2c9907c80460c0788074b)), closes [#622](https://github.com/landoftherair/lotr2/issues/622)
* **core:** remove alignment message from lookat, showstats, showskills ([32e8555](https://github.com/landoftherair/lotr2/commit/32e8555901808590262122f794c1b69bd7a9de9d)), closes [#623](https://github.com/landoftherair/lotr2/issues/623)
* **core:** support faster spawners. add event to event planner ([2388d3f](https://github.com/landoftherair/lotr2/commit/2388d3f2ba9bb664c84a68dd3e30607c8e44276e)), closes [#548](https://github.com/landoftherair/lotr2/issues/548)
* **core:** upgrades can now boost trait levels ([6ab0bbf](https://github.com/landoftherair/lotr2/commit/6ab0bbf8a5d645bd40148ca9400777b63ab24264))
* **gm:** improve force reboot to kick all players first ([618cafc](https://github.com/landoftherair/lotr2/commit/618cafcf21623dd305d9f5d6f4dd7ac1244f7c0c))
* **item:** add trinket. add trinket slot. add facets that make this system work. ([0789896](https://github.com/landoftherair/lotr2/commit/07898964b468d2eee917c8edb14c0e0440d687c9)), closes [#650](https://github.com/landoftherair/lotr2/issues/650)
* **item:** show upgrade descriptions in item text ([fbd48d9](https://github.com/landoftherair/lotr2/commit/fbd48d916c69484ff854917c720f89cb87f0e640)), closes [#635](https://github.com/landoftherair/lotr2/issues/635)
* **rng:** move ring/amulet stats to config, rather than being in code where I'll forget about them ([21aae7e](https://github.com/landoftherair/lotr2/commit/21aae7e4d04fe7f31c29c33144d84efadfd73afa)), closes [#603](https://github.com/landoftherair/lotr2/issues/603)
* **rng:** rng dungeons have a slightly more sensible config ([da44ede](https://github.com/landoftherair/lotr2/commit/da44ede6da3133e0a503b4c017a56b0d75ab3343))
* **spell:** add augmented strikes ([89f91ab](https://github.com/landoftherair/lotr2/commit/89f91abb903aa198dfa35394c8d74b5da8e18dd5))
* **spell:** add baracid/barlightning ([b7bf7c0](https://github.com/landoftherair/lotr2/commit/b7bf7c0c34479b06b68da036ddee17d137992adf))
* **spell:** add corrosion buildup/burst functionality ([20397fc](https://github.com/landoftherair/lotr2/commit/20397fc0074054b81d6421e0c2aaec4919c29bc9))
* **spell:** add curse of decay ([4333719](https://github.com/landoftherair/lotr2/commit/43337191885d7ecae03498e1e9981d4ab391e5b9))
* **spell:** add cursewarden, change cleanse to be 1-of ([693e694](https://github.com/landoftherair/lotr2/commit/693e6942647b07c9d1eee3c42e71d4682b1cacad))
* **spell:** add passwall ([cc3f064](https://github.com/landoftherair/lotr2/commit/cc3f0649114891b744d3f95834decf68ce1e83b9)), closes [#618](https://github.com/landoftherair/lotr2/issues/618)
* **spell:** add thirdeye ([9074b8c](https://github.com/landoftherair/lotr2/commit/9074b8c2bf2d21eabf1cfbded11f87cb7508c727))
* **spell:** when taking relevant acid damage, deal armor damage. add shock/acid bites ([03c652f](https://github.com/landoftherair/lotr2/commit/03c652f42deb407001346b8ede0481cffd52e228))
* **statistics:** track ap and total achievements ([4e3eed0](https://github.com/landoftherair/lotr2/commit/4e3eed0632b18caf6c44c570d2d0381ecf4f2232))
* **trait:** add martial weapons trait ([1cba449](https://github.com/landoftherair/lotr2/commit/1cba4490e5ea3f8f4febe4723e7551c0941af2c3)), closes [#651](https://github.com/landoftherair/lotr2/issues/651)



# [2.9.0](https://github.com/landoftherair/lotr2/compare/v2.8.5...v2.9.0) (2025-10-09)


### Bug Fixes

* **client:** adjust size of text in skill menu ([ba95417](https://github.com/landoftherair/lotr2/commit/ba95417d5c6520ba5516f1d19967fa8d7fe55ba0)), closes [#582](https://github.com/landoftherair/lotr2/issues/582)
* **client:** don't focus command line when a popup is present ([f5ec8cc](https://github.com/landoftherair/lotr2/commit/f5ec8cc91bf5c98702f2ceafcbc41292b9ae2553)), closes [#542](https://github.com/landoftherair/lotr2/issues/542)
* **death:** corpses should be given their tan skill if applicable ([2ae3b0b](https://github.com/landoftherair/lotr2/commit/2ae3b0ba84be811f5a70011994f62f294abb608f))
* **msg:** outgoing dot damage should be displayed. also, it should be suppressed if the option is set ([fd3ff4e](https://github.com/landoftherair/lotr2/commit/fd3ff4ea934eb7a7566f831a26386e5d61c72f36)), closes [#579](https://github.com/landoftherair/lotr2/issues/579)


### Features

* **skill:** add dezerk ([5bf6340](https://github.com/landoftherair/lotr2/commit/5bf63408b0ecaae18371fdb3d73b48bc28c9150e)), closes [#584](https://github.com/landoftherair/lotr2/issues/584)
* **spell:** add chainheal ([953be72](https://github.com/landoftherair/lotr2/commit/953be72ed81d6bba6cc1f11040345a893126d8fb)), closes [#559](https://github.com/landoftherair/lotr2/issues/559)
* **spell:** add chillfog. rework how some effects are handled ([f59be05](https://github.com/landoftherair/lotr2/commit/f59be05fc87920cde83c5b0fefd930703418f182)), closes [#553](https://github.com/landoftherair/lotr2/issues/553)
* **spell:** add cover + traits ([b1c698a](https://github.com/landoftherair/lotr2/commit/b1c698adfe614193c9901509bc450b02a79969fd)), closes [#565](https://github.com/landoftherair/lotr2/issues/565)
* **spell:** add excog aura ([4496af3](https://github.com/landoftherair/lotr2/commit/4496af3fd23824cb5b5612f375313931b58cf284)), closes [#560](https://github.com/landoftherair/lotr2/issues/560)
* **spell:** add frostfiremist. rework some stuff with holybath and other spells. ([01c7716](https://github.com/landoftherair/lotr2/commit/01c77164f69c4327b373b94602b6c5c5085631b0)), closes [#555](https://github.com/landoftherair/lotr2/issues/555)
* **spell:** add heathaze ([9aa110c](https://github.com/landoftherair/lotr2/commit/9aa110c4444a7bd5ac441673531466d5255b058c)), closes [#554](https://github.com/landoftherair/lotr2/issues/554)
* **spell:** add holy bath spell ([33a3dc4](https://github.com/landoftherair/lotr2/commit/33a3dc4bf821a8176fa661b055d5081a141dc3f3)), closes [#557](https://github.com/landoftherair/lotr2/issues/557)
* **spell:** add indomitable aura spell ([86783f0](https://github.com/landoftherair/lotr2/commit/86783f08361e73a56bfd1c0789f3732ad4ab2c21)), closes [#561](https://github.com/landoftherair/lotr2/issues/561)
* **spell:** add mirror image spell ([0089040](https://github.com/landoftherair/lotr2/commit/0089040384e8ed56e5dc21fcc2dd092be8935b29)), closes [#556](https://github.com/landoftherair/lotr2/issues/556)
* **spell:** add rosebush aura ([04b02e0](https://github.com/landoftherair/lotr2/commit/04b02e0c286b3d63edcd019fa8e267272c16bea9)), closes [#563](https://github.com/landoftherair/lotr2/issues/563)
* **spell:** add serenity ([f55a963](https://github.com/landoftherair/lotr2/commit/f55a963c36f01b55c13797cfda5eea1151ce2a16)), closes [#576](https://github.com/landoftherair/lotr2/issues/576)
* **trait:** add dagger excellence trait ([ad89794](https://github.com/landoftherair/lotr2/commit/ad897944dff7be336c46f4eafc1ddb321597c40f)), closes [#562](https://github.com/landoftherair/lotr2/issues/562)
* **trait:** add shield force ([b40f199](https://github.com/landoftherair/lotr2/commit/b40f199bceb93e35cbb7745810bf3a2c0f0c0e97)), closes [#570](https://github.com/landoftherair/lotr2/issues/570)
* **trait:** add thief trap buff duration extension trait. refactor how duration is handled. ([87cfd36](https://github.com/landoftherair/lotr2/commit/87cfd3683b6f70fffb4f63c2e05a2a32ad9c5caa)), closes [#568](https://github.com/landoftherair/lotr2/issues/568)
* **trait:** add ventriloquism trait ([603e19d](https://github.com/landoftherair/lotr2/commit/603e19db8cb6057c8d20b3d271a47e4640b39597)), closes [#571](https://github.com/landoftherair/lotr2/issues/571)
* **vfx:** rework vfx handling to respect distance/steps so it doesn't step over walls ([aef36a6](https://github.com/landoftherair/lotr2/commit/aef36a646c14728c04795c2e29c9ac9776fb6300)), closes [#595](https://github.com/landoftherair/lotr2/issues/595)



## [2.8.5](https://github.com/landoftherair/lotr2/compare/v2.8.4...v2.8.5) (2025-10-08)



## [2.8.4](https://github.com/landoftherair/lotr2/compare/v2.8.3...v2.8.4) (2025-10-07)



## [2.8.3](https://github.com/landoftherair/lotr2/compare/v2.8.2...v2.8.3) (2025-10-07)


### Bug Fixes

* **skill:** fix bad skill levels ([c0962ba](https://github.com/landoftherair/lotr2/commit/c0962ba403453fe26317c9e6102373f9cffe1ce1)), closes [#581](https://github.com/landoftherair/lotr2/issues/581)



## [2.8.2](https://github.com/landoftherair/lotr2/compare/v2.8.1...v2.8.2) (2025-10-06)


### Bug Fixes

* **event:** bandit event now has correct timing for event effect ([7dc3bdf](https://github.com/landoftherair/lotr2/commit/7dc3bdf4d5aa73f55897de8e881b3cadd57f466f))
* **event:** bandit event should filter spawners better ([a57481c](https://github.com/landoftherair/lotr2/commit/a57481c15d478e4df0fe0db48bb6674a2caf91e7))
* **spawner:** fix weird double spawn issue for dummy spawners ([eca3998](https://github.com/landoftherair/lotr2/commit/eca39984ccd4f38f82b08c8c46513f0781def9f7))
* **spell:** charge no longer can hit from a distance ([db0c640](https://github.com/landoftherair/lotr2/commit/db0c640f15cb0e6095e001fba5bbe604dbba3974))
* **spell:** fix electrical discharge ([2079630](https://github.com/landoftherair/lotr2/commit/2079630eeceeab31ec9fcf17466813b14f8feed3))
* **spell:** only send caster message once, regardless of combo of hitting ground+creatures ([91fc9c9](https://github.com/landoftherair/lotr2/commit/91fc9c96ef7eecc70137e2b18ececc0dba927fa5)), closes [#546](https://github.com/landoftherair/lotr2/issues/546)
* **world:** fix duplicate teleport messages ([7526d81](https://github.com/landoftherair/lotr2/commit/7526d81d305b54f32456e6e2785ebaa9df78e48b))


### Features

* **effect:** add phyiscal to lightning ability ([f4ad8e5](https://github.com/landoftherair/lotr2/commit/f4ad8e5587b0b20f9a74c2db23a7b540aea94c39))
* **encounter:** add new tower defense encounter ([ed7e842](https://github.com/landoftherair/lotr2/commit/ed7e8423a9e5a98eb40fe194f38b455e0a40d8d7)), closes [#503](https://github.com/landoftherair/lotr2/issues/503)
* **npc:** allow crier to have custom hello text ([dfbce98](https://github.com/landoftherair/lotr2/commit/dfbce9817d11dce687dc04c250688169616ddb5d))
* **spell:** add lightning, closes [#552](https://github.com/landoftherair/lotr2/issues/552) ([b680609](https://github.com/landoftherair/lotr2/commit/b6806099bc1e0be4febfc73f3c88983074f8cd61))
* **spell:** antidote now dispels venom ([855cdd3](https://github.com/landoftherair/lotr2/commit/855cdd31af5d88d8df75f3d0664c2ad711b52a10)), closes [#575](https://github.com/landoftherair/lotr2/issues/575)
* **trait:** add ancient bartering ([d330adb](https://github.com/landoftherair/lotr2/commit/d330adb8de5265cb76623912cd7a0bc0ccd90a6c)), closes [#545](https://github.com/landoftherair/lotr2/issues/545)
* **trait:** add firm grip trait ([f1a9874](https://github.com/landoftherair/lotr2/commit/f1a987486389b4754958a5298a481f8fb5aa20db)), closes [#566](https://github.com/landoftherair/lotr2/issues/566)
* **trait:** add main gauche trait ([d4784cf](https://github.com/landoftherair/lotr2/commit/d4784cfd59f2f23ab6c13f0850a225587a62bb42)), closes [#564](https://github.com/landoftherair/lotr2/issues/564)
* **trait:** add replenishing reverberation ([8ceaea5](https://github.com/landoftherair/lotr2/commit/8ceaea5b3caa37bb3c57499408b0b50af97ca5e6))
* **trait:** add smashing board trait ([fe50cb8](https://github.com/landoftherair/lotr2/commit/fe50cb8b93112dc35171086a3f2b4fec67021aa8)), closes [#572](https://github.com/landoftherair/lotr2/issues/572)



## [2.8.1](https://github.com/landoftherair/lotr2/compare/v2.8.0...v2.8.1) (2025-10-02)


### Bug Fixes

* **client:** attempt to cache bust icons ([ea1e9aa](https://github.com/landoftherair/lotr2/commit/ea1e9aadde556ba6bde59747988f9f53d7a0e7f6))
* **client:** support icons as svgs, not fonts ([37d6f52](https://github.com/landoftherair/lotr2/commit/37d6f5228a7e99dd527d42f8500e3d92ae2e9c8c))
* **core:** tick effects/queue in opposite order ([a652ab2](https://github.com/landoftherair/lotr2/commit/a652ab2085901b5cb5afee052c4dcd3eb0edcad0)), closes [#533](https://github.com/landoftherair/lotr2/issues/533)
* **corpse:** player corpses should work as expected now ([a8590cf](https://github.com/landoftherair/lotr2/commit/a8590cf9f0a17f01e51d56923ec6138d56f55c51)), closes [#523](https://github.com/landoftherair/lotr2/issues/523)
* **effect:** always hydrate effect timers in hash, too ([7bc9ead](https://github.com/landoftherair/lotr2/commit/7bc9ead33132aaa2cbe851ea932abbee747d6f56)), closes [#530](https://github.com/landoftherair/lotr2/issues/530)
* **gm:** [@teleportto](https://github.com/teleportto) should teleport you to a player if they match ([14c5aff](https://github.com/landoftherair/lotr2/commit/14c5aff714f5043a0878f183d19dd233b6b79ced))
* **lobby:** charselect should have better spacing for class names ([8a20795](https://github.com/landoftherair/lotr2/commit/8a2079508a8d5aacbadf8e4d156a7b6a297ec057))
* **macro:** macro bar changing should work correctly ([8001b1d](https://github.com/landoftherair/lotr2/commit/8001b1d2d0131b9880df06cd7e9d309ef310ed7b))
* **math:** fix xp chart gap between 19-20 ([9b67246](https://github.com/landoftherair/lotr2/commit/9b67246d4c87796cd759304e3609ebc77fd181c7)), closes [#535](https://github.com/landoftherair/lotr2/issues/535)
* **spell:** berserk should not hit player familiars either ([b592ac4](https://github.com/landoftherair/lotr2/commit/b592ac4cf29f1141f9bee2a53b0e098a4fa16e69)), closes [#537](https://github.com/landoftherair/lotr2/issues/537)
* **spell:** dirge and other aoe spells should respect targetting distances exactly ([290f00a](https://github.com/landoftherair/lotr2/commit/290f00ad609d9b3ee880dea7710ad59c086af798))
* **spell:** succor blobs should be removed from belt properly ([cb641dd](https://github.com/landoftherair/lotr2/commit/cb641dd2817340e0cf43d254210d199e6aa82efe)), closes [#527](https://github.com/landoftherair/lotr2/issues/527)
* **spell:** wizard stance will only fight back when damage > 0 ([939fe71](https://github.com/landoftherair/lotr2/commit/939fe71488d417fbff709aa0f1262daf824187e9))
* **talent:** bouncing throws should not hit other players, hopefully fixed ([bd53d12](https://github.com/landoftherair/lotr2/commit/bd53d124e661368b7e185701a7fe73ff4af65830)), closes [#531](https://github.com/landoftherair/lotr2/issues/531)
* **trait:** trait display looks a bit easier to read now ([0661540](https://github.com/landoftherair/lotr2/commit/066154055557465a9882306cfc59600fa2f5d105))
* **ui:** desc text for an item should say what gem its encrusted with ([1f01ead](https://github.com/landoftherair/lotr2/commit/1f01ead7dfce8d709831ac483e03ec1cf7fbbb74)), closes [#525](https://github.com/landoftherair/lotr2/issues/525)
* **ui:** fix gold sprite +4 ([b20d3d0](https://github.com/landoftherair/lotr2/commit/b20d3d0f91ae1704e2069f21c581f8897cf66f15)), closes [#524](https://github.com/landoftherair/lotr2/issues/524)
* **ui:** fix rune codex screen ([2e6c6a7](https://github.com/landoftherair/lotr2/commit/2e6c6a71d6efbd8c3527a6c7c1389e2c4711cb3d))
* **xp:** should not gain xp while dead ([c32d3a6](https://github.com/landoftherair/lotr2/commit/c32d3a6c6785568cc7e10bea623c2abb600c7358))


### Features

* **berserk:** berserk should retarget if it misses every attack on a target ([08e13b3](https://github.com/landoftherair/lotr2/commit/08e13b345a918bff2a63359f7e2f9e4a831e446a)), closes [#539](https://github.com/landoftherair/lotr2/issues/539)
* **death:** when holding a player corpse, their rot timer will pause ([f6f531c](https://github.com/landoftherair/lotr2/commit/f6f531c224df274f740a091b183874c8aedf8be1)), closes [#521](https://github.com/landoftherair/lotr2/issues/521)
* **game:** add sekret project ([21d83b7](https://github.com/landoftherair/lotr2/commit/21d83b73b4698bb14621b02adb7b432f2a44043c)), closes [#485](https://github.com/landoftherair/lotr2/issues/485)
* **gm:** add support for [@exi](https://github.com/exi) showing the item definition ([8a31aa5](https://github.com/landoftherair/lotr2/commit/8a31aa50c6c6c4999e0c4735b759811989630955)), closes [#5344](https://github.com/landoftherair/lotr2/issues/5344)
* **macro:** utilize macro 'for' ([98b58f9](https://github.com/landoftherair/lotr2/commit/98b58f93fcd788b54f878b854e286398b5a312b5))
* **meta:** add modkit metadata to client build process ([2023541](https://github.com/landoftherair/lotr2/commit/20235411a0d11645a0a86ad2828ffd252e8911bd))
* **npc:** encrusters now cost gold ([7c43c4a](https://github.com/landoftherair/lotr2/commit/7c43c4ab6f114154937764a3b145265177cc5295))
* **skill:** add berserk skill & its many modifiers ([db8323e](https://github.com/landoftherair/lotr2/commit/db8323e6f800f17bc0dcee599e21f1ccaeeb4870))
* **skill:** add pounce ([a60ce71](https://github.com/landoftherair/lotr2/commit/a60ce717521b4f81f54af2730bcc068f1c8a0b1d))
* **skill:** add sonic roar skill 519 ([e65a45d](https://github.com/landoftherair/lotr2/commit/e65a45d95f49e825a5f3e8b76ca6f7358ae38041))
* **spell:** add chromatic bolt ([f2df292](https://github.com/landoftherair/lotr2/commit/f2df292fc4aa123fa0bf44b78e82df2d48733066))
* **spell:** gemsense will sense gems encrusted into items ([306af16](https://github.com/landoftherair/lotr2/commit/306af167b9e772be323dd3c8c9c15f881692c5e4)), closes [#525](https://github.com/landoftherair/lotr2/issues/525)
* **spell:** provoke now sets lasttargetuuid ([64ed21d](https://github.com/landoftherair/lotr2/commit/64ed21d93e2afa36699552ba8e600a7c7d5d8e26)), closes [#539](https://github.com/landoftherair/lotr2/issues/539)
* **spells:** add sfx to berserk and revive ([5ea3909](https://github.com/landoftherair/lotr2/commit/5ea3909fd1fff5b33b66fe3add7ae625f688594e))
* **trait:** add extended range trait ([97105cf](https://github.com/landoftherair/lotr2/commit/97105cfd743d0b28cba0a274ea7a238b32445c13)), closes [#539](https://github.com/landoftherair/lotr2/issues/539)
* **trait:** add thundering strikes ([bdedf85](https://github.com/landoftherair/lotr2/commit/bdedf854fbc15ed504b6f120b2791be92a73ac39)), closes [#539](https://github.com/landoftherair/lotr2/issues/539)
* **ui:** add asset hashes export ([b1fb290](https://github.com/landoftherair/lotr2/commit/b1fb2908a4e4701cb343dfa526c166a46eecbf48))
* **ui:** add clear cache/reload options ([6b03b11](https://github.com/landoftherair/lotr2/commit/6b03b1152d3b22fcf2bc64c74008880e8248cb1e))
* **ui:** load icons as a big bundle ([e110bf2](https://github.com/landoftherair/lotr2/commit/e110bf28f8018849d6fce82f89c3cc4237ab0a15)), closes [#541](https://github.com/landoftherair/lotr2/issues/541)



# [2.8.0](https://github.com/landoftherair/lotr2/compare/v2.7.2...v2.8.0) (2025-09-26)


### Bug Fixes

* **client:** assets will load from a FQDN rather than locally, hopefully busting caches ([f33bce4](https://github.com/landoftherair/lotr2/commit/f33bce4d1a8a1d56f65401f0c8d1bf4bbc41eb1c))
* **client:** client $targetting macros work while hidden again ([2415b59](https://github.com/landoftherair/lotr2/commit/2415b59d39f6066a229f19629fcbab1174a165a8))
* **client:** client will no longer try to interact with a door twice ([a7fa0a3](https://github.com/landoftherair/lotr2/commit/a7fa0a3336ec9e8567556bd2215e8e554ddfc7af))
* **combat:** shields will no longer block if you can't use them ([a7a4b49](https://github.com/landoftherair/lotr2/commit/a7a4b49d7c91989b5873ddd41f7c7f7fbf6aee77)), closes [#471](https://github.com/landoftherair/lotr2/issues/471)
* **core:** disable registerfor similar (case-insensitive) user/password ([74f6b47](https://github.com/landoftherair/lotr2/commit/74f6b47c2fbf930f582b1fce5a43bd46ff3d3db7)), closes [#462](https://github.com/landoftherair/lotr2/issues/462)
* **core:** make all teleport-type actions (stairs, climb, teleport) consistent and streamlined ([4825955](https://github.com/landoftherair/lotr2/commit/4825955be3d7d015dac0e54554735ddf87155948))
* **core:** refactor lobby system messages to be done simpler ([cfdc790](https://github.com/landoftherair/lotr2/commit/cfdc790714e72e22078dd12ede28e9fee3de85bd))
* **core:** remove invalid traits on login ([ab5325d](https://github.com/landoftherair/lotr2/commit/ab5325d692b728cdd623f50ed58a882568c99dec))
* **email:** fix email sender stuff to work correctly ([f7ade47](https://github.com/landoftherair/lotr2/commit/f7ade47a1529bf559a7048d5ccddaaf48348135a)), closes [#461](https://github.com/landoftherair/lotr2/issues/461)
* **gm:** dont throw errors for invalid items ([8fa8279](https://github.com/landoftherair/lotr2/commit/8fa8279de28967ba1c28187f9441e29495e3585a))
* **instances:** instanced maps get their spawners back ([a053907](https://github.com/landoftherair/lotr2/commit/a05390732a2d89a9fbebfc23188f4d53472b0045))
* **map:** gold sprite should work for all cases ([1579b77](https://github.com/landoftherair/lotr2/commit/1579b770f3cecf2ac41992964b848515c8d42688)), closes [#498](https://github.com/landoftherair/lotr2/issues/498)
* **map:** teleport objects that are self-map-referential will work again ([225076e](https://github.com/landoftherair/lotr2/commit/225076e7e80336abd773fa19e74ee41a0daf610b)), closes [#473](https://github.com/landoftherair/lotr2/issues/473)
* **perf:** don't send redundant copies of effects ([c600b6a](https://github.com/landoftherair/lotr2/commit/c600b6ac827a6a4aae37db7601fff94a55d97e94)), closes [#505](https://github.com/landoftherair/lotr2/issues/505)
* **rng:** ori/sol creatures get MP now ([e0ade94](https://github.com/landoftherair/lotr2/commit/e0ade944393abf8eee8ff10d3f35bb8968e06352))
* **rng:** rng npcs now spawn with correct stats/skills/etc ([6b55c57](https://github.com/landoftherair/lotr2/commit/6b55c57165088eaa427e9ea428208bb21ff93de7))
* **skill:** rapidpunch no longer works from a distance ([b10e6e0](https://github.com/landoftherair/lotr2/commit/b10e6e088ffb9b90fb45d49ccd2ebd945733b5e1)), closes [#480](https://github.com/landoftherair/lotr2/issues/480)
* **spawner:** fix all other spawner abilities not working ([b50463c](https://github.com/landoftherair/lotr2/commit/b50463cd389508dd1f3abbe55499877349c9765a))
* **spell:** aoe spells should not go through walls ([fd1a266](https://github.com/landoftherair/lotr2/commit/fd1a2669f603a8b31e8141111134e29cf718b5f2)), closes [#504](https://github.com/landoftherair/lotr2/issues/504)
* **spell:** transmute will only transmute 100 items at a time ([b5571e6](https://github.com/landoftherair/lotr2/commit/b5571e61d9638522ce8437e3854280b2438f580b)), closes [#476](https://github.com/landoftherair/lotr2/issues/476)
* **trade:** can no longer trade corpses or succors ([fb5e0f5](https://github.com/landoftherair/lotr2/commit/fb5e0f5847d7c6159ad437437fa361b7d53798c8))
* **trait:** bouncing traits (missile, arrow) now use a different targetting mechanism ([2ae2f50](https://github.com/landoftherair/lotr2/commit/2ae2f5082da81d0311204905ba51a66cb558b075))
* **trait:** fix removing traits that are correctly learned ([ef4158f](https://github.com/landoftherair/lotr2/commit/ef4158f889a0401737299ec3230608d8956a07e5)), closes [#483](https://github.com/landoftherair/lotr2/issues/483)
* **ui:** characters in view now properly allows gaps again ([a45b4bf](https://github.com/landoftherair/lotr2/commit/a45b4bfb9b02abf24bc6a631de266055412de7b4))
* **world:** spawners should serialize/deserialize properly. also, spawner spawning is tied to the game loop rather than a separate timer. also, make it so some teleports won't work until the world is fully loaded ([4229028](https://github.com/landoftherair/lotr2/commit/4229028690082e03dd3f9b3aa07263e05762d328))


### Features

* **effect:** add new bonus xp/skill gains effect, add command to set it ([d4dc32e](https://github.com/landoftherair/lotr2/commit/d4dc32e1c1422e859b93cbc2313b61962c7d76d0)), closes [#512](https://github.com/landoftherair/lotr2/issues/512)
* **gm:** allow avatar spawn to specify a map ([f910151](https://github.com/landoftherair/lotr2/commit/f910151134b7be37fe9ae8c7ea89fb06318cc2e1)), closes [#502](https://github.com/landoftherair/lotr2/issues/502)
* **gm:** eval command now uses modal sendback ([3063c4a](https://github.com/landoftherair/lotr2/commit/3063c4afa5e8df958db30af2a24f8fa459676d43))
* **guild:** show guild in char select ([98404ac](https://github.com/landoftherair/lotr2/commit/98404acacfd2acd775625b264c97ce1c2506c51e))
* **item:** recipe books now tell you what the requirements are on use ([bcbd2fb](https://github.com/landoftherair/lotr2/commit/bcbd2fbaa4a3407a89f163b0c482802ffc8ec97e))
* **item:** show class restrictions on rune scrolls ([9509364](https://github.com/landoftherair/lotr2/commit/9509364bf85725132c91782f89f3ee8d488d5e3f))
* **macro:** support $target as a click/macro replacement ([f0386b7](https://github.com/landoftherair/lotr2/commit/f0386b729b80a58e40eb85d2581dbe7fa9b76940))
* **npc:** add drain bite skills ([66e7494](https://github.com/landoftherair/lotr2/commit/66e749489137d2b37f75154d5139c7699c7f0e47))
* **rng:** rng dungeons now scale item stats in them ([fcd34cd](https://github.com/landoftherair/lotr2/commit/fcd34cdc27b8030553f02ca4a83af132203854ee))
* **skill:** add water damage buildup/etc ([96e686b](https://github.com/landoftherair/lotr2/commit/96e686b95eba0a5937f610de1987c95f0c7242a5))
* **skill:** disease/poison/drain bite scale with level ([cd5a9fa](https://github.com/landoftherair/lotr2/commit/cd5a9faa9889915d4ca8dc423e889a86d48b7682))
* **trait:** add familiarskill trait ([a10004b](https://github.com/landoftherair/lotr2/commit/a10004bd519ad87bfc73727d450533bdcf5b363e)), closes [#494](https://github.com/landoftherair/lotr2/issues/494)
* **ui:** warn if doing an irreversible action on a self-bound item ([d8222c9](https://github.com/landoftherair/lotr2/commit/d8222c929eda6db9d34f29a9c4da6cc6f5101fdb))
* **xp:** xp will slowly increase in requirements post-20 ([5cb74da](https://github.com/landoftherair/lotr2/commit/5cb74dae26cebb0fd86ede58697b3f8d35152135)), closes [#468](https://github.com/landoftherair/lotr2/issues/468)



## [2.7.2](https://github.com/landoftherair/lotr2/compare/v2.7.1...v2.7.2) (2024-10-11)



## [2.7.1](https://github.com/landoftherair/lotr2/compare/v2.7.0...v2.7.1) (2024-10-11)


### Features

* **item:** item tooltip works for percents again ([5f2cf10](https://github.com/landoftherair/lotr2/commit/5f2cf108ad5dc048bb91097f0900868af41707b5))



# [2.7.0](https://github.com/landoftherair/lotr2/compare/v2.6.0...v2.7.0) (2024-10-10)


### Bug Fixes

* **client:** make client reload item files every time they log in ([de312f1](https://github.com/landoftherair/lotr2/commit/de312f1b20cc35ad5f2b6edc4fe136ced5882cd3))
* **core:** createdAt now actually.. works.. whoops! ([4d73411](https://github.com/landoftherair/lotr2/commit/4d734115357027c59cf9573d04e9da89f2984ffc))
* **core:** make migration functionality a separate helper ([0811b27](https://github.com/landoftherair/lotr2/commit/0811b27322bd04ae49dbdea767347d1228909a8b))
* **discord:** bug reporting should not try to open a thread with unlimited size messages, closes [#441](https://github.com/landoftherair/lotr2/issues/441) ([7560e28](https://github.com/landoftherair/lotr2/commit/7560e2802e2dbb2a371c150749bb7d01c5cc2d0d))
* **discord:** upgrade discord.js, move to slash commands ([199fdf5](https://github.com/landoftherair/lotr2/commit/199fdf5b00d910674389dd6d259d03738fac44db))
* **errors:** dont report quitting while not logged in. closes [#440](https://github.com/landoftherair/lotr2/issues/440) ([a3c6c85](https://github.com/landoftherair/lotr2/commit/a3c6c859735d71763ae53d67d157ec91fc226ab4))
* **item:** item descs are now done in a better, more consistent way, and trait text is fixed ([e4e0fd2](https://github.com/landoftherair/lotr2/commit/e4e0fd20828b915297c70c427ee3fb02d3573c94))
* **logging:** better logging around a particular kind of error ([880812a](https://github.com/landoftherair/lotr2/commit/880812abbe04d9a115e91cecdf5886fef2fc2a9e))
* **movement:** make sure there is always some steps, even none, rather than erroring. closes [#437](https://github.com/landoftherair/lotr2/issues/437) ([2b662cd](https://github.com/landoftherair/lotr2/commit/2b662cdd67be7cf592017624f1633d7ce1a1f8cb))
* **npc:** healer npc should revive player and take the corpse item away ([7cb3265](https://github.com/landoftherair/lotr2/commit/7cb32651669e31775272ddd70b8f94e38e81d899))
* **player:** player weapon skill flagging should now work correctly for casters ([fd0f391](https://github.com/landoftherair/lotr2/commit/fd0f3911ad7b9b01d4e68c22f899e946f5d3c902))
* **player:** remove rune scrolls a player can't technically learn ([e709a3e](https://github.com/landoftherair/lotr2/commit/e709a3e9476a7605dbc5a83132830cabda9a2235))
* **rng:** rng dungeon decor is correct now in all cases, hopefully ([977e28d](https://github.com/landoftherair/lotr2/commit/977e28d7353da9fb40d24aa674007c1633312ef8))
* **rng:** rng dungeon trait scroll drops make a bit more sense now ([59e13c8](https://github.com/landoftherair/lotr2/commit/59e13c81e633889d915740bd6c75803297f676c3))
* **spell:** plague spreading should never spread with a duration of -1 on accident ([1bee490](https://github.com/landoftherair/lotr2/commit/1bee490ab4adb0bf656dadfb1cb51999bbbbda70))
* **spell:** tp/mt will no longer cost mp to bring up the menu ([c3911ca](https://github.com/landoftherair/lotr2/commit/c3911cab9c9f3d587e351388c9892bd36fc19e02))
* **spell:** vitalessence AC buff /2 ([d450fdb](https://github.com/landoftherair/lotr2/commit/d450fdbe92bb67117133e143c92fbea55d8c656a))
* **spell:** vitalessence hp value down by 40% ([2a4f163](https://github.com/landoftherair/lotr2/commit/2a4f163c6264097fba2afa49b1d926f49251d1ad))
* **ui:** map now shows correct tiles for objects for any tileset ([a8e3fe1](https://github.com/landoftherair/lotr2/commit/a8e3fe19a5dfe5685d2506660be34e446e1bc816))
* **ui:** really fix arrow/drag interactions ([d0b3e56](https://github.com/landoftherair/lotr2/commit/d0b3e561751ea07566d0ad3e31e0f6d0d33e1a7b))
* **ui:** windows should always be draggable, arrows should still work too ([8985c64](https://github.com/landoftherair/lotr2/commit/8985c64fa89df0479048fd3b4ce4f5e3d8f32ed3))


### Features

* **client:** add bug reporting capabilities that sync to discord ([4ee844f](https://github.com/landoftherair/lotr2/commit/4ee844fd25da633ae9f9de16f222564fecd6e3d2))
* **core:** improve game load time from cold boot by deferring npc initial spawns until after everything has loaded ([db3ac07](https://github.com/landoftherair/lotr2/commit/db3ac073c06b5f982295f4d187d7335e0713766f))
* **effect:** support waterbreathing and lavabreathing ([d7b55ac](https://github.com/landoftherair/lotr2/commit/d7b55ac5e911e7e1a9a77d89918b7cb1c990dc0c))
* **event:** events can now spawn events based on a fail/success condition ([2b43032](https://github.com/landoftherair/lotr2/commit/2b43032e138a2420f387b9535d53908d6eb8118b))
* **gm:** add `[@listplayers](https://github.com/listplayers)` command ([c10a801](https://github.com/landoftherair/lotr2/commit/c10a801a06a461125433ffac80c1f637c4d52043))
* **gm:** add gearup command ([ca0775f](https://github.com/landoftherair/lotr2/commit/ca0775fba3a86216b5f9db06cf61a608861433a3))
* **gm:** some GM commands return modal windows now to make parsing information easier ([77049d8](https://github.com/landoftherair/lotr2/commit/77049d8210014afcf9a523dfcbca0ab2193f3a15))



# [2.6.0](https://github.com/landoftherair/lotr2/compare/v2.5.1...v2.6.0) (2024-09-30)


### Bug Fixes

* **account:** when making an account, premium ref needs to have more info ([df3c22a](https://github.com/landoftherair/lotr2/commit/df3c22a0640fbaf9e2dbd701dc49629d3b6c2456))
* **ai:** agro-related tweaks to make natural resources reset their agro every tick, pet targetting improvements ([2a5469f](https://github.com/landoftherair/lotr2/commit/2a5469f7fa3bcdfcaaeb83b6236720e545a9048d))
* **assets:** load assets when receiving a login response rather than when emitting it ([3c6a790](https://github.com/landoftherair/lotr2/commit/3c6a79080a2801a9a24ab0e46ada5860824c3aec))
* **core:** fix weird movement error. closes [#429](https://github.com/landoftherair/lotr2/issues/429) ([3230f30](https://github.com/landoftherair/lotr2/commit/3230f303ee9bb8eef8365761f0e1740944005c88))
* **core:** forgot password should not send an email if there is no account ([70512de](https://github.com/landoftherair/lotr2/commit/70512dede6a799a9fba4806bf7a67783dcf40f1f))
* **core:** players should have a default sub tier of 0 ([4eb62ed](https://github.com/landoftherair/lotr2/commit/4eb62edd49e6a8d9b281d3a4c0345fb4a5498fc2))
* **core:** spells should flag skill gain ([0baf9d0](https://github.com/landoftherair/lotr2/commit/0baf9d0e5256fe74b3484d38965903737372e920))
* **core:** targetting should now make more sense from a code logstics standpoint, and be more maintainable if it ever needs to change. ([1800350](https://github.com/landoftherair/lotr2/commit/18003506a27c61dc063cc11f8dcf0c785f08403a))
* **effect:** handle unique effects whether or not there's code behind it ([c7391e5](https://github.com/landoftherair/lotr2/commit/c7391e5c8099b0f563963835d8e727f18a38826a))
* **log:** adventure log will let you scroll back if there isn't any active incoming messages ([d4516a6](https://github.com/landoftherair/lotr2/commit/d4516a65b9c45432461eaa84c0c4c5c130274f85))
* **logs:** log crash context when getting override info for a spell. closes [#436](https://github.com/landoftherair/lotr2/issues/436) ([ded07a6](https://github.com/landoftherair/lotr2/commit/ded07a65c3aadc44410aded33d62a2bda9ae02fb))
* **pet:** pets will now target correctly with aoes ([8b8004c](https://github.com/landoftherair/lotr2/commit/8b8004c909c7275390853998dde8c4638e5cf42c))
* **player:** players will remove invalid effects on login ([4f368b1](https://github.com/landoftherair/lotr2/commit/4f368b1bebda6e5a1bf35b40f44b79e542c4e8b6))
* **song:** hard-cap songs to 12 aoe targets, like everything else ([88be645](https://github.com/landoftherair/lotr2/commit/88be645dd4a48739f05ff98445053b6879892785))
* **spell:** bar* spells will now properly use the casters barrier trait levels ([323edb4](https://github.com/landoftherair/lotr2/commit/323edb4245fb21a4241c2bcb3d4260a57c88ef16))
* **spell:** lots of tooltip fixes ([88ed99f](https://github.com/landoftherair/lotr2/commit/88ed99f54b1f460ed7f1e2ddb9e190cb346c1952))
* **spell:** remove useless code for snare ([26a3227](https://github.com/landoftherair/lotr2/commit/26a322725ba59b8b65f9227c8ab31e3dfafc101b))
* **spell:** shadow clones are handled more consistently with other summons ([899dff5](https://github.com/landoftherair/lotr2/commit/899dff5fa019ea8ac773eec9416b497cacee6365))
* **spell:** songs will now give a 10s buff rather than 5, to help prevent lapses ([e816f56](https://github.com/landoftherair/lotr2/commit/e816f567a82eeebae18c2f15802ec65246e986bb))
* **ui:** FOUT-adjacent fix for macro bar ([88a3247](https://github.com/landoftherair/lotr2/commit/88a32473f0109d3191e32bc15b52c519ef8aa348))


### Features

* **content:** support challenge->statsByLevel for further tweaking of the curve ([83f98a0](https://github.com/landoftherair/lotr2/commit/83f98a077109386f8d6438fcb3a92283b764ca84))
* **core:** improve some stat descs ([8d54546](https://github.com/landoftherair/lotr2/commit/8d5454662bb0a8b43205f612fbf4b1833b78ebc6))
* **gm:** takeover logging now makes actual sense ([65278cb](https://github.com/landoftherair/lotr2/commit/65278cbb76e0b062c5adefbad12ef2b3ecc4d396))
* **npc:** new challenge data to slightly adjust stats ([f3cf164](https://github.com/landoftherair/lotr2/commit/f3cf164bb01f789cbf1368d650612094e16cb2a8))
* **npc:** npcs now hit more against lower level players ([ff0acfb](https://github.com/landoftherair/lotr2/commit/ff0acfb2f6372d3f3443292193eb87e647d1d041))
* **options:** can now export window positions and import them ([3931990](https://github.com/landoftherair/lotr2/commit/3931990815e48088a78c8ef3e5888aeb5b556360))
* **pet:** add new pettarget command. can reset agro or force targetting something specific ([766c35e](https://github.com/landoftherair/lotr2/commit/766c35e21bfd2c5da59fd3f68c52875da5e2ab3b))
* **px:** add $pet for pet targetting ([28f05d9](https://github.com/landoftherair/lotr2/commit/28f05d982f396c6b091ceee750a96b80f240e3e2))
* **spell:** FF spell will look nicer now ([654722e](https://github.com/landoftherair/lotr2/commit/654722e52bbb740c460659f6e9977b98dd5612ea))
* **spell:** provoke will force retarget players ([46cde3a](https://github.com/landoftherair/lotr2/commit/46cde3ab8cdd4788888536fd0b845c7c8baec7bf))
* **takeover:** takeover more messages for better debugging ([6c7d8fc](https://github.com/landoftherair/lotr2/commit/6c7d8fc7409c80eaa2607758e6b3bbc51809e31c))
* **targetting:** $targets that target npcs will only target hostile ones now ([6a47472](https://github.com/landoftherair/lotr2/commit/6a4747293b8409e678a8d912f612594bbee18d66))
* **ui:** can now hold window bar + arrow keys for precise window movement ([30f64a4](https://github.com/landoftherair/lotr2/commit/30f64a427703d4bf3b3c713313498f797e98c13e))



## [2.5.1](https://github.com/landoftherair/lotr2/compare/v2.5.0...v2.5.1) (2024-09-24)


### Bug Fixes

* **aoe:** aoe spells should work whether you target directionally, cast on self, or cast at someone ([6e1b556](https://github.com/landoftherair/lotr2/commit/6e1b5563ac268c1e7563abfc7e74ff31c47f777e))
* **crash:** events should not look for events that dont exist. closes [#426](https://github.com/landoftherair/lotr2/issues/426) ([1d5dd1c](https://github.com/landoftherair/lotr2/commit/1d5dd1c88574dd26452940f245e3d139a63a24e9))
* **crash:** search items should only be modified if it exists ([c0b4d83](https://github.com/landoftherair/lotr2/commit/c0b4d83e4ff30e5cc1cf1caee06ac174d06a750a))
* **crash:** swallow rep mod errors ([74743e2](https://github.com/landoftherair/lotr2/commit/74743e2a867c7aa797e7eb2b758459c2d01997d8))
* **death:** some npcs don't have an id, causing errors when they die. closes [#427](https://github.com/landoftherair/lotr2/issues/427) closes [#428](https://github.com/landoftherair/lotr2/issues/428) ([64540a1](https://github.com/landoftherair/lotr2/commit/64540a1de0dc39a642bb3017604296292211d649))
* **effects:** effects should have a nicer name, not show the internal name ([aa99038](https://github.com/landoftherair/lotr2/commit/aa9903891a5622a150452ca1eca686443a77be47))
* **equipment:** equipping items with similar/unique effects should not work if they're held items ([b7f9a1d](https://github.com/landoftherair/lotr2/commit/b7f9a1de41234a9b9aed4abe985f8ff4962d94bf))
* **error:** hopefully fix error propagating invalid GM item creation ([bfe4e5d](https://github.com/landoftherair/lotr2/commit/bfe4e5d8f2eb759363bbf549ee615b4153e4e0cb))
* **error:** hopefully stop throwing on invalid runes ([cc74d37](https://github.com/landoftherair/lotr2/commit/cc74d3717eb48b5297a6c87e93f04f04b9414b3a))
* **festival:** silver festivals should now be announced ([c268669](https://github.com/landoftherair/lotr2/commit/c268669fc5bb8a19ab39fa723af36941d55f7c37))
* **gm:** save when doing a teleport for testing reasons ([c86fab8](https://github.com/landoftherair/lotr2/commit/c86fab8beeadb377c9a6c6065b28ba693ae57f77))
* **item:** items will not cast equipment effects if you can't use the item ([6a44297](https://github.com/landoftherair/lotr2/commit/6a442979ded28a4d0639c825302d1b51a215e8b3))
* **log:** log window will perform better under heavy load ([620b210](https://github.com/landoftherair/lotr2/commit/620b2109affbd249b42a242cfd7889487a3e5265))
* **macros:** cannot delete an active macro bar ([4feb30a](https://github.com/landoftherair/lotr2/commit/4feb30a655eae67652f77f732e6b901c2754aaa1))
* **map:** backfill air under the map so it doesn't look so jank in certain circumstances ([7f112df](https://github.com/landoftherair/lotr2/commit/7f112df1b75115a535eedfdc87991e58f3f4f192))
* **map:** clicking on stuff works again ([ab47dc2](https://github.com/landoftherair/lotr2/commit/ab47dc21d3e179c9ef5e542137943cf29a813f74))
* **npc:** fix some npcs not truly dying when they're dead ([7ca5d1e](https://github.com/landoftherair/lotr2/commit/7ca5d1e8549c986d957d89108876deb01efe917a))
* **npc:** npcs should cast aoes on players, not themselves, where applicable ([27da953](https://github.com/landoftherair/lotr2/commit/27da953c868963d583a8148563c4e67abf23a6d5))
* **npc:** npcs should get a base class assigned to them ([a5f6ba5](https://github.com/landoftherair/lotr2/commit/a5f6ba537c18089a64c146d3cd9c3b53a353a1a2))
* **npc:** npcs should not be able to spawn with a ranged weapon in one hand and non-ammo in the offhand ([9ab5476](https://github.com/landoftherair/lotr2/commit/9ab5476957eccaacd987ce304a30f1702c082f67))
* **perf:** don't send agro changes. if it's there that's enough to indicate hostility ([1e9cf32](https://github.com/landoftherair/lotr2/commit/1e9cf32c4dbd6b659eb0e015826115e1095d5428))
* **player:** players with invalid runes will have them removed. closes [#423](https://github.com/landoftherair/lotr2/issues/423) ([1ffb452](https://github.com/landoftherair/lotr2/commit/1ffb4527c12796dee317373fe8700a3105ae9330))
* **skill:** multishot works for NPCs again ([0205e12](https://github.com/landoftherair/lotr2/commit/0205e12051c97e8fb833e8b2232c521d9afdad5f))
* **skills:** lots of warrior skills that don't have real spells behind them should now work correctly when cast by an npc ([bc922bd](https://github.com/landoftherair/lotr2/commit/bc922bdc4101605c52801f17ab601fecd9a16d9a))
* **spell:** findfamiliar should not scale on level, but skill ([687e53d](https://github.com/landoftherair/lotr2/commit/687e53d1a6ac5c59c46aaa9a16248c3915e735d8))
* **spell:** findfamiliar will now properly scale ([2e389c0](https://github.com/landoftherair/lotr2/commit/2e389c0e671df869905ac9a2f40ff205c97a382c))
* **summon:** summons should not break game ([cf28d5b](https://github.com/landoftherair/lotr2/commit/cf28d5bad1d425aca25bb07e31fd8460ac788785))
* **test:** fix test mode for players using modkit ([ee026cc](https://github.com/landoftherair/lotr2/commit/ee026cc089a7d9b27efab38b10d5eb339ae5e5b5))
* **tradeskill:** single breaks should not give tradeskill points after skill 10 ([ebfe72f](https://github.com/landoftherair/lotr2/commit/ebfe72fcd83e52235fbffceb8ae33466be1b5bff))
* **ui:** fix issue accessing tradeskills ([5b1e1a2](https://github.com/landoftherair/lotr2/commit/5b1e1a2b20ffb2ebe299faa4fd77abf496f69919))
* **ui:** fix ng0600 in some cases ([b8f6903](https://github.com/landoftherair/lotr2/commit/b8f69031ccd8205253696315581993c76c9de890))
* **ui:** more ui fixes ([d30f145](https://github.com/landoftherair/lotr2/commit/d30f145a377ed134999e8207c425b05157d5422b))
* **vfx:** VFX will now render above fluids (and ideally everything else) ([cbeebea](https://github.com/landoftherair/lotr2/commit/cbeebea7fe4dda4fef960a69fb4628786fe11127))


### Features

* **achievements:** add achievements ([4133534](https://github.com/landoftherair/lotr2/commit/4133534632803b02629b650f429988b415391f03))
* **achievements:** add achievements ui ([1411f24](https://github.com/landoftherair/lotr2/commit/1411f243e057949cde505aff1c0f68444df599ce))
* **behavior:** hall of heroes npcs can now equip things ([12dafd1](https://github.com/landoftherair/lotr2/commit/12dafd1a05aa97dd1e3afcc9c6ee4c99e881b113))
* **command:** show skills now has skill name too ([bbabd9a](https://github.com/landoftherair/lotr2/commit/bbabd9ae820e96f4da74ffb73a6d06ab2b48690f))
* **core:** better handling of unknown data; context given to contentmanager ([43a841c](https://github.com/landoftherair/lotr2/commit/43a841c4ed89b78219dadb9f2d5dc939b74045a9))
* **effect:** effects can now change player sprite ([ce665ae](https://github.com/landoftherair/lotr2/commit/ce665ae5df31824dbdfdd41ba7c0021832a8465a))
* **event:** announce avatar spawn/death ([621d712](https://github.com/landoftherair/lotr2/commit/621d712fe5287282f1102a89e2958e830526384f))
* **gm:** add [@send](https://github.com/send) command to send a player somewhere else ([f7d2844](https://github.com/landoftherair/lotr2/commit/f7d2844ec4eb2df6ad964a8b1ec99126fe8d17f0))
* **gm:** add command to forcibly remove an effect ([3bf47b4](https://github.com/landoftherair/lotr2/commit/3bf47b4aee00fb33f47e795016f7a6d8171ac78a))
* **key:** keys now only lose 5000 durability instead of 500000 when failing to unlock a door, allowing 4 attempts before needing repair ([a5e8c7f](https://github.com/landoftherair/lotr2/commit/a5e8c7fb3051d4c19297c960785c9b578dcaa0c1))
* **look:** rework look to look at decor/interactables ([2785685](https://github.com/landoftherair/lotr2/commit/278568579cee20e2202bd5a208a291b1d16edb45))
* **map:** support teleportMessage, requireHeld, etc for all teleport types ([a6f5d9d](https://github.com/landoftherair/lotr2/commit/a6f5d9d358ea30fa39bdf240549b672b2fd723ee))
* **npc:** npcs have their own damage scaling tiers ([710d1ec](https://github.com/landoftherair/lotr2/commit/710d1ecfc9c4ce55f0de4689c6294f8a5cc30812))
* **npc:** npcs will no longer talk to people they can't see ([150e1ee](https://github.com/landoftherair/lotr2/commit/150e1ee0f56179713f467cc475bdcc1b560dc242))
* **perf:** don't send a lot of superfluous values to client ([f940726](https://github.com/landoftherair/lotr2/commit/f940726364a5ebf4b16a0dd64019c3061f886a6c))
* **perf:** don't send combat ticks unless it's starting or ending. change default CT to 6 ([d341b3f](https://github.com/landoftherair/lotr2/commit/d341b3fc3edd8a2e02495bba7f64f52409f0c068))
* **perf:** don't send currentTick for effects, should reduce lag significantly ([e0ab354](https://github.com/landoftherair/lotr2/commit/e0ab35421e2b0390952428151125977d242c6ef3))
* **perf:** send fewer npc keys ([654c193](https://github.com/landoftherair/lotr2/commit/654c193efddd9292530e6488e62f3de4aac67ab0))
* **players:** admins can now create codes to give to players that they can claim ([67c1d7c](https://github.com/landoftherair/lotr2/commit/67c1d7c883a8a4bc91d9ab0f84273f29e52fcb96))
* **spell:** auto spells should now have a way to indicate they hit only the caster (teleport, succor, etc) ([dd02271](https://github.com/landoftherair/lotr2/commit/dd02271a17743049de7cdedab0d18eb0c62f041d))
* **spell:** transmute now takes the better of thief/mage skill ([7f088c9](https://github.com/landoftherair/lotr2/commit/7f088c92329c5f0232dd217d7021459883fb3404))
* **spell:** use duration as charges now exists. fix vitalessence to use this ([b594d98](https://github.com/landoftherair/lotr2/commit/b594d985d5af25d9f457322e9fcf60882d89f26f))
* **succor:** succor casts now scale based on restoration/5 ([c2bac8d](https://github.com/landoftherair/lotr2/commit/c2bac8d52dc0964de46cf235b754da6cb59db851))
* **trait:** add dispelling missiles trait ([5f86fd5](https://github.com/landoftherair/lotr2/commit/5f86fd5686d8410dfcb4ff3d4956a24ad0c06a23))
* **trait:** add sonic missiles trait ([b1f7fd7](https://github.com/landoftherair/lotr2/commit/b1f7fd7cb639cab0a4cf0f102fb732a80d957ce6))
* **ui:** add trade enable, trade drag/drop functionality ([73c5ee0](https://github.com/landoftherair/lotr2/commit/73c5ee0ef3b56c563d389fa09af372c9afc44169))
* **ui:** massively improve effect area ([9b89937](https://github.com/landoftherair/lotr2/commit/9b8993791b355503583176e0146e71246acc841d))



# [2.5.0](https://github.com/landoftherair/lotr2/compare/v2.4.0...v2.5.0) (2024-09-06)


### Bug Fixes

* **arcanist:** fix arcanist not gaining skill ([5895dd9](https://github.com/landoftherair/lotr2/commit/5895dd93559c8e3cde9b0309a8d1ac26f04c88f0))
* **core:** fix error where you could leave a map twice if you slammed ([6407286](https://github.com/landoftherair/lotr2/commit/64072867ec284b3776414c17e7f10b81b9ecd243))
* **core:** handle getting 'hands' items better ([0d5bfd9](https://github.com/landoftherair/lotr2/commit/0d5bfd9ae99ec83cd21d4d5fc9bee7c815fa5b5b))
* **core:** make all unique npc spells castable again ([b2f8eaa](https://github.com/landoftherair/lotr2/commit/b2f8eaa73259a60e495bd7ebfb5a97020652bc1d))
* **core:** remove a lot of unnecessary files with regards to new content process ([cf2d0c5](https://github.com/landoftherair/lotr2/commit/cf2d0c58b5bf1fbdc7f468ea038285909f353552))
* **crafting:** crafting with a transferOwnerFrom item should work even if that item is in sack ([d2467f6](https://github.com/landoftherair/lotr2/commit/d2467f62f6db12b5620a8d3deb45e9668d5106ff))
* **dice:** make internal dice less bad. they now have a better lower bound and don't completely ruin the chances of good damage ([01bf3e1](https://github.com/landoftherair/lotr2/commit/01bf3e1bf12e27e1dd6a9fb20a12a78423c0e6e9))
* **dynamicevents:** dynamic events should not fail to init if a map failed to load ([22f7b9c](https://github.com/landoftherair/lotr2/commit/22f7b9c6f6cb4edbfd91d2ffe7c19418ec17dfc3))
* **npc:** some npcs could have no name ([1ca34bc](https://github.com/landoftherair/lotr2/commit/1ca34bcacdae6307ec9bab6ac3fef651a46fb7f6))
* **perf:** vortex will now only take a max of 50 items at a time ([39e0db7](https://github.com/landoftherair/lotr2/commit/39e0db7e077550d0798b15021afd119856e66cb5))
* **spells:** static potency spells should always be rounded down ([2d62956](https://github.com/landoftherair/lotr2/commit/2d629562a162eb5912fe08137f47acd7a750e049))
* **spells:** sweep/multistrike use the same aoe targetting mechanism as spells. spells are now hard-capped to 12 aoe targets by default ([d227653](https://github.com/landoftherair/lotr2/commit/d2276533501ce1a98c4a214f8d327a31920b3d11))
* **stats:** fix xp/skill% ([7040e35](https://github.com/landoftherair/lotr2/commit/7040e3532daa05e26c397397c3725ddace271a73))
* **trait:** arcane hunger now caps at 15 stacks at level 50, scales slowly along the way ([21268c1](https://github.com/landoftherair/lotr2/commit/21268c10b74d745eec288c9097088b123e07f745))
* **world:** world loading changes should be faster, but also not stop ori/solo from getting spawners ([69ca054](https://github.com/landoftherair/lotr2/commit/69ca05475ef1f01ea544ca9e14d793ad216ebf55))


### Features

* **class:** add a new class ([dde31a2](https://github.com/landoftherair/lotr2/commit/dde31a26e89cc628101af0e323a0aff40946d3e1))
* **core:** can now create basic ([06d31e4](https://github.com/landoftherair/lotr2/commit/06d31e4ae8fa6dae4f37afd79cfb4a62d9b88228))
* **core:** fix a lot of duration=-1 spells by specifying this from content editor ([3717637](https://github.com/landoftherair/lotr2/commit/371763789c5ad717abba1715780f1ac0ff4c9ef5))
* **core:** improve handling of classes for most aspects of the game, making them more configurable ([a7f1a31](https://github.com/landoftherair/lotr2/commit/a7f1a310aa1b36c05654011e2f789c2892585812))
* **core:** remove a lot of unnecessary spell definitions ([13defa3](https://github.com/landoftherair/lotr2/commit/13defa3a834ff4076e21db62fd2b0ba5ec293513))
* **core:** rework base class abilities into features that can be toggled ([ddcef10](https://github.com/landoftherair/lotr2/commit/ddcef1088388508fb968b2b748bd4f6ee5ec6ad9))
* **dx:** add content watch/build script ([540a955](https://github.com/landoftherair/lotr2/commit/540a955cc3f450e2d298fd822702689e26f163b4))
* **gm:** add takeover command to observe npcs. closes [#343](https://github.com/landoftherair/lotr2/issues/343) ([46d8a2b](https://github.com/landoftherair/lotr2/commit/46d8a2b72636c139855824f2693a8ac873a53aca))
* **item:** add new effect to gain silver ([bc7cf46](https://github.com/landoftherair/lotr2/commit/bc7cf4617e1aa20cabbc8271419d1241a656d5c8))
* **modkit:** include macicons in dist ([e2a4e42](https://github.com/landoftherair/lotr2/commit/e2a4e4209e67822899b2417a76ffd3754630d660))
* **npc:** npcs that are alive longer give more xp - up to 400% XP for 8 hours of being alive ([a5459d8](https://github.com/landoftherair/lotr2/commit/a5459d8d0ee0c3519af6b872a8a9df676786f613))
* **server:** add better DX for restarting server when maps change ([89eafb2](https://github.com/landoftherair/lotr2/commit/89eafb2d02b54fdadf4093277c0e2f1ba94a7836))
* **spell:** add cleanse to remove curses, add cleanse to healer trainer ([e77d60d](https://github.com/landoftherair/lotr2/commit/e77d60db4f82279c76b56a94ab4f05c2b1e9e9bd))
* **tooltips:** buff tooltips now support potency5 and potency10 for barnecro ([6693503](https://github.com/landoftherair/lotr2/commit/6693503e8c676680bea6572bae22a044d1df3543))
* **trainer:** trainers now charge a bit more for their skill training. closes [#219](https://github.com/landoftherair/lotr2/issues/219) ([13177a1](https://github.com/landoftherair/lotr2/commit/13177a18006e819ad33be1418edbbc7491347200))
* **trait:** add arcane hunger ([be054b8](https://github.com/landoftherair/lotr2/commit/be054b862b541008c2a020ce87f6b1627e9459f6))



# [2.4.0](https://github.com/landoftherair/lotr2/compare/v2.3.0...v2.4.0) (2024-08-27)



# [2.3.0](https://github.com/landoftherair/lotr2/compare/v2.2.6...v2.3.0) (2024-08-26)


### Bug Fixes

* **client:** fix computed in health bar showing wrong data ([aa286a7](https://github.com/landoftherair/lotr2/commit/aa286a7263a0099329fd6370d6ab5c040ad1db93))
* **findfamiliar:** pet skills should be given correctly now ([9e07b87](https://github.com/landoftherair/lotr2/commit/9e07b87cbe06c8f4d0f9b778cb9a194b89a6eb7d))
* **gm:** [@teleportto](https://github.com/teleportto) will now let you specify a number to go to instead of always assuming the first ([4608592](https://github.com/landoftherair/lotr2/commit/4608592a553c001b2a1d6a56dc532580b93442f0))
* **log:** adventure log visual fix ([d600eda](https://github.com/landoftherair/lotr2/commit/d600edaeeff4836fd129ce81618ce2c7c68f6494))
* **mp:** thieves and warriors can no longer use mp bottle ([cea0f47](https://github.com/landoftherair/lotr2/commit/cea0f47dbf727cbcd8d99c82afcf59ab7c4dd15c))
* **server:** improve server load time ([888ab4c](https://github.com/landoftherair/lotr2/commit/888ab4ca8b07471ee3a0304703962ff98ce1c35d))
* **spellshield:** spellshield will round given saving throw value ([c99f923](https://github.com/landoftherair/lotr2/commit/c99f92333d0a93830bae191fcc282270c13040ef))
* **ui:** double tooltip skill display patch ([d778d2d](https://github.com/landoftherair/lotr2/commit/d778d2d7cff349a04749d0c4e3dd5962e2809e71))
* **ui:** fix perf for adventure log ([7ca20ab](https://github.com/landoftherair/lotr2/commit/7ca20ab5a7c45f94cbc13811d780c88a8c161201))


### Features

* **command:** take/place works with ground. closes [#119](https://github.com/landoftherair/lotr2/issues/119) ([7214234](https://github.com/landoftherair/lotr2/commit/721423452ba1affd1ba306530a6613965f345960))
* **gm:** add [@examineground](https://github.com/examineground) ([5061452](https://github.com/landoftherair/lotr2/commit/50614525ebfdedd11cd8cf23c5ddfc70634d2819))
* **gm:** add [@modground](https://github.com/modground) for parity ([50e4530](https://github.com/landoftherair/lotr2/commit/50e4530b1cb2eafe02067f4ced9fa0d685e6c16a))
* **gm:** add command to forcibly respawn a matching npc by name ([df35cf2](https://github.com/landoftherair/lotr2/commit/df35cf2884bedbd95e2da7dc02480ce0f1d25d1f))
* **npc:** npcs will deagro over the course of 30 seconds, and can be hugged to clear agro on player side. closes [#411](https://github.com/landoftherair/lotr2/issues/411) ([ddc6159](https://github.com/landoftherair/lotr2/commit/ddc6159a44f24aae04f2546870a93fac5d096147))
* **ranged:** ranged weapons that use ammo will now grab ammo from sack if there is some, when running out of ammo ([fe32322](https://github.com/landoftherair/lotr2/commit/fe32322d48929df566dd5423f6e82a7146d875f9))
* **trainer:** add traveller trainer. closes [#404](https://github.com/landoftherair/lotr2/issues/404) ([de294e8](https://github.com/landoftherair/lotr2/commit/de294e86ee67ae684e22a67c684f31f2f6c275d5))
* **world:** load world maps from an additional location if available ([4e73d21](https://github.com/landoftherair/lotr2/commit/4e73d21a027722e5123bcd8ba04b91355f5982fa))



## [2.2.6](https://github.com/landoftherair/lotr2/compare/v2.2.5...v2.2.6) (2024-08-16)


### Bug Fixes

* **core:** prevent non-items from being attempted to be added to the ground ([8bb6149](https://github.com/landoftherair/lotr2/commit/8bb61498d30a383278ec6c3fbd20eb28d1f5d315)), closes [#347](https://github.com/landoftherair/lotr2/issues/347) [#346](https://github.com/landoftherair/lotr2/issues/346)
* **crafting:** tear should work on flowers now ([64db5c8](https://github.com/landoftherair/lotr2/commit/64db5c842944a0d3c30b294085e9606ae7180138))
* **event:** make it so double trouble cant keep targetting the same npc over and over. closes [#385](https://github.com/landoftherair/lotr2/issues/385) ([d4d930d](https://github.com/landoftherair/lotr2/commit/d4d930d29db2e23e7e448ff83b07718d3924bd9d))
* **events:** dynamic events will not happen unless there is at least one player online, preventing lots of spam ([b2e56a1](https://github.com/landoftherair/lotr2/commit/b2e56a16a163a18e3d8427b78fe076452a494b52))
* **gm:** create gm command now emits the correct message ([6146fce](https://github.com/landoftherair/lotr2/commit/6146fce4d290015cce1cee784321542b98a49126))
* **gm:** create gm command now emits the correct message ([c26f659](https://github.com/landoftherair/lotr2/commit/c26f65909e02f60266082350e7ef694c3ddcc4b4))
* **materials:** identical items on the ground will go into material storage (or fail) rather than try to piecemeal them in. closes [#348](https://github.com/landoftherair/lotr2/issues/348) ([346a413](https://github.com/landoftherair/lotr2/commit/346a4135fcaa8ceb0598e55125e8a18272b2fe55))
* **npc:** artificer will now take exactly as many items as required, closes [#349](https://github.com/landoftherair/lotr2/issues/349) ([cd5870b](https://github.com/landoftherair/lotr2/commit/cd5870b1e99a71cf1c2d6d4dccaa55bbd2f6f185))
* **rng:** hopefully better handling of loading rng dungeons ([5c65401](https://github.com/landoftherair/lotr2/commit/5c65401d23db47993b52083253634c05ce13aa7c))
* **spell:** eagle eye now shows invisible things as intended. closes [#401](https://github.com/landoftherair/lotr2/issues/401) ([40be9a2](https://github.com/landoftherair/lotr2/commit/40be9a2937451b371a3154c6119aeefeaba7a394))
* **spell:** massteleport will no longer go on cooldown while the dialog is open ([3628e67](https://github.com/landoftherair/lotr2/commit/3628e67fad1378e88fbcf0a206109ada6b15262f))
* **stats:** xp/skill% stats now work correctly. closes [#350](https://github.com/landoftherair/lotr2/issues/350) ([a519684](https://github.com/landoftherair/lotr2/commit/a519684ea2828ba431b722065001d85b96eced43))
* **transmute:** transmute base potency 30 -> 10, phil stone 20 -> 10 ([8ce4fa3](https://github.com/landoftherair/lotr2/commit/8ce4fa308d482d8968dc207ded5b158855a4f1a0))
* **ui:** hide death border when appropriate, whoops! closes [#407](https://github.com/landoftherair/lotr2/issues/407) ([4ac5eff](https://github.com/landoftherair/lotr2/commit/4ac5effdbffab32b6abc9d13a900ef4b8a26060b))


### Features

* **charlist:** rework char list to be a bit more performant ([e46d8af](https://github.com/landoftherair/lotr2/commit/e46d8af8574807d2b5dfa31b479c2100c6d9a431))
* **gm:** add [@modcreature](https://github.com/modcreature) ([3939e36](https://github.com/landoftherair/lotr2/commit/3939e3665d9a45a748980bcc1a10bb47424406d1))
* **levelup:** tell players how much hp and mp they get on level ([7080aa0](https://github.com/landoftherair/lotr2/commit/7080aa0ec869c27f7d01ab9286ba7323898f275b))
* **login:** improve asset loading process on login ([e98a02d](https://github.com/landoftherair/lotr2/commit/e98a02d4ec225a72cc9a720e57939baf483b8cdc))
* **map:** support isTester blocks for teleporters (blocks anyone not a tester or GM) ([ad003b6](https://github.com/landoftherair/lotr2/commit/ad003b66f2d09efbfd54fa23cb4c84d5bfe748db))



## [2.2.5](https://github.com/landoftherair/lotr2/compare/v2.2.4...v2.2.5) (2022-07-08)


### Bug Fixes

* **ai:** support NeverAttack monster groupings to disallow attacks from any NPC ([134d9ea](https://github.com/landoftherair/lotr2/commit/134d9eaf5ed0cb82cc964cfba72d4dff5d5dcc9a))
* **core:** hostility = Never NPCs should not always see their targets ([03e4f21](https://github.com/landoftherair/lotr2/commit/03e4f21b3bb998b7fdeb628889d6fa3e695f449e))
* **core:** itemhelper somehow gets items without mods ([a559eec](https://github.com/landoftherair/lotr2/commit/a559eec1aaa5ac72a052e71dda45ee022a69510d)), closes [#339](https://github.com/landoftherair/lotr2/issues/339)
* **solokar:** npcs will now correctly utilize challenge data for hp/xp/gold numbers ([9e29f2e](https://github.com/landoftherair/lotr2/commit/9e29f2e4cacd5629e77a93628c3a798292e87b63))
* **sub:** players without a sub entering a sub-only area should get teleported out and have their respawn point reset ([bff39f3](https://github.com/landoftherair/lotr2/commit/bff39f38ff24ee1e3dc5ef898c968bd1f8d78a88))
* **tradeskill:** fix inevitable access error for when an unmodded item has no owner ([fe8da76](https://github.com/landoftherair/lotr2/commit/fe8da768b2b8d8d1f8089e13ee4c060aaacc5eb4))
* **ui:** change dialog a bit for teleport ([16d38b2](https://github.com/landoftherair/lotr2/commit/16d38b2bce4a6610c12a5dbf712bddceca2385a7))
* **ui:** no ancient runes list looked a bit wack; hid the list when it shouldn't be there ([7406c1c](https://github.com/landoftherair/lotr2/commit/7406c1c89aab21c473dc36022e2a841a947d028c))


### Features

* **api:** add force reboot option ([22adf43](https://github.com/landoftherair/lotr2/commit/22adf43cae015a8eab55c84bb3254b6c9e51c789))
* **builds:** build manager will now save rune config; merged rune codex + traits into talents ([580aa57](https://github.com/landoftherair/lotr2/commit/580aa57615683a59327a1d2e37b7068f3065d592))
* **core:** add crash context logger to track most recent actions in game pre-crash ([fc0c6d5](https://github.com/landoftherair/lotr2/commit/fc0c6d537337c0f4d7c36ad03f9f8b89f5c4060c)), closes [#340](https://github.com/landoftherair/lotr2/issues/340)
* **core:** new env variable for logging crash context to terminal ([6bfebae](https://github.com/landoftherair/lotr2/commit/6bfebae6e0ad8c97f746226da66102cfbd2dff7b))
* **gm:** allow for overriding spell potencies on the fly if needed for testing ([e515ac3](https://github.com/landoftherair/lotr2/commit/e515ac3ef0d8ce541e7d3e96be4cb8ef973bfadc))
* **npc:** npcs now, generally speaking, use an hp multiplier from their base hp instead of setting it directly ([4d71181](https://github.com/landoftherair/lotr2/commit/4d7118149eebe505f13429730b9acec8556ca15b))
* **npc:** npcs with no set skills or stats will infer the proper default from the game CR data ([5718964](https://github.com/landoftherair/lotr2/commit/5718964216dd8b5f7d0c8c427ceeaa165bbaf92d))
* **solokar:** challengeify mp too for the mod tools sake ([0d763b4](https://github.com/landoftherair/lotr2/commit/0d763b46ebd52501944eaa17575550e5e308b122))
* **tradeskill): add shatter, tear, update DE. new tradeskills (need content:** foodmaking, weavefabricating, gemcrafting ([eccbf93](https://github.com/landoftherair/lotr2/commit/eccbf9329b21cc1be17d574d8b907289f1cb6906))
* **tradeskill:** add foundation for 3 new tradeskills ([6bed72e](https://github.com/landoftherair/lotr2/commit/6bed72efc9a5c0a9fbe76e0b9ebfee0a63045764))
* **tradeskill:** npc enchanter can now imbue empty husk items with any rune scroll of the right level ([c5d7a9e](https://github.com/landoftherair/lotr2/commit/c5d7a9e8bfdae31fb68f4818acc8f6d5fd53c21b))
* **ui:** add new option to show HP value instead of % ([859698e](https://github.com/landoftherair/lotr2/commit/859698ee5148381610a70c8cc08c39324d53dbc7))



## [2.2.4](https://github.com/landoftherair/lotr2/compare/v2.2.3...v2.2.4) (2022-06-27)


### Bug Fixes

* **combat:** reflecting damage should not trigger outgoing effects ([c58764d](https://github.com/landoftherair/lotr2/commit/c58764de67856ca1b23713e98f08d2a768c66699))
* **command:** better limit control on [@si](https://github.com/si) ([6fab4e6](https://github.com/landoftherair/lotr2/commit/6fab4e61d81a783d5697579cda8a3bc9a2bbcc07))
* **core:** additional support for requireClass on teleports ([93975dc](https://github.com/landoftherair/lotr2/commit/93975dc7cc03050e40ef9ab0092f2f1e1474060c))
* **core:** challenge DR should be able to further scale based on lvl ([4bbe493](https://github.com/landoftherair/lotr2/commit/4bbe493c42c509651e438893c2ee011c1f3a9778))
* **core:** don't save grounds that don't exist ([fbb873e](https://github.com/landoftherair/lotr2/commit/fbb873e54a99d1ee343b5d4958d2f6c7a19e7000)), closes [#329](https://github.com/landoftherair/lotr2/issues/329)
* **core:** drink will take exact heal and exact heal regen bottles ([211c9ab](https://github.com/landoftherair/lotr2/commit/211c9ab35ee44b114d2b2cde042f5ff293619bcc))
* **core:** fix autoset for paid skill value ([cfc56c0](https://github.com/landoftherair/lotr2/commit/cfc56c05d2e398dad78300c0c92c1198d6fd5b0d))
* **core:** flagged skills sometimes being upset causes issues; closes [#327](https://github.com/landoftherair/lotr2/issues/327) ([9ff1aa8](https://github.com/landoftherair/lotr2/commit/9ff1aa824eebd63e7006ff9edb41550db06b4bc2))
* **core:** forgot PW email will remind you of your username and temp password ([05a128f](https://github.com/landoftherair/lotr2/commit/05a128fde6c169600a03a151f4c70c7cd199504e))
* **core:** isOwnedBy sometimes getting an item that has no mods ([1f1e821](https://github.com/landoftherair/lotr2/commit/1f1e82148a7e67098d841afd9728feca89d5789a)), closes [#334](https://github.com/landoftherair/lotr2/issues/334)
* **core:** prevent npc level from exceeding CR level range ([79807c5](https://github.com/landoftherair/lotr2/commit/79807c531168636ca21eb42908b3a0bcfe6069e8))
* **core:** rerolling a character will no longer tie the lockers incorrectly if the id is unspecified; also, it will create a new, correct instance if there is no id set ([f40cf44](https://github.com/landoftherair/lotr2/commit/f40cf44570a2cd846099c7ba1156648a5bf47957))
* **core:** rune scrolls with an empty restrict array should still work ([8a26f28](https://github.com/landoftherair/lotr2/commit/8a26f28e3c7040bd864114bde22959b6726eaa06))
* **core:** set allegiance defaults for all factions on create, closes [#331](https://github.com/landoftherair/lotr2/issues/331) ([737fbc1](https://github.com/landoftherair/lotr2/commit/737fbc18665f3328a1ecf1940985837629ab280a))
* **core:** taking items from a stack should not bind the entire stack ([d26755b](https://github.com/landoftherair/lotr2/commit/d26755bdb8c17a463a3dd7c81acda4eab561f420))
* **core:** thieves will no longer check current mp for hp-consuming spells ([44ba0ac](https://github.com/landoftherair/lotr2/commit/44ba0acd2c385956cb98c9e8671bc17681da37ff))
* **discord:** custom ori/solo items should show up correctly ([166bfe3](https://github.com/landoftherair/lotr2/commit/166bfe39ced2b67f707ff998264f0966e8444f80))
* **market:** gold listings were created but not assigned to any particular user; users will now be able to pick up gold for new listing purchases ([73abfdd](https://github.com/landoftherair/lotr2/commit/73abfdd94fb829b899d03457db0d81b054df5aba))
* **npc:** encruster will no longer let you encrust arrows ([d4c564b](https://github.com/landoftherair/lotr2/commit/d4c564b1e4b0414524b5f89d6b433c14bb0ff499))
* **npc:** encruster will not encrust transient items ([712b280](https://github.com/landoftherair/lotr2/commit/712b2803be8265fb104a1f2970e7764a576723bb))
* **npc:** healer trainer will not revive in twisting ether scenarios, due to thedanger ([30c7ff3](https://github.com/landoftherair/lotr2/commit/30c7ff32b72d578e498b25e69c612078ef25ce39))
* **npc:** train function has an extra safeguard ([bb3a00e](https://github.com/landoftherair/lotr2/commit/bb3a00e8e9a917cf7631735721e51e3966075cc6))
* **npc:** training npc would fail if null is given to the math functions ([b9f9bf8](https://github.com/landoftherair/lotr2/commit/b9f9bf8a5ddf2ef5a611794b77a556af730a33e6))
* **rngdungeon:** use allowHiddenWalls property, how did this get missed? ([65db146](https://github.com/landoftherair/lotr2/commit/65db146ad542e1decf09a525adb0697bb52b5c71))
* **solokar:** artificer will treat gloves and claws as weapons ([a3720a8](https://github.com/landoftherair/lotr2/commit/a3720a83288e3f187d1f5ae46fd984c7e387b7c4))
* **solokar:** gem selection will give a gem instead of telling you to pick something else ([ac02675](https://github.com/landoftherair/lotr2/commit/ac02675b374c6a78d1509c09b423cde22e90fa1b))
* **solokar:** make the game not refuse to load if no solokar items are in the drop table, just spit out a warning instead ([0be9fa9](https://github.com/landoftherair/lotr2/commit/0be9fa9295fef4dc888f9186ec7dd756a57a3401))
* **solokar:** mob density will be more spread out from now on ([f9d9f57](https://github.com/landoftherair/lotr2/commit/f9d9f577bfbc6a446f68c06b8f5553a2c4a0d3d0))
* **solokar:** remove all npcs before regenerating the map; may stop items from showing up on the ground ([a601fa3](https://github.com/landoftherair/lotr2/commit/a601fa3b220ba3f21895ddab1e7a801e8904c175))
* **spell:** barfire/barfrost have correct tooltips factoring in thermal barrier ([d5fc1e4](https://github.com/landoftherair/lotr2/commit/d5fc1e401ec2a51e57f1cf037ebe7ac5647f0d87))
* **spell:** distraction spell can only apply one distraction per person ([5492b09](https://github.com/landoftherair/lotr2/commit/5492b097994ff010055f3ff42c6535e97424042d))
* **spell:** findfamiliars now have darkvision ([12396ac](https://github.com/landoftherair/lotr2/commit/12396ac8cafcf2c803440a0c9187fa1529578dba))
* **spell:** imbueflame, combust, and volcanostance could work together to grant double kills in some cases ([9c85a29](https://github.com/landoftherair/lotr2/commit/9c85a2922c6017a101165dd303b7119ef8204289))
* **spell:** riftslash will not allow strange dual wield combos ([6730878](https://github.com/landoftherair/lotr2/commit/6730878c5fb216ad8013c3c1333fc76c75640694))
* **spell:** sweep should now properly ignore darkness and target a bunch of things randomly ([0130482](https://github.com/landoftherair/lotr2/commit/01304828fc4f79f041086179cbc84a6890a23c06))
* **spell:** wellspring will reset CD if it fails to cast ([fa92248](https://github.com/landoftherair/lotr2/commit/fa922480a72e6997dedc9bce64282df34633fa9e))
* **thief:** stealth has been renamed to energy ([298a41d](https://github.com/landoftherair/lotr2/commit/298a41de2d8615407b61b3105bd321c899858b93))
* **ui:** attempt to fix a substring crash ([8b4320f](https://github.com/landoftherair/lotr2/commit/8b4320fc0a69f100bab0956cb7c0e37004606c36))
* **ui:** cannot load a build that doesnt exist ([22a4d4a](https://github.com/landoftherair/lotr2/commit/22a4d4ae87257c3ba2144fe8aeef2b1017eb84c0))
* **ui:** clicking on previously-gray-tag enemies would not allow normal attack clicks to go through ([bb22bb7](https://github.com/landoftherair/lotr2/commit/bb22bb76c95e0db2029db26a3a2388342e869e02))
* **ui:** delete an error that I have no idea how to resolve otherwise ([0c8fdaa](https://github.com/landoftherair/lotr2/commit/0c8fdaa3e5a4c4720006bc1482c427d3094e2132))
* **ui:** desc text for items would not include both stats and mod stats, most notably when tanning a corpse ([3805afa](https://github.com/landoftherair/lotr2/commit/3805afa2b33de52e7d9d782633d31bd62b967be7))
* **ui:** fix situation in which desc text might throw an error ([a2e1fe8](https://github.com/landoftherair/lotr2/commit/a2e1fe8cc7e3c37fe4a1993b3a666aedd7925faa))
* **ui:** fix situation in which UI might throw an error getting binds prop from item ([cf7385a](https://github.com/landoftherair/lotr2/commit/cf7385a1e2bb252ce519fb968ca815ca3e37ba9b))
* **ui:** fix situation in which UI might throw an error getting items from ground/groups ([d797898](https://github.com/landoftherair/lotr2/commit/d797898a11b4b38118aa4564e9ad4760d4608507))
* **ui:** learnedspells should apply to macro disabling for default spells, too ([d0cd625](https://github.com/landoftherair/lotr2/commit/d0cd62551a58f82ba1ee0516aabae360e77edb31))
* **ui:** make teleport CTA more clear in teleport menu ([06d52be](https://github.com/landoftherair/lotr2/commit/06d52be4553a6d99d43a6d884392b8053ad8961c))
* **ui:** mat-select will wrap where needed ([1ff4c2c](https://github.com/landoftherair/lotr2/commit/1ff4c2cafca78b54f44fde0d38dda67a1062ac9e))
* **ui:** only display stealth effect for characters that are Hidden ([b25946d](https://github.com/landoftherair/lotr2/commit/b25946d1d96db8f3aa828984e66afb5291b5c052))
* **ui:** remove alwaysOnTop from traits ([f43c9bb](https://github.com/landoftherair/lotr2/commit/f43c9bb2b8a1e227bf03197ab1239fd8809040d5))
* **ui:** teleport menu and all menus that have > 5 options will now have options side by side in two columns instead of being one big column ([4763154](https://github.com/landoftherair/lotr2/commit/4763154bf65413f5842fadd5837bc4013fd55b9e))
* **ui:** TrapSet category should not be visible, and also not usable ([bb52f7f](https://github.com/landoftherair/lotr2/commit/bb52f7f7a63cbb3de6a1eb187dddbb5345fe5850))
* **ui:** ui sprites will now properly be transparent if they're hidden ([62579c6](https://github.com/landoftherair/lotr2/commit/62579c6d5df073b352dad4c3f39149d61e91e40d))
* **ui:** when anything dies, only reset target if the current target died ([8cc4fd1](https://github.com/landoftherair/lotr2/commit/8cc4fd1bd4562332b3c1b4b3b950d0753b25ccc7))
* **ui:** when focusing input, focus the end of the line, not the start ([10de881](https://github.com/landoftherair/lotr2/commit/10de881bcdae04fa9b5c4bc01493aac5192faf4a))


### Features

* **core:** add build manager ([1a36a5c](https://github.com/landoftherair/lotr2/commit/1a36a5c53df88426ed5e2e38ad98965b70637dcc))
* **core:** add thieves guild ([f2889c3](https://github.com/landoftherair/lotr2/commit/f2889c3e90aef15dced2b0b1050ff2c2771bf79e))
* **core:** challenge data includes xp, gold, which are auto assigned for most creatures ([26f45cc](https://github.com/landoftherair/lotr2/commit/26f45cc2f87d356da9c211d13e81c0c351cabb17))
* **core:** support loading damageFactor from CR, support loading HP from level ([f04a5f8](https://github.com/landoftherair/lotr2/commit/f04a5f8ddf598cc0f76a3520a2c4605ff5df148a))
* **debug:** add source maps to client ([5cca6a6](https://github.com/landoftherair/lotr2/commit/5cca6a6b97339d7dc8c37c69953b4f06405c972f))
* **gm:** [@item](https://github.com/item) will now create items on the ground if hands are full ([11faaf8](https://github.com/landoftherair/lotr2/commit/11faaf89e3105db1a929d82a82a756293f90257a))
* **gm:** add wallsight command ([3e254c6](https://github.com/landoftherair/lotr2/commit/3e254c66f837c37beb619f5f913d1ae1d803b3e4))
* **gm:** add wallwalk command ([3328ca3](https://github.com/landoftherair/lotr2/commit/3328ca30d96f25a6abd3eeca90c64e111a683c4c))
* **npc:** treasury pylon will give powerful or legendary gear always ([92a2145](https://github.com/landoftherair/lotr2/commit/92a2145d9b48da258d1194cd642c85e0aa51a852))
* **solokar:** allow map droptables to be added to from config ([2a578c9](https://github.com/landoftherair/lotr2/commit/2a578c99ec23f68de96e295438e1dc6536ea7148))
* **spell:** add caster to push where applicable/possible ([e2b0f0b](https://github.com/landoftherair/lotr2/commit/e2b0f0b07e74e268e0e5a25d263cee7e9f8197e7))
* **spell:** add gemsense ([619d047](https://github.com/landoftherair/lotr2/commit/619d0474c7a2e8d9ea87fd1ef9be8b5c3f36959b))
* **spell:** apply lasts 30 minutes by default ([432c3cd](https://github.com/landoftherair/lotr2/commit/432c3cd9bbb12054db3b8c90c791b69d777b0f80))
* **spell:** light lasts default 50% longer ([a071c7b](https://github.com/landoftherair/lotr2/commit/a071c7bc0bbee700633bc5d2eabf5a4afcfbc2fe))
* **spell:** teleport will show how many spaces are left when memorizing ([a539fa5](https://github.com/landoftherair/lotr2/commit/a539fa52fe5871c2ea0823adfd94cd0335a23bbe))
* **trait:** add bigger bottles ([34b5641](https://github.com/landoftherair/lotr2/commit/34b5641045102727f1909812df578ec0d9194db4))
* **trait:** add hidden healing, to boost hp regen while hidden ([cbfbff7](https://github.com/landoftherair/lotr2/commit/cbfbff74457f72cd791f2bb34e23cedf7b02869d))
* **trait:** new trait thief grip to boost outgoing dagger/ss damage ([232ba31](https://github.com/landoftherair/lotr2/commit/232ba315bd0ddeab4da51d95a35d521c2e03754f))
* **ui:** add training interface via &showcombatdebug ([3671b27](https://github.com/landoftherair/lotr2/commit/3671b2730f676086b7e85b1cc8c3028f876899dd))
* **ui:** allow custom CSS to be specified in options ([d9b8973](https://github.com/landoftherair/lotr2/commit/d9b8973de0e1241343d616b3dbeceb1dde0615e2))
* **ui:** can hold shift to learn a trait without confirmation dialog ([c3060f2](https://github.com/landoftherair/lotr2/commit/c3060f2886e12890ddbd573fa1c337dc54f33539))
* **ui:** creatures that can't see through your stealth are marked black/white; send perception to client so the math can be done ([bd23aac](https://github.com/landoftherair/lotr2/commit/bd23aacb074835653c556b266df25c60c38d42bd))
* **ui:** display level in active target selector ([309b122](https://github.com/landoftherair/lotr2/commit/309b1221106d475e58a91a8fa0caccea25aba2fd))
* **ui:** improve combat debug logging interface with quick resist info ([2b8b63d](https://github.com/landoftherair/lotr2/commit/2b8b63d8bb28c2adfcfdc9e3d0a978fdf0917e4a))



## [2.2.3](https://github.com/landoftherair/lotr2/compare/v2.2.2...v2.2.3) (2022-04-01)


### Bug Fixes

* **core:** characters who don't have sated, mal/nourished get sated buff ([ff8bb00](https://github.com/landoftherair/lotr2/commit/ff8bb004830df0d7e8d58d26fb8db918cbb42789))
* **core:** ignore epipe on quit ([2b18f34](https://github.com/landoftherair/lotr2/commit/2b18f34e3a33719bf9b7a4388d68ae3ec199d77c))
* **item:** codex books will now work as expected ([53e94ff](https://github.com/landoftherair/lotr2/commit/53e94ffc98464578037d761bd026cd6c1a8eacf6))
* **locker:** locker would accept materials even over cap if you drag them in manually ([649c7e0](https://github.com/landoftherair/lotr2/commit/649c7e03335d691d28ea2df803b561c8f51a71a6))
* **npc:** fix hpdoc ([8e38344](https://github.com/landoftherair/lotr2/commit/8e38344af89ed4f7eb4727413731f7f933a8bd07))
* **skill:** multi shot no longer works with a shield ([16d50b8](https://github.com/landoftherair/lotr2/commit/16d50b85a86db58438797bf3d9ac640d15b88313))
* **spell:** failing to conjure healing should not set it on cd ([a8d45a1](https://github.com/landoftherair/lotr2/commit/a8d45a13969a9e68338bb92b19cace9b74b3724d))
* **spell:** plague only spreads if there is >3 seconds left ([1bd3611](https://github.com/landoftherair/lotr2/commit/1bd3611c3af4ad9ce7d5520f0a0e3200f624b9d4))
* **spell:** teleport will no longer go on cooldown by opening the menu ([0e1e056](https://github.com/landoftherair/lotr2/commit/0e1e0564b0dcd818ac4c5e933151710f9e21a318))
* **spell:** vitalessence should not tick down when healing ([a999a75](https://github.com/landoftherair/lotr2/commit/a999a75210d66ad97a2893cdb70897f940a42cfb))
* **ui:** ctrl+select would ignore slot 0 for belt and sack ([b4ef637](https://github.com/landoftherair/lotr2/commit/b4ef637f4a500a458494aabca0a29fbd386ab099))
* **ui:** refactor array that should be unique to Set ([7b17819](https://github.com/landoftherair/lotr2/commit/7b17819f1f3b9735a0fcdcbd64f0339b26b52966))
* **ui:** update LotR links in about menu ([0807b00](https://github.com/landoftherair/lotr2/commit/0807b009507e51f60031f58de9bb2180a4a4a1fb))
* **ui:** update modkit link in about dialog ([73c866e](https://github.com/landoftherair/lotr2/commit/73c866eceed6303790348504cacd93e2463f45e7))


### Features

* **npc:** add culinarian npc to identify foods ([960dd86](https://github.com/landoftherair/lotr2/commit/960dd8699bde6cc56543ba64d00aeaaf98008abe))
* **spell:** add foodsense for healers ([ec9792a](https://github.com/landoftherair/lotr2/commit/ec9792a2352080a9c7221636e1d1150cc1ffa231))
* **spell:** identify now permanently identifies items at the best possible tier for them ([910bd80](https://github.com/landoftherair/lotr2/commit/910bd807974437e2fad73d8e0bfe039495c4b6d1))
* **trait:** add big belt trait, allowing halberds on belts ([9e55ec8](https://github.com/landoftherair/lotr2/commit/9e55ec89dd692ef1d8bd0eb9365dd3e37b869bba))
* **ui:** add error log viewer, rollbar ([5fc4011](https://github.com/landoftherair/lotr2/commit/5fc4011cbaf596724178b5dc2288629df6de1ad5))
* **ui:** add rollbar for client error tracking ([7f255d8](https://github.com/landoftherair/lotr2/commit/7f255d8b00c5b31b172572597d3c4ee7a5418c9a))



## [2.2.2](https://github.com/landoftherair/lotr2/compare/v2.2.1...v2.2.2) (2022-03-28)


### Bug Fixes

* **login:** dont swallow register/login errors to display ugly http errors; hide http errors when other errors are found ([ff4f697](https://github.com/landoftherair/lotr2/commit/ff4f697bdb5f849f2a6a78ef3cb3f131ca472aa1))
* **ui:** identify will show items with modified sprites correctly ([96bd79c](https://github.com/landoftherair/lotr2/commit/96bd79c7345a647930ee29a9a3b62c8ec768db2d))
* **ui:** identify will truncate 'percent' from stat names, in favor of the % sign ([cdbf5b4](https://github.com/landoftherair/lotr2/commit/cdbf5b4417c387cd46cad6ae599f5fac3a1730bb))


### Features

* **login:** improvements to forgot password to allow username to be specified as well ([e10ba85](https://github.com/landoftherair/lotr2/commit/e10ba85828296e3c96056cd8b320c791e14a76c5))
* **npc:** encruster npcs will let you see the description of the gem in your item if you only hold the encrusted item ([78f347c](https://github.com/landoftherair/lotr2/commit/78f347cd8fa9e46a20ed92ab4a549375d8a6936c))
* **ui:** add hp to char select ([c96045f](https://github.com/landoftherair/lotr2/commit/c96045f910a05c82e6dabbe50277ba96287ed7cc))
* **ui:** enter to toggle CMD will be on by default, so players dont have to fuss with menus to get it ([02d9318](https://github.com/landoftherair/lotr2/commit/02d9318d98c9f2f781fe63958c9b7d12c2bd075a))
* **ui:** ground menu will prioritize coins > corpses > everything else ([941e9aa](https://github.com/landoftherair/lotr2/commit/941e9aa840bfc6e192928b836a42706ff90ca5d8))



## [2.2.1](https://github.com/landoftherair/lotr2/compare/v2.2.0...v2.2.1) (2022-03-18)


### Bug Fixes

* **client:** doors will no longer block fov on top/bottom ([7bfb462](https://github.com/landoftherair/lotr2/commit/7bfb4624a4b090198cebd45e24ce0e9a8e850a36))
* **combat:** damage reflect should not always reflect a static amount if less damage than can be reflected is done ([d19b6be](https://github.com/landoftherair/lotr2/commit/d19b6be4488df0138c6006fc6c839d098208e083))
* **core:** can now use items from pouch ([848bcde](https://github.com/landoftherair/lotr2/commit/848bcde3dc8aee1fb182aaa8ec4a0fd7c1c09b88))
* **core:** only green npcs get dialog parsers; no more talking to dogs ([bc2af3e](https://github.com/landoftherair/lotr2/commit/bc2af3e2232262f9df1d2a5064a7462d863d61c0))
* **core:** pads that require quest access with completion type of none still require the quest to exist in quest log, fixing a CH bypass ([0f06060](https://github.com/landoftherair/lotr2/commit/0f060605e2b3f0b6d046444e34cca2dbad9cfd17))
* **core:** prevent duplicate item creation via corpse searching ([6913494](https://github.com/landoftherair/lotr2/commit/69134946fc6605daa096a51e468b84cb2527242b))
* **core:** prevent logger from throwing errors when it randomly can't log ([ff56d14](https://github.com/landoftherair/lotr2/commit/ff56d140ec1ca5e23c98cb1d38cd84cc62b2b4fb))
* **core:** round damage in physical combat ([9657754](https://github.com/landoftherair/lotr2/commit/9657754714481c00b5a502c489d0016b80eca74a))
* **npc:** identifier npc now displays % and negative values correctly ([e6b4f48](https://github.com/landoftherair/lotr2/commit/e6b4f486a95fd475e4c7b5bec7a0f0c307132f5f))
* **npc:** improve npc-on-npc violence ([f50b953](https://github.com/landoftherair/lotr2/commit/f50b9530e5446b74224e04141bba3e2515af18f4))
* **npc:** tanner will now drop tanned items from corpse when they exist in the npcs search items pool ([93cf9f4](https://github.com/landoftherair/lotr2/commit/93cf9f4ddd3c6b7e6001fccbec2c0b93a4633f9b))
* **npc:** trainer will remove stances when resetting traits ([58d2b94](https://github.com/landoftherair/lotr2/commit/58d2b945dcffa4897f76f7e2131bfe2f35cb0656))
* **quest:** quest tiles will now check separately from other quest logic so they don't need to fight for quest completion for None quests ([f3d26be](https://github.com/landoftherair/lotr2/commit/f3d26be3d28f868eae91099accfe8b65039a0a78))
* **quest:** quests will not update when there is no quest object to update ([5597d49](https://github.com/landoftherair/lotr2/commit/5597d4979bfc7231ea1a19d7042ce94ff10aefed)), closes [#322](https://github.com/landoftherair/lotr2/issues/322)
* **solokar:** add level requirements ([9a50120](https://github.com/landoftherair/lotr2/commit/9a50120774376406cf42bbfc14f1b57188467466))
* **solokar:** anything that was given darkness should also cast DV ([8d8f52d](https://github.com/landoftherair/lotr2/commit/8d8f52d24a6261f63d78a45f63122a5815388b6a))
* **solokar:** boots, claws, gloves spawn with a tier ([fc87ebb](https://github.com/landoftherair/lotr2/commit/fc87ebb3b5f6763f2930378d2a60adc162ced7c6))
* **solokar:** items should never generate as a question mark anymore ([5e36913](https://github.com/landoftherair/lotr2/commit/5e369131f39f9526fd6b4f07a5b6a068189303ee))
* **solokar:** legenday creatures should have DV/TS automatically ([0e1da35](https://github.com/landoftherair/lotr2/commit/0e1da35cb9bb814ef25f809bed32a8036972a01b))
* **solokar:** reset solokar ground differently this time ([ba53b56](https://github.com/landoftherair/lotr2/commit/ba53b568d19869587f41174e02c2b0bb0137e12d))
* **solokar:** reset the ground when the map resets ([0fe9edb](https://github.com/landoftherair/lotr2/commit/0fe9edbefcc4fa8d4e66e1ac0fec410149cfc925))
* **solokar:** rng dungeon arrows have a base tier they generate at so they're not too OP ([25041da](https://github.com/landoftherair/lotr2/commit/25041daefb3b3188da5ed06f08f43b74621d60e2))
* **solokar:** rng should not pick rune scroll boxes, only rune scrolls ([38c1cef](https://github.com/landoftherair/lotr2/commit/38c1cef31d7fbc0de403f5c48f3cfc3c9acfc7c0))
* **spell:** cast holyfire on self should work ([3a7efd1](https://github.com/landoftherair/lotr2/commit/3a7efd1df34b2d1af0248e612b8af7e6a011bdb6))
* **spell:** energy wave can now be used in the dark/while blinded ([e07d20f](https://github.com/landoftherair/lotr2/commit/e07d20fe023bf0c26de660cf98190e6253a0fc1d))
* **spell:** holyaura will not absorb negative damage and go up ([6994e6a](https://github.com/landoftherair/lotr2/commit/6994e6adf7e46d0f29acd70cabc8ea55e7315631))
* **spell:** identify will correctly work with all solokar-esque items ([f45e4a0](https://github.com/landoftherair/lotr2/commit/f45e4a057b0ad2c55e9a2f605b79752bf33a00e0))
* **spell:** pandemic allowed plague to spread a bit too quickly ([97aae73](https://github.com/landoftherair/lotr2/commit/97aae73b760d2204415a46c90ff079d712ccb7d2))
* **spell:** plague spread should be enemies of caster, not allies of enemy ([67a426e](https://github.com/landoftherair/lotr2/commit/67a426e627066e8af43b85398689fa2d874a53c0))
* **spell:** plague will only spread to potential hostile targets, instead of anyone nearby ([ed56dec](https://github.com/landoftherair/lotr2/commit/ed56decdaa9bb710372109f1a065434444d0b2b7))
* **spell:** potency for spells must have an override before handing the calculation off to the spell manager ([385da6e](https://github.com/landoftherair/lotr2/commit/385da6eb29eba585174a325d2c816b90e85fc537))
* **spell:** prevent enemies from flipping too hard between parry/rage stance ([fc89ca9](https://github.com/landoftherair/lotr2/commit/fc89ca909a1cba5a367388c3f6419a9964bf0084))
* **spell:** spells that modify incoming damage will now round it properly ([aa868cc](https://github.com/landoftherair/lotr2/commit/aa868ccef2d449c9d2491ab4a5f207afeb06052b))
* **spell:** spells will now have a return value to indicate whether they've successfully cast or not ([221624f](https://github.com/landoftherair/lotr2/commit/221624f6f9d3f013721c28c03e5ab13d3de61a0d))
* **spell:** transmute will now transmute empty bottles ([d0289ca](https://github.com/landoftherair/lotr2/commit/d0289ca47bc757221c56ca0f51bacb8b3b1771c8))
* **trait:** asper/drain slash only work if you know asper/drain ([68b939f](https://github.com/landoftherair/lotr2/commit/68b939f306a02a74b35b5963abfd4c277ea14a85))
* **ui:** allow any discord id > 16 digits ([e73c532](https://github.com/landoftherair/lotr2/commit/e73c5320aefbd0571a754fa76401c58b1678ab67))
* **ui:** auto attack should work when you have agro or when they have agro (training dummies do not log agro) ([503fcd8](https://github.com/landoftherair/lotr2/commit/503fcd8488bc3e50572846925ff361f9078c4408))
* **ui:** backspace/delete work as expected in macro editor ([bfab7ce](https://github.com/landoftherair/lotr2/commit/bfab7ce8dbb6bdbbe39c04ac9b95531f9b033cdb))
* **ui:** better handling of AA for any creature, including those who are neutral to you at the start ([55d0820](https://github.com/landoftherair/lotr2/commit/55d08202b276f4ff0f47baf123adbd79eb93b1a0))
* **ui:** don't auto join game until all assets have loaded, but retry until they are ([ebe6841](https://github.com/landoftherair/lotr2/commit/ebe68411fc10bc835f1d3cb212bf048adc1ce135))
* **ui:** don't round the % for xp/axp, especially when it would show 100% when it isn't ([e32863a](https://github.com/landoftherair/lotr2/commit/e32863a2d92f503f5ee7f02999689dd8941b77c5))
* **ui:** hide 'attribute' effect names ([dc43c7f](https://github.com/landoftherair/lotr2/commit/dc43c7f686181b6f47150aa1b90a92e00d078086))
* **ui:** instead of removing door fov, only add fov for vertical doors ([0c3914f](https://github.com/landoftherair/lotr2/commit/0c3914f727ee592388f86599f0e42a6994cfc0ba))
* **ui:** natural resource nodes are always flagged for auto attack ([e816eb0](https://github.com/landoftherair/lotr2/commit/e816eb0507079de11ac67622c8b59ceb23258784))
* **ui:** session stats now filters out 0 values ([1ce37a2](https://github.com/landoftherair/lotr2/commit/1ce37a2bb06117f7e32f67366babe00b537ccab5))
* **ui:** truesight/eagleeye will properly reset on changing map so their effects persist properly ([36ef23a](https://github.com/landoftherair/lotr2/commit/36ef23a78233e57044e67d435e0c9d41fb9a1801))


### Features

* **core:** add 'wait' command to pause and do nothing ([a9e1b9e](https://github.com/landoftherair/lotr2/commit/a9e1b9e6031b8eff516cc1289014b273112b6f53))
* **core:** add logging for when people buy subs / silver ([413e8dc](https://github.com/landoftherair/lotr2/commit/413e8dc6bd76c9e11621b13fe96d8442e878e4a3))
* **core:** add more settings for npc scripts ([87d66d3](https://github.com/landoftherair/lotr2/commit/87d66d37114533f11fd59d023e23c9f1cab9668a))
* **core:** add new emotes: wave, greet, hail, laugh ([7247fc6](https://github.com/landoftherair/lotr2/commit/7247fc6eb7336dde0e90e440430100648df71e7a))
* **core:** add winston for logging / back up to papertrail, add docs on papertrail ([5098791](https://github.com/landoftherair/lotr2/commit/50987912439a339fe702427891bd7242244f5903))
* **core:** all settings abstracted for helpers etc ([f9fd6ec](https://github.com/landoftherair/lotr2/commit/f9fd6ec093be3999027c659496b45b6139a7e225))
* **core:** beasts will have a default dialog parser that grows or snarls ([6d7fec0](https://github.com/landoftherair/lotr2/commit/6d7fec09069755e5cdd4c5e031e0f89103888b77))
* **core:** config files are now customizable by using a config/ directory ([6bafef1](https://github.com/landoftherair/lotr2/commit/6bafef1d9891357e1ef770f280cc4a4a0e966e12))
* **core:** hostile-always creatures will have a different parser message if you greet them ([fc065d1](https://github.com/landoftherair/lotr2/commit/fc065d1c83bd5f4c2390209b87248a92bc23b93b))
* **core:** when killing or dying, the agro reference is cleared so npcs wont spam kill you ([2908a3c](https://github.com/landoftherair/lotr2/commit/2908a3cba8e6974e54872aca67d2e81700047d30))
* **npc:** appraiser npc will show item tiers ([9f73be3](https://github.com/landoftherair/lotr2/commit/9f73be307c651b48e6a2427bcb808125744b136a))
* **npc:** trainers will now charge 10k to reset traits if your level >= 30 ([83c03c6](https://github.com/landoftherair/lotr2/commit/83c03c6e97dff6835a9d05c77b89cfe308514fac))
* **solokar:** add item upgrader npc ([a95b56f](https://github.com/landoftherair/lotr2/commit/a95b56f5925964d970481273de3dae558f6a7a46))
* **solokar:** solokar/ori get a max skill / level ([a22b44f](https://github.com/landoftherair/lotr2/commit/a22b44f57e8d2030b22fc5a3d82fc9fb69e8660b))
* **spell:** conjure weapon is now more flexible ([c5033d3](https://github.com/landoftherair/lotr2/commit/c5033d3a4df7969b90a93ec03588b165e32ccd27))
* **trait:** add expansive knowledge, an improvement to identify ([c5f5f37](https://github.com/landoftherair/lotr2/commit/c5f5f37b52182103bd698323a1a05533a17fc7fd))
* **trait:** add magical strikes trait, allowing for a wand to go into the ammo slot to buff outgoing melee attacks ([5078646](https://github.com/landoftherair/lotr2/commit/507864695b849c9142bc7eb6b504d67b17048f58))
* **trait:** thieves now have a trait to boost stealth regen based on mp regen while hidden ([82a4f1d](https://github.com/landoftherair/lotr2/commit/82a4f1d4eaa1b26f64f36eddc1fac6f79fd4d61f))
* **ui:** add better dialog for showing errors on login screen ([89bc00c](https://github.com/landoftherair/lotr2/commit/89bc00c13130c8782ed6d2603f31a33a2e082a7c))



# [2.2.0](https://github.com/landoftherair/lotr2/compare/v2.1.6...v2.2.0) (2022-03-10)


### Bug Fixes

* **chat:** only player messages will be forced to wrap; npc or game messages will no longer force wrap in the middle of a word ([7e5af9f](https://github.com/landoftherair/lotr2/commit/7e5af9fa7bd877fff81f65972e2debfa5d48403b))
* **core:** if no map state can be obtained for a player, return an empty array for targetting; fix typing to reflect sometimes undefined ([3c2889e](https://github.com/landoftherair/lotr2/commit/3c2889e5ddd908e679d7c2969e765c2f7bcd1686)), closes [#317](https://github.com/landoftherair/lotr2/issues/317)
* **death:** remove awkward death loop causing inconsistent player map counts & players getting multiple map states simultaneously; also support respawnKick ([89d9a8d](https://github.com/landoftherair/lotr2/commit/89d9a8d10b61959f34e22eb1fa7bcfed17629fc1))
* **ui:** npcs will do a better job of re-existing if their sprite does not currently exist. they may still appear invisible but should re-appear when the player moves ([2f5954b](https://github.com/landoftherair/lotr2/commit/2f5954bc4a227c042a8f73f064ed3baef0e6bd1e)), closes [#268](https://github.com/landoftherair/lotr2/issues/268)


### Features

* **trait:** add pandemic trait ([3b9b97c](https://github.com/landoftherair/lotr2/commit/3b9b97c0bc17c1f4aa17ed9a054968f25ecffb43))



## [2.1.6](https://github.com/landoftherair/lotr2/compare/v2.1.5...v2.1.6) (2022-02-25)


### Bug Fixes

* **core:** change antipode hit message ([5c09b0b](https://github.com/landoftherair/lotr2/commit/5c09b0b1ba7ca79bb7e7ebc0963d52868748f5eb))
* **core:** fix iteration over lockers for removing invalid items ([6cc27a9](https://github.com/landoftherair/lotr2/commit/6cc27a92c46acc7dabf6e6b23de7c4c731d61788))
* **core:** improved messaging for case when spellData is not findable for a spell ([7640cc5](https://github.com/landoftherair/lotr2/commit/7640cc5ce07f46f39d58a72c7cf9f9b0239ca84e))
* **core:** only engage in combat when damage > 0, otherwise don't play combat music ([e3b67a4](https://github.com/landoftherair/lotr2/commit/e3b67a4a4a4816a1cc6280a71be7e26b68f1012b))
* **core:** refactor getPotency to spellManager (off from Spell) so it can be accessed externally ([808d6a4](https://github.com/landoftherair/lotr2/commit/808d6a4d7a4925ac1e4e2336392adadce23f0bef))
* **core:** refactor player map state refreshes; refresh map state on revive ([9640e11](https://github.com/landoftherair/lotr2/commit/9640e116272db1f553d75c43e9430c49d80335d8)), closes [#268](https://github.com/landoftherair/lotr2/issues/268)
* **core:** remove invalid items when logging in to a character to prevent invalid items from persisting ([eba7d70](https://github.com/landoftherair/lotr2/commit/eba7d7079620bedad61b42a5ee27e8b5503ef83a))
* **core:** require lefthand to throw for lefthand throwing to work ([2c8fd04](https://github.com/landoftherair/lotr2/commit/2c8fd045a06155f099d980caeded689243edc771))
* **core:** support spells can now be cast on other players regardless of if they're hostile with you or not ([e43a870](https://github.com/landoftherair/lotr2/commit/e43a87097265ae83c8b6458573fdef70b47b2068))
* **spell:** cleave requires a right hand item now ([38c3e5b](https://github.com/landoftherair/lotr2/commit/38c3e5b781990e4fb241c4564c572ea09105af10))
* **spell:** stances can no longer stack, imbues can - different logic paths for each type of allowed stacking where some are buffs and some are stances ([65ce891](https://github.com/landoftherair/lotr2/commit/65ce8910cd76d8afe0c6b9e8e467c889f310b95d))
* **spell:** teleport now triggers a full update when you do it, which should reload npcs ([d11044b](https://github.com/landoftherair/lotr2/commit/d11044bdc66a0aa89a68387f22c998d800631a96)), closes [#258](https://github.com/landoftherair/lotr2/issues/258)
* **tradeskill:** tradeskills will correctly take only the right number of ingredients from the locations they choose ([f6f8535](https://github.com/landoftherair/lotr2/commit/f6f85351e40d5b39aa225a3fe4cef7a9f12173ec)), closes [#279](https://github.com/landoftherair/lotr2/issues/279)
* **trait:** clear encumberance if you select lightenarmor, adjusting a weird case ([17c8b88](https://github.com/landoftherair/lotr2/commit/17c8b8896e17944b97bfd743b288c77f0f981049))
* **trait:** unarmored savant bonus is halved if you're holding a weapon ([79d23f3](https://github.com/landoftherair/lotr2/commit/79d23f3e6e2c68778ac365b9199c30930a98f828))
* **ui:** fix tooltips sometimes not showing all information in some cases, like darkvision helm ([4a12bb3](https://github.com/landoftherair/lotr2/commit/4a12bb348010fb39f956671f53a4a68ed74c2267))
* **ui:** macros that reference a default command with their  will no longer be disabled ([3cce01a](https://github.com/landoftherair/lotr2/commit/3cce01af5c5dbb44294bed1a5b574cdef18b0855))
* **ui:** move tile conversion maps to content and out of hardcoded in client ([e2015ea](https://github.com/landoftherair/lotr2/commit/e2015ea68905c0f95a09d27e5bafe366bcf53d30))
* **ui:** stop messages from building in localstorage potentially crashing or lagging the game load process ([fcd6e5e](https://github.com/landoftherair/lotr2/commit/fcd6e5e227314f578127d83af93f55a7abd3b78f)), closes [#313](https://github.com/landoftherair/lotr2/issues/313)


### Features

* **command:** add new face command. takes a cardinal dir, faces your character in that direction. sitting at tables has never been easier! ([2501f73](https://github.com/landoftherair/lotr2/commit/2501f73752029d079de4f2a2b3690420de6362db))
* **core:** support loading mods at launch time by name; api auto updates ([dc07ff9](https://github.com/landoftherair/lotr2/commit/dc07ff9d997f2c0897aeb9d4cbf7a25a49e787ec))
* **macro:** expand 'for' selection for macros; allow de-selection of a type if inferred incorrectly or undesired ([7d5d032](https://github.com/landoftherair/lotr2/commit/7d5d032e4a7e2503991b5b9ac1c02158c991556b))
* **macro:** support \$first, \$random, \$strongest, \$weakest, ([6d4f02e](https://github.com/landoftherair/lotr2/commit/6d4f02e25d87b5f5df6dd8d43aac40e0654e9869))
* **npc:** add ability to send banner messages to players; add banner messages to all existing AI bosses ([a4c9bc6](https://github.com/landoftherair/lotr2/commit/a4c9bc65d3226d95e28a54845b5f4f1626c6833b))
* **npc:** humanoid npcs will spawn with potions sometimes, and use them sometimes ([a3abcc0](https://github.com/landoftherair/lotr2/commit/a3abcc049ab4c8572192f29fe1ce62bd2b18463a)), closes [#154](https://github.com/landoftherair/lotr2/issues/154)
* **npc:** npcs can now spawn with random buffs ([b49f84d](https://github.com/landoftherair/lotr2/commit/b49f84d6b0762714f8d637373764bc7424da742e))
* **spell:** add energy damage buildup/burst. stuns, removes some buffs, lowers ac/wil by 50%, increased magical damage by 10% ([9f5cae8](https://github.com/landoftherair/lotr2/commit/9f5cae86f2f86e9f649fc7c003927447f2224220))
* **spell:** add fear spell; add to ghost instead of stun ([df27897](https://github.com/landoftherair/lotr2/commit/df2789749b96f78d6074578065d2cebc200f3f7b))
* **spell:** add mad dash, an opener to generate rage for warriors ([694f00a](https://github.com/landoftherair/lotr2/commit/694f00a2489bf625f37a3e9114b07964b37d6ed1))
* **spell:** add ragerang for throw warriors ([be2057c](https://github.com/landoftherair/lotr2/commit/be2057cde26b0c612c5d886653794436f9abac9a))
* **spell:** add wizard stance ([7fb71f9](https://github.com/landoftherair/lotr2/commit/7fb71f9c4b14346977a1fa3d270e7a91f1b90a13))
* **spell:** if in a stance, and imbued with the corresponding element, you will unleash a matching spell (if known) instead of raw damage ([1a598b5](https://github.com/landoftherair/lotr2/commit/1a598b57055364e51d0891283ccf7ac10889a4b0))
* **trait:** add bouncing shot for thieves ([d981afb](https://github.com/landoftherair/lotr2/commit/d981afb767c01deae8c3805fbb3ba01a8d261fa9))
* **trait:** add deep cuts - 10% chance for cleave to add a bleed ([d08267c](https://github.com/landoftherair/lotr2/commit/d08267ce505eb939ad064d2fc93574d55e198a4b))
* **ui:** add 'last session stats' menu on exit to lobby ([d229589](https://github.com/landoftherair/lotr2/commit/d229589ed9e3377145b039a9890d457c6615d344))
* **ui:** add effect name to class surrounding effect for customization ([1ba181b](https://github.com/landoftherair/lotr2/commit/1ba181b8a5dc6bf3ceb796646f58e722e2f8ef4f))
* **ui:** add option to have a bigger ground menu ([543f978](https://github.com/landoftherair/lotr2/commit/543f978b9d0b4fec77134a9e9fba185110c97fb9)), closes [#127](https://github.com/landoftherair/lotr2/issues/127)



## [2.1.5](https://github.com/landoftherair/lotr2/compare/v2.1.4...v2.1.5) (2022-02-17)


### Bug Fixes

* **client:** adding apiUrl but no user will no longer make a blank entry in the character list ([64a36bd](https://github.com/landoftherair/lotr2/commit/64a36bda8157c6bb7092723e16d1ae8543045791))
* **client:** move daily message into menu ([df99fd3](https://github.com/landoftherair/lotr2/commit/df99fd3f0f92968446ec7a4c9c0e73b1f5130b02))
* **client:** only show the connection to unofficial servers if actually connected ([c232a33](https://github.com/landoftherair/lotr2/commit/c232a33b84aee5df1d29ece10513326bfda84d0e))
* **core:** when joining a map out of bounds, get sent to the respawn point ([749212a](https://github.com/landoftherair/lotr2/commit/749212a9e58bb653ce480c049dad75affa434264))


### Features

* **client:** attempt to connect much faster to a local server when connection lost ([ad77eaa](https://github.com/landoftherair/lotr2/commit/ad77eaaa662c33a1f08c41ce540210cb2d01c938))
* **core:** allow custom content to be loaded from api, modkits ([c36b7e4](https://github.com/landoftherair/lotr2/commit/c36b7e407a7ec392cb309acc3031c8efc27f030e))



## [2.1.4](https://github.com/landoftherair/lotr2/compare/v2.1.3...v2.1.4) (2022-02-12)


### Bug Fixes

* **core:** build action should run on windows to create exe for server on windows ([de1f360](https://github.com/landoftherair/lotr2/commit/de1f3604c1845500c7799a89161fda8c24ada6be))



## [2.1.3](https://github.com/landoftherair/lotr2/compare/v2.1.2...v2.1.3) (2022-02-11)


### Features

* **core:** allow for test users, test mode, test prop override on join, update docs ([9f9de0a](https://github.com/landoftherair/lotr2/commit/9f9de0a01c7754fc9dbb19d3f4bd2e806f88d501))
* **ui:** allow for auto login in test mode with query params ([e8d0bcc](https://github.com/landoftherair/lotr2/commit/e8d0bccb5b6b924020690e86fd1e4bf73fed8e2c))



## [2.1.2](https://github.com/landoftherair/lotr2/compare/v2.1.1...v2.1.2) (2022-02-11)


### Bug Fixes

* **core:** make core build correctly with pkg ([4dd0e17](https://github.com/landoftherair/lotr2/commit/4dd0e1737b956851faa1f1d7a7c2153ed5fc7138))
* **core:** refactor .collection() code ([3895958](https://github.com/landoftherair/lotr2/commit/389595896565b1689bc859657c56eb121fc55dca))


### Features

* **ui:** allow custom api urls to be specified in the client for better testing connections ([49e5e90](https://github.com/landoftherair/lotr2/commit/49e5e905f933158e5b5c996e39dec100d4c55db5))
* **ui:** show notice when you're not connected to an official server ([c5c0fc8](https://github.com/landoftherair/lotr2/commit/c5c0fc86df7e7477d3b60effee623198c2b8da59))



## [2.1.1](https://github.com/landoftherair/lotr2/compare/v2.1.0...v2.1.1) (2022-02-07)


### Bug Fixes

* **account:** can now reset password after logging in with a forgotten password ([3add69c](https://github.com/landoftherair/lotr2/commit/3add69c1d39343da575474139fc38fdcbd7d3e75))
* **ai:** ai will no longer cast spells on natural resources ([ac0efeb](https://github.com/landoftherair/lotr2/commit/ac0efeb7e1eae05dd503d278ed8d6d203da6edc6))
* **ai:** don't do sfx or messages if they dont exist, even if the object is there ([4e0dafa](https://github.com/landoftherair/lotr2/commit/4e0dafa1c5f7adcd8043e4983eda6d6ffa18399d))
* **ai:** resources do not get a language parser ([eeb835a](https://github.com/landoftherair/lotr2/commit/eeb835aa0098cdc356232fa47ca19bf7f1a36b9e))
* **ai:** sedgwick will only blast if he's alive ([7fec395](https://github.com/landoftherair/lotr2/commit/7fec39578895c8a2b27a42ad167e695a5b048140))
* **character:** damageFactor should apply correctly for ancient traits ([814db8c](https://github.com/landoftherair/lotr2/commit/814db8cb2ee166f0770c23db6146ef5694f8e813))
* **combat:** natural resources can no longer defend themselves ([e0b06c9](https://github.com/landoftherair/lotr2/commit/e0b06c9c880d8652343c85f4eda6a013eb330c58))
* **command:** quaff will bail if there's no valid effect ([fee6500](https://github.com/landoftherair/lotr2/commit/fee65009561064dc702249fa008e53ccc0545796))
* **core:** add scale miscitem ([58622b5](https://github.com/landoftherair/lotr2/commit/58622b5ab02f6b7fa783c4fbcaee8eaca443b66e))
* **core:** add sonic as a valid damage type ([8d5acf8](https://github.com/landoftherair/lotr2/commit/8d5acf8511d569aefd7be2e3746a128312f125f9))
* **core:** do not ?? things that might be set to 0 ([f06b9d7](https://github.com/landoftherair/lotr2/commit/f06b9d7516bddf8b957207964c9ad934f1ce4016))
* **core:** fix two juxtaposed commands ([840ac7b](https://github.com/landoftherair/lotr2/commit/840ac7b53b5b67770d94e09b908b29ea2f6f93d1))
* **core:** log errors when effects with no data come by ([116c462](https://github.com/landoftherair/lotr2/commit/116c462bc9347b2bd15738928bd6c69ebcfdf1d4))
* **core:** users that dont exist wont be messed with ([94d0c13](https://github.com/landoftherair/lotr2/commit/94d0c13a1d2a7c89bb2cae5f0e066941d8e93dfd)), closes [#283](https://github.com/landoftherair/lotr2/issues/283)
* **crash:** fix discord crash ([945853d](https://github.com/landoftherair/lotr2/commit/945853db3f9ddabf124b22fcb04d28c8109cb8fd)), closes [#260](https://github.com/landoftherair/lotr2/issues/260)
* **crash:** fix ground-related crash ([484d8ce](https://github.com/landoftherair/lotr2/commit/484d8ce3d8c4fa39728e05ab1f5a63d5cfbe95f9))
* **crash:** fix moveitems crash ([effc2e8](https://github.com/landoftherair/lotr2/commit/effc2e8f8570fa3ba0882096631bf20240feb855)), closes [#261](https://github.com/landoftherair/lotr2/issues/261)
* **crash:** statistic crash fix ([35d5d9c](https://github.com/landoftherair/lotr2/commit/35d5d9cea3bfb260d72b587f05ad6394c0f1cbbc)), closes [#259](https://github.com/landoftherair/lotr2/issues/259)
* **discord:** attempt to fix error when retrieving members ([fc2d650](https://github.com/landoftherair/lotr2/commit/fc2d6500a623f872352279ff5cedda8e0ed3908a)), closes [#260](https://github.com/landoftherair/lotr2/issues/260)
* **effect:** newbie effect should have different tooltip for npcs ([2cf4b80](https://github.com/landoftherair/lotr2/commit/2cf4b80a5901f56c9821f1821df9ed39def0c03e))
* **gm:** [@moditem](https://github.com/moditem) now recalculates stats so you dont have to swap hands to see the modified item result ([36f7851](https://github.com/landoftherair/lotr2/commit/36f78515022595f239dc9b475dd8423feec52103))
* **ground:** do not save dungeon ground with no party name ([33fcc02](https://github.com/landoftherair/lotr2/commit/33fcc02bc75fcd491433d711fa591440884366c4)), closes [#265](https://github.com/landoftherair/lotr2/issues/265)
* **ground:** ground items and saveable ground items no longer reference the same object, preventing awkward phantom items from coming into existence by removing more than would exist ([16ec75d](https://github.com/landoftherair/lotr2/commit/16ec75df132ebb5a8988065789e2c9549c25a381))
* **instance:** fix instances sometimes trying to save with a null party, hopefully ([299a396](https://github.com/landoftherair/lotr2/commit/299a3966afe039b6f74e3f8cb3917d249d30da70)), closes [#265](https://github.com/landoftherair/lotr2/issues/265)
* **instance:** instance recycling math should be fixed ([aea6621](https://github.com/landoftherair/lotr2/commit/aea662191eb14648db46e648ca12b6a24ab11ac9))
* **instance:** nuclear instance clearing ([e6f2e07](https://github.com/landoftherair/lotr2/commit/e6f2e0756c81a36cc01fc74489235ba159e0def3))
* **item:** bosses no longer drop pots with a luck bonus ([b6d2295](https://github.com/landoftherair/lotr2/commit/b6d22953d9510f2950844517d9493380b2a04b37))
* **item:** can no longer eat rocks ([f3e3982](https://github.com/landoftherair/lotr2/commit/f3e3982e10485e650c1f12489cebbe9c5b866f34))
* **item:** filling bottles replaces desc correctly ([52a7019](https://github.com/landoftherair/lotr2/commit/52a701984a18039e8ed3a7c625ec04c46c9252a6)), closes [#276](https://github.com/landoftherair/lotr2/issues/276)
* **item:** items with uses will cast spells, instead of applying directly ([3060235](https://github.com/landoftherair/lotr2/commit/3060235e5d59c7c4f68d1bdf8db31a901266f2c1))
* **item:** npc corpses will always be their base level, since elitify can boost it ([7b4fa5d](https://github.com/landoftherair/lotr2/commit/7b4fa5d97aa52d86e25ccf38cb02a039bcb5344b))
* **item:** padding items with other items will use their random stats minimum if possible ([6968502](https://github.com/landoftherair/lotr2/commit/696850245a430c5217280dd324c593f561c0168d))
* **item:** reroll item should not reroll stats - why was this even added? ([4a4c5ee](https://github.com/landoftherair/lotr2/commit/4a4c5ee2c74ea81e9bed747d7e55e53ceb9946da))
* **item:** selling an item will now check the correct sellValue and also modify price based on #oz used ([a08efdb](https://github.com/landoftherair/lotr2/commit/a08efdbe0f3243a962b67a8397be7d548839ff02))
* **item:** succor ring can go in locker/pouch ([8f7638c](https://github.com/landoftherair/lotr2/commit/8f7638c06c45e329cd1102ee7f9dbbd40c7b5708))
* **item:** using items on ground will no longer deplete the whole stack, just the picked up item ([9130bea](https://github.com/landoftherair/lotr2/commit/9130beaca79721290bd6b90180a9cd57c2920fd9)), closes [#277](https://github.com/landoftherair/lotr2/issues/277)
* **locker:** fix bug where items would be vomited out from locker if you were over cap on material storage for non-oz materials ([7f7d972](https://github.com/landoftherair/lotr2/commit/7f7d972ad4a2401364b336e9760b0c36008f63ca)), closes [#275](https://github.com/landoftherair/lotr2/issues/275)
* **macro:** look for macro by what they're assigned to for learning new spells ([f1babce](https://github.com/landoftherair/lotr2/commit/f1babce519ef48a26f92d3d1b181cdfbf4fc9962))
* **map:** instanced maps will now load spawners from the ground entity if needed ([4c41231](https://github.com/landoftherair/lotr2/commit/4c41231635a7f1933241c7719d986320900fa795))
* **npc:** can no longer buff natural resources at all ([b6733d1](https://github.com/landoftherair/lotr2/commit/b6733d1e99845272c59d84b8e5cfa2ae802294b6))
* **npc:** dangerous npcs no longer drop pots ([b78769a](https://github.com/landoftherair/lotr2/commit/b78769a5c8cfb87398696a25f03b21ced12685ed))
* **npc:** encruster will actually not encrust gems that are too complicated ([8807250](https://github.com/landoftherair/lotr2/commit/880725054e75e2489ac52fc100ed47bbef654687))
* **npc:** fix monstergroup check for addagro ([a4d8dcd](https://github.com/landoftherair/lotr2/commit/a4d8dcd5a9dadc34e6e4fc4010a5d6f64371c86a))
* **npc:** monsters in the same monster group will not agro to each other ([902bba1](https://github.com/landoftherair/lotr2/commit/902bba1ec50fe0507844b801df1ae1ba1bc7b85a))
* **npc:** resources can no longer heal at all ([ade75c0](https://github.com/landoftherair/lotr2/commit/ade75c0dd42c79cb3dc969807770cd0b907c6278))
* **npc:** takeItem will now take formatted items correctly ([00b3009](https://github.com/landoftherair/lotr2/commit/00b30095325fdcf3124ff4a4da74f8e7bac15384))
* **npc:** trainers that do assessments will cap at 99.999% so they don't accidentally lie to you ([6b0cb50](https://github.com/landoftherair/lotr2/commit/6b0cb50dcbd92f5aef8c620d751c63d114ce493e))
* **npc:** upgrader/encruster will not modify items that have different class requirements ([19980de](https://github.com/landoftherair/lotr2/commit/19980def53e3d0542d4507143dc1bf32314de253))
* **pwa:** attempt to fix redirects for pwa ([9507c99](https://github.com/landoftherair/lotr2/commit/9507c999407ec0b45dbf6b54017185d8bc890a0b)), closes [#299](https://github.com/landoftherair/lotr2/issues/299)
* **quest:** fix crash related to nonexistent quest kill watches. ([8e645fe](https://github.com/landoftherair/lotr2/commit/8e645feecad44dc2328fd1738981637a6822e377)), closes [#300](https://github.com/landoftherair/lotr2/issues/300)
* **spawner:** hopefully fix off-map spawners ([441df0c](https://github.com/landoftherair/lotr2/commit/441df0cff5e8d84a577a41f03e1239b13cd31f00))
* **spawner:** only push forward dangerous spawners ([9b16a25](https://github.com/landoftherair/lotr2/commit/9b16a255610bd20e38ce0c6b59b2175382524531))
* **spawner:** spawners with alive npcs will not get boosted ([5b702a6](https://github.com/landoftherair/lotr2/commit/5b702a643067d608c13482147ec552ab50acf5db))
* **spell:** abilities with effects that are charge only (vitalessence) will be recastable to refresh them ([0228361](https://github.com/landoftherair/lotr2/commit/0228361cf421862c097b890ba838ea3cc518011d))
* **spell:** aid scales based on potency instead of skill ([f9a7517](https://github.com/landoftherair/lotr2/commit/f9a7517a4da368dc70c5010f15edf58083649837))
* **spell:** aoe spells give significantly less skill ([02b0b37](https://github.com/landoftherair/lotr2/commit/02b0b37b28dce37bcc156982153b3a04140594c7))
* **spell:** aoe spells will consume mp even if they hit nothing ([b0d96fb](https://github.com/landoftherair/lotr2/commit/b0d96fb76dca10796fc5bc853779ba7a560405db))
* **spell:** augury/teleportto now check if name includes ([a45832f](https://github.com/landoftherair/lotr2/commit/a45832f4c6481a5a24123e8d7f41c2010149964c))
* **spell:** autoheal for AI is self only ([1be249c](https://github.com/landoftherair/lotr2/commit/1be249c38c87eb6b554c58704e7a338a7b917007))
* **spell:** better handling for 'unique' spells, imbues, cton dagger+chakram effect handling so they override in a sensible manner ([42268d5](https://github.com/landoftherair/lotr2/commit/42268d54f2b9a2472f936159d86e7dc570143852))
* **spell:** burning will check for a caster if possible ([5c5d584](https://github.com/landoftherair/lotr2/commit/5c5d58445deb18ef9f6204308dba399194f687f0))
* **spell:** can cast spells at self in dark ([10f977d](https://github.com/landoftherair/lotr2/commit/10f977d04cbf54767400dfcd63c876a631840f05))
* **spell:** can cast spells on self again ([516eac6](https://github.com/landoftherair/lotr2/commit/516eac6fb2c895bea0e12340fc863ebb47e786f7))
* **spell:** canStack -> noStack so other effects dont have to opt in to stacking ([2aa7d44](https://github.com/landoftherair/lotr2/commit/2aa7d44e9d59afafb2c38d9023d9d16d013380a9))
* **spell:** conjure shield will use correct values for resist ([1e53fff](https://github.com/landoftherair/lotr2/commit/1e53fff61db08f44417e6e0641c2df40270d5808))
* **spell:** conjure{sword,shield} should respect spellcast potency as well ([31fb514](https://github.com/landoftherair/lotr2/commit/31fb5149ef260a0c4a5627e62b0c96f7069c0b4d))
* **spell:** fire/ice spells now transfer source to the resulting effect ([dd97e48](https://github.com/landoftherair/lotr2/commit/dd97e48898928ad848362b5166f3ef99775f21fc))
* **spell:** make offensive encore work on hit instead of as an outgoing effect ([acd2a3b](https://github.com/landoftherair/lotr2/commit/acd2a3ba8cd2d1c72a29bbbf2ba5b86e484679f9))
* **spell:** necrotic aura no longer hits friendlies ([61fa439](https://github.com/landoftherair/lotr2/commit/61fa439a16d1c2cd427fe7068bbcf91ab48101c7))
* **spell:** no more weirdness with firethorns/frostspike macros ([c5d17ec](https://github.com/landoftherair/lotr2/commit/c5d17ec917fc45b61b22323436fda71101ea9f68))
* **spell:** prevent concussive bolt specifically from recasting stun ([2d01a68](https://github.com/landoftherair/lotr2/commit/2d01a6820f523aa438c95d697652dbe076a0c467))
* **spell:** resurrect should remove a corpse after reviving it ([b7daef2](https://github.com/landoftherair/lotr2/commit/b7daef274c68b150f4979e22aea0a1204816320d))
* **spell:** resurrect should search a corpse before reviving it ([66e30e9](https://github.com/landoftherair/lotr2/commit/66e30e95b99900d921823547a415a1085002144e))
* **spell:** resurrect will only work on a corpse once ([2b9cf96](https://github.com/landoftherair/lotr2/commit/2b9cf96a8e7c7816a4db457dd54963520d101507))
* **spell:** shield now has a static potency and scales entirely from str ([96b7593](https://github.com/landoftherair/lotr2/commit/96b75932d8422266224588b86983b1e38c3cbee3))
* **spell:** slight nerf to burning ([f3d3b13](https://github.com/landoftherair/lotr2/commit/f3d3b13f38c7142353eb6db7faaf823f771956d0))
* **spell:** spell casting should not take MP multiple times for aoes ([973c1c7](https://github.com/landoftherair/lotr2/commit/973c1c7bddadbd402e89e5975410f6e5fb425daa))
* **spell:** spells will not try to reference a nonexistent effect if possible ([b109efd](https://github.com/landoftherair/lotr2/commit/b109efdaebd0b359cbe684fff1565eefd413d7c9))
* **spell:** spells will now correctly calculate skills using bonuses ([c37b4cb](https://github.com/landoftherair/lotr2/commit/c37b4cb4607e03fbda0da17c0b2adf911b03eca1))
* **spell:** vitalessence scales based on potency instead of skill ([596ebe9](https://github.com/landoftherair/lotr2/commit/596ebe9c759c25b75cc63e55126aa1185e7fba5d))
* **spell:** vitalessence, aid, spellshield fixes ([d710ba0](https://github.com/landoftherair/lotr2/commit/d710ba0aea8bca7d16c2b7c31667b8d0a1f1513d))
* **stripe:** do not report error for user error ([0e5ff71](https://github.com/landoftherair/lotr2/commit/0e5ff71ff6a4ebd407abb9bdc2b0dcb2a1308bdc)), closes [#287](https://github.com/landoftherair/lotr2/issues/287)
* **sweep:** sweep will no longer check for visibility ([490e703](https://github.com/landoftherair/lotr2/commit/490e7033b6bb954125fa6293fe2a7893b40a4f84))
* **thief:** hide will not drain for offscreen chars ([c72deb0](https://github.com/landoftherair/lotr2/commit/c72deb0465ceab7ea6faac933e75f4f65c4a49a9))
* **tradeskill:** craft will bail if it finds something in sack before checking material storage instead of flagging both ([caf2781](https://github.com/landoftherair/lotr2/commit/caf27812f7f5059c7c2490ee5bba877205d1dac6))
* **tradeskill:** disenchant no longer gives skill past 10 ([f46bc51](https://github.com/landoftherair/lotr2/commit/f46bc5127c96a84ab3fe42076823b554fb2a4a12))
* **tradeskill:** you will not get a message saying you learned something you havent ([0e86841](https://github.com/landoftherair/lotr2/commit/0e8684142646b55a4c7e1929e0fa501304029e1f))
* **trait:** ancient traits should not reset ([46e54ae](https://github.com/landoftherair/lotr2/commit/46e54aebbb25b56bbcdd13f056b985ec150e665c))
* **trait:** bouncing missiles will only bounce to currently hostile targets ([ee21370](https://github.com/landoftherair/lotr2/commit/ee213706fc64e6ea9849f9269dcfa21b8f8eb186))
* **trait:** death grip once again only applies to players ([b50ca5b](https://github.com/landoftherair/lotr2/commit/b50ca5b45138fac4386cbcd502c360e47e4f1465))
* **trait:** effective supporter no longer applies to buffs with a duration of -1 ([2c233cb](https://github.com/landoftherair/lotr2/commit/2c233cb71e934d7bb7613e6227713df95bb25f25))
* **trait:** trait reset crash fix ([1a26d9c](https://github.com/landoftherair/lotr2/commit/1a26d9cde9385fc174660c3cbd8ecdb0a7cc38be))
* **ui:** add note about checking spam folder for temporary password ([697e134](https://github.com/landoftherair/lotr2/commit/697e134cea7a8aa959aba862de06495ef8ebcfac))
* **ui:** buff pipe to count up to q ([95e81d6](https://github.com/landoftherair/lotr2/commit/95e81d61ab862eff7e58b9dea53ee2a3d0e77cc7))
* **ui:** dont create animation sprites under walls ([42f1f71](https://github.com/landoftherair/lotr2/commit/42f1f71566c3fc9c7623b7cbf46b4595e68a92e1))
* **ui:** dont hit market api when joining game, only hit when market loads ([e3b36c0](https://github.com/landoftherair/lotr2/commit/e3b36c0458dbe56a571e40c23322c347363a8b40))
* **ui:** first inscribe now fills nulls in empty spaces to structure array correctly ([5d3ea76](https://github.com/landoftherair/lotr2/commit/5d3ea762af40c50a81c6feae185329fa2227b2b2)), closes [#267](https://github.com/landoftherair/lotr2/issues/267)
* **ui:** fix duplicate macros overriding between characters + better copy name ([ea69d99](https://github.com/landoftherair/lotr2/commit/ea69d99ca772c31fcbd718b13503f44171ce30e8))
* **ui:** grey tag option no longer stops resource attacks ([ac2a894](https://github.com/landoftherair/lotr2/commit/ac2a8946216d6be116e412cf83230978584f4fd7))
* **ui:** items with custom sprites will render correctly on ground and map ([4df623f](https://github.com/landoftherair/lotr2/commit/4df623f47ad63acb0bd58573c82f96269500b26f)), closes [#280](https://github.com/landoftherair/lotr2/issues/280)
* **ui:** lobby user sorting is no longer jank af ([e05ec62](https://github.com/landoftherair/lotr2/commit/e05ec62c4dbbe6d2b355b0dfa3e95c3d1b0acfd2))
* **ui:** only auto attack if the target has agro for me ([96745ad](https://github.com/landoftherair/lotr2/commit/96745ade9867009d9f9e214e58c99abb6db0f2c5))
* **ui:** potential tradeskill window performance fix ([f2e2274](https://github.com/landoftherair/lotr2/commit/f2e22747b27155c7301054cd4f3a927306469014))
* **ui:** remove tooltip flicker when game updates happen ([d0218a5](https://github.com/landoftherair/lotr2/commit/d0218a5aec1dfa4e3e2121b87a3e1188c0cd31fa))
* **ui:** slightly improve tradeskill window performance ([10bf26b](https://github.com/landoftherair/lotr2/commit/10bf26bd2fb2fa8ffc0fb6bffc05b4ebef1a40fc))
* **ui:** tradeskill window only shows ingredients for active recipe ([0bdabca](https://github.com/landoftherair/lotr2/commit/0bdabcaab00b8ac9d1bcb734692299fa1345f4f8))
* **ui:** unsearched corpses will not show up if they have no items ([7d2e690](https://github.com/landoftherair/lotr2/commit/7d2e690b3870b95905eddcfe638018d6cd7e9388))


### Features

* **ability:** identify npcs or npcs at rank 3 can fully discern the stat boosts on an item ([a4b102c](https://github.com/landoftherair/lotr2/commit/a4b102c1c9a0680bfb04d8b398520a6ab8db1523))
* **account:** rerolling a character will preserve 50% XP, move all skill values to paidSkills, and copy lockers ([28a41d8](https://github.com/landoftherair/lotr2/commit/28a41d8c9eab02bd8d2d6ddd69e7dd325b0136bf)), closes [#125](https://github.com/landoftherair/lotr2/issues/125)
* **ai:** dedlaen escort ai gives 10 grace ticks before poofing ([8b319f6](https://github.com/landoftherair/lotr2/commit/8b319f673fddf0fc1621e72a5c6030cb80e955ac))
* **ai:** sedgwick will give 5 seconds of notice before he goes blastin ([cd91325](https://github.com/landoftherair/lotr2/commit/cd91325586a353c29e034fe836d24ad367a8a4ef))
* **core:** add api route to get a map or list of maps ([b3d23fc](https://github.com/landoftherair/lotr2/commit/b3d23fc95fe2e9065f6f68470e488c90e45b6ccb))
* **core:** open world lairs have a chance to drop stat pots ([0d45b3c](https://github.com/landoftherair/lotr2/commit/0d45b3c06894788acb585cd975006296928f88f4))
* **core:** players with flagged skills will slowly unflag skills after 30 seconds ([e55da26](https://github.com/landoftherair/lotr2/commit/e55da266518deea8d4a983b26d9f37aef719e54c))
* **core:** utilize game settings for base xp / rep ([162d7f0](https://github.com/landoftherair/lotr2/commit/162d7f03f7da81cb9dfdc86596404f4192ee2fda))
* **effect:** add limited invulnerability effect when restoring ([ef4a9bc](https://github.com/landoftherair/lotr2/commit/ef4a9bcdf52a4dade15d38520f0e8154a05c9cf4))
* **effect:** positive traps can be triggered by the owner ([0b36a4b](https://github.com/landoftherair/lotr2/commit/0b36a4baa81dabb800376d908e05765090094c06))
* **gm:** add content update command ([eaf22d2](https://github.com/landoftherair/lotr2/commit/eaf22d2b4549570011257d28f3d0660ed01bcccd))
* **gm:** freeze AI command ([56beba3](https://github.com/landoftherair/lotr2/commit/56beba3f31371e2b89fe3f47340c1fc741992e39))
* **holiday:** halloween zombies created by a scratch will auto die in 5 minutes ([0777fec](https://github.com/landoftherair/lotr2/commit/0777fecda05eff3dc2e16b2ab8381cecb31b6803))
* **item:** can now write on any item once using an ink pot ([64b743e](https://github.com/landoftherair/lotr2/commit/64b743ed5700149b29f318009fb1226a70ce6c32))
* **shred:** let shred 1% work above 20% hp ([5359233](https://github.com/landoftherair/lotr2/commit/5359233f3981dcfd5ac53035fdb6341fd5e02d9d))
* **spell:** add find familiar dragon ([f08c60b](https://github.com/landoftherair/lotr2/commit/f08c60b1e3548cb413ad96ed37b69a3e4463a3d3))
* **spell:** add lightbath spell ([50b2cd2](https://github.com/landoftherair/lotr2/commit/50b2cd2df514383e6b7860337e9a80ad5bbd4820))
* **spell:** add resurrection sickness debuff - only applies when getting hit with revive ([c84b2ba](https://github.com/landoftherair/lotr2/commit/c84b2ba2809e1812b29382274299c59b7c8789bd))
* **spell:** burn damage will scale based on forged fire ([c31e8f2](https://github.com/landoftherair/lotr2/commit/c31e8f2485ad22e72247bf73ae1adb5c452998d4)), closes [#256](https://github.com/landoftherair/lotr2/issues/256)
* **spell:** conjure sword/shield accept an override potency ([621f73c](https://github.com/landoftherair/lotr2/commit/621f73c400304dae4506e616813681b2f78bb836))
* **spell:** transmute will no longer hit bottles ([c86127a](https://github.com/landoftherair/lotr2/commit/c86127a7846c32ce2dcbed83fdb617b7d7a491e9))
* **spell:** transmute will no longer pop quality > 0 items ([099e8ab](https://github.com/landoftherair/lotr2/commit/099e8ab758061140f31d3a4c369c704fe5aede0d))
* **spell:** vortex can be widened ([7200f47](https://github.com/landoftherair/lotr2/commit/7200f47e8cb844d6ed1cd4b7398cdc8750f0aec6))
* **stats:** add username and char slot to stats object ([a2c53e5](https://github.com/landoftherair/lotr2/commit/a2c53e51b5f39b2e93d52498a1290aa7a5b1056d))
* **steal:** npcs stealing will tell you what they stole ([925d546](https://github.com/landoftherair/lotr2/commit/925d546bd55e0e9f6a0f02abc60f732f3a21216a))
* **thief:** backstab no longer removes hide ([0ddfabd](https://github.com/landoftherair/lotr2/commit/0ddfabdece4dfb2b7fb17ea9fa2c53d77b46d326))
* **thief:** hide operates on mp5 so stealth drains much slower ([84cf4e3](https://github.com/landoftherair/lotr2/commit/84cf4e31464c7ac86861f5aa208aa5f6ec732a48))
* **thief:** hide will now regen if no one is around ([8bc8b10](https://github.com/landoftherair/lotr2/commit/8bc8b10bf8fdff260d5913ed9fb90bfd574aa7ee))
* **tradeskill:** add 8 new spells for warrior alchemy/spellforging ([c4517ea](https://github.com/landoftherair/lotr2/commit/c4517ea777201383821321a8b34049d87c371d7c))
* **tradeskill:** craft defaults to sack if possible, otherwise right hand ([28ddc29](https://github.com/landoftherair/lotr2/commit/28ddc29735605c511efa44c5642fa0cc63593cfd))
* **tradeskill:** crafting can now take from material storage ([9969ced](https://github.com/landoftherair/lotr2/commit/9969cedf85a50d49b84a96f1be52776b97b4e072))
* **tradeskill:** disenchant supports mass DE now ([e0d11de](https://github.com/landoftherair/lotr2/commit/e0d11de54ce62820685daca4f40eb5c7f35324e8))
* **tradeskill:** tradeskills can require a spell to use, and can copy effects and scale potency based on skill ([4344264](https://github.com/landoftherair/lotr2/commit/43442648da71d91f8e223131a6e4ee22f2b178c5))
* **trait:** add balanced grip ([2e34ab0](https://github.com/landoftherair/lotr2/commit/2e34ab0595b500a7c27e81296ebdd77e97c35a48))
* **trait:** add boomerang arm ([fd6c063](https://github.com/landoftherair/lotr2/commit/fd6c063a297f4a8cce79392a2767a176c48f2f08))
* **trait:** add bouncing throws ([73dcf17](https://github.com/landoftherair/lotr2/commit/73dcf17bf6c5152ab8460e605d0718b92af349ff))
* **trait:** add multithrow ([6e5118e](https://github.com/landoftherair/lotr2/commit/6e5118ea3ae066ee92dce79d5d15b33275bf736d))
* **trait:** add new trait to buff invuln barrier length ([dd85663](https://github.com/landoftherair/lotr2/commit/dd85663379c581bb91a8ef2c2faa6ccadc4df145))
* **trait:** add new trait to get more hp back when revived ([6e561fa](https://github.com/landoftherair/lotr2/commit/6e561fa4805fcc85748f5032faf08c1a86ca8727))
* **trait:** add snap heal to auto heal someone on revive ([c28f708](https://github.com/landoftherair/lotr2/commit/c28f70818296c3ce8e139ffec8cea8e5ce4e8070))
* **trait:** add titan grip ([3c05601](https://github.com/landoftherair/lotr2/commit/3c05601dd95477564fd0d730f1b0244518e0deed))
* **trait:** rework fortitude traits to be a stat ([8f72c3f](https://github.com/landoftherair/lotr2/commit/8f72c3fedc0f9c90d29b889926b21d4d5d008497))
* **ui:** add description to tradeskill recipe ingredients ([114b103](https://github.com/landoftherair/lotr2/commit/114b103cd6e2e269eaab60e46a735fd03dbabacd))
* **ui:** add effect that explains ether manipulation of instanced items ([cf8e3fc](https://github.com/landoftherair/lotr2/commit/cf8e3fc25d2b96c5f82931e410a9a383a79c6aa5))
* **ui:** right click equipment or sack item will move between the two spots instead of going to ground ([a9f99b8](https://github.com/landoftherair/lotr2/commit/a9f99b860750a3bb9b14cdcf565e814fb7a68560))
* **ui:** show base stats when doing show stats/all ([21cc4c5](https://github.com/landoftherair/lotr2/commit/21cc4c589a2f231d6f21d9bd5442dffb57cf522a))
* **ui:** show binding/transferring items in tradeskill window ([ba5cb78](https://github.com/landoftherair/lotr2/commit/ba5cb78c730ae080667ca85b558c29527b13130d))
* **ui:** skills are no longer sorted by low->high, show bonus from stats, factor bonus into skill level like stats ([6b6c7a5](https://github.com/landoftherair/lotr2/commit/6b6c7a504845b05b4c8eab238497ce2bcada4526))
* **ui:** tooltip hover shows next level xp ([42e9d88](https://github.com/landoftherair/lotr2/commit/42e9d88b7b790cb20dc96a5aa21ce86293428fea))
* **ui:** upgrader can appraise upgrades ([085c406](https://github.com/landoftherair/lotr2/commit/085c40658602e7ce7bb0b6d8a830d5dfeb472ac1))



# [2.1.0](https://github.com/landoftherair/lotr2/compare/v2.0.1...v2.1.0) (2021-05-21)


### Bug Fixes

* **command:** can no longer quaff while drowning ([e5d9e21](https://github.com/landoftherair/lotr2/commit/e5d9e2156f82ec75af8bff5a4aa92de8dc1863af))
* **core:** crash fix ([c35986b](https://github.com/landoftherair/lotr2/commit/c35986bf1a5d73b7362aa31890f05a3579c7e05f)), closes [#255](https://github.com/landoftherair/lotr2/issues/255)
* **core:** fix crash related to items ([bc2e795](https://github.com/landoftherair/lotr2/commit/bc2e795eff99b9cdace23a463a84774da41aaffd))
* **core:** fix crash related to new item handling ([f2f34e4](https://github.com/landoftherair/lotr2/commit/f2f34e4925f6a145930fec0979f80766c79035ca)), closes [#245](https://github.com/landoftherair/lotr2/issues/245)
* **event:** fix event crash ([947240e](https://github.com/landoftherair/lotr2/commit/947240e59d9d79473334433a663a7f82fcf10c21))
* **http:** debug log route should return most recent first ([6008c55](https://github.com/landoftherair/lotr2/commit/6008c55a453e4596a2527700ed0e264e8bc47f31))
* **spell:** players casting spells with no target should target self ([bc93be3](https://github.com/landoftherair/lotr2/commit/bc93be3a52eaa8cb2e99990ec9a1fb13922b5813))
* **spell:** snare has a more accurate desc ([5a84151](https://github.com/landoftherair/lotr2/commit/5a84151f050a161380cf07962f16e0194469b202))
* **tradeskill:** disenchant should increase skill ([7019994](https://github.com/landoftherair/lotr2/commit/70199947121e423dfa665af8153cc2de21f7c04e))
* **tradeskill:** recipes can have ing and ozing and it will work ([05d5920](https://github.com/landoftherair/lotr2/commit/05d5920ea24ea746410feef3ec84ddcd51c7baf9))
* **trainer:** skill training should no longer nan out characters ([a8997db](https://github.com/landoftherair/lotr2/commit/a8997dbe937ddca08805dab869f316d4f309b9be))
* **ui:** fix bug with item component ([5b60922](https://github.com/landoftherair/lotr2/commit/5b60922021b97a98f1c8d9ceea0d02c5b72124b9))
* **ui:** hide fillable areas so the correct water is animated beneath ([01f388d](https://github.com/landoftherair/lotr2/commit/01f388d719fafbe3d4057f3cbaa17738c085142d))


### Features

* **charcreate:** rolling a char makes them friendly with their faction ([ad4fc0c](https://github.com/landoftherair/lotr2/commit/ad4fc0c1c84f99d691263ed4229bfdc186df71bc))
* **death:** potions no longer strip from your potion slot ([77043bc](https://github.com/landoftherair/lotr2/commit/77043bcf09955029ea044c57d72e5d4c1cc4465b))
* **effect:** add exact heal mp effect ([3b5dc95](https://github.com/landoftherair/lotr2/commit/3b5dc950367885460d6d650ad92f6800a305f94e))
* **logs:** log lag events instead of dumping to console ([d68b847](https://github.com/landoftherair/lotr2/commit/d68b847edea2efdaed5fd392dd7fcc366be15cf7))
* **spell:** some spells can no longer chain apply ([f08c2fb](https://github.com/landoftherair/lotr2/commit/f08c2fb2244e513a4aae1d55f1315c4fe1b494cf))
* **tradeskills:** add tradeskills ([18a4b51](https://github.com/landoftherair/lotr2/commit/18a4b515c4151b135441a03ea29878ae97ce3cce))
* **trait:** add ancient fortitude ([be3cf33](https://github.com/landoftherair/lotr2/commit/be3cf330c048a54170bcd003fed739a84ff76f89))
* **trait:** add ancient grip ([5af50fd](https://github.com/landoftherair/lotr2/commit/5af50fdaa0c6ed0de6fcb1ec479f4a11d3d38475))
* **trait:** add ancient traits, ap gain, axp gain ([4f61efa](https://github.com/landoftherair/lotr2/commit/4f61efa60d967186cacffe61c8e9b374c30a57df))
* **trait:** add combat fortitude ([902ff39](https://github.com/landoftherair/lotr2/commit/902ff3981308fd6851a7b1513c9cf5cfbe3d006e))
* **trait:** add effective potions and ancient potions ([d525c87](https://github.com/landoftherair/lotr2/commit/d525c8797d674148d723c3de55838ac94bb1a1ef))
* **ui:** add terrain animations ([a53ab80](https://github.com/landoftherair/lotr2/commit/a53ab807bcc4cddc6901eb6dfd23943bb1c58535)), closes [#233](https://github.com/landoftherair/lotr2/issues/233)
* **ui:** thief now shows hp cost instead of mp ([1915d5b](https://github.com/landoftherair/lotr2/commit/1915d5b49dc07634ebc6ceb039439fefbc1d4029))



## [2.0.1](https://github.com/landoftherair/lotr2/compare/v2.0.0...v2.0.1) (2021-05-14)


### Bug Fixes

* **combat:** aoe attacks wont target someone unless you explicitly target someone ([3f380c3](https://github.com/landoftherair/lotr2/commit/3f380c3114267e57ff1372abd2fc2e6cc2c9311c))
* **combat:** cstun will no longer stack ([5315e8a](https://github.com/landoftherair/lotr2/commit/5315e8ad7c0d269e6663aa6c095365571c8827a9)), closes [#227](https://github.com/landoftherair/lotr2/issues/227)
* **combat:** dont clear target if you aoe and someone else dies ([0e1273a](https://github.com/landoftherair/lotr2/commit/0e1273a3d0d0377cd1c7ff9c120e73ab0ca0c585))
* **core:** don't log messages for dungeon kills ([888a583](https://github.com/landoftherair/lotr2/commit/888a58301a1b8dfda193ea6703842f4631aa14cf))
* **core:** GMs could work around in inactive holidays if needed ([eee95e1](https://github.com/landoftherair/lotr2/commit/eee95e14fffb412c5163261ec4ac51a3abb184ae))
* **core:** respawning while being teleported across maps still needs to make you leave the origin map some way or another ([cae1a02](https://github.com/landoftherair/lotr2/commit/cae1a02856496aa57496d0e3e53e903ae6c140e2))
* **core:** sometimes a player watcher wouldn't exist ([f2b8bae](https://github.com/landoftherair/lotr2/commit/f2b8bae4bc843b6c8c41f93c6479dc707f258b35)), closes [#230](https://github.com/landoftherair/lotr2/issues/230)
* **core:** spawners would not trigger if the map hadn't previously been visited when game started ([34cc907](https://github.com/landoftherair/lotr2/commit/34cc907cdc14e99ffdc2ed420f9a6a8f453b6f90))
* **core:** timer should be enabled all the time ([1ba37bd](https://github.com/landoftherair/lotr2/commit/1ba37bd7caf6890b108ea48426fecb3c31459ee9))
* **discord:** only load channels if the variables are set ([b8df059](https://github.com/landoftherair/lotr2/commit/b8df0591c55ecac8a662758969fe4aa26fadf169))
* **effect:** attribute could be nan in some cases, default to 100% so someone will report it if they see it ([4c5f53e](https://github.com/landoftherair/lotr2/commit/4c5f53e5b9898e0b1951c01a602475bf5e336b58))
* **effect:** permanent effects on equipment will not trigger recently effects ([70bcafd](https://github.com/landoftherair/lotr2/commit/70bcafdc488075e44ad63e7f6ca1bd0b05717271))
* **instance:** instances would not properly reset when leaving them ([5db70cf](https://github.com/landoftherair/lotr2/commit/5db70cf877da8f9b4b549621a83c3d81d1f9dcc1))
* **item:** equipping items from lockers while underleveld no longer works ([cb8c321](https://github.com/landoftherair/lotr2/commit/cb8c321db584e6cfed14b94ee69b4eb5167b6515))
* **mood:** mood enemies will not heal instantly out of combat ([14bfdd8](https://github.com/landoftherair/lotr2/commit/14bfdd8fd6810bca51884d758d09f01cdefcb49e))
* **npc:** padder will only accept armor slot items, and checks if you can use the items now ([4cac778](https://github.com/landoftherair/lotr2/commit/4cac7783e1ce6d9a4b21a008b85778f72836ceef)), closes [#226](https://github.com/landoftherair/lotr2/issues/226)
* **npc:** takeItem now supports exact check ([09a2b64](https://github.com/landoftherair/lotr2/commit/09a2b647409dd4d80137cc26d124605ef5fdfc70))
* **spawner:** calculate stats after the npc is made elite ([03cbe5a](https://github.com/landoftherair/lotr2/commit/03cbe5acf2a9efec8ff9844806fab240cb9038b0))
* **spawner:** hopefully fix spawner timing ([aade4fa](https://github.com/landoftherair/lotr2/commit/aade4fa01a6a2cc0d7356d7c94caa6a41a1b2e59))
* **spell:** aoe spells can now be used while blind ([9f419db](https://github.com/landoftherair/lotr2/commit/9f419dbc585621933a4b2a54fda18078e4f265a1))
* **spell:** aoe spells no longer cost per target ([ea85fd5](https://github.com/landoftherair/lotr2/commit/ea85fd56757d09c1112f7cf39f2ea3953f7fd5d7))
* **spell:** augury has a typo ([3155356](https://github.com/landoftherair/lotr2/commit/315535670539d8ec75b40228afc622f51324d4af))
* **spell:** augury should track above/below ([dd017cc](https://github.com/landoftherair/lotr2/commit/dd017cc49845bae16bd2e92d63dc7ea7242c2c30))
* **spell:** enemies that cannot cast a spell will no longer attempt to ([b14ad4a](https://github.com/landoftherair/lotr2/commit/b14ad4a9652f2c6a1c2ed3a9d3d3fd39fd252ad6))
* **spell:** familiars are now added to the monster group of the caster if applicable ([af9f02c](https://github.com/landoftherair/lotr2/commit/af9f02c1e95c877a90905f68f93b516975b92a77))
* **spell:** shred can only hit at range 0 ([2d347b8](https://github.com/landoftherair/lotr2/commit/2d347b8e5a4dfad6d0037b80e313c9a34564c11a))
* **spell:** spells can no longer be reflected by enemies ([77918ff](https://github.com/landoftherair/lotr2/commit/77918ff28303c649ed660fbddabca9fe84ea1c8a))
* **ui:** active target should correctly use direction and not verticality ([1e4e188](https://github.com/landoftherair/lotr2/commit/1e4e188e1da46cf23518120dd6a9db143b4a0036))
* **ui:** fix buffs in active target ([e863c46](https://github.com/landoftherair/lotr2/commit/e863c4641b71d61ff87422c8bbe498900a51529e))
* **ui:** fix succor bleeding into other items, shrink text slightly ([a9761d6](https://github.com/landoftherair/lotr2/commit/a9761d60e96ea9054bfcdfcf1c6943db672b8453)), closes [#220](https://github.com/landoftherair/lotr2/issues/220)
* **ui:** invalid items no longer crash ui ([6be5685](https://github.com/landoftherair/lotr2/commit/6be5685ba44cccf2bdc1f08e8b3d633fdb62a662))
* **ui:** market buy option greyed out if your gold is too low ([50ad754](https://github.com/landoftherair/lotr2/commit/50ad75466112b87ee025b217b8ddd70f720e78ce))
* **ui:** market will now unload properly when you walk away ([160ca72](https://github.com/landoftherair/lotr2/commit/160ca72a1a6cda6135386055dd72a20317583644))
* **ui:** restoration/conjuration had wrong icons ([a6c0cd8](https://github.com/landoftherair/lotr2/commit/a6c0cd8fcd8cd251c303ccab9220457993a491dd))
* **ui:** slightly improve buff ui ([b0c8ef5](https://github.com/landoftherair/lotr2/commit/b0c8ef571a58a2a466def7f06e2fe6c861a25435)), closes [#222](https://github.com/landoftherair/lotr2/issues/222)


### Features

* **core:** add logs when lairs die and their anticipated respawn ([b30a8bc](https://github.com/landoftherair/lotr2/commit/b30a8bc7f541cfcc085af60a725e6f378bc3c155))
* **core:** improve map load performance ([12ccdb5](https://github.com/landoftherair/lotr2/commit/12ccdb54d41e90ce555f6fcadbc16a5dd11f8fe6))
* **core:** instead of cloning content on demand, freeze it ([9e753eb](https://github.com/landoftherair/lotr2/commit/9e753ebb6f56da780867a07014a43f50207711fa))
* **core:** only save spawners with ticks, and add their name for db lookup ([535dde6](https://github.com/landoftherair/lotr2/commit/535dde64b4c950fad37abd6416e71f7e3b61f76a))
* **core:** searching now loots gold automatically ([2687daf](https://github.com/landoftherair/lotr2/commit/2687daf374b69bfc4e4cb1a56d3c67aae1268db3)), closes [#217](https://github.com/landoftherair/lotr2/issues/217)
* **discord:** add marketplace embeds ([9746aad](https://github.com/landoftherair/lotr2/commit/9746aad8bd283cfa97ef7ed31370262343d64509))
* **discord:** can search items and npcs ([ed22ef1](https://github.com/landoftherair/lotr2/commit/ed22ef19a0ca20e70efb5ff0d401bb23f3e04350)), closes [#196](https://github.com/landoftherair/lotr2/issues/196)
* **event):** events can be tied to npcs, which will not fire if the npc is dead ([915c4c2](https://github.com/landoftherair/lotr2/commit/915c4c26138ae128d88366e07b3ae07369acb30f))
* **event:** add double trouble ([7d8ef58](https://github.com/landoftherair/lotr2/commit/7d8ef5829f281bd75dbd5d891f525a4e34adbaec))
* **gm:** add search items command ([ddf4971](https://github.com/landoftherair/lotr2/commit/ddf4971a8aa53dc969882821dc4a0678b98ecde9))
* **gm:** add teleportto command ([cba1010](https://github.com/landoftherair/lotr2/commit/cba101028464e4eb39c5d629519000282897cecd))
* **gm:** item create lets you use both hands ([8a10cc2](https://github.com/landoftherair/lotr2/commit/8a10cc232b639b588dfd3f24ee013d071263cef6))
* **holiday:** add christmas ([bdf2d05](https://github.com/landoftherair/lotr2/commit/bdf2d059cd5249ebcbaa2529b5ccb1399521fe1d))
* **holiday:** add halloween ([a4d7669](https://github.com/landoftherair/lotr2/commit/a4d7669194df569488ef353e7966cfa3a8fa4b76))
* **holiday:** add thanksgiving ([9eaac59](https://github.com/landoftherair/lotr2/commit/9eaac59f1cb525a8d3ee2fd703b9f5735444ad23))
* **holiday:** add trick or treat for halloween ([f511ee8](https://github.com/landoftherair/lotr2/commit/f511ee8915cbf73689bca04cd29850cfee20537b))
* **holiday:** christmas elves can drop presents ([4076b35](https://github.com/landoftherair/lotr2/commit/4076b3531ccbc38d86c19733152979595d6bb648))
* **item:** items can now have break effects ([abdda2c](https://github.com/landoftherair/lotr2/commit/abdda2c21795240c41415b5d9b3323fc286a380a))
* **npc:** npc dialog now supports drop items, kill self, and check hostile enemies nearby ([a3ddfb9](https://github.com/landoftherair/lotr2/commit/a3ddfb978518d73493429e58d9c4b89bdb35d613))
* **npc:** npcs can now give currency ([5de9056](https://github.com/landoftherair/lotr2/commit/5de905600d7f6d3ad030583f3d92d1e460f32e9c))
* **npc:** rare npcs will announce their killer ([81f5e17](https://github.com/landoftherair/lotr2/commit/81f5e173fe813a71757c817dbc753fb07f18a29c))
* **player:** xp gain is more gradiented instead of 1 exp if you pass the map xp cap ([df03e98](https://github.com/landoftherair/lotr2/commit/df03e98631d3c082588a675e5ea948a05dd16438))
* **spell:** add halloween horror spawn spell ([db79dd4](https://github.com/landoftherair/lotr2/commit/db79dd4068a6fccab2063ca431d853107b169997))
* **spell:** add shred spell for players ([7da521b](https://github.com/landoftherair/lotr2/commit/7da521b21f09dc086a13ecb42ea20f6660da4b58))
* **spell:** augury can now pry for any npc in the game ([7f43927](https://github.com/landoftherair/lotr2/commit/7f43927a3f250d5a92a338164b58991781e89d5e))
* **spell:** can resurrect enemies as zombies; fix resurrect/revive ([fcede42](https://github.com/landoftherair/lotr2/commit/fcede4235e1af3ed7e6587c1b9a51e0dd73ba38a))
* **ui:** add decor animation sheet ([9113c65](https://github.com/landoftherair/lotr2/commit/9113c655708fe804b01a242bb94dcced6a957e2a))
* **ui:** add decor animations ([1b12893](https://github.com/landoftherair/lotr2/commit/1b128938d5f2fb8d7154eee27c9bab928fcdd32a)), closes [#232](https://github.com/landoftherair/lotr2/issues/232)
* **ui:** add item animations ([3a56087](https://github.com/landoftherair/lotr2/commit/3a560871fbeada70b533da25be5e1cc85cbefab7))
* **ui:** add option for tab or dropdown lockers ([63de954](https://github.com/landoftherair/lotr2/commit/63de9544a8ced5c8070db6d590750ec4e0fa9516))
* **ui:** clean up map name in char select ([358d1b1](https://github.com/landoftherair/lotr2/commit/358d1b1b0452e0a8598cbeff822caa9b87ef5254))
* **ui:** desktop players will see a reload ui button ([6877b88](https://github.com/landoftherair/lotr2/commit/6877b880a87fd32af55a1f055af810813a409636))
* **ui:** inscribed runes are green in the list ([4a14dd7](https://github.com/landoftherair/lotr2/commit/4a14dd78f152af2a79835453d9611dbb1d856d50)), closes [#216](https://github.com/landoftherair/lotr2/issues/216)
* **ui:** make the welcome text a bit nicer ([243c7e8](https://github.com/landoftherair/lotr2/commit/243c7e8d085a5df53e1c67c5daa4aad49ad24ee1))
* **ui:** show % to next level on xp bar ([acf21e4](https://github.com/landoftherair/lotr2/commit/acf21e44e00d03d3a6dc99f1374e092b47e5df25))



# [2.0.0](https://github.com/landoftherair/lotr2/compare/v1.13.0...v2.0.0) (2021-05-07)


### Bug Fixes

* **ai:** ai wont fight each other anymore ([1a5aaa0](https://github.com/landoftherair/lotr2/commit/1a5aaa07cf87af11ea8d02acf8c1d781e3525e79))
* **attack:** npcs with halberds won't miss anymore from a tile away ([92912b5](https://github.com/landoftherair/lotr2/commit/92912b5063fbc7aed1407b9a4b2925545b439a76))
* **attack:** skill gain should be 1 per attack use, not 1 per hit ([4865e2f](https://github.com/landoftherair/lotr2/commit/4865e2f1d33829d5100b7f6a614fbe4e21ffe61f)), closes [#197](https://github.com/landoftherair/lotr2/issues/197)
* **book:** books with unlimited pages no longer ignore taking page items ([9172007](https://github.com/landoftherair/lotr2/commit/9172007b4792532cae9e8e2b78c5d5d5029c109d))
* **combat:** items held that aren't yours will no longer work ([c10d046](https://github.com/landoftherair/lotr2/commit/c10d0469295fc95beb4d75ddd20ce5758e12b2f4))
* **combat:** pass addAgro arguments in right order to ensure attacker loses buffs ([fe650b1](https://github.com/landoftherair/lotr2/commit/fe650b18befdebad5e92c3f60a534a73322a5aa1)), closes [#163](https://github.com/landoftherair/lotr2/issues/163)
* **combat:** volcano stance and other dps-outgoing spells will no longer trigger two kills ([e4333e9](https://github.com/landoftherair/lotr2/commit/e4333e9e879c5307824d96c31fd6ace840565cf3))
* **command:** can no longer drink while stunned ([5374c9a](https://github.com/landoftherair/lotr2/commit/5374c9a60b7231040f2b9bd6d74e1c8e4f822982)), closes [#129](https://github.com/landoftherair/lotr2/issues/129)
* **config:** config manager should use content manager ([0d3a705](https://github.com/landoftherair/lotr2/commit/0d3a705d3ef7f12f2d27a4096cd00f7be3554041))
* **core:** daily quests and items are stored per char slot separate from the character, closes [#142](https://github.com/landoftherair/lotr2/issues/142) ([e57aa82](https://github.com/landoftherair/lotr2/commit/e57aa823707e1601e3fbcb9597f297a33b3d1197))
* **core:** fix crash from droptables ([4a59418](https://github.com/landoftherair/lotr2/commit/4a594186c3b039ff9458dcc7611680c72b9bfd84))
* **core:** fix potential crash bug with findfamiliar ([4971c2d](https://github.com/landoftherair/lotr2/commit/4971c2d49d0f0a4797e945f56e71d7a99f12aeb4))
* **core:** fix registration process, logout/register flow, etc ([b181332](https://github.com/landoftherair/lotr2/commit/b181332cbd0ae92d3df48f32d32e4d222c33d5b0)), closes [#164](https://github.com/landoftherair/lotr2/issues/164)
* **core:** I cri ([3ac9d3c](https://github.com/landoftherair/lotr2/commit/3ac9d3c9217e0ff54cd6198172dec1220ce02514))
* **core:** log when undefined effects are being made ([d8a7077](https://github.com/landoftherair/lotr2/commit/d8a707751dadcc1dff26502715d6d7abb88f6520))
* **core:** logout should leave party, as well as leave game correctly ([54671e2](https://github.com/landoftherair/lotr2/commit/54671e2b84c8eab80bdcd7e67e9df1e248300e92))
* **core:** potential fix for being stuck with the game saying you're already logged in ([9cc32b0](https://github.com/landoftherair/lotr2/commit/9cc32b0d71d74317f77770fd18008c3833394dab))
* **core:** really fix npc drops ([3b60d9a](https://github.com/landoftherair/lotr2/commit/3b60d9a13fe601d252e9f01fa7a0adcc39fb8596))
* **core:** refactor static text ([867ca80](https://github.com/landoftherair/lotr2/commit/867ca80c929ec7dc809b5efb0d46700a705d38bd)), closes [#207](https://github.com/landoftherair/lotr2/issues/207)
* **daily:** daily quests no longer reset on logout ([2402bdc](https://github.com/landoftherair/lotr2/commit/2402bdcf2d8da358c088b57d6cf304165c8b169b)), closes [#201](https://github.com/landoftherair/lotr2/issues/201)
* **discord:** fix discord lobby topic ([8ac2715](https://github.com/landoftherair/lotr2/commit/8ac2715d75734f06b50bd522ab64a8f988e5ceb1))
* **effect:** effect display spaces out new effects ([c504a8a](https://github.com/landoftherair/lotr2/commit/c504a8a108b4940e619f26e469ce1c16d85d0ba6)), closes [#187](https://github.com/landoftherair/lotr2/issues/187)
* **event:** events will no longer stack with themselves ([f55b675](https://github.com/landoftherair/lotr2/commit/f55b67581af7d8929a8cf27e9b1c70474ee1bd22))
* **event:** fix bad events being created ([759c92c](https://github.com/landoftherair/lotr2/commit/759c92cb52c47d8636cf6860f7907556db12956e))
* **event:** prevent events without names from being created ([5002ea0](https://github.com/landoftherair/lotr2/commit/5002ea037c7799481c7fab60e80c98fe11505ef9))
* **item:** dont drop bad items on the ground ([94e8d45](https://github.com/landoftherair/lotr2/commit/94e8d450f216efa0e15510c032cef0223cefbdde))
* **item:** equipping two items with the same effect and removing one will no longer remove the effect ([7270584](https://github.com/landoftherair/lotr2/commit/7270584efbd873802ed7ad3d3823518a8879bb13))
* **item:** lore scrolls have a visible description again ([c196c19](https://github.com/landoftherair/lotr2/commit/c196c19eda1aa4b59a0f85e0ca30852ca6cf8315))
* **map:** sub is required to walk in sub areas ([d19a191](https://github.com/landoftherair/lotr2/commit/d19a1911216eb17a6bb4ccd7a0e3527fba650299)), closes [#194](https://github.com/landoftherair/lotr2/issues/194)
* **market:** handle leather ring rng items properly ([3690cad](https://github.com/landoftherair/lotr2/commit/3690cad6a84ef88ab4335686e8120d3f37e824bb))
* **npc:** adjust csaraxa ai dialog to match crazed ([d4abb4d](https://github.com/landoftherair/lotr2/commit/d4abb4d5962880a7dc0fa16bbb77028b9581d199))
* **npc:** npc drop wouldnt load map or region droptables correctly ([e493b21](https://github.com/landoftherair/lotr2/commit/e493b213b937165af1191142f2eb7746ea23bd48))
* **party:** parties with a big level discrepancy should generate less xp ([8d379ee](https://github.com/landoftherair/lotr2/commit/8d379ee133187958fd829720e3c77571156aa05d))
* **potion:** skill potion can only grant skills you have training in ([eeec3c4](https://github.com/landoftherair/lotr2/commit/eeec3c43f547a474e9da759692d38622d7a0156e))
* **quest:** really fix daily quests not saving properly ([fc85329](https://github.com/landoftherair/lotr2/commit/fc853292074613ca1622e0a6a05ee1e86cb6d9c0))
* **rune:** remove invalid runes on login ([017bdc4](https://github.com/landoftherair/lotr2/commit/017bdc4620c1153bc42dcd1bf38e6d6970875a01)), closes [#192](https://github.com/landoftherair/lotr2/issues/192)
* **spawner:** spawners will now load with a tick delta when the map loads based on when they saved, meaning boss spawners 'tick' in the background ([1b70f82](https://github.com/landoftherair/lotr2/commit/1b70f82e62b124e3bca464bd96484b418ee9c0fb)), closes [#191](https://github.com/landoftherair/lotr2/issues/191)
* **spell:** add another safeguard to revive; tweak message timing ([7980fe2](https://github.com/landoftherair/lotr2/commit/7980fe2e92871ab95f8283bb026d9f5e20dc25fd)), closes [#156](https://github.com/landoftherair/lotr2/issues/156)
* **spell:** bouncing missiles no longer hits green ([1f9a6ae](https://github.com/landoftherair/lotr2/commit/1f9a6aefa5539b6b6d94e445cc325ae0c9e67739)), closes [#147](https://github.com/landoftherair/lotr2/issues/147)
* **spell:** disarm and trap require learning first ([33f0f39](https://github.com/landoftherair/lotr2/commit/33f0f393888a07e91d5f05875416c45d8e4bb368))
* **spell:** hide should work in dark ([ab624d6](https://github.com/landoftherair/lotr2/commit/ab624d6ffc4898201b5d49440ff5ef20629e8ffd))
* **stat:** stealth should be rounded down ([9b1a7f3](https://github.com/landoftherair/lotr2/commit/9b1a7f3233106898777287416296968cbb2b8024))
* **trait:** invalid items with traits no longer work ([9e466ad](https://github.com/landoftherair/lotr2/commit/9e466ad32ad2e61660a1985aaa4122abaa82e7ba)), closes [#193](https://github.com/landoftherair/lotr2/issues/193)
* **trait:** reset traits gives +1 to account for initial trait ([41b5a4e](https://github.com/landoftherair/lotr2/commit/41b5a4ec212f7ddd4b1055a88cb5c804048ec927)), closes [#158](https://github.com/landoftherair/lotr2/issues/158)
* **trap:** traps are hell. aoes work again globally, I hope ([97912e1](https://github.com/landoftherair/lotr2/commit/97912e16bbb1afba1eb29f86056acf123675c888)), closes [#188](https://github.com/landoftherair/lotr2/issues/188)
* **ui:** multi-hit attacks no longer spam sfx ([0f87c71](https://github.com/landoftherair/lotr2/commit/0f87c71481b8997d22fc1b23cff14ecd28627278)), closes [#86](https://github.com/landoftherair/lotr2/issues/86)
* **ui:** use consistent urls everywhere for images ([d37e92a](https://github.com/landoftherair/lotr2/commit/d37e92a82da2b5bbfc7eaf39475a7e22add1bf7c))
* **xp:** xp post-20 now grows somewhat linearly instead of being static ([08d4f33](https://github.com/landoftherair/lotr2/commit/08d4f3371d0116256a004b618396cc973210fe45))


### Features

* **ai:** let npcs target green npcs ([d20ee88](https://github.com/landoftherair/lotr2/commit/d20ee88490b2931864c45ed6801276b1a448159a))
* **command:** show stats leader works ([26d9f65](https://github.com/landoftherair/lotr2/commit/26d9f65cd221725702543e471ab45e0f5a4be455)), closes [#121](https://github.com/landoftherair/lotr2/issues/121)
* **core:** add traveller trainer ([4790ddd](https://github.com/landoftherair/lotr2/commit/4790ddda1d3891c4a5a938a05f0de838a7f0651e))
* **core:** healers and mages get +10 free mp regen ([6218674](https://github.com/landoftherair/lotr2/commit/6218674bd602aa67344bad93cc6c7f34e2121150))
* **core:** refactor all jsons to go through content manager, add more game settings ([fdda802](https://github.com/landoftherair/lotr2/commit/fdda802c4b88c400d04f48ed18384f9c410decc5))
* **dedlaen:** add permanent darkness ([241a9c7](https://github.com/landoftherair/lotr2/commit/241a9c73c8bc02c8144c8022aa033c16fe025c2e))
* **effect:** newbie only works until level 10 ([684c110](https://github.com/landoftherair/lotr2/commit/684c11036195c129cbb8199fd7872a22fbe6a076))
* **event:** add friendship festival ([a2418c7](https://github.com/landoftherair/lotr2/commit/a2418c78f44d063031b8039eb429926be4722437))
* **event:** add harvest moon event ([7631e88](https://github.com/landoftherair/lotr2/commit/7631e889d149bd7a27f866a4c65f46d90329e4b1))
* **event:** rare monster spawn event works ([e355db1](https://github.com/landoftherair/lotr2/commit/e355db169e650d2ea6394e5d3ef307c4ae43499f))
* **gm:** exi/exc now let you drill down into the target ([12372af](https://github.com/landoftherair/lotr2/commit/12372af70f3aa0606384f1e704ae2e2f02173194))
* **map:** add dedlaen maze ([bc916e2](https://github.com/landoftherair/lotr2/commit/bc916e272f29b82ff56a766f87e69756eee450ff))
* **map:** add map events ([c5829d9](https://github.com/landoftherair/lotr2/commit/c5829d9c9f372a93c5e6f79265461df181b65d7c))
* **map:** add risan mines ([7e93ba6](https://github.com/landoftherair/lotr2/commit/7e93ba605aabc93fdffd28acc89cdc33d9ca7f36))
* **market:** add the marketplace ([9b73a89](https://github.com/landoftherair/lotr2/commit/9b73a898f38e4238872fdf1cb2239d5de8d8c84e))
* **npc:** add axp swapper ([20f201d](https://github.com/landoftherair/lotr2/commit/20f201d3541797816e1b4752a9f44d2e5c8d076b))
* **npc:** add buffer npc ([fe3d6c2](https://github.com/landoftherair/lotr2/commit/fe3d6c29313aa9dd4bd81a4306512f8661f0a6cc))
* **npc:** add cosmetica ([9f97b6c](https://github.com/landoftherair/lotr2/commit/9f97b6cacdbe9a0197023aa3605650a847ae1a22))
* **npc:** add immobilze/spider immobilize ([23cb00e](https://github.com/landoftherair/lotr2/commit/23cb00ea234a55b2d091f324b48f56ff46763513))
* **npc:** add item mod npc ([16288aa](https://github.com/landoftherair/lotr2/commit/16288aaa28b9aff3d493e70b07496a47232b5f11))
* **npc:** add padding npc ([f622d19](https://github.com/landoftherair/lotr2/commit/f622d1919ac89defe6904a8ac10600dc0d740fc1))
* **npc:** add reset npc ([57cf4b5](https://github.com/landoftherair/lotr2/commit/57cf4b55a15ec620fb10403f014ed434bc3ba146))
* **npc:** can look for a rough item name instead of exact name if needed ([f70ca0c](https://github.com/landoftherair/lotr2/commit/f70ca0cfb0ee65128104b153132ab7671c9d1590))
* **npc:** can now merge items in hands ([82cca4a](https://github.com/landoftherair/lotr2/commit/82cca4ad2801fffff110f1c358bad6ab3d19f5b7))
* **npc:** can query specific values on items ([592c5e1](https://github.com/landoftherair/lotr2/commit/592c5e1519aab74d966790ebb2920a953f8e349f))
* **npc:** npcs can now give items based on your class ([24ac736](https://github.com/landoftherair/lotr2/commit/24ac7366365e4c7d9e43b73f8ccb788c02c3cb64))
* **npc:** npcs can now upgrade based on class names ([8759b7d](https://github.com/landoftherair/lotr2/commit/8759b7dee71d6c21c57d7a9af6719122868e1240))
* **quest:** quests can have no requirements at all ([917fb40](https://github.com/landoftherair/lotr2/commit/917fb40dbee8be392dc2d7c510d72dfbf4e4dfd5))
* **spell:** add catacombs lich summon skill ([c5392e8](https://github.com/landoftherair/lotr2/commit/c5392e868fd5cee070bdff2991cd1f4a7b12d26d))
* **spell:** add dedlaen crypt thing punch ([845ae6b](https://github.com/landoftherair/lotr2/commit/845ae6b2ee81416a54198ccc4949149c37b6fbf3))
* **spell:** add find familiar golem ([008d98c](https://github.com/landoftherair/lotr2/commit/008d98ca5ac47895df077fd19984deae60614e8b))
* **spell:** add ghost wail ([6888c3a](https://github.com/landoftherair/lotr2/commit/6888c3a480d19988a2ea666e1445729650bebd98))
* **spell:** add necrotic aura ([f5e40ec](https://github.com/landoftherair/lotr2/commit/f5e40ec27175e4a9e981f150fc384b1a77dbb20f))
* **spell:** add regions to succor ([18f2262](https://github.com/landoftherair/lotr2/commit/18f2262e28745ee3ee4de9c815bed2962da6447b)), closes [#178](https://github.com/landoftherair/lotr2/issues/178)
* **spell:** add vampire mist form ([2b61029](https://github.com/landoftherair/lotr2/commit/2b6102970deda2909002c57cd02a693836fe6abc))
* **spell:** allow better casting of npc spells with overrides ([7642152](https://github.com/landoftherair/lotr2/commit/76421523e4219362356fc56e248ef51abd3568f3))
* **spell:** buff spells have a static output based on character ([9b53133](https://github.com/landoftherair/lotr2/commit/9b531335f6f5a9f6a64cde0bb168e4290a3141eb)), closes [#180](https://github.com/landoftherair/lotr2/issues/180)
* **spell:** identify now tells traits and if it modifies physical attributes ([0680293](https://github.com/landoftherair/lotr2/commit/06802936a5fe2812ca60017bce0c0c83f2e90bc1)), closes [#146](https://github.com/landoftherair/lotr2/issues/146)
* **spell:** notify on stance/song stop ([32725a8](https://github.com/landoftherair/lotr2/commit/32725a88a82cca41c266ff7789ffdc3303385b1e))
* **spell:** singing now gives thief skill per tick like hide ([e58678d](https://github.com/landoftherair/lotr2/commit/e58678d750c1c8d0135fbfc44a771ee6da4f6f1d)), closes [#150](https://github.com/landoftherair/lotr2/issues/150)
* **spell:** songs can be canceled by recasting like stances ([142e38c](https://github.com/landoftherair/lotr2/commit/142e38c88c95a2e2f9160b4f1c5f4720c6b18834))
* **stat:** mitigation should never go below 0 ([7f4c3e5](https://github.com/landoftherair/lotr2/commit/7f4c3e5aa575fcd8b3774f4a154d2cb04e2adde1))
* **trait:** add dancing trait ([1b9ef0c](https://github.com/landoftherair/lotr2/commit/1b9ef0cb44de023cb508e503f901352ca6ab15ea))
* **ui:** add sell all to vendor ([5cfb59b](https://github.com/landoftherair/lotr2/commit/5cfb59b59217f3eeeccf378c360036484bfa14b9)), closes [#179](https://github.com/landoftherair/lotr2/issues/179)
* **ui:** allow health % to be configured for dying border ([093261e](https://github.com/landoftherair/lotr2/commit/093261ea70e48e53fae2010485c704eb628d1171)), closes [#151](https://github.com/landoftherair/lotr2/issues/151)
* **ui:** can hide mismatch warning ([18c9b8a](https://github.com/landoftherair/lotr2/commit/18c9b8a293bef598b6aed12a3bce3bf5f0e0a159))
* **ui:** can navigate lockers with mouse wheel ([6fed135](https://github.com/landoftherair/lotr2/commit/6fed135b5deb3fe04039ad8ad5a20252be43c0dc))
* **ui:** change locker selector to dropdown instead of tabs ([1fe93e2](https://github.com/landoftherair/lotr2/commit/1fe93e21c0c631b415dcfdeacb6d35848ae00de4))
* **ui:** destroy on drop items should not respond to right click ([ab74ced](https://github.com/landoftherair/lotr2/commit/ab74ced6869889cf1d29fecd60229f4cc73ae380))
* **ui:** hide npcs with direction.corpse set ([cbe7825](https://github.com/landoftherair/lotr2/commit/cbe78253d86b6e9f7d0a5992e2a230e736e67743)), closes [#182](https://github.com/landoftherair/lotr2/issues/182)
* **ui:** link to download from in game ([0a3c9d9](https://github.com/landoftherair/lotr2/commit/0a3c9d96b105081c6335448c276917ca22046383)), closes [#177](https://github.com/landoftherair/lotr2/issues/177)
* **ui:** link to global char viewer in lobby ([4358021](https://github.com/landoftherair/lotr2/commit/4358021c49f3daf5d7e071ceae6ce148dc3ac8d8))
* **ui:** show cosmetic in silver store ([60580d0](https://github.com/landoftherair/lotr2/commit/60580d0cbe43f174d642f90317850ec36d1f8cae)), closes [#130](https://github.com/landoftherair/lotr2/issues/130)
* **ui:** sort sellall dialog options ([d191577](https://github.com/landoftherair/lotr2/commit/d1915775a08f30e9675244b4092dc3752c27cbd6))
* **world:** teleports can now require a class; a thief-only area has been added ([330d93b](https://github.com/landoftherair/lotr2/commit/330d93b88ddd1fd8fbbce2079c0f0a06fdf31326))



# [1.13.0](https://github.com/landoftherair/lotr2/compare/v1.12.5...v1.13.0) (2021-04-30)


### Bug Fixes

* **core:** better login process to prevent weird errors from a socket login ([ce86a90](https://github.com/landoftherair/lotr2/commit/ce86a90b7f5d7b2b41a741a7d5f100b233395d69))
* **core:** callbacks aren't guaranteed to exist ([dda5f15](https://github.com/landoftherair/lotr2/commit/dda5f159e5ea75c0ebecdf0187599a321c2e41ca))
* **core:** could not add coins to full sack ([c725cb1](https://github.com/landoftherair/lotr2/commit/c725cb145ed43671d5b45e21c494dd02ce037332))
* **core:** fix dupe login bug ([37d716c](https://github.com/landoftherair/lotr2/commit/37d716c5b2b07f87be1b20c76de40ef72b9d1573))
* **core:** login fubar issue addressed hopefully ([8b2adef](https://github.com/landoftherair/lotr2/commit/8b2adefc591f33e4ad13d4661d29fc3f07a39637))
* **core:** login works better ([cee0562](https://github.com/landoftherair/lotr2/commit/cee05629c2db92091f749442155ecafb2428a5bd))
* **core:** prevent registering while logged in ([bbe9886](https://github.com/landoftherair/lotr2/commit/bbe988626223ecfbf33406c666e02c3d3b0ab4a9))
* **core:** succor cannot go in locker or pouch ([dfd4b1d](https://github.com/landoftherair/lotr2/commit/dfd4b1d93a85a1304dd60b72a974ea09e21d6683))
* **effect:** can no longer remove permanently applied effects (from equipment etc) ([f9002df](https://github.com/landoftherair/lotr2/commit/f9002df307dbe48702252dac11831b08752f5a33))
* **item:** can pick up gold when sack is full ([101afa1](https://github.com/landoftherair/lotr2/commit/101afa1c7c9a419f4f46d139170266c53bba5a90)), closes [#132](https://github.com/landoftherair/lotr2/issues/132)
* **locker:** can no longer locker conjured items ([406a71b](https://github.com/landoftherair/lotr2/commit/406a71b2c6dcf5aa02bc8553732aced971e569d6))
* **locker:** lockers no longer take two items when withdrawing to hand ([0a85171](https://github.com/landoftherair/lotr2/commit/0a85171df1b899f19de27ac7979145a3697b7634))
* **locker:** lockers with a space in the name are removed as they do not work; names must be fixed ([1401d39](https://github.com/landoftherair/lotr2/commit/1401d39ea3399ce2430a9bdd26b249eb805e0df6))
* **npc:** alchemist had incorrect ounce combine value ([39645bf](https://github.com/landoftherair/lotr2/commit/39645bf8e64778fe8f6250fab6286867f5b5570f))
* **npc:** bought items have a fixed sell price so they can't game the system ([70e18b1](https://github.com/landoftherair/lotr2/commit/70e18b14da50f142ea57e68e7f16a2138bafabee))
* **npc:** items with a default sellValue can have CHA bonuses again ([df5beb9](https://github.com/landoftherair/lotr2/commit/df5beb9beb175fc6b4f905cd7a7938bc65de5760))
* **npc:** npc dialog fail should not throw errors if it is not present ([50da180](https://github.com/landoftherair/lotr2/commit/50da1801ff2da90f5e4957b307f58a3ef35266fa))
* **npc:** vendors with alternate currencies no longer can be bought with gold ([6ab6993](https://github.com/landoftherair/lotr2/commit/6ab69937fed7c476e2b0311ee627bdaf043ee092))
* **pouch:** conjured items do not fit in pouch ([b0ca635](https://github.com/landoftherair/lotr2/commit/b0ca6350da62e76ec49205207535a083a36b775a))
* **pouch:** succor items correctly remove from pouch when dragging to ground ([98a489a](https://github.com/landoftherair/lotr2/commit/98a489aabc22aed883a4fc8b6f51e948c8d1d2db))
* **rune:** fix error with runes being screwy if there wasn't anything in the slot before it ([9d472a3](https://github.com/landoftherair/lotr2/commit/9d472a383d4e415ef58a5db4f28e3e672f05b8c9))
* **spell:** ai cannot identify ([76eb73e](https://github.com/landoftherair/lotr2/commit/76eb73e82b11459d99996da2c72ab576d30ca4ba))
* **spell:** channeled spells can't be cancelled because ai are dumb ([d7f8707](https://github.com/landoftherair/lotr2/commit/d7f87071a754f9f63286674bd062132dedc90f7a))
* **spell:** cleave was able to attack anywhere on screen ([23b5579](https://github.com/landoftherair/lotr2/commit/23b557937edb8f1bb4ef3caf027f0a630520c367))
* **spell:** directional spells work again (darkness, firemist, icemist) ([109243e](https://github.com/landoftherair/lotr2/commit/109243e904e17eea8ed6bdab716b3dd8b785a468))
* **spell:** enemies can cast darkness gain ([0945ffc](https://github.com/landoftherair/lotr2/commit/0945ffcf244c6fb8fcb8d47e90912f54ae3ef9bf))
* **spell:** fate should have a min level requirement always ([b691526](https://github.com/landoftherair/lotr2/commit/b69152629964f4259efe6688f8c1e02a0cba8066))
* **spell:** find familiar cancels itself on subsequent casts ([4478fca](https://github.com/landoftherair/lotr2/commit/4478fcaf6da4c49e3ac18a6546ca09f5bd4f0833))
* **spell:** identify should run optional check on callbacks ([108af69](https://github.com/landoftherair/lotr2/commit/108af6966ee4ba72753da4687e0e463a08bfcb57))
* **spell:** lots of attacks directly dealt damage instead of doing a magical attack ([3448c91](https://github.com/landoftherair/lotr2/commit/3448c91cd63dd0d7cab8766a8be51f81ce6be626))
* **spell:** memorize shouldn't say youve been stunned ([22f101a](https://github.com/landoftherair/lotr2/commit/22f101a755d29c7b5fe6a15375bc881758322955))
* **spell:** rift slash should work from any distance ([60a9f9e](https://github.com/landoftherair/lotr2/commit/60a9f9e10f37832110e9e6bc5f8071e9e5495e67))
* **spell:** shadowmeld breaks on any agro generated ([e65ad97](https://github.com/landoftherair/lotr2/commit/e65ad97f589601bef4aa021d83f960db4fb19510))
* **steal:** steal can no longer be used from a distance ([3d12242](https://github.com/landoftherair/lotr2/commit/3d12242b1d5b87547bfbdafed7ed168567fe5443))
* **trait:** stances are now canceled when resetting traits ([dd359c6](https://github.com/landoftherair/lotr2/commit/dd359c671bc4cbe8b01b88c90fb415c014415ae2))
* **ui:** '.' to repeat last command should not be stored in history ([3f999fa](https://github.com/landoftherair/lotr2/commit/3f999fac222d777222a3292d1bfd2bd13c8e3d44))
* **ui:** add nice popup for no teleport locations memorized ([89dcf8b](https://github.com/landoftherair/lotr2/commit/89dcf8b6021b2c35d2bd82e9366b42dce67c0498))
* **ui:** auto join would not scroll lobby down all the way ([b4c1a07](https://github.com/landoftherair/lotr2/commit/b4c1a075ce8ccff345b1d3e2bc08517dd5d2c8f5))
* **ui:** bank would sometimes ignore you having 0 gold and say nothing ([63ba195](https://github.com/landoftherair/lotr2/commit/63ba1951c65ca50ed1bff6aa449875b20ba6f3d5))
* **ui:** command line toggle enter was being screwy ([469c81b](https://github.com/landoftherair/lotr2/commit/469c81b439a489f92729243af6d76f991022661d))
* **ui:** dark should work correctly now ([1dbd9b6](https://github.com/landoftherair/lotr2/commit/1dbd9b6f083e6d41d27040e95bcfd7f0bb1eea47))
* **ui:** disable login/register if no server connection ([3e73489](https://github.com/landoftherair/lotr2/commit/3e73489241c73b3ac6832c218d0520de1478b232))
* **ui:** enter toggles the cmd focus again ([f45dc1c](https://github.com/landoftherair/lotr2/commit/f45dc1cdc8e848e8c818f50740f906686f58d579))
* **ui:** error when trying to show coin but assets not loaded ([829a0e2](https://github.com/landoftherair/lotr2/commit/829a0e23ddf0ae264a05ef95fb76c03a0f25e4ea))
* **ui:** fix autologin ([714f75b](https://github.com/landoftherair/lotr2/commit/714f75bfd435e95227334e87feabe0d029ec8071))
* **ui:** fix jittery macro bar picker ([6bf6cf9](https://github.com/landoftherair/lotr2/commit/6bf6cf994cfdd5d3b348b40c9f515f21b168c474))
* **ui:** fix npc dialog ([9a1b667](https://github.com/landoftherair/lotr2/commit/9a1b6672e4ce11f75853efaff52ebafc42c73c42))
* **ui:** if event has no stats, dont show the stat area ([2e15123](https://github.com/landoftherair/lotr2/commit/2e15123d6286fa0a714ce4e4ebf3e85ce08706f6))
* **ui:** improve command line toggle interaction ([515b72b](https://github.com/landoftherair/lotr2/commit/515b72b0aa622686a7edb71cece4a61bb54d9d45))
* **ui:** improve performance of equipment component ([3b6a4d2](https://github.com/landoftherair/lotr2/commit/3b6a4d2dd68670859fc4fd9b9cfeb34dbe887bfb))
* **ui:** king sprite would not show up in modals since it was id 0 ([0ff18fa](https://github.com/landoftherair/lotr2/commit/0ff18fae9eec9cde00b89da30c09c692aba1a431))
* **ui:** remove alignment from ui ([07b0bf9](https://github.com/landoftherair/lotr2/commit/07b0bf9f980bfd357b251511b8e546172df0819c))
* **ui:** sort options should be null by default, not false ([ad52a72](https://github.com/landoftherair/lotr2/commit/ad52a720e347406fe0358cbfc3c8b9834a2c2c93))
* **ui:** terrain needs to be a png instead of webp ([f51953b](https://github.com/landoftherair/lotr2/commit/f51953b106a5f2bfa30a1f01a423b509170370db))
* **ui:** ui arg parsing was incorrect for directionals ([e1532f6](https://github.com/landoftherair/lotr2/commit/e1532f6353d0b9189a8f15074235669a62da6951))


### Features

* **ai:** add damageTaken proc for ai; add training dummy ([6d6d705](https://github.com/landoftherair/lotr2/commit/6d6d705833d8c93056f60c94cc238937ffe89d42))
* **boss:** add crazed sedgwick ai ([4262628](https://github.com/landoftherair/lotr2/commit/4262628ec808673cab30e02384fe9bfdfe85bece))
* **command:** add popup for forgetting ([b6957ff](https://github.com/landoftherair/lotr2/commit/b6957ffaaeb028bddc8aaeb314847f23e99cc027))
* **command:** mug now will not work with a 2h weapon ([a7e3f9a](https://github.com/landoftherair/lotr2/commit/a7e3f9a5a8450c399580da79036526ac1eeb1158))
* **core:** add db indexes ([027573c](https://github.com/landoftherair/lotr2/commit/027573cf9eaea645c985e11ba64500a8a5201a7f))
* **core:** add threat multiplier stat ([cc0b8aa](https://github.com/landoftherair/lotr2/commit/cc0b8aa438e1778636efb898ba8c7e939321141a))
* **core:** can go past map skill cap slowly ([fd257c5](https://github.com/landoftherair/lotr2/commit/fd257c59aaba9855bca7f00d3ca478051bdce103))
* **core:** map no longer limits xp ([9a49926](https://github.com/landoftherair/lotr2/commit/9a49926f55cc371b45803176ee0aa0a321ee82ed))
* **effect:** add remaining effects ([ad6a322](https://github.com/landoftherair/lotr2/commit/ad6a3220114ccba696982e980450f8fc8018e6f8))
* **events:** add dynamic event system ([edbaa1d](https://github.com/landoftherair/lotr2/commit/edbaa1d864ff872d8c8f53d6f4da09ea3375f7da))
* **gm:** add examine creature command ([f1abe1d](https://github.com/landoftherair/lotr2/commit/f1abe1d88f10bd5fc1b2dbe4ef078d5606681390))
* **lair:** add crazed tonwin ([0bccc00](https://github.com/landoftherair/lotr2/commit/0bccc001aa9f04d31b2638d65d72734b3fd574db))
* **lair:** add ranata ([e6e5f31](https://github.com/landoftherair/lotr2/commit/e6e5f3157be5171bb2f6ae1be7ff8a0facd2e770))
* **npc:** add npc sending messages in combat ([8e020c1](https://github.com/landoftherair/lotr2/commit/8e020c13035e282ee0508bf4cc00cb29c21338cf))
* **npc:** added invulnerable npc effect ([937226a](https://github.com/landoftherair/lotr2/commit/937226a9c801a7eaae436b0e3a9d8b5d2249023d))
* **npc:** green npcs now respawn faster ([fe69f38](https://github.com/landoftherair/lotr2/commit/fe69f3889689456ead183b912918041c0c2b92c8))
* **npc:** npc dialog can now check for no item in hand ([a540f31](https://github.com/landoftherair/lotr2/commit/a540f3160112a9accb0a281cc613f013ac93bdea))
* **quest:** quests can now reward reputation ([eb8e47c](https://github.com/landoftherair/lotr2/commit/eb8e47c15c4cc99d0d7e7f2e073625ea2e59270f))
* **skill:** add basic monster skills ([6fcb5cf](https://github.com/landoftherair/lotr2/commit/6fcb5cfc3330b4ae55231c022a029b3a1a9a626b))
* **skill:** add frost dragon bite; fix chill bites ([6b14fda](https://github.com/landoftherair/lotr2/commit/6b14fda6be70c79cb5e365350a9f4971e53f6f2a))
* **spell:** add reincarnate ([393549a](https://github.com/landoftherair/lotr2/commit/393549ad6ca65f6110d9cf9fa8f5545b189ddb9d))
* **spell:** can right click cancel songs ([4a721b6](https://github.com/landoftherair/lotr2/commit/4a721b602ec45d3cc8333b5d842bbe1da89af8d5))
* **spell:** charge is granted by default to all players ([6f9990d](https://github.com/landoftherair/lotr2/commit/6f9990df8ffc01580fc5d699060b09772388cb80))
* **spell:** stances can be cancelled by recasting ([33a85f5](https://github.com/landoftherair/lotr2/commit/33a85f5f6fe6ae3987ffab8009335451f053c04f))
* **spell:** teleport pops up a menu ([f1a087b](https://github.com/landoftherair/lotr2/commit/f1a087bf527d775a2174d731340429c263d5e812))
* **trait:** add familiar fists ([1783036](https://github.com/landoftherair/lotr2/commit/1783036202853d2c3a0a4afb4436e1e483858eba))
* **trait:** add familiar fortitude ([ccc87ad](https://github.com/landoftherair/lotr2/commit/ccc87ad25f47b3c089994084ef3df2c2d1e7fc6e))
* **trait:** add familiar strength ([5f27ace](https://github.com/landoftherair/lotr2/commit/5f27acef69e28cd099d4c28ea4ae8bcf84ad49e2))
* **trait:** add holiday traits ([b05b1e7](https://github.com/landoftherair/lotr2/commit/b05b1e7a11fb50d1fb32f38ce09cba81bce17452))
* **trait:** added defensive voice, shielding voice, reflecting voice ([2895fee](https://github.com/landoftherair/lotr2/commit/2895feeea7d7e626ad21feba176510267515863d))
* **ui:** add 'dont attack grey' option, on by default ([ab6698c](https://github.com/landoftherair/lotr2/commit/ab6698c17a05de9a609982fb7a318421d038005e))
* **ui:** can now verify and change your email ([aceea2c](https://github.com/landoftherair/lotr2/commit/aceea2c057b6c3b0b3f6816140237df7a858c004)), closes [#124](https://github.com/landoftherair/lotr2/issues/124)
* **ui:** can request a temporary password for logging in ([4dd42be](https://github.com/landoftherair/lotr2/commit/4dd42be261cd2187b0b24d5051c6ef8a2f334aef))
* **ui:** even if healer cannot train you he will offer to recall you ([b2798be](https://github.com/landoftherair/lotr2/commit/b2798beeda845728af9cd41fd680e18bfaaf8d1b))
* **ui:** healer trainer will offer to recall if you talk to him ([d046627](https://github.com/landoftherair/lotr2/commit/d046627fdab1ed64ced79afa4aafcd8246dbae01))
* **ui:** highlight stairs and doors ([562373a](https://github.com/landoftherair/lotr2/commit/562373aaf451fd8fee8391115e0e11fc69aec308)), closes [#67](https://github.com/landoftherair/lotr2/issues/67)
* **ui:** server can now request input directly from client; add memorize popup ([6a35619](https://github.com/landoftherair/lotr2/commit/6a356199cb3278ca432df40f1fa49305a3f93ec3))
* **ui:** use webps for all spritesheets to reduce size significantly ([412b959](https://github.com/landoftherair/lotr2/commit/412b95910aad2812597d346e8d19dddd8d63b427))
* **ui:** validation codes have a limited number of attempts and expire after an hour, closes [#137](https://github.com/landoftherair/lotr2/issues/137) ([6850ce7](https://github.com/landoftherair/lotr2/commit/6850ce774e2cdfa67e520a6531ef327943b9ccdc))
* **world:** add tower of selen ([05e42da](https://github.com/landoftherair/lotr2/commit/05e42da46e04450a9484345cf542bc4d4e6e7296))



## [1.12.5](https://github.com/landoftherair/lotr2/compare/v1.12.4...v1.12.5) (2021-04-23)


### Bug Fixes

* **combat:** NaN damage will no longer reduce health to 0 ([2120891](https://github.com/landoftherair/lotr2/commit/21208919a5b2773d760be5e099a5fa6225cf100a))
* **combat:** offhand attacks only happen if you have a righthand item ([8066152](https://github.com/landoftherair/lotr2/commit/80661527d2751746aca84a8d1b26c799a24ead7d))
* **combat:** remove double check for shadow swap ([af749e7](https://github.com/landoftherair/lotr2/commit/af749e7e9ce561d45e900985927d7735d384f816))
* **core:** cannot sell items worth less than 10 gold ([2419098](https://github.com/landoftherair/lotr2/commit/241909835986098445c8bd5c851565b030ffe4bd))
* **core:** fix phaser typedefs ([5143909](https://github.com/landoftherair/lotr2/commit/514390952eb176ba458ff37316604f51499d9bfa))
* **core:** healer/mage starts with more mp ([61e4289](https://github.com/landoftherair/lotr2/commit/61e42890db642fef525ca0d60d968bbdf6de106d))
* **core:** map is technically nullable ([3f1f022](https://github.com/landoftherair/lotr2/commit/3f1f0225f4be0172aec8c68ecc7bf51d0ccc8ef7))
* **core:** spell effects that are permanent should not be able to be recast on you under any circumstances ([683d770](https://github.com/landoftherair/lotr2/commit/683d7703b05f9bad2a7f098256c430746869bc3c))
* **spell:** make venom and poison longer ([2fcc9c4](https://github.com/landoftherair/lotr2/commit/2fcc9c4e9932ca196f20c2b9cbf9aef46464924f))
* **spell:** rapidpunch should gain accuracy, not lose accuracy, as it is improved ([9646a9c](https://github.com/landoftherair/lotr2/commit/9646a9c1c98c4a78c507f0f6772085dfa1d23894))
* **spell:** rapidpunch wont work with a weapon in lefthand ([cd7848e](https://github.com/landoftherair/lotr2/commit/cd7848e85747b386b80f33dd9c6bc8c0c8726c8f))
* **spell:** spells that specify a range less than 4 and used directional targetting would allow max range instead of limited ([0e12666](https://github.com/landoftherair/lotr2/commit/0e12666a969a15093ec1207ad16f803908abaf47))
* **targetting:** GM-allegiance players should not be targetted automatically under any circumstances ([9a6c4ab](https://github.com/landoftherair/lotr2/commit/9a6c4abe61e60e56ece1b5e50abc623c5bc3d6ca))
* **ui:** disable right click for movement purposes ([a6a69be](https://github.com/landoftherair/lotr2/commit/a6a69be5d642bca6d2df03016d9fd32927229577))
* **ui:** dont log current command event in history ([d75b8a2](https://github.com/landoftherair/lotr2/commit/d75b8a24190186ca85b4d9b431ba5756040976a2))


### Features

* **combat:** add more variance to early game weapons ([2cc55a9](https://github.com/landoftherair/lotr2/commit/2cc55a9ae95e35565cf7d84d8b490b4f0cb2cc3c))
* **command:** add place command ([33f8115](https://github.com/landoftherair/lotr2/commit/33f81152f58bacb08f376522c7267b2fc00aad9e))
* **command:** add sheathe command ([4289914](https://github.com/landoftherair/lotr2/commit/42899144c2b926a27d1bc3946f88d4ae15fd7330))
* **command:** add take command ([452f53b](https://github.com/landoftherair/lotr2/commit/452f53b1c92c2da13ffe7cb618fe38ca623d5a12))
* **command:** add wield command ([4531e0e](https://github.com/landoftherair/lotr2/commit/4531e0e57e9ccefaac30a07d0e06f8c53bde9542))
* **command:** add write command ([3aad090](https://github.com/landoftherair/lotr2/commit/3aad09080b61945ced1ec4448b1a6d8b487555e0))
* **spell:** add aria of refuge and nightmare serenade ([e75a05f](https://github.com/landoftherair/lotr2/commit/e75a05fc86ec0b5815f28f994f931152ba6d1471))
* **spell:** add backstab ([75e6c0c](https://github.com/landoftherair/lotr2/commit/75e6c0cb85b5ed80a270c6d7d0f228713fab4839))
* **spell:** add blindstrike ([024cf49](https://github.com/landoftherair/lotr2/commit/024cf49bbca26994e08f8d07dd7f5d7e03b0521e))
* **spell:** add blurred vision ([4c7bebb](https://github.com/landoftherair/lotr2/commit/4c7bebb16723d85b687387c6022f6e7eb332330a))
* **spell:** add chain kunai ([3a76db0](https://github.com/landoftherair/lotr2/commit/3a76db07550c7c33121af4093aef9a8df35b702a))
* **spell:** add deadly dirge ([3c2ec4f](https://github.com/landoftherair/lotr2/commit/3c2ec4f5faf8e16f6ee086902dc95031b65456e4))
* **spell:** add debilitate ([b5c002d](https://github.com/landoftherair/lotr2/commit/b5c002d287b2770a8cc723deac7be2f5db3be594))
* **spell:** add disguise ([bbdad8d](https://github.com/landoftherair/lotr2/commit/bbdad8dba706b5dfe1fa52f8e8fd0086faafcff5))
* **spell:** add distraction ([63ce3b3](https://github.com/landoftherair/lotr2/commit/63ce3b3d83ef1350bbff8c8d2c47f22273702f81))
* **spell:** add jumpkick ([468cead](https://github.com/landoftherair/lotr2/commit/468cead7e9830589cfde56fc65b45c95810bec0e))
* **spell:** add multishot ([f6b8560](https://github.com/landoftherair/lotr2/commit/f6b8560b67ff0c111430db8e0e811c58b0bcd84e))
* **spell:** add multistrike ([8c0ed81](https://github.com/landoftherair/lotr2/commit/8c0ed813c9ac05188e554d8513494f21072b0692))
* **spell:** add power ballad and wistful fugue ([80684f0](https://github.com/landoftherair/lotr2/commit/80684f0d8c43437b05f43007475a088261cf2e54))
* **spell:** add rapidpunch ([4ac5b6b](https://github.com/landoftherair/lotr2/commit/4ac5b6bc6d345711a409b0304cf37c7fc9e92a99))
* **spell:** add shadow clones spell ([a36d998](https://github.com/landoftherair/lotr2/commit/a36d998297208d6a3bd07057fcd6aee0fffc2884))
* **spell:** add shadowmeld ([d5fddb6](https://github.com/landoftherair/lotr2/commit/d5fddb689a90ea2fe380f66265ecbe31e6fbcf23))
* **spell:** add shield for warrior ([a1bc38d](https://github.com/landoftherair/lotr2/commit/a1bc38d7329a5588a8a7b34e515205fbf8fdab8e))
* **spell:** add sweep ([50b5387](https://github.com/landoftherair/lotr2/commit/50b5387b19136cb43b510f685415ebfcf758e95a))
* **spell:** add thief apply ([9219e4d](https://github.com/landoftherair/lotr2/commit/9219e4d1c802bcfe445ba82f227f87cd38236e24))
* **spell:** add thruststrike ([770a563](https://github.com/landoftherair/lotr2/commit/770a5637685f50f7f8975d9abb29f0d0abee075d))
* **spell:** add tranquil trill ([85731b4](https://github.com/landoftherair/lotr2/commit/85731b41a81705c57ffea452835b5391a1cc7a69))
* **spell:** add transmute ([015f8bf](https://github.com/landoftherair/lotr2/commit/015f8bfeaa2b964cb1fdcddbf8eb9afaa34073bb))
* **spell:** add trap disarm: ([f84257d](https://github.com/landoftherair/lotr2/commit/f84257dbc9e2786411f419d88bd192df0dde035a))
* **spell:** add trap set, traps, etc ([ce1bece](https://github.com/landoftherair/lotr2/commit/ce1beceab81eccb93663c4106a15d44173d7ebb7))
* **spell:** add turtle and tiger stance ([fbcb0fa](https://github.com/landoftherair/lotr2/commit/fbcb0fac1302c3326d1368e495e161c16ae9a7b8))
* **spell:** add venom ([78ae26a](https://github.com/landoftherair/lotr2/commit/78ae26a8e1628fa05e59cfec8651136a431acc2c))
* **spell:** add vortex; add helper methods to make it less of a pain to update when lots of items change position ([627c92c](https://github.com/landoftherair/lotr2/commit/627c92c3a3fba8eae25f6220b0ad20caf6a0d2cb))
* **trait:** add appraise trait ([6f5c47d](https://github.com/landoftherair/lotr2/commit/6f5c47dfa7a70f9183c4a24267cb95ff54bc5d66))
* **trait:** add better backstab ([4a5af95](https://github.com/landoftherair/lotr2/commit/4a5af95977643cc426c8f6023139e9f04fe79a09))
* **trait:** add brass knuckles ([6ff8b83](https://github.com/landoftherair/lotr2/commit/6ff8b83c9bfed2b07fc108f52774d938a138cd6c))
* **trait:** add consuming rage ([2174e1b](https://github.com/landoftherair/lotr2/commit/2174e1b68a874e3eab890b4a539719a5978af3c8))
* **trait:** add corrosive poison ([889a2e5](https://github.com/landoftherair/lotr2/commit/889a2e5306861906c7dacc969a24dd655203b8ce))
* **trait:** add darkness widen ([d3fe6ba](https://github.com/landoftherair/lotr2/commit/d3fe6ba5365cb8ac4cc1d283d9f1eac4c229a3fd))
* **trait:** add degenerative venom ([40cbb8d](https://github.com/landoftherair/lotr2/commit/40cbb8d8cc976c84ee2259e054ee2d533c8174d0))
* **trait:** add dirge of cerberus ([441787c](https://github.com/landoftherair/lotr2/commit/441787c03c743cfded297cd3f724016a20a7b127))
* **trait:** add double thrust ([d4d76d2](https://github.com/landoftherair/lotr2/commit/d4d76d263f725a6d1701b2a14345ad5f81114aa8))
* **trait:** add enhanced applications ([65c0d76](https://github.com/landoftherair/lotr2/commit/65c0d761b7fffdbaf91aa8c32d65e76f687e2559))
* **trait:** add gentle step ([cef346f](https://github.com/landoftherair/lotr2/commit/cef346fa89b7e9611f6b9e90f183b195b7da9505))
* **trait:** add improved rapidpunch ([e76a9bc](https://github.com/landoftherair/lotr2/commit/e76a9bc5d8deb49d3f3f8f0ff29dc19684c87ef7))
* **trait:** add lockpick specialty ([26a81b1](https://github.com/landoftherair/lotr2/commit/26a81b1b0e76a0925ef92e4d97c3757f04ac1beb))
* **trait:** add martial acuity ([4fc7a9c](https://github.com/landoftherair/lotr2/commit/4fc7a9c5b7e54f81897defd9aa211892321654a1))
* **trait:** add martial agility ([c3be75d](https://github.com/landoftherair/lotr2/commit/c3be75de181f8a10225f7a20ce276405b55bd47a))
* **trait:** add multifocus and multitarget ([a427332](https://github.com/landoftherair/lotr2/commit/a4273323af0a78a95a715c8453f9b658c233a214))
* **trait:** add offensive encore, rework songs to be outgoing, add sonic damage ([b1bdacd](https://github.com/landoftherair/lotr2/commit/b1bdacd4fe7dd416f67922ee36f786140eba3114))
* **trait:** add philosophers stone ([7c1bf68](https://github.com/landoftherair/lotr2/commit/7c1bf6860185107a8aa7f3968cfc70ea566486c8))
* **trait:** add punchkick ([3d87132](https://github.com/landoftherair/lotr2/commit/3d871327a65f161ba6e02ac154c573e208ad5b90))
* **trait:** add reflective coating ([412a631](https://github.com/landoftherair/lotr2/commit/412a6318899168f3edb836f1203b5a34fa9c98aa))
* **trait:** add reusable traps ([db101cf](https://github.com/landoftherair/lotr2/commit/db101cf18b90137efe43cdd862808c9a522731eb))
* **trait:** add shadow daggers ([d8844dc](https://github.com/landoftherair/lotr2/commit/d8844dc726bc334e82cc9a40ae6e6c850c10109f))
* **trait:** add shadow daggers ([593935b](https://github.com/landoftherair/lotr2/commit/593935b9d6c8ad760c2ff0b40affe27e4d235ab0))
* **trait:** add shadow sheath ([9bbc241](https://github.com/landoftherair/lotr2/commit/9bbc2418b294c631bb839eebf26d3eb714674355))
* **trait:** add shadowsong ([468956e](https://github.com/landoftherair/lotr2/commit/468956e4f8ae2125115b977105499c9cf6e8227a))
* **trait:** add strong shots ([9240b68](https://github.com/landoftherair/lotr2/commit/9240b68183f7a6a3029c3bb8bfc5b9f7f53c3282))
* **trait:** add strong sweep ([c00a56d](https://github.com/landoftherair/lotr2/commit/c00a56d9084de38c2f87293fac607f2f042f7e88))
* **trait:** add stronger traps ([c75359b](https://github.com/landoftherair/lotr2/commit/c75359b43420f093f89549a6062e0a448e734a1f))
* **trait:** add stunning fist ([100531d](https://github.com/landoftherair/lotr2/commit/100531d8892c39c13218f202f222d69b812f0ea1))
* **trait:** add thrown traps ([29db5ab](https://github.com/landoftherair/lotr2/commit/29db5ab0e790fbd655f23d7bc263b2e31d56b2a9))
* **trait:** add triple shot ([4febea9](https://github.com/landoftherair/lotr2/commit/4febea9917d895bfef06901a4d655483ae325ded))
* **trait:** add unarmored savant ([09bd2d2](https://github.com/landoftherair/lotr2/commit/09bd2d2f7d41a6722f2674f08c9c5bb5b29f068b))
* **trait:** add wider traps ([f77dd82](https://github.com/landoftherair/lotr2/commit/f77dd826298ecf550f6f351c6f2c51c3c1bcda30))
* **ui:** add option to auto join game with last character slot played; ([36d9c9e](https://github.com/landoftherair/lotr2/commit/36d9c9eb4a8b61030c1918ba2edef776fac23c52))
* **ui:** can assess items at a merchant ([7c148dd](https://github.com/landoftherair/lotr2/commit/7c148dd50128627be42f2ed9021c3f19642c5d38))



## [1.12.4](https://github.com/landoftherair/lotr2/compare/v1.12.3...v1.12.4) (2021-04-16)


### Bug Fixes

* **alchemist:** fix alchemist not checking item names for combine ([074c1b2](https://github.com/landoftherair/lotr2/commit/074c1b226ce5f2278cdc7711ed7718f1a88f8db7))
* **core:** crash fix ([c4dcd29](https://github.com/landoftherair/lotr2/commit/c4dcd292494ea46fc56c0974a33f29e264620199))
* **core:** fix some small crash bugs ([69c6f32](https://github.com/landoftherair/lotr2/commit/69c6f3253f95531b16214a7b9a888b73ae3bf408))
* **core:** register should block usernames with non-alphanumeric characters ([a51b739](https://github.com/landoftherair/lotr2/commit/a51b7397a3267f1cc4ce7897f75c1c7cae12917e))
* **spell:** boost should stun self ([5be650b](https://github.com/landoftherair/lotr2/commit/5be650bfecfd85c4ef52e98cc7d20b63e9b9a070))
* **spell:** conjure spells can only target self ([6e95f08](https://github.com/landoftherair/lotr2/commit/6e95f089bacbe7fc7d7336f6859e233319bf6f59))
* **spell:** conjure sword/shield should work correctly for npcs ([7a79fb1](https://github.com/landoftherair/lotr2/commit/7a79fb1759d129cf6d8d9866b1db6a881d83a490))
* **ui:** add GtK ([a80335c](https://github.com/landoftherair/lotr2/commit/a80335c91e3787b6b73c7a590d27db4a26d4c0ed))
* **ui:** teleport memorize doesnt send stun for some reason, but client shouldnt get errors for it ([0c44abb](https://github.com/landoftherair/lotr2/commit/0c44abb7f38923960fb7bae8e52e7cea6c5f686f))


### Features

* **core:** add helper to roll a trait level value ([2f44b9e](https://github.com/landoftherair/lotr2/commit/2f44b9ee661a0fbfcc663c0d179688efad5a0f3d))
* **core:** spells can now ignore recently if desired, as well as disable apply/unapply messages (useful for stun) ([c0079b8](https://github.com/landoftherair/lotr2/commit/c0079b8a92c296ca4744997e7c10f866182a3e83))
* **spell:** add boost ([886e9d2](https://github.com/landoftherair/lotr2/commit/886e9d265f692e93cd801713c995c53dcb72194e))
* **spell:** add glacier and fire stance ([9585e2e](https://github.com/landoftherair/lotr2/commit/9585e2e5933697310a470a3a8d5b887daf5518a6))
* **spell:** add mocking shout ([37e2bb7](https://github.com/landoftherair/lotr2/commit/37e2bb7d640eca4e92c3fc78ca7276be2171d1f3))
* **spell:** add parrystance/ragestance ([48f3a29](https://github.com/landoftherair/lotr2/commit/48f3a2968341a107be76ee2b3631bb4c05d66fd0))
* **spell:** add provoke ([e509623](https://github.com/landoftherair/lotr2/commit/e50962387eeb7867b1502037f63aac593d207923))
* **trait:** add boosted boost ([e338616](https://github.com/landoftherair/lotr2/commit/e3386167c640d73e8db68d6acdaaced266ca36cd))
* **trait:** add glowing weapon ([0d041c6](https://github.com/landoftherair/lotr2/commit/0d041c61dd148b2c167a5233e353f2568bdc3ac0))
* **trait:** add offhand finesse ([375103f](https://github.com/landoftherair/lotr2/commit/375103f1b1664262c9cf91caafaffa7bdf302c02))
* **trait:** add riposte ([1901566](https://github.com/landoftherair/lotr2/commit/19015669e416b1e3bc5eaa1bad7ff03a35784f8d))
* **trait:** add shieldbearer ([8de73b7](https://github.com/landoftherair/lotr2/commit/8de73b7ab77ff04361623823d6a25c7c1107c2d5))
* **trait:** add sterling armor ([d4f007d](https://github.com/landoftherair/lotr2/commit/d4f007dcb2938cd2fd5b2a7a6b3b5b0361ec3a27))
* **trait:** add strong mind ([0a6dc59](https://github.com/landoftherair/lotr2/commit/0a6dc59bd2403c27b46065fa18c97838a7cbd6a9))
* **trait:** add vicious assault ([1f9aef7](https://github.com/landoftherair/lotr2/commit/1f9aef78261f77823342d2a37ab59988cd75e75c))



## [1.12.3](https://github.com/landoftherair/lotr2/compare/v1.12.2...v1.12.3) (2021-04-09)


### Bug Fixes

* **char:** do not allow spells from traits to be overwritten by non-trait sources ([04ed8c0](https://github.com/landoftherair/lotr2/commit/04ed8c04315c4c4298252af85cadf0863f7a08db))
* **combat:** 0 damage messages will now come in correctly from all sources ([f967740](https://github.com/landoftherair/lotr2/commit/f9677406e4f6abd2f39c96cbb91b7988d80b571c))
* **core:** characters with the same name will not crash the game ([652d24a](https://github.com/landoftherair/lotr2/commit/652d24af72115bde124be3871408f87046c9ac36))
* **crash:** healer trainer restoring a character could sometimes cause a crash ([203a0c4](https://github.com/landoftherair/lotr2/commit/203a0c47912fb533977ea100fcad790b170cccf5))
* **crash:** stealth check somehow triggers with an empty character ([aaa610e](https://github.com/landoftherair/lotr2/commit/aaa610e21ec2c033106e12b367623c902387b43e))
* **npc:** identify npc always has a high tier set unless the npc says otherwise ([aa9439d](https://github.com/landoftherair/lotr2/commit/aa9439d3a9b73a94b30e8c7dea58b2527355b144))
* **party:** aoe attacks will no longer hit party members ([5a4d344](https://github.com/landoftherair/lotr2/commit/5a4d344443b852d17827f3c0ab044d6d80236309))
* **party:** when joining a party, your agro with party members is cleared ([6f1ea6a](https://github.com/landoftherair/lotr2/commit/6f1ea6a4b43c5f33a7d0873f7f453fa0e89ec6d4))
* **spell:** aoe spells should now target correctly; enemies and players are always hostile to each other by default ([9a34b45](https://github.com/landoftherair/lotr2/commit/9a34b455a214e6c89c472a2322bf0c90c55e908c))
* **spell:** conjured sword should start at tier 1 ([b5e0eef](https://github.com/landoftherair/lotr2/commit/b5e0eef9c48accaa97318ea53237195a09a2ac5d))
* **spell:** findfamiliar spells should scale off different stats ([b87d6b1](https://github.com/landoftherair/lotr2/commit/b87d6b19cbf7c6730e1dadc0eebac512a8525ebf))
* **spell:** plague should only spread to targets without it ([7275c5a](https://github.com/landoftherair/lotr2/commit/7275c5aa0d3093186380041a4c80f62fdef66c5d))
* **spell:** push should moveWithPathfinding to do a visual update ([9272c94](https://github.com/landoftherair/lotr2/commit/9272c94cd97f0635c3d64ba0d4123cc3220da203))
* **ui:** all messages should be the most important ([b3714df](https://github.com/landoftherair/lotr2/commit/b3714df3092183c10e4e0448e69048ad0bee5745))
* **ui:** can no longer cast disabled spells ([242575e](https://github.com/landoftherair/lotr2/commit/242575e7d576d04e32b27864c137d227666bfdbd))
* **ui:** creating a character will now properly set the entry in the macro menu ([16be770](https://github.com/landoftherair/lotr2/commit/16be7708ea419cae1bdf31c4639ee9672915c412))
* **ui:** disable text select on trait window ([363070a](https://github.com/landoftherair/lotr2/commit/363070aaf1fb05b1ef63399952ee371d0ea764be))
* **ui:** fix trait window again to have static height traits ([e74220f](https://github.com/landoftherair/lotr2/commit/e74220f4f6aad4d580374c55b40b4e9685aa2fa1))
* **ui:** leave button wasnt visible to anyone but party leader ([dd66c8d](https://github.com/landoftherair/lotr2/commit/dd66c8d227f93a336d7ad4cd0b20cdb10d0940ea))
* **ui:** no more above/below text for char cards ([cb829d4](https://github.com/landoftherair/lotr2/commit/cb829d4f45d3f92e96a7f3d99ac19770983e8db9))
* **ui:** npc chatter window should _only_ be for npc chatter ([9c9af67](https://github.com/landoftherair/lotr2/commit/9c9af674f02af5c4834f0a774579babb201a6f25))
* **ui:** resize trait window to accomodate bottom row ([e7be0cf](https://github.com/landoftherair/lotr2/commit/e7be0cfac96d10c8d07e80bf794bc2b00b2bc728))
* **ui:** trait window needs to be a bit bigger ([43e6480](https://github.com/landoftherair/lotr2/commit/43e648041adfe14999342fe018a998b360cff250))


### Features

* **core:** add spell reflect stat ([8ce5219](https://github.com/landoftherair/lotr2/commit/8ce5219a6943e5f5caa1ee47bf2589005b043270))
* **core:** outgoing effects will be handled post-damage ([9975141](https://github.com/landoftherair/lotr2/commit/9975141e224476bfe275c73bee871418f1dcc5d9))
* **core:** some spells cannot be reflected ([481b81a](https://github.com/landoftherair/lotr2/commit/481b81a9b74629211b7ed40d0c191ef7b33ff9ee))
* **core:** upgrade effect creation to handle removable of similar effects ([8c8975c](https://github.com/landoftherair/lotr2/commit/8c8975c06ae125910b180b921cbbe260dba449c1))
* **npc:** npcs can now cast spells on friendlies ([a9d4df2](https://github.com/landoftherair/lotr2/commit/a9d4df2cc9403cce5628d502d9534f638434eb22))
* **spell:** add antipode ([5354022](https://github.com/landoftherair/lotr2/commit/5354022ee2464d26c72cfbeb706ae9da8dad5577))
* **spell:** add augury ([8103a01](https://github.com/landoftherair/lotr2/commit/8103a012d356ff6ad0c70629bd9f929214f8b230))
* **spell:** add autoheal ([a219078](https://github.com/landoftherair/lotr2/commit/a2190789bf5fe6ad9d03a5b03b9695e64a9e916b))
* **spell:** add conjure sword/shield ([441abf0](https://github.com/landoftherair/lotr2/commit/441abf0c702c6b0e75bb1a84f7f3a5de6a7c2d6a))
* **spell:** add energywave; fix aoe targetting for spell meta ([402d5c5](https://github.com/landoftherair/lotr2/commit/402d5c5129ec7eafce2274c521fea7262c06dd1e))
* **spell:** add findfamiliar, 9 familiars, traits for mage/healer ([42a4abf](https://github.com/landoftherair/lotr2/commit/42a4abf42dfac0b0640836fd2671dfd977670978))
* **spell:** add firemist/icemist (no vfx) ([b80ee00](https://github.com/landoftherair/lotr2/commit/b80ee002da84fd0c2e81d0ad2f2653b39720dfb1))
* **spell:** add firethorns and frostspikes ([8bd9087](https://github.com/landoftherair/lotr2/commit/8bd9087524a4bd4529f0f84ebfb7cfedb9cc4845))
* **spell:** add imbue frost, flame, energy ([7a0b5a2](https://github.com/landoftherair/lotr2/commit/7a0b5a28b7f0305ed8c40c353e9d78c60a729e6d))
* **spell:** add invisibility. truesight update to see invis ([9c21aa7](https://github.com/landoftherair/lotr2/commit/9c21aa79258a5119c89bd997e721742258f10e4d))
* **spell:** add magic mirror ([2e5e8bb](https://github.com/landoftherair/lotr2/commit/2e5e8bb5826486c2387d5ea8b083f1d4074e2d5f))
* **spell:** add plague ([fb68675](https://github.com/landoftherair/lotr2/commit/fb686758005e744faba45c70a73a17dca1aa8445))
* **spell:** add rift slash ([02fafcc](https://github.com/landoftherair/lotr2/commit/02fafcca8b3cc0f23c1343d7273cbd7b245071e5))
* **spell:** add teleport, massteleport, teleport trait, memorize, forget ([e25347c](https://github.com/landoftherair/lotr2/commit/e25347c539b91360b2bac455123d8d3f436edc7e))
* **spell:** allow for aoe widening traits; add energywavewiden ([13eec35](https://github.com/landoftherair/lotr2/commit/13eec3534a0e6e5f8253adf6aa0420281dc1136f))
* **spell:** begin supporting generic location targetting for aoe spells (leads into directional casting down the line) ([f32232e](https://github.com/landoftherair/lotr2/commit/f32232e72c6bdd5b2b66ae101747a69b03d1eefa))
* **spell:** conjure sword will fill left hand if empty ([7c43f0d](https://github.com/landoftherair/lotr2/commit/7c43f0de532b537a74ec7c970363486526d6e6cf))
* **stat:** add physical and magical damage reflect stats ([cb36017](https://github.com/landoftherair/lotr2/commit/cb3601770be84d606235f14bd1ce8394eb27cf22))
* **trait:** add asperslash and drainslash ([af03fe9](https://github.com/landoftherair/lotr2/commit/af03fe976ce82084422f3c656a2bb619ee6bc8b4))
* **trait:** add blinding light ([44469b3](https://github.com/landoftherair/lotr2/commit/44469b3405e529f82ba7f76d388c2f62b451a84c))
* **trait:** add bouncing missiles ([f04de75](https://github.com/landoftherair/lotr2/commit/f04de75188dd6fbaefc3258f29a195581246f009))
* **trait:** add concussive bolt ([8965bb7](https://github.com/landoftherair/lotr2/commit/8965bb731542b45577c30d6d5f6d06a39f6fccab))
* **trait:** add contagious plague ([d1decb6](https://github.com/landoftherair/lotr2/commit/d1decb667f8bb01b8a1cb34201305072f380c4a5))
* **trait:** add dazing outlook, irresistible stun ([e520fab](https://github.com/landoftherair/lotr2/commit/e520fabedc1f560ac6bf88aa97257833238c78c8))
* **trait:** add debilitating disease ([c128bde](https://github.com/landoftherair/lotr2/commit/c128bdef0ce31bba69a0fcdb56708021ff5783fe))
* **trait:** add effective supporter ([1fdcc12](https://github.com/landoftherair/lotr2/commit/1fdcc1291e1916b60329a9e847697e74edd65b20))
* **trait:** add forged fire and chilled core ([59709e7](https://github.com/landoftherair/lotr2/commit/59709e73280bc152d561b75c8705faf2a6690b2a))
* **trait:** add lighten armor ([815e0bd](https://github.com/landoftherair/lotr2/commit/815e0bdcf004d1755d8153f86cc07b98015a7e1e))
* **trait:** add missile barrage; add ability for spells to attack multiple times ([ffaa05d](https://github.com/landoftherair/lotr2/commit/ffaa05d7759651eba6edbf6863236e423bf098fe))
* **trait:** implement roots ([a89a26d](https://github.com/landoftherair/lotr2/commit/a89a26daf85104da67913c4e2659f3eac58c36ce))
* **ui:** update menu to have a more indicative design of it being a menu, and cursor pointer on the chip lists ([8c29168](https://github.com/landoftherair/lotr2/commit/8c2916873fc9ec9eab126fa4ed0350b495829323))
* **ui:** vfx can be sent to the client and displayed on the map ([5c17c98](https://github.com/landoftherair/lotr2/commit/5c17c98eec00c5b9b885ab535bfa69de458d35e3))



## [1.12.2](https://github.com/landoftherair/lotr2/compare/v1.12.1...v1.12.2) (2021-04-02)


### Bug Fixes

* **charge:** charge now requires actual weapons ([1943d6f](https://github.com/landoftherair/lotr2/commit/1943d6fdbaf47930e0d34072716aa88742f2b7e9))
* **core:** effects/_hash will properly update so client side can perform better ([bbc7799](https://github.com/landoftherair/lotr2/commit/bbc779991ef167bdde59bc0c35bf126e2f1ff865))
* **effect:** chill debuff will now work correctly ([9590651](https://github.com/landoftherair/lotr2/commit/959065160a1540866309eab27676f79097a0c298))
* **lobby:** sort by username case insensitive ([2bbd247](https://github.com/landoftherair/lotr2/commit/2bbd2471d3466eafb932b249767fa5ae47064854))
* **quest:** quests that seek the same enemy kill should not fight for that npc, you should get credit for both simultaneously ([41cc9d7](https://github.com/landoftherair/lotr2/commit/41cc9d72ec2a921c6c65ec24a1e97a09b3c9d4c1))
* **skill:** can gain thief skill if hidden while spellcasting ([8b6894e](https://github.com/landoftherair/lotr2/commit/8b6894ee6277ea7346ea4750f519a0c6be758077))
* **spell:** magic resist spells work again ([74e3e09](https://github.com/landoftherair/lotr2/commit/74e3e09a2ebb81f652a6ff8e3e24660df34cf960))
* **spell:** make resist traits use internal levelvalue instead of manual modifiers ([10e4590](https://github.com/landoftherair/lotr2/commit/10e4590700eb45f691a8ea1e120627b1c659d862))
* **spell:** use the aoe radius defined in the data instead of hardcoded ([95ca5dc](https://github.com/landoftherair/lotr2/commit/95ca5dcf63600d4b2fb41536396c85238895551d))
* **trainer:** all trainers can now train thievery skill ([c7e5f57](https://github.com/landoftherair/lotr2/commit/c7e5f571705c05fb269e7882932eb771336bb801))
* **trait:** buying traits or looking at trait window with an item that boosted a trait would not allow you to buy that trait in some cases. also, it didnt acknowledge that the number was boosted ([840b849](https://github.com/landoftherair/lotr2/commit/840b84940778cb09944008a9bba32ca1bbc5ea5f))
* **ui:** map should render air tiles on terrain level and strip them out of wall level ([b4f01a4](https://github.com/landoftherair/lotr2/commit/b4f01a43381f6b938877392e99f3871d2f5b8bfc))


### Features

* **spell:** add antidote ([1519895](https://github.com/landoftherair/lotr2/commit/1519895b9fadf6010d9e798af4d17fe00fdcf146))
* **spell:** add buildup heat/chill ([097de75](https://github.com/landoftherair/lotr2/commit/097de75903686cebc64b78076a464a22fd73aa5c))
* **spell:** add darkness/light/darkvision ([2ec593c](https://github.com/landoftherair/lotr2/commit/2ec593c084d23b63dd38e0a5e2069898013c3752))
* **spell:** add dispel and imbue frost (stub, not complete) ([7ef4b36](https://github.com/landoftherair/lotr2/commit/7ef4b3690f590162171483c384312a5d824268be))
* **spell:** add fleet of foot ([e33e7db](https://github.com/landoftherair/lotr2/commit/e33e7dbf68c1c30896d58ea852ac3f4f7e8417a0))
* **spell:** add holyaura ([e149797](https://github.com/landoftherair/lotr2/commit/e149797557f30594a225e146cc70832481c8ad57))
* **spell:** add holyfire ([0aa068e](https://github.com/landoftherair/lotr2/commit/0aa068eccdf8d64a08dde1798cf3dfacaecca08c))
* **spell:** add powerword barfire/barfrost ([c6a0a0e](https://github.com/landoftherair/lotr2/commit/c6a0a0e69281087bfb75f48d7e9d8568ca8fe5a7))
* **spell:** add powerword barnecro; fix powerwords to work in a better way internally ([945df10](https://github.com/landoftherair/lotr2/commit/945df106dfc2e0df74f9cfca84a64f799a98d457))
* **spell:** add powerword heal ([65a8caa](https://github.com/landoftherair/lotr2/commit/65a8caaa2596a3fbd9e5f68a0445399056102a0d))
* **spell:** add push ([f407150](https://github.com/landoftherair/lotr2/commit/f407150f9eeb12e44e0ab7b3178e4b18edad1e2d))
* **spell:** add revive ([8beca90](https://github.com/landoftherair/lotr2/commit/8beca9091b60e78ef99b88b7f8a32d04ebbdbfbc))
* **spell:** add vision/blind ([fd78e2f](https://github.com/landoftherair/lotr2/commit/fd78e2f330cad4d9fbacb8db647469e0791d98f9))
* **spell:** add vitalessence ([8f8970c](https://github.com/landoftherair/lotr2/commit/8f8970c9d43ade55b4a440bf843e34c8ed9ddced))
* **spell:** spells can now be resisted ([192135e](https://github.com/landoftherair/lotr2/commit/192135e73184ad5874095762a53cacc8e8bb9a37))
* **stat:** add spell critical % stat ([7335825](https://github.com/landoftherair/lotr2/commit/7335825dc1c0c85b81e508a35f9c5f852b29f4ef))
* **trait:** add internal fortitude ([10f30c1](https://github.com/landoftherair/lotr2/commit/10f30c1be41c37bf029b2bfbfcf81ce8bedc1c7e))
* **trait:** add necrotic ward ([00eeba8](https://github.com/landoftherair/lotr2/commit/00eeba8b2acdf401c505ae55c1689d86d35a7ef6))
* **trait:** add thermal barrier ([d5bf133](https://github.com/landoftherair/lotr2/commit/d5bf133376034713e863cd0e6c9fe2c877dfa464))
* **trait:** totem and wand specialty ([b6123db](https://github.com/landoftherair/lotr2/commit/b6123db052faab3fccdd72abf6292f2905f7b8f3))



## [1.12.1](https://github.com/landoftherair/lotr2/compare/v1.12.0...v1.12.1) (2021-03-26)


### Bug Fixes

* **core:** check for player before doing a ground update ([b0d692a](https://github.com/landoftherair/lotr2/commit/b0d692af11301cef80d8d71cd148c064fe02cd97))
* **core:** dont halt on effect not found, just log and dont add it ([997eac4](https://github.com/landoftherair/lotr2/commit/997eac4957faa50622d18a777871752750da1c1a))
* **core:** fix npcs with attributes causing a break when they died ([1bd6030](https://github.com/landoftherair/lotr2/commit/1bd603093b6936d9c41fb7263e64b0d7082d5782))
* **core:** properly migrate material storage for players ([e58a08e](https://github.com/landoftherair/lotr2/commit/e58a08ec5ef8bd8565e8782354a6d4eb4625e840))
* **effect:** mood would force stat recalculation too often ([0b2d9b7](https://github.com/landoftherair/lotr2/commit/0b2d9b7b3a0a44aa1ce4c821e56c91e70c8954c7))
* **effects:** effects should now correctly clear on death ([0aa72c5](https://github.com/landoftherair/lotr2/commit/0aa72c59f65bf9d0c2bab5f9d610a82217ae4541))
* **locker:** can no longer attempt to withdraw items you don't have from material storage ([e5fd756](https://github.com/landoftherair/lotr2/commit/e5fd756bcb52c5f4e84fb48d72232cc4c84bc00c))
* **npc:** green npcs did not properly have an xpGive set for when they died ([b441d11](https://github.com/landoftherair/lotr2/commit/b441d114421c203ed791d63015b9c4147c748c52))
* **npc:** npcs have skill on kill set correctly ([1413d12](https://github.com/landoftherair/lotr2/commit/1413d1248edb0433abe8d2fb30e54e3c287016b6))
* **register:** registration process would not work due to premium changes ([bbf58d1](https://github.com/landoftherair/lotr2/commit/bbf58d18101f97128a661d72d055cb60bef81797))
* **trait:** you only get 1 trait point per level now ([9e7b577](https://github.com/landoftherair/lotr2/commit/9e7b577078428e018e4c69cad970dff74a2fcb25))


### Features

* **cmd:** add charge, anyone can buy charge ([c62e1c6](https://github.com/landoftherair/lotr2/commit/c62e1c6459df8b9fa544218c33df41156f92351f))
* **core:** fix reboot routes to make more sense ([eda5459](https://github.com/landoftherair/lotr2/commit/eda5459a32993c6d8efd1ac2cd331e9b19b7c6d7))
* **spell:** add Aid ([997beac](https://github.com/landoftherair/lotr2/commit/997beace35885d9c8aca63dabea1bb31a2337eca))
* **spell:** add barnecro, barfrost, barfire, barwater ([e03c68c](https://github.com/landoftherair/lotr2/commit/e03c68c226671fded82e13cf021a54bdeaa503a3))
* **spell:** add combust/hail ([ad4bf5c](https://github.com/landoftherair/lotr2/commit/ad4bf5ccd78de266b1602674e7f37c1e1eff9a85))
* **spell:** add conjure healing ([cb4982d](https://github.com/landoftherair/lotr2/commit/cb4982d94af3829bdc13f6b916f07f38b3bdeead))
* **spell:** add daze ([3c5bae4](https://github.com/landoftherair/lotr2/commit/3c5bae43857f5c60600844dfb00b365604c3432c))
* **spell:** add disease ([c83e7d5](https://github.com/landoftherair/lotr2/commit/c83e7d56edaa39a21f451ac062b289a8197051c8))
* **spell:** add eagleeye ([149ba3e](https://github.com/landoftherair/lotr2/commit/149ba3e9d2189877a27dc5a07da296f2e9ce70ac))
* **spell:** add haste, protection, absorption ([262e567](https://github.com/landoftherair/lotr2/commit/262e5678c50bb45e0752c4ccb2eda55a32293d65))
* **spell:** add regen ([5f76f76](https://github.com/landoftherair/lotr2/commit/5f76f7643af07ceca21396a929c7798740d212b0))
* **spell:** add secondwind ([a403d8c](https://github.com/landoftherair/lotr2/commit/a403d8c932c0ad0f51227390ed2231406f8e77f3))
* **spell:** add snare ([dbdb86d](https://github.com/landoftherair/lotr2/commit/dbdb86d5fe835152398ca624e80bfdd9358a0d8e))
* **spell:** add succor spell ([9da6887](https://github.com/landoftherair/lotr2/commit/9da6887c85dbabfae308b7911a71259e9e334f2b))
* **spell:** add wellspring ([445a0f1](https://github.com/landoftherair/lotr2/commit/445a0f17f0b2ae9f351e883b839ce3a5dde80e02))
* **spell:** spells can now arbitrarily give bonus agro (useful for debuffs) ([ea6b9f7](https://github.com/landoftherair/lotr2/commit/ea6b9f79e405e2328ffc2d5015a00131908d98ac))



# [1.12.0](https://github.com/landoftherair/lotr2/compare/v1.11.0...v1.12.0) (2021-03-19)


### Bug Fixes

* **bottles:** useonly bottles would break because there is no effect list for useonly ([0761ec1](https://github.com/landoftherair/lotr2/commit/0761ec1fc297a4c452d10343e73faeebde2bcfe5))
* **ground:** can no longer save corpses in the DB ([dec9d10](https://github.com/landoftherair/lotr2/commit/dec9d10d6c68d98ce06ac39bb3bf8497e31fada9))
* **locker:** fix auto close on locker ([23bd963](https://github.com/landoftherair/lotr2/commit/23bd9635f80ba670c271bb82d195108e213b0f0c))
* **locker:** lockers should not nest two layers deep for no reason ([049a3b6](https://github.com/landoftherair/lotr2/commit/049a3b665825d5484dc386fa7d4aae8cf84d402b))
* **map:** fix spring water tiles not swimming properly ([60f043f](https://github.com/landoftherair/lotr2/commit/60f043f309692f887fa9d69390f524ef3cca60f4))
* **map:** render different layers correctly when crossing file boundaries ([6d1ea09](https://github.com/landoftherair/lotr2/commit/6d1ea0905bddbed39b1de5b9c0c9d3b0bcda4d68))
* **premium:** premium tier should be correctly set for gm/tester accounts on player login ([da1aae2](https://github.com/landoftherair/lotr2/commit/da1aae223f2f24b70dee2c622fae6cec1996590e))
* **ui:** ground item stacking would incorrectly report number of items if they were the same item but a different count ([e9eba0c](https://github.com/landoftherair/lotr2/commit/e9eba0c3a957d56f807a85489e09587de84e485e))
* **ui:** hide quick/codex by default ([5d31b76](https://github.com/landoftherair/lotr2/commit/5d31b76eb26970033917a5e4d5c88bd950cff7d4))
* **ui:** make char selector same height as lobby ([31a6eb2](https://github.com/landoftherair/lotr2/commit/31a6eb2a7621f192c63455d68aa3090fb0338c0b))


### Features

* **door:** doors can now require quest completion or progress to pass ([5ec56f8](https://github.com/landoftherair/lotr2/commit/5ec56f861789abb6f5b8c6f19c2df317d958c6da))
* **gear:** force save gear that is stripped off always ([61475e8](https://github.com/landoftherair/lotr2/commit/61475e8a1b380260f3b8605d5676d67c2549935e))
* **identify:** add sense1, sense2, and thief1 to identify ([bf79f7e](https://github.com/landoftherair/lotr2/commit/bf79f7e0f1c1c67257f830a9846e117f69e7e6a9))
* **instances:** instanced maps. treasure chests. crazed saraxa. ([126f710](https://github.com/landoftherair/lotr2/commit/126f71036f5a210903df7178fff090c68cbd0121))
* **luk:** luk now rolls 1..luk as a bonus instead of just rolling straight +luk for everything ([0a91574](https://github.com/landoftherair/lotr2/commit/0a915744acad0c90568c3a07739e3ad2f4ab82f3))
* **npc:** add hall of heroes npcs correctly ([41cd397](https://github.com/landoftherair/lotr2/commit/41cd397c8975a653c1046d1dfb08e55ef1c029f7))
* **npc:** mood attribute works ([45180b2](https://github.com/landoftherair/lotr2/commit/45180b20b552835f564e97309b9ee1843bad81db))
* **npc:** npcs can now have attributes again ([136601e](https://github.com/landoftherair/lotr2/commit/136601e91b953923fb6213ef7bd78268019091d7))
* **parties:** add parties ([b7399e0](https://github.com/landoftherair/lotr2/commit/b7399e00e51c418691b3dbe43902a0e0fb186d94))
* **premium:** add premium. all perks work, but cosmetics cannot be retrieved yet ([470abd8](https://github.com/landoftherair/lotr2/commit/470abd8ba7f4804635e9e7b51b8aae3e2492bb20))
* **resources:** resources now take the correct amount of physical damage and deal condition damage appropriately ([5728aff](https://github.com/landoftherair/lotr2/commit/5728aff2bfc3aebb73ee360b35630b6f756796ec))
* **showstats:** show stats command now offers 'all' again ([20c7949](https://github.com/landoftherair/lotr2/commit/20c7949eb3467bfe2651d50cfeec6b3cb02d2c7a))
* **spell:** add truesight ([cdce5e1](https://github.com/landoftherair/lotr2/commit/cdce5e1295e089dcb13fffd49876fd8b1e4b90de))
* **statistics:** track name and class and xp and level ([308d13d](https://github.com/landoftherair/lotr2/commit/308d13d7c3a6232f35f1121c7ded3b23e7ff0dbe))
* **ui:** add quick ui w/ left,right,coin,potion slots ([6077b70](https://github.com/landoftherair/lotr2/commit/6077b709171ea95fb063cc8e72affef50c1fbf57)), closes [#29](https://github.com/landoftherair/lotr2/issues/29)
* **ui:** add tooltips to all small buttons on the ui bars ([9c6d65e](https://github.com/landoftherair/lotr2/commit/9c6d65e5b7de4cca308b3765d48ae903714bbc0e))
* **ui:** can now auto exec commands on join game ([aa952b9](https://github.com/landoftherair/lotr2/commit/aa952b9c1a073d47a5759e3ce604e3ee5fdf1d75))
* **ui:** show current holiday on popup if there is one going on ([4082b89](https://github.com/landoftherair/lotr2/commit/4082b895a92380bdf394682d92b5f19d99b3be11))



# [1.11.0](https://github.com/landoftherair/lotr2/compare/v1.10.3...v1.11.0) (2021-03-12)


### Bug Fixes

* **break:** can only break items you own ([3607cbe](https://github.com/landoftherair/lotr2/commit/3607cbe2c8dd75648f59cb4724aac525ec209ea5))
* **combat:** remove ooc regen (for now) ([7f48c6d](https://github.com/landoftherair/lotr2/commit/7f48c6d0fe214e306212b48071e7f21c07e9ba97))
* **locker:** lockers would not show correctly if you had never visited the current one before ([e9f4437](https://github.com/landoftherair/lotr2/commit/e9f443771e2b54a85299e81f78c4d7d973f74773))
* **macro:** ignore auto attack macros would still fire in some weird situations ([8c0fe57](https://github.com/landoftherair/lotr2/commit/8c0fe5744824e842131d5317236629c52ef80c70))
* **macro:** macros would not immediately show up in selector after creation ([b0e270a](https://github.com/landoftherair/lotr2/commit/b0e270a26aae4a2a070bc0ad2c31421a1cfedf67))
* **spell:** poison gives xp on kill, flags hostiles correctly as a dot ([14f80f7](https://github.com/landoftherair/lotr2/commit/14f80f742bfb435ceb120a6d4117e67cdbc6f934))
* **spell:** poison should do poison damage, not necrotic ([783da3d](https://github.com/landoftherair/lotr2/commit/783da3da2151bbfa9888ce4e82b31cc4513b22d5))
* **spell:** spells no longer allow you to cast non-unique multiple times against the same target as the same caster. multiple unique casters will still stack ([105cf38](https://github.com/landoftherair/lotr2/commit/105cf38b0538707586bc36994b92316e916bbd83))
* **ui:** trainer would not let level ups happen ([3b09d5d](https://github.com/landoftherair/lotr2/commit/3b09d5d7c1bfbff90d75ed435f8c884a652e54ea))


### Features

* **character:** mages and healers now start with skill 1 of their respective caster skills ([2aca43f](https://github.com/landoftherair/lotr2/commit/2aca43f562c88a4dc260606cfab89a6197e35800))
* **combat:** luck now contributes minorly to ensuring crit hits ([17174f4](https://github.com/landoftherair/lotr2/commit/17174f41e91126dc459df525decfe0b5d5d8f8c0))
* **combat:** when out of combat, you will regen 25% hp/mp per tick ([e61b3bf](https://github.com/landoftherair/lotr2/commit/e61b3bff348178a0b26569bf174f0f44c4617742))
* **core:** gain 1 xp per kill if you surpass map cap so you have a better indicator of when to move on ([5c8eddb](https://github.com/landoftherair/lotr2/commit/5c8eddb4c8496a48c33864718a6705b7c3364fc5))
* **core:** kick and save all players when updating game automatically; add kick command to kick people ([e16a305](https://github.com/landoftherair/lotr2/commit/e16a3058f3426bfb4d47b12aafeb353b8a072a4b))
* **core:** reboot notifications go to discord. notification on complete update as well ([8a7611f](https://github.com/landoftherair/lotr2/commit/8a7611f483edaa170b76715c8cd3fe0c0add8055))
* **locker:** add lockers. still needs some testing, but should work alright ([0e88d35](https://github.com/landoftherair/lotr2/commit/0e88d35c019b1c0b4350ac030972597d56068357))
* **locker:** re-add material storage. add deposit all button. ([af375e3](https://github.com/landoftherair/lotr2/commit/af375e39ff39024dd12894659c67e7adc2c92099))
* **npc:** npcs now have subgroups that stop them from infighting even if they are Hostility.Always. Allegiance.Enemy will no longer prevent infighting. ([06d9968](https://github.com/landoftherair/lotr2/commit/06d9968811aa3957a3288a1ec6637b0541a5dba8))
* **npc:** npcs without a path or target will now move a max of 1 space at a time, to prevent them from being too unwieldy ([4c45ebe](https://github.com/landoftherair/lotr2/commit/4c45ebe670d8705f1ea8e55c3cee90d695e885a9))
* **runes:** rune scrolls come back in this exciting new feature. a codex slot opens up every 5 levels, and you can learn/reinscribe rune scrolls any time (except in combat). you cannot duplicate them anymore, but you can stack different tiers together. ([2cb427c](https://github.com/landoftherair/lotr2/commit/2cb427cc8709b8b95ae2b23f20c9d721e4db14ae))
* **trainer:** when skill training, you can only spend as much coin as would get you to the max skill level of the trainer ([30914c1](https://github.com/landoftherair/lotr2/commit/30914c110d9f3ac4f04ba0d3d9dd5a87dcc81c7a))
* **trainer:** when skill training, you now gain xp at a rate of 1/10th of the gold spent ([92b5ac3](https://github.com/landoftherair/lotr2/commit/92b5ac3977db08bb16b3f194ca6a7485c168ec24))



## [1.10.3](https://github.com/landoftherair/lotr2/compare/v1.10.2...v1.10.3) (2021-03-08)


### Bug Fixes

* **combat:** crit fail/success are now more detrimental/valuable ([6d14120](https://github.com/landoftherair/lotr2/commit/6d14120cfc2608d91557c975a220c78152ec41ef))
* **combat:** melee combat was significantly overhauled ([a42f13e](https://github.com/landoftherair/lotr2/commit/a42f13e475a8a529606786fba641af00e7afe674))
* **content:** move skill descs to content because it belongs there ([2536eea](https://github.com/landoftherair/lotr2/commit/2536eea37a52e97229fad4dd2d56482b9acf76a6))
* **core:** fix debug routes ([3f12434](https://github.com/landoftherair/lotr2/commit/3f124342aee8830e254de003b427cf0799cacc7d))
* **ui:** improve movement speed/general fast queue action speed ([1251acc](https://github.com/landoftherair/lotr2/commit/1251acc84db965031ae6c2ec508601a36d1f271c))
* **ui:** you dont see that person clears the queue of that person so it doesnt keep going ([50da094](https://github.com/landoftherair/lotr2/commit/50da0943a8015a277c2f6771b69e8fec66eb4ab3))


### Features

* **combat:** add small bonus damage per skill for weapons ([ad72a8b](https://github.com/landoftherair/lotr2/commit/ad72a8be43a7f0b4bc5e8f898eb62e39c57e0d66))
* **combat:** combat rebalance spells now add bonus damage rolls for spells. dd spells (afflict, mm, mb) affected for now ([4a66338](https://github.com/landoftherair/lotr2/commit/4a663380c5e7fcf271eb62daa5f2b7d05cdc8439))
* **thief:** add reveal command to break stealth ([b87f25b](https://github.com/landoftherair/lotr2/commit/b87f25bd905406387da492cd6d976c753b21f5ec))
* **trainer:** trainers will now let you train your skills by holding coins and asking them to train. training will consume gold at a 1:1 rate until you run out of training, and will double your skill gain while you have training ([0b4d408](https://github.com/landoftherair/lotr2/commit/0b4d408b461d92892f8573f7190ddd8f40362532))
* **ui:** can now right click another player to view their equipment ([62abbbf](https://github.com/landoftherair/lotr2/commit/62abbbfd06860e62c27cf0e9d6a01e8a6795d466))



## [1.10.2](https://github.com/landoftherair/lotr2/compare/v1.10.1...v1.10.2) (2021-03-05)


### Bug Fixes

* **chat:** announcements from system would erroneously be labeled from discord in some cases ([926dc13](https://github.com/landoftherair/lotr2/commit/926dc134865478e1829c6eba33f05364845e23b8))
* **creator:** char create will no longer close on a click outside or esc ([596c8b4](https://github.com/landoftherair/lotr2/commit/596c8b4444bc69936e59e483ba22bd18993b3469))
* **discord:** discord will no longer double post new joiners ([ccf6e6e](https://github.com/landoftherair/lotr2/commit/ccf6e6ef5fca9fcd8b234950db6d5d564703613d))


### Features

* **item:** items can be heavy again. all breastplates and fullplates are heavy. heavy items inflict encumber. thieves and mages can be encumbered. encumberance now affects stealth too ([450977d](https://github.com/landoftherair/lotr2/commit/450977d449e01004cece83bc13b0cf01556cfb47))
* **lobby:** character creator now shows stat deltas on class/allegiance & lets you pick a weapon spec from the start ([030c88e](https://github.com/landoftherair/lotr2/commit/030c88ea1d0f7bcf0987a4454a1594ef04e87350))
* **quests:** add daily quests ([bed67f9](https://github.com/landoftherair/lotr2/commit/bed67f912cb6b1e23427a6a05a0f8970d80d8125))
* **ui:** new drag/drop/multiselect capabilities - ctrl click equipment, sack, belt to select stuff ([8712cb5](https://github.com/landoftherair/lotr2/commit/8712cb51e4147b0478c03dbf0c8d077db43977bb))
* **ui:** new option to shrink character boxes down to name+health ([76d053b](https://github.com/landoftherair/lotr2/commit/76d053bebff84586d728155989f4ed07125ae14a))
* **ui:** remove jank from character create modal ([5d70eb1](https://github.com/landoftherair/lotr2/commit/5d70eb18eb981d1e9258e67ec2167f33acc4e1bf))
* **ui:** show character and item when in character create ([32fd8e8](https://github.com/landoftherair/lotr2/commit/32fd8e8032d90c9f33bd647fc958abb9d3e3f30a))
* **ui:** when game is getting updated, send a notification to let players know that an update is incoming ([2fdbf64](https://github.com/landoftherair/lotr2/commit/2fdbf64b4585c273c618d78efd99f280198827dc))



## [1.10.1](https://github.com/landoftherair/lotr2/compare/v1.10.0...v1.10.1) (2021-03-03)


### Bug Fixes

* **bind:** items should bind on add to sack/belt as well as hands ([8380356](https://github.com/landoftherair/lotr2/commit/8380356c1cbd1c8dc167d239bd9f65cd2776ed07))
* **bottle:** healing bottles would throw an error on drink ([74c9acf](https://github.com/landoftherair/lotr2/commit/74c9acfbd39d8b7f0d5b1c1976f914d17ce07fbe))
* **combat:** "you dont see that person" should show up less - clicking is disabled for 250ms after clicking to avoid spam ([a72bd61](https://github.com/landoftherair/lotr2/commit/a72bd617de5cda75820504e2665fcb3654cdfd1d))
* **combat:** attempt  to make cstun not hit the same person twice while they're stunned ([2491c31](https://github.com/landoftherair/lotr2/commit/2491c315f6e8279e0410b266f18a460abe07abdf))
* **combat:** target would be cleared in strange situations for no reason ([b5ad374](https://github.com/landoftherair/lotr2/commit/b5ad374370e8b3bf968b4faa34e5ae5010183907))
* **lobby:** character select no longer uses mat-tabs - homegrown solution instead - will work for now ([9641d53](https://github.com/landoftherair/lotr2/commit/9641d5349c3588996a80e09dfe6de88307c787aa))
* **macro:** custom macros are now per-character, and macros with hotkeys will only work on the character they were made for ([adeb74d](https://github.com/landoftherair/lotr2/commit/adeb74df578f1659680c5d1f5f21f5310cdcaf0d))
* **macro:** macro popup no longer exists; instead it is inline ([754785b](https://github.com/landoftherair/lotr2/commit/754785b37508f3dd877225e3745885e73c1b5414))
* **macro:** macros are now only accessible to the character slot that created them ([87103c9](https://github.com/landoftherair/lotr2/commit/87103c91f5d407e4a82d3822567580b464e017e5))
* **npc:** npcs should always pathfind if they're >1 space away from their target ([0589317](https://github.com/landoftherair/lotr2/commit/05893176e7bb6deb0902313391150e3a65aeda16))
* **skill:** skill gain was not working when you had a skill you had never used before ([479c4c2](https://github.com/landoftherair/lotr2/commit/479c4c2cdb11d11a0292520dab1cac818455e0de))
* **ui:** unhide progress/max for quests ([9c0e71e](https://github.com/landoftherair/lotr2/commit/9c0e71e0d17ccfc6351c60fcdefc06a6ee7345c0))


### Features

* **events:** introduce dynamic event system. for now, only applies to gm-started festivals, but will be expanded ([64d9e80](https://github.com/landoftherair/lotr2/commit/64d9e807e5efa9c0d6de3eb55ffe7a76969c43f4))
* **game:** add discord support: events command, cross-chat support, emoji support, welcome broadcasts ([2deb2e0](https://github.com/landoftherair/lotr2/commit/2deb2e0e042c10c9e13f94955fde74276baa36f6))
* **gm:** add gm lobby commands: alert, ban, creategm, createtester, motd, mute ([0e3da68](https://github.com/landoftherair/lotr2/commit/0e3da686692d3dc823c2014549182f445b5ac2e8))
* **stats:** track some internal statistics for a leaderboard ([f8934a1](https://github.com/landoftherair/lotr2/commit/f8934a143f4176b1d88245752a439d6558f76c0d))
* **ui:** items will now tell you why you can't use them ([0a07b6c](https://github.com/landoftherair/lotr2/commit/0a07b6ccf5190339a40ac032bb42a2caa133fe69))
* **ui:** new character select screen! ([c67b581](https://github.com/landoftherair/lotr2/commit/c67b581fbec1b35c7121965c317791f7d3c324bc))



# [1.10.0](https://github.com/landoftherair/lotr2/compare/v1.9.1...v1.10.0) (2021-02-26)


### Bug Fixes

* **ai:** leash message should say "you hear" ([bd83358](https://github.com/landoftherair/lotr2/commit/bd8335821bd0a0c06ed272e44f6fb61d08ca7c01))
* **client:** fix items having traits that dont exist yet ([d8285b2](https://github.com/landoftherair/lotr2/commit/d8285b22723a0357d739390e7f99371bf81a33ad))
* **combat:** ranged weapons work correctly for their range ([1a20bb9](https://github.com/landoftherair/lotr2/commit/1a20bb933dcd82ebcd7ff446213eb9b9fcd2a8f5))
* **combat:** you can no longer have spells cast on you whilst dead, so you cant get poisoned while dead anymore ([3d2f5b4](https://github.com/landoftherair/lotr2/commit/3d2f5b4267c445f1c785ab8146167d28f30bae22))
* **core:** fix issue where sometimes people dont have a state ([5f6c8f4](https://github.com/landoftherair/lotr2/commit/5f6c8f4008092ad151695eacaf954edde1b7128c))
* **core:** websocket close error code was invalid when disconnecting a user logging in from multiple locations ([7b0ee64](https://github.com/landoftherair/lotr2/commit/7b0ee6426e78c6091833d5c077c2089182a8e32a))
* **debug:** debugging should only trigger for commands that need it ([85a49c6](https://github.com/landoftherair/lotr2/commit/85a49c6c93ce5888701d1aa5925d4f1fe1d3b4df))
* **door:** opening a door and not moving updates the player FOV ([e8d9b35](https://github.com/landoftherair/lotr2/commit/e8d9b352a80064dca1ae4406542dc8cf450aa7a1))
* **drops:** rejigger drop rates so luck bonus only applies to certain things instead of everything globally ([fd7f48a](https://github.com/landoftherair/lotr2/commit/fd7f48aca874d9524d72c6aa5f3e9005ad917142))
* **ground:** items on ground that were technically dupes were decrementing count twice, removing them erroneously when moving to equipment slots ([e3aa5aa](https://github.com/landoftherair/lotr2/commit/e3aa5aad8e7802e7ea6f6e2a21c782b596fff3e4))
* **player:** attacking while stealthed always gives additional thievery skill ([2a932d3](https://github.com/landoftherair/lotr2/commit/2a932d3fd53ba4c2bf611568598acef0677cd635))
* **player:** dropping a succor blob from sack or hands should properly dispose of it if needed ([5d3fc8c](https://github.com/landoftherair/lotr2/commit/5d3fc8cce66c866a97c0739573ced345a2ca85fe))
* **player:** players would not gain fractional amounts of skill, which they should be able to - fixes dagger/throwing ([51f502d](https://github.com/landoftherair/lotr2/commit/51f502dfbca95704aeed4ea5548a347d08eb33b3))
* **quest:** fix being able to turn in kill quests immediately upon receiving them ([37bc63c](https://github.com/landoftherair/lotr2/commit/37bc63c94a7360462f9581e339b6a978e27f1941))
* **quest:** fix ownership checks of quests ([f42dfdf](https://github.com/landoftherair/lotr2/commit/f42dfdfc48aa3dc1e30305109cff43cd66220849))
* **register:** register no longer lets you register as someone else who has already registered ([6887b25](https://github.com/landoftherair/lotr2/commit/6887b25cd9523ff360d87a767f3155664653c830)), closes [#61](https://github.com/landoftherair/lotr2/issues/61)
* **server:** crash when accessing a player state that doesnt exist ([8984907](https://github.com/landoftherair/lotr2/commit/898490762f656d77d0817e10eea3908aa6199d36))
* **spawner:** lair spawners sometimes got the wrong data and overrode each other ([f6e9cdd](https://github.com/landoftherair/lotr2/commit/f6e9cddefa939e3309f22236a8eb4ce455072bab))
* **spells:** logging in to a new character that knew spells no longer prompts you to learn them if they exist on a bar (such as rolling a mage or healer would) ([50a5677](https://github.com/landoftherair/lotr2/commit/50a56771a9f666e205d8789cbe1ef81ede40eb44))
* **steal:** NPCs should only be able to steal on your tile ([818f6bc](https://github.com/landoftherair/lotr2/commit/818f6bc4c1313502f19e05d8cce049d99a2b897e))
* **stealth:** thief stealth bar only drains when there are hostiles that can see your position ([3fd15c7](https://github.com/landoftherair/lotr2/commit/3fd15c7491041bed79556f9a5333bd2959090747))
* **succor:** refactor succor so it always generates the same ([adfb9bc](https://github.com/landoftherair/lotr2/commit/adfb9bc2f278b74f8a8461abfc7de3f808b687ae))
* **ui:** allow for un-activing of macro bar again ([6f647b9](https://github.com/landoftherair/lotr2/commit/6f647b948498ee7522015a94a96977d13a335a6a))
* **ui:** book now shows current/total pages ([a03baf4](https://github.com/landoftherair/lotr2/commit/a03baf4746bac71e68a383e7421252bbeedc8609))
* **ui:** can move equipment window around again ([ca8d357](https://github.com/landoftherair/lotr2/commit/ca8d3574bcf2e0ffea68d3c86bf82b9390e1d30f))
* **ui:** default selected tab for quests; fix windows showing content while not visible ([6249b30](https://github.com/landoftherair/lotr2/commit/6249b300ab58b8f10ab812ff462c33ef34b3a7d2))
* **ui:** display default 'you have no x quests' for empty quest screen ([efa7e27](https://github.com/landoftherair/lotr2/commit/efa7e27c919be8e23981e79bc127cf4c13a743f5))
* **ui:** dont show 'welcome to' message when changing maps, only when entering ([3f237c2](https://github.com/landoftherair/lotr2/commit/3f237c262bdd3b77c40890cfc2a038a89642f724))
* **ui:** fix macro bar adding popup closing a lot ([3e45332](https://github.com/landoftherair/lotr2/commit/3e4533259ba24aa236794ec2d9275d8bb36022e9))
* **ui:** lobby messages should always start in the same spot after the timestamp ([141d464](https://github.com/landoftherair/lotr2/commit/141d46424c6bc312b266449d898671a5d4e02b25))
* **ui:** lobby messages should break-word, not break-all ([586e8ff](https://github.com/landoftherair/lotr2/commit/586e8ffcbdd96993b6f5771302cd7cc4d906b84a))
* **ui:** macro bars should by default be 64px tall even if there's nothing to display ([ec90804](https://github.com/landoftherair/lotr2/commit/ec908045b2a4fb59841fc9588ed43396767a9745))
* **ui:** moving map around while in game would cause clicks to be off for movement ([ca3ab24](https://github.com/landoftherair/lotr2/commit/ca3ab24c8b6c73aa26529e3e8ae3f42e87ba9682))
* **ui:** npc window is default 3 wide, spacing for scrollbar ([c75d880](https://github.com/landoftherair/lotr2/commit/c75d880db02a3ddc18d87fad17c43f125d8cd1b4))
* **ui:** show multiple macro bars at once again ([873c126](https://github.com/landoftherair/lotr2/commit/873c12641a0c1f019e5626657e415a4a35d013f7))
* **ui:** swallow other potential 'sys' of undefined error ([f0c3c7c](https://github.com/landoftherair/lotr2/commit/f0c3c7c6ac2289c39f51503f00791fa6e9c6160a))


### Features

* **combat:** add combat-stun ([f090a07](https://github.com/landoftherair/lotr2/commit/f090a078c45e18f2ca234b44822f942db89ce941))
* **gm:** add command to simulate gameloop crash; add crash recovery mechanism ([e224cd0](https://github.com/landoftherair/lotr2/commit/e224cd01ebfacfbfb9836516e0f872c448ccdd40))
* **gm:** add gm dupe command ([cfad864](https://github.com/landoftherair/lotr2/commit/cfad864308adee9bbdc2e9602f89095ebb4d433d))
* **item:** add new item upgrade system. items have a number of slots that can be upgraded, and upgrade materials can technically be anything. quest givers to come soon ([9b1922e](https://github.com/landoftherair/lotr2/commit/9b1922e2f139a1c085f53e3a36a5f671ed3fc82a))
* **item:** display upgrade slot text on item desc ([938f740](https://github.com/landoftherair/lotr2/commit/938f740fea5bd4635619da2371997a04697174db))
* **item:** items can now be upgraded via scripts, npcs like roma ([38f46db](https://github.com/landoftherair/lotr2/commit/38f46db98583c66700e18b2dc08b129c46718ca1))
* **item:** visually display upgrades on items ([0d1f74f](https://github.com/landoftherair/lotr2/commit/0d1f74ff0653518fafa5ed5ba52a5d5f966fa0a6))
* **map:** maps now store the Z level of each area in them for reference in game; no more hacky calculations needed ([210937f](https://github.com/landoftherair/lotr2/commit/210937feb26158537dc8a55ccbc788c22ca5f595))
* **npc:** npcs can strip and eat ([6a963fe](https://github.com/landoftherair/lotr2/commit/6a963fe1e9106d3a90ba0cb613f7f871a367b7eb))
* **quest:** quests can now take items from sack ([c2eec68](https://github.com/landoftherair/lotr2/commit/c2eec68b67d4bf6b67c74fbc1e24ba57763e0fa6))
* **spell:** add poison ([24b61fa](https://github.com/landoftherair/lotr2/commit/24b61faf921f2dc85efac30cc6e40c0e5b00761e))
* **spell:** add poison shell - doesnt work but will stop emailing me ([51b4950](https://github.com/landoftherair/lotr2/commit/51b495033a0fe50dbfe26f9db7d140e3954661cb))
* **spell:** add stun spell, debuff ([3759899](https://github.com/landoftherair/lotr2/commit/3759899d74f923fdf30ee4979513647c8f2b0fe5))
* **spell:** formattable tooltips for spells like poison ([0fe5999](https://github.com/landoftherair/lotr2/commit/0fe5999a4b91244cac60bcfcf7277bad96e2d282))
* **spells:** add recently effects with a nice tie-in to data format ([b159f2f](https://github.com/landoftherair/lotr2/commit/b159f2f995fed81eb49897e81dbcd45d2e48d0af))
* **ui:** display quest progress as a bar and number ([61d31af](https://github.com/landoftherair/lotr2/commit/61d31afc32326b5d7b1a30c7a3fc50646d8f501b))
* **ui:** show # of gold coins you own on tooltip, even when number is compressed ([8db98d8](https://github.com/landoftherair/lotr2/commit/8db98d865b7d1bbf94064cdfa9489cc8cb48bcf5))



## [1.9.1](https://github.com/landoftherair/lotr2/compare/v1.9.0...v1.9.1) (2020-12-19)


### Bug Fixes

* **core:** swap cws for ws ([1876e79](https://github.com/landoftherair/lotr2/commit/1876e79fe5a51b90d57d6bd6656285ff94433f88))


### Features

* **core:** swap from cluster to worker_threads ([2564a1f](https://github.com/landoftherair/lotr2/commit/2564a1fd4b34ed3efd43b24174f0efc5bee441a8))



# [1.9.0](https://github.com/landoftherair/lotr2/compare/v1.8.4...v1.9.0) (2020-12-17)


### Bug Fixes

* **combat:** modifyDamage works for physical attacks ([9fc7845](https://github.com/landoftherair/lotr2/commit/9fc7845ba4de4f360d24de28c5e3643337439ad0))
* **dialog:** dont put items in both hands or take items from both hands if only one is needed ([718d1e7](https://github.com/landoftherair/lotr2/commit/718d1e7a3902b5097d4179f3b886549ae341b1e6))
* **login:** enter button no longer triggers account selector ([db8aec8](https://github.com/landoftherair/lotr2/commit/db8aec84c31849732df9fd58d351e4f7a092ec37))
* **merchant:** cannot sell corpses, unowned items, or coins ([8826807](https://github.com/landoftherair/lotr2/commit/8826807c78e09e6624fc6dce5de7bf5762cc3f23))
* **npc:** aquaticOnly flag transfers correctly now ([2bda2b5](https://github.com/landoftherair/lotr2/commit/2bda2b5563d07d715191899827efc3d8b698e17e))
* **options:** options dialog doesn't screw up size-wise anymore ([e88e4f3](https://github.com/landoftherair/lotr2/commit/e88e4f3049e423df6df1a3990d1880b005a28a99))
* **player:** recalculate stats on level up ([f212f44](https://github.com/landoftherair/lotr2/commit/f212f44b76adf2af5dd0ed114f6e5a5c46984929))
* **player:** reviving should not show you as a corpse ([8008a54](https://github.com/landoftherair/lotr2/commit/8008a54c83736e78be336dc7a29e20d92046f0bd))
* **quests:** support checkLevel type, fix hasHeldItem, fix hp regen math re: botanist ([2f9fd5e](https://github.com/landoftherair/lotr2/commit/2f9fd5ec98834d29d4f340ebef6fdc6a91e34b8b))


### Features

* **book:** can read books, and you start with a newbie book ([613cb00](https://github.com/landoftherair/lotr2/commit/613cb000fe07657f3972e57e590034f06fcbc786))
* **box:** boxes can now be opened ([b107023](https://github.com/landoftherair/lotr2/commit/b107023da33837419eb6b5d8e654f830d1a51107))
* **discord:** add global char for discord purposes ([3b66cee](https://github.com/landoftherair/lotr2/commit/3b66cee0e99da0c7a5555c059a3de709018ff7e3))
* **item:** add minorhp/minormp effects for stat potions ([66e182d](https://github.com/landoftherair/lotr2/commit/66e182d7b83d10ddda0014e8e74c477baa3afeae))
* **newbies:** newbies start with a book to help them out ([6a5c7ae](https://github.com/landoftherair/lotr2/commit/6a5c7ae7c9507c3dadaffefe3a49769cc292ed96))
* **npc:** add ability to set alignment from npc scripts ([3f4e4d5](https://github.com/landoftherair/lotr2/commit/3f4e4d59a52be9cf9716776e8c4968c86db425c8))
* **quest:** add quest log ui ([c1ca71d](https://github.com/landoftherair/lotr2/commit/c1ca71dd45da8f960ab6f83c836fe4c716123a22))
* **quests:** quests can now be added. kill quests or fetch quests ([2bc881e](https://github.com/landoftherair/lotr2/commit/2bc881e871985b71d4e28e4f6df2c921683be74f))
* **spawner:** expand knowledge radius to 8 (4 offscreen in every direction) ([f68d461](https://github.com/landoftherair/lotr2/commit/f68d461d7d439fb46645f78efad064fb925134f5))



## [1.8.4](https://github.com/landoftherair/lotr2/compare/v1.8.3...v1.8.4) (2020-12-12)


### Bug Fixes

* **core:** no more throwing errors for no reason when registering etc ([24e2a7d](https://github.com/landoftherair/lotr2/commit/24e2a7d05a8016b62aaf2baaab668aaa1ad8d4d3))
* **ui:** allow for hiding the resolution warning ([f646edb](https://github.com/landoftherair/lotr2/commit/f646edbcb492c20bba5c79f0c8c70470b4037aa2))
* **ui:** force modals to scroll on screens <900px tall ([31c8759](https://github.com/landoftherair/lotr2/commit/31c875998be5f1015e1100df3de1d33592c32bca))
* **ui:** properly bind to component callback in prod settings ([dc25a98](https://github.com/landoftherair/lotr2/commit/dc25a98ced7f5db58b3bc6a2f9b9625a4060e045))


### Features

* **server:** add option to block registrations ([c1b9822](https://github.com/landoftherair/lotr2/commit/c1b982278e6f373d3292adeaefb3aa6fd2ac7b62))



## [1.8.3](https://github.com/landoftherair/lotr2/compare/v1.8.2...v1.8.3) (2020-12-11)


### Bug Fixes

* **encrust:** show encrust gem when identifying item ([293cc85](https://github.com/landoftherair/lotr2/commit/293cc85d81dac52151a9e869bdb8b8bdaf008647))
* **npc:** encruster should not require a left hand for appraisals ([6c5d05a](https://github.com/landoftherair/lotr2/commit/6c5d05ac19b312ccd361040d3f4b41f63fa81e29))


### Features

* **char:** undecided > traveller ([c098a20](https://github.com/landoftherair/lotr2/commit/c098a202d778507cd413ed91e495e46f81871051))
* **combat:** combat now uses damageFactor where applicable ([899f9be](https://github.com/landoftherair/lotr2/commit/899f9be56c80a344b53571c135d71f45c756ee69))
* **ui:** char create upgrades ([60480f4](https://github.com/landoftherair/lotr2/commit/60480f412b126e5e71786168aa1cd582b46c2fda))



## [1.8.2](https://github.com/landoftherair/lotr2/compare/v1.8.1...v1.8.2) (2020-12-11)


### Bug Fixes

* **death:** dying didnt correctly make player sprite disappear ([fcd1512](https://github.com/landoftherair/lotr2/commit/fcd151276645737850df4352c7ab3a241d49c034))
* **map:** cannot read property sys of undefined should be gone now ([40bbb2f](https://github.com/landoftherair/lotr2/commit/40bbb2ff6b7a249a8f74cbacb175f237665f43a0))
* **teleport:** teleporting between maps is better now ([ddb931f](https://github.com/landoftherair/lotr2/commit/ddb931fd32c2e3986db675c6287f131b14310241))
* **teleport:** teleporting in any way correctly shows map at correct position without having to move ([b1d580d](https://github.com/landoftherair/lotr2/commit/b1d580d1e2239a75759c21689097d71c7ff2dfde))


### Features

* **user:** welcome new users to the game when they register ([7d4d35f](https://github.com/landoftherair/lotr2/commit/7d4d35f989caab1772a9142332fd71ec21ccb8f7))



## [1.8.1](https://github.com/landoftherair/lotr2/compare/v1.8.0...v1.8.1) (2020-12-10)


### Bug Fixes

* **death:** dying and restoring cross-map no longer leaves a corpse behind ([e80b1a2](https://github.com/landoftherair/lotr2/commit/e80b1a2c09c6334274291ae3a9d0add570e201c1))


### Features

* **combat:** weapons, ammo, and encrusts can now cast spells on targets ([0dc9934](https://github.com/landoftherair/lotr2/commit/0dc9934ba04daa5dbd25f448f9b77016499464fd))
* **npc:** npcs can spawn with random attributes ([327de2f](https://github.com/landoftherair/lotr2/commit/327de2fd8f7e37ca54506b29c1a85c51a4332cd7))



# [1.8.0](https://github.com/landoftherair/lotr2/compare/v1.7.0...v1.8.0) (2020-12-10)


### Features

* **banker:** add banks ([2ce48b5](https://github.com/landoftherair/lotr2/commit/2ce48b5d6421a0e2064f0145c6bacbf0ab7f66a6))
* **core:** add user input helper to validate numbers more simply ([6f8190f](https://github.com/landoftherair/lotr2/commit/6f8190f24ed5b7aaf16d73c655141b1e0250a32c))
* **encruster:** add encruster ([1b580f6](https://github.com/landoftherair/lotr2/commit/1b580f677d90c55073ac1869dad28dde80b1d719))
* **tanner:** tanner requires corpses be under a level ([9742ed1](https://github.com/landoftherair/lotr2/commit/9742ed13f535a35108f8d06bbe5d2ab06529eb03))
* **ui:** outline around some input fields ([7d065e2](https://github.com/landoftherair/lotr2/commit/7d065e28b794bc08696edbd8c8c0e6484198f2f0))



# [1.7.0](https://github.com/landoftherair/lotr2/compare/v1.6.0...v1.7.0) (2020-12-09)


### Bug Fixes

* **core:** better text for when you can't equip an item ([da24e34](https://github.com/landoftherair/lotr2/commit/da24e343c9972f93d78b61c0e07a34b2b30fdc86))
* **core:** no more random class undefined issues ([d5ddabe](https://github.com/landoftherair/lotr2/commit/d5ddabe34caa2487b6fe2fa1bd2b20dc79e1d55e))
* **core:** npc behaviors can now rip properties off their map extraProps instead of requiring two objects twiddled in each behavior inst ([3bbbb98](https://github.com/landoftherair/lotr2/commit/3bbbb983f621b6b4873709016cfa967149c9df2a))
* **core:** succors that aren't valid will throw an error instead of send players to NaN ([1515e8b](https://github.com/landoftherair/lotr2/commit/1515e8bbb713d60595a0a30040d083d2c173a678))
* **npc:** decrease amount of crying peddlers and tanners do ([0e17cf2](https://github.com/landoftherair/lotr2/commit/0e17cf2ab4a2dcc39b168496da624837a3d72043))
* **succor:** succor now works, and isnt blocked randomly ([709ca35](https://github.com/landoftherair/lotr2/commit/709ca35c14562ef7fe091aff4ab942435049f3ba))
* **ui:** command line should not lag while typing ([c9554c2](https://github.com/landoftherair/lotr2/commit/c9554c218d1356e33547db52be97da1f8e8f01af))
* **ui:** dropzone on map fixed ([289bacc](https://github.com/landoftherair/lotr2/commit/289bacc2a2b9023fc8c440bcf141669bce7175d2))
* **ui:** item component now displays succor info correctly ([ea72e1f](https://github.com/landoftherair/lotr2/commit/ea72e1fbe64133a1ade3a42d2e074feb28b44fc6))
* **ui:** modals with actions should not have the first one outdented slightly ([5f77d9d](https://github.com/landoftherair/lotr2/commit/5f77d9d1b5c1aae33148bfc4830a22360d0d115c))
* **ui:** specific commands can be logged now ([43fd3da](https://github.com/landoftherair/lotr2/commit/43fd3daeddac7e4cd34b1cff0da0036ded775d5e))
* **ui:** vendor info should start on the correct tab ([64a28ce](https://github.com/landoftherair/lotr2/commit/64a28ceca76f79e27fed4ef75650dcab8c54372a))
* **vendor:** vendors can no longer be accessed from across the map ([0410233](https://github.com/landoftherair/lotr2/commit/041023385bd2ba92436b352744f66aeb2464401d))


### Features

* **core:** http api functions now get access to broadcast ([f6bfe75](https://github.com/landoftherair/lotr2/commit/f6bfe7563b88c34f1a296d323460f1397c411192))
* **core:** new endpoint that can be pinged by a webhook when an update is received ([3740759](https://github.com/landoftherair/lotr2/commit/37407599f699e22e539d5a1c28343e34d5777544))
* **gm:** add gm examine item command ([79a50e5](https://github.com/landoftherair/lotr2/commit/79a50e56273754e4847d160511c7dfcf4bd5e047))
* **gm:** add gm modify item ([0784fa1](https://github.com/landoftherair/lotr2/commit/0784fa16525a64545a97e4f2c8b41fcd817ee47c))
* **item:** items can be destroyed on drop now ([e0c3b6f](https://github.com/landoftherair/lotr2/commit/e0c3b6f02724d674cf5bca1f6942d489aaab91e2))
* **item:** succor on drop ([9dfcc33](https://github.com/landoftherair/lotr2/commit/9dfcc33b769ae460b0d0e11e7671b4f3fddf06ba))
* **npc:** add alchemist npc ([ca3a9db](https://github.com/landoftherair/lotr2/commit/ca3a9db2901ba7a2584e442a21612d72300ffba9))
* **npc:** add smith npc ([6d98da1](https://github.com/landoftherair/lotr2/commit/6d98da1d56a3ac61e23aad8503c5f8365ecc7ae1))
* **npc:** add succor tree npc ([85f72cd](https://github.com/landoftherair/lotr2/commit/85f72cd7b6d7014067757bbe9c67b9f4275afd1d))



# [1.6.0](https://github.com/landoftherair/lotr2/compare/v1.5.4...v1.6.0) (2020-12-08)


### Bug Fixes

* **build:** when running client locally with assets symlinked, client will no longer update every time you change a small thing in content ([442d8e3](https://github.com/landoftherair/lotr2/commit/442d8e35ef47ca0d59aa34ff7a6b26aebeff1058))
* **macro:** macro bar editor shows tooltips ([ec14337](https://github.com/landoftherair/lotr2/commit/ec14337ec07d35582e7738ae2a7daf7480acec79))
* **newchar:** hp.minimum should be 0, not 100 ([464fe07](https://github.com/landoftherair/lotr2/commit/464fe07c9e1680e9ddfdc203e686a629a2bf97dd))
* **trainer:** join dialog should have more descriptive options ([05c383f](https://github.com/landoftherair/lotr2/commit/05c383f5a1e58237d949957940b6a27267e37721))
* **trainer:** undecided's can level up now ([1fa5ed7](https://github.com/landoftherair/lotr2/commit/1fa5ed7c4ef867f6c4ac9827898bd8ab5ef8ae42))


### Features

* **create:** creating a char now gives you a default skill and sets up your macro bar to have those skill(s) ([ed0975f](https://github.com/landoftherair/lotr2/commit/ed0975ff2d4d9e7594a7d1d63f327231c9c37167))
* **identifier:** add new identifier npc ([5f86bad](https://github.com/landoftherair/lotr2/commit/5f86bad3276a04f8607cb0b37beec75ed65933a6))
* **peddler:** add peddler npcs/script ([63024f3](https://github.com/landoftherair/lotr2/commit/63024f32a5c9b468d3951a300b72ebeeee6f198e))
* **stats:** add unique stat/skill triangles for each allegiance ([5aaf24a](https://github.com/landoftherair/lotr2/commit/5aaf24a7f7ef887d1b4d5c76a4f54328675fef43))
* **steal:** steal now moves towards targets, and doesnt require being hidden. npcs start with thievery skill to thwart thieves ([8283273](https://github.com/landoftherair/lotr2/commit/82832734b1243d9899cd0b29712c94e0d5a20156))
* **tanner:** add tanner ([14ce9a1](https://github.com/landoftherair/lotr2/commit/14ce9a1bca2c3054a8163417403d335f600a7396))
* **thief:** add mug ([6ad6f3c](https://github.com/landoftherair/lotr2/commit/6ad6f3c94b8b7a1daaa222f6ba8063eb18225ee5))
* **tutorial:** leaving tutorial will set respawn point to rylt ([5d3eabd](https://github.com/landoftherair/lotr2/commit/5d3eabdac7e9a33b007a8e3b1ee77648951defa0))



## [1.5.4](https://github.com/landoftherair/lotr2/compare/v1.5.3...v1.5.4) (2020-12-06)


### Bug Fixes

* **core:** invalid vendor items should log, not throw ([edd0b8a](https://github.com/landoftherair/lotr2/commit/edd0b8a055bc86aad761391fb6ef4de7946a3f15))
* **death:** dying no longer leaves you in an infinite loop when respawning ([252afea](https://github.com/landoftherair/lotr2/commit/252afeacae9623c91b0adf7184b65163c5b034dd))
* **map:** fix map reloading when quitting and rejoining game ([6a3765d](https://github.com/landoftherair/lotr2/commit/6a3765d027ce450c0e8bb65b21356d55b9baca6c))
* **map:** hopefully fix race condition when creating sprites ([301aa49](https://github.com/landoftherair/lotr2/commit/301aa496afc70dd5e824af2dad7d8a95ac1c3210))
* **npc:** natural resources should not crash the game when you see them ([1791a37](https://github.com/landoftherair/lotr2/commit/1791a37113facd9d9a71c5bfb4e7917245a14068))
* **npc:** npcs will now get random names correctly, when appropriate ([86123bc](https://github.com/landoftherair/lotr2/commit/86123bc81acf2a2ed765544e945cdb1902586f02))
* **spawner:** holiday spawners should only spawn on holidays ([6fd72d8](https://github.com/landoftherair/lotr2/commit/6fd72d8e9d2785abb8d463b44c8b5f85f7bfbcb3))
* **ui:** active target should move dangerous marker to right side ([f8d2919](https://github.com/landoftherair/lotr2/commit/f8d29190446404994255ab5d5aafa296006cdda3))
* **ui:** put command line back in correct position ([b4e9f41](https://github.com/landoftherair/lotr2/commit/b4e9f413851f7ccca9459873e9bf41cebb5b0580))
* **ui:** vendor ui should scale better for people with more currency ([6f78b97](https://github.com/landoftherair/lotr2/commit/6f78b9707e90d8abbc6fa45e280f4827d984daaa))
* **ui:** vendor window was too short ([3d8aa0f](https://github.com/landoftherair/lotr2/commit/3d8aa0f83ecbb725a105e3b8a117a928fc9a5b75))



## [1.5.3](https://github.com/landoftherair/lotr2/compare/v1.5.2...v1.5.3) (2020-12-05)


### Bug Fixes

* **npc:** npc names that are static are 99% likely to be first, 1% to be random ([5d1039b](https://github.com/landoftherair/lotr2/commit/5d1039b643b324f53dbffb7efd0011e8b3aa8c13))


### Features

* **ui:** hide map while transitioning between maps ([1bec460](https://github.com/landoftherair/lotr2/commit/1bec460459e2d3a25799036ae29928d5a412f87c))



## [1.5.2](https://github.com/landoftherair/lotr2/compare/v1.5.1...v1.5.2) (2020-12-05)


### Bug Fixes

* **map:** hopefully fix 'cannot read property sys of undefined' ([2a557c7](https://github.com/landoftherair/lotr2/commit/2a557c7c5c0b61357f4f433bd107367175aa79b6))
* **swimming:** swimming in lava immediately does fire damage ([425f5cc](https://github.com/landoftherair/lotr2/commit/425f5cc1a23d18c8a2b08595f8397b2f5dcc0cd1))
* **targetui:** target ui would jitter when stepping on and off of a targets tile ([aca7c02](https://github.com/landoftherair/lotr2/commit/aca7c023904d1cdb312fa869a0576492ca71c86f))


### Features

* **gm:** add gm teleport, add gm command logging ([466d0c7](https://github.com/landoftherair/lotr2/commit/466d0c7d475c5b3a7095350d49af23ceb4561eb9))
* **options:** reorg options, add new debug ui option ([b0cd1a7](https://github.com/landoftherair/lotr2/commit/b0cd1a7c0d42172e2b197c185a6a280da7a37ee9))
* **world:** can transition between two maps properly now ([22d97bd](https://github.com/landoftherair/lotr2/commit/22d97bd3d3d3b4e9e77b30433397e6cec4b71690))



## [1.5.1](https://github.com/landoftherair/lotr2/compare/v1.5.0...v1.5.1) (2020-12-04)


### Features

* **spells:** add heal, heal infra, ignore cfx on self casts for heal ([fc6945f](https://github.com/landoftherair/lotr2/commit/fc6945f7af6d1a0173cc07dd1df45eb25b534344))



# [1.5.0](https://github.com/landoftherair/lotr2/compare/v1.4.0...v1.5.0) (2020-12-04)


### Bug Fixes

* **death:** fix dropping left hand and emptying right hand ([65f9578](https://github.com/landoftherair/lotr2/commit/65f9578bec6c7b264a91714486ce63ebc211fdad))
* **messages:** somebody was killed by somebody fix ([aa3b490](https://github.com/landoftherair/lotr2/commit/aa3b490db879243ef07925b470eb33d15430b622))
* **npc:** npcs now correctly get a level assigned ([6aa6263](https://github.com/landoftherair/lotr2/commit/6aa62635dcf121ce2b7ebd043a4551a999e3bd4f))
* **ui:** two tooltips on skill window ([5827122](https://github.com/landoftherair/lotr2/commit/5827122ec28c680a2fe1c74af4c9783edaaf58cf))


### Features

* **caster:** add clearcasting trait ([0325641](https://github.com/landoftherair/lotr2/commit/032564195b653ff46823073a2e9cd17cf09c6e98))
* **combat:** can now kick ([ec55ead](https://github.com/landoftherair/lotr2/commit/ec55ead3e0e02f613597a772944a203998f0e7e5))
* **combat:** can now throw items ([9e79191](https://github.com/landoftherair/lotr2/commit/9e7919151152ed263106ab332ab20360b929c09d))
* **npc:** clear agro on npc kill ([a9ecdf6](https://github.com/landoftherair/lotr2/commit/a9ecdf61f452cec50f93fe1e545acf8997247c12))
* **npc:** green npcs can wander around optionally, and will fight back if attacked ([ebe3816](https://github.com/landoftherair/lotr2/commit/ebe3816489ac9dec89f3d0826ae8ec549e6a9a00))
* **npc:** green npcs will fight back, move to you, cast spells at you, and can have hp, mp, and levels ([a0445a6](https://github.com/landoftherair/lotr2/commit/a0445a69f13bc14c6bfab24bcedad098be4da768))
* **npc:** spawn and leash messages/sfx ([fffc7b5](https://github.com/landoftherair/lotr2/commit/fffc7b550f62b96839a52c3a675fa7a6f014e5b2))
* **warrior:** add swashbuckler trait ([94c2a70](https://github.com/landoftherair/lotr2/commit/94c2a70ef49e2fb3662d8102dee272b80a8a2367))



# [1.4.0](https://github.com/landoftherair/lotr2/compare/v1.3.4...v1.4.0) (2020-12-03)


### Features

* **npc:** npcs can generate with a random, specific name with some nostalgic names already added ([a31387d](https://github.com/landoftherair/lotr2/commit/a31387d85e2c4bb8491e7bea0209ba8237292a53))
* **warrior:** new macro mode autoTarget, new warrior skill Cleave ([a656eb3](https://github.com/landoftherair/lotr2/commit/a656eb35437fa42f1939093532dd4f816275f3cd))



## [1.3.4](https://github.com/landoftherair/lotr2/compare/v1.3.3...v1.3.4) (2020-12-02)


### Bug Fixes

* **macro:** don't throw error if a spell doesn't exist ([485231e](https://github.com/landoftherair/lotr2/commit/485231efd9340eeae406a44ea648bb148e2e60bf))
* **ui:** macro bar click popover for setting bars tweaked to be slightly better ([23225af](https://github.com/landoftherair/lotr2/commit/23225af38cd52f3e2c1a4167ca2b3cefb0513008))


### Features

* **thief:** basic stealth shenanigans work, weapons detract stealth not by percent anymore, stealth/perception simplified significantly, do not send hidden chars to client anymore, filter out beforehand ([59c8b74](https://github.com/landoftherair/lotr2/commit/59c8b745d46594ba180cc0bad95f1798c4caa386))
* **thief:** stealing, lots of stealing, stealing traits ([c0def12](https://github.com/landoftherair/lotr2/commit/c0def12b6bf565c8679934ef226351eb36d22089))
* **thief:** thief stealth bar goes down based on num hostiles nearby, trait to reduce ([b261d62](https://github.com/landoftherair/lotr2/commit/b261d6255f5911f4c17c73fd98c66131f417954a))
* **ui:** move target so it doesnt cover armor ([6a2f3b8](https://github.com/landoftherair/lotr2/commit/6a2f3b8469fd11f19b6398e71bf62392a7b4b5b6))



## [1.3.3](https://github.com/landoftherair/lotr2/compare/v1.3.2...v1.3.3) (2020-11-30)


### Bug Fixes

* **combat:** auto attack would send too many inputs over time, causing issues ([d7cc934](https://github.com/landoftherair/lotr2/commit/d7cc93410099572317fdab74988c836c2248031c))


### Features

* **character:** all characters regen on a 5 second tick instead of 1 second ([e867a4c](https://github.com/landoftherair/lotr2/commit/e867a4cd9fcb4780e086a429eb121fbdc5d19798))
* **combat:** not seeing someone removes them as an active target ([86480a5](https://github.com/landoftherair/lotr2/commit/86480a5e21c01663cc1b5466f857207826af6892))
* **core:** actions are now queued client-side and flushed every 100ms. there is a server side limit of 5 commands per 100ms or subsequent commands get dropped ([4186085](https://github.com/landoftherair/lotr2/commit/4186085942481f84486ff7cd9ec9308be7da1d62))
* **macros:** learning new macros will allow you to select bars to put them into ([1f40041](https://github.com/landoftherair/lotr2/commit/1f40041e5d6fab52931dcb567e13710d575b4401))
* **vendor:** show how much currency you have to spend in vendor window ([176e909](https://github.com/landoftherair/lotr2/commit/176e90932355e5e0ed9e759e928252265c891119))



## [1.3.2](https://github.com/landoftherair/lotr2/compare/v1.3.1...v1.3.2) (2020-11-29)


### Bug Fixes

* **combat:** add agro any time damage is taken ([38e8d78](https://github.com/landoftherair/lotr2/commit/38e8d782ad7c7aa63f49c60abbae3d80c20dd2bf))
* **combat:** boost by magic boost stat ([47a203f](https://github.com/landoftherair/lotr2/commit/47a203f2ad062c2b4f738da7df3fe2b5cf15fa2b))
* **spells:** spells would cast without consuming item charges, and spells cost no mana ([74b2244](https://github.com/landoftherair/lotr2/commit/74b2244e185329ce034feaf8d5b7e08359feea8f))
* **ui:** click-to-cast spells work correctly when clicking npc box now ([818cac6](https://github.com/landoftherair/lotr2/commit/818cac6cd5284a9c261480ea47a1f6c38b7bc840))


### Features

* **macro:** add ignore auto attack checkbox back to macro screen ([7cc5579](https://github.com/landoftherair/lotr2/commit/7cc5579eae0c722b2742b3fd0cf0e5464d5716f7))
* **macro:** macros can support a pragma that can be assigned. linking a macro will let it display cooldowns ([1da469a](https://github.com/landoftherair/lotr2/commit/1da469a2d0cd3410eeb698daf052f186b0fd104f))
* **macros:** learned macros do not share between characters ([725f651](https://github.com/landoftherair/lotr2/commit/725f651c7a60e41bb208748871b9f62e0d353684))
* **macros:** you get prompted to create new macros now ([69132e5](https://github.com/landoftherair/lotr2/commit/69132e562f96e1915999ba9a927f60e782405b4f))
* **spell:** spells can be channeled now ([077ec77](https://github.com/landoftherair/lotr2/commit/077ec77f0bf75d5a8caee1642fed1431e9b7890e))
* **trait:** add careful touch ([5757e90](https://github.com/landoftherair/lotr2/commit/5757e9050272a6876b0573f47190127d96595fba))
* **trait:** death grip implemented. green npcs never drop their hands. ([f536173](https://github.com/landoftherair/lotr2/commit/f5361731ea57a4bfde2e6179fa0cfb1d150c85e8))



## [1.3.1](https://github.com/landoftherair/lotr2/compare/v1.3.0...v1.3.1) (2020-11-27)


### Features

* **spells:** wil saves are in, different from before ([9a2301c](https://github.com/landoftherair/lotr2/commit/9a2301cf545d7c9ad4634eba9b597ec2e475ca99))



# [1.3.0](https://github.com/landoftherair/lotr2/compare/v1.2.0...v1.3.0) (2020-11-27)


### Features

* **spells:** add spells ([d5b6b0b](https://github.com/landoftherair/lotr2/commit/d5b6b0bee97c4bde8036e0857a387b07d56e0012))



# [1.2.0](https://github.com/landoftherair/lotr2/compare/v1.1.2...v1.2.0) (2020-11-27)


### Bug Fixes

* **macro:** add color picker that works ([3cfb5e5](https://github.com/landoftherair/lotr2/commit/3cfb5e52cbfbffa811333855d9e024c62aa6d489))


### Features

* **traits:** add traits, most of them don't work but the system is in place ([b029ea2](https://github.com/landoftherair/lotr2/commit/b029ea2ed0db330878891a4f3a3632da5804bae9))



## [1.1.2](https://github.com/landoftherair/lotr2/compare/v1.1.1...v1.1.2) (2020-11-25)


### Bug Fixes

* **ai:** monsters can attack other monsters again if they're always hostile ([3833b7a](https://github.com/landoftherair/lotr2/commit/3833b7ae5c13da59cfe9bc6e56db0ea6df426e8b))
* **ui:** command line will not show if it was hidden before when relaunching game ([7d40556](https://github.com/landoftherair/lotr2/commit/7d405567d25717e8d748a917cb0c30959fa8a08c))
* **ui:** italicize miss/block messages ([3fcf167](https://github.com/landoftherair/lotr2/commit/3fcf1671d835f33650dc3e22df0dea7fa5df7504))
* **ui:** should not auto-attack npcs you aren't hostile to ([8db9f8e](https://github.com/landoftherair/lotr2/commit/8db9f8e8658ea185cb2ac820538f83cdf014c881))


### Features

* **npc:** daily items can now be bought and tracked properly ([f19c330](https://github.com/landoftherair/lotr2/commit/f19c33010a12cd5d1cba28e9388b59e2d1bdcf3c))
* **ui:** implement all options ([7dfab4a](https://github.com/landoftherair/lotr2/commit/7dfab4aaa4f7fcac96af30cc0c823142ca755f0a)), closes [#42](https://github.com/landoftherair/lotr2/issues/42)
* **ui:** sound options are added ([126477b](https://github.com/landoftherair/lotr2/commit/126477b41f26a16d91b886be476e4d117a9eb3d6)), closes [#42](https://github.com/landoftherair/lotr2/issues/42)



## [1.1.1](https://github.com/landoftherair/lotr2/compare/v1.1.0...v1.1.1) (2020-11-25)


### Bug Fixes

* **combat:** correct message sent when you die to an npc ([adb2ce7](https://github.com/landoftherair/lotr2/commit/adb2ce7d4b3bfaeb0d670c216abd090810d34d24))
* **combat:** correctly create player corpses when they die to npcs ([cc9798e](https://github.com/landoftherair/lotr2/commit/cc9798e68b3ec16471953d80b817bdc768d0e914))
* **combat:** weird setTarget issue where it would send target to defender erroneously ([fe7f1b7](https://github.com/landoftherair/lotr2/commit/fe7f1b718db0976a1424c1713bd14cb93269c518))
* **effects:** dont show swimming box. it's annoying ([b302c8c](https://github.com/landoftherair/lotr2/commit/b302c8ca965b1b860fa90e7f6c812f11ae88de43))
* **map:** horiz doors no longer have a weird fake door top sprite ([4439fc0](https://github.com/landoftherair/lotr2/commit/4439fc0ce81f37c7a8c03bd538063ba5e0840f1d))


### Features

* **ui:** add labels to scrolling boxes on side ([3b48bd1](https://github.com/landoftherair/lotr2/commit/3b48bd1279cbaa4259e36635c7fd2abc4cc0e316))
* **ui:** play sfx, bgm, cfx. closes [#31](https://github.com/landoftherair/lotr2/issues/31) closes [#32](https://github.com/landoftherair/lotr2/issues/32) ([b4daeb0](https://github.com/landoftherair/lotr2/commit/b4daeb05935daf3ed72472fbaf914f523e73b5d7))



# [1.1.0](https://github.com/landoftherair/lotr2/compare/v1.0.2...v1.1.0) (2020-11-25)


### Bug Fixes

* **npc:** green npcs now propagate their death immediately so client side isn't confused ([aaaa2ee](https://github.com/landoftherair/lotr2/commit/aaaa2ee85b1101e3a61c1c9cd0c5ec7c8fd689c7))


### Features

* **npc:** green npcs can now be killed and will always respawn after a period of time ([3f27bb2](https://github.com/landoftherair/lotr2/commit/3f27bb2e3d38f1a773377bd27fd6e464f9e0ed05))
* **targetting:** can now set/clear target server-side (commands like clear use this) ([e0eb10b](https://github.com/landoftherair/lotr2/commit/e0eb10bb1589b72019133a197f3d501489f9b32f))
* **ui:** can right click to equip or unequip or sell or use items ([fac6ec2](https://github.com/landoftherair/lotr2/commit/fac6ec2998b0d8d3dfd6492d5f6c06806fef6bff))



## [1.0.2](https://github.com/landoftherair/lotr2/compare/v1.0.1...v1.0.2) (2020-11-24)



## [1.0.1](https://github.com/landoftherair/lotr2/compare/d3aec37ce7b54cac41713922d790967a5e5ba1c8...v1.0.1) (2020-11-24)


### Reverts

* Revert "Add minimum resolution warning" ([d3aec37](https://github.com/landoftherair/lotr2/commit/d3aec37ce7b54cac41713922d790967a5e5ba1c8))



