# Greta – Interaktív gyakorlóeszközök 3. osztályosoknak

Egymagukban álló, teljes egészében böngészőben futó interaktív alkalmazások
gyerekeknek: magyar nyelvtan (helyesírás), matematika és egy steampunk
pasziánsz. Nincs telepítés és nincs szükség internetkapcsolatra – csak meg
kell nyitni a fájlokat egy böngészőben.

**🌐 Próbáld ki online:** <https://4est01.github.io/greta/>

## Tartalom

| Fájl | Leírás |
|------|--------|
| `helyesiras-kviz-3-osztaly.html` | **Helyesíráskvíz 3. osztályosoknak** – „ly vagy j?”, „ö vagy ő?”, „ü vagy ű?”, „u vagy ú?”. Összesen 621 szó (ly–j: 258, ü–ű: 129, u–ú: 142, ö–ő: 92), témaválasztás, időmérés, a megoldott szavak naplózása. |
| `kenguru_3_4_gyakorlo.html` | **Kenguru Matekverseny Gyakorló 3–4. osztály** – 120 feladat a 2022–2026-os versenyekből (évenként 24), szűrés év és téma szerint, Gyakorló és Verseny mód, pontozás, időmérés és statisztikák. |
| `teszt.html` | **Matek kvíz – 3. osztály** – véletlenszerűen generált matek-feladatok, három nehézségi szint (könnyű, közepes, nehéz), 10 kérdéses tesztek. |
| `passziansz.html` | **Időműves – Steampunk pasziánsz** – böngészőben játszható Klondike pasziánsz: 5 kártyapakli-választás, „Napi szerkezet” napi kihívás, 1 vagy 3 lapos húzás, tipp, visszavonás és automata, pont- és időmérés. Forrása a `passziansz/` mappában (Vite + React). |

## Használat

1. Töltsd le a fájlokat (vagy klónozd a repót):
   ```bash
   git clone https://github.com/4est01/greta.git
   ```
2. Nyisd meg a kívánt `.html` fájlt bármely modern böngészőben (Chrome, Safari, Edge, Firefox).
3. Kész! A program offline is működik.

Az elért eredményeket a böngésző `localStorage`-ában tárolja, így nem
szükséges fiók vagy szerver.

## Jellemzők

- 🎒 3. osztályos korosztályra szabva (a Kenguru gyakorlat 3–4. osztályra)
- 📱 reszponzív, tableten és mobilon is jól használható
- 🌙 teljesen önálló: egyetlen HTML fájl, semmilyen külső függőség
- 🏆 pontozás, időmérés, haladás mentése

## Licensz

A repó tartalma szabadon felhasználható oktatási célokra.
