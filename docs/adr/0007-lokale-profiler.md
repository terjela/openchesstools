---
status: superseded by ADR 0012
---

# Profiler er lokale, uten passord, og hver profil har sitt eget lager i hvert verktøy

Flere i samme familie bruker gjerne samme nettleser, og fremdriften til én skal ikke blande seg med en annens. Verktøykassen får derfor **Profiler**: rammen holder listen over profiler og hvilken som er aktiv, og hvert verktøy lagrer sine data for den aktive profilen. Profilene har ikke passord. De skiller fremdrift, ikke personer som vil holde noe hemmelig for hverandre; det krever kontoer (ADR 0002).

Hver profil får sin egen database i hvert verktøy, i stedet for at alle svar ligger i samme database merket med profil. Da kan en profil slettes ved å slette databasen, en sikkerhetskopi kan hentes inn i en hvilken som helst profil uten at svar flyttes mellom profiler, og en profil kan senere lastes opp til en konto for seg.

## Consequences

- Verktøyene får den aktive profilen fra rammen og må kunne eksportere, hente inn og slette data for en gitt profil. Rammen bygger verktøyet på nytt når brukeren bytter profil.
- Profilen som lages første gang heter `standard` og bruker lagringsnavnene fra før profilene fantes, så eksisterende fremdrift blir med uten flytting.
- En sikkerhetskopi gjelder én profil, og hentes inn i den profilen som er aktiv.
