# Sorgenti

File tecnici per rifare il materiale. Non servono per usarlo.

- `presentazione-agenzie/`, `presentazione-fornitori/`: i file delle due presentazioni (`deck.json`, `deck.css`, una
  pagina HTML per slide). Le immagini sono salvate dentro le presentazioni online (indirizzi `/_blob/…`).
- `immagini-store/`: la pagina (`slides.html`) e lo script (`render.js`) che compongono le immagini 1080×1920 di
  Google Play a partire dalle schermate dell'app, dalle foto in `5-foto-paesaggi` e da Zefiro.
- `video/`: le pagine con la sequenza dei due video (`video-orizzontale.html`, `video-verticale.html`, con `lib.js` e
  `style.css`), lo script che ne fotografa ogni fotogramma (`frames.js`) e quello che li monta in MP4 con ffmpeg
  (`run2.sh pagina.html larghezza altezza uscita.mp4`).
- `zefiro/zseq.js`: registra Zefiro animato come sequenza di PNG trasparenti, dalla pagina di anteprima dell'app.

Questi script richiedono Node.js, Playwright e ffmpeg e si aspettano accanto le cartelle `shots`, `foto` e `zef`.
