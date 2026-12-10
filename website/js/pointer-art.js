/* The site's pointer art (same path and colours as #ptr in index.html), for Dottie's cursors. */
window.DOTTIE_POINTER_SVG = function (gradientId) {
  return '<svg viewBox="0 0 30 34"><defs><linearGradient id="' + gradientId + '" x1="0" y1="0" x2="1" y2="1">' +
    '<stop offset="0" stop-color="#fff3c4"/><stop offset=".35" stop-color="#f6c768"/><stop offset=".7" stop-color="#ea7fa6"/><stop offset="1" stop-color="#7b4ee8"/>' +
    '</linearGradient></defs><path d="M5.2 3.6c0-1.6 1.8-2.4 3-1.4l18.4 15.3c1.2 1 .6 3-1 3.1l-8.6.7c-.6 0-1.1.3-1.5.8l-5.6 6.9c-1 1.2-3 .5-3-1.1z" fill="url(#' + gradientId + ')" stroke="rgba(0,0,0,.35)" stroke-width="1"/></svg>';
};
