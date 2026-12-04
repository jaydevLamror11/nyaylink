export const cityLabel = (city: string) => city.trim().replace(/\s+/g, ' ');
export const cityKey = (city: string) => cityLabel(city).toLowerCase();
