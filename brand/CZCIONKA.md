# Czcionka GainForm

![Podgląd czcionki](czcionka-podglad.png)

Własna czcionka zrobiona z liter logo. Wielkie G i F są przerysowane z `gainform-logo-original.png`
(ostrza schodzą pod linię), reszta znaków jest zaprojektowana w tym samym stylu.

**Znaki:** A–Z, a–z, polskie litery (ĄĆĘŁŃÓŚŹŻ ąćęłńóśźż), cyfry 0–9 oraz `. , - ! : + /`.
Znak spoza listy pokaże się czcionką zastępczą.

## Pliki

| Plik | Do czego |
| --- | --- |
| `src/fonts/GainForm.woff2` | używa go aplikacja |
| `brand/GainForm.ttf` | do instalacji na komputerze i w programach graficznych |
| `scripts/build-font.py` | źródło: kształty wszystkich liter; buduje oba pliki powyżej |

## Użycie w aplikacji

Klasa `font-gf` z `src/styles.css`:

```tsx
<span className="font-gf">Nowy rekord</span>
```

## Napis na ekranie Dziś

![Napis GainForm](gainform-napis.png)

To grafika z liter tej czcionki: „Gain” z popękanego, perłowego chromu z delikatną krwią, „Form”
z metalicznych włókien mięśni. Rysuje ją `scripts/render-wordmark.py` do `src/assets/wordmark.webp`
(aplikacja) i `brand/gainform-napis.png` (duża wersja z przezroczystym tłem).

Decyzja (24.12.2026): czcionka jest teraz tylko w napisie na ekranie Dziś. Nie stosować jej w całej
aplikacji ani w zwykłym tekście, bo źle się czyta. Nadaje się do krótkich, dużych napisów.

## Zmiana kształtu liter

Plików `.woff2` i `.ttf` nie edytuje się ręcznie. Popraw kształt w `scripts/build-font.py` i uruchom:

```
pip install fonttools brotli shapely
python3 scripts/build-font.py
```

Potem odśwież napis: `pip install numpy scipy pillow && python3 scripts/render-wordmark.py`.
