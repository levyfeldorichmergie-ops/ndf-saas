import { login } from "@/app/actions";
import { ErrorBanner, btn, input } from "@/components/ui";

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ erreur?: string }> }) {
  const { erreur } = await searchParams;
  return (
    <div className="mx-auto mt-12 max-w-sm rounded-lg border bg-white p-6">
      <h1 className="mb-4 text-lg font-semibold">Connexion</h1>
      <ErrorBanner code={erreur} />
      <form action={login} className="space-y-3">
        <input name="email" type="email" placeholder="E-mail" required className={input} />
        <input name="password" type="password" placeholder="Mot de passe" required className={input} />
        <button className={`${btn} w-full`}>Se connecter</button>
      </form>
      <p className="mt-4 text-xs text-gray-500">
        Démo : salarie@demo.fr, patron@demo.fr ou comptable@demo.fr, mot de passe demo1234
      </p>
    </div>
  );
}
