// Synthetic examples for the design preview; not marketplace records.
export const categories = [
  { slug: "electrical", name: "Electrical", description: "Lights, switches and the little things that keep your home running.", icon: "zap" },
  { slug: "plumbing", name: "Plumbing", description: "From a dripping tap to repairs that need a careful hand.", icon: "droplets" },
] as const;
export const providers = [
  { slug: "example-electrician", name: "Example electrician", service: "Electrical", locality: "Pune", initials: "EE" },
  { slug: "example-plumber", name: "Example plumber", service: "Plumbing", locality: "Pune", initials: "EP" },
] as const;
