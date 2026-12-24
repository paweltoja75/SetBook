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

Napis z góry ekranu Dziś, z kolorami, gradientem do czerni i poświatą:

```tsx
<h1 className="wordmark font-gf"><span>Gain</span><span className="fire">Form</span></h1>
```

Decyzja (24.12.2026): czcionka jest teraz tylko w napisie na ekranie Dziś. Nie stosować jej w całej
aplikacji ani w zwykłym tekście, bo źle się czyta. Nadaje się do krótkich, dużych napisów.

## Zmiana kształtu liter

Plików `.woff2` i `.ttf` nie edytuje się ręcznie. Popraw kształt w `scripts/build-font.py` i uruchom:

```
pip install fonttools brotli shapely
python3 scripts/build-font.py
```
