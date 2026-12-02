# Genera, per le due app, la mongolfiera in formato vettoriale Android (nitida a qualsiasi dimensione):
# icona dell'app (adaptive icon) e schermata d'avvio (Android 12+ e precedenti).
# Uso: python3 brand/genera-android.py   (dalla cartella mobile/). Colori in COLORS.
import os

COLORS = {
    "pro": {"bg": "#CDA876", "fg": "#233C5E"},
    "viaggi": {"bg": "#233C5E", "fg": "#C39A5F"},
}

PATHS = """
    <path android:pathData="M207,303 C175,262 151,230 151,185 C151,125 198,86 255.5,86 C313,86 360,125 360,185 C360,230 336,262 304,303"
        android:strokeColor="{fg}" android:strokeWidth="18.5" android:strokeLineCap="round" android:strokeLineJoin="round" android:fillColor="#00000000"/>
    <path android:pathData="M255.5,88 C225,100 211,140 211,185 C211,230 222,270 235,305"
        android:strokeColor="{fg}" android:strokeWidth="18.5" android:strokeLineCap="round" android:strokeLineJoin="round" android:fillColor="#00000000"/>
    <path android:pathData="M255.5,88 C286,100 300,140 300,185 C300,230 289,270 276,305"
        android:strokeColor="{fg}" android:strokeWidth="18.5" android:strokeLineCap="round" android:strokeLineJoin="round" android:fillColor="#00000000"/>
    <path android:pathData="M202,308 H309 L301,325 H210 Z"
        android:fillColor="{fg}" android:strokeColor="{fg}" android:strokeWidth="5" android:strokeLineJoin="round"/>
    <path android:pathData="M218,326 L228.5,375 M255.5,326 V375 M293,326 L282.5,375"
        android:strokeColor="{fg}" android:strokeWidth="12.5" android:fillColor="#00000000"/>
    <path android:pathData="M223,374 H288 A9,9 0 0 1 297,383 V426 A9,9 0 0 1 288,435 H223 A9,9 0 0 1 214,426 V383 A9,9 0 0 1 223,374 Z"
        android:fillColor="{fg}"/>"""

def vector(size_dp, scale, fg):
    # la mongolfiera è disegnata in un quadrato di 512 con centro (255.5, 256); "scale" la ingrandisce attorno al centro
    return f"""<?xml version="1.0" encoding="utf-8"?>
<!-- Generato da mobile/brand/genera-android.py: non modificare a mano -->
<vector xmlns:android="http://schemas.android.com/apk/res/android"
    android:width="{size_dp}dp" android:height="{size_dp}dp" android:viewportWidth="512" android:viewportHeight="512">
  <group android:pivotX="255.5" android:pivotY="256" android:scaleX="{scale}" android:scaleY="{scale}">{PATHS.format(fg=fg)}
  </group>
</vector>
"""

ADAPTIVE = """<?xml version="1.0" encoding="utf-8"?>
<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">
    <background android:drawable="@color/ic_launcher_bg"/>
    <foreground android:drawable="@drawable/ic_launcher_foreground_vector"/>
</adaptive-icon>
"""

for app, c in COLORS.items():
    res = f"{app}/android/app/src/main/res"
    os.makedirs(f"{res}/drawable", exist_ok=True)
    # icona: 108dp, la parte sempre visibile è un cerchio di 66dp -> mongolfiera alla scala massima che ci sta
    open(f"{res}/drawable/ic_launcher_foreground_vector.xml", "w").write(vector(108, 0.80, c["fg"]))
    # avvio Android 12+: 288dp, contenuto dentro un cerchio di 192dp -> scala massima 0.92
    open(f"{res}/drawable/splash_icon.xml", "w").write(vector(288, 0.91, c["fg"]))
    # avvio prima di Android 12 e sfondo della finestra: colore pieno + mongolfiera vettoriale al centro
    open(f"{res}/drawable/splash_vector.xml", "w").write(f"""<?xml version="1.0" encoding="utf-8"?>
<layer-list xmlns:android="http://schemas.android.com/apk/res/android">
    <item><color android:color="{c['bg']}"/></item>
    <item android:gravity="center" android:width="300dp" android:height="300dp" android:drawable="@drawable/splash_icon"/>
</layer-list>
""")
    for f in ("ic_launcher.xml", "ic_launcher_round.xml"):
        open(f"{res}/mipmap-anydpi-v26/{f}", "w").write(ADAPTIVE)
    open(f"{res}/values/colors.xml", "w").write(f"""<?xml version="1.0" encoding="utf-8"?>
<resources>
    <color name="splash_background">{c['bg']}</color>
    <color name="ic_launcher_bg">{c['bg']}</color>
</resources>
""")
    p = f"{res}/values/styles.xml"
    s = open(p).read().replace("@drawable/splash</item>", "@drawable/splash_vector</item>")
    open(p, "w").write(s)
    png = f"{res}/drawable-nodpi/splash_icon.png"
    if os.path.exists(png):
        os.remove(png)
print("ok")
