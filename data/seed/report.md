# Seed dataset report

Generated 2026-11-28T21:53:07+00:00 by `uv run python -m pipeline.build`. Facts from Wikidata (CC0); categories are editorial; no prose. Every record has status `imported` (none is owner-verified).

## Summary
- Events: **176** · rejected: 0 · duplicates: 0 · redirects followed: 0
- Europe share: **26%** (target ≤ 30%)
- Missing continents: none
- Missing periods: none
- Missing categories: none
- Uncertain dates (several values on Wikidata): 5
- Approximate dates (circa / coarse precision): 5
- Without coordinates (unmapped): 61
- With a content notice: 3

## Continent by period
| | prehistory | ancient | medieval | early-modern | modern | contemporary | Total |
|---|---|---|---|---|---|---|---|
| Africa | · | 2 | 3 | 2 | 7 | 6 | 20 |
| Asia | 1 | 9 | 12 | 7 | 4 | 11 | 44 |
| Europe | · | 8 | 6 | 12 | 17 | 3 | 46 |
| North America | · | · | · | 3 | 11 | 7 | 21 |
| South America | · | · | · | 4 | 5 | 4 | 13 |
| Oceania | · | 1 | · | · | 5 | 5 | 11 |
| unknown | 1 | 2 | 2 | 6 | 4 | 6 | 21 |
| **Total** | 2 | 22 | 23 | 34 | 53 | 42 | 176 |

## Continent by category
| | wars | politics | empires | science | inventions | exploration | art | religion | disasters | economy | social | space | Total |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Africa | 10 | 2 | 1 | · | 2 | · | 1 | · | · | 1 | 3 | · | 20 |
| Asia | 19 | 5 | 6 | · | 1 | · | 1 | 4 | 7 | · | 1 | · | 44 |
| Europe | 13 | 9 | 3 | 2 | 1 | 1 | 3 | 4 | 6 | 1 | 3 | · | 46 |
| North America | 2 | 1 | 1 | 2 | 3 | · | 1 | · | 1 | 3 | 6 | 1 | 21 |
| South America | 3 | 3 | 3 | · | 1 | · | 1 | · | 1 | · | 1 | · | 13 |
| Oceania | 1 | 3 | · | 1 | 1 | · | 1 | · | 2 | · | 2 | · | 11 |
| unknown | · | 1 | · | 3 | · | 4 | · | 5 | 1 | 1 | 1 | 5 | 21 |
| **Total** | 48 | 24 | 14 | 8 | 9 | 5 | 8 | 13 | 18 | 6 | 17 | 6 | 176 |

Periods are conventional and approximate (data/reference/periods.json). Continent comes from the event's own point (Natural Earth polygons), else its modern country, else Wikidata P30.

## Review lists

### Editorial category differs from the instance-of mapping (14)
- Q1273506 Battle of Muye: chose `empires`, mapping suggests wars
- Q179670 Battle of Gaugamela: chose `empires`, mapping suggests wars
- Q160387 Battle of Actium: chose `empires`, mapping suggests wars
- Q486124 Battle of Badr: chose `religion`, mapping suggests wars
- Q253774 An Lushan Rebellion: chose `wars`, mapping suggests social
- Q1319855 Battle of Kirina: chose `empires`, mapping suggests wars
- Q593267 Fall of Tenochtitlan: chose `empires`, mapping suggests wars
- Q605321 Battle of Panipat: chose `empires`, mapping suggests wars
- Q1425362 Battle of Cajamarca: chose `empires`, mapping suggests wars
- Q2398589 Siege of Cusco: chose `empires`, mapping suggests wars
- Q234188 Battle of Sekigahara: chose `politics`, mapping suggests wars
- Q203233 Battle of Plassey: chose `empires`, mapping suggests wars
- Q1564366 Second voyage of HMS Beagle: chose `science`, mapping suggests exploration
- Q49101 Suez Crisis: chose `politics`, mapping suggests wars

### No instance-of class in the category mapping (25)
- Q180764 Edict of Milan (rescript, edict)
- Q131482 Hijra (travel, emigration)
- Q157506 Ninety-five Theses (text, document)
- Q536822 Diet of Worms (diet, Imperial Diet)
- Q1763918 Inca Civil War (war of succession)
- Q179684 Spanish Armada (armada)
- Q179788 Edict of Nantes (edict of French kingdom)
- Q2517983 Galileo affair (trial)
- Q6539 Storming of the Bastille (historical event, storming)
- Q1548600 Independence of Brazil (independentism, civic holiday)
- Q472802 Treaty of Waitangi (contract)
- Q2736155 Seneca Falls Convention (convention)
- Q8707 Meiji Restoration (reform)
- Q133132 Paris Commune (social experiment, insurgency, organization, group action, administrative territorial entity, commune)
- Q13582 Berlin Conference (international conference)
- Q125953 Tunguska event (explosion)
- Q274498 1923 Great Kantō Earthquake (Kantō earthquakes)
- Q48432 1930 FIFA World Cup (sports season)
- Q1194052 Bretton Woods Conference (international conference)
- Q10872057 proclamation of the People's Republic of China (ceremony, national foundation)
- Q208191 Asian–African Conference (convention)
- Q167457 Treaty of Rome (constitutive treaty, treaty of the European Union)
- Q208759 Apollo–Soyuz (human spaceflight program, NASA program, Soviet space program)
- Q460731 sinking of the Rainbow Warrior (bomb attack, maritime disaster, manslaughter, covert operation)
- Q69163529 fall of the Berlin Wall (historical event, demolition)

### Uncertain dates (5)
- Q31900 Battle of Marathon: 3 values on Wikidata (P585)
- Q2411998 eruption of Mount Vesuvius in 79: 2 values on Wikidata (P585)
- Q689128 Haitian Revolution: 2 values on Wikidata (P580)
- Q46362 Congress of Vienna: 2 values on Wikidata (P580)
- Q2998924 1987 Fijian coups d'état: 2 values on Wikidata (P585)

### Unmapped (no coordinates on Wikidata) (61)
- Q1273506 Battle of Muye
- Q714557 Kalinga War
- Q180764 Edict of Milan
- Q131482 Hijra
- Q1265740 Synod of Whitby
- Q253774 An Lushan Rebellion
- Q65534609 Coronation of Charlemagne
- Q51648 East-West Schism
- Q49964 Council of Clermont
- Q3771259 first voyage of Christopher Columbus
- Q180897 Treaty of Tordesillas
- Q157506 Ninety-five Theses
- Q2889965 Battle of Shimbra Kure
- Q172991 Council of Trent
- Q179788 Edict of Nantes
- Q2517983 Galileo affair
- Q219217 tulip mania
- Q696217 Shimabara Rebellion
- Q189508 Glorious Revolution
- Q3178839 first voyage of James Cook
- Q1806552 Rebellion of Túpac Amaru II
- Q1419429 First Fleet
- Q1151917 Women's March on Versailles
- Q689128 Haitian Revolution
- Q1548600 Independence of Brazil
- Q1398696 Liverpool and Manchester Railway
- Q1564366 Second voyage of HMS Beagle
- Q1356165 discovery of Neptune
- Q2736155 Seneca Falls Convention
- Q8707 Meiji Restoration
- Q8080 1896 Summer Olympics
- Q705553 Majimaji War
- Q8414 Amundsen's South Pole expedition
- Q42976 October Revolution
- Q201684 Wall Street crash of 1929
- Q239344 Salt March
- Q48432 1930 FIFA World Cup
- Q1194052 Bretton Woods Conference
- Q129053 partition of India
- Q10872057 proclamation of the People's Republic of China
- Q4567715 1953 British Mount Everest Expedition
- Q49101 Suez Crisis
- Q167457 Treaty of Rome
- Q80811 Sputnik 1
- Q182524 Vostok 1
- Q169789 Second Vatican Council
- Q269668 Vostok 6
- Q164338 Shinkansen
- Q8420 1964 Summer Olympics
- Q43653 Apollo 11
- Q245551 1970 Bhola cyclone
- Q856670 1973 Chilean coup d'état
- Q245544 Cyclone Tracy
- Q208759 Apollo–Soyuz
- Q153081 Soweto uprising
- Q25040886 FESTAC 77
- Q126065 Iranian Revolution
- Q217543 STS-1
- Q2998924 1987 Fijian coups d'état
- Q957012 1994 South African general election
- Q8544 2000 Summer Olympics

### Rejected (0)

### Duplicates (0)

### Redirects followed (0)
