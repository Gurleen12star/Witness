import { PROVIDERS, type Provider } from "./auth";

/*
 * Official logos dropped into ./providers (see its README) are found at build time. Without
 * them the buttons show the provider's name alone, which still reads clearly.
 */
const LOGOS: Record<string, string> = import.meta.glob("./providers/*.svg", {
  eager: true,
  query: "?url",
  import: "default",
});

const logoFor = (provider: Provider) => LOGOS[`./providers/${provider}.svg`];

type Props = {
  intent: "signup" | "login";
  disabled: boolean;
  onChoose: (provider: Provider) => void;
};

/** Sign up or log in with Google, Microsoft or GitHub. */
export function ProviderButtons({ intent, disabled, onChoose }: Props) {
  const verb = intent === "signup" ? "Sign up" : "Log in";
  return (
    <div
      role="group"
      aria-label={`${verb} with another account`}
      className="grid grid-cols-1 gap-2 min-[360px]:grid-cols-3"
    >
      {PROVIDERS.map((provider) => {
        const logo = logoFor(provider.id);
        return (
          <button
            key={provider.id}
            type="button"
            disabled={disabled}
            onClick={() => onChoose(provider.id)}
            aria-label={`${verb} with ${provider.name}`}
            className="inline-flex h-11 min-w-0 items-center justify-center gap-2 rounded-lg border border-line-strong bg-canvas px-2 text-[0.875rem] font-medium text-ink transition-colors hover:border-ink hover:bg-surface disabled:cursor-progress disabled:opacity-60"
          >
            {logo && <img src={logo} alt="" className="size-[1.125rem] shrink-0" />}
            <span className="truncate">
              {/* Stacked on the narrowest phones, there's room to say it in full. */}
              <span className="min-[360px]:hidden">{verb} with </span>
              {provider.name}
            </span>
          </button>
        );
      })}
    </div>
  );
}
