// Kleine progressive-enhancement script voor The Urban Barber Shop.
// Zonder JavaScript blijft alle inhoud gewoon zichtbaar.
(() => {
  const root = document.documentElement;
  const elements = document.querySelectorAll('[data-reveal]');

  // Respecteer de instelling voor minder beweging van de bezoeker.
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduceMotion || !('IntersectionObserver' in window)) {
    elements.forEach((element) => element.setAttribute('data-revealed', ''));
    return;
  }

  // Pas de verborgen beginstaat pas toe als dit script echt actief is.
  root.classList.add('js-ready');

  const observer = new IntersectionObserver((entries, currentObserver) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.setAttribute('data-revealed', '');
        currentObserver.unobserve(entry.target);
      }
    });
  }, {
    threshold: 0.12,
    rootMargin: '0px 0px -40px 0px'
  });

  elements.forEach((element) => observer.observe(element));
})();
