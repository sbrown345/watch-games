// Vitrine keeps no list of its faces: Chest.mc and Models.mc hold them as numbers inside code, and bake.ts writes both.
// So these are copied from there, one tile for each picture in mCells: its kind, then its middle, the way to its right
// edge and the way to its bottom edge, as nine numbers of two characters each.
const TILES = {
  Chest: "oS6Z3sSmjgAgAgAWMgAogAZ3sSmjgAgAgAWMgAotGZ3sSmjgAgAgAWMgAozpZ3mJgAgAZ3gAWMgAozpZ3Z3gAgAZ3gAWMgAotGZ3TuZdgAgAgAWMgAogAZ3TuZdgAgAgAWMgAoS6Z3TuZdgAgAgAWMgAoMXZ3Z3gAgAmJgAWMgAoMXZ3mJgAgAmJgAWMgAlgAmwrdzpgAgAgAc8g1lgAsEoZzpgAgAgAdwiQlgAvJjEzpgAgAgAfLjElgAvJc8zpgAgAgAg1jElgAsEXnzpgAgAgAiQiQlgAmwUjzpgAgAgAjEg1lzpp0gAgAgATugAZ3gAlMXp0gAgAgAsSgAZ3gAcS6gQgAmjgAgAgAgAsScgAgQgAmjgAgAgAgAsSctGgQgAmjgAgAgAgAsSigAh-TuzpgAgAgAeSgAigAh-sSMXgAgAgAeSgAizph-gAgAgAsSgAeSgAiMXh-gAgAgATugAeSgALS6jsgAmjgAgAgAgATuLgAjsgAmjgAgAgAgATuLtGjsgAmjgAgAgAgATu",
  Crystal: "okwiBXrd6Xjg0mIfCluogkRIZUd6Xjg0mIfCluoeTiRogjmXje6bgeyanolfRYmVjmXje6bgeyanojeSBkci3pCf_j-evbZopMkGkZi3pCf_j-evbZolYZ-lBiLPHYmdCepiPokFvoZ0ZpgAaYiiZ4dJoc1uCnQbJaCgAbvjfYmogPY8aBiLPHnQiLfqekoqozygmkee2cGg8ZPjEodZvHY6kzdBYokRlxgdopQaHeNaSN7gDhDfrhmop-09fQYYmqdqecdkeKocWiwYUenXslIiheceJoTjk_dVetalkOjzdxeToj91llIgCmhcGjLfHeioamWkiwh2YWhDdSfGeJohIu1pVjJgAdKiQarigobnOtd1gpV-iJifgIf4oXfhRcEgxYliPh7fedloWjgciAb1mogChyhHiKoZTU-dZeXozgpeYfkh0oUbj8h2jCalgxele0dOocEUpisi1gie9gfZ5eNoetciZAfkSynQhHfvfmojR6KhdhieMjIb_fGhcodeYhi7Y0w5iLf7gFfHoejK3gDigbae9drejg2oYGUfg0hpXNfXflgDeZoqys1kbkwhMbZgfd3f9on8yNcWZ6n1fPe8fIffoU-qkbsbrgAjdfWdmfLoflRHhIb9pniJg-gOg4oagg_ZjhYXsiShkgMfvoevPGevfXqCd3fXfve-ol4wkb9mGYLgxhAgxf3oiu69fVeeg9iWcifKeFoZ2S0dKd7Zchfhjfgf7oYPhvkLc3nSgChHgfgAokpvhnHjJarhsevfUgMobdJUfcdgkmhDgxgFhdoSMqkhKiGgAi8f4dmgGoZchcZcfwX6ichAf-gAooZyPcrnoZWiWgBgSgvojByImbc2kpfPg7gsgYoV5qpcUcaiakOfKf8fUoe_3niseSiCcfgdhbgmoW0qGbLjMemblgtg0gQoe_4adphqe_degZhpfmottsTdveee0eagzeZgcoT2rMiDhWdmiLe9fYf-oUkrbhYiYeRiLfRf0gp",
  Barrel: "oxxsEnXjWgAX8htXJgtoxxsEYpcqgAX8htXJfToOPsEnXjWgAoEeTXJgtoOPsEYpcqgAoEeTXJfToYpsExxoEgAjWfTXJhtonXsEOPX8gAcqgtXJeTonXsExxoEgAcqgtXJhtoYpsEOPX8gAjWfTXJeToywbqYPjWgAoEgtnjftoNQbqnxcqgAX8fTnjgToNQbqYPjWgAX8fTnjftoywbqnxcqgAoEgtnjgTonxbqNQoEgAjWgTnjfToYPbqywX8gAcqftnjgtonxbqywX8gAjWgTnjgtoYPbqNQoEgAcqftnjfToc9LVnXZvgAdaczfonwoYmLVjEdagAZvYSfojMomWLOowgHgYW-ZxgHf7oYeLVc5imgAZvYafoc3oq2LNhzZ2gYZkbhgHkSoeJLNVFZofoZ7bugHkfopFLNZoXRgYf1f4gHmNomVLNW5f5foXVZygHgFom3PiPbnegAjGgnkleioZJPiwlYigAc6fZklheowlPim3c6gAneheklgnoPbPiZJjGgAYieiklfZoZJPiPbnegAc6fZkleiom3PiwlYigAjGgnklheowlPiZJjGgAneheklfZoPbPim3c6gAYieiklgnoevygoFbCeqlKcYgXcnok9yfmsf9eqnNbGgYgDoZUygkwZAeqgPfxgWbBoocydhSk4eqlKchgZjZoaBy2dhd-gAk7aHeqdkooWyfeebIhWkscogYcYodey2Z4bFgAiCdoeqaQok9ydY3gDhWmubGgaf9oRf0_Z_dQgAmqeef7fXouh0_Z_dQgAZWhif7fXomB0_RfZWgAdQgpf7eeoZ_0_uhmqgAiwfXf7hioRf0_mBiwgAmqeef7gpouh0_mBiwgAZWhif7gpomB0_uhmqgAdQgpf7hioZ_0_RfZWgAiwfXf7eeolKzSTkaogAdxgPhxfcoTkzSlKiPgAlYfchxgPoa2zSsclYgAiPfxhxgkosczSlKiPgAaogkhxgPoTkzSa2dxgAlYfchxfxoa2zSTkaogAiPfxhxfcolKzSsclYgAdxgPhxgkosczSa2dxgAaogkhxfx",
  Hammer: "ogAtVukmagAgAgAWJgAogAtVRcZmgAgAgAWJgAoj2tVcOgAm1gAgxgAcOoj2tVjygAm1gAfPgAcOocKtVcOgAm1gAgxgAjyocKtVjygAm1gAfPgAjyol7tVTygfgAdpgAWJgAol7tVsOfhgAdpgAWJgAoaFtVTygfgAiXgAWJgAoaFtVsOfhgAiXgAWJgAogA3MTymagAgAgAgAiXogAjfsOmagAgAgAgAdpogAjfTymagAgAgAgAdpogA3MsOmagAgAgAgAiXogAn1kbkngAgAgAhVc2ogAn1blkngAgAgAerc2ogAzKa1bZgAgAgAhBdmogAzKlLkngAgAgAhBiaolBtVXSgAp3gAgagAe3olBtVougAp3gAfmgAe3oa_tVXSgAp3gAgagAhJoa_tVougAp3gAfmgAhJogsahejfUgAfzgARWgAogsahhdgsgAfzgARWgAofUahejfUgAgNgARWgAofUahhdgsgAgNgARWgAogA1rXSalgAgAgAhhe3ogAlAoualgAgAgAefhJogAlAXSlbgAgAgAefe3ogA1roulbgAgAgAhhhJohoavfYfwgAfYgARIgAohoavgogQgAfYgARIgAoeYavfYfwgAgogARIgAoeYavgogQgAgogARIgAodHoBj-gxhjcOfEgCf1odHoBcCfPedcOfEgCgLogA0vgAgAgAh5d6gAgAod6y5gAgAgAdOgAh2gAoiGy5gAgAgAiygAh2gAojGypj7fPedcOgwf-f3ogAzcdrd6gAgAgAetfkogAzciViGgAgAgAetgcogAI0gAdfgAfMfPgAiaojyoIjoeohjcOfdf8gLojyoIcYhYedcOfdf8f1ojzykcWewedjyfjgDf4ocNykcWewhjcOgdgDf4ocNykjqhQedcOgdgDgIoi0oCcEeohjjygbgCgJoi0oCj8hYedjygbgCf3oi8yocFhQhjcOgbf-gIodEyocFhQedjyflf-gIodEyoj7ewhjjyflf-f4oh_KVfJfngAe_gZeff2oh_KVg3gZgAe_gZefgKoeBKVfJfngAhBfneff2oeBKVg3gZgAhBfnefgKog2KVeIfBgAfsgJeffjog2KVh4g_gAfsgJefgdofKKVeIfBgAgUf3effjofKKVh4g_gAgUf3efgdohfKoeZfBhhgLfgftfxohfKohng_efgLfgftgPoehKoeZfBeff1ggftfxoehKohng_hhf1ggftgPoimxmhZgAgjhZfhgAgAoeApfgXfJgOfYfxf6gSoeApffpg3fyfYfxf6fu",
  Potion: "ogAKTmXgAgAZpTbgAgAogAKTZpgAgAZpTbgAgAoTtc2YsgAgAnUduaNgAoTtc2nUgAgAnUduaNgAosTc2nUgAgAYsiSaNgAosTc2YsgAgAYsiSaNgAonTc2TlYtgAgAgAaNdyoYtc2TlYtgAgAgAaNdyoYtc2sbnTgAgAgAaNiOonTc2sbnTgAgAgAaNiOogASNSoRbgAgAgAbLhRogASNtYulgAgAgAbLevoStSNgAgAgAuphSbLgAotTSNgAgAgARXeubLgAogAipa6gAgAlGV_gAgAogAiplGgAgAlGV_gAgAotTLYgAgAgAR_fSe7gAoStLYgAgAgAuBgue7gAogALYtdslgAgAgAe7fRogALYSjTbgAgAgAe7gvoiC1ldOgAf1iyd-f9gAoiC1liygAgLiyd-f9gAoe61idpd-gAgzfEgLdlofX1mjad-gLiAenf9eloh2zRbsiCgAgzgMicfioh2zRkUd-gAgzgMicgeoeKzRbsiCgAfNf0icfioeKzRkUd-gAfNf0icgeohbllcneWgAfVgPdDfbohblljZhqgAfVgPdDgloelllcneWgAgrfxdDfboellljZhqgAgrfxdDglojV1mfVd-f1iAetf8esojV1mgriCgLiAetf8hUodw1ievfZgAiAdlgLfRodY1liAdXgLgAgAf9eAokOzReJgngAiAgdicf3okOzRh3fZgAiAgdicgJobyzReJgngAeAfjicf3obyzRh3fZgAeAfjicgJojYllehfegAeXgedDf2ojYllhfgigAeXgedDgKocollehfegAhpfidDf2ocollhfgigAhpfidDgKomLM7S2gAgehCbigAgAoZ1M7S2gAgehCbigAgAomLM7tKgAfihCbigAgAoZ1M7tKgAfihCbigAgAotBM7Z3gAgAkefAgegAoS_M7Z3gAgAkefAfigAotBM7mJgAgAkefAgegAoS_M7mJgAgAkefAfigAohUrLcffmdggfhrf4gsoikr1jMhSdge3eufNgTodcr1c0eudghJhSfNftoesrLjhgadgfheVf4fUojarIeWfgdggAgff6hqoj5rzgggBdgeWfgfPhKocHrzfgf_dghqggfPe2ocmrIhqggdggAfhf6eWoipmJdLeWi9f_fCfdfioipmJi1hqdDf_fCfdgeodXmJdLeWdDgBg-fdfiodXmJi1hqi9gBg-fdgeoiKvMlHiKgAfJgAeXgAod2vMlHiKgAg3gAeXgAoiKvMa5d2gAfJgAeXgAod2vMa5d2gAg3gAeXgAojwmEf0fGi9e1fvfifBojwmEgMg6dDe1fvfig_ocQmEf0fGdDhLgRfifBocQmEgMg6i9hLgRfig_ok_vMiIgqgAd4gAeXgAobBvMiIgqgAiIgAeXgAok_vMd4fWgAd4gAeXgAobBvMd4fWgAiIgAeXgAogUqccThSdghJg_gmgNogUqcjteuighJg_gmfzofsqccThSige3fBgmgNofsqcjteudge3fBgmfzoi-qgdigBdghqgagjg0oi-qgief_ighqgagjfModCqgdigBigeWfmgjg0odCqgief_dgeWfmgjfMotUOCTsgAgAeTgtebgAotUOCsUgAgAeTgtebgAoSsOCTsgAgAhtfTebgAoSsOCsUgAgAhtfTebgAosSOCSmeUgAf6gCebfUoTuOCSmeUgAgGf-ebfUosSOCtahsgAf6gCebgsoTuOCtahsgAgGf-ebgsotTOAgAgAgAeVguedgAoStOAgAgAgAhrfSedgAogAN5tahtgAgAgAekgyogAN5SmeTgAgAgAekfOoUAL-t0gue7fXetfafkosrMEt2g-e7fRe8fUfnoTVMESKfCe7gvhEfUgZosAL-SMfSe7gphTfagcorQN5TUfBebfQgYgIfQoUwN5TUfBhlgwfogIfQorQN5ssg_hlfQgYgIgwoUwN5ssg_ebgwfogIgwoskN8UufThle-gwgGfooskN8rSgtebe-gwgGgYoTcN8UufTebhCfQgGfooTcN8rSgthlhCfQgGgYogAw1gAhsgAlda3gAhmoslN2hLfShjfLgugKfroTbN2hLfSedg1fSgKfroslN2e1guedfLgugKgVoTbN2e1guhjg1fSgKgVohONvstg2ekgyfogKgtoeyNvstg2hcfOgYgKgtohONvTTfKhcgyfogKfToeyNvTTfKekfOgYgKfTogAtigAeUgAaja3gAhm",
  Axe: "ogJ26TDffgRbqgXc3fxof326s9ghgRkWfpc3gPof326TDfffvkWfpc3fxogJ26s9ghfvbqgXc3gPoghZxrqgAcVc2ffeSiBoghZxUWgAjrc2ffeSd_offZxrqgAjrjKgheSiBoffZxUWgAcVjKgheSd_ogXvWxNghfmdegJbggxofpvWxNghgaiif3bggxogXvWOzffgadegJbgfPofpvWOzfffmiif3bgfPofMvuRlffbNhDgTfhd8og0vuRlffkze9ftfhd8ofMvuubghkzhDgTfhiEog0vuubghbNe9ftfhiEoghnFx2gAbpfpfff0iSogOnUM2fffBdygScMhnofynUzKghfBiOfucMeZoffnFOKgAbpgXghf0duogjWDhRgAv-gAgjgAfvogjWDevgAv-gAfdgAfvofdWDhRgAv-gAgjgAgRofdWDevgAv-gAfdgAgRoghgGwFgBclehfffCiOoghgGP7f_jbehfffCdyoffgGwFgBjbhfghfCiOoffgGP7f_clhfghfCdyohPWDgggAv-gAgJgAfgohPWDfggAv-gAf3gAfgoexWDgggAQCgAf3gAfgoexWDfggAv-gAf3gAggohBoiqSgAnMaCgAbdahohBoiVugAY0aCgAbdlfoe_oiqSgAY0l-gAbdahoe_oiVugAnMl-gAbdlfogzo-wighcndbfue6hYofNo-wighjZilgSe6hYogzo-PeffjZdbfue6eoofNo-PeffcnilgSe6eoogteUuMghgjc-f0d8fmogteUR0fffdc-f0d8gaofTeUuMghfdjCgMd8fmofTeUR0ffgjjCgMd8gaoiaqSgAgAgAekgAbvgAodmqSgAgAgAhcgAbvgAoguyZStghfvkWfzhYgHofSyZtTfffvbqgNhYf5ofSyZStghgRbqgNhYgHoguyZtTffgRkWfzhYf5ohuqSiSgsgAfKgAbvgAohuqSdufUgAfKgAbvgAoeSqSiSgsgAg2gAbvgAoeSqSdufUgAg2gAbvgAofgYtqpffbyf4hAf4gAoggYtVXghbygIfAf4gAogAgZW_hBgAgAgAcaeQogAgZpBe_gAgAgAcahwogAxBl_e_gAgAgAdidJogAxBaBhBgAgAgAdii3ogAstYoe_gAgAgAdbilogAstnYhBgAgAgAdbdbogA2tWIhBgAgAgAcyhBogA2tp4e_gAgAgAcye_ogAsmrJe_gAgAgAdUhMogAsmU3hBgAgAgAdUe0ogAlFphhBgAgAgAdrhDogAlFWfgAdre9hBgAgAogAnisMe_gAgAgAdpf3ogAniT0hBgAgAgAdpgJogAlAazhBgAgAgAe_d8ogAlAlNe_gAgAgAe_iEogAoxmphBgAgAgAeph1ogAoxZXe_gAgAgAepeLogjyIhRgAjlgAgjgAfvogjyIevgAjlgAfdgAfvofdyIhRgAjlgAgjgAgRofdyIevgAjlgAfdgAgRoexyIgggAjlgAgJgAggoexyIfggAjlgAf3gAggohPyIgggAcbgAf3gAggohPyIfggAjlgAf3gAfgogAj9rUe_gAgAgAeyfQogAj9UsgAeygwe_gAgAogAmBgAgAgAc4dmgAgAogAGEgAgZgAhchSgAfqogAujeciagAgAgAf_hkogAujhkiagAgAgAgBhkoeHujgAgAgAhcffgAgAoh5ujgAgAgAekghgAgAogA1tgAfngAhceugAfq",
  Well: "oUnu3n1pMgAgAgAbsn1om_u3n1pMgAgAgAbsn1om_u3YLW0gAgAgAbsYLoUnu3YLW0gAgAgAbsYLodztRX9wngAgAgAcAZQodztRoDPZgAgAgAcAmwon5YjrEmBYmbFb6bshfokEVeTWebYmgknVeykcoXiVesqhlYmfcYreybkoTsYjU8Z_Ymk7kGbsehorZUQgAgAgAXOebYmgAoQNUQgAgAgAoyhlYmgAoghQ5SamBYmk7jSjXhDoghQ5tmZ_nak7jSjXe9obFQ5SamBnabFcujXhDobFQ5tmZ_YmbFcujXe9oSwU9gAgAgAZSgjZTgAoo2U9gAgAgAmufdZTgAogYYHrGahZTjBi6c2eSojSVAWogAZTgHahf9c3oYUVApYgAZTf5lff9jJobOYHU6lfZTc_dGc2huomGR-n4lfmtc_dMi_hgomGR-YIahZTc_dMi_egoVgR-n4lfZTjBi0i_hgoVgR-YIahmtjBi0i_egbdzOQgAgAgAsZVggAgAositvYxgvkUnainf2f1ositvnPfRbsnainf2gLoPDtvYxgvbsYmdZf2f1oPDtvnPfRkUYmdZf2gLoopWPl5fdZTjXgNeudeoS9WPl5fdmtcpfzeudeoS9WPaHgjZTcpfzeuiioopWPaHgjmtjXgNeuiiodzbqovgAgAovQ1gAgAodzbqXRgAgAovQ1gAgAodzp6vOw4gAgAgAfXflodzp6QyPIgAgAgAfXgbodzxjgpsugAgAgAgSfXodzxjfXsugAgAgAfufXoWpl8ginJf4fngCfIg1oWpl8feY3gIfngCfIfLok8l9ghnHgIgSf_fIguok7l9ffY6f4gQf_fIfToczZpgBgfrXgfghf9geoczZpf_fhUpgfghf9fioWokVgiY3gIgZgEgvg1oWokVfenJf4gZgEgvfLoeSZmgfgfgAfhgAUpgAodzZkg-fhUpfhfhgDfhoeSZmfhfhgAfhgAUpgAodzZkfCgfrXfhfhgDgfoexZpgBgeUpfhfhf9geoexZpf_firXfhfhf9fioPRrjgcgwgAg4fhZpgboPRrjfkfQgAg4fhZpflok-kYghY5f4fuf9gsguok9kYffnGgIfwf-gtfToMdtingfZjrYLf3gsgVovItingfZcVn1gJgsgVoMdtiYggncVYLf3gsfrovItiYggnjrn1gJgsfroRArHgsfPZ9gOfTgIg1oRArHfUgxmDgOfTgIfLosurfgHgGZqgxfOgEgqosurff6f7mWgvfOgEfXoqlrJgrfPmCf5gtgHgvosJgchDhBgAfNf0bPfwoPZgbhHhBgAgzgQbPfsoPZgbe5e_gAgzgQbPgUosIgce-e_gAfNf1bPgOoqlrJfWgwZ-f6gsgGfSorRrnhXf6mWfPgrf8fZorQrneqgFZqfRgrf8gnoQUrnhef5Zpg4fVf7faoQUrneigHmXg4fVf7gmoPFgeg4gTbPgAfQf9fIoOWgpf9fjbPg4gvfyfLoQ1ghg0gkbPf8fSf6g3oQ1ghfMfckxf8fSf6fJoMSuYnjfQkUYLf4gfgSoMSuYYdgwbsYLf4gffuovTuYnjfQbsn1gIgfgSovTuYYdgwkUn1gIgffuoqugcgxgkk3f9gxf7gzoXomjgBmUfBgff3fYgeoXomjf_Zsg_gff3fYfioj-mjgBmTg_fhgJfYgeoj-mjf_ZtfBfhgJfYfioRLsdgpgplegAgpf7fXoRLsdfXfXaigAgpf7gpoqasdgpgpaigAfXf7fXoqasdfXfXlegAfXf7gpoqtgcfQfdbKf8gxf7fNotPgngHgdbPfPfSf1gpotPgnf5fikxfRfRf1fYoxRglfYf_aZgAgrgAgmoRLfrgjgxgAfNgRcAgQoRLfrfdfPgAfNgRcAfwowafvgff_ahgAffgAffoxcglgfgBlngAghgAffoXkj9gDZsfXfhf8gXgcoXkj9f9mUgpfhf8gXfkowQfvfYgBlfgAfqgAgmokDkCgDZtglgfgEgVgcokDkCf9mTfbgfgEgVfkouxmVgQi9gffPgPfXggouRmBfWdtf_f4gDfNfUovrl7fZiMfsf_gFgkgnouRk2fRiTgBgIgCgYfYouck2gtdkf_gRgEgYgkoyOasfYdqf6gAgBfpgmovKlVhGdDfhgxf2gYfqoyOasgfiWgGgAgBfqffotExzgMdUfsgpgJfygdoOixzgMdUgUfXf3fygdotExzf0isgUgpgJfyfjoOixzf0isfsfXf3fyfjoyrbXfaeAgSfaf7fWf-oy2bXgeh1fufff6fWgCotxkfgZeEgXgxgNgXgXotxkffnh9fpgvgNgXfpoybbsfveAfnfagLfsfqoymbtgLh1gZffgKfqgV",
  House: "o0toMmsf8f2ZBeMXGgOo0ln4Yuf8f2ZBeMXGgOoMGnLfxf1gAuaijYdgCow1lCpYVoXmnzbQjedcoX2mtY7WSf2fJgtZFZVoramdY-XygkglfEY7ZjoYFkipSpngPgNgBbVlIofenvlhmxasmGbfdsi_oM3ogZUcfZBY9lfeHfIovYn5Z8eIW9ZelNf-ejofhfAVnTpbZg1hobzgwomim3nDgjZtnkaofjgBoptpckqqYoaYNiYfFiKogfUCXFfub1f1r0fOf8oibXeXFsXknfLetjWfSoinoGa6bdZLZ0kMereZofnoVbIZ0m1mMcdeceLofbPdW4roccf1g_jMgKoPInol1ieYdn1c5fjgjognfxsCs4gAgAgAfqdbog9VAoacff3gAfxmBgdot6RyffgAgAYjgHdTgAouabKffgBgAn7gykQgAoSzbQffgAgAYFfOkLgAogneHpUTIgAgAgAhTgIoTZTGffgAgAndf0b_gAognfrUUTIgAgAgAfvhOoV5ZboSb6kLg1h7h1gVoxvfYf7gIgVt_hGfxgAoPufhf0gLf_Rme8gHf_oPbsfgwZ2gkfigShreRoqpRioCcRbzgLeBhxf8oYIfss6WZfxfzf-gLhgoYiS8n-f0kBf1jkgLgAorOZqoRcBb1fLeRhlgXom2U6n5jvkNf1h1eZgFoaEk4pBZPlUZ6g5gjffoqRfqs2XYgVgWgEgIhaoZ7s9fzmOg_eigeexhKoS5a5aKg7bZgMgDf6dmosBXlfcgAgBjqgAjGf_ooHcgpAj_kLg1hZewfooZKcepBkGb1fLereyfmoVNXGffgAgAi9gAcYgAowPfbi1hNgBrPhhgBf2oRlazVzfDksf0f_gFh9oYdfpTKpugKg3gFgJfGoRda9pHg0bcfvf_gHeDot0TYYLgHdTd3gGebiAov2bdoifNbqfFf8foh4ot0TRmtf5itd4gGeheHoQ9k8oheiahlxfAgLf6ovxbNV5gAgJh9gzkFfuoTcSraRfrccgDgGf9duouabRZzg1kRfvf9f5eDocqdRpQW9hTgIgIg3gEolYV8pygdm8gigAgFe6ob9VzpygWZNfegAgFe6oj0VHpnflZ5fjgAgGezoStazUlgjbOg9hhgLf-odhU-pnfrl-gdgAgGezoSubAqafdkmg9hhgLgCoa2frTaYvfvhOgKgAg6oabfws2m_gWilgTgBfLotQb4qiiFkJg7hPfaf4otSb7UdeAcJg7hSfXgIovBS5onf9j0f_gAf_eUovBTOWlgDb2f_gAgAhfotiTQVSefgAgAgAb1fyoTmS1pthngAgAgAcQgOoSks4k8hacygdfIfcerovmavqVd7b3fFe5gjgFotiS6p6hhgAgAgAcMgbovxbCn6gAf7etfNbmgToqifgTMoOfcfbf8f4fVogucrqTlHgJgAgAf_hHoSHSyoaf3cSgBgAf_ehon8fvs0l5fqdbfqgBfOoRVfbffgAgAYFfUgAgAoTsSpVSefgAgAgAccfyoTwskjpgLdDfBfLffhboSWSpWjgAgAhff1ccgAooEfrTbaYgReyf0gBg5osTTXp4hej0flhMfjgCovmayUqiAj3fFe-ghf7okpWAqmgdm1g3gvf9f9ocuV0qmgWZRfJfPf-f9oRat6i-efdsf3hifAf2okMVIqggxgAf9f-aAfPosOTSpDfzbwgLgAf9e6oUQa0VhfdkxfDgBf1fHogubAqEcff3gAgAf_hNotLarfbgAf_cWe2gAgAoTpWLbCfyepiTgAeqfNoThXlbKgedvdsf3g5fGoUQbHpfgjbhfEgBf0g5ogvbzrWa5f3gAf-g3gEos8bSqafdb3gBgAgAfEotCbcVgfhb1g9f_fzfHosTTQWIgSkNgLgAf-g5os7bSoogjkJf_gCgAg2oU_S8o2fyj5f1gAf-fHoUDavffgAgAdFe2gAgAolaV_oMfjZIfef-f-gfob-V2oLfqmvgif_f-gfoSJbFnJfNkdgQfUf4gBoU_SpWIgOcaf1gAf9g5oScvNkjd7gKgHf8gMegoSRa0Xxg-bRgMfWf3gAoT4sUiphhiUgJfEgngKovGbGnKfNbkfvgrf4gAoUZXGidgAcYgBg0gAf-oUZXGchgAjogBg0gAgCoSubdnKeikLgQfZfyf_bs6UffggAgAjLfHgAgAovFbZX1g1kKfvgqf4gBouWTOYEf9kKgBgrgAgAoUQrqhgdyeghmfZgdfkbUUTeffgAgAi9fHgAgAoRTsDjDemjOfjgagQgkotqWnkQgFezd5gEfFgiotrWwaxf7hcd4gEfLfcos1Xli8gAjGgNfMgAf8os1XlcAgAc7gSfMgAgCoufTAm7f0j8f_fWf-gAoSvTFm7f0b-gBgqf-gAoTASpX_f1cagDfWgCgAoQwfesHdYgHhdgXgDgqow_fKUge8gTi0gpf9gQoTcZWicfMeMgDg9fkgBoUXZIcigWeMf9e5fzgAos3ZHjCfqeNf8hHfygAotyZUb3g0ePgIfDfkgCowgfbsBdRf_etfugBgmoRAfeTHidf5hJgRgEfboUUVTiefHgAgAgAeLf-oUUVTchg5gAgAgAeLgCowQfJTRinftfJf2f-fjos6VzcKg5gAgAgAesgKos6Vzi1fHgAgAgAesf3",
};
const LETTERS = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_";
const [OUTSIDE, BOTH_SIDES, INSIDE, COINS, LID, LID_UNDERSIDE] = "obiclL";
const CHEST_HINGE_Y = 0.130931, CHEST_HINGE_Z = -0.436436, LID_OPEN = 1.85;
const LIGHT_COS = 0.731689, LIGHT_SIN = 0.681639, TINT_AMBIENT = 0x56607f, CRYSTAL_GLOW = 14, MODE_FLAT = 2;
const WIDE = 800, TALL = 650;
const INK = "#fff3da", DIM = "#a3978c", GOLD = "#ffd884", EYE = "#7fffd4";

const dot3 = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const plus = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (a) => a.map((v) => v / Math.hypot(...a));

function read(text) {
  const tiles = [], number = (at) => (LETTERS.indexOf(text[at]) * 64 + LETTERS.indexOf(text[at + 1]) - 2048) / 1800;
  for (let at = 0; at < text.length; at += 19) {
    const [middle, right, down] = [1, 7, 13].map((from) => [0, 2, 4].map((k) => number(at + from + k)));
    tiles.push({ kind: text[at], middle, right, down });
  }
  return tiles;
}

const models = Object.fromEntries(Object.entries(TILES).map(([name, text]) => [name, read(text)]));

const swing = ([x, y, z], angle) => [x, y * Math.cos(angle) + z * Math.sin(angle), z * Math.cos(angle) - y * Math.sin(angle)];

// Every tile where it is now, whether the watch paints it, and the colour its light gives it.
function placed(view, engine, name, eye, light) {
  const t = view.mLidT, lid = t * t * (3 - 2 * t) * LID_OPEN, hinge = [0, CHEST_HINGE_Y, CHEST_HINGE_Z], tints = engine.mTint;
  return models[name].map(({ kind, middle, right, down }, i) => {
    if (kind === LID || kind === LID_UNDERSIDE) {
      middle = plus(swing(plus(middle, hinge, -1), lid), hinge);
      right = swing(right, lid);
      down = swing(down, lid);
    }
    let facing = unit(cross(down, right));
    const towards = dot3(plus(eye, middle, -1), facing) > 0, shut = lid <= 0.001 && (kind === INSIDE || kind === COINS || kind === LID_UNDERSIDE);
    if (kind === BOTH_SIDES && !towards) facing = facing.map((v) => -v);
    const lit = dot3(facing, light), level = Math.max(name === "Crystal" ? CRYSTAL_GLOW : -1, lit > 0 ? Math.trunc(lit * 31) : -1);
    return { i, middle, right, down, facing, shut, seen: !shut && (towards || kind === BOTH_SIDES), tint: kind === COINS ? 0xffffff : level < 0 ? TINT_AMBIENT : tints[level] };
  });
}

const camera = (yaw, pitch) => ({
  across: [Math.cos(yaw), 0, -Math.sin(yaw)],
  down: [Math.sin(yaw) * Math.sin(pitch), -Math.cos(pitch), Math.cos(yaw) * Math.sin(pitch)],
  back: [Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch)],
});

function say(ctx, px, words, x, y, { colour = INK, align = "left", big = false } = {}) {
  ctx.font = `${big ? "bold " : ""}${Math.max(big ? 18 : 14, 11 * px)}px sans-serif`;
  ctx.textAlign = align;
  ctx.fillStyle = colour;
  ctx.fillText(words, x, y);
}

function path(ctx, points) {
  ctx.beginPath();
  for (const [x, y] of points) ctx.lineTo(x, y);
  ctx.closePath();
}

const dim = (tint, k) => [16, 8, 0].reduce((all, shift) => all | Math.trunc((tint >> shift & 255) * k) << shift, 0);

// The light moves slowly, so most pictures keep their colour from one draw to the next.
const lit = { front: new WeakMap(), back: new WeakMap() };
function tinted(picture, tint, side) {
  const { width: w, height: h } = picture, kept = lit[side].get(picture);
  if (kept?.tint === tint) return kept.copy;
  const copy = kept?.copy ?? new OffscreenCanvas(w, h), pen = copy.getContext("2d");
  pen.globalCompositeOperation = "copy";
  pen.drawImage(picture, 0, 0);
  pen.globalCompositeOperation = "multiply";
  pen.fillStyle = `#${tint.toString(16).padStart(6, "0")}`;
  pen.fillRect(0, 0, w, h);
  pen.globalCompositeOperation = "destination-in";
  pen.drawImage(picture, 0, 0);
  lit[side].set(picture, { tint, copy });
  return copy;
}

function drawTiles(ctx, px, tiles, pictures, { across, down, back }, [cx, cy], scale, apart) {
  const at = (p) => [cx + dot3(p, across) * scale, cy + dot3(p, down) * scale];
  const spread = tiles.filter((tile) => !tile.shut).map((tile) => ({ ...tile, middle: plus(plus(tile.middle, tile.middle, apart), tile.facing, apart * 0.3) }));
  for (const { i, middle, right, down: low, facing, seen, tint } of spread.sort((a, b) => dot3(a.middle, back) - dot3(b.middle, back))) {
    const [x, y] = at(middle), [rx, ry] = at(plus(middle, right)), [lx, ly] = at(plus(middle, low)), ux = rx - x, uy = ry - y, vx = lx - x, vy = ly - y;
    if (seen) {
      const picture = pictures[i], w = picture.width - 2, h = picture.height - 2;
      ctx.save();
      ctx.transform(2 * ux / w, 2 * uy / w, 2 * vx / h, 2 * vy / h, x - ux - vx, y - uy - vy);
      ctx.drawImage(dot3(facing, back) < 0 ? tinted(picture, dim(tint, 0.35), "back") : tinted(picture, tint, "front"), -1, -1);
      ctx.restore();
    } else {
      path(ctx, [[x - ux - vx, y - uy - vy], [x + ux - vx, y + uy - vy], [x + ux + vx, y + uy + vy], [x - ux + vx, y - uy + vy]]);
      ctx.fillStyle = "#6a5a7820";
      ctx.fill();
      ctx.strokeStyle = "#a898b890";
      ctx.lineWidth = px;
      ctx.stroke();
    }
  }
  return at;
}

function lamp(ctx, px, [x, y]) {
  const glow = ctx.createRadialGradient(x, y, 0, x, y, 22);
  glow.addColorStop(0, "#fff4cc");
  glow.addColorStop(0.35, "#ffd884");
  glow.addColorStop(1, "#ffd88400");
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(x, y, 22, 0, 2 * Math.PI);
  ctx.fill();
  say(ctx, px, "light", x + 16, y + 5, { colour: GOLD });
}

function sheet(ctx, tiles, pictures, left, top, w, h) {
  const order = tiles.map(({ i, seen }) => ({ picture: pictures[i], seen })).sort((a, b) => b.picture.height - a.picture.height);
  const lay = (scale) => {
    let x = 0, y = 0, row = 0;
    const spots = order.map(({ picture, seen }) => {
      const wide = picture.width * scale, high = picture.height * scale;
      if (x + wide > w) { x = 0; y += row + 3; row = 0; }
      const spot = [picture, seen, left + x, top + y, wide, high];
      x += wide + 3;
      row = Math.max(row, high);
      return spot;
    });
    return y + row <= h ? spots : null;
  };
  let scale = 0.7, spots;
  while (!(spots = lay(scale))) scale *= 0.94;
  for (const [picture, seen, x, y, wide, high] of spots) {
    ctx.globalAlpha = seen ? 1 : 0.18;
    ctx.drawImage(picture, x, y, wide, high);
  }
  ctx.globalAlpha = 1;
}

export default [{
  name: "Faces",
  size: ({ view }) => (view.mEngine && view.mEngine.mCells.length ? [WIDE, TALL] : null),
  draw(ctx, { view }, px) {
    const { mEngine: engine, mYaw: yaw, mPitch: pitch, mDist: dist, mLightAz: az } = view, name = engine.mMesh ? engine.mMesh.mName : "Chest";
    const pictures = engine.mCells, watch = camera(yaw, pitch), eye = watch.back.map((v) => v * dist), light = [LIGHT_COS * Math.sin(az), LIGHT_SIN, LIGHT_COS * Math.cos(az)];
    const tiles = placed(view, engine, name, eye, light), painted = tiles.filter((tile) => tile.seen).length, flat = view.mMode === MODE_FLAT;
    ctx.fillStyle = "#17121a";
    ctx.fillRect(0, 0, WIDE, TALL);
    ctx.imageSmoothingEnabled = true;
    say(ctx, px, `${name}: ${tiles.length} flat pictures in space. The watch paints only the ${painted} that face you`, 20, 30, { big: true });

    say(ctx, px, "From your side, pulled apart", 20, 62);
    lamp(ctx, px, drawTiles(ctx, px, tiles, pictures, watch, [210, 280], 132, 0.38)(plus([0, 0, 0], light, 1.55)));

    say(ctx, px, "From behind: outlines are what the watch leaves out", 420, 62);
    const behind = camera(yaw + 2.15, 0.42), middle = [650, 290], scale = 88, eyeOf = (p) => [middle[0] + dot3(p, behind.across) * scale, middle[1] + dot3(p, behind.down) * scale];
    const reach = engine.mW / 2 / engine.mFocal * dist, [ex, ey] = eyeOf(eye);
    const frame = Array.from({ length: 40 }, (_, n) => eyeOf(plus(watch.across.map((v) => v * reach * Math.cos(n * Math.PI / 20)), watch.down, reach * Math.sin(n * Math.PI / 20))));
    path(ctx, frame);
    ctx.fillStyle = "#7fffd410";
    ctx.fill();
    ctx.strokeStyle = "#7fffd480";
    ctx.lineWidth = px;
    ctx.stroke();
    for (const n of [0, 10, 20, 30]) { path(ctx, [[ex, ey], frame[n]]); ctx.stroke(); }
    lamp(ctx, px, drawTiles(ctx, px, tiles, pictures, behind, middle, scale, 0)(plus([0, 0, 0], light, 1.55)));
    ctx.fillStyle = EYE;
    ctx.beginPath();
    ctx.arc(ex, ey, 8, 0, 2 * Math.PI);
    ctx.fill();
    say(ctx, px, "you", ex, ey - 14, { colour: EYE, align: "center" });

    say(ctx, px, flat ? "All its pictures. Flat mode paints each face in one colour instead" : "All its pictures. The bright ones are on the watch now", 20, 500);
    sheet(ctx, flat ? tiles.map((tile) => ({ ...tile, seen: false })) : tiles, pictures, 20, 512, WIDE - 40, 126);
  },
}];
