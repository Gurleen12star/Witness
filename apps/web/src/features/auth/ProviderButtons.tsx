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
    // Side by side, to keep the form short. The provider's name shows when the card is wide
    // enough; each button's accessible name is always the full "Sign up with Google".
    <div
      role="group"
      aria-label={`${verb} with another account`}
      className="@container grid grid-cols-3 gap-2"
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
            title={`${verb} with ${provider.name}`}
            className="inline-flex h-11 min-w-0 items-center justify-center gap-2 rounded-xl border border-line bg-canvas px-2 text-[0.8125rem] font-medium text-ink shadow-[0_1px_2px_rgb(0_0_0/0.06)] transition-[border-color,box-shadow,background-color] hover:border-line-strong hover:bg-surface hover:shadow-[0_4px_14px_-6px_rgb(0_0_0/0.18)] disabled:cursor-progress disabled:opacity-60"
          >
            {logo && (
              <img
                src={logo}
                alt=""
                width={20}
                height={20}
                decoding="async"
                className="size-5 shrink-0"
              />
            )}
            <span aria-hidden="true" className="hidden truncate @[19rem]:inline">
              {provider.name}
            </span>
          </button>
        );
      })}
    </div>
  );
}
