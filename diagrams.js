'use strict';

(() => {
  const teal = '#007367';
  const amber = '#ad480d';
  function spectrum(mode) {
    const lower = mode.startsWith('AM') || mode === 'DSB-SC';
    const carrier = !mode.endsWith('-SC');
    const lines = [
      [99, 'dolní', lower, teal, 89],
      [100, 'nosná', carrier, amber, 46],
      [101, 'horní', true, teal, 89]
    ];
    const label = lines.filter(line => line[2]).map(line => line[0]).join(', ') + ' kHz';
    const graphic = `
      <text x="12" y="19">Relativní amplituda</text>
      <path d="M24 33v100h314l-6-4m6 4-6 4M20 39l4-6 4 6" fill="none" stroke="currentColor" stroke-width="1.5"/>
      ${lines.map(([f, name, visible, color, y], i) => `
        <g transform="translate(${77 + 99*i},0)" text-anchor="middle">
          <text y="153">${f}</text>
          ${visible ? `<path d="M0 132V${y}" stroke="${color}" stroke-width="5"/>
             <text y="${y-7}" fill="${color}" font-weight="bold">${name}</text>` : ''}
        </g>`).join('')}
      <text x="347" y="173" text-anchor="end">f [kHz]</text>`;
    const note = lower ? 'Obě postranní složky nesou informaci o stejném tónu.' :
      'Přenos jediného pásma (USB) šetří šířku pásma.';
    return [graphic, label, label + '. ' + note + (carrier ?
      ' Nosná zůstává na 100 kHz.' : ' Potlačením nosné šetříme výkon, přijímač potřebuje vlastní referenci.')];
  }

  function buck(mode) {
    const on = mode.includes('ON');
    const source = on ? teal : '#627586';
    const diode = on ? '#627586' : amber;
    const label = on ? 'Proud přes spínač a L roste, dioda nevede.' :
      'Proud přes diodu a L klesá, směr v L se nemění.';
    const graphic = `
      <g stroke-width="2.5" stroke-linejoin="round" fill="none">
        <path stroke="${source}" d="M21 58H74${on ? 'H116' : 'l37-21'}M116 58h17M133 143H21"/>
        <path stroke="${diode}" d="M133 58v35m-11 0h22m-11 0-10 15h20zm0 15v35"/>
        <path stroke="${teal}" d="M133 58h37q9-22 18 0q9-22 18 0q9-22 18 0q9-22 18 0h80v28m-6 0h12v29h-12zM322 115v28H133"/>
        <path stroke="currentColor" stroke-width="2" d="M265 58v38m-11 0h22m-22 9h22m-11 0v38"/>
        <path stroke="${teal}" d="M178 78h56l-7-5m7 5-7 5M221 158h-46l7-5m-7 5 7 5 M302 83v34l-5-7m5 7 5-7"/>
        ${on ? `<path stroke="${teal}" d="M31 77h48l-7-5m7 5-7 5 M80 158H34l7-5m-7 5 7 5"/>` :
          `<path stroke="${amber}" d="M154 120V85l-5 7m5-7 5 7"/>`}
      </g>
      <g fill="currentColor">${[[21,58],[21,143],[74,58],[116,58],[133,58],[133,143],[265,58],[265,143]].map(([x,y]) =>
          `<circle cx="${x}" cy="${y}" r="3.3"/>`).join('')}</g>
      <text x="12" y="45">12 V</text><text x="94" y="25">S</text><text x="200" y="34">L</text>
      <text x="310" y="45">5 V</text><text x="97" y="106">D</text>
      <text x="234" y="106">C</text><text x="335" y="106">R</text><text x="11" y="131">0 V</text>`;
    return [graphic, label, label + (on ? ' Zdroj napájí zátěž a ukládá energii do tlumivky.' :
      ' Proud tlumivkou nemůže skočit na nulu. Tlumivka předává energii zátěži a proud se vrací přes diodu.') +
      ' Ideálně v ustáleném spojitém režimu platí Uout ≈ D · Uin, kde D je střída sepnutí.'];
  }

  for (const figure of document.querySelectorAll('figure[data-demo]')) {
    const am = figure.dataset.demo === 'am';
    const modes = am ? ['AM s nosnou', 'DSB-SC', 'SSB s nosnou', 'SSB-SC'] :
      ['Sepnuto (ON)', 'Rozepnuto (OFF)'];
    const panel = document.createElement('div');
    panel.className = 'demo-panel';
    panel.innerHTML = `<div class="demo-options" role="group" aria-label="${am ? 'Typ modulace' : 'Stav spínače'}"></div>
      <svg viewBox="0 0 360 180" role="img" font-family="system-ui,sans-serif" font-size="15" fill="currentColor"></svg>
      <output aria-live="polite"></output>`;
    const svg = panel.querySelector('svg');
    function show(mode) {
      const [graphic, label, note] = am ? spectrum(mode) : buck(mode);
      svg.innerHTML = graphic;
      svg.setAttribute('aria-label', mode + '. ' + label);
      panel.querySelector('output').textContent = note;
      panel.querySelectorAll('button').forEach(button =>
        button.setAttribute('aria-pressed', String(button.textContent === mode)));
    }
    for (const mode of modes) {
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = mode;
      button.addEventListener('click', () => show(mode));
      panel.querySelector('.demo-options').append(button);
    }
    show(modes[0]);
    // Keep the original side-by-side comparison for print and without JavaScript.
    const original = document.createElement('div');
    original.hidden = true;
    window.addEventListener('beforeprint', () => { original.hidden = false; });
    window.addEventListener('afterprint', () => { original.hidden = true; });
    original.append(...figure.childNodes);
    figure.append(panel, original);
  }
})();
