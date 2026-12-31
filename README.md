# PF 2027

Jeden web, dva režimy. Úvod je ohňostroj zo znakov (ASCII) nad najbližším mestom, tlačidlo AR prepne na kameru a oblohu nad tebou.

## AR režim

Novoročná AR appka v prehliadači mobilu. Hodiny s dvanástimi číslami, za každým je malé kúzlo: napíš na oblohu a nakreslia to drony alebo ohňostroj, vyšľachti si vlastný ohňostroj, zamávaj roku 2026, pošli svoj pohyb v odkaze, diriguj polnoc, chytaj šošovicu.

Slovensky, anglicky, španielsky, ukrajinsky. Bez inštalácie, účtu a sledovania. Obraz a zvuk ostávajú v telefóne.

by Immpix.com

## Technika

Statická stránka, čisté ES moduly, WebGL 2, Web Audio, WebCodecs. Ohňostroj je procedurálny: každý výstrel má 32-bajtový genóm a dráhy iskier sú uzavretý vzorec. Rozpoznávanie oblohy, tváre, rúk a postavy beží v telefóne. Darčeky sú celé zapísané v odkaze za znakom #.

`js/contract.js` spoločné definície · `js/core` motor · `js/games` dvanásť kúziel · `js/ui` hodiny a ovládanie · `ascii` ASCII režim · `ar` stránka AR režimu

## Knižnice

- MediaPipe Tasks Vision a modely (Google), Apache-2.0
- Rozpoznávanie scény PP-MobileSeg (PaddlePaddle), Apache-2.0
- ONNX Runtime Web (Microsoft), MIT
- Mediabunny, MPL-2.0
- Melódie Auld Lang Syne a Щедрик sú voľné diela vo vlastnej úprave
- Názvy obcí a oblastí: GeoNames (geonames.org), CC BY 4.0, upravené do dlaždíc
