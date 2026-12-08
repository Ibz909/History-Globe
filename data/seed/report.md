# Seed dataset report

Generated 2026-11-29T13:52:50+00:00 by `uv run python -m pipeline.build`. Facts from Wikidata (CC0); categories are editorial; no prose. Every record has status `imported` (none is owner-verified).

## Summary
- Events: **433** · rejected: 1 · duplicates: 0 · redirects followed: 0
- Europe share: **25%** (target ≤ 30%)
- Missing continents: none
- Missing periods: none
- Missing categories: none
- Uncertain dates (several values on Wikidata): 10
- Approximate dates (circa / coarse precision): 9
- Without coordinates (unmapped): 191
- With a content notice: 6
- Images: 377 kept of 384 found on Wikidata (6 rejected by the licence policy or missing); 72 are CC BY-SA

## Continent by period
| | prehistory | ancient | medieval | early-modern | modern | contemporary | Total |
|---|---|---|---|---|---|---|---|
| Africa | · | 4 | 3 | 3 | 17 | 16 | 43 |
| Asia | 1 | 18 | 27 | 15 | 22 | 31 | 114 |
| Europe | 1 | 14 | 17 | 19 | 43 | 14 | 108 |
| North America | · | · | 2 | 9 | 33 | 18 | 62 |
| South America | · | · | 1 | 4 | 12 | 5 | 22 |
| Oceania | 1 | 1 | · | · | 12 | 10 | 24 |
| Antarctica | · | · | · | · | 1 | · | 1 |
| unknown | 1 | 2 | 2 | 11 | 13 | 30 | 59 |
| **Total** | 4 | 39 | 52 | 61 | 153 | 124 | 433 |

## Continent by category
| | wars | politics | empires | science | inventions | exploration | art | religion | disasters | economy | social | space | Total |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Africa | 21 | 5 | 2 | 2 | 2 | · | 2 | · | · | 1 | 8 | · | 43 |
| Asia | 54 | 11 | 14 | · | 3 | · | 4 | 9 | 13 | · | 5 | 1 | 114 |
| Europe | 43 | 18 | 4 | 2 | 6 | 3 | 5 | 8 | 8 | 3 | 7 | 1 | 108 |
| North America | 14 | 9 | 2 | 5 | 5 | 2 | 3 | · | 3 | 7 | 8 | 4 | 62 |
| South America | 11 | 3 | 3 | · | 1 | · | 2 | · | 1 | · | 1 | · | 22 |
| Oceania | 7 | 3 | · | 1 | 1 | · | 2 | · | 6 | · | 4 | · | 24 |
| Antarctica | · | · | · | · | · | 1 | · | · | · | · | · | · | 1 |
| unknown | 1 | 4 | 1 | 6 | 1 | 9 | · | 5 | 1 | 6 | 5 | 20 | 59 |
| **Total** | 151 | 53 | 26 | 16 | 19 | 15 | 18 | 22 | 32 | 17 | 38 | 26 | 433 |

Periods are conventional and approximate (data/reference/periods.json). Continent comes from the event's own point (Natural Earth polygons), else its modern country, else Wikidata P30.

## Review lists

### Editorial category differs from the instance-of mapping (31)
- Q1273506 Battle of Muye: chose `empires`, mapping suggests wars
- Q179670 Battle of Gaugamela: chose `empires`, mapping suggests wars
- Q319124 Battle of Ipsus: chose `empires`, mapping suggests wars
- Q1349891 Battle of Gaixia: chose `empires`, mapping suggests wars
- Q160387 Battle of Actium: chose `empires`, mapping suggests wars
- Q486124 Battle of Badr: chose `religion`, mapping suggests wars
- Q504172 Battle of Guadalete: chose `empires`, mapping suggests wars
- Q253774 An Lushan Rebellion: chose `wars`, mapping suggests social
- Q26493 Battle of Dandanaqan: chose `empires`, mapping suggests wars
- Q456993 Siege of Jerusalem: chose `religion`, mapping suggests wars
- Q1750892 Siege of Constantinople: chose `empires`, mapping suggests wars
- Q2092093 Mongol invasions and conquests: chose `empires`, mapping suggests wars
- Q1319855 Battle of Kirina: chose `empires`, mapping suggests wars
- Q1078359 Battle of Yamen: chose `empires`, mapping suggests wars
- Q209387 Battle of Ankara: chose `empires`, mapping suggests wars
- Q4110453 Capture of Malacca: chose `empires`, mapping suggests wars
- Q537923 Battle of Ridaniya: chose `empires`, mapping suggests wars
- Q593267 Fall of Tenochtitlan: chose `empires`, mapping suggests wars
- Q605321 Battle of Panipat: chose `empires`, mapping suggests wars
- Q1425362 Battle of Cajamarca: chose `empires`, mapping suggests wars
- Q1233121 Pilgrimage of Grace: chose `religion`, mapping suggests social
- Q2398589 Siege of Cusco: chose `empires`, mapping suggests wars
- Q589285 Battle of Tondibi: chose `empires`, mapping suggests wars
- Q234188 Battle of Sekigahara: chose `politics`, mapping suggests wars
- Q203233 Battle of Plassey: chose `empires`, mapping suggests wars
- Q1145411 Grito de Dolores: chose `politics`, mapping suggests social
- Q1564366 Second voyage of HMS Beagle: chose `science`, mapping suggests exploration
- Q239060 Arab Revolt: chose `politics`, mapping suggests social
- Q194284 General Agreement on Tariffs and Trade: chose `economy`, mapping suggests politics
- Q49101 Suez Crisis: chose `politics`, mapping suggests wars
- Q182817 Velvet Revolution: chose `social`, mapping suggests politics

### No instance-of class in the category mapping (114)
- Q76026 Greco-Persian Wars (series of wars)
- Q48584 Rosetta Stone (Überrest, bilingual inscription, stele, Epigraphic monument)
- Q180764 Edict of Milan (rescript, edict)
- Q131482 Hijra (travel, emigration)
- Q582948 Norse colonization of North America (historical period)
- Q51649 First Crusade (religious war)
- Q51655 Third Crusade (religious war)
- Q51656 Fourth Crusade (religious war)
- Q922668 Mir (urban settlement in Belarus, city, urban-type settlement)
- Q794210 Aztec Triple Alliance (historical country)
- Q157506 Ninety-five Theses (text, document)
- Q536822 Diet of Worms (diet, Imperial Diet)
- Q1763918 Inca Civil War (war of succession)
- Q154577 Peace of Augsburg (peace treaty)
- Q179684 Spanish Armada (armada)
- Q179788 Edict of Nantes (edict of French kingdom)
- Q2517983 Galileo affair (trial)
- Q1547791 Pueblo Revolt (revolt)
- Q2001581 1707 Hōei earthquake (Nankai megathrust earthquake)
- Q12444025 Indian independence movement (independentism)
- Q3537645 transit of Venus, 1769 (transit of Venus)
- Q40949 American Revolutionary War (war of national liberation)
- Q6539 Storming of the Bastille (historical event, storming)
- Q193547 Reign of Terror (historical period)
- Q68750 Mexican War of Independence (war of national liberation)
- Q193155 Louisiana Purchase (transfer of sovereignty)
- Q3591483 1815 eruption of Mount Tambora (Ohio University)
- Q1548600 Independence of Brazil (independentism, civic holiday)
- Q2144114 Rainhill Trials (competition)
- Q472802 Treaty of Waitangi (contract)
- Q3588 European Revolutions of 1848 (revolutionary wave)
- Q2736155 Seneca Falls Convention (convention)
- Q991162 Woodstock (city in the United States)
- Q2395922 transatlantic telegraph cable (no P31)
- Q391358 Emancipation Proclamation (United States executive order, presidential proclamation)
- Q8707 Meiji Restoration (reform)
- Q133132 Paris Commune (social experiment, insurgency, organization, group action, administrative territorial entity, commune)
- Q695566 Panic of 1873 (economic crisis)
- Q13582 Berlin Conference (international conference)
- Q154844 Michelson–Morley experiment (physics experiment, experimentum crucis)
- Q1519167 Lei Áurea (statute)
- Q243 Eiffel Tower (lattice tower, observation tower, architectural landmark)
- Q205751 Venice Biennale (biennale, film festival, exhibition, art exhibition, foundation, archives, collection)
- Q208127 Battle of Tsushima (naval warfare)
- Q844449 Panic of 1907 (economic crisis)
- Q125953 Tunguska event (explosion)
- Q695052 hyperinflation in the Weimar Republic (hyperinflation)
- Q361 World War I (world war, historical period)
- Q253224 Armistice of Compiègne (armistice)
- Q825865 Pan-African Congress (convention)
- Q65041294 Eddington experiment (experiment)
- Q8736 Treaty of Versailles (peace treaty, multilateral treaty)
- Q274498 1923 Great Kantō Earthquake (Kantō earthquakes)
- Q48432 1930 FIFA World Cup (sports season)
- Q242099 Mukden incident (armed conflict, incident)
- Q46333 Long March (withdrawal)
- Q127050 Manhattan Project (military project, task, group of humans, experiment, megaproject)
- Q362 World War II (world war, historical period)
- Q186050 Green Revolution (no P31)
- Q154720 Battle of Britain (dogfight)
- Q1992677 Quit India Movement (political movement)
- Q1194052 Bretton Woods Conference (international conference)
- Q161227 Yalta Conference (summit)
- Q488 atomic bombings of Hiroshima and Nagasaki (dyad, aerial bombing of a city)
- Q6540361 surrender of Japan (capitulation)
- Q569545 Operation Crossroads (nuclear test series)
- Q4576 Marshall Plan (public policy, Act of Congress in the United States, plan)
- Q151349 Berlin Blockade (blockade)
- Q10872057 proclamation of the People's Republic of China (ceremony, national foundation)
- Q132515 1950 FIFA World Cup (sports season)
- Q2663784 Festival of Britain (festival, temporary exhibition)
- Q476855 Mau Mau rebellion (insurgency)
- Q11264 Cuban Revolution (Rigmor)
- Q200790 Algerian War (war of independence, war of national liberation)
- Q208191 Asian–African Conference (convention)
- Q167457 Treaty of Rome (constitutive treaty, treaty of the European Union)
- Q1932 space race (competition, space exploration, race to space)
- Q49901 Explorer 1 (artificial satellite)
- Q1159927 Luna 2 (lunar lander, research satellite)
- Q942814 Luna 3 (lunar probe, flyby probe)
- Q387647 Year of Africa (year)
- Q1773926 Congo Crisis (armed conflict, crisis)
- Q1780216 Angolan War of Independence (war of national liberation)
- Q538790 Freedom Riders (demonstration, caravan)
- Q108529701 construction of the Berlin Wall (construction)
- Q191703 Organisation of African Unity (international organization, intergovernmental organization)
- Q1639868 Rivonia Trial (trial)
- Q1061891 Selma to Montgomery marches (demonstration)
- Q1159933 Luna 9 (lunar lander)
- Q4825132 1967 Australian referendum (Aboriginals) (referendum)
- Q162401 Prague Spring (Chichester)
- Q211761 Salyut 1 (space station, space laboratory)
- Q190776 Skylab (space laboratory, space station)
- Q316817 1973 oil crisis (oil crisis, economic crisis)
- Q45178 Sydney Opera House (opera house, architectural landmark, historical cultural heritage site)
- Q208759 Apollo–Soyuz (human spaceflight program, NASA program, Soviet space program)
- Q460731 sinking of the Rainbow Warrior (bomb attack, maritime disaster, manslaughter, covert operation)
- Q1274389 People Power Revolution (nonviolent revolution, United States involvement in regime change, Bourgeois revolution)
- Q69163529 fall of the Berlin Wall (historical event, demolition)
- Q192446 Human Genome Project (research program, genome project)
- Q2513 Hubble Space Telescope (space telescope)
- Q5167679 dissolution of the Soviet Union (dissolution of an administrative territorial entity, end cause)
- Q11146 Maastricht Treaty (treaty of the European Union)
- Q1501525 Mabo v Queensland (No 2) (legal case)
- Q217634 Voyager 1 (extended play)
- Q181574 North American Free Trade Agreement (trade bloc, free trade agreement)
- Q10257 Channel Tunnel (international tunnel, undersea tunnel, railway tunnel)
- Q80880 1997 Asian financial crisis (financial crisis)
- Q896666 2007–2008 financial crisis (financial crisis)
- Q49011 Chandrayaan-1 (lunar orbiter)
- Q838278 Black Saturday bushfires (bushfires in Australia)
- Q12495 Burj Khalifa (skyscraper, architectural landmark)
- Q176883 2010 FIFA World Cup (sports season)
- Q46959 Tunisian revolution (civil resistance)

### Uncertain dates (10)
- Q31900 Battle of Marathon: 3 values on Wikidata (P585)
- Q178850 Battle of Salamis: 2 values on Wikidata (P585)
- Q2411998 eruption of Mount Vesuvius in 79: 2 values on Wikidata (P585)
- Q428369 Battle of Nagashino: 2 values on Wikidata (P585)
- Q3537645 transit of Venus, 1769: 2 values on Wikidata (P585)
- Q689128 Haitian Revolution: 2 values on Wikidata (P580)
- Q46362 Congress of Vienna: 2 values on Wikidata (P580)
- Q243 Eiffel Tower: 2 values on Wikidata (P1619)
- Q488 atomic bombings of Hiroshima and Nagasaki: 2 values on Wikidata (P585)
- Q2998924 1987 Fijian coups d'état: 2 values on Wikidata (P585)

### Unmapped (no coordinates on Wikidata) (191)
- Q1273506 Battle of Muye
- Q76026 Greco-Persian Wars
- Q714557 Kalinga War
- Q6271 Second Punic War
- Q48584 Rosetta Stone
- Q6334 Third Punic War
- Q180764 Edict of Milan
- Q131482 Hijra
- Q1265740 Synod of Whitby
- Q253774 An Lushan Rebellion
- Q187201 Second Council of Nicaea
- Q65534609 Coronation of Charlemagne
- Q582948 Norse colonization of North America
- Q51648 East-West Schism
- Q49964 Council of Clermont
- Q51649 First Crusade
- Q51655 Third Crusade
- Q51656 Fourth Crusade
- Q2092093 Mongol invasions and conquests
- Q3771259 first voyage of Christopher Columbus
- Q180897 Treaty of Tordesillas
- Q537923 Battle of Ridaniya
- Q157506 Ninety-five Theses
- Q1225170 Magellan-Elcano expedition
- Q2889965 Battle of Shimbra Kure
- Q1233121 Pilgrimage of Grace
- Q172991 Council of Trent
- Q154577 Peace of Augsburg
- Q589285 Battle of Tondibi
- Q179788 Edict of Nantes
- Q2517983 Galileo affair
- Q219217 tulip mania
- Q696217 Shimabara Rebellion
- Q1752752 Battle of Mbwila
- Q1547791 Pueblo Revolt
- Q189508 Glorious Revolution
- Q12444025 Indian independence movement
- Q3178839 first voyage of James Cook
- Q3537645 transit of Venus, 1769
- Q2881842 second voyage of James Cook
- Q40949 American Revolutionary War
- Q2750283 third voyage of James Cook
- Q1806552 Rebellion of Túpac Amaru II
- Q1419429 First Fleet
- Q6534 French Revolution
- Q1151917 Women's March on Versailles
- Q689128 Haitian Revolution
- Q193547 Reign of Terror
- Q68750 Mexican War of Independence
- Q78994 Napoleonic Wars
- Q193155 Louisiana Purchase
- Q1548600 Independence of Brazil
- Q375044 Stockton and Darlington Railway
- Q1398696 Liverpool and Manchester Railway
- Q1564366 Second voyage of HMS Beagle
- Q191282 First Opium War
- Q1545405 New Zealand Wars
- Q1356165 discovery of Neptune
- Q3588 European Revolutions of 1848
- Q2736155 Seneca Falls Convention
- Q192408 Taiping Rebellion
- Q418151 Second Opium War
- Q2395922 transatlantic telegraph cable
- Q589331 Burke and Wills expedition
- Q8676 American Civil War
- Q391358 Emancipation Proclamation
- Q2888589 Battle of Gate Pa
- Q58947 Paraguayan War
- Q8707 Meiji Restoration
- Q695566 Panic of 1873
- Q228911 Anglo-Zulu War
- Q152004 War of the Pacific
- Q154844 Michelson–Morley experiment
- Q1519167 Lei Áurea
- Q1964751 Nansen's Fram expedition (1893–1896)
- Q10931943 Overthrow of the Hawaiian Kingdom
- Q178687 First Sino-Japanese War
- Q989115 First Italo-Ethiopian War
- Q422082 Philippine Revolution
- Q8080 1896 Summer Olympics
- Q142107808 Battle of Saratoga
- Q150229 Boxer Rebellion
- Q356920 War of the Golden Stool
- Q58767 Trans-Siberian railway
- Q159950 Russo-Japanese War
- Q705553 Majimaji War
- Q844449 Panic of 1907
- Q8414 Amundsen's South Pole expedition
- Q214426 Mexican Revolution
- Q190517 Xinhai Revolution
- Q695052 hyperinflation in the Weimar Republic
- Q361 World War I
- Q221967 Brusilov Offensive
- Q239060 Arab Revolt
- Q42976 October Revolution
- Q825865 Pan-African Congress
- Q65041294 Eddington experiment
- Q8736 Treaty of Versailles
- Q201684 Wall Street crash of 1929
- Q239344 Salt March
- Q48432 1930 FIFA World Cup
- Q46333 Long March
- Q94916 Second Italo-Ethiopian War
- Q127050 Manhattan Project
- Q362 World War II
- Q150812 1939 Invasion of Poland
- Q186050 Green Revolution
- Q1992677 Quit India Movement
- Q1194052 Bretton Woods Conference
- Q1332160 Indonesian National Revolution
- Q66666935 Kon-Tiki expedition
- Q129053 partition of India
- Q194284 General Agreement on Tariffs and Trade
- Q4576 Marshall Plan
- Q10872057 proclamation of the People's Republic of China
- Q132515 1950 FIFA World Cup
- Q8663 Korean War
- Q2663784 Festival of Britain
- Q476855 Mau Mau rebellion
- Q1182666 Defiance Campaign
- Q4567715 1953 British Mount Everest Expedition
- Q11264 Cuban Revolution
- Q200790 Algerian War
- Q164348 Hungarian Revolution of 1956
- Q49101 Suez Crisis
- Q167457 Treaty of Rome
- Q80811 Sputnik 1
- Q1932 space race
- Q190555 Sputnik 2
- Q49901 Explorer 1
- Q1159927 Luna 2
- Q942814 Luna 3
- Q387647 Year of Africa
- Q1773926 Congo Crisis
- Q1780216 Angolan War of Independence
- Q182524 Vostok 1
- Q538790 Freedom Riders
- Q623903 Mercury-Redstone 3
- Q108529701 construction of the Berlin Wall
- Q498533 Mercury-Atlas 6
- Q169789 Second Vatican Council
- Q191703 Organisation of African Unity
- Q269668 Vostok 6
- Q164338 Shinkansen
- Q8420 1964 Summer Olympics
- Q1061891 Selma to Montgomery marches
- Q722791 Voskhod 2
- Q747769 Gemini 4
- Q1159933 Luna 9
- Q4825132 1967 Australian referendum (Aboriginals)
- Q829875 Nigerian Civil War
- Q162401 Prague Spring
- Q8429 1968 Summer Olympics
- Q184201 Apollo 8
- Q43653 Apollo 11
- Q182252 Apollo 13
- Q245551 1970 Bhola cyclone
- Q371394 Bangladesh Liberation War
- Q211761 Salyut 1
- Q190776 Skylab
- Q856670 1973 Chilean coup d'état
- Q316817 1973 oil crisis
- Q245544 Cyclone Tracy
- Q208759 Apollo–Soyuz
- Q153081 Soweto uprising
- Q25040886 FESTAC 77
- Q126065 Iranian Revolution
- Q82664 Iran–Iraq War
- Q217543 STS-1
- Q1274389 People Power Revolution
- Q2998924 1987 Fijian coups d'état
- Q8470 1988 Summer Olympics
- Q182817 Velvet Revolution
- Q192446 Human Genome Project
- Q2513 Hubble Space Telescope
- Q37643 Gulf War
- Q11146 Maastricht Treaty
- Q1501525 Mabo v Queensland (No 2)
- Q217634 Voyager 1
- Q181574 North American Free Trade Agreement
- Q957012 1994 South African general election
- Q80880 1997 Asian financial crisis
- Q25271 International Space Station
- Q8544 2000 Summer Olympics
- Q378417 Shenzhou 5
- Q896666 2007–2008 financial crisis
- Q8567 2008 Summer Olympics
- Q49011 Chandrayaan-1
- Q176883 2010 FIFA World Cup
- Q33761 Arab Spring
- Q46959 Tunisian revolution

### Images not used (6)
- Q302519 `COLLECTIE TROPENMUSEUM De slag bij Adua TMnr 5956-2.jpg`: CC licence without a named creator to attribute
- Q386230 `The National geographic magazine (1902) (14595295848).jpg`: licence not accepted (No restrictions)
- Q126065 `Mass demonstration in Iran, date unknown.jpg`: licence not accepted (GFDL)
- Q1752752 `KingdomKongo1711.png`: CC licence without a named creator to attribute
- Q1780216 `Sempreatentos...aoperigo!.jpg`: licence not accepted (Copyrighted free use)
- Q49011 `Chandrayaan-1-01.jpg`: licence not accepted (GODL-India)

### Rejected (1)
- Q217043 Olduvai Gorge: no usable date on Wikidata

### Duplicates (0)

### Redirects followed (0)
