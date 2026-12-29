; Chi disinstalla Zefiro non deve ritrovarselo sul computer.
; I dati (accesso, promemoria, conversazione) li toglie già deleteAppDataOnUninstall; qui il resto.
; Un aggiornamento passa anche da qui: in quel caso non si tocca niente.
!macro customUnInstall
  ${ifNot} ${isUpdated}
    ; «Avvia con Windows»: Electron lo scrive con il nome dell'app
    DeleteRegValue HKCU "Software\Microsoft\Windows\CurrentVersion\Run" "${APP_ID}"
    DeleteRegValue HKCU "Software\Microsoft\Windows\CurrentVersion\Explorer\StartupApproved\Run" "${APP_ID}"
    ; notifiche
    DeleteRegKey HKCU "Software\Classes\AppUserModelId\${APP_ID}"
    DeleteRegKey HKCU "Software\Microsoft\Windows\CurrentVersion\Notifications\Settings\${APP_ID}"
    ; copia dell'installatore tenuta per gli aggiornamenti (più di 100 MB)
    RMDir /r "$LOCALAPPDATA\zefiro-desktop-updater"
  ${endIf}
!macroend
