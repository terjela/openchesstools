---
status: accepted
---

# Verktøyene finnes med søk og ruter, ikke faner

Toppen hadde én fane for hvert verktøy. Med tre verktøy ble de alt klippet på mobil, og verktøykassen skal kunne få mange flere. Nå viser toppen bare verktøyet man er i, og de andre finnes på to måter:

- **Forsiden** viser en plakat for hvert verktøy, og kan vise bare dem for én fase: før, under eller etter partiet.
- **Finn verktøy** åpnes fra toppen på alle sider, eller med `/`. Det søker i navn og beskrivelse.

Hvert verktøy har i tillegg en fast **Rute**, som a3. Skriver man ruten i søket og trykker Enter, kommer man rett til verktøyet. Rutene er en snarvei for den som bruker et verktøy ofte, og ingen trenger å kunne dem. Derfor står de på plakatene og i søket, men er aldri eneste vei inn. En rute byttes ikke og brukes ikke om igjen.

Vi vurderte å la hele forsiden være et sjakkbrett med ett verktøy per rute. Det er morsomt, men brettet blir stort sett tomt med få verktøy, og det tar 64 ruter å lete i.

Forsiden viser også hva brukeren var midt i. Rammen vet ikke hva et verktøy gjør, så verktøyet svarer selv gjennom `fortsett` i `src/ramme/verktoy.tsx`. Verktøy uten den hoppes over.
