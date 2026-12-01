---
status: accepted
---

# Én fremdrift per nettleser: man er logget inn eller ikke

Erstatter ADR 0007. Profilene skulle la flere i samme familie bruke samme nettleser uten at fremdriften blandet seg. Med kontoer (ADR 0010) er det kontoen som skiller personer, og profilene ble et ekstra lag å forstå: hvilken profil er logget inn, og hva skjer med de andre? Nå finnes det én **Fremdrift** i hver nettleser. Uten innlogging ligger den bare der. Er nettleseren logget inn, er den kontoens, og nettleseren har en kopi. Det er fortsatt frivillig å logge inn, og alt virker uten.

Den som deler nettleser med andre, logger inn hver for seg og logger ut etterpå. Det er det samme som på en delt maskin i dag, og det koster bare at fremdriften hentes på nytt ved neste innlogging.

## Consequences

- Rammen holder bare styr på hvilken konto fremdriften er koblet til (`src/ramme/lagring.ts`). Verktøyene får ingen profil, men lagrer under et navn rammen gir (`lagringsId`), og bygges på nytt når fremdriften byttes ut: ved innlogging, utlogging og sletting.
- Toppen har en kontoknapp i stedet for profilvelgeren. Den viser hvem som er logget inn, eller at ingen er det, og åpner innloggingen. Uten innlogging på nettstedet (ingen Clerk-nøkkel) vises den ikke.
- Logger man inn der man har trent uten konto, slås fremdriften sammen med kontoens, uten å spørre, som før. Logger man ut, sendes det som venter, og fremdriften fjernes fra nettleseren, som før.
- Er fremdriften koblet til én konto og en annen logger inn, for eksempel etter at innloggingen har gått ut, fjernes kopien av den første kontoen før den nye kobles til. Svar den første kontoen ikke har fått sendt, går da tapt. Det er sjeldent, og alternativet er å blande to personers fremdrift.
- Uten konto kan fremdriften slettes under Innstillinger. Det var før å slette profilen.
- Grensen i ADR 0010 om én innlogget profil per nettleser forsvinner: det er bare én.
- Overgangen: fremdriften fra profilen som var koblet til en konto beholdes, ellers fra profilen som var i bruk. Den lagres der den lå, så ingenting flyttes. De andre profilenes data blir liggende i nettleseren, men vises ikke lenger. Vi sletter dem ikke, så de kan hentes frem igjen om noen savner dem.
- Sikkerhetskopien til fil gjelder fremdriften i nettleseren og har ikke lenger profilnavnet i seg. Eldre kopier kan fortsatt hentes inn.
- Språket og temaet hører til nettleseren, ikke kontoen.
