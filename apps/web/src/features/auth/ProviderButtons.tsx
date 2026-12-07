import { PROVIDERS, type Provider } from "./auth";

/*
 * The providers' logos live in ./providers (see its README) and are found at build time, as SVG
 * or PNG. A provider without one shows its name alone, which still reads clearly.
 */
const LOGOS: Record<string, string> = import.meta.glob("./providers/*.{svg,png}", {
  eager: true,
  // Kept as files, not inlined into the script, so the page's JavaScript stays small.
  query: "?no-inline",
  import: "default",
});

const logoFor = (provider: Provider) =>
  LOGOS[`./providers/${provider}.svg`] ?? LOGOS[`./providers/${provider}.png`];

type Props = {
  intent: "signup" | "login";
  disabled: boolean;
  onChoose: (provider: Provider) => void;
};

/** Sign up or log in with Google, Microsoft or GitHub. */
export function ProviderButtons({ intent, disabled, onChoose }: Props) {
  const verb = intent === "signup" ? "Sign up" : "Log in";
  return (
    <div role="group" aria-label={`${verb} with another account`} className="flex flex-col gap-2.5">
      {PROVIDERS.map((provider) => {
        const logo = logoFor(provider.id);
        return (
          <button
            key={provider.id}
            type="button"
            disabled={disabled}
            onClick={() => onChoose(provider.id)}
            className="relative inline-flex h-12 min-w-0 items-center justify-center rounded-xl border border-line bg-canvas px-12 text-[0.875rem] font-medium text-ink shadow-[0_1px_2px_rgb(0_0_0/0.06)] transition-[border-color,box-shadow,background-color] hover:border-line-strong hover:bg-surface hover:shadow-[0_4px_14px_-6px_rgb(0_0_0/0.18)] disabled:cursor-progress disabled:opacity-60"
          >
            {logo && (
              <img
                src={logo}
                alt=""
                width={20}
                height={20}
                decoding="async"
                // Pinned to the left so the three logos line up, with the words centred.
                className="absolute top-1/2 left-4 size-5 -translate-y-1/2"
              />
            )}
            <span className="truncate">
              {verb} with {provider.name}
            </span>
          </button>
        );
      })}
    </div>
  );
}
