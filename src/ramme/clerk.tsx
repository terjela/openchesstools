// Clerk, lastet for seg (se kontotilstand.ts). Viser ingenting selv: Clerk tegner innloggingen i sitt eget
// vindu, og her meldes bare hvem som er logget inn.

import { enUS, nbNO } from '@clerk/localizations';
import { ClerkProvider, useClerk, useUser } from '@clerk/react';
import { useEffect } from 'react';
import { useSprak } from '../tekst';
import { meldKonto } from './kontotilstand';

export default function Clerk({ nokkel }: { nokkel: string }) {
  const sprak = useSprak();
  return (
    <ClerkProvider publishableKey={nokkel} localization={sprak === 'nb' ? nbNO : enUS}>
      <Melding />
    </ClerkProvider>
  );
}

function Melding() {
  const { isLoaded, isSignedIn, user } = useUser();
  const clerk = useClerk();
  const konto = isSignedIn ? user.id : undefined;
  const navn = isSignedIn ? (user.primaryEmailAddress?.emailAddress ?? user.fullName ?? undefined) : undefined;
  const fornavn = isSignedIn ? (user.firstName ?? undefined) : undefined;

  useEffect(() => {
    meldKonto(
      { lastet: isLoaded, konto, navn, fornavn },
      {
        loggInn: () => clerk.openSignIn({ withSignUp: true }),
        loggUt: () => clerk.signOut(),
        token: async () => (await clerk.session?.getToken()) ?? null,
      },
    );
  }, [isLoaded, konto, navn, fornavn, clerk]);

  return null;
}
