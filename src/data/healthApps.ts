// Baza znanych aplikacji i tego, jak włączyć w nich Health Connect (stan: grudzień 2026).
// To tylko podpowiedzi i nazwy. NIE jest to lista dozwolonych: GainForm czyta dane z każdej aplikacji.
export interface HealthApp {
  id: string; name: string; brand: string;
  hc: 'yes' | 'no' | 'unknown';   // czy zapisuje do Health Connect
  how?: string;                   // gdzie to włączyć
}
export const HEALTH_APPS: HealthApp[] = [
  { id: 'com.sec.android.app.shealth', name: 'Samsung Health', brand: 'Samsung Galaxy Watch, Fit, Ring', hc: 'yes', how: 'Samsung Health → Ustawienia → Health Connect → Uprawnienia aplikacji → Samsung Health → włącz wszystko.' },
  { id: 'com.xiaomi.wearable', name: 'Mi Fitness', brand: 'Xiaomi, Redmi, Smart Band', hc: 'yes', how: 'Mi Fitness → Profil → Ustawienia → Health Connect → włącz wszystkie rodzaje danych.' },
  { id: 'com.huami.watch.hmwatchmanager', name: 'Zepp', brand: 'Amazfit', hc: 'yes', how: 'Zepp → Profil → Łączenie z kontami innych firm → Health Connect → włącz synchronizację → Zezwól na wszystko.' },
  { id: 'com.garmin.android.apps.connectmobile', name: 'Garmin Connect', brand: 'Garmin', hc: 'yes', how: 'Garmin Connect → Ustawienia → Połączone aplikacje → Health Connect. Wymaga Androida 14. Garmin nie wysyła HRV ani VO2max.' },
  { id: 'com.fitbit.FitbitMobile', name: 'Google Health (Fitbit)', brand: 'Fitbit, Pixel Watch', hc: 'yes', how: 'Google Health → Połączenia → Aplikacje partnerskie → Synchronizuj ulubione aplikacje zdrowotne → Skonfiguruj.' },
  { id: 'com.google.android.apps.fitness', name: 'Google Fit', brand: 'Wear OS, telefon', hc: 'yes', how: 'Google Fit → Profil → Ustawienia → Synchronizuj Fit z Health Connect.' },
  { id: 'fi.polar.polarflow', name: 'Polar Flow', brand: 'Polar', hc: 'yes', how: 'Polar Flow → Ustawienia ogólne → włącz Health Connect → Zezwól.' },
  { id: 'com.yf.smart.coros.dist', name: 'COROS', brand: 'COROS', hc: 'yes', how: 'COROS → Profil → Ustawienia → Aplikacje innych firm → Health Connect.' },
  { id: 'com.withings.wiscale2', name: 'Withings', brand: 'Withings (wagi, zegarki, ciśnieniomierze)', hc: 'yes', how: 'Withings → Profil → Ustawienia → Eksportuj dane do Health Connect.' },
  { id: 'com.ouraring.oura', name: 'Oura', brand: 'Oura Ring', hc: 'yes', how: 'Oura → menu → Ustawienia → Udostępnianie danych → Health Connect.' },
  { id: 'com.whoop.android', name: 'WHOOP', brand: 'WHOOP', hc: 'yes' },
  { id: 'com.heytap.health.international', name: 'OHealth', brand: 'OnePlus, Oppo', hc: 'yes', how: 'OHealth → Ustawienia → Udostępnianie danych → Health Connect. Czasem trzeba otworzyć OHealth, żeby wysłał dane.' },
  { id: 'com.nothing.cmf.watch', name: 'CMF Watch', brand: 'CMF, Nothing', hc: 'yes' },
  { id: 'com.strava', name: 'Strava', brand: 'bieganie, rower', hc: 'yes' },
  { id: 'com.fitatu.fitatu', name: 'Fitatu', brand: 'dieta', hc: 'yes' },
  { id: 'com.myfitnesspal.android', name: 'MyFitnessPal', brand: 'dieta', hc: 'yes' },
  { id: 'com.topstep.fitcloudpro', name: 'FitCloudPro', brand: 'tanie zegarki różnych marek', hc: 'yes', how: 'Połącz FitCloudPro z Health Connect w jej ustawieniach. Potem w Health Connect → Uprawnienia aplikacji → FitCloudPro sprawdź, czy ma zgody na zapis, a nie tylko na odczyt.' },
  { id: 'com.gdjztech.ringconn', name: 'RingConn', brand: 'pierścień RingConn', hc: 'yes', how: 'RingConn → Ja → Zarządzanie danymi → Połącz z Health Connect. RingConn nie wysyła HRV.' },
  { id: 'nodomain.freeyourgadget.gadgetbridge', name: 'Gadgetbridge', brand: 'mostek: darmowa, zamiast aplikacji producenta dla wielu zegarków i opasek', hc: 'yes', how: 'Gadgetbridge → Ustawienia → Integracje zewnętrzne → Health Connect → włącz eksport i wybierz urządzenie. Najpierw sprawdź na gadgetbridge.org, czy obsługuje Twój zegarek.' },
  { id: 'nl.appyhapps.healthsync', name: 'Health Sync', brand: 'mostek: Huawei, Suunto, Garmin, COROS, Polar, Withings', hc: 'yes', how: 'W Health Sync wybierz swoją aplikację jako źródło, a Health Connect jako cel. Tydzień za darmo, potem płatna.' },
  { id: 'com.crrepa.band.dafit', name: 'Da Fit', brand: 'tanie zegarki różnych marek', hc: 'unknown', how: 'Producent nie podaje, czy wysyła dane do Health Connect. Poszukaj Health Connect albo Google Fit w jej ustawieniach. Jeśli nie ma, sprawdź, czy Twój zegarek obsługuje Gadgetbridge.' },
  { id: 'com.yc.gloryfit', name: 'GloryFit', brand: 'tanie zegarki różnych marek', hc: 'unknown', how: 'Producent nie podaje, czy wysyła dane do Health Connect. Poszukaj Health Connect albo Google Fit w jej ustawieniach. Jeśli nie ma, sprawdź, czy Twój zegarek obsługuje Gadgetbridge.' },
  { id: 'com.xiaomi.hm.health', name: 'Zepp Life', brand: 'starsze Mi Band', hc: 'no', how: 'Sama nie wysyła. Połącz ją z Google Fit, a w Google Fit włącz synchronizację z Health Connect.' },
  { id: 'com.huawei.health', name: 'Huawei Health', brand: 'Huawei, Honor', hc: 'no', how: 'Nie ma oficjalnego połączenia z Health Connect. Zainstaluj Health Sync: czyta dane z tej aplikacji i zapisuje je w Health Connect. Tydzień za darmo, potem płatna.' },
  { id: 'com.stt.android.suunto', name: 'Suunto', brand: 'Suunto', hc: 'no', how: 'Producent nie podaje połączenia z Health Connect na Androidzie. Zainstaluj Health Sync: czyta dane z tej aplikacji i zapisuje je w Health Connect. Tydzień za darmo, potem płatna.' },
];
export const healthApp = (id: string) => HEALTH_APPS.find(a => a.id === id);
export const HOW_ANY = 'Poszukaj „Health Connect” w ustawieniach tej aplikacji i włącz zapis. Potem w Health Connect → Uprawnienia aplikacji sprawdź, czy ma wszystkie zgody na zapis.';
