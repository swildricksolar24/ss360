/** TeamViewer in the browser, where the session code goes. */
export const joinOnline = 'https://quicksupport.me/'

/** TeamViewer QuickSupport for this kind of device, from the same addresses as the live portal. */
export function quickSupportDownload(userAgent: string): string {
  // iPhones also say "Mac", and Android phones also say "Linux", so those come first.
  if (/iPhone|iPad|iPod/i.test(userAgent))
    return 'https://itunes.apple.com/us/app/teamviewer-quicksupport/id661649585'
  if (/Android|CrOS/i.test(userAgent))
    return 'https://play.google.com/store/apps/details?id=com.teamviewer.quicksupport.market'
  if (/Windows/i.test(userAgent)) return 'https://download.teamviewer.com/download/TeamViewerQS_x64.exe'
  if (/Mac/i.test(userAgent)) return 'https://download.teamviewer.com/download/TeamViewerQS.dmg'
  if (/Linux/i.test(userAgent)) return 'https://download.teamviewer.com/download/teamviewer_qs.tar.gz'
  return joinOnline
}
