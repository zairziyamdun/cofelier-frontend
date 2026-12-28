type MapPoint = { lon: number; lat: number; zoom: number };

// Встраиваемый виджет Яндекс.Карт: работает без API-ключа.
export function yandexMapWidgetUrl({ lon, lat, zoom }: MapPoint): string {
  const point = `${lon},${lat}`;
  const params = new URLSearchParams({
    ll: point,
    z: String(zoom),
    pt: `${point},pm2rdm`,
    theme: "dark",
  });
  return `https://yandex.kz/map-widget/v1/?${params}`;
}

// Сразу маршрут от места, где стоит гость. Здесь порядок — широта, долгота.
export function yandexRouteUrl({ lon, lat }: MapPoint): string {
  return `https://yandex.kz/maps/?${new URLSearchParams({ rtext: `~${lat},${lon}` })}`;
}

export function yandexMapLinkUrl({ lon, lat, zoom }: MapPoint): string {
  const params = new URLSearchParams({
    pt: `${lon},${lat}`,
    z: String(zoom),
    l: "map",
  });
  return `https://yandex.kz/maps/?${params}`;
}
