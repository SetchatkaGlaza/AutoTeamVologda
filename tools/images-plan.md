# План изображений сайта (v4)

Исходники кладутся в `assets-src/<имя>.jpg` (папка не в git), затем `npm run images` создаёт
`public/images/site/<имя>.webp` и `<имя>-sm.webp`. Пока файла нет, сайт этот кадр просто не показывает.

Кадры примера: **a** — главный (результат), **b**, **c** — дополнительные (процесс/детали).

Общий хвост промпта для всех кадров:
> Wide horizontal realistic photo, natural colors, believable, shot by a skilled photographer on a good camera/smartphone. No text, no logos, no badges, no readable signs, license plate blank without characters.

## Итог

| | Кол-во |
|---|---|
| Новых изображений всего | **42** |
| Готово (запуск 1) | 10 |
| Осталось | **32** → ещё 4 запуска (10 + 10 + 10 + 2) |
| Переиспользовано старых фото | 10 |

## Общие кадры

| Файл | Статус | Что |
|---|---|---|
| hero | ✅ | Чёрная Camry в чистом цехе, линии света (= кадр p2-a) |
| showcase | ✅ | Крупно: красное крыло и фара после покраски, тёмный фон |
| about | ✅ | Мастер проверяет лампой покрашенную дверь белого Solaris |

## Покраска (pokraska)

| Пример | a | b | c |
|---|---|---|---|
| p1 Lada Vesta красная — крыло и дверь | ✅ paint-1-a | ⏳ paint-1-b | ♻️ paint-1-c |
| p2 Toyota Camry чёрная — полная перекраска | ✅ hero | ⏳ paint-2-b | ⏳ paint-2-c |
| p3 Hyundai Solaris белый — бампер в цвет | ⏳ paint-3-a | ⏳ paint-3-b | ⏳ paint-3-c |
| p4 Skoda Octavia тёмно-синяя — дверь | ✅ paint-4-a | ♻️ paint-4-b | ⏳ paint-4-c |

## Сварка и кузовной ремонт (svarka)

| Пример | a | b | c |
|---|---|---|---|
| s1 Renault Logan тёмно-синий — пороги | ⏳ weld-1-a | ♻️ weld-1-b | ⏳ weld-1-c |
| s2 VW Golf серый — после ДТП | 🔁 weld-2-a (временно обрезан, перегенерировать) | ♻️ weld-2-b | ♻️ weld-2-c |
| s3 Hyundai Creta серая — задние арки | ⏳ weld-3-a | ✅ weld-3-b | ⏳ weld-3-c |
| s4 Lada Vesta серебристая — передняя часть | ⏳ weld-4-a | ♻️ weld-4-b | ⏳ weld-4-c |

## Полировка (polirovka)

| Пример | a | b | c |
|---|---|---|---|
| l1 Kia Rio белый — восстановительная | ♻️ polish-1-a | ⏳ polish-1-b | ⏳ polish-1-c |
| l2 Land Cruiser Prado чёрный — керамика | ✅ polish-2-a | ♻️ polish-2-b | ⏳ polish-2-c |
| l3 Toyota Corolla серебристая — фары | ✅ polish-3-a | ♻️ polish-3-b | ⏳ polish-3-c |
| l4 Mazda 6 красная — перед продажей | ⏳ polish-4-a | ⏳ polish-4-b | ⏳ polish-4-c |

## Ремонт бамперов (remont-bamperov)

| Пример | a | b | c |
|---|---|---|---|
| b1 VW Polo чёрный — пайка трещины | ⏳ bumper-1-a | ♻️ bumper-1-b | ⏳ bumper-1-c |
| b2 Renault Duster оранжевый — восстановление | 🔁 bumper-2-a (оранжевые диски — перегенерировать) | ⏳ bumper-2-b | ⏳ bumper-2-c |
| b3 Kia Sportage белый — задний бампер | ⏳ bumper-3-a | ⏳ bumper-3-b | ⏳ bumper-3-c |
| b4 Haval Jolion синий — глубокие царапины | ⏳ bumper-4-a | ⏳ bumper-4-b | ⏳ bumper-4-c |

✅ готово · ♻️ старое фото · ⏳ сделать · 🔁 переделать

## Очередь генерации (по порядку запусков)

### Запуск 2
1. **weld-2-a** — Gray Volkswagen Golf hatchback, rear three-quarter view, parked on wet asphalt in front of a plain gray Russian auto body workshop with a roller garage door, after rear quarter panel and bumper repair; flawless gloss, even gaps, normal alloy wheels, overcast daylight.
2. **bumper-2-a** — Front of an orange Renault Duster crossover with normal dark gray alloy wheels, in a clean workshop right after front bumper repair and repaint, deep gloss, perfect color match, low front three-quarter angle, background softly blurred, no people.
3. **paint-3-a** — White Hyundai Solaris sedan, front three-quarter view, parked outside a gray workshop on an overcast day, the freshly painted front bumper shines with perfect color match.
4. **weld-1-a** — Dark blue Renault Logan sedan, clean side view outside a workshop, new rocker panels (sills) painted glossy and perfectly matched, wet asphalt, overcast day.
5. **weld-3-a** — Light gray Hyundai Creta crossover, rear three-quarter view in a bright workshop, rear wheel arches freshly repaired and painted, flawless gloss.
6. **weld-4-a** — Silver Lada Vesta sedan, front three-quarter view outside a workshop, front bumper, hood and fender restored after an accident, even gaps, glossy paint.
7. **polish-4-a** — Glossy deep red Mazda 6 sedan after polishing, front three-quarter view, outside on a clean parking lot at golden hour, sharp reflections.
8. **bumper-1-a** — Black Volkswagen Polo sedan, front three-quarter low angle, the repaired front bumper is glossy and seamless, clean workshop background.
9. **bumper-3-a** — White Kia Sportage crossover, rear three-quarter view, rear bumper freshly repaired and painted, outside a workshop, overcast day.
10. **bumper-4-a** — Blue Haval Jolion crossover, front three-quarter view, front bumper repaired and painted, glossy, outside a workshop, soft daylight.

### Запуск 3
1. **paint-1-b** — Close-up of the joint between the front fender and front door of a red Lada Vesta after repaint: perfectly even gloss and color, reflections of shop lights, shallow depth of field.
2. **paint-2-b** — Painter in a white paint suit and respirator spraying clear coat on a black Toyota Camry inside a bright paint booth, masked windows, fine mist in the air.
3. **paint-2-c** — Close-up of the hood of a black Toyota Camry with mirror reflections of ceiling LED light strips, deep black gloss.
4. **paint-3-b** — Freshly painted white car bumper on a painting stand inside a bright paint booth, wet gloss.
5. **paint-3-c** — Painter in a white suit spraying base coat on a white bumper on a stand in a paint booth.
6. **paint-4-c** — Close-up of a dark blue car door after repaint with crisp reflections, no orange peel, shallow depth of field.
7. **weld-1-c** — Close-up of a car sill after welding: new metal sill coated in gray primer and anti-corrosion, masking tape around, workshop light.
8. **weld-3-c** — Rear wheel arch of a gray crossover after welding, in gray primer, masked with tape and paper, ready for paint.
9. **weld-4-c** — Close-up of the hood, fender and headlight line of a silver sedan after repair, perfectly even panel gaps, glossy paint.
10. **polish-1-b** — Rotary polisher with a foam pad on the white hood of a car, polishing in progress, gloss visible, workshop light.

### Запуск 4
1. **polish-1-c** — White car door with a strip of masking tape: one side dull with swirl marks, the other side glossy after polishing, LED light reflection showing the difference.
2. **polish-2-c** — Water beading on the black ceramic-coated hood of an SUV, perfect round droplets, reflections.
3. **polish-3-c** — Front of a silver Toyota Corolla at dusk with both restored headlights switched on, crystal clear lenses.
4. **polish-4-b** — Detailer polishing the red hood of a Mazda 6 with a dual-action polisher, gloves, LED inspection light.
5. **polish-4-c** — Close-up of deep red glossy paint on a car fender with sharp reflections of trees and sky.
6. **bumper-1-c** — Technician repairing a crack on the inside of a black plastic bumper with a hot stapler and reinforcing mesh, close-up.
7. **bumper-2-b** — Orange Renault Duster front bumper in gray primer on a stand in a workshop, sanded smooth.
8. **bumper-2-c** — Freshly painted orange bumper drying in a paint booth under infrared lamps.
9. **bumper-3-b** — Technician sanding body filler on a white rear bumper with a sanding block, dust, workshop.
10. **bumper-3-c** — Close-up of a glossy white rear bumper and taillight after repair, perfect finish.

### Запуск 5
1. **bumper-4-b** — Blue crossover front bumper masked with tape and paper, painter spraying in a paint booth.
2. **bumper-4-c** — Close-up of a glossy blue front bumper and fog light after scratch repair, flawless finish.
