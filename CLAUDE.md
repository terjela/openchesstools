# Openchesstools

Se `GLOSSARY.md` for ordene i prosjektet og `docs/adr/` for beslutningene. Teksten i appen og i commits er på norsk.

## Design

Følg `docs/design.md` når noe skal se annerledes ut eller noe nytt tegnes. Unngå det generiske uttrykket: særegne skrifter, ett helhetlig fargetema i CSS-variabler, bakgrunner med dybde og bevegelse der den betyr noe.

## Issues

Feil og ønsker ligger som issues på GitHub. Les dem med GitHub CLI:

- `gh issue list` for åpne issues, `gh issue view <nr> --comments` for ett med kommentarer.
- Svar eller still spørsmål i issuen med `gh issue comment <nr>`, men bare når brukeren ber om det.
- Når en commit løser en issue, avslutt meldingen med `Fixes #<nr>`, så lukkes den når endringen kommer på `main`.

## Publisering

Cloudflare (Workers, se `wrangler.jsonc`) bygger `main` til openchesstools.com ved hver push, og andre grener får en forhåndsvisning. Åpningsdataene hentes fra en GitHub-release (se `scripts/datarelease.mjs` og README).

## Pull requests

Følg med på pull requests du har opprettet, og merge dem selv når de er klare: Cloudflare-bygget er grønt, det er ingen konflikt med `main`, og ingen review ber om endringer. Bruk et vanlig merge-commit, ikke squash eller rebase. Feiler bygget, finn årsaken og rett den før du merger.
