// Anti-DevTools Schutz
// WICHTIG: Vollständiger Schutz ist nicht möglich, da Code im Browser ausgeführt werden muss
// Dies erschwert jedoch die Code-Analyse erheblich

export const initAntiDevTools = () => {
  // 1. Rechtsklick deaktivieren
  document.addEventListener('contextmenu', (e) => {
    e.preventDefault();
    return false;
  });

  // 2. Tastenkombinationen blockieren (F12, Ctrl+Shift+I, Ctrl+Shift+J, Ctrl+U, Ctrl+S)
  document.addEventListener('keydown', (e) => {
    // F12
    if (e.key === 'F12') {
      e.preventDefault();
      return false;
    }

    // Ctrl+Shift+I (DevTools)
    if (e.ctrlKey && e.shiftKey && e.key === 'I') {
      e.preventDefault();
      return false;
    }

    // Ctrl+Shift+J (Console)
    if (e.ctrlKey && e.shiftKey && e.key === 'J') {
      e.preventDefault();
      return false;
    }

    // Ctrl+Shift+C (Element Inspector)
    if (e.ctrlKey && e.shiftKey && e.key === 'C') {
      e.preventDefault();
      return false;
    }

    // Ctrl+U (View Source)
    if (e.ctrlKey && e.key === 'u') {
      e.preventDefault();
      return false;
    }

    // Ctrl+S (Save Page)
    if (e.ctrlKey && e.key === 's') {
      e.preventDefault();
      return false;
    }

    // Ctrl+P (Print - kann auch zum Speichern verwendet werden)
    if (e.ctrlKey && e.key === 'p') {
      e.preventDefault();
      return false;
    }
  });

  // 3. DevTools-Erkennung durch Console-Log-Überwachung
  let devtools = { open: false, orientation: null };
  const threshold = 160;

  setInterval(() => {
    if (window.outerHeight - window.innerHeight > threshold || 
        window.outerWidth - window.innerWidth > threshold) {
      if (!devtools.open) {
        devtools.open = true;
        handleDevToolsOpen();
      }
    } else {
      if (devtools.open) {
        devtools.open = false;
      }
    }
  }, 500);

  // 4. Console-Warnungen
  const originalLog = console.log;
  const originalWarn = console.warn;
  const originalError = console.error;
  const originalInfo = console.info;

  console.log = function(...args: any[]) {
    if (process.env.NODE_ENV === 'production') {
      return;
    }
    originalLog.apply(console, args);
  };

  console.warn = function(...args: any[]) {
    if (process.env.NODE_ENV === 'production') {
      return;
    }
    originalWarn.apply(console, args);
  };

  console.error = function(...args: any[]) {
    if (process.env.NODE_ENV === 'production') {
      return;
    }
    originalError.apply(console, args);
  };

  console.info = function(...args: any[]) {
    if (process.env.NODE_ENV === 'production') {
      return;
    }
    originalInfo.apply(console, args);
  };

  // 5. Debugger-Statements (werden in Production entfernt)
  if (process.env.NODE_ENV === 'production') {
    // Erstelle einen leeren Debugger-Handler
    const noop = () => {};
    (window as any).debugger = noop;
  }

  // 6. Source-Map-Entfernung (sollte in Production-Build automatisch sein)
  // 7. Code-Obfuscation (muss in Build-Prozess konfiguriert werden)
};

const handleDevToolsOpen = () => {
  // Warnung anzeigen oder Seite neu laden
  if (process.env.NODE_ENV === 'production') {
    // Option 1: Seite neu laden
    // window.location.reload();
    
    // Option 2: Warnung anzeigen
    document.body.innerHTML = `
      <div style="
        position: fixed;
        top: 0;
        left: 0;
        width: 100%;
        height: 100%;
        background: #0a0a0a;
        color: #FF3333;
        display: flex;
        align-items: center;
        justify-content: center;
        font-family: 'Ar_Bold', sans-serif;
        font-size: 2rem;
        text-align: center;
        z-index: 999999;
        padding: 2rem;
      ">
        <div>
          <h1 style="margin: 0 0 1rem 0;">⚠️ Entwicklertools erkannt</h1>
          <p style="font-size: 1.25rem; color: #ffffff;">
            Bitte schließen Sie die Entwicklertools, um fortzufahren.
          </p>
        </div>
      </div>
    `;
  }
};

// 8. Text-Selektion deaktivieren (optional, kann UX beeinträchtigen)
export const disableTextSelection = () => {
  document.addEventListener('selectstart', (e) => {
    e.preventDefault();
    return false;
  });

  // CSS-Styles für no-select
  const style = document.createElement('style');
  style.textContent = `
    * {
      -webkit-user-select: none !important;
      -moz-user-select: none !important;
      -ms-user-select: none !important;
      user-select: none !important;
    }
    
    input, textarea {
      -webkit-user-select: text !important;
      -moz-user-select: text !important;
      -ms-user-select: text !important;
      user-select: text !important;
    }
  `;
  document.head.appendChild(style);
};

// 9. Bildschirmaufnahme-Schutz (optional, experimentell)
export const disableScreenshot = () => {
  // Warnung bei Screenshot-Versuchen (funktioniert nicht zuverlässig)
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      // Tab wurde gewechselt - könnte Screenshot sein
      console.warn('Tab-Wechsel erkannt');
    }
  });
};

