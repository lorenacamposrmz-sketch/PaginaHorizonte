const API = '/api';

function esc(t) {
  return String(t ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
}

function cargarMenu(activa) {
  const paginas = [
    ['index.html', 'Inicio'],
    ['reportes.html', 'Reportes'],
    ['equipos.html', 'Equipos'],
    ['usuarios.html', 'Usuarios']
  ];
  document.getElementById('menu').innerHTML =
    '<header><h1>Centro de cómputo "Horizonte"</h1><nav>' +
    paginas.map(p => `<a href="${p[0]}" class="${p[0] === activa ? 'activa' : ''}">${p[1]}</a>`).join('') +
    '</nav></header>';
}