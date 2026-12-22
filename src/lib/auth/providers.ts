export type ProviderAvailability = {
  google: boolean;
  discord: boolean;
  demo: boolean;
};

export function getProviderAvailability(): ProviderAvailability {
  return {
    google: Boolean(process.env.AUTH_GOOGLE_ID && process.env.AUTH_GOOGLE_SECRET),
    discord: Boolean(process.env.AUTH_DISCORD_ID && process.env.AUTH_DISCORD_SECRET),
    demo: process.env.ENABLE_DEMO_LOGIN === "true",
  };
}
