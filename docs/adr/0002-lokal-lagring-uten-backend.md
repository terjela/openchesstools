---
status: superseded by ADR 0010
---

# Fremdrift lagres lokalt, uten backend, men klar for kontoer senere

Verktøykassen har ingen server og ingen brukerkontoer: all fremdrift ligger i brukerens nettleser, med eksport og import til fil som sikkerhetskopi. Vi valgte dette fordi drift, innlogging og personvern (kontoer for barn under 13 krever samtykke fra foresatte) ville kostet mye før vi vet om verktøyene er gode. Brukerkontoer er likevel sannsynlige på sikt, så lagringen er bygget for å kunne flyttes.

## Consequences

- All lagring går gjennom ett lagringslag per verktøy. Ingen annen kode snakker direkte med nettleserens lagring.
- Fremdrift lagres som hendelser med tidsstempel og unik id, slik at de kan lastes opp til en konto senere uten tap, og slik at poeng og merker kan regnes ut i ettertid.
- Ingenting som krever at brukere ser hverandre (topplister, deling av fremdrift) kan bygges før det finnes en backend.
- Vertsstedet er Cloudflare Pages, som kan få serverfunksjoner og database uten flytting.
