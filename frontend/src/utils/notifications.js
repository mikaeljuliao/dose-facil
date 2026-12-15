const notifiedDoseIds = new Set();

export function isNotificationSupported() {
  return typeof window !== 'undefined' && 'Notification' in window;
}

export function getNotificationPermission() {
  if (!isNotificationSupported()) return 'unsupported';
  return window.Notification.permission;
}

export async function registerServiceWorker() {
  if (typeof window === 'undefined' || !('serviceWorker' in navigator)) return null;
  try {
    return await navigator.serviceWorker.register('/sw.js');
  } catch (error) {
    console.error('Não foi possível registrar o Service Worker:', error);
    return null;
  }
}

export async function requestNotificationPermission() {
  if (!isNotificationSupported()) return 'unsupported';
  try {
    return await window.Notification.requestPermission();
  } catch {
    return window.Notification.permission;
  }
}

export async function sendDoseNotification(dose) {
  if (!dose?.id || !isNotificationSupported()) return false;
  if (window.Notification.permission !== 'granted') return false;
  if (notifiedDoseIds.has(dose.id)) return false;

  notifiedDoseIds.add(dose.id);

  const title = `Hora do remédio: ${dose.medicationNome}`;
  const body = [dose.dosagem, dose.horario ? `Horário: ${dose.horario}` : null]
    .filter(Boolean)
    .join(' · ');
  const tag = `dosefacil-${dose.id}`;

  try {
    if ('serviceWorker' in navigator) {
      const registration = await navigator.serviceWorker.ready;
      if (registration?.active) {
        registration.active.postMessage({
          type: 'SHOW_DOSE_NOTIFICATION',
          payload: { title, body, tag },
        });
        return true;
      }
    }

    new window.Notification(title, { body, icon: '/icons/icon.svg', tag });
    return true;
  } catch (error) {
    console.error('Não foi possível exibir a notificação:', error);
    return false;
  }
}
